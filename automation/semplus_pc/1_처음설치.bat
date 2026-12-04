@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo step1-start> "%~dp0_batstep.txt"
title 화성 카드매출 - 처음 설치
set PYEXE=
if exist "%~dp0_pypath.txt" set /p PYEXE=<"%~dp0_pypath.txt"
if defined PYEXE if not exist "%PYEXE%" set PYEXE=
if not defined PYEXE if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set PYEXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe
if not defined PYEXE if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" set PYEXE=%LOCALAPPDATA%\Programs\Python\Python311\python.exe
if not defined PYEXE if exist "C:\Python312\python.exe" set PYEXE=C:\Python312\python.exe
if not defined PYEXE goto nopy
echo step2-pyexe=%PYEXE%>> "%~dp0_batstep.txt"
"%PYEXE%" "%~dp0_setup.py"
echo step3-setup-exit=%ERRORLEVEL% >> "%~dp0_batstep.txt"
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
