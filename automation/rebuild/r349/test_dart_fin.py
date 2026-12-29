"""dart_fin.py 시험 — 가짜 DART·가짜 DB 로만. 실행: python3 automation/rebuild/r349/test_dart_fin.py"""
import contextlib, datetime as dt, io, os, sys, types, zipfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
import dart_fin as F

n = 0
def ok(c, m):
    global n
    assert c, m
    n += 1

ok(F.td_key("(주) 가나다") == F.td_key("(주)가나다") and F.norm("㈜ 가나-다 ") == F.norm("가나다 주식회사"), "이름")

def tr(*c): return "<TR>" + "".join(f"<TE ACODE='x'><P>{x}</P></TE>" for x in c) + "</TR>"
def doc(basis="감사의견근거", gc="", unit="원", note=True, liab="600,000,000", loss=True):
    N = (lambda s: (s,)) if note else (lambda s: ())
    bs = "<TABLE><TR><TD>(단위 : %s)</TD></TR></TABLE><TABLE ACLASS='FINANCE'>" % unit + tr("과 목", *N("주석"), "제 5(당) 기", "", "제 4(전) 기", "") \
        + tr("Ⅰ. 유 동 자 산", *N("4,5"), "", "400,000,000", "", "300,000,000") + tr("(1) 당좌자산", *N("3"), "100,000,000", "", "90,000,000", "") \
        + tr("자 산 총 계", *N(""), "", "1,000,000,000", "", "900,000,000") + tr("Ⅰ. 유동부채", *N(""), "", "500,000,000", "", "350,000,000") \
        + tr("부 채 총 계", *N(""), "", liab, "", "500,000,000") + tr("Ⅰ. 자 본 금", *N("12"), "", "50,000,000", "", "50,000,000") \
        + tr("자 본 총 계", *N(""), "", "400,000,000", "", "400,000,000") + tr("부채및자본총계", *N(""), "", "1,000,000,000", "", "900,000,000") + "</TABLE>"
    is_ = "<TABLE>" + tr("과목", *N("주석"), "당기", "", "전기", "") + tr("Ⅰ. 매 출 액", *N("20"), "", "2,000,000,000", "", "3,000,000,000") \
        + (tr("Ⅴ. 영 업 손 실", *N(""), "", "100,000,000", "", "20,000,000") if loss else tr("Ⅴ. 영업이익(손실)", *N(""), "", "(100,000,000)", "", "20,000,000")) \
        + tr("Ⅹ. 당기순이익(손실)", *N(""), "", "△120,000,000", "", "5,000,000") + "</TABLE>"
    return f"<DOCUMENT><TITLE>감사의견</TITLE><P>{basis}</P><P>{gc}</P>{bs}{is_}</DOCUMENT>"

p = F.parse_audit([doc().encode("utf-8")])
ok(p["cur"] == {"as": 10**9, "li": 6*10**8, "eq": 4*10**8, "cp": 5*10**7, "ca": 4*10**8, "cl": 5*10**8, "rev": 2*10**9, "op": -10**8, "ni": -12*10**7}, p)
ok(p["prev"]["rev"] == 3*10**9 and p["prev"]["op"] == -2*10**7 and p["op"] == "적정" and not p["gc"], p)
p = F.parse_audit([doc(note=False, loss=False, unit="천원", basis="한정의견근거", gc="계속기업 관련 중요한 불확실성").encode("cp949")])
ok(p["cur"]["as"] == 10**12 and p["cur"]["op"] == -10**11 and p["prev"]["op"] == 2*10**10 and p["op"] == "한정" and p["gc"], p)
q = F.parse_audit([doc().replace("20,000,000", "(20,000,000)").encode("utf-8")])
ok(q["cur"]["op"] == -100000000 and q["prev"]["op"] == 20000000, "'영업손실' 줄에서 괄호로 적힌 전기는 이익으로 읽는다")
q = F.parse_audit([doc().replace("영 업 손 실", "영업손실(이익)").replace("20,000,000", "(20,000,000)").encode("utf-8")])
ok(q["cur"]["op"] == -100000000 and q["prev"]["op"] == 20000000, "'영업손실(이익)' 줄은 부호를 뒤집어 읽는다")
ok("cur" not in F.parse_audit([doc(liab="700,000,000").encode()]), "자산≠부채+자본 이면 버린다")

def z(*b):
    o = io.BytesIO()
    with zipfile.ZipFile(o, "w") as f:
        for i, x in enumerate(b): f.writestr(f"{i}.xml", x)
    return o.getvalue()

ACC = [("유동자산", 5), ("자산총계", 100), ("부채총계", 60), ("자본총계", 40), ("매출액", 200), ("영업이익", 10), ("당기순이익(손실)", 7)]
class Fake(F.Dart):
    log = None
    def raw(self, path, **q):
        import json
        self.calls += 1; self.log.append((path, q.get("corp_code") or q.get("rcept_no")))
        J = lambda **k: json.dumps(dict(k, status=k.get("status", "000"))).encode()
        c = q.get("corp_code")
        if self.key == "BAD": return b"<result><status>010</status></result>"
        if path == "corpCode.xml":
            return z("<result>" + "".join(f"<list><corp_code>{a}</corp_code><corp_name>{b}</corp_name></list>" for a, b in
                     [("1", "상장테크"), ("2", "외감기계"), ("3", "동명산업"), ("4", "동명산업"), ("5", "지점상사")]) + "</result>")
        if path == "company.json": return J(corp_name="C" + c, corp_code=c, bizr_no={"1": "1111111111", "2": "2222222222", "3": "9999999999", "4": "3333333333", "5": "8888888888"}[c], acc_mt="12")
        if path == "fnlttSinglAcnt.json":
            if c != "1" or (q["bsns_year"], q["reprt_code"]) not in ((2025, "11011"), (2026, "11014")): return J(status="013")
            return J(list=[dict(rcept_no="20260320000001" if q["reprt_code"] == "11011" else "20261114000001", fs_div=fs, account_nm=a, thstrm_amount=f"{v*m:,}", frmtrm_amount=f"{v*m-1:,}", bfefrmtrm_amount="-", thstrm_add_amount=f"{v*3:,}" if q["reprt_code"] != "11011" else None, frmtrm_add_amount=f"{v*2:,}") for fs, m in (("OFS", 1), ("CFS", 10)) for a, v in ACC])
        if path == "accnutAdtorNmNdAdtOpinion.json": return J(list=[{"adt_opinion": "적정의견"}])
        if path == "list.json":
            if c in ("1",): return J(status="013")
            return J(list=[dict(report_nm="연결감사보고서 (2025.12)", rcept_no="20260410000009"), dict(report_nm="감사보고서 (2025.12)", rcept_no="20260410000001"), dict(report_nm="[기재정정]감사보고서 (2024.12)", rcept_no="20250410000001")])
        if path == "document.xml": return z(doc())
        raise AssertionError(path)

class Ref:
    def __init__(s, t, p): s.t, s.p = t, p
    def child(s, k): return Ref(s.t, s.p + "/" + k)
    def get(s): return s.t.get(s.p)
    def set(s, v): s.t[s.p] = v; W.append(s.p)
W = []
today = dt.datetime.now(F.KST).date().isoformat()
R = lambda v, b: dict(vendor=v, vbiz=b, date=today)
store = {"teamdata_test_fx/sales_서울": [R("(주)상장테크", "111-11-11111"), R("외감기계㈜", "222-22-22222"), R("동명산업", "333-33-33333"), None, dict(vendor="옛날", vbiz="1", date="2001-01-01")],
         "teamdata_test_fx/sales_화성": {"a": R("지점상사", "444-44-44444"), "b": R("없는상회", "555-55-55555")}}
sys.modules["common_firebase"] = types.SimpleNamespace(get_db=lambda: types.SimpleNamespace(reference=lambda p: Ref(store, p)))
class D26(dt.datetime):
    @classmethod
    def now(cls, tz=None): return dt.datetime(2026, 12, 28, tzinfo=tz)
R0 = F.dt.datetime; F.dt.datetime = D26
for b in store.values():
    for e in (b.values() if isinstance(b, dict) else b):
        if e and e["date"] != "2001-01-01": e["date"] = "2026-12-01"
F.Dart = Fake; Fake.log = []; F.time.sleep = lambda s: None
def run(key):
    os.environ["DART_API_KEY"] = key; o = io.StringIO()
    with contextlib.redirect_stdout(o): rc = F.main()
    return rc, o.getvalue()
rc, out = run("K")
g = lambda nm, p="teamdata_test": store.get(f"{p}_trend/{F.td_key(nm)}/fin")
ok(rc == 0 and "거래처 5" in out and "있는 곳 4" in out, out)
a = g("(주)상장테크"); ok(a["y"][0]["as"] == 1000 and a["y"][0]["y"] == 2025 and len(a["y"]) == 2 and a["q"]["rev"] == 600 and a["q"]["prev"] == 400 and a["q"]["as"] == 1000 and a["op"] == "적정" and a["filed"] == "2026-11-14", a)
b = g("외감기계㈜"); ok(b["kind"] == "audit" and b["rcp"] == "20260410000001" and [y["y"] for y in b["y"]] == [2025, 2024, 2023] and not b["con"], b)
ok(g("동명산업")["corp"] == "4" and g("지점상사")["match"] == "name" and g("없는상회") is None, "동명·지점")
ok(g("외감기계㈜", "teamdata_stage") == b and all("_trend/" in w and w.rsplit("/", 1)[1] in ("fin", "name", "_fin") for w in W), "정한 자리에만 쓴다")
ok(not any(s in out for s in ("상장", "외감기계", "동명", "지점", "1,000")), "기록에 이름·금액 없음")
Fake.log.clear(); run("K"); ok(not any(p == "document.xml" for p, _ in Fake.log), "같은 보고서는 다시 읽지 않는다")
rc, out = run("BAD"); ok(rc == 1 and "010" in out and "BAD" not in out, out)
print(n, "통과")
