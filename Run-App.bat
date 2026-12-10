@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Starting local server on http://localhost:8080 (close this window to stop)
where python >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 2 >nul & start http://localhost:8080/index.html"
  python -m http.server 8080 --bind 127.0.0.1
  goto :eof
)
where py >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 2 >nul & start http://localhost:8080/index.html"
  py -m http.server 8080 --bind 127.0.0.1
  goto :eof
)
echo Python was not found. Opening the file directly (works, but without offline install).
start "" "%~dp0index.html"
