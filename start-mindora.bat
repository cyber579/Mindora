@echo off
setlocal
cd /d "%~dp0"

rem ============================================================================
rem start-mindora.bat
rem Membuka website production Mindora (https://mindora.allyspace.my.id).
rem Catatan: Tidak lagi menjalankan prototipe lama server.js di port 8080.
rem Untuk development lokal Docker, jalankan: jalankan-mindora-dev.bat
rem ============================================================================

call "%~dp0buka-mindora-production.bat"
endlocal
