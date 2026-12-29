@echo off
rem ChungHae - NITTA security access helper. Modes: (none)=setup, on, off
setlocal
title 닛다 보안접속
set "PORTAL=@@PORTAL@@"
set "SITE=@@SITE@@"
set "GP=%ProgramFiles%\Palo Alto Networks\GlobalProtect"
set "CLI=%GP%\pangpcli.exe"
set "APP=%GP%\PanGPA.exe"
set "DIR=%LOCALAPPDATA%\ChungHae"
set "ME=%DIR%\nitta.cmd"
if /i "%~1"=="on" goto on
if /i "%~1"=="off" goto off

:setup
echo.
echo  [닛다 보안접속] 이 PC를 준비합니다.
echo.
if exist "%APP%" goto register
echo  보안 프로그램 GlobalProtect 가 없습니다. 닛다 내려받기 화면을 엽니다.
echo.
echo   1. 닛다에서 받은 아이디와 비밀번호로 로그인합니다.
echo   2. Windows 64 bit 용 GlobalProtect 를 내려받아 설치합니다.
echo   3. 설치가 끝나면 이 창으로 돌아와 아무 키나 누릅니다.
echo.
start "" "https://%PORTAL%/"
:waitapp
pause
if exist "%APP%" goto register
echo.
echo  아직 설치되지 않았습니다. 설치를 마친 뒤 아무 키나 눌러 주세요. 그만두려면 창을 닫으세요.
goto waitapp

:register
if not exist "%DIR%" mkdir "%DIR%"
copy /y "%~f0" "%ME%" >nul
if errorlevel 1 goto regfail
reg add "HKCU\Software\Classes\chjknitta-on" /ve /d "URL:ChungHae NITTA on" /f >nul
if errorlevel 1 goto regfail
reg add "HKCU\Software\Classes\chjknitta-on" /v "URL Protocol" /d "" /f >nul
if errorlevel 1 goto regfail
reg add "HKCU\Software\Classes\chjknitta-on\shell\open\command" /ve /d "cmd.exe /c \"\"%ME%\" on\"" /f >nul
if errorlevel 1 goto regfail
reg add "HKCU\Software\Classes\chjknitta-off" /ve /d "URL:ChungHae NITTA off" /f >nul
if errorlevel 1 goto regfail
reg add "HKCU\Software\Classes\chjknitta-off" /v "URL Protocol" /d "" /f >nul
if errorlevel 1 goto regfail
reg add "HKCU\Software\Classes\chjknitta-off\shell\open\command" /ve /d "cmd.exe /c \"\"%ME%\" off\"" /f >nul
if errorlevel 1 goto regfail
echo.
echo  준비가 끝났습니다. 이제 발주 화면의 [보안접속 켜기] 와 [발주 완료] 단추를 쓸 수 있습니다.
if exist "%CLI%" goto setupdone
echo.
echo  이 PC의 GlobalProtect 에는 자동 연결/해제 명령이 없습니다.
echo  단추를 누르면 GlobalProtect 창이 열리고, 연결과 해제는 창에서 직접 누르셔야 합니다.
:setupdone
echo.
pause
exit /b 0

:regfail
echo.
echo  준비하지 못했습니다. 이 PC에서 설정 저장이 막혀 있을 수 있습니다. 관리자에게 알려 주세요.
echo.
pause
exit /b 1

:on
echo.
echo  닛다 보안접속을 켭니다.
if not exist "%APP%" goto noapp
if not exist "%CLI%" goto onmanual
call :isup
if not errorlevel 1 goto opensite
"%CLI%" -start -portal %PORTAL%
start "" "%APP%"
echo  로그인 창이 뜨면 로그인해 주세요. 연결될 때까지 기다립니다. 최대 2분
set /a N=0
:onwait
timeout /t 3 /nobreak >nul
call :isup
if not errorlevel 1 goto opensite
set /a N+=1
if %N% lss 40 goto onwait
echo.
echo  아직 연결되지 않았습니다. GlobalProtect 창에서 연결 상태를 확인해 주세요.
pause
exit /b 1
:onmanual
start "" "%APP%"
echo.
echo  GlobalProtect 창에서 Connect 를 누르고 로그인해 주세요. 연결 주소: %PORTAL%
echo  연결된 뒤 아무 키나 누르면 다음으로 넘어갑니다.
pause
:opensite
echo  계속합니다.
if not "%SITE%"=="" start "" "%SITE%"
exit /b 0

:off
echo.
echo  닛다 보안접속을 끕니다.
if not exist "%APP%" goto noapp
if not exist "%CLI%" goto offmanual
"%CLI%" -disconnect
set /a N=0
:offwait
timeout /t 2 /nobreak >nul
call :isdown
if not errorlevel 1 goto offdone
set /a N+=1
if %N% lss 8 goto offwait
:offmanual
start "" "%APP%"
echo.
echo  자동으로 꺼졌는지 확인하지 못했습니다.
echo  GlobalProtect 창의 메뉴에서 Disconnect 를 직접 눌러 주세요.
pause
exit /b 1
:offdone
echo  보안접속이 꺼졌습니다.
timeout /t 3 /nobreak >nul
exit /b 0

:noapp
echo.
echo  이 PC에 GlobalProtect 가 없습니다. 발주 화면에서 [이 PC 준비] 를 먼저 해 주세요.
pause
exit /b 1

rem --- status: errorlevel 0 = yes, 1 = no or unknown
:isdown
"%CLI%" -status 2>&1 | findstr /i /c:"disconnected" /c:"not connected" /c:"not running" >nul
exit /b %errorlevel%
:isup
call :isdown
if not errorlevel 1 exit /b 1
"%CLI%" -status 2>&1 | findstr /i /c:"connected" >nul
exit /b %errorlevel%
