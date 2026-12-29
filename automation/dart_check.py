"""한 번만 쓰는 읽기 전용 점검 2 — 어긋난 곳과 감사의견 판독만 다시 본다. 건수·표시만 출력. DB 에 쓰지 않는다."""
import os, re
from concurrent.futures import ThreadPoolExecutor
from common_firebase import get_db
import dart_fin as F
d = F.Dart(os.environ["DART_API_KEY"].strip())
def flat(b): return re.sub(r"\s", "", "".join(F.text_of(F.decode(x)) for x in b))
def shape(b):
    """영업·당기순 줄의 계정 이름 종류와 부호만 (금액 없음)"""
    o = []
    for x in map(F.decode, b):
        for m in re.finditer(r"<TABLE\b.*?</TABLE>", x, re.S | re.I):
            rows = F.table_rows(m.group(0)); labs = [F.label_of(r[0]) for r in rows]
            if any(re.search("^영업(이익|손실|손익)", z) for z in labs) and any(re.search("^당기", z) for z in labs):
                for r, z in zip(rows, labs):
                    if re.search("^(영업|당기의?순|법인세.*차감전)(이익|손실|손익)?", z) and len(z) < 30:
                        o.append("".join(c for c in z if c in "영업이익손실당기의순법인세비용차감전()") + "[" + " ".join("0" if v == 0 else "-" if v < 0 else "+" for v in (F.cell_num(c) for c in r[1:] if c.strip()) if v is not None) + "]")
    return " ".join(o[:14])
def one(f):
    ys = f.get("y") or []
    if f["kind"] != "audit" or len(ys) < 2: return []
    if not (isinstance(ys[1].get("op"), int) and ys[1].get("op")): return []
    a = d.json("list.json", corp_code=f["corp"], pblntf_ty="F", bgn_de="20230101", end_de="20261231", last_reprt_at="Y", page_count=100)
    w = [r for r in (a or {}).get("list", []) if f"({ys[1]['y']}." in r["report_nm"] and "감사보고서" in r["report_nm"] and (("연결" in r["report_nm"]) == bool(f.get("con")))]
    if not w: return []
    b = d.zip("document.xml", rcept_no=w[0]["rcept_no"]); p = F.parse_audit(b).get("cur", {})
    if not any(k in p and p[k] and p[k] == -ys[1].get(k, 0) for k in ("op", "ni")): return ["비교함"]
    sg = lambda v: "-" if v < 0 else "+"
    return ["새 보고서로 읽은 전년 %s%s | 옛 보고서로 읽은 당년 %s%s" % (sg(ys[1]["op"]), sg(ys[1].get("ni", 0)), sg(p["op"]), sg(p.get("ni", 0))),
            "새: " + shape(d.zip("document.xml", rcept_no=f["rcp"])), "옛: " + shape(b)]
t = get_db().reference("teamdata_test_trend").get() or {}
fs = [v["fin"] for v in t.values() if isinstance(v, dict) and v.get("fin")]
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(one, fs):
        for x in r: print(x)
print("끝")
