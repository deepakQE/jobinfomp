@echo off
cd /d "%~dp0"
title JobInfo MP - Keep this window open
if not defined JOBINFO_TEST start "" /b powershell.exe -NoProfile -Command "for ($i=0; $i -lt 45; $i++) { try { $r=Invoke-WebRequest -UseBasicParsing http://127.0.0.1:3000 -TimeoutSec 15; if ($r.Content -match 'JobInfo') { Start-Process http://127.0.0.1:3000; exit } } catch {} Start-Sleep -Seconds 1 }"
call npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
if errorlevel 1 pause
