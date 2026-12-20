@echo off
setlocal
cd /d "%~dp0"

echo ============================================================================
echo   MINDORA - CEK STATUS DEVELOPMENT LOKAL (mindora-dev)
echo ============================================================================
echo.

docker info >nul 2>&1
if errorlevel 1 (
    echo [STATUS DOCKER] Docker Desktop TIDAK berjalan.
    echo Silakan buka Docker Desktop terlebih dahulu.
    echo.
    pause
    exit /b 1
)

echo [1] Status Container mindora-dev:
docker compose --env-file .env.docker -p mindora-dev -f compose.yaml --profile tools ps
echo.

echo [2] Status Volume Development:
docker volume inspect mindora_mindora_mysql_data --format "  - Database dev : {{.Name}} (Siap)" 2>nul || echo   - Database dev : BELUM ADA (akan dibuat saat jalankan-mindora-dev.bat)
docker volume inspect mindora_mindora_storage_public --format "  - Storage dev  : {{.Name}} (Siap)" 2>nul || echo   - Storage dev  : BELUM ADA (akan dibuat saat jalankan-mindora-dev.bat)
echo.

echo [3] Uji Koneksi http://localhost:8080/up :
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:8080/up' -UseBasicParsing -TimeoutSec 5; Write-Host ('  - HTTP Status: ' + $r.StatusCode + ' (Aplikasi lokal merespons normal)') } catch { Write-Host '  - GAGAL terhubung ke http://localhost:8080. Jalankan jalankan-mindora-dev.bat terlebih dahulu.' }"
echo.
pause
endlocal
