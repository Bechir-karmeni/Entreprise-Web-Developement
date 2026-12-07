@echo off
rem Shows the latest 6-digit code (sign-up, Google sign-in or password reset) from backend.log.
rem Works while MAIL_MODE=log, where codes are printed instead of emailed.
cd /d "%~dp0"
if not exist "backend.log" (
  echo backend.log not found. Start the backend with start-backend.cmd first.
  goto :end
)
powershell -NoProfile -Command "$m = Select-String -Path backend.log -Pattern 'code for (\S+): (\d{6})' | Select-Object -Last 1; if ($m) { 'Latest code: ' + $m.Matches[0].Groups[2].Value + '   (for ' + $m.Matches[0].Groups[1].Value + ')' } else { 'No code yet. Sign up or click Send a new code, then run this again.' }"
:end
pause
