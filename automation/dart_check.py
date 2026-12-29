"""한 번만 쓰는 읽기 전용 점검 2 — 어긋난 곳과 감사의견 판독만 다시 본다. 건수·표시만 출력. DB 에 쓰지 않는다."""
import os, re
from concurrent.futures import ThreadPoolExecutor
from common_firebase import get_db
import dart_fin as F
d = F.Dart(os.environ["DART_API_KEY"].strip())
def flat(b): return re.sub(r"\s", "", "".join(F.text_of(F.decode(x)) for x in b))
def one(f):
    out = []
    ys = f.get("y") or []
    if f["kind"] != "audit": return out
    if f.get("op") not in ("적정",):
        t = flat(d.zip("document.xml", rcept_no=f["rcp"]))
        out.append("의견 %s | 비한정 %s | 거절근거 %s | 부적정근거 %s | 한정근거 %s | 감사의견근거 %s | 표명하지않 %s | 제외하고는 %s | 공정하게표시 %s" % (f.get("op"),
            "비한정의견" in t, bool(re.search("의견거절의?근거", t)), bool(re.search("부적정의견의?근거", t)), bool(re.search("(?<!비)한정의견의?근거", t)), bool(re.search("감사의견의?근거", t)),
            bool(re.search("의견을표명하지(아니|않)", t)), bool(re.search("영향을제외하고는", t)), "공정하게표시" in t))
    if len(ys) > 1:
        a = d.json("list.json", corp_code=f["corp"], pblntf_ty="F", bgn_de="20230101", end_de="20261231", last_reprt_at="Y", page_count=100)
        w = [r for r in (a or {}).get("list", []) if f"({ys[1]['y']}." in r["report_nm"] and "감사보고서" in r["report_nm"] and (("연결" in r["report_nm"]) == bool(f.get("con")))]
        if w:
            p = F.parse_audit(d.zip("document.xml", rcept_no=w[0]["rcept_no"])).get("cur", {})
            z = []
            for k in ("as", "li", "eq", "rev", "op", "ni"):
                if k in p and k in ys[1] and abs(p[k] - ys[1][k]) > max(1000, abs(p[k]) * .001):
                    z.append(k + (":부호반대" if p[k] == -ys[1][k] else ":차이%d%%" % min(999, abs(p[k] - ys[1][k]) * 100 // max(1, abs(p[k])))))
            if z:
                t = flat(d.zip("document.xml", rcept_no=f["rcp"]))
                out.append("어긋남 %s | 새 보고서에 재작성 언급 %s | 신고서 이름에 정정 %s" % (" ".join(z), "재작성" in t, "정정" in w[0]["report_nm"]))
    return out
t = get_db().reference("teamdata_test_trend").get() or {}
fs = [v["fin"] for v in t.values() if isinstance(v, dict) and v.get("fin")]
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(one, fs):
        for x in r: print(x)
print("끝")
