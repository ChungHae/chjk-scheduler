// r356 적용기 — (사용자 12-29)
//  · 발주처 탭 '대성 (SMC)' → 'SMC (대성)', [이상만 선택][전체 선택][선택 해제] 너비 통일
//  · CDC 화면 안 탭(가격·재고 · 매입 내역 · 세금계산서 · 외상매입금 · 주문 목록) → 소카테고리 아래 하위 카테고리 줄
//  · CDC 자료 누적 저장: <_FB_PATH>_cdc/<탭>.json. 화면은 저장본을 바로 띄우고, 3시간 지났으면 최근 30일만 뒤에서 새로 받는다.
//    [새로 받기]는 고른 기간을 CDC에서 받아 그 기간만 갈아끼운다(밖의 자료는 그대로 = 누적). 기간 버튼·날짜는 저장본에서 거르기만.
// 사용: node apply_r356.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };

// ── 1) 발주 ──
rep("var _PO_V=[['ds','대성 (SMC)'],['cdc','CDC'],['nt','NITTA MOORE']];","var _PO_V=[['ds','SMC (대성)'],['cdc','CDC'],['nt','NITTA MOORE']];",'tab name');
rep("+'<button class=\"btn\" onclick=\"poSelectThr()\">이상만 선택</button><button class=\"btn\" onclick=\"poSelectAll(true)\">전체 선택</button><button class=\"btn\" onclick=\"poSelectAll(false)\"",
    "+'<button class=\"btn po-selb\" onclick=\"poSelectThr()\">이상만 선택</button><button class=\"btn po-selb\" onclick=\"poSelectAll(true)\">전체 선택</button><button class=\"btn po-selb\" onclick=\"poSelectAll(false)\"",'sel btns');
rep("    '#pageOrder .po-mv{ padding:7px 4px; font-size:12px; cursor:pointer; }',","    '#pageOrder .po-mv{ padding:7px 4px; font-size:12px; cursor:pointer; }',\n    '#pageOrder .po-selb{ width:92px; padding-left:0; padding-right:0; text-align:center; justify-content:center; }',",'sel css');

// ── 2) CDC 하위 카테고리 줄 ──
rep("    var seg='<span class=\"cdc-seg\">'+_CDC_TABS.map(function(x){ return '<button class=\"'+(t===x[0]?'on':'')+'\" onclick=\"cdcTab(\\''+x[0]+'\\')\">'+x[1]+'</button>'; }).join('')+'</span>';",
    "    var seg='';\n    var sub='<nav class=\"sub-nav cdc-subnav\">'+_CDC_TABS.map(function(x){ return '<button class=\"sub-tab'+(t===x[0]?' active':'')+'\" onclick=\"cdcTab(\\''+x[0]+'\\')\">'+x[1]+'</button>'; }).join('')+'</nav>';",'seg');
rep("    box.innerHTML='<div class=\"po-wrap\"><div class=\"po-toolbar\"><span class=\"po-lb\">CDC</span>'+seg+'<span class=\"po-div\"></span>'+ctl+",
    "    box.innerHTML='<div class=\"po-wrap\"><div class=\"cdc-head\">'+sub+'<div class=\"po-toolbar\"><span class=\"po-lb\">'+((_CDC_TABS.find(function(x){ return x[0]===t; })||['','CDC'])[1])+'</span><span class=\"po-div\"></span>'+ctl+",'toolbar');
rep("      '#pageCdc .cdc-seg{ display:inline-flex; }","      '#pageCdc .cdc-head{ position:sticky; top:var(--tfh,140px); z-index:60; margin:calc(var(--mpy) * -1) calc(var(--mpx) * -1) 0; background:#fff; box-shadow:0 2px 6px rgba(15,23,42,.06); } #pageCdc .cdc-head .po-toolbar{ position:static; margin:0 !important; box-shadow:none; } #pageCdc .cdc-subnav{ background:#fbfcfd; padding:4px var(--mpx,16px); border-bottom:1px solid #eef1f4; } #pageCdc .cdc-subnav .sub-tab{ font-size:12px; padding:4px 11px; } @media (max-width:700px){ #pageCdc .cdc-head{ margin-left:-8px; margin-right:-8px; } } #pageCdc .cdc-seg{ display:inline-flex; }",'subnav css');

// ── 3) 누적 저장 ──
// 조회 버튼 → 새로 받기 (기간 탭)
rep("      +'<button class=\"btn btn-primary po-tbtn\" onclick=\"cdcLoad()\">조회</button>'+(t==='purchases'?",
    "      +'<button class=\"btn btn-primary po-tbtn\" onclick=\"cdcLoad()\">새로 받기</button>'+(t==='purchases'?",'reload btn');
// 기간 버튼 = 거르기만
rep("  window.cdcRange=function(k){ var days={'1m':30,'3m':90,'6m':182,'1y':365}[k]||90; _cdc.from=_cdcKst(-days); _cdc.to=_cdcKst(0); _cdc.rg=k; renderCdcPage(); cdcLoad(); };",
    "  window.cdcRange=function(k){ var days={'1m':30,'3m':90,'6m':182,'1y':365}[k]||90; _cdc.from=_cdcKst(-days); _cdc.to=_cdcKst(0); _cdc.rg=k; renderCdcPage(); };   // r356: 저장본에서 거르기만",'range');
rep("_cdc.rg=''; document.querySelectorAll('#pageCdc .cdc-rg').forEach(function(x){ x.classList.remove('on'); }); };",
    "_cdc.rg=''; document.querySelectorAll('#pageCdc .cdc-rg').forEach(function(x){ x.classList.remove('on'); }); if(_cdc.tab!=='payable') _cdcPaint(); };",'setrange');
// 화면 그릴 때: 저장본에서 기간만
rep("    var b=document.getElementById('cdcBody'); if(!b) return; var t=_cdc.tab, d=_cdc.data[t];",
    "    var b=document.getElementById('cdcBody'); if(!b) return; var t=_cdc.tab, d=_cdcView(t);",'paint');
// 처음 열 때: 저장본 읽기 → 없거나 3시간 지났으면 받기
rep("    if(t!=='stock' && !_cdc.data[t] && !_cdc.busy) cdcLoad();",
    "    if(t!=='stock') _cdcOpen(t);",'open');
// 불러오기: 받은 기간만 갈아끼우고 저장
const loadStart="  window.cdcLoad=async function(){";
const i=s.indexOf(loadStart); const j=s.indexOf("\n  };\n",i)+5; if(i<0||j<5) throw new Error('cdcLoad');
const NEW=`  // ── r356: 누적 저장 ──
  var _CDC_STORE_H=3*3600000;
  function _cdcSUrl(t){ return _fbDbUrl+'/'+_FB_PATH+'_cdc/'+t+'.json'; }
  function _cdcSl(d){ return String(d||'').replace(/-/g,'/'); }
  function _cdcDOf(t,x){ return t==='purchases'?(x.specDate||x.taxDate||''):(x.date||''); }
  function _cdcIn(v,a,z){ return v && v>=a && v<=z; }
  // 받은 것(fresh, 기간 a~z)으로 저장본(old)의 그 기간을 갈아끼운다
  function _cdcMerge(t, old, fresh, a, z){
    if(t==='payable') return Object.assign({}, fresh);
    var o=old||{}, keepOut=function(L){ return (L||[]).filter(function(x){ return !_cdcIn(_cdcDOf(t,x),a,z); }); };
    var sortD=function(L, asc){ return L.sort(function(p,q){ var dp=_cdcDOf(t,p), dq=_cdcDOf(t,q); var c=dp<dq?1:dp>dq?-1:0; return asc?-c:c; }); };   // 매입·계산서는 CDC처럼 오래된 것부터, 주문은 최근 것부터
    var out={ from:(!o.from||a<o.from)?a:o.from, to:(!o.to||z>o.to)?z:o.to };
    if(t==='orders'){ out.orders=sortD(keepOut(o.orders).concat(fresh.orders||[])); out.confirmed=sortD(keepOut(o.confirmed).concat(fresh.confirmed||[])); out.cErr=fresh.cErr||''; }
    else out.rows=sortD(keepOut(o.rows).concat(fresh.rows||[]), true);
    return out;
  }
  function _cdcView(t){
    var d=_cdc.data[t]; if(!d||t==='payable'||t==='stock') return d;
    var a=_cdcSl(_cdc.from), z=_cdcSl(_cdc.to), f=function(L){ return (L||[]).filter(function(x){ return _cdcIn(_cdcDOf(t,x),a,z); }); };
    return t==='orders'?{orders:f(d.orders), confirmed:f(d.confirmed), cErr:d.cErr}:{rows:f(d.rows)};
  }
  async function _cdcSGet(t){ try{ var r=await _fbFetch(_cdcSUrl(t)); if(r&&r.ok) return await r.json(); }catch(_e){} return null; }
  async function _cdcSPut(t, v){ if(_isViewer&&_isViewer()) return; try{ await _fbFetch(_cdcSUrl(t), {method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(v)}); }catch(_e){} }
  async function _cdcOpen(t){
    if(!_cdc.st) _cdc.st={};
    if(!(t in _cdc.st)){ _cdc.st[t]=null; var sv=await _cdcSGet(t); _cdc.st[t]=sv||false; if(sv){ _cdc.data[t]=sv; if(_cdc.tab===t){ _cdcMsg('<span style="color:#9ca3af">'+_cdcAt(sv.at)+' 받음 · 저장본</span>'); _cdcPaint(); } } }
    var sv2=_cdc.st[t]; if(_cdc.busy||_cdc.tab!==t) return;
    if(!sv2){ cdcLoad(true); return; }   // 처음: 지금 기간(기본 90일)을 받는다
    if(Date.now()-(sv2.at||0)>_CDC_STORE_H) cdcLoad(true, true);   // 3시간 지남: 최근 30일만 뒤에서
  }
  window.cdcLoad=async function(auto, recent){
    var t=_cdc.tab; if(t==='stock'){ cdcSearch(); return; }
    if(_cdc.busy) return; _cdc.busy=true;
    var a=_cdc.from, z=_cdc.to; if(recent){ a=_cdcKst(-30); z=_cdcKst(0); }
    _cdcMsg('<span style="color:#6b7280">CDC에서 '+(recent?'최근 30일 ':'')+'받는 중…</span>'+(_cdc.data[t]?' <span style="color:#9ca3af">(받는 동안 저장본을 보여 줍니다)</span>':''));
    var body=t==='payable'?{from:a.slice(0,7), to:z.slice(0,7)}:{from:a, to:z};
    try{
      var fresh;
      if(t==='orders'){
        var pair=await Promise.all([_cdcCall('/orders', body), _cdcCall('/confirmed', body).catch(function(e){ return {err:String(e&&e.message||e)}; })]);
        fresh={orders:pair[0].orders||[], confirmed:pair[1].orders||[], cErr:pair[1].err||''};
      } else fresh=await _cdcCall('/'+t, body);
      var m=_cdcMerge(t, _cdc.data[t], fresh, _cdcSl(a), _cdcSl(z)); m.at=Date.now();
      _cdc.data[t]=m; if(!_cdc.st) _cdc.st={}; _cdc.st[t]=m; _cdcSPut(t, m);
      _cdcMsg('<span style="color:#9ca3af">'+_cdcAt(m.at)+' 받음</span>'+(t==='orders'&&m.cErr?' <span style="color:#b45309">· 확정된 주문은 못 읽었습니다 (서버 코드를 새로 붙여넣어야 합니다)</span>':''));
    }catch(e){ _cdc.data[t]=_cdc.data[t]||{rows:[],groups:[],orders:[]}; _cdcMsg('<span style="color:#dc2626">'+esc(e.message||String(e))+'</span>'+(_cdc.data[t].at?' <span style="color:#9ca3af">· 저장본 '+_cdcAt(_cdc.data[t].at)+'</span>':'')); }
    _cdc.busy=false; if(_cdc.tab===t) _cdcPaint();
  };
`;
s=s.slice(0,i)+NEW+s.slice(j);
rep("      +'<div class=\"po-sec\" style=\"margin-top:24px\"><div class=\"po-tw\" id=\"cdcBody\"></div></div></div>';","      +'</div><div class=\"po-sec\" style=\"margin-top:24px\"><div class=\"po-tw\" id=\"cdcBody\"></div></div></div>';",'close head');
fs.writeFileSync(OUT,s); console.log('ok');
