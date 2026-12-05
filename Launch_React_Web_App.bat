@echo off
setlocal

title LiftDaFrame — Smooth. Upscale. Remaster.

:: Navigate to the directory containing this BAT file
cd /d "%~dp0"

if errorlevel 1 (
    echo ERROR: Cannot access application directory.
    pause
    exit /b 1
)

echo =========================================================
echo  Starting LiftDaFrame Studio
echo  Smooth. Upscale. Remaster. (120 FPS + 4K RTX + DLSS 5)
echo  URL: http://localhost:3005
echo =========================================================
echo.

:: Verify server.js exists
if not exist "%~dp0server.js" (
    echo ERROR: server.js not found in:
    echo %~dp0
    pause
    exit /b 1
)

:: Open browser after a short 2-second delay so server is ready
start /b cmd /c "timeout /t 2 /nobreak >nul && start "" http://localhost:3005"

:: Start Node.js server
node "%~dp0server.js"

echo.
echo LiftDaFrame Studio has stopped.
pause
