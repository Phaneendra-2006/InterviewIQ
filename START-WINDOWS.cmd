@echo off
cd /d "%~dp0"
docker info >nul 2>&1
if errorlevel 1 (
 echo Open Docker Desktop and wait for the Linux engine to start. Then run this file again.
 pause
 exit /b 1
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
if errorlevel 1 (
 echo Startup failed. Check the messages above.
 pause
 exit /b 1
)
echo Keep Docker Desktop running while using InterviewIQ.
pause
