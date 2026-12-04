@echo off
rem ────────────────────────────────────────────────────────────
rem  화성 카드매출 - 매일 자동 실행용 (작업 스케줄러가 이 파일을 부릅니다)
rem  화면에 아무것도 띄우지 않고 조용히 돌며, 결과는 logs 폴더에 남습니다.
rem ────────────────────────────────────────────────────────────
chcp 65001 > nul
cd /d "%~dp0"

set PY=
py -3.12 --version > nul 2>&1 && set PY=py -3.12
if "%PY%"=="" ( py -3 --version > nul 2>&1 && set PY=py -3 )
if "%PY%"=="" ( python --version > nul 2>&1 && set PY=python )
if "%PY%"=="" (
  echo %DATE% %TIME%  [!] 파이썬을 찾지 못했습니다 >> "%~dp0logs\실행오류.txt"
  exit /b 1
)

%PY% run_semplus.py
exit /b %ERRORLEVEL%
