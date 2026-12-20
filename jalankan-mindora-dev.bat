@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ============================================================================
echo   MINDORA - MENJALANKAN DEVELOPMENT LOKAL (mindora-dev)
echo ============================================================================
echo.
echo   Catatan keamanan:
echo   - Script ini HANYA menjalankan environment development "mindora-dev".
echo   - Container, jaringan, dan volume PRODUCTION (mindora-prod) TIDAK disentuh.
echo   - Tidak ada perintah hapus volume atau reset database di dalam script ini.
echo.

rem 1. Pastikan Docker Desktop sedang berjalan
docker info >nul 2>&1
if errorlevel 1 (
    echo [GAGAL] Docker Desktop belum berjalan atau tidak dapat diakses.
    echo Silakan buka Docker Desktop terlebih dahulu, tunggu hingga status Ready,
    echo lalu jalankan ulang jalankan-mindora-dev.bat.
    pause
    exit /b 1
)

rem 2. Siapkan file .env.docker bila baru pertama kali clone dari GitHub
if not exist ".env.docker" (
    if not exist ".env.docker.example" (
        echo [GAGAL] File .env.docker.example tidak ditemukan.
        pause
        exit /b 1
    )
    copy ".env.docker.example" ".env.docker" >nul
    echo [INFO] File .env.docker baru dibuat dari .env.docker.example.
    echo        Silakan buka .env.docker lalu isi DB_PASSWORD dan DB_ROOT_PASSWORD,
    echo        kemudian jalankan ulang jalankan-mindora-dev.bat.
    echo        ^(APP_KEY akan dibuat otomatis jika masih kosong.^)
    pause
    exit /b 0
)

rem 3. Pastikan password database development pada .env.docker tidak kosong
rem    dan buat APP_KEY otomatis ke .env.docker jika masih kosong
powershell -NoProfile -Command "$lines = Get-Content '.env.docker'; $dbPass = ($lines | Where-Object { $_ -match '^DB_PASSWORD=' } | Select-Object -First 1) -replace '^DB_PASSWORD=',''; $dbRoot = ($lines | Where-Object { $_ -match '^DB_ROOT_PASSWORD=' } | Select-Object -First 1) -replace '^DB_ROOT_PASSWORD=',''; if ([string]::IsNullOrWhiteSpace($dbPass) -or [string]::IsNullOrWhiteSpace($dbRoot)) { Write-Host '[PERLU DIISI] DB_PASSWORD atau DB_ROOT_PASSWORD di .env.docker masih kosong.'; Write-Host 'Silakan isi kedua password tersebut di .env.docker, lalu jalankan ulang script ini.'; exit 2 }; $appKeyLine = ($lines | Where-Object { $_ -match '^APP_KEY=' } | Select-Object -First 1); $appKeyVal = if ($appKeyLine) { $appKeyLine -replace '^APP_KEY=','' } else { '' }; if ([string]::IsNullOrWhiteSpace($appKeyVal)) { $b = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $k = 'base64:' + [Convert]::ToBase64String($b); $updated = $lines | ForEach-Object { if ($_ -match '^APP_KEY=') { 'APP_KEY=' + $k } else { $_ } }; if (-not ($lines | Where-Object { $_ -match '^APP_KEY=' })) { $updated += ('APP_KEY=' + $k) }; [System.IO.File]::WriteAllLines((Resolve-Path '.env.docker').Path, [string[]]$updated); Write-Host '[INFO] APP_KEY baru berhasil dibuat otomatis di .env.docker.' }"
if errorlevel 1 (
    pause
    exit /b 1
)

rem 4. Pastikan volume development sudah ada (tidak menyentuh volume production)
docker volume inspect mindora_mindora_mysql_data >nul 2>&1
if errorlevel 1 (
    echo [INFO] Membuat volume database development: mindora_mindora_mysql_data ...
    docker volume create mindora_mindora_mysql_data >nul
)

docker volume inspect mindora_mindora_storage_public >nul 2>&1
if errorlevel 1 (
    echo [INFO] Membuat volume storage development: mindora_mindora_storage_public ...
    docker volume create mindora_mindora_storage_public >nul
)

rem 5. Build ulang dan nyalakan container development (app, nginx, mysql)
echo [1/4] Membangun image terbaru dan menyalakan container mindora-dev ...
docker compose --env-file .env.docker -p mindora-dev -f compose.yaml up -d --build
if errorlevel 1 (
    echo [GAGAL] Docker Compose gagal menyalakan container mindora-dev.
    pause
    exit /b 1
)

rem 6. Tunggu container mysql dan app siap (maksimal 60 detik)
echo [2/4] Menunggu MySQL dan Laravel PHP-FPM siap ...
set /a WAIT_COUNT=0
:wait_loop
set "MYSQL_HEALTH="
set "APP_HEALTH="
for /f "delims=" %%H in ('docker inspect -f "{{.State.Health.Status}}" mindora_mysql 2^>nul') do set "MYSQL_HEALTH=%%H"
for /f "delims=" %%H in ('docker inspect -f "{{.State.Health.Status}}" mindora_app 2^>nul') do set "APP_HEALTH=%%H"

if "!MYSQL_HEALTH!"=="healthy" if "!APP_HEALTH!"=="healthy" goto containers_ready

set /a WAIT_COUNT+=1
if !WAIT_COUNT! GEQ 20 (
    echo [PERINGATAN] Container membutuhkan waktu lebih lama dari biasanya.
    echo Jalankan cek-status-mindora-dev.bat untuk memeriksa detail statusnya.
    pause
    exit /b 1
)
timeout /t 3 /nobreak >nul
goto wait_loop

:containers_ready
echo [3/4] Membersihkan cache view Laravel dan menjalankan migrasi aman ...

docker compose --env-file .env.docker -p mindora-dev -f compose.yaml exec -T app php artisan optimize:clear
docker compose --env-file .env.docker -p mindora-dev -f compose.yaml exec -T app php artisan migrate --force
docker compose --env-file .env.docker -p mindora-dev -f compose.yaml exec -T app php artisan db:seed --force

echo.
echo [4/4] Mindora Development siap di http://localhost:8080
echo       (Untuk phpMyAdmin development, jalankan profile tools pada port 8081)
echo.

start "" "http://localhost:8080"
endlocal
