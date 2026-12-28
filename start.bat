@echo off
title MahiSpark Local Server
cd /d "%~dp0"
echo Starting MahiSpark website...
start "" http://localhost:8080
python server.py
pause
