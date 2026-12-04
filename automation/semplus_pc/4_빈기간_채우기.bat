@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 화성 카드매출 - 빈 기간 채우기
set PYEXE=
if exist "%~dp0_pypath.txt" set /p PYEXE=<"%~dp0_pypath.txt"
if defined PYEXE if not exist "%PYEXE%" set PYEXE=
if not defined PYEXE if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set PYEXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe
if not defined PYEXE if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" set PYEXE=%LOCALAPPDATA%\Programs\Python\Python311\python.exe
if not defined PYEXE if exist "C:\Python312\python.exe" set PYEXE=C:\Python312\python.exe
if not defined PYEXE goto nopy
echo ============================================================
echo  BACKFILL - 2026-11-19 ~ today
echo ============================================================
echo.
set FROM=
set TO=
set /p FROM=start date e.g. 2026-11-19 : 
set /p TO=end date blank=today : 
echo.
"%PYEXE%" "%~dp0run_semplus.py" --backfill "%FROM%" "%TO%"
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
