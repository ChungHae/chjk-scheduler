# -*- coding: utf-8 -*-
# r297 — 미수현황 나열·쪽 이동 · 거래처 동향 화면을 미수현황과 같은 디자인으로 (사용자 지시 2026-12-03)
#  ① 미수현황: 장기미수 → 미수 → 진행 → 완납 순, 같은 상태 안에서 미수 잔액 큰 순
#  ② 미수현황 쪽 이동: 가운데 쪽으로도 바로 갈 수 있게 번호 단추(한 번에 10개까지)
#  ③ 거래처 동향: 가로를 미수현황처럼 화면 전체로
#  ④ 거래처 동향: 둥근 모서리를 전부 각지게 + 툴바·칩·표를 미수현황과 같은 모양으로, 표 제목 가운데 정렬
import sys, io

src, dst = sys.argv[1], sys.argv[2]
IS_TEST = '--test' in sys.argv
s = io.open(src, encoding='utf-8').read()
n = 0

def rep(old, new, cnt, label):
    global s, n
    got = s.count(old)
    assert got == cnt, 'NEED %s: expected %d, got %d' % (label, cnt, got)
    s = s.replace(old, new)
    n += 1

# ── ① 미수현황 나열 차례 ───────────────────────────────────────────────
rep(
"""  var _FX_STC = { '완납':'#15803d', '진행':'#1B3A6B', '미수':'#d97706', '장기미수':'#dc2626' };""",
"""  var _FX_STC = { '완납':'#15803d', '진행':'#1B3A6B', '미수':'#d97706', '장기미수':'#dc2626' };
  // r297: 나열 차례 — 장기미수 → 미수 → 진행 → 완납, 같은 상태 안에서는 미수 잔액 큰 순
  var _FX_STORD = { '장기미수':0, '미수':1, '진행':2, '완납':3 };
  function _fxArCmp(a, b){
    var oa=_FX_STORD[a.status], ob=_FX_STORD[b.status];
    if(oa===undefined) oa=9; if(ob===undefined) ob=9;
    if(oa!==ob) return oa-ob;
    if(b.bal!==a.bal) return b.bal-a.bal;
    if(b.over!==a.over) return b.over-a.over;
    return String(a.name||'').localeCompare(String(b.name||''), 'ko');
  }""", 1, 'AR-CMP')

rep(
"""    // r153: 검색 중에는 "검색어로 시작하는 거래처" 를 앞으로. 같은 순위 안에서는 기존대로 잔액 큰 순.
    if(_fxQ){
      data=_fxRankSort(data, _fxQ,
        function(x){ return x.name; }, function(x){ return x.vbiz; },
        function(a,b){ return b.bal-a.bal; });
    } else {
      data.sort(function(a,b){ return b.bal-a.bal; });
    }""",
"""    // r297: 상태 차례(장기미수 → 미수 → 진행 → 완납) 먼저, 그 안에서 미수 잔액 큰 순.
    // r153: 검색 중에는 "검색어로 시작하는 거래처" 가 그보다 앞선다.
    if(_fxQ){
      data=_fxRankSort(data, _fxQ,
        function(x){ return x.name; }, function(x){ return x.vbiz; }, _fxArCmp);
    } else {
      data.sort(_fxArCmp);
    }""", 1, 'AR-SORT')

# ── ② 쪽 이동 번호 ────────────────────────────────────────────────────
rep(
"""  // r209: 처음(n=1) / 끝(n=-1) 으로 바로 이동. 끝 페이지 번호는 _fxRenderArBody 가 범위를 맞춰준다.
  window.fxArPageGo = function(n){
    _fxArPage = (n<0) ? 999999 : 1;""",
"""  // r209: 처음(n=1) / 끝(n=-1) 으로 바로 이동. r297: 그 밖의 숫자는 그 쪽으로 바로 간다.
  window.fxArPageGo = function(n){
    _fxArPage = (n<0) ? 999999 : Math.max(1, n|0);""", 1, 'AR-GO')

rep(
"""    var _first=(page<=1), _last=(page>=totalPages);
    return '<div style="display:flex;align-items:center;justify-content:center;gap:6px;padding:10px var(--mpx,24px);border-top:1px solid #eef2f7;background:#fafbfc">'
      + _pb('fxArPageGo(1)',    '&laquo; 처음', _first)
      + _pb('fxArPageDelta(-1)','&lsaquo; 이전', _first)
      + '<span style="font-size:12px;color:#6b7280;margin:0 6px">'+page+' / '+totalPages+' 페이지 &middot; 조건에 맞는 거래처 '+total+'곳</span>'
      + _pb('fxArPageDelta(1)', '다음 &rsaquo;', _last)
      + _pb('fxArPageGo(-1)',   '끝 &raquo;', _last)
      + '</div>';""",
"""    var _first=(page<=1), _last=(page>=totalPages);
    // r297: 가운데 쪽으로도 바로 갈 수 있게 번호 단추. 한 번에 _FX_AR_PNUM(10)개까지,
    //       보고 있는 쪽이 가운데에 오도록 창이 움직인다. 지금 쪽은 단추 대신 남색 칸.
    var win=_FX_AR_PNUM, from=Math.max(1, page-Math.floor((win-1)/2)), to=Math.min(totalPages, from+win-1);
    from=Math.max(1, Math.min(from, to-win+1));
    var nums='';
    for(var p=from; p<=to; p++){
      nums += (p===page)
        ? '<span style="font-size:11.5px;padding:3px 11px;border:1px solid #1B3A6B;background:#1B3A6B;color:#fff;font-weight:700">'+p+'</span>'
        : _pb('fxArPageGo('+p+')', String(p), false);
    }
    return '<div style="display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap;padding:10px var(--mpx,24px);border-top:1px solid #eef2f7;background:#fafbfc">'
      + _pb('fxArPageGo(1)',    '처음', _first)
      + _pb('fxArPageDelta(-1)','이전', _first)
      + '<span style="display:inline-flex;gap:4px;margin:0 4px">'+nums+'</span>'
      + _pb('fxArPageDelta(1)', '다음', _last)
      + _pb('fxArPageGo(-1)',   '끝', _last)
      + '<span style="font-size:12px;color:#6b7280;margin-left:10px">'+page+' / '+totalPages+' 쪽 &middot; 조건에 맞는 거래처 '+total+'곳</span>'
      + '</div>';""", 1, 'AR-PAGER')

rep(
"""  function _fxArPagerHtml(total, pageSize, page){""",
"""  var _FX_AR_PNUM = 10;   // r297: 쪽 번호를 한 번에 몇 개까지 보여 줄지
  function _fxArPagerHtml(total, pageSize, page){""", 1, 'AR-PNUM')

# ── ③④ 거래처 동향 — 미수현황과 같은 디자인 ─────────────────────────────
rep(
"""  function _tdChip(st){ var c=_TD_ST[st]||_TD_ST['안정']; return '<span style="display:inline-block;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:700;color:'+c.c+';background:'+c.b+'">'+st+'</span>'; }""",
"""  // r297: 미수현황 상태 배지와 같은 모양(각진 테두리 칸)
  function _tdChip(st){ var c=_TD_ST[st]||_TD_ST['안정']; return '<span style="display:inline-block;font-size:11px;font-weight:700;color:'+c.c+';border:1px solid '+c.c+';padding:1px 7px;white-space:nowrap">'+st+'</span>'; }""", 1, 'TD-CHIP')

rep(
"""    var I='box-sizing:border-box;padding:6px 8px;border:1.5px solid #d6e0ec;border-radius:7px;font-size:12.5px;font-family:inherit';
    var tn={bad:['나쁜 소식','#dc2626'],""",
"""    var I='box-sizing:border-box;padding:6px 8px;border:1px solid #c8d2de;border-radius:0;font-size:12.5px;font-family:inherit';   // r297 각지게
    var tn={bad:['나쁜 소식','#dc2626'],""", 1, 'TD-DETAIL-I')

# 본체 — 손잡이 정의부터 pg.innerHTML 끝까지 통째로 다시 쓴다
OLD_HEAD = """    var I='box-sizing:border-box;padding:7px 9px;border:1.5px solid #d6e0ec;border-radius:8px;font-size:12.5px;font-family:inherit';
    var B=function(on){ return 'padding:5px 12px;border-radius:999px;border:1.5px solid '+(on?'#1B3A6B':'#d6e0ec')+';background:'+(on?'#1B3A6B':'#fff')+';color:'+(on?'#fff':'#374151')+';font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit'; };
    var K=function(lb, v, sub){ return '<div style="flex:1 1 150px;background:#fff;border:1px solid #e5eaf1;border-radius:12px;padding:11px 14px"><div style="font-size:11.5px;color:#6b7280">'+lb+'</div><div style="font-size:18px;font-weight:800;color:#14305c;margin-top:2px">'+v+'</div>'+(sub?'<div style="font-size:11.5px;margin-top:1px">'+sub+'</div>':'')+'</div>'; };
    var TH='padding:8px 8px;text-align:left;white-space:nowrap', TD='padding:8px 8px;vertical-align:top';"""
NEW_HEAD = """    // r297: 미수현황과 같은 모양 — 각진 테두리, 같은 표 제목·칸 스타일
    var I='box-sizing:border-box;padding:4px 6px;border:1px solid #c8d2de;border-radius:0;font-size:12.5px;font-family:inherit;color:#14305c';
    var B=function(on){ return 'padding:3px 11px;border-radius:0;border:1px solid '+(on?'#1B3A6B':'#d3dce6')+';background:'+(on?'#1B3A6B':'#fff')+';color:'+(on?'#fff':'#374151')+';font-size:11.5px;font-weight:'+(on?'700':'500')+';cursor:pointer;font-family:inherit'; };
    var K=function(lb, v, sub){ return _fxChip(lb, v+(sub?(' <span style="font-weight:400;color:#6b7280;font-size:11.5px">'+sub+'</span>'):''), false); };
    var TH='padding:9px 10px;background:#fafafa;color:#888;font-weight:500;font-size:12px;text-align:center;border-bottom:2px solid #d3dce6;border-right:1px solid #e3e9f0;white-space:nowrap';
    var TD='padding:9px 10px;border-bottom:1px solid #eef2f7;border-right:1px solid #eef2f7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle;font-size:12.5px';"""
rep(OLD_HEAD, NEW_HEAD, 1, 'TD-TOKENS')

OLD_BODY = """      var h='<tr onclick="tdOpen(\\''+_tdA(r.key)+'\\')" style="border-top:1px solid #eef2f7;cursor:pointer'+(_td.open===r.key?';background:#f5f8ff':'')+'">'
        +'<td style="'+TD+'">'+_tdChip(r.st)+'</td>'"""
NEW_BODY = """      var h='<tr onclick="tdOpen(\\''+_tdA(r.key)+'\\')" style="cursor:pointer'+(_td.open===r.key?';background:#f4f8fe':'')+'">'
        +'<td style="'+TD+';text-align:center">'+_tdChip(r.st)+'</td>'"""
rep(OLD_BODY, NEW_BODY, 1, 'TD-ROW')

OLD_SIG = """        +'<td style="'+TD+';font-size:12px;color:'+(r.bad.length?'#b91c1c':(r.good.length?'#15803d':'#9ca3af'))+';max-width:340px">'"""
NEW_SIG = """        +'<td style="'+TD+';font-size:12px;color:'+(r.bad.length?'#b91c1c':(r.good.length?'#15803d':'#9ca3af'))+'" title="'+_tdA(sig.join(' · '))+'">'"""
rep(OLD_SIG, NEW_SIG, 1, 'TD-SIG')

rep("""        +'<td style="'+TD+';white-space:nowrap;color:#374151">'+esc(r.lastDep||'-')+'</td><td style="'+TD+';white-space:nowrap;color:#374151">'+esc(r.who||'')+'</td>'""",
    """        +'<td style="'+TD+';white-space:nowrap;text-align:center;color:#6b7280">'+esc(r.lastDep||'-')+'</td><td style="'+TD+';white-space:nowrap;text-align:center;color:#374151">'+esc(r.who||'')+'</td>'""", 1, 'TD-TAIL')

# 바깥 틀 · 툴바 · 요약 · 표
OLD_WRAP = """    pg.innerHTML='<div style="max-width:1320px;margin:0 auto;padding:4px 2px">'
      +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><div style="font-size:18px;font-weight:800;color:#14305c">거래처 동향</div><span style="font-size:12px;color:#6b7280">기준일 '+_tdAgo(0)+' · 최근 3개월(90일)을 작년 같은 기간과 비교</span><span style="flex:1"></span>'
        +['all','서울','화성'].map(function(g){ return '<button style="'+B(_td.rgn===g)+'" onclick="tdSet(\\'rgn\\',\\''+g+'\\')">'+(g==='all'?'전체 지점':g)+'</button>'; }).join('')
        +'<button style="'+B(_td.mine)+'" onclick="tdSet(\\'mine\\','+(!_td.mine)+')">내 담당만</button></div>'
      +'<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">'+K('최근 3개월 매출(공급가)', _tdEok(sum.s3), '작년 같은 기간 대비 '+_tdPct(sum.s3,sum.y3))+K('최근 3개월 입금', _tdEok(sum.d3))+K('미수 잔액', _tdEok(sum.bal))+K('결제기일 지난 금액', '<span style="color:#dc2626">'+_tdEok(sum.od)+'</span>')+K('살펴볼 거래처', '<span style="color:#dc2626">위험 '+cnt['위험']+'</span> <span style="color:#d97706;font-size:15px">· 주의 '+cnt['주의']+'</span>', '<span style="color:#15803d">성장 '+cnt['성장']+'곳</span>')+'</div>'
      +(_td.newsErr?'<div style="font-size:12px;color:#b45309;margin-bottom:8px">'+esc(_td.newsErr)+' — 거래 흐름만으로 판정했습니다.</div>':'')
      +'<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:10px">'
        +[['all','전체 '+base.length],['위험','위험 '+cnt['위험']],['주의','주의 '+cnt['주의']],['성장','성장 '+cnt['성장']],['안정','안정 '+cnt['안정']]].map(function(o){ return '<button style="'+B(_td.f===o[0])+'" onclick="tdSet(\\'f\\',\\''+o[0]+'\\')">'+o[1]+'</button>'; }).join('')
        +'<input id="tdQ" value="'+_tdA(_td.q)+'" placeholder="업체명·담당자 검색" oninput="tdSet(\\'q\\',this.value)" style="'+I+';width:200px;margin-left:6px"></div>'
      +'<div style="background:#fff;border:1px solid #e5eaf1;border-radius:12px;overflow:auto">'+(rows.length?('<table style="width:100%;border-collapse:collapse;font-size:12.5px;min-width:980px"><thead><tr style="background:#f6f8fb;color:#14305c;font-size:11.5px"><th style="'+TH+'">상태</th><th style="'+TH+'">거래처</th><th style="'+TH+'">신호</th><th style="'+TH+';text-align:right">최근 3개월 매출</th><th style="'+TH+';text-align:right">작년 대비</th><th style="'+TH+';text-align:right">미수</th><th style="'+TH+';text-align:right">기일 경과</th><th style="'+TH+'">마지막 입금</th><th style="'+TH+'">담당</th><th style="'+TH+'"></th></tr></thead><tbody>'+body+'</tbody></table>'):'<div style="padding:34px;text-align:center;color:#9ca3af;font-size:13px">'+(_td.mine?'내 담당 업체 중 해당하는 곳이 없습니다.':'해당하는 거래처가 없습니다.')+'</div>')+'</div>'
      +(rows.length>300?'<div style="font-size:11.5px;color:#6b7280;margin-top:6px">앞에서부터 300곳만 표시 — 검색으로 좁혀 주세요.</div>':'')
      +'<div style="font-size:11.5px;color:#6b7280;margin-top:8px;line-height:1.7">판정 기준 — <b>위험·주의</b>: 결제기일 경과 · 60일 넘게 입금 없음 · 미수 증가 · 매출 급감(작년 또는 직전 3개월의 절반 이하) · 어음 결제 전환 · 나쁜 소식. <b>성장</b>: 주의 신호 없이 매출 30% 이상 증가 또는 좋은 소식. 최근 18개월 안에 거래가 있거나 미수가 남은 거래처만 보입니다. 줄을 누르면 12개월 흐름과 소식이 열립니다.</div></div>';"""

NEW_WRAP = """    // r297: 미수현황(#pageFx)과 같은 틀 — 툴바는 화면 전체 폭, 표는 좌우 끝까지
    var TDCSS='<style>'
      +'#pageTrend .td-tb{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:calc(var(--mpy)*-1) calc(var(--mpx)*-1) 14px;min-height:var(--snh,36px);padding:4px var(--mpx);background:#fff;border:0;border-bottom:1px solid #e5e5e5;box-shadow:0 2px 6px rgba(15,23,42,.06);box-sizing:border-box}'
      +'#pageTrend .td-lb{font-size:12.5px;font-weight:700;color:#14305c;white-space:nowrap;flex-shrink:0}'
      +'#pageTrend .td-dv{width:1px;height:18px;background:#e5e5e5;flex-shrink:0;margin:0 4px}'
      +'#pageTrend .btn{border-radius:0 !important}'
      +'#pageTrend .td-wrap{background:#fff;border:1px solid #d6deea;border-left:none;border-right:none;margin:0 calc(var(--mpx, 24px)*-1);overflow-x:auto}'
      +'#pageTrend table.td-tbl{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:12.5px;min-width:1180px}'
      +'#pageTrend tr.td-row:hover{background:#f7fafd}'
      +'</style>';
    pg.innerHTML=TDCSS
      +'<div class="td-tb"><span class="td-lb">거래처 동향</span>'
        +'<input id="tdQ" value="'+_tdA(_td.q)+'" placeholder="업체명·담당자 검색…" oninput="tdSet(\\'q\\',this.value)" autocomplete="off" style="'+I+';width:260px;max-width:100%">'
        +'<span class="td-dv"></span>'
        +'<div style="display:flex;gap:4px">'+['all','서울','화성'].map(function(g){ return '<button type="button" style="'+B(_td.rgn===g)+'" onclick="tdSet(\\'rgn\\',\\''+g+'\\')">'+(g==='all'?'전체':g)+'</button>'; }).join('')+'</div>'
        +'<span class="td-dv"></span>'
        +'<div style="display:flex;gap:4px">'+[['all','전체 '+base.length],['위험','위험 '+cnt['위험']],['주의','주의 '+cnt['주의']],['성장','성장 '+cnt['성장']],['안정','안정 '+cnt['안정']]].map(function(o){ return '<button type="button" style="'+B(_td.f===o[0])+'" onclick="tdSet(\\'f\\',\\''+o[0]+'\\')">'+o[1]+'</button>'; }).join('')+'</div>'
        +'<span class="td-dv"></span>'
        +'<button type="button" style="'+B(_td.mine)+'" onclick="tdSet(\\'mine\\','+(!_td.mine)+')">내 담당만</button>'
        +'<span style="flex:1"></span><span style="font-size:11px;color:#9ca3af;white-space:nowrap">기준일 '+_tdAgo(0)+' · 최근 3개월(90일)을 작년 같은 기간과 비교</span></div>'
      +'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">'+K('최근 3개월 매출', _tdEok(sum.s3), '작년 대비 '+_tdPct(sum.s3,sum.y3))+K('최근 3개월 입금', _tdEok(sum.d3))+K('미수 잔액', _tdEok(sum.bal))+K('기일 지난 금액', '<span style="color:#dc2626">'+_tdEok(sum.od)+'</span>')+K('위험', cnt['위험']+'곳')+K('주의', cnt['주의']+'곳')+K('성장', cnt['성장']+'곳')+'</div>'
      +(_td.newsErr?'<div style="font-size:12px;color:#b45309;margin-bottom:8px">'+esc(_td.newsErr)+' — 거래 흐름만으로 판정했습니다.</div>':'')
      +(rows.length?('<div class="td-wrap"><table class="td-tbl">'
        +'<colgroup><col style="width:84px"><col><col style="width:340px"><col style="width:128px"><col style="width:92px"><col style="width:118px"><col style="width:92px"><col style="width:104px"><col style="width:88px"><col style="width:72px"></colgroup>'
        +'<thead><tr><th style="'+TH+'">상태</th><th style="'+TH+'">거래처</th><th style="'+TH+'">신호</th><th style="'+TH+'">최근 3개월 매출</th><th style="'+TH+'">작년 대비</th><th style="'+TH+'">미수</th><th style="'+TH+'">기일 경과</th><th style="'+TH+'">마지막 입금</th><th style="'+TH+'">담당</th><th style="'+TH+'">소식</th></tr></thead>'
        +'<tbody>'+body+'</tbody></table></div>')
        :'<div class="td-wrap"><div style="padding:48px;text-align:center;color:#b6bec9;font-size:13px">'+(_td.mine?'내 담당 업체 중 해당하는 곳이 없습니다.':'해당하는 거래처가 없습니다.')+'</div></div>')
      +(rows.length>300?'<div style="font-size:11.5px;color:#6b7280;margin-top:6px">앞에서부터 300곳만 표시 — 검색으로 좁혀 주세요.</div>':'')
      +'<div style="font-size:11.5px;color:#6b7280;margin-top:8px;line-height:1.7">판정 기준 — <b>위험·주의</b>: 결제기일 경과 · 60일 넘게 입금 없음 · 미수 증가 · 매출 급감(작년 또는 직전 3개월의 절반 이하) · 어음 결제 전환 · 나쁜 소식. <b>성장</b>: 주의 신호 없이 매출 30% 이상 증가 또는 좋은 소식. 최근 18개월 안에 거래가 있거나 미수가 남은 거래처만 보입니다. 줄을 누르면 12개월 흐름과 소식이 열립니다.</div>';"""
rep(OLD_WRAP, NEW_WRAP, 1, 'TD-WRAP')

# 줄에 hover 효과용 class
rep("""      var h='<tr onclick="tdOpen(\\''+_tdA(r.key)+'\\')" style="cursor:pointer""",
    """      var h='<tr class="td-row" onclick="tdOpen(\\''+_tdA(r.key)+'\\')" style="cursor:pointer""", 1, 'TD-ROWCLS')

if IS_TEST:
    import re
    m = re.search(r'<!-- test build r\d+ [\d-]+ -->', s)
    assert m, 'NEED test marker'
    s = s.replace(m.group(0), '<!-- test build r297 2026-12-03 -->')
    n += 1

# 지켜야 할 것
assert '_fxArCmp' in s and s.count('_fxArCmp') == 3, 'KEEP cmp uses'
assert 'b.bal-a.bal' in s, 'KEEP balance order inside status'
assert '_FX_AR_PNUM = 10' in s, 'KEEP page-number window'
assert 'max-width:1320px' not in s, 'FORBIDDEN old trend width'
assert 'border-radius:999px' not in s.split('window.renderTrendPage')[1][:9000], 'FORBIDDEN round pill in trend'
assert 'td-wrap' in s and 'td-tbl' in s, 'KEEP new trend table'
assert s.count('_CU_HIDE') == 3, 'KEEP r296'
assert "cTot  :[47.50" in s, 'KEEP r293'

io.open(dst, 'w', encoding='utf-8').write(s)
print('r297 edits applied:', n)
