@echo off
cd /d "%~dp0"
echo Starting auto-push to https://github.com/maxecoenergytech/hsv.git ...
:loop
git add -A
git diff --cached --quiet
if %errorlevel% neq 0 (
    git commit -m "Auto-sync: %date% %time%"
    git push origin main
)
timeout /t 30 /nobreak > nul
goto loop
