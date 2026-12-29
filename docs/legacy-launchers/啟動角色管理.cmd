@echo off
cd /d "%~dp0"
set "voice_server=voice_server.py"
if not exist "%voice_server%" set "voice_server=..\voice_server.py"
where python >nul 2>&1
if errorlevel 1 (
    py -3 "%voice_server%"
) else (
    python "%voice_server%"
)
if errorlevel 1 pause
