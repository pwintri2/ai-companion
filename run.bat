@echo off
REM AI Companion launcher for Windows

set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%"

if not exist venv (
  echo Creating virtual environment...
  python -m venv venv
)

call venv\Scripts\activate.bat
python -m pip install -q -r requirements.txt

set PYTHONUNBUFFERED=1
python app.py %*
