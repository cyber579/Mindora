# Mindora — Mental Wellness Journal

> **Ruang digital yang tenang untuk mencatat suasana hati harian, menulis jurnal pribadi, dan memahami pola emosimu.**

Mindora adalah aplikasi web jurnal kesehatan mental berbasis **Laravel 13**, **MySQL 8.4**, **Nginx**, dan **Docker** dengan antarmuka bernuansa *Dreamy Pastel Y2K & Bunny Sanctuary*.

---

## A. Pengenalan Mindora

### Apa itu Mindora?
Mindora adalah aplikasi jurnal kesehatan mental pribadi yang berjalan di browser. Pengguna dapat mencatat kondisi emosional harian (*mood check-in*), membaca pesan motivasi yang sesuai dengan perasaannya, menulis catatan harian (*journal*), melihat riwayat suasana hati di kalender, serta memantau grafik perkembangan emosi dari waktu ke waktu.

### Tujuan Mindora
Membantu pengguna membangun kebiasaan refleksi diri secara konsisten melalui tampilan yang lembut, sederhana, tidak menghakimi, dan mudah digunakan setiap hari.

### Masalah yang Ingin Diselesaikan
- Banyak orang sulit mengenali perubahan pola suasana hati mereka dalam jangka mingguan atau bulanan karena catatan tersebar atau tidak tersimpan rapi.
- Sebagian pengguna merasa canggung menulis jurnal atau sekadar mengecek kondisi emosi karena antarmuka aplikasi lain terasa terlalu rumit atau kaku.

### Manfaat bagi Pengguna
- Membiasakan kesadaran diri (*self-awareness*) melalui 1 kali *mood check-in* setiap hari.
- Memberikan ruang menulis jurnal yang bebas tanpa paksaan harus selalu memilih mood.
- Menyajikan riwayat kalender dan statistik visual agar pola emosi lebih mudah dipahami.

---

## B. Fitur Aplikasi

Seluruh fitur di bawah ini tersedia di dalam kode aplikasi Mindora saat ini:

1. **Registrasi dan Login**
   - Pendaftaran akun baru (`POST /api/register`) dengan validasi nama, email unik, dan konfirmasi kata sandi (minimal 6 karakter).
   - Login berbasis session Laravel (`POST /api/login`) dengan opsi *Remember Me*, proteksi batas percobaan login (*rate limiting*), dan form permintaan reset kata sandi (`POST /api/forgot-password`; pengiriman email mengikuti konfigurasi mail Laravel).
   - Sapaan personal yang membedakan pengguna baru (`Welcome`) dan pengguna yang kembali login (`Welcome back`).
2. **Dashboard**
   - Menampilkan ringkasan mood hari ini, tombol cepat menuju *Mood Check-in*, pratinjau catatan jurnal terbaru, ringkasan mood 7 hari terakhir, serta akses cepat ke halaman lainnya.
3. **Mood Check-in (Maksimal 1 Kali per Hari)**
   - Tersedia 5 kategori mood yang tersimpan di database:
     - **Happy** 😄
     - **Good** 🙂
     - **Neutral** 😐
     - **Tired** 😔
     - **Sad** 😢
   - Sistem membatasi agar setiap pengguna hanya melakukan 1 kali *mood check-in* per tanggal kalender (`mood_checkins`). Jika sudah mengisi hari ini, halaman akan menampilkan hasil mood dan pesan motivasi hari ini.
4. **Pesan Motivasi (*Motivational Messages*)**
   - Setiap *mood check-in* dipasangkan dengan pesan dukungan yang tersimpan di tabel `motivational_messages` sesuai kategori mood yang dipilih.
5. **Journal**
   - Membuat, membaca detail, mengedit, dan menghapus catatan jurnal (`GET/POST/PUT/DELETE /api/journals`).
   - Dilengkapi pencarian berdasarkan judul atau isi serta filter berdasarkan tanggal.
   - Menghapus jurnal meminta konfirmasi melalui dialog modal.
   - **Aturan kemandirian jurnal:** Pengguna boleh menulis lebih dari 1 jurnal per hari, tidak wajib melakukan *mood check-in* untuk menulis jurnal, dan aktivitas jurnal tidak mengubah hitungan statistik mood.
6. **Mood History**
   - Kalender bulanan interaktif untuk memilih tanggal tertentu dan melihat daftar riwayat *mood check-in* beserta pesan motivasinya (`GET /api/history`).
7. **Statistics**
   - Filter rentang waktu **7 hari**, **30 hari**, atau **90 hari** (`GET /api/statistics`).
   - Menampilkan total check-in, mood paling dominan, persentase mood positif (*Happy* + *Good*), serta visualisasi grafik **Doughnut**, **Bar**, dan **Line** menggunakan Chart.js.
   - Perhitungan statistik murni diambil dari data `mood_checkins` (tidak menghitung jurnal).
8. **Profile**
   - Melihat ringkasan akun dan jumlah total check-in serta jurnal (`GET /api/profile`).
   - Mengedit nama, email, bio singkat (maksimal 180 karakter), memilih tipe avatar (inisial nama, 6 pilihan emoji preset, atau upload foto profil JPG/PNG/WEBP maksimal 2 MB).
9. **Logout**
   - Keluar dari sesi aplikasi secara aman (`POST /api/logout`) dan kembali ke halaman Login.

---

## C. Teknologi yang Digunakan

| Teknologi | Peran Sederhana |
|---|---|
| **Laravel 13** | Kerangka kerja backend PHP yang mengatur routing, session login, validasi, API JSON, dan tampilan Blade |
| **PHP 8.5 (PHP-FPM)** | Mesin pengeksekusi kode Laravel di dalam container aplikasi |
| **MySQL 8.4** | Database relasional tempat menyimpan data user, mood, pesan motivasi, check-in, jurnal, dan session |
| **Nginx** | Web server penerima request HTTP yang melayani CSS/JS/gambar dari `public/` dan meneruskan request PHP ke PHP-FPM |
| **HTML5, CSS3, Vanilla JS, Chart.js** | Antarmuka halaman di `resources/views/mindora.blade.php`, styling di `public/css/`, logika interaksi di `public/js/`, dan grafik di `Statistics` |
| **Docker & Docker Compose** | Membungkus aplikasi agar berjalan konsisten di berbagai komputer tanpa repot instal PHP/MySQL secara manual |
| **phpMyAdmin** | Antarmuka web untuk melihat isi tabel MySQL secara visual saat dibutuhkan |
| **Cloudflare Tunnel** | Penghubung aman dari internet (`https://mindora.allyspace.my.id`) ke server production tanpa membuka port database atau Nginx ke publik |
| **Git & GitHub** | Menyimpan riwayat perubahan kode dan menyinkronkan versi terbaru antar komputer melalui branch `main` |

---

## D. Arsitektur Aplikasi

Pada lingkungan **Development**, browser mengakses Nginx di port lokal `8080`. Nginx meneruskan file statis (`public/`) secara langsung atau mengirim request dinamis ke `app` (PHP-FPM Laravel), lalu Laravel membaca dan menyimpan data ke `mysql`. Data database dan foto profil disimpan di Docker Volume terpisah. Pada lingkungan **Production**, traffic masuk dari browser melalui Cloudflare Tunnel (`cloudflared`) secara internal ke Nginx tanpa membuka port publik langsung.

```mermaid
flowchart LR
    U["Browser Pengguna"] -->|"Dev: http://localhost:8080"| N["Nginx (Web Server)"]
    U -->|"Prod: https://mindora.allyspace.my.id"| CF["Cloudflare Tunnel (cloudflared)"]
    CF -->|"Internal Docker Network"| N
    N -->|"Aset Statis (public/)"| N
    N -->|"FastCGI Port 9000"| A["Laravel 13 / PHP-FPM (app)"]
    A -->|"SQL Port 3306"| DB["MySQL 8.4 (mysql)"]
    PMA["phpMyAdmin (Dev: 127.0.0.1:8081)"] -->|"SQL Port 3306"| DB
    DB --- V1["Docker Volume (Data MySQL)"]
    A --- V2["Docker Volume (storage/app/public)"]
```

---

## E. Struktur Folder

Berikut folder dan file penting pada proyek Mindora:

```text
Mindora/
├── app/
│   ├── Http/Controllers/Api/       # Controller API (Auth, Mood, Journal, History, Statistics, Profile)
│   └── Models/                     # Model Eloquent (User, Mood, MotivationalMessage, MoodCheckin, Journal)
├── bootstrap/
│   └── app.php                     # Konfigurasi routing, trusted proxy Cloudflare, dan middleware Laravel 13
├── config/                         # Konfigurasi Laravel (app, database, session, logging, filesystems)
├── database/
│   ├── migrations/                 # 8 file migrasi tabel MySQL + trigger kepemilikan jurnal
│   └── seeders/                    # MoodSeeder (5 mood) & MotivationalMessageSeeder (10 pesan)
├── docker/
│   └── nginx/default.conf          # Konfigurasi Nginx untuk Laravel & folder /storage/
├── public/
│   ├── assets/images/              # Logo resmi Mindora (mindora-logo.jpg)
│   ├── css/                        # Stylesheet tampilan terbaru (style, dashboard, mood, journal, history, statistics)
│   ├── data/mockData.js            # Definisi kategori mood & label pendukung di frontend
│   ├── js/                         # Modul JavaScript frontend (app, utils, authentication, navigation, dll.)
│   └── index.php                   # Entry point HTTP Laravel
├── resources/
│   └── views/mindora.blade.php     # Tampilan utama SPA Mindora (9 halaman dalam 1 shell Blade)
├── routes/
│   └── web.php                     # Route halaman utama "/" dan endpoint API "/api/*"
├── storage/                        # Log, cache framework, dan direktori upload foto profil
├── tests/                          # Automated tests berbasis Pest / PHPUnit
├── compose.yaml                    # Konfigurasi Docker Compose DEVELOPMENT (project: mindora-dev)
├── compose.production.yaml         # Konfigurasi Docker Compose PRODUCTION (project: mindora-prod)
├── Dockerfile                      # Multi-stage build image PHP 8.5 FPM (runtime) & Nginx (web)
├── .dockerignore                   # Daftar file yang tidak ikut masuk ke image Docker
├── .env.docker.example             # Contoh konfigurasi environment untuk Docker development
├── .env.production.example         # Contoh konfigurasi environment untuk Docker production
├── .gitignore                      # Melindungi file rahasia & backup agar tidak ikut ter-commit ke Git
├── buka-mindora-production.bat     # Script Windows untuk langsung membuka https://mindora.allyspace.my.id
├── start-mindora.bat               # Shortcut utama Windows (mengarahkan ke website production)
├── jalankan-mindora-dev.bat        # Script Windows untuk menyalakan Docker development di localhost:8080
├── cek-status-mindora-dev.bat      # Script Windows untuk memeriksa status container & koneksi dev lokal
└── README.md                       # Dokumentasi lengkap proyek Mindora
```

> **Catatan tentang file di root:** File lama `index.html`, `css/`, `js/`, `data/`, dan `server.js` di folder root adalah arsip prototipe awal sebelum integrasi Laravel. Aplikasi Mindora aktif sekarang berjalan melalui **Laravel** menggunakan `resources/views/mindora.blade.php` dan folder `public/`.

---

## F. Persiapan Sebelum Menjalankan

Pastikan komputer Windows Anda sudah memiliki aplikasi berikut:

1. **Git** — untuk mengunduh (`clone`) dan memperbarui (`pull`) kode dari GitHub.
2. **Docker Desktop** — pastikan aktif dengan status *Engine running* (disarankan memakai WSL 2 backend di Windows).
3. **Browser Modern** — seperti Google Chrome, Microsoft Edge, atau Firefox.
4. **Terminal PowerShell** — bawaan Windows untuk menjalankan perintah Git atau Docker bila diperlukan.

---

## G. Cara Menjalankan Mindora

Proyek ini memisahkan **Development Lokal** dan **Website Production** secara tegas agar aman dan tidak membingungkan.

### 1. Menjalankan Development Lokal (`http://localhost:8080`)

#### Cara Termudah di Windows (Otomatis)
Cukup klik dua kali file:
- **`jalankan-mindora-dev.bat`**

Script tersebut secara otomatis memeriksa Docker Desktop, membuat `.env.docker` jika belum ada, memastikan volume development tersedia, membangun ulang image Docker terbaru (`--build`), membersihkan cache view Laravel, menjalankan migrasi dan seeder awal secara aman (tanpa menghapus data), lalu membuka `http://localhost:8080` di browser.

#### Langkah Manual untuk Pengguna Baru yang Clone dari GitHub
Jika ingin menjalankan langkah demi langkah lewat **PowerShell**:

1. **Clone repository terbaru:**
   ```powershell
   git clone https://github.com/cyber579/Mindora.git
   ```
2. **Masuk ke folder proyek:**
   ```powershell
   cd Mindora
   ```
3. **Buat `.env.docker` dari template contoh:**
   ```powershell
   Copy-Item .env.docker.example .env.docker
   ```
   Buka file `.env.docker`, lalu isi:
   - `DB_PASSWORD` (misalnya password lokal pilihan Anda)
   - `DB_ROOT_PASSWORD` (misalnya password root lokal pilihan Anda)
   - `APP_KEY` (boleh dikosongkan sementara jika akan menjalankan `jalankan-mindora-dev.bat`, atau isi key Laravel format `base64:...`)
4. **Siapkan volume development (khusus komputer baru yang belum pernah membuat volume):**
   ```powershell
   docker volume create mindora_mindora_mysql_data
   docker volume create mindora_mindora_storage_public
   ```
5. **Jalankan Docker Compose development (`mindora-dev`):**
   ```powershell
   docker compose --env-file .env.docker -p mindora-dev -f compose.yaml up -d --build
   ```
   > **Penting:** Selalu sertakan `--build` setelah `git pull` agar container `app` memakai `mindora.blade.php` versi terbaru.
6. **Tunggu hingga container `mysql`, `app`, dan `nginx` berstatus `healthy`:**
   ```powershell
   docker compose --env-file .env.docker -p mindora-dev -f compose.yaml ps
   ```
7. **Siapkan tabel database & bersihkan cache view (untuk setup baru / setelah update):**
   ```powershell
   docker compose --env-file .env.docker -p mindora-dev -f compose.yaml exec app php artisan optimize:clear
   docker compose --env-file .env.docker -p mindora-dev -f compose.yaml exec app php artisan migrate --force
   docker compose --env-file .env.docker -p mindora-dev -f compose.yaml exec app php artisan db:seed --force
   ```
   *(Jika `APP_KEY` di `.env.docker` masih kosong saat awal setup, isi `APP_KEY` di `.env.docker` dengan hasil `docker compose --env-file .env.docker -p mindora-dev -f compose.yaml exec app php artisan key:generate --show --no-ansi` lalu jalankan ulang langkah 5).*
8. **Buka aplikasi di browser:**
   Akses **`http://localhost:8080`**.

---

### 2. Membuka Website Production (`https://mindora.allyspace.my.id`)

Untuk langsung membuka website online Mindora tanpa mengetik alamatnya secara manual:
- Klik dua kali **`buka-mindora-production.bat`** (atau **`start-mindora.bat`**).
- Atau buka langsung melalui browser: **`https://mindora.allyspace.my.id`**.

> **PENTING — Jangan Tertukar dengan Database Lokal:**
> Membuka `https://mindora.allyspace.my.id` melalui `buka-mindora-production.bat` atau `start-mindora.bat` berarti Anda mengakses **website production yang memakai database production di server**, **bukan** database development lokal di komputer Anda. Script pembuka production tersebut sama sekali tidak menjalankan, menghentikan, atau mengubah container Docker apa pun.

---

## H. phpMyAdmin

phpMyAdmin digunakan untuk memeriksa isi database secara visual melalui browser.

### phpMyAdmin Development (Port `8081`)
Terhubung ke container MySQL development (`mindora_mysql` dalam project `mindora-dev`).
1. Nyalakan service phpMyAdmin development:
   ```powershell
   docker compose --env-file .env.docker -p mindora-dev -f compose.yaml --profile tools up -d phpmyadmin
   ```
2. Buka di browser: **`http://127.0.0.1:8081`**.
3. Login menggunakan `DB_USERNAME` / `DB_PASSWORD` (atau `root` + `DB_ROOT_PASSWORD`) yang ada di file `.env.docker` Anda sendiri.
4. Matikan jika sudah selesai:
   ```powershell
   docker compose --env-file .env.docker -p mindora-dev -f compose.yaml --profile tools stop phpmyadmin
   ```

### phpMyAdmin Production
- Konfigurasi production (`compose.production.yaml`) **tidak menyertakan phpMyAdmin secara permanen** demi keamanan agar tidak ada antarmuka administrasi database yang terbuka ke internet.
- Apabila administrator perlu memeriksa database production secara lokal (misalnya di host yang menjalankan container `mindora_prod_mysql`), container phpMyAdmin hanya boleh dijalankan secara lokal di `127.0.0.1` (misalnya port `8082` pada jaringan internal `mindora-prod`) dan memakai kredensial dari `.env.production` — **jangan pernah memublikasikan port phpMyAdmin ke `0.0.0.0` atau internet**.

### Perbedaan Database Development dan Production
- **Development (`mindora-dev`):** Dipakai untuk belajar, uji coba fitur, atau eksperimen tampilan di `http://localhost:8080`. Data tersimpan di `mindora_mindora_mysql_data`.
- **Production (`mindora-prod`):** Berisi data asli pengguna pada website `https://mindora.allyspace.my.id`. Data tersimpan di `mindora_mindora_prod_mysql_data` dan wajib dijaga agar tidak terhapus atau tertimpa.

---

## I. Docker Volume

### Apa itu Docker Volume?
Docker Volume adalah ruang penyimpanan permanen yang dikelola oleh Docker di luar container. Jika container dimatikan atau dibuat ulang saat update kode, container baru tetap terhubung ke data yang sama selama volumenya tidak dihapus.

### Daftar Volume Mindora

| Lingkungan | Fungsi Volume | Nama Resmi Docker Volume |
|---|---|---|
| **Development** | Database MySQL 8.4 lokal | `mindora_mindora_mysql_data` |
| **Development** | Foto profil yang diunggah di lokal | `mindora_mindora_storage_public` |
| **Production** | Database MySQL 8.4 production *(JANGAN DIHAPUS)* | `mindora_mindora_prod_mysql_data` |
| **Production** | Foto profil production *(JANGAN DIHAPUS)* | `mindora_mindora_prod_storage_public` |

### Cara Memeriksa Volume
```powershell
docker volume ls
```
Untuk melihat detail salah satu volume:
```powershell
docker volume inspect mindora_mindora_mysql_data
```

> **PERINGATAN KERAS:**
> **Jangan pernah menjalankan `docker compose down -v`, `docker volume rm`, atau `docker volume prune` tanpa memahami akibatnya.** Opsi `-v` menghapus volume yang terhubung sehingga seluruh akun, jurnal, dan riwayat mood di database bisa hilang permanen.

---

## J. Perintah Docker yang Sering Digunakan (Khusus Development)

Seluruh perintah berikut menggunakan project `-p mindora-dev` dan file `compose.yaml`, sehingga **tidak mengganggu container production (`mindora-prod`)**:

- **Menjalankan & memperbarui tampilan development:**
  ```powershell
  docker compose --env-file .env.docker -p mindora-dev -f compose.yaml up -d --build
  ```
- **Melihat status container development (atau klik `cek-status-mindora-dev.bat`):**
  ```powershell
  docker compose --env-file .env.docker -p mindora-dev -f compose.yaml --profile tools ps
  ```
- **Melihat log container development secara real-time:**
  ```powershell
  docker compose --env-file .env.docker -p mindora-dev -f compose.yaml logs -f app nginx mysql
  ```
- **Menghentikan sementara container development (aman, data tetap tersimpan):**
  ```powershell
  docker compose --env-file .env.docker -p mindora-dev -f compose.yaml --profile tools stop
  ```
- **Memeriksa daftar volume Docker:**
  ```powershell
  docker volume ls
  ```

---

## K. Troubleshooting

### 1. `http://localhost:8080` menampilkan `ERR_CONNECTION_REFUSED`
- **Penyebab:** Container Docker development (`mindora_nginx`, `mindora_app`, `mindora_mysql`) belum menyala, atau Docker Desktop belum berjalan.
- **Solusi:** Pastikan Docker Desktop aktif, lalu jalankan **`jalankan-mindora-dev.bat`** (atau jalankan `docker compose --env-file .env.docker -p mindora-dev -f compose.yaml up -d --build`). Gunakan **`cek-status-mindora-dev.bat`** untuk mengecek statusnya.

### 2. Container tidak mau berjalan saat pertama kali clone
- **Penyebab umum:** File `.env.docker` belum dibuat, `DB_PASSWORD` / `DB_ROOT_PASSWORD` / `APP_KEY` masih kosong, atau volume `mindora_mindora_mysql_data` / `mindora_mindora_storage_public` belum dibuat.
- **Solusi:** Pastikan `.env.docker` sudah disalin dari `.env.docker.example` dan password database terisi, lalu jalankan **`jalankan-mindora-dev.bat`** yang akan otomatis menyiapkan volume dan mengecek konfigurasi.

### 3. Port `8080` atau `8081` sudah digunakan aplikasi lain
- **Penyebab:** Ada aplikasi lain atau container lama yang masih memakai port `8080` / `8081`.
- **Solusi:** Periksa aplikasi yang memakai port dengan `netstat -ano | Select-String ":8080 "`, matikan aplikasi bentrok tersebut, atau ubah sementara nilai `APP_PORT` / `PMA_PORT` di `.env.docker` milik Anda.

### 4. Tampilan lama masih muncul (padahal sudah `git pull`)
- **Penyebab umum:**
  1. Menjalankan prototipe statis lama (`node server.js` atau membuka root `index.html`), bukan Docker Laravel.
  2. Menjalankan Docker tanpa `--build` sehingga container `app` masih memakai image lama berisi `mindora.blade.php` lama.
  3. Cache browser menyimpan CSS/JS lama atau cache view Laravel belum dibersihkan.
- **Solusi:**
  1. Pastikan mengambil kode terbaru dari `main` (`git pull origin main`).
  2. Jalankan **`jalankan-mindora-dev.bat`** (otomatis melakukan `--build`, `php artisan optimize:clear`, dan membuka `http://localhost:8080`).
  3. Jika browser masih menyimpan cache lama, tekan **`Ctrl + Shift + R`** sekali di browser. *(Tidak perlu menghapus database untuk memperbarui tampilan.)*

### 5. Database tidak terhubung atau muncul error tabel belum ada
- **Penyebab:** Container `mysql` masih proses inisialisasi awal, atau pada komputer baru migrasi belum pernah dijalankan.
- **Solusi:** Tunggu hingga `mindora_mysql` berstatus `healthy`, lalu jalankan:
  ```powershell
  docker compose --env-file .env.docker -p mindora-dev -f compose.yaml exec app php artisan migrate --force
  docker compose --env-file .env.docker -p mindora-dev -f compose.yaml exec app php artisan db:seed --force
  ```

### 6. phpMyAdmin tidak bisa masuk atau gagal koneksi ke `mysql`
- **Penyebab:** `mindora_mysql` belum `healthy`, atau password yang dimasukkan tidak sama dengan yang tersimpan saat volume MySQL pertama kali dibuat.
- **Solusi:** Cek status `mindora_mysql` lewat `cek-status-mindora-dev.bat` dan pastikan memakai user `root` atau `DB_USERNAME` dengan password di `.env.docker`.

### 7. CSS atau JavaScript tidak termuat
- **Penyebab:** Container `nginx` gagal membaca folder `public/` atau request halaman tidak melalui `http://localhost:8080`.
- **Solusi:** Jangan membuka file `.blade.php` atau `index.html` langsung dengan klik file di File Explorer. Selalu akses aplikasi melalui `http://localhost:8080` saat Docker development menyala.

---

## L. Version Control (Git & GitHub)

- **Repository GitHub:** `https://github.com/cyber579/Mindora.git`
- **Branch utama:** `main`

### Mengambil kode terbaru dari GitHub
```powershell
git pull origin main
```

### Menyimpan perubahan (commit) dan mengirim ke GitHub (push)
```powershell
git status
git add <nama-file-yang-diubah>
git commit -m "pesan commit"
git push origin main
```

### Pentingnya Menjaga File Environment Tetap Diabaikan Git
File `.gitignore` mengecualikan `.env`, `.env.docker`, `.env.production`, dan file backup `.tar.gz`/`.sql` agar kredensial pribadi dan backup database tidak pernah terunggah ke GitHub. Hanya file contoh (`.env.docker.example` dan `.env.production.example`) yang boleh masuk repository.

---

## M. Keamanan

- **Jangan pernah membagikan** isi file `.env`, `.env.docker`, atau `.env.production` kepada siapa pun atau mempostingnya di screenshot/chat publik.
- **Jangan memasukkan** `APP_KEY`, password database, atau `CLOUDFLARE_TUNNEL_TOKEN` ke dalam kode sumber maupun GitHub.
- **Jangan menghapus atau mengutak-atik database/volume production** (`mindora_mindora_prod_mysql_data` dan `mindora_mindora_prod_storage_public`).
- **Jangan menjalankan** `docker compose down -v` atau `php artisan migrate:fresh` pada database yang berisi data penting.
