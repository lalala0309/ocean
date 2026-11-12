
@echo off
setlocal

cd /d "%~dp0"

echo =======================================
echo  OCEAN - SEPAY DEVELOPMENT
echo =======================================
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-sepay-dev.ps1"

echo.
pause
endlocal
