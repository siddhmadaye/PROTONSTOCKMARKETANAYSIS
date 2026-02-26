@echo off
echo ========================================
echo   PROTON Stock Market Analysis
echo   Opening Web Interface...
echo ========================================
echo.

REM Get the current directory
set "WEB_DIR=%~dp0web_ui"

REM Check if index.html exists
if not exist "%WEB_DIR%\index.html" (
    echo [ERROR] index.html not found in web_ui folder!
    pause
    exit /b 1
)

echo [INFO] Opening website in your default browser...
echo [INFO] Location: %WEB_DIR%\index.html
echo.
echo ========================================
echo   IMPORTANT INSTRUCTIONS
echo ========================================
echo.
echo 1. Make sure the backend server is running
echo    (Run START_SERVER.bat in another window)
echo.
echo 2. The website will open in your browser
echo.
echo 3. If you see "Server Offline" errors:
echo    - Check if START_SERVER.bat is running
echo    - Wait 10-15 seconds for server to start
echo    - Refresh the webpage
echo.
echo ========================================
echo.

REM Open the website in default browser
start "" "%WEB_DIR%\index.html"

echo [SUCCESS] Website opened!
echo.
pause
