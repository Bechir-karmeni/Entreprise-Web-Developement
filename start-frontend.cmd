@echo off
rem Starts the NutriDay website on http://localhost:5173 (the backend must be running too).
setlocal
cd /d "%~dp0frontend"

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found. Install Node.js 22 or 24 LTS, then open a new terminal.
  goto :end
)
echo Installing packages (first run takes a minute)...
call npm install
if errorlevel 1 goto :end
echo Open http://localhost:5173 in your browser.
call npm run dev

:end
endlocal
pause
