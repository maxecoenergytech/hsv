@echo off
title Vasudha PMS — Windows Setup
cd /d "%~dp0"
echo ====================================================
echo   Vasudha PMS — Local Windows Setup
echo   Developed by MaxEco Energy ^& Tech
echo ====================================================

if not exist ".env" copy ".env.example" ".env" > nul
if not exist "packages\db\.env" copy ".env.example" "packages\db\.env" > nul

echo [1/4] Installing workspace packages...
call pnpm install
if %errorlevel% neq 0 (
    echo pnpm not found or install failed. Installing pnpm...
    call npm install -g pnpm
    call pnpm install
)

echo [2/4] Setting up database and seeding demo data...
call pnpm db:push
call pnpm db:seed

echo [3/4] Creating Desktop shortcut (Vasudha PMS)...
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop') + '\Vasudha PMS.lnk'); $s.TargetPath='%~dp0start-erp.bat'; $s.WorkingDirectory='%~dp0'; $s.Save()"

echo [4/4] Starting Vasudha PMS at http://localhost:3000/login ...
call "%~dp0start-erp.bat"
