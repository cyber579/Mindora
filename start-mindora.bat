@echo off
cd /d "%~dp0"
echo Starting Mindora at http://localhost:8080 ...
start "" cmd /c "timeout /t 1 /nobreak >nul & start "" http://localhost:8080"
node server.js
if errorlevel 1 pause
