@echo off
rem Starts the NutriDay backend on Windows: creates .env if needed, starts PostgreSQL in Docker, runs Spring Boot.
setlocal
cd /d "%~dp0"

where mvn >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Maven was not found. Install Maven 3.9+ and Java 21, then open a new terminal.
  goto :end
)

if exist ".env" goto :haveenv
echo Creating .env with local development settings...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$j=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N'); $r=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N'); (Get-Content '.env.example') -replace '^POSTGRES_PASSWORD=.*','POSTGRES_PASSWORD=nutriday-local' -replace '^DATABASE_PASSWORD=.*','DATABASE_PASSWORD=nutriday-local' -replace '^JWT_SECRET=.*',('JWT_SECRET='+$j) -replace '^REFRESH_TOKEN_SECRET=.*',('REFRESH_TOKEN_SECRET='+$r) -replace '^MAIL_MODE=.*','MAIL_MODE=log' | Set-Content -Encoding ascii '.env'"
if not exist ".env" (
  echo [ERROR] Could not create .env. Copy .env.example to .env and fill it in by hand.
  goto :end
)
:haveenv

where docker >nul 2>nul
if errorlevel 1 (
  echo [INFO] Docker was not found. Using a PostgreSQL server on localhost:5432 with the values from .env.
  goto :run
)
echo Starting PostgreSQL in Docker...
docker compose up -d postgres
if errorlevel 1 (
  echo [ERROR] Docker could not start PostgreSQL. Open Docker Desktop, wait until it says "running", then run this file again.
  goto :end
)
rem An older backend container from "docker compose up -d" would keep port 8080 busy.
docker compose stop backend >nul 2>nul
echo Waiting for the database...
timeout /t 5 /nobreak >nul

:run
rem Port 8080 must be free, otherwise an older backend keeps answering the website.
set "PORTPID="
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":8080 .*LISTENING"') do set "PORTPID=%%p"
if not defined PORTPID goto :portfree
echo.
echo [WARNING] Port 8080 is already used by another program (an older backend?):
tasklist /fi "PID eq %PORTPID%"
choice /m "Stop that program now so the current backend can start"
if errorlevel 2 (
  echo Close that program yourself, then run this file again.
  goto :end
)
taskkill /pid %PORTPID% /f
timeout /t 2 /nobreak >nul
:portfree

echo Starting the backend on http://localhost:8080 ...
echo The 6-digit sign-up code is printed in this window (MAIL_MODE=log).
cd backend
call mvn spring-boot:run
echo.
echo If you see "password authentication failed": the database was created earlier with another password.
echo Reset it (this deletes the local data):  docker compose down -v   and run this file again.

:end
endlocal
pause
