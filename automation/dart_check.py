"""한 번만 쓰는 읽기 전용 점검 — 받아 둔 재무 숫자를 다른 자료와 맞춰 본다. 건수만 출력(이름·금액 없음). DB 에 쓰지 않는다."""
import datetime as dt, os
from collections import Counter
from common_firebase import get_db
import dart_fin as F

def acct_all(d, corp, y):
    for fs in ("CFS", "OFS"):
        a = d.json("fnlttSinglAcntAll.json", corp_code=corp, bsns_year=y, reprt_code="11011", fs_div=fs)
        if a:
            o = {}
            for r in a["list"]:
                i = r.get("account_id")
                for k, ids in (("as", ("ifrs-full_Assets",)), ("li", ("ifrs-full_Liabilities",)), ("eq", ("ifrs-full_Equity",)), ("rev", ("ifrs-full_Revenue",)), ("op", ("dart_OperatingIncomeLoss",))):
                    if i in ids and r.get("sj_div") in ("BS", "IS", "CIS") and k not in o:
                        v = F.to_num(r.get("thstrm_amount"))
                        if v is not None: o[k] = v
            return o
    return {}

def main():
    db = get_db(); d = F.Dart(os.environ["DART_API_KEY"].strip())
    t = db.reference("teamdata_test_trend").get() or {}; t2 = db.reference("teamdata_stage_trend").get() or {}
    fs = {k: v["fin"] for k, v in t.items() if isinstance(v, dict) and v.get("fin")}
    c = Counter(); yr = Counter(); fail = 0
    c["본·테스트 같음"] = sum(1 for k, f in fs.items() if (t2.get(k) or {}).get("fin", {}).get("rcp") == f.get("rcp"))
    for k, f in fs.items():
        c["전체"] += 1; c["종류 " + f["kind"]] += 1; c["찾은법 " + f.get("match", "")] += 1
        ys = f.get("y") or []
        if not ys: c["숫자 없음"] += 1; continue
        y = ys[0]; yr[y["y"]] += 1
        c["의견 " + (f.get("op") or "모름")] += 1; c["계속기업 언급"] += bool(f.get("gc"))
        for a in ("rev", "op", "ni", "li", "eq", "ca", "cl"): c["빠짐 " + a] += a not in y
        if all(a in y for a in ("as", "li", "eq")): c["자산=부채+자본 " + ("맞음" if abs(y["as"] - y["li"] - y["eq"]) <= abs(y["as"]) * .01 else "틀림")] += 1
        if y.get("as") and "rev" in y: c["매출/자산 " + ("보통" if .05 <= y["rev"] / y["as"] <= 20 else "이상")] += 1
        c["자산 1억 미만"] += 0 < y.get("as", 1e9) < 1e8
        try:
            if f["kind"] == "biz":
                o = acct_all(d, f["corp"], y["y"])
                for a in ("as", "li", "eq", "rev", "op"):
                    if a in o and a in y: c[f"공시 전체표 {a} " + ("일치" if o[a] == y[a] else "다름")] += 1
            elif len(ys) > 1:
                a = d.json("list.json", corp_code=f["corp"], pblntf_ty="F", bgn_de="20230101", end_de="20261231", last_reprt_at="Y", page_count=100)
                w = [r for r in (a or {}).get("list", []) if f"({ys[1]['y']}." in r["report_nm"] and "감사보고서" in r["report_nm"] and (("연결" in r["report_nm"]) == bool(f.get("con")))]
                if w:
                    p = F.parse_audit(d.zip("document.xml", rcept_no=w[0]["rcept_no"])).get("cur", {})
                    for a in ("as", "li", "eq", "rev", "op", "ni"):
                        if a in p and a in ys[1]:
                            q = p[a]; c[f"전년 보고서 {a} " + ("일치" if abs(q - ys[1][a]) <= max(1000, abs(q) * .001) else ("5%안" if abs(q - ys[1][a]) <= abs(q) * .05 else "다름"))] += 1
        except Exception as e:
            fail += 1; print("점검 못함", type(e).__name__)
    for k in sorted(c): print(k, c[k])
    print("최근 결산연도", dict(sorted(yr.items())), "점검 실패", fail)
main()
