@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 화성 카드매출 - 시험 실행
set PYEXE=
if exist "%~dp0_pypath.txt" set /p PYEXE=<"%~dp0_pypath.txt"
if defined PYEXE if not exist "%PYEXE%" set PYEXE=
if not defined PYEXE if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set PYEXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe
if not defined PYEXE if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" set PYEXE=%LOCALAPPDATA%\Programs\Python\Python311\python.exe
if not defined PYEXE if exist "C:\Python312\python.exe" set PYEXE=C:\Python312\python.exe
if not defined PYEXE goto nopy
"%PYEXE%" "%~dp0run_semplus.py"
echo.
pause
exit /b %ERRORLEVEL%

:nopy
echo.
echo [!] Python 3.12 not found.
echo     https://www.python.org/downloads/windows/
echo     Python 3.12.10 - Windows installer 64-bit
echo.
pause
exit /b 1
