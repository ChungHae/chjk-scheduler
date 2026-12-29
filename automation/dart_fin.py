"""
거래처 재무 자료(DART) → 사내전산 업체동향 '회계 건강성'  (r349)

  1) 매출계산서의 거래처(최근 3년)를 DART 고유번호 목록에서 이름으로 찾고,
     기업개황의 **사업자번호가 같은지** 확인한다(동명 회사 구분).
  2) 사업보고서를 내는 회사: 주요계정(최근 3개년 + 올해 분기).
     감사보고서만 내는 비상장 외감 회사: 감사보고서 원문에서 재무상태표·손익계산서를 읽는다.
     자산 = 부채 + 자본 이 맞지 않으면 숫자를 버리고 원문 링크만 남긴다.
  3) `{prefix}_trend/{업체 키}/fin` 한 자리만 쓴다. 소식·손으로 넣은 자료(finm)는 건드리지 않는다.

★ 이 저장소는 공개라 실행 기록도 누구나 볼 수 있다. 거래처 이름·금액·인증키를 출력하지 말 것(건수만).

필요한 GitHub Secret: DART_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON
"""
import datetime as dt
import html
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

API = "https://opendart.fss.or.kr/api/"
PREFIXES = ("teamdata_test", "teamdata_stage")  # 본 페이지 · 테스트 페이지
SOURCE_PREFIX = "teamdata_test"
VER = 3          # 읽는 방법이 바뀌면 올린다 → 다음 실행 때 모두 다시 읽는다
YEARS = 3
KST = dt.timezone(dt.timedelta(hours=9))


class DartStop(Exception):
    """인증키·한도 문제 — 더 불러도 소용없으니 멈춘다."""


# ── 이름·키 (index.html 의 _tdNorm · _tdKey 와 같아야 한다) ──
def norm(s):
    s = re.sub(r"㈜|\(주\)|\(유\)|주식회사|유한회사", "", str(s or ""))
    return re.sub(r"[\s.,·()\-_]", "", s).lower()


def td_key(name):
    s = re.sub(r"\s+", "", str(name or "")).lower()
    h = 5381
    b = s.encode("utf-16-le")
    for i in range(0, len(b), 2):
        h = ((h << 5) + h + (b[i] | b[i + 1] << 8)) & 0xFFFFFFFF
    if h == 0:
        return "v0"
    d = ""
    while h:
        h, r = divmod(h, 36)
        d = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + d
    return "v" + d


def digits(s):
    return re.sub(r"\D", "", str(s or ""))


# ── DART 호출 ──
class Dart:
    def __init__(self, key):
        self.key, self.calls = key, 0

    def raw(self, path, **q):
        url = API + path + "?" + urllib.parse.urlencode(dict(q, crtfc_key=self.key))
        for n in range(3):
            self.calls += 1
            time.sleep(0.12)
            try:
                with urllib.request.urlopen(url, timeout=60) as r:
                    return r.read()
            except (urllib.error.URLError, OSError):
                if n == 2:
                    raise ConnectionError("DART 접속 실패") from None  # 주소에 인증키가 있어 원래 오류는 숨긴다
                time.sleep(3 * (n + 1))

    @staticmethod
    def check(status):
        if status in ("010", "011", "012", "020", "021", "800", "900", "901"):
            raise DartStop(status)

    def json(self, path, **q):
        d = json.loads(self.raw(path, **q).decode("utf-8"))
        self.check(d.get("status"))
        return d if d.get("status") == "000" else None

    def zip(self, path, **q):
        b = self.raw(path, **q)
        if b[:2] != b"PK":
            m = re.search(rb"<status>(\d+)</status>", b)
            self.check(m.group(1).decode() if m else "")
            return []
        z = zipfile.ZipFile(io.BytesIO(b))
        return [z.read(n) for n in z.namelist()]


# ── 사업보고서 주요계정 ──
ACCT = [("rev", r"^(매출액|수익\(매출액\)|영업수익|매출)$"), ("op", r"^영업(이익|손실)"),
        ("ni", r"^당기순(이익|손실)"), ("as", r"^자산총계$"), ("li", r"^부채총계$"), ("eq", r"^자본총계$"),
        ("cp", r"^자본금$"), ("ca", r"^유동자산$"), ("cl", r"^유동부채$")]


def to_num(s):
    s = str(s or "").strip().replace(",", "")
    return int(s) if re.fullmatch(r"-?\d+", s) else None


def pick_accounts(rows, field, alt=None):
    out = {}
    divs = {r.get("fs_div") for r in rows}
    div = "CFS" if "CFS" in divs else "OFS"
    for r in rows:
        if r.get("fs_div") != div:
            continue
        nm = re.sub(r"\s", "", r.get("account_nm") or "")
        for k, pat in ACCT:
            if k not in out and re.search(pat, nm):
                v = to_num(r.get(alt)) if alt and k in ("rev", "op", "ni") else None
                v = to_num(r.get(field)) if v is None else v
                if v is not None:
                    out[k] = v
    return out


def from_business_report(d, corp, year):
    for y in (year - 1, year - 2):
        a = d.json("fnlttSinglAcnt.json", corp_code=corp, bsns_year=y, reprt_code="11011")
        if a:
            break
    else:
        return None
    rows = a["list"]
    ys = []
    for i, f in enumerate(("thstrm_amount", "frmtrm_amount", "bfefrmtrm_amount")):
        v = pick_accounts(rows, f)
        if "as" in v or "rev" in v:
            ys.append(dict(v, y=y - i))
    if not ys:
        return None
    rcp = rows[0].get("rcept_no", "")
    out = {"kind": "biz", "y": ys, "rcp": rcp}
    for code, label, mon in (("11014", "3분기", 9), ("11012", "반기", 6), ("11013", "1분기", 3)):
        q = d.json("fnlttSinglAcnt.json", corp_code=corp, bsns_year=y + 1, reprt_code=code)
        if q:
            cur = pick_accounts(q["list"], "thstrm_amount", "thstrm_add_amount")
            prev = pick_accounts(q["list"], "frmtrm_amount", "frmtrm_add_amount")
            out["q"] = dict(cur, y=y + 1, t=label, m=mon,
                            **{"p" + k: prev[k] for k in ("rev", "op", "ni") if k in prev})
            out["rcp"] = q["list"][0].get("rcept_no", rcp)
            break
    try:
        o = d.json("accnutAdtorNmNdAdtOpinion.json", corp_code=corp, bsns_year=y, reprt_code="11011")
        t = re.sub(r"\s", "", " ".join(str(o["list"][0].get(k) or "") for k in ("adt_opinion",))) if o else ""
        out["op"] = next((w for w in ("의견거절", "부적정", "한정", "적정") if w in t), "")
    except (KeyError, IndexError):
        pass
    return out


# ── 감사보고서 원문 ──
def decode(b):
    for enc in ("utf-8", "cp949"):
        try:
            return b.decode(enc)
        except UnicodeDecodeError:
            pass
    return b.decode("cp949", "replace")


def text_of(x):
    return html.unescape(re.sub(r"<[^>]+>", " ", x)).replace("\u3000", " ").replace("\xa0", " ").strip()


def label_of(s):
    s = re.sub(r"\s", "", s)
    s = re.sub(r"^[\(\[]?[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫIVXivx\d가-하]{1,4}[\)\].,．、]+", "", s)
    return re.sub(r"\((주석?|주기)[^)]*\)|[*:]", "", s)


def cell_num(s):
    t = re.sub(r"[\s원]", "", s)
    if t in ("-", "―", "–"):
        return 0
    m = re.fullmatch(r"([\(△▲\-−]*)(\d{1,3}(?:,\d{3})+|\d+)\)?", t)
    if not m:
        return None
    v = int(m.group(2).replace(",", ""))
    return -v if m.group(1) else v


def table_rows(t):
    out = []
    for tr in re.findall(r"<TR\b.*?</TR>", t, re.S | re.I):
        cells = [text_of(c) for c in re.findall(r"<(?:TD|TE|TU|TH)\b[^>]*?(?:/>|>(.*?)</(?:TD|TE|TU|TH)>)", tr, re.S | re.I)]
        if cells:
            out.append(cells)
    return out


def two_years(cells, has_note):
    """[계정, (주석), 당기…, 전기…] → (당기, 전기). 한 해가 두 칸(내역·합계)인 표도 읽는다."""
    v = cells[1:]
    if has_note or len(v) % 2 == 1:
        v = v[1:]
    if not v or len(v) % 2:
        return None, None
    h = len(v) // 2

    def first(a):
        n = [cell_num(c) for c in a if c.strip()]
        n = [x for x in n if x is not None]
        return next((x for x in n if x), n[0] if n else None)
    return first(v[:h]), first(v[h:])


AUDIT = [("as", r"^자산(총계|합계)$"), ("li", r"^부채(총계|합계)$"), ("eq", r"^자본(총계|합계)$"), ("cp", r"^(납입)?자본금$"),
         ("ca", r"^유동자산$"), ("cl", r"^유동부채$"), ("rev", r"^(매출액?|영업수익|수익\(매출액\))$"),
         ("op", r"^영업(이익|손실|손익)"), ("ni", r"^당기(순|의?순)(이익|손실|손익)")]


def parse_audit(blobs):
    """감사보고서 원문 → {cur, prev, op, gc} (못 읽으면 cur 없음)"""
    cur, prev, op, gc = {}, {}, "", False
    for b in blobs:
        x = decode(b)
        flat = re.sub(r"\s", "", text_of(x))
        if not op:
            for w, nm in (("의견거절근거", "의견거절"), ("의견거절의근거", "의견거절"), ("부적정의견근거", "부적정"),
                          ("부적정의견의근거", "부적정"), ("한정의견근거", "한정"), ("한정의견의근거", "한정"),
                          ("감사의견근거", "적정"), ("감사의견의근거", "적정")):
                if w in flat:
                    op = nm
                    break
        gc = gc or "계속기업관련중요한불확실성" in flat or "계속기업과관련된중요한불확실성" in flat
        for m in re.finditer(r"<TABLE\b.*?</TABLE>", x, re.S | re.I):
            rows = table_rows(m.group(0))
            labs = [label_of(r[0]) for r in rows]

            def has(k):
                p = dict(AUDIT)[k]
                return any(re.search(p, z) for z in labs)
            want = [k for k in ("as", "li", "eq", "cp", "ca", "cl")] if (has("as") and has("li") and "as" not in cur) else \
                   [k for k in ("rev", "op", "ni")] if (has("op") and has("ni") and "ni" not in cur) else []
            if not want:
                continue
            u = re.findall(r"단위\s*[:：]?\s*(백만\s*원|천\s*원|원)", text_of(x[max(0, m.start() - 4000):m.start()] + m.group(0)[:3000]))
            mul = {"백만원": 10 ** 6, "천원": 10 ** 3}.get(re.sub(r"\s", "", u[-1]) if u else "원", 1)
            note = any(any(re.sub(r"\s", "", c).startswith("주석") for c in r) for r in rows[:3])
            head = x[max(0, m.start() - 1500):m.start()]
            note = note or bool(re.search(r"주\s*석\s*</T[HDEU]>", head))
            for r, lab in zip(rows, labs):
                for k in want:
                    if k in cur or not re.search(dict(AUDIT)[k], lab):
                        continue
                    a, p = two_years(r, note)
                    if a is None:
                        continue
                    if re.search(r"손실\(이익\)", lab):      # '영업손실(이익)' — 그냥 적힌 수가 손실, 괄호가 이익
                        a, p = -a, (-p if p is not None else None)
                    elif "손실" in lab and "이익" not in lab:
                        # '영업손실' 줄의 당기는 손실이다. 전기 부호가 당기와 반대로 적혀 있으면 전기는 이익이었다.
                        if p is not None:
                            p = abs(p) if a and p and (a < 0) != (p < 0) else -abs(p)
                        a = -abs(a)
                    cur[k] = a * mul
                    if p is not None:
                        prev[k] = p * mul

    def fits(v):
        return all(k in v for k in ("as", "li", "eq")) and v["as"] > 0 and abs(v["as"] - v["li"] - v["eq"]) <= v["as"] * 0.01
    out = {"op": op, "gc": gc}
    if fits(cur):
        out["cur"] = cur
        if fits(prev):
            out["prev"] = prev
    return out


def from_audit_report(d, corp, today, old):
    a = d.json("list.json", corp_code=corp, pblntf_ty="F", bgn_de=(today - dt.timedelta(days=365 * 4)).strftime("%Y%m%d"),
               end_de=today.strftime("%Y%m%d"), last_reprt_at="Y", page_count=100)
    reps = {}
    for r in (a or {}).get("list", []):
        nm = r.get("report_nm", "")
        m = re.search(r"\((\d{4})\.(\d{2})\)", nm)
        if not m or "감사보고서" not in nm:
            continue
        con = "연결" in nm or "결합" in nm
        y = (int(m.group(1)), int(m.group(2)))
        if y not in reps or (reps[y][0] and not con):   # 거래하는 회사 자체의 재무제표(개별)를 먼저
            reps[y] = (con, r)
    if not reps:
        return None
    ys = sorted(reps, reverse=True)
    top = reps[ys[0]][1]
    if old and old.get("rcp") == top["rcept_no"] and old.get("ver") == VER:
        return {"same": True}
    got, out = {}, {"kind": "audit", "rcp": top["rcept_no"], "mm": ys[0][1]}
    for i, y in enumerate(ys[:2]):
        p = parse_audit(d.zip("document.xml", rcept_no=reps[y][1]["rcept_no"]))
        if i == 0:
            out["op"], out["gc"] = p["op"], p["gc"]
            out["con"] = reps[y][0]
            if "cur" not in p:
                out["err"] = "read"
        for k, yy in (("cur", y[0]), ("prev", y[0] - 1)):
            if k in p and yy not in got:
                got[yy] = dict(p[k], y=yy)
    out["y"] = [got[y] for y in sorted(got, reverse=True)][:YEARS]
    return out


# ── 거래처 ↔ DART ──
def load_clients(db, today):
    lim = (today - dt.timedelta(days=365 * 3)).isoformat()
    out = {}
    for b in ("서울", "화성"):
        rows = db.reference(f"{SOURCE_PREFIX}_fx/sales_{b}").get() or []
        for e in (rows.values() if isinstance(rows, dict) else rows):
            if not e or str(e.get("date") or "") < lim or not e.get("vendor"):
                continue
            vb = digits(e.get("vbiz"))
            k = vb if len(vb) == 10 else "N|" + norm(e["vendor"])
            c = out.setdefault(k, {"name": e["vendor"], "names": set(), "vbiz": vb if len(vb) == 10 else ""})
            c["names"].add(norm(e["vendor"]))
    return list(out.values())


def corp_index(blob):
    ix = {}
    for c in ET.fromstring(blob).iter("list"):
        ix.setdefault(norm(c.findtext("corp_name")), []).append((c.findtext("corp_code") or "").strip())
    return ix


def match(d, c, ix):
    cand = []
    for n in c["names"]:
        cand += [x for x in ix.get(n, []) if x not in cand]
    infos = []
    for code in cand[:8]:
        i = d.json("company.json", corp_code=code)
        if not i:
            continue
        if c["vbiz"] and digits(i.get("bizr_no")) == c["vbiz"]:
            return i, "biz"
        infos.append(i)
    # 지점 사업자번호로 거래하면 번호가 다르다 — 이름이 한 곳뿐일 때만 '이름 일치' 로 남기고 화면에서 확인을 부탁한다
    return (infos[0], "name") if len(infos) == 1 and len(cand) == 1 and len(norm(c["name"])) >= 3 else (None, "")


def build(d, c, ix, old, today):
    if old and old.get("match") == "biz" and old.get("corp") and digits(old.get("vbiz")) == c["vbiz"]:
        info, how = {"corp_code": old["corp"], "corp_name": old.get("cn", ""), "acc_mt": old.get("mm")}, "biz"
    else:
        info, how = match(d, c, ix)
    if not info:
        return None
    r = from_business_report(d, info["corp_code"], today.year) or from_audit_report(d, info["corp_code"], today, old)
    if not r:
        return None
    if r.get("same"):
        return dict(old, at=int(time.time() * 1000))
    r.update(src="dart", corp=info["corp_code"], cn=info.get("corp_name", ""), vbiz=c["vbiz"], match=how, ver=VER,
             at=int(time.time() * 1000))
    r["mm"] = int(r.get("mm") or info.get("acc_mt") or 12)
    f = r.get("rcp", "")
    r["filed"] = f"{f[:4]}-{f[4:6]}-{f[6:8]}" if len(f) >= 8 else ""
    return r


def main():
    key = (os.environ.get("DART_API_KEY") or "").strip()
    if not key:
        print("::error title=DART 인증키 없음::GitHub 비밀값 DART_API_KEY 를 넣어 주세요.")
        return 1
    from common_firebase import get_db
    db = get_db()
    today = dt.datetime.now(KST).date()
    d = Dart(key)
    st = {"at": int(time.time() * 1000), "n": 0, "hit": 0, "read": 0, "fail": 0}
    try:
        ix = corp_index(d.zip("corpCode.xml")[0])
    except DartStop as e:
        print(f"::error title=DART 인증키 오류::DART 응답 코드 {e}. 010·011 은 키 확인, 012 는 접속 IP 제한, 020 은 하루 한도입니다.")
        return 1
    except (ConnectionError, IndexError):
        print("::error title=DART 접속 실패::DART 에 접속하지 못했습니다.")
        return 1
    clients = load_clients(db, today)
    st["n"] = len(clients)
    print(f"거래처 {len(clients)}곳 확인 시작")
    stop = ""
    for c in clients:
        k = td_key(c["name"])
        try:
            old = db.reference(f"{SOURCE_PREFIX}_trend/{k}/fin").get()
            f = build(d, c, ix, old, today)
            if not f:
                continue
            st["hit"] += 1
            st["read"] += 1 if f.get("y") else 0
            for p in PREFIXES:
                ref = db.reference(f"{p}_trend/{k}")
                ref.child("fin").set(f)              # 이 업체의 fin 한 자리만
                if not ref.child("name").get():
                    ref.child("name").set(c["name"])
        except DartStop as e:
            stop = str(e)
            break
        except Exception as e:                       # 한 곳이 실패해도 나머지는 계속. 이름·내용은 출력하지 않는다
            st["fail"] += 1
            print("한 곳 건너뜀:", type(e).__name__)
    if stop:
        print(f"::error title=DART 중단::응답 코드 {stop} — 남은 거래처는 다음 실행 때 확인합니다.")
        return 1
    for p in PREFIXES:
        db.reference(f"{p}_trend/_fin").set(st)
    print(f"끝: 거래처 {st['n']} · DART 에 있는 곳 {st['hit']} · 숫자까지 읽은 곳 {st['read']} · 실패 {st['fail']} · 호출 {d.calls}회")
    return 1 if st["fail"] > max(3, st["n"] * 0.1) else 0


if __name__ == "__main__":
    sys.exit(main())
