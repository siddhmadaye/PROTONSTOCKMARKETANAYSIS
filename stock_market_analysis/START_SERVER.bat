@echo off
echo ========================================
echo   PROTON Stock Market Analysis Server
echo   Starting Backend API Server...
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH!
    echo Please install Python from https://www.python.org/
    pause
    exit /b 1
)

echo [INFO] Python found!
echo.

REM Check if virtual environment exists
if not exist ".venv" (
    echo [INFO] Creating virtual environment...
    python -m venv .venv
    echo [SUCCESS] Virtual environment created!
    echo.
)

REM Activate virtual environment
echo [INFO] Activating virtual environment...
call .venv\Scripts\activate.bat

REM Install/Update dependencies
echo [INFO] Installing required packages...
python -m pip install --upgrade pip
pip install -r requirements.txt

echo.
echo ========================================
echo   Starting Flask Server on Port 5050
echo   Access the API at: http://localhost:5050
echo ========================================
echo.
echo [TIP] Keep this window open while using the web app
echo [TIP] Press Ctrl+C to stop the server
echo.

REM Start the Flask server
python app.py

pause
