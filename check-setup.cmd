@echo off
rem Collects what is needed to find a setup problem. Copy everything this window shows and send it.
setlocal
cd /d "%~dp0"
echo ===== 1. Code version (should match the latest commit on GitHub) =====
git log --oneline -1
echo.
echo ===== 2. Docker containers =====
docker compose ps
echo.
echo ===== 3. Programs listening on port 8080 =====
netstat -ano | findstr ":8080" | findstr "LISTENING"
echo.
echo ===== 4. Backend answer (must be {"google":false}) =====
curl -s -m 5 http://127.0.0.1:8080/api/auth/providers
echo.
echo.
echo ===== 5. Database ready? =====
docker compose exec -T postgres pg_isready
echo.
echo ===== 6. Settings in .env (passwords and secrets are not shown) =====
if not exist ".env" echo .env is MISSING
if exist ".env" powershell -NoProfile -Command "$e=@{}; Get-Content .env | Where-Object { $_ -match '^[A-Z_]+=' } | ForEach-Object { $k,$v=$_ -split '=',2; $e[$k]=$v }; 'DATABASE_URL=' + $e['DATABASE_URL']; 'DATABASE_USERNAME=' + $e['DATABASE_USERNAME']; 'POSTGRES_USER=' + $e['POSTGRES_USER']; 'MAIL_MODE=' + $e['MAIL_MODE']; 'Passwords match: ' + ($e['DATABASE_PASSWORD'] -eq $e['POSTGRES_PASSWORD']); 'JWT_SECRET length: ' + $e['JWT_SECRET'].Length; 'REFRESH_TOKEN_SECRET length: ' + $e['REFRESH_TOKEN_SECRET'].Length"
echo.
echo ===== 7. Last lines of the backend window (backend.log) =====
if exist "backend.log" (powershell -NoProfile -Command "Get-Content backend.log -Tail 40") else (echo backend.log not found - start the backend with start-backend.cmd)
echo.
echo ===== End. Copy everything above and send it. =====
endlocal
pause
