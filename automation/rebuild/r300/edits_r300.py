# -*- coding: utf-8 -*-
# r300 — 거래처 동향: 기다리는 시간을 줄이고, 나열 차례를 미수현황식으로 (사용자 지시 2026-12-03)
#  ① 느림의 주범 _tdOwners — 담당 업체 한 곳마다 _fxClientOpts() 를 통째로 다시 만들어 정렬했다
#     (실측 100ms). 업체 목록을 **한 번만** 지도로 만들어 쓴다 → 3ms 아래.
#  ② _fxClientOpts() 자체도 한 틱 동안 기억한다(다른 화면도 같이 빨라진다).
#  ③ 소식(_trend)을 기다리지 않는다 — 거래 자료만 오면 먼저 그리고, 소식이 오면 다시 그린다(왕복 1회 절약).
#  ④ 회계 탭에 들어오는 순간 소식을 미리 받아 둔다.
#  ⑤ 불러오는 동안에도 툴바·표 틀을 그려 둔다(빈 화면 대신).
#  ⑥ 검색은 미수현황과 같은 180ms 디바운스 — 글자마다 화면 전체를 다시 그리지 않는다.
#  ⑦ _tdOne: 날짜 기준값 7개를 밖에서 한 번만 계산 · 3개월 전 잔액을 같은 루프에서 구한다(한 바퀴 절약).
#  ⑧ 나열 차례: 위험 → 주의 → 성장 → 안정, 그다음 **미수 잔액 큰 순**.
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

# ── ② _fxClientOpts 한 틱 기억 ─────────────────────────────────────────
rep(
"""  function _fxClientOpts(){
    var seen={}, out=[];""",
"""  // r300: 같은 순간에 여러 번 불리는 일이 많다(담당 연결·중복 후보 등). 한 틱 동안만 기억한다 —
  //       사용자가 뭔가 바꾼 뒤에는 이미 다음 틱이라 묵은 값이 나갈 일이 없다.
  var _fxCOCache=null;
  function _fxClientOpts(){
    if(_fxCOCache) return _fxCOCache;
    var r=_fxClientOptsBuild();
    _fxCOCache=r; Promise.resolve().then(function(){ _fxCOCache=null; });
    return r;
  }
  function _fxClientOptsBuild(){
    var seen={}, out=[];""", 1, 'CLIENTOPTS-CACHE')

# ── ① 담당 연결을 지도 한 번으로 ───────────────────────────────────────
rep(
"""  function _tdOwners(){   // 원장 줄 → 담당자 (담당 업체 r225 의 이름을 사업자번호로 이어 준다)
    var mp={}, by={}; try{ mp=_coMap(); }catch(_e){}
    Object.keys(mp).forEach(function(vn){ by['N:'+String(vn).replace(/\\s+/g,'')]=mp[vn].who; ['서울','화성'].forEach(function(b){ try{ var vb=_fxClientVbiz(vn,b); if(vb) by[vb]=mp[vn].who; }catch(_e){} }); });
    return function(r){ return by[r.vbiz] || by['N:'+String(r.name).replace(/\\s+/g,'')] || ''; };
  }""",
"""  function _tdOwners(){   // 원장 줄 → 담당자 (담당 업체 r225 의 이름을 사업자번호로 이어 준다)
    // r300: 전에는 담당 업체 한 곳마다 _fxClientVbiz() 를 불러 업체 목록(수백 곳)을 통째로
    //       다시 만들고 정렬했다 — 실측 100ms. 지도를 **한 번만** 만들어 쓴다.
    var mp={}, by={}; try{ mp=_coMap(); }catch(_e){}
    var vbOf={}; try{ _fxClientOpts().forEach(function(o){ if(o.vbiz) vbOf[o.name]=o.vbiz; }); }catch(_e){}
    Object.keys(mp).forEach(function(vn){
      by['N:'+String(vn).replace(/\\s+/g,'')]=mp[vn].who;
      var vb=vbOf[vn];
      if(vb){ by[vb]=mp[vn].who; return; }
      ['서울','화성'].forEach(function(b){ try{ var v2=_fxVbizOf(b, vn); if(v2) by[v2]=mp[vn].who; }catch(_e){} });
    });
    return function(r){ return by[r.vbiz] || by['N:'+String(r.name).replace(/\\s+/g,'')] || ''; };
  }""", 1, 'TD-OWNERS')

# ── ⑦ _tdOne: 날짜 기준값을 밖에서 받고, 3개월 전 잔액을 같은 루프에서 ──
rep(
"""  function _tdOne(x){
    var L=x.L||{invs:[],deps:[],adjs:[]}, t0=_tdAgo(0), a90=_tdAgo(90), a180=_tdAgo(180), y0=_tdAgo(365), y90=_tdAgo(455), a360=_tdAgo(360);
    var s3=0,p3=0,y3=0,d3=0,nNow=0,dNow=0,nPrev=0,dPrev=0;
    L.invs.forEach(function(e){ var d=e.date, v=_tdSup(e); if(d>a90&&d<=t0) s3+=v; else if(d>a180&&d<=a90) p3+=v; if(d>y90&&d<=y0) y3+=v; });
    L.deps.forEach(function(e){ var d=e.date, v=Number(e.amount)||0; if(d>a90&&d<=t0) d3+=v; if(d>a180&&d<=t0){ dNow+=v; if(e.kind==='note') nNow+=v; } else if(d>a360&&d<=a180){ dPrev+=v; if(e.kind==='note') nPrev+=v; } });
    var balAt=function(dt){ var b=0; if(L.opening && (!L.openDate || L.openDate<=dt)) b+=L.opening; L.invs.forEach(function(e){ if(e.date<=dt) b+=Number(e.total)||0; }); (L.adjs||[]).forEach(function(a){ if(a.date<=dt) b+=Number(a.amount)||0; }); L.deps.forEach(function(e){ if(e.date<=dt) b-=Number(e.amount)||0; }); return b; };
    var bal=x.bal, bal90=balAt(a90), over=x.over||0, od=(x.aging?(x.aging[1]+x.aging[2]+x.aging[3]+x.aging[4]):0);""",
"""  // r300: 날짜 기준값은 거래처마다 새로 만들 까닭이 없다 — 한 번 만들어 돌려 쓴다.
  function _tdDays(){ return { t0:_tdAgo(0), a60:_tdAgo(60), a90:_tdAgo(90), a180:_tdAgo(180), y0:_tdAgo(365), y90:_tdAgo(455), a360:_tdAgo(360) }; }
  function _tdOne(x, D){
    D = D || _tdDays();
    var L=x.L||{invs:[],deps:[],adjs:[]}, t0=D.t0, a90=D.a90, a180=D.a180, y0=D.y0, y90=D.y90, a360=D.a360;
    var s3=0,p3=0,y3=0,d3=0,nNow=0,dNow=0,nPrev=0,dPrev=0;
    // r300: 3개월 전 잔액(bal90)을 따로 한 바퀴 더 돌지 않고 같은 루프에서 모은다.
    var b90=0; if(L.opening && (!L.openDate || L.openDate<=a90)) b90+=L.opening;
    L.invs.forEach(function(e){ var d=e.date, v=_tdSup(e); if(d>a90&&d<=t0) s3+=v; else if(d>a180&&d<=a90) p3+=v; if(d>y90&&d<=y0) y3+=v; if(d<=a90) b90+=Number(e.total)||0; });
    L.deps.forEach(function(e){ var d=e.date, v=Number(e.amount)||0; if(d>a90&&d<=t0) d3+=v; if(d>a180&&d<=t0){ dNow+=v; if(e.kind==='note') nNow+=v; } else if(d>a360&&d<=a180){ dPrev+=v; if(e.kind==='note') nPrev+=v; } if(d<=a90) b90-=v; });
    (L.adjs||[]).forEach(function(a){ if(a.date<=a90) b90+=Number(a.amount)||0; });
    var bal=x.bal, bal90=b90, over=x.over||0, od=(x.aging?(x.aging[1]+x.aging[2]+x.aging[3]+x.aging[4]):0);""", 1, 'TD-ONE')

rep(
"""    if(over>0 && bal>0 && (!x.lastDep || x.lastDep<_tdAgo(60))){ score+=2;""",
"""    if(over>0 && bal>0 && (!x.lastDep || x.lastDep<D.a60)){ score+=2;""", 1, 'TD-A60')

rep(
"""    var out=[], lim=_tdAgo(550), own=_tdOwners();
    ['서울','화성'].forEach(function(rg){ var Ls=[]; try{ Ls=_fxLedgers(rg)||[]; }catch(_e){} Ls.forEach(function(x){ if(!(x.bal>0) && !(x.lastInv && x.lastInv>=lim)) return; var r=_tdOne(x); r.who=own(r); out.push(r); }); });""",
"""    var out=[], lim=_tdAgo(550), own=_tdOwners(), D=_tdDays();
    ['서울','화성'].forEach(function(rg){ var Ls=[]; try{ Ls=_fxLedgers(rg)||[]; }catch(_e){} Ls.forEach(function(x){ if(!(x.bal>0) && !(x.lastInv && x.lastInv>=lim)) return; var r=_tdOne(x, D); r.who=own(r); out.push(r); }); });""", 1, 'TD-ALL')

# ── ③ 소식을 기다리지 않는다 + 받으면 다시 그린다 ──────────────────────
rep(
"""  async function _tdLoadNews(force){
    if(_td.news && !force) return; if(!_fbDbUrl){ _td.news={}; return; }
    try{ var r=await _fbFetch(_fbDbUrl+'/'+_FB_PATH+'_trend.json'); _td.news=(r&&r.ok)?((await r.json())||{}):{}; _td.newsErr=(r&&r.ok)?'':'소식 자료를 읽지 못했습니다'; }catch(e){ _td.news=_td.news||{}; _td.newsErr='소식 자료를 읽지 못했습니다'; }
    _td.cache=null;
  }""",
"""  // r300: 한 번만 받고, 받아 오는 중이면 그 약속을 같이 쓴다. 다 받으면 동향 화면을 다시 그린다.
  var _tdNewsP=null;
  function _tdLoadNews(force){
    if(_td.news && !force) return Promise.resolve();
    if(_tdNewsP && !force) return _tdNewsP;
    if(!_fbDbUrl){ _td.news={}; return Promise.resolve(); }
    _tdNewsP = (async function(){
      try{ var r=await _fbFetch(_fbDbUrl+'/'+_FB_PATH+'_trend.json'); _td.news=(r&&r.ok)?((await r.json())||{}):{}; _td.newsErr=(r&&r.ok)?'':'소식 자료를 읽지 못했습니다'; }
      catch(e){ _td.news=_td.news||{}; _td.newsErr='소식 자료를 읽지 못했습니다'; }
      _td.cache=null; _tdNewsP=null;
      try{ var p=document.getElementById('pageTrend'); if(p && p.classList.contains('active')) renderTrendPage(); }catch(_e){}
    })();
    return _tdNewsP;
  }""", 1, 'TD-NEWS')

# ── ⑤ 뼈대 먼저 + 거래 자료만 오면 바로 그린다 ─────────────────────────
rep(
"""  window.renderTrendPage=function(){
    var pg=document.getElementById('pageTrend'); if(!pg) return;
    if(!_fxLoaded || !_td.news){
      pg.innerHTML='<div style="padding:40px;text-align:center;color:#9ca3af">거래 자료를 불러오는 중…</div>';
      if(!_td.loading){ _td.loading=true; Promise.all([_fxEnsureData(), _tdLoadNews()]).then(function(){ _td.loading=false; renderTrendPage(); }, function(){ _td.loading=false; pg.innerHTML='<div style="padding:40px;text-align:center;color:#dc2626">거래 자료를 불러오지 못했습니다. 동기화 연결을 확인해 주세요.</div>'; }); }
      return;
    }""",
"""  window.renderTrendPage=function(){
    var pg=document.getElementById('pageTrend'); if(!pg) return;
    // r300: 소식(_trend)은 기다리지 않는다 — 거래 자료만 오면 먼저 그리고, 소식이 오면 다시 그린다.
    //       기다리는 동안에도 툴바와 표 틀을 그려 둔다(빈 화면이 아니라).
    if(!_fxLoaded){
      pg.innerHTML=_tdCss()
        +'<div class="td-tb"><span class="td-lb">거래처 동향</span><span style="flex:1"></span>'
        +'<span style="font-size:11px;color:#9ca3af;white-space:nowrap">거래 자료를 불러오는 중…</span></div>'
        +'<div class="td-wrap"><div style="padding:56px 20px;text-align:center;color:#b6bec9;font-size:13px">자료 불러오는 중…</div></div>';
      if(!_td.loading){ _td.loading=true;
        _tdLoadNews();   // 같이 보내고 기다리지는 않는다
        _fxEnsureData().then(function(){ _td.loading=false; renderTrendPage(); },
          function(){ _td.loading=false; pg.innerHTML='<div style="padding:40px;text-align:center;color:#dc2626">거래 자료를 불러오지 못했습니다. 동기화 연결을 확인해 주세요.</div>'; });
      }
      return;
    }""", 1, 'TD-LOADING')

# CSS 를 함수로 빼서 뼈대에서도 쓴다
rep(
"""    // r297: 미수현황(#pageFx)과 같은 틀 — 툴바는 화면 전체 폭, 표는 좌우 끝까지
    var TDCSS='<style>'""",
"""    var TDCSS=_tdCss();""", 1, 'TDCSS-CALL')

rep(
"""      +'#pageTrend .td-tb{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:calc(var(--mpy)*-1) calc(var(--mpx)*-1) 14px;min-height:var(--snh,36px);padding:4px var(--mpx);background:#fff;border:0;border-bottom:1px solid #e5e5e5;box-shadow:0 2px 6px rgba(15,23,42,.06);box-sizing:border-box}'
      +'#pageTrend .td-lb{font-size:12.5px;font-weight:700;color:#14305c;white-space:nowrap;flex-shrink:0}'
      +'#pageTrend .td-dv{width:1px;height:18px;background:#e5e5e5;flex-shrink:0;margin:0 4px}'
      +'#pageTrend .btn{border-radius:0 !important}'
      +'#pageTrend .q-flat{box-sizing:border-box;height:26px;padding:4px 6px;margin:0;border:none !important;border-radius:0 !important;background:transparent;outline:none;font-size:13px;font-family:inherit;color:#14305c}'
      +'#pageTrend input.q-flat{width:300px;max-width:100%}'
      +'#pageTrend .q-flat:hover{background:rgba(27,58,107,.045)}'
      +'#pageTrend .q-flat:focus{background:#f2f4f7}'
      +'#pageTrend .q-flat::placeholder{color:#aab4c2}'
      +'#pageTrend .td-wrap{background:#fff;border:1px solid #d6deea;border-left:none;border-right:none;margin:0 calc(var(--mpx, 24px)*-1);overflow-x:auto}'
      +'#pageTrend table.td-tbl{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:12.5px;min-width:1180px}'
      +'#pageTrend tr.td-row:hover{background:#f7fafd}'
      +'</style>';
""", "", 1, 'TDCSS-BODY')

# CSS 함수 정의를 _tdChip 앞에 넣는다
rep(
"""  // r297: 미수현황 상태 배지와 같은 모양(각진 테두리 칸)""",
"""  // r297: 미수현황(#pageFx)과 같은 틀 — 툴바는 화면 전체 폭, 표는 좌우 끝까지. r300: 뼈대에서도 쓰려고 함수로.
  function _tdCss(){ return '<style>'
      +'#pageTrend .td-tb{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:calc(var(--mpy)*-1) calc(var(--mpx)*-1) 14px;min-height:var(--snh,36px);padding:4px var(--mpx);background:#fff;border:0;border-bottom:1px solid #e5e5e5;box-shadow:0 2px 6px rgba(15,23,42,.06);box-sizing:border-box}'
      +'#pageTrend .td-lb{font-size:12.5px;font-weight:700;color:#14305c;white-space:nowrap;flex-shrink:0}'
      +'#pageTrend .td-dv{width:1px;height:18px;background:#e5e5e5;flex-shrink:0;margin:0 4px}'
      +'#pageTrend .btn{border-radius:0 !important}'
      +'#pageTrend .q-flat{box-sizing:border-box;height:26px;padding:4px 6px;margin:0;border:none !important;border-radius:0 !important;background:transparent;outline:none;font-size:13px;font-family:inherit;color:#14305c}'
      +'#pageTrend input.q-flat{width:300px;max-width:100%}'
      +'#pageTrend .q-flat:hover{background:rgba(27,58,107,.045)}'
      +'#pageTrend .q-flat:focus{background:#f2f4f7}'
      +'#pageTrend .q-flat::placeholder{color:#aab4c2}'
      +'#pageTrend .td-wrap{background:#fff;border:1px solid #d6deea;border-left:none;border-right:none;margin:0 calc(var(--mpx, 24px)*-1);overflow-x:auto}'
      +'#pageTrend table.td-tbl{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:12.5px;min-width:1180px}'
      +'#pageTrend tr.td-row:hover{background:#f7fafd}'
      +'</style>'; }
  // r297: 미수현황 상태 배지와 같은 모양(각진 테두리 칸)""", 1, 'TDCSS-FN')

# ── ⑥ 검색 디바운스 (미수현황과 같은 180ms) ────────────────────────────
rep(
"""  window.tdSet=function(k,v){ _td[k]=v; _td.page=1;   // r299: 거르는 조건이 바뀌면 첫 쪽부터
    if(k!=='q') _td.open=''; renderTrendPage();
    if(k==='q'){ var el=document.getElementById('tdQ'); if(el){ el.focus(); try{ el.setSelectionRange(el.value.length, el.value.length); }catch(_e){} } } };""",
"""  var _tdSearchT=null;
  window.tdSet=function(k,v){ _td[k]=v; _td.page=1;   // r299: 거르는 조건이 바뀌면 첫 쪽부터
    if(k!=='q'){ _td.open=''; renderTrendPage(); return; }
    // r300: 글자마다 화면을 통째로 다시 그리지 않는다 — 미수현황과 같은 180ms 디바운스
    if(_tdSearchT) clearTimeout(_tdSearchT);
    _tdSearchT=setTimeout(function(){ _tdSearchT=null; renderTrendPage();
      var el=document.getElementById('tdQ'); if(el){ el.focus(); try{ el.setSelectionRange(el.value.length, el.value.length); }catch(_e){} } }, 180); };""", 1, 'TD-DEBOUNCE')

# ── ④ 회계 탭에 들어오면 소식을 미리 받아 둔다 ─────────────────────────
rep(
"""    else if(_ACCT.indexOf(page)>=0){ var _ta=document.getElementById('tabAccounting'); if(_ta) _ta.classList.add('active'); }""",
"""    else if(_ACCT.indexOf(page)>=0){ var _ta=document.getElementById('tabAccounting'); if(_ta) _ta.classList.add('active');
      try{ if(typeof _tdLoadNews==='function') _tdLoadNews(); }catch(_e){}   // r300: 동향 소식 미리 받기
    }""", 1, 'PREFETCH')

# ── ⑧ 나열 차례: 위험 → 주의 → 성장 → 안정, 그다음 미수 잔액 큰 순 ─────
rep(
"""    var ord={'위험':0,'주의':1,'성장':2,'안정':3};
    rows.sort(function(a,b){ return (ord[a.st]-ord[b.st]) || (b.score-a.score) || (b.od-a.od) || (b.s3-a.s3); });""",
"""    // r300: 미수현황처럼 — 위험 → 주의 → 성장 → 안정, 그 안에서 **미수 잔액 큰 순**
    var ord={'위험':0,'주의':1,'성장':2,'안정':3};
    rows.sort(function(a,b){ return (ord[a.st]-ord[b.st]) || (b.bal-a.bal) || (b.od-a.od) || (b.score-a.score) || (b.s3-a.s3); });""", 1, 'TD-SORT')

# ⑨ 소식이 아직 안 왔으면 그 사실을 한 줄로 알려 준다(판정이 곧 다시 계산된다)
rep(
"""      +(_td.newsErr?'<div style="font-size:12px;color:#b45309;margin-bottom:8px">'+esc(_td.newsErr)+' — 거래 흐름만으로 판정했습니다.</div>':'')""",
"""      +(_td.newsErr?'<div style="font-size:12px;color:#b45309;margin-bottom:8px">'+esc(_td.newsErr)+' — 거래 흐름만으로 판정했습니다.</div>':'')
      +(_td.news===null?'<div id="tdNewsWait" style="font-size:12px;color:#9ca3af;margin-bottom:8px">업체 소식을 불러오는 중 — 들어오면 판정을 다시 계산합니다.</div>':'')""", 1, 'NEWS-WAIT')

if IS_TEST:
    import re
    m = re.search(r'<!-- test build r\d+ [\d-]+ -->', s)
    assert m, 'NEED test marker'
    s = s.replace(m.group(0), '<!-- test build r300 2026-12-03 -->')
    n += 1

# 지켜야 할 것
assert '_fxClientOptsBuild' in s and s.count('_fxCOCache') == 5, 'KEEP opts cache'
assert '_tdDays' in s and s.count('_tdDays') == 3, 'KEEP day consts'
assert 'balAt' not in s, 'FORBIDDEN second pass'
assert '_tdCss' in s and s.count('_tdCss') == 3, 'KEEP css fn'
assert '_tdSearchT' in s, 'KEEP debounce'
assert "(b.bal-a.bal) || (b.od-a.od)" in s, 'KEEP new sort'
assert "Promise.all([_fxEnsureData(), _tdLoadNews()])" not in s, 'FORBIDDEN blocking news'
assert 'tdNewsWait' in s
assert s.count('_CU_HIDE') == 3 and '_fxArCmp' in s and 'tdPageGo' in s, 'KEEP r296~r299'

io.open(dst, 'w', encoding='utf-8').write(s)
print('r300 edits applied:', n)
