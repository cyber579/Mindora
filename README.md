# Mindora — Mental Wellness Journal

Mindora adalah aplikasi web jurnal kesehatan mental yang membantu pengguna mencatat kondisi emosional sehari-hari, menulis dan mengelola jurnal pribadi, meninjau riwayat suasana hati, serta memahami pola emosional melalui visualisasi statistik.

Aplikasi ini dirancang dengan pendekatan yang sederhana, intuitif, responsif di desktop maupun perangkat mobile, serta memperhatikan kenyamanan dan privasi pengguna. Mindora berfungsi sebagai alat pendukung refleksi diri sehari-hari dan bukan alat diagnosis medis maupun pengganti layanan profesional kesehatan mental.

---

## Fitur Utama

### Autentikasi dan Pengelolaan Pengguna
- Registrasi dan login pengguna berbasis sesi Laravel.
- Autentikasi menggunakan akun Google (Google OAuth).
- Pemulihan kata sandi melalui tautan reset password via email.
- Pengelolaan profil pengguna, bio singkat, preset avatar, serta unggah foto profil.

### Pencatatan Mood Harian
- Mendukung enam kategori mood yang masing-masing bersifat independen:
  - Happy 😄
  - Good 🙂
  - Neutral 😐
  - Tired 😔
  - Sad 😢
  - Angry 😠
- Aturan satu kali mood check-in per pengguna untuk setiap tanggal kalender lokal.
- Pemberian pesan motivasi hangat sesuai kategori mood yang dipilih.
- Sistem anti-pengulangan pesan motivasi berdasarkan riwayat check-in terbaru per pengguna.

### Jurnal Pribadi
- Membuat, membaca, menyunting, mencari, menyaring tanggal, dan menghapus entri jurnal.
- Menautkan entri jurnal dengan check-in mood pengguna apabila tersedia.
- Fitur **Journal Privacy** melalui tombol Eye Toggle di Dashboard untuk menyembunyikan atau menampilkan kembali pratinjau jurnal dalam satu sesi tab.
- Ilustrasi bunny bertema *"Oops... No Peeking!"* saat pratinjau jurnal disembunyikan.

### Riwayat dan Statistik Mood
- Riwayat mood check-in dalam tampilan kalender bulanan dan lini masa kronologis.
- Statistik distribusi dan frekuensi mood berdasarkan periode waktu (7, 30, dan 90 hari).
- Grafik **Mood Trends Over Time** dengan enam kategori mood terpisah, termasuk pemisahan penuh antara kategori **Sad** dan **Angry**.
- Visualisasi grafik interaktif yang responsif untuk layar desktop dan mobile.

### Pengalaman Pengguna
- Sapaan Dashboard dinamis sesuai waktu lokal pengguna (*Good morning*, *Good afternoon*, *Good evening*, *Good night*).
- Penanganan timezone pengguna berbasis timezone IANA browser dengan fallback aman ke `Asia/Jakarta`.
- Antarmuka responsif untuk desktop dan perangkat mobile.
- Identitas visual pastel Mindora dengan elemen *bunny-inspired*.

---

## Teknologi yang Digunakan

| Kategori | Teknologi |
|---|---|
| Backend | PHP 8.5, Laravel 13 |
| Frontend | HTML5, Laravel Blade, Vanilla JavaScript |
| Styling | CSS3 |
| Database | MySQL 8.4 |
| Web Server | Nginx |
| Containerization | Docker dan Docker Compose |
| Akses Eksternal | Cloudflare Tunnel |
| Autentikasi | Laravel Authentication dan Google OAuth |
| Visualisasi Grafik | Chart.js |

---

## Struktur Direktori Proyek

```text
Mindora/
├── app/
│   ├── Http/
│   │   ├── Controllers/
│   │   └── Middleware/
│   ├── Models/
│   ├── Providers/
│   └── Support/
├── bootstrap/
├── config/
├── database/
│   ├── factories/
│   ├── migrations/
│   └── seeders/
├── docker/
│   └── nginx/
├── public/
│   ├── assets/
│   ├── css/
│   ├── data/
│   └── js/
├── resources/
│   └── views/
├── routes/
├── storage/
├── tests/
├── buka-mindora-production.bat
├── cek-status-mindora-dev.bat
├── compose.production.yaml
├── compose.yaml
├── Dockerfile
├── jalankan-mindora-dev.bat
├── .dockerignore
└── README.md
```

Penjelasan singkat direktori utama:
- `app/`: Logika aplikasi, controller HTTP/API, middleware, model Eloquent, service provider, dan utilitas dukungan (seperti pengelolaan timezone).
- `database/`: Migration skema serta trigger database, seeder data awal mood/pesan motivasi, dan factory untuk pengujian.
- `public/`: Asset publik aplikasi yang berisi stylesheet CSS, katalog visual mood, modul JavaScript frontend, dan gambar statis.
- `resources/views/`: Template halaman web berbasis Laravel Blade.
- `routes/`: Definisi route web dan API aplikasi.
- `tests/`: Kumpulan pengujian otomatis (*unit* dan *feature tests*).
- `docker/`: File konfigurasi pendukung layanan Docker seperti Nginx.

---

## Cara Mengakses Aplikasi

### Akses Production
Mindora versi production dapat diakses secara langsung melalui browser dengan koneksi internet pada alamat resmi:

https://mindora.allyspace.my.id

### Akses Development Lokal
Lingkungan development lokal dijalankan menggunakan Docker Compose (`compose.yaml`) dan dapat diakses melalui `http://localhost:8080`. Tersedia tiga skrip pembantu Windows pada direktori utama:

- `jalankan-mindora-dev.bat`: Menyiapkan volume development, membangun image terbaru, menyalakan container lokal (`app`, `nginx`, `mysql`), menjalankan migration serta seeder development, lalu membuka `http://localhost:8080`.
- `cek-status-mindora-dev.bat`: Memeriksa status container development, volume database/storage lokal, serta koneksi HTTP ke `http://localhost:8080/up`.
- `buka-mindora-production.bat`: Membuka URL website production (`https://mindora.allyspace.my.id`) langsung di browser.

---

## Panduan Menjalankan Proyek Secara Lokal

### Prasyarat
- Docker Desktop dan Docker Compose.
- MySQL melalui konfigurasi container Docker proyek (`compose.yaml`).
- PHP dan Composer (opsional apabila ingin menjalankan perintah Artisan/Composer secara langsung di luar container).

### Langkah Menjalankan
1. Clone repository Mindora dari GitHub:
   ```bash
   git clone https://github.com/cyber579/Mindora.git
   ```
2. Masuk ke direktori proyek:
   ```bash
   cd Mindora
   ```
3. Siapkan konfigurasi environment development dari template `.env.docker.example` dengan menyalinnya menjadi `.env.docker`, lalu isi nilai `DB_PASSWORD` dan `DB_ROOT_PASSWORD` untuk lingkungan lokal (pada Windows, skrip development juga akan membuat salinan awal bila belum tersedia):
   ```powershell
   Copy-Item .env.docker.example .env.docker
   ```
4. Jalankan lingkungan development menggunakan skrip atau Docker Compose:
   ```powershell
   .\jalankan-mindora-dev.bat
   ```
   Atau langsung melalui Docker Compose:
   ```bash
   docker compose --env-file .env.docker -p mindora-dev -f compose.yaml up -d --build
   ```
5. Buka aplikasi development pada browser melalui alamat:
   ```text
   http://localhost:8080
   ```

---

## Informasi Akademik Proyek

- **Nama Proyek:** Mindora — Mental Wellness Journal
- **Nama Kelompok:** Newjeans
- **Institusi:** Universitas Islam Indonesia
- **Tahun Akademik:** 2026
- **Mata Kuliah:**
  - Pengembangan Aplikasi Berbasis Web
  - Sistem Jaringan Komputer

Mindora merupakan proyek kelompok yang dikerjakan dan dikembangkan oleh Kelompok Newjeans sebagai bagian dari Tugas Besar Mata Kuliah Pengembangan Aplikasi Berbasis Web dan Sistem Jaringan Komputer, Universitas Islam Indonesia, tahun 2026.
