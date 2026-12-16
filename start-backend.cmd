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
rem "localhost" can reach another PostgreSQL on IPv6 (::1); 127.0.0.1 always reaches the Docker database.
powershell -NoProfile -Command "$t=Get-Content .env -Raw; if ($t -match 'localhost:5432') { ($t -replace 'localhost:5432','127.0.0.1:5432') | Set-Content -NoNewline -Encoding ascii .env }"

where docker >nul 2>nul
if errorlevel 1 (
  echo [INFO] Docker was not found. Using a PostgreSQL server on 127.0.0.1:5432 with the values from .env.
  goto :run
)
rem Docker Desktop must be running (the "docker" command alone is not enough).
docker info >nul 2>nul
if not errorlevel 1 goto :dockerready
echo Docker Desktop is not running. Starting it...
if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" (
  start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
) else (
  echo [ERROR] Docker Desktop was not found. Open it from the Start menu, wait until it says "Engine running", then run this file again.
  goto :end
)
echo Waiting for Docker Desktop to be ready (this can take a minute)...
set /a DOCKERWAIT=0
:waitdocker
timeout /t 5 /nobreak >nul
docker info >nul 2>nul
if not errorlevel 1 goto :dockerready
set /a DOCKERWAIT+=5
if %DOCKERWAIT% lss 180 goto :waitdocker
echo [ERROR] Docker Desktop did not start within 3 minutes. Open it from the Start menu, wait until it says "Engine running", then run this file again.
goto :end
:dockerready
echo Starting PostgreSQL in Docker...
docker compose up -d postgres
if errorlevel 1 (
  echo [ERROR] Docker could not start PostgreSQL. Open Docker Desktop, wait until it says "running", then run this file again.
  goto :end
)
rem An older backend container from "docker compose up -d" would keep port 8080 busy.
docker compose stop backend >nul 2>nul
docker compose rm -f backend >nul 2>nul
echo Waiting for the database...
set /a DBWAIT=0
:waitdb
docker compose exec -T postgres pg_isready >nul 2>nul
if not errorlevel 1 goto :dbready
timeout /t 2 /nobreak >nul
set /a DBWAIT+=2
if %DBWAIT% lss 60 goto :waitdb
echo [WARNING] The database did not answer within 60 seconds. Trying to start the backend anyway.
:dbready

:run
rem Port 8080 must be free, otherwise an older backend keeps answering the website.
netstat -ano | findstr /r /c:":8080 .*LISTENING" >nul
if errorlevel 1 goto :portfree
echo.
echo [WARNING] Port 8080 is already used (an older backend?):
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":8080 .*LISTENING"') do tasklist /fi "PID eq %%p" /fo list | findstr /b "Image PID"
choice /m "Stop these programs now so the current backend can start"
if errorlevel 2 (
  echo Close those programs yourself, then run this file again.
  goto :end
)
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":8080 .*LISTENING"') do taskkill /pid %%p /f
timeout /t 2 /nobreak >nul
netstat -ano | findstr /r /c:":8080 .*LISTENING" >nul
if not errorlevel 1 (
  echo [ERROR] Port 8080 is still in use. If Docker Desktop holds it, run: docker compose down
  goto :end
)
:portfree

echo Starting the backend on http://localhost:8080 ...
echo The 6-digit sign-up code is printed in this window (MAIL_MODE=log).
cd backend
rem The output is also saved to backend.log, so check-setup.cmd can show the last lines.
powershell -NoProfile -ExecutionPolicy Bypass -Command "Set-Content -LiteralPath '..\backend.log' -Value '' -Encoding UTF8; & mvn spring-boot:run 2>&1 | ForEach-Object { $l = \"$_\"; $l; Add-Content -LiteralPath '..\backend.log' -Value $l -Encoding UTF8 }"
echo.
echo If you see "password authentication failed": the database was created earlier with another password.
echo Reset it (this deletes the local data):  docker compose down -v   and run this file again.

:end
endlocal
pause
