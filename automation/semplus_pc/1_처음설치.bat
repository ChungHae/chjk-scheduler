@echo off
chcp 65001 > nul
cd /d "%~dp0"
title 화성 카드매출 - 처음 설치
echo ============================================================
echo  화성 카드매출 수집 - 처음 설치 (한 번만 하면 됩니다)
echo ============================================================
echo.

set PY=
py -3.12 --version > nul 2>&1 && set PY=py -3.12
if "%PY%"=="" ( py -3 --version > nul 2>&1 && set PY=py -3 )
if "%PY%"=="" ( python --version > nul 2>&1 && set PY=python )
if "%PY%"=="" (
  echo [!] 파이썬이 설치되어 있지 않습니다.
  echo.
  echo     https://www.python.org/downloads/windows/ 에서
  echo     Python 3.12.10 의 "Windows installer (64-bit)" 를 받아
  echo     ^(python-3.12.10-amd64.exe^)
  echo     설치할 때 "Add python.exe to PATH" 를 꼭 체크하고 설치한 뒤,
  echo     이 파일을 다시 실행해 주세요.
  echo.
  echo     ※ 최신판(3.13 이상)은 안 됩니다 - 안내문 1번을 읽어 주세요.
  echo.
  pause
  exit /b 1
)
echo  파이썬: %PY%
%PY% --version
echo.

rem 쓸 수 있는 판인지 확인한다 (배치로 숫자 비교를 하면 잘 깨져서 파이썬에게 맡긴다)
%PY% _pycheck.py
if errorlevel 1 (
  pause
  exit /b 1
)
echo.

echo  [1/2] 필요한 꾸러미를 받습니다 (몇 분 걸립니다)...
%PY% -m pip install --upgrade pip
%PY% -m pip install -r requirements.txt
if errorlevel 1 (
  echo.
  echo [!] 꾸러미 설치가 실패했습니다. 인터넷 연결을 확인하고 다시 실행해 주세요.
  pause
  exit /b 1
)
echo.

echo  [2/2] 브라우저(크로미움)를 받습니다 (200MB 정도, 몇 분 걸립니다)...
%PY% -m playwright install chromium
if errorlevel 1 (
  echo.
  echo [!] 브라우저 받기가 실패했습니다. 인터넷 연결을 확인하고 다시 실행해 주세요.
  pause
  exit /b 1
)
echo.
echo ============================================================
echo  설치 끝.
echo.
echo  다음으로 할 일:
echo   1) 「설정_예시.txt」 를 복사해 「설정.txt」 로 이름을 바꾸고
echo      아이디/비밀번호/Firebase 열쇠 파일 이름을 적어 주세요.
echo   2) 「2_시험실행.bat」 을 눌러 한 번 제대로 되는지 보세요.
echo ============================================================
pause
