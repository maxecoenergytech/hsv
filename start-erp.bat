@echo off
title Vasudha PMS — Start Server
cd /d "%~dp0"
echo Starting Vasudha PMS (Hotel Serenity Villa ERP)...
start "" "http://localhost:3000/login"
call pnpm --filter @aranya/web dev
pause
