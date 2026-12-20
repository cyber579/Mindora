@echo off
setlocal
cd /d "%~dp0"

echo ============================================================================
echo   MINDORA - MEMBUKA WEBSITE PRODUCTION
echo ============================================================================
echo.
echo   Alamat yang dibuka : https://mindora.allyspace.my.id
echo   Catatan penting    :
echo   - Halaman ini adalah WEBSITE PRODUCTION yang memakai DATABASE PRODUCTION.
echo   - Membuka link ini TIDAK menjalankan atau memakai database Docker lokal.
echo   - Script ini aman dan tidak mengubah container atau database apa pun.
echo.
echo   (Untuk menjalankan development lokal di http://localhost:8080,
echo    gunakan script: jalankan-mindora-dev.bat)
echo.

start "" "https://mindora.allyspace.my.id"

echo Browser sedang diarahkan ke https://mindora.allyspace.my.id ...
echo.
endlocal
