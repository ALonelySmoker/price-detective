@echo off
title Price Detective - Server Jaringan Lokal
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_server.ps1" -Port 8080
pause
