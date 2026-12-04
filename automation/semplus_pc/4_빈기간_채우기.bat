@echo off
chcp 65001 > nul
cd /d "%~dp0"
title 화성 카드매출 - 빈 기간 채우기
echo ============================================================
echo  화성 카드매출 - 빈 기간 한 번에 채우기 (백필)
echo.
echo  2026-11-20부터 수집이 끊겨 있었습니다. 시작일을 2026-11-19 로,
echo  종료일을 비워 두면 오늘까지 모두 채웁니다.
echo  같은 거래는 덮어쓰기만 되므로 여러 번 돌려도 안전합니다.
echo ============================================================
echo.

set PY=
py -3.12 --version > nul 2>&1 && set PY=py -3.12
if "%PY%"=="" ( py -3 --version > nul 2>&1 && set PY=py -3 )
if "%PY%"=="" ( python --version > nul 2>&1 && set PY=python )
if "%PY%"=="" ( echo [!] 파이썬을 찾지 못했습니다. 먼저 1_처음설치.bat 을 실행해 주세요. & pause & exit /b 1 )

set /p FROM=시작일 (예 2026-11-19) :
set /p TO=종료일 (비우면 오늘) :
echo.
echo  %FROM% ~ %TO% 를 채웁니다. 기간이 길면 10분 넘게 걸릴 수 있습니다...
echo.
%PY% run_semplus.py --backfill "%FROM%" "%TO%"
echo.
pause
