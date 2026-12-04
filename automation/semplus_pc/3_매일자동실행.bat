@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYEXE=
if exist "%~dp0_pypath.txt" set /p PYEXE=<"%~dp0_pypath.txt"
if defined PYEXE if not exist "%PYEXE%" set PYEXE=
if not defined PYEXE if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set PYEXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe
if not defined PYEXE if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" set PYEXE=%LOCALAPPDATA%\Programs\Python\Python311\python.exe
if not defined PYEXE if exist "C:\Python312\python.exe" set PYEXE=C:\Python312\python.exe
if not defined PYEXE goto nopy
"%PYEXE%" "%~dp0run_semplus.py"
exit /b %ERRORLEVEL%

:nopy
if not exist "%~dp0logs" mkdir "%~dp0logs"
echo %DATE% %TIME% python not found >> "%~dp0logs\run_error.txt"
exit /b 1
