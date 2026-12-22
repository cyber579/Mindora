# ==============================================================================
# Dockerfile — Multi-stage build untuk aplikasi Laravel 13 (PHP 8.5 FPM)
# Stage 1 (php_base)      : Menyiapkan PHP 8.5 + ekstensi yang dibutuhkan Laravel.
# Stage 2 (vendor_builder): Menginstal dependency Composer pada lingkungan PHP 8.5.
# Stage 3 (runtime)       : Image akhir yang ringan, aman, dan siap dijalankan.
# ==============================================================================

# ------------------------------------------------------------------------------
# STAGE 1: Base PHP 8.5 FPM + Ekstensi Sistem
# ------------------------------------------------------------------------------
FROM php:8.5-fpm-alpine AS php_base

# Paket runtime yang dibutuhkan oleh ekstensi PHP (tetap ada di image akhir)
RUN apk add --no-cache \
    freetype \
    icu-libs \
    libjpeg-turbo \
    libpng \
    libwebp \
    libzip \
    oniguruma

# Paket *-dev hanya dipakai saat kompilasi ekstensi PHP, lalu dihapus (.build-deps)
# agar ukuran image Docker tetap ramping.
RUN set -ex \
    && apk add --no-cache --virtual .build-deps \
        freetype-dev \
        icu-dev \
        libjpeg-turbo-dev \
        libpng-dev \
        libwebp-dev \
        libzip-dev \
        linux-headers \
        oniguruma-dev \
    && docker-php-ext-configure gd \
        --with-freetype \
        --with-jpeg \
        --with-webp \
    && docker-php-ext-install -j"$(nproc)" \
        bcmath \
        gd \
        intl \
        mbstring \
        pcntl \
        pdo_mysql \
        zip \
    && apk del --no-network .build-deps

# Pengaturan PHP untuk upload foto profil (maks 2 MB di validasi Laravel)
# dan aktivasi OPcache bawaan PHP 8.5 agar eksekusi Laravel lebih cepat.
RUN { \
    echo 'memory_limit=256M'; \
    echo 'upload_max_filesize=5M'; \
    echo 'post_max_size=8M'; \
    echo 'opcache.enable=1'; \
    echo 'opcache.memory_consumption=128'; \
    echo 'opcache.max_accelerated_files=20000'; \
    echo 'opcache.validate_timestamps=0'; \
} > /usr/local/etc/php/conf.d/mindora.ini

# ------------------------------------------------------------------------------
# STAGE 2: Install Dependency Composer (memakai PHP 8.5 yang sama dengan runtime)
# ------------------------------------------------------------------------------
FROM php_base AS vendor_builder

WORKDIR /var/www/html

# Salin binary Composer dari image resmi Composer 2 ke lingkungan PHP 8.5
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Salin composer.json dan composer.lock lebih dulu agar Docker cache optimal
COPY composer.json composer.lock ./

# Pastikan seluruh package non-dev cocok dengan PHP 8.5 dan ekstensinya
RUN composer check-platform-reqs --no-dev --no-interaction

# Install dependency produksi tanpa menjalankan script sebelum source app disalin
RUN composer install \
    --no-dev \
    --no-interaction \
    --prefer-dist \
    --no-scripts \
    --optimize-autoloader

# ------------------------------------------------------------------------------
# STAGE 3: Runtime Image Akhir (PHP-FPM)
# ------------------------------------------------------------------------------
FROM php_base AS runtime

WORKDIR /var/www/html

# Salin folder vendor hasil Stage 2
COPY --from=vendor_builder /var/www/html/vendor ./vendor

# Salin kode aplikasi Mindora (file .env* dikecualikan oleh .dockerignore)
COPY . .

# Siapkan folder writable Laravel, jalankan pengecekan platform PHP 8.5 di runtime,
# dan jalankan package:discover secara eksplisit karena sebelumnya pakai --no-scripts.
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
RUN mkdir -p \
        storage/app/public/profile-photos \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/testing \
        storage/framework/views \
        storage/logs \
        bootstrap/cache \
    && rm -f bootstrap/cache/*.php \
    && composer check-platform-reqs --no-dev --no-interaction \
    && rm -f /usr/bin/composer \
    && php artisan package:discover --ansi \
    && rm -rf public/storage docker \
    && ln -sfn ../storage/app/public /var/www/html/public/storage \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache \
    && chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache

# Sembunyikan argumen fungsi dari stack trace exception pada PHP-FPM dan CLI
RUN echo 'zend.exception_ignore_args=On' > /usr/local/etc/php/conf.d/zz-security.ini

# Jalankan PHP-FPM sebagai user non-root (www-data) demi keamanan container
USER www-data

EXPOSE 9000

CMD ["php-fpm"]


# ------------------------------------------------------------------------------
# STAGE 3B: Local Runtime — khusus laptop yang menggunakan AVG Antivirus
# Tidak digunakan untuk production/VPS.
# Sertifikat AVG diambil dari named build context "local_certs"
# (compose.local-avg.yaml), sehingga folder docker/certs tidak pernah masuk
# ke build context utama stage runtime atau web.
# ------------------------------------------------------------------------------
FROM runtime AS runtime-local

USER root

# Instal CA certificates dan pasang Root CA AVG untuk inspeksi TLS lokal.
RUN apk add --no-cache ca-certificates

COPY --from=local_certs avg-root-ca.crt /usr/local/share/ca-certificates/avg-root-ca.crt

RUN update-ca-certificates \
    && echo 'openssl.cafile=/etc/ssl/cert.pem' > /usr/local/etc/php/conf.d/zz-local-ca.ini

# Kembalikan user non-root seperti runtime production.
USER www-data


# ------------------------------------------------------------------------------
# STAGE 4: Image Nginx Production (memakai public/ yang sama persis dengan app)
# Dipakai oleh compose.production.yaml agar tidak bergantung pada bind mount host.
# ------------------------------------------------------------------------------
FROM nginx:1.27-alpine AS web

COPY --from=runtime /var/www/html/public /var/www/html/public
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
