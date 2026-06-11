@echo off
title Jobsy Workspace Runner
echo ===================================================
echo               Jobsy Local Startup
echo ===================================================
echo.
cd /d "%~dp0"

:: Check and install root dependencies
if not exist "node_modules" (
    echo [Jobsy] Installing root workspace dependencies...
    call npm install
)

:: Check and install server dependencies
if not exist "server\node_modules" (
    echo [Jobsy] Installing server dependencies...
    call npm install --prefix server
)

:: Check and install client dependencies
if not exist "client\node_modules" (
    echo [Jobsy] Installing client dependencies...
    call npm install --prefix client
)

echo.
echo [Jobsy] Starting Server and Client concurrently...
echo [Jobsy] Client is available on: http://localhost:3000
echo [Jobsy] Server API running on:  http://localhost:5000
echo.
call npm run dev
pause
