# 화성(SemPlus) 카드매출 — 사장님 PC 수집 꾸러미

## 왜 PC 에서 돌리나

KIS정보통신 해킹 사고(2026-11-18 침입 · 11-19 확인 · 11-21 공지 「개인정보 유출 안내 및 사과문」)
뒤 보안이 강화되어 **`semplus.kisvan.co.kr` 가 해외·데이터센터 IP 를 막았다**.
GitHub Actions 러너에서는 **2026-11-20(#91)부터 매번 1~2초 만에**
`Page.goto: net::ERR_CONNECTION_RESET` 로 끊긴다(로그인 전에 접속 자체가 실패).

- 실측 2026-12-03 — 사장님 PC(한국): `HTTP 200` · 클라우드(해외): 연결 끊김.
- 사장님 PC 에서 Playwright 로 로그인 화면을 띄워 보니 제목 `SemPlus-KIS정보통신`,
  수집기가 쓰는 `#ibx_userId` · `#ibx_Password` · `#grp_login` 이 **그대로** 있다.
  → **수집기 코드는 멀쩡하고 돌아갈 장소만 바뀐 것이다.**
- 서울(머니온)은 영향 없음 — GitHub 에서 계속 정상 수집된다.

그래서 `card-sales-sync.yml` 의 **화성 스텝은 평소 건너뛴다**
(수동 실행에서 `include_semplus=true` 로만 켜진다 — 차단이 풀렸는지 볼 때 쓴다).

## 이 폴더에 있는 것

| 파일 | 하는 일 |
|---|---|
| `run_semplus.py` | `설정.txt` 를 읽어 환경변수로 넣고 `scrape_semplus.py`(또는 `--backfill` 로 `backfill_semplus.py`)를 돌린다. 화면과 `logs\카드매출_YYYY-MM-DD.txt` 에 같이 적고, 비밀값은 **절대 찍지 않는다**. 기록은 90일만 보관. 돌리기 전에 `_pycheck.py` 로 판을 먼저 본다. |
| `_setup.py` | **설치의 본체.** 파이썬 고르기 → `pip install -r requirements.txt` → `playwright install chromium` → 꾸러미 3종 확인 → 고른 경로를 `_pypath.txt` 에 적는다. 진행 상황을 화면과 `설치기록.txt` 에 함께 남긴다. |
| `_pycheck.py` | **파이썬 3.9~3.12 만 받아 준다.** 아니면 까닭과 받을 곳을 적고 종료(2). `--quiet` 면 찍지 않고 종료코드로만 답한다. `run_semplus.py` 가 매번 쓴다. |
| `_pypath.txt` | 쓸 python.exe 의 **전체 경로**. 설치할 때 적히고 모든 배치가 이것만 읽는다(꾸러미에는 넣지 않는다 — PC마다 다르다). |
| `1_처음설치.bat` | `pip install -r requirements.txt` + `playwright install chromium` (한 번만) |
| `2_시험실행.bat` | 최근 1주일치를 한 번 돌려 눈으로 확인 |
| `3_매일자동실행.bat` | Windows 작업 스케줄러가 매일 부르는 파일(조용히 돈다) |
| `4_빈기간_채우기.bat` | 시작일·종료일을 물어 `backfill_semplus.py` 로 빈 기간을 채운다 |
| `설정_예시.txt` | 사용자가 복사해 `설정.txt` 로 쓰는 틀 — `SEMPLUS_ID` · `SEMPLUS_PW` · `FIREBASE_KEY_FILE` |
| `읽어주세요_설치안내.txt` | 사장님용 설치·작업 스케줄러 등록 안내 |

### ★ 배치는 '납작하게', 판단은 파이썬이 (2026-12-04 실제로 겪음)

처음에는 파이썬 고르기를 배치의 괄호 블록·`for` 반복으로 짰는데 **창이 1~2초 만에 그냥 닫혔다**(오류도 안 보인다). 구조를 바꿨다.

- 배치 4개는 전부 **납작하다** — 괄호 블록도, `for` 도, 한글 파일 이름도 쓰지 않는다. `_pypath.txt` 를 읽거나 흔한 자리 몇 군데를 `if exist` 로 보고, `.py` 를 부르고, `pause` 하는 것이 전부다.
- 고르기·설치·확인은 **`_setup.py`(파이썬)** 가 한다.
- 겪은 배치 함정 둘:
  - `set A=%%a & set B=%%b` → **`&` 앞 공백이 변수 끝에 붙어** 비교가 깨진다.
  - `echo x=%ERRORLEVEL%>> "파일"` → **숫자 바로 뒤의 `>>` 가 '핸들 0 리다이렉트'** 로 읽혀 기록이 안 된다. 공백을 넣어야 한다.
- `1_처음설치.bat` 이 `_batstep.txt` 에 단계를 남긴다 — 창이 또 닫혀도 어디서 죽었는지 짚을 수 있다.

### ★ 파이썬은 반드시 3.12 (2026-12-04 확인)

`requirements.txt` 의 **`playwright==1.47.0` 이 `greenlet==3.0.3` 을 콕 집어 요구**하는데,
greenlet 3.0.3 의 **Windows 용 wheel 은 cp37~cp312 까지만** 있다(PyPI 확인).
그래서 **Python 3.13 / 3.14 / 3.15 에서는 pip 이 C 소스를 컴파일하려 들어 설치가 실패**한다
(Windows 에 Visual C++ 빌드 도구가 없으므로).

- 사장님께 안내한 것: **Python 3.12.10 · "Windows installer (64-bit)" = `python-3.12.10-amd64.exe`**
  (사장님 PC 는 Intel x86_64 이므로 64-bit. ARM64 아님.)
  ※ 2026-12-04 기준 python.org 의 "Latest Python 3 Release" 는 **3.15.2** 이고, 3.14.10 · 3.13.17 도 있다 — **이것들을 깔면 안 된다.**
- ⚠ **그 PC 에는 파이썬이 두 벌**이다 — `pythoncore-3.14-64`(기본값, 스트림릿 등이 들어 있음)와 새로 깐 `Programs\Python\Python312`.
  **`py -3.12` 가 먹히지 않고 `py -3` → 3.14 로 떨어져** 설치와 실행이 서로 다른 파이썬을 보는 바람에 `No module named openpyxl` 이 났다.
  그래서 이름이 아니라 **전체 경로**로만 고른다: `C:\Users\mycom\AppData\Local\Programs\Python\Python312\python.exe`
- 판이 맞지 않으면 `_pycheck.py` 가 설치·실행 양쪽에서 막고 까닭을 적는다
  (배치로 숫자 비교를 하려다 `set A=%%a & set B=%%b` 의 **공백이 변수 끝에 붙어** 비교가 깨지는 고전적인 함정을 겪어, 파이썬에게 맡겼다).
- 판을 올리고 싶으면 `playwright` 핀을 함께 올려야 한다. 단 **GitHub Actions 쪽(머니온)도 같은 `requirements.txt` 를 쓰므로**, 올릴 때는 양쪽을 같이 보고 올린다.

### 2026-12-04 설치·첫 수집 성공 기록

- 설치: chromium 1134(140MB) + ffmpeg 받기 완료 · `openpyxl / playwright / firebase_admin` 확인 **OK**.
- 첫 수집(최근 1주일): 공지 팝업 자동으로 닫음 → 조회기간 2026-11-28~12-04 → **`Firebase 기록 완료 (branch=hwaseong, 2건)`**.
- 백필 2026-11-19~12-04(1개 구간): **총 2건**(둘 다 거래일자 20261203) → 11-19~12-02 는 거래가 0건이었다.
- 매일 자동 실행은 Windows 작업 스케줄러 + `3_매일자동실행.bat`. **"놓친 경우 즉시 실행"** 을 켜면 PC 를 켠 뒤 **기본 10분 지연** 후에 돈다(Microsoft `StartWhenAvailable` 문서). 어차피 매 실행이 최근 1주일치를 다시 긁으므로 하루이틀 빠져도 저절로 메워진다.

**비밀값은 저장소에 없다.** `설정.txt` 와 Firebase 열쇠 `.json` 은 그 PC 에만 두며,
대화창도 값을 보지 않는다(사용자가 직접 적는다).

## 사장님께 드리는 zip 을 다시 만들 때

이 폴더의 파일 8개(`README.md` 는 뺀다)에 **`automation/` 의 아래 네 개를 그대로 복사해 넣고** 묶는다
(여기에 사본을 두지 않는 까닭: 사본이 묵어서 본체와 갈라지는 것을 막으려고).

```
scrape_semplus.py
backfill_semplus.py
common_firebase.py
requirements.txt
```

폴더 이름은 `chjk-카드매출-화성`, zip 은 **Python `zipfile`** 로 묶는다
(리눅스 `zip` 은 한글 파일명에 UTF-8 표시를 안 달아 Windows 탐색기에서 깨질 수 있다).

```bash
python3 - <<'EOF'
import os, zipfile
root='chjk-카드매출-화성'
with zipfile.ZipFile(root+'.zip','w',zipfile.ZIP_DEFLATED) as z:
    for d,_,fs in os.walk(root):
        for f in sorted(fs): z.write(os.path.join(d,f), os.path.join(d,f))
EOF
```

## 주의

- **셈플러스 비밀번호를 바꾸면** 그 PC 의 `설정.txt` 와 GitHub 비밀값 `SEMPLUS_PW` 를 **둘 다** 고친다.
- 셈플러스가 "암호 변경주기가 지났습니다" 를 띄우면 사람이 브라우저로 들어가
  [다음에 변경하기] 를 누르거나 비밀번호를 바꾼다(2026-11-04 에 한 번 있었다).
- 화성 자료는 **2026-11-19 이후가 비어 있다** — 살린 뒤 `4_빈기간_채우기.bat` 으로 채운다.
- 그 PC 가 꺼져 있던 날은 수집이 안 되지만, 매일 **최근 1주일치**를 다시 긁으므로
  하루이틀 빠져도 저절로 메워진다.
