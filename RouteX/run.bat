@echo off
echo ================================
echo   RouteX - Starting Server...
echo ================================

cd backend\src

echo Compiling Java files...
javac *.java

if %errorlevel% neq 0 (
    echo.
    echo ERROR: Compilation failed. Make sure Java JDK is installed.
    echo Download from: https://adoptium.net
    pause
    exit /b 1
)

echo Compilation successful!
echo.
echo Starting server on port 8080...
echo Open frontend\index.html in your browser.
echo Press Ctrl+C to stop the server.
echo.

start "" "..\..\frontend\index.html"
java Main

pause
