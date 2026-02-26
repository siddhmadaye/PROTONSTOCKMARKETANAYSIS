@echo off
TITLE PROTON Stock Market Analysis - Launcher
COLOR 0B

echo =======================================================
echo    PROTON STOCK MARKET ANALYSIS - SYSTEM START
echo =======================================================
echo.

:: Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Please install Python.
    pause
    exit /b 1
)

:: Activation of Virtual Environment if it exists
if exist ".venv\Scripts\activate.bat" (
    echo [INFO] Activating .venv...
    call .venv\Scripts\activate.bat
)

echo [1/2] Launching Backend Server on Port 5050...
echo [HINT] This window will show server logs. Keep it open!
echo.

:: Start browser after a short delay
start /b cmd /c "timeout /t 5 /nobreak > nul && start http://127.0.0.1:5501"

:: Run server in foreground to keep window alive and show logs
:: Using -u for unbuffered output to ensure logs show up instantly
python -u app.py

echo.
echo Server stopped.
pause
