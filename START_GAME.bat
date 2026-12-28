@echo off
cd /d "%~dp0"
echo Starting IIT BHAUTI on http://127.0.0.1:8080  (close this window to stop)
start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:8080"
node serve.mjs 8080
pause
