@echo off
setlocal
cd /d "%~dp0"
echo ========================================
echo  Paper Reader v1.2.0 Build
echo ========================================

echo [1/4] Creating icon...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0create-icon.ps1"
if %errorlevel% neq 0 goto :fail

echo [2/4] Building web UI...
cd /d "%~dp0.."
call npm run build
if %errorlevel% neq 0 goto :fail

echo [3/4] Copying web assets...
if exist "pet\www" rmdir /s /q "pet\www"
xcopy /E /I /Y "dist\*" "pet\www\" >nul

echo [4/4] Publishing WPF application...
cd /d "%~dp0"
dotnet publish FloatingPet.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true
if %errorlevel% neq 0 goto :fail

set PUBLISH=bin\Release\net8.0-windows\win-x64\publish
if exist "release" rmdir /s /q "release"
mkdir "release"
xcopy /E /I /Y "%PUBLISH%\*" "release\" >nul
copy /Y "release\PaperReader.exe" "PaperReader.exe" >nul

echo.
echo ========================================
echo  Build successful!
echo  Run from: %~dp0release\PaperReader.exe
echo  (PaperReader.exe requires www folder alongside)
echo ========================================
pause
exit /b 0

:fail
echo.
echo Build failed!
pause
exit /b 1
