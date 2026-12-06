@echo off
cd /d "%~dp0"
start "" python webui.py --port 8765
timeout /t 2 >nul
cd web
npm run dev
