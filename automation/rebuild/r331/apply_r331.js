// r331 적용기 — (사용자 12-23) 연차: 윗줄과 달력 사이 간격을 예전처럼 · 주간: 윗줄을 연차와 같은 모양(가운데 ← [기간] → 오늘)·같은 간격
var fs=require('fs');
var OLD_NAV=[
'      <button class="qic" onclick="wkMove(-1)" data-tip="지난 주" aria-label="지난 주" style="border-color:#5b7ba6;color:#5b7ba6"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>',
'      <span id="wkTitle" style="font-size:13px;font-weight:700;color:#1a1a1a;min-width:190px;text-align:center"></span>',
'      <button class="qic" onclick="wkMove(1)" data-tip="다음 주" aria-label="다음 주" style="border-color:#5b7ba6;color:#5b7ba6"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>',
'      <button class="qic" onclick="wkMove(0)" data-tip="이번 주" aria-label="이번 주" style="border-color:#1B3A6B;color:#1B3A6B;width:auto !important;padding:0 8px;font-size:11.5px;font-weight:700">오늘</button>'
].join('\n');
var NEW_NAV=[
'      <div class="week-nav wk-nav331"><!-- r331: 연차 달력과 같은 모양 -->',
'        <button class="wknav-arrow" onclick="wkMove(-1)" title="지난 주" aria-label="지난 주">←</button>',
'        <span class="week-label" id="wkTitle"></span>',
'        <button class="wknav-arrow" onclick="wkMove(1)" title="다음 주" aria-label="다음 주">→</button>',
'        <button class="wknav-today" onclick="wkMove(0)" title="이번 주">오늘</button>',
'      </div>'
].join('\n');
var ANCHOR="  (function(){ if(document.getElementById('poCss')) return;";
var CSS=[
 // 연차·주간 윗줄 = 같은 높이(예전 연차 줄 42px), 밑 간격 24px(사용자 12-23: 12px 의 2배)
 '#pagePersonal > div:first-child, #pageWeekly > .q-toolbar{ min-height:42px !important; margin-bottom:24px !important; position:sticky !important; }',
 '#pageWeekly > .q-toolbar .wk-nav331{ position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); display:flex; align-items:center; gap:6px; }',
 '#pageWeekly > .q-toolbar .wk-nav331 .week-label{ min-width:190px; }',
 // 좁은 화면: .main 이 가로 스크롤 상자라 고정(sticky)이 밀려 내려간다 → 견적처럼 고정 끔
 '@media (max-width:900px){ #pageMemo > .q-toolbar, #pageDone .dn-tb, #pageWeekly > .q-toolbar, #pagePersonal > div:first-child, #pageMeeting .mt-tb, #pageRules > .q-toolbar{ position:relative !important; top:auto !important; } }',
 '@media (max-width:900px){ #pageWeekly > .q-toolbar .wk-nav331{ position:static; transform:none; margin:0 auto; } #pageWeekly .wk-nav331 .week-label{ width:auto !important; min-width:150px !important; } }'
];
function r331Apply(s){
  if(s.indexOf("st.id='sanCss2'")>=0) return s;
  var n=s.split(OLD_NAV).length-1; if(n!==1) throw new Error('R331 FAIL nav '+n);
  s=s.replace(OLD_NAV, NEW_NAV);
  var a=s.split(ANCHOR).length-1; if(a!==1) throw new Error('R331 FAIL anchor '+a);
  var code="  (function(){ if(document.getElementById('sanCss2')) return; var st=document.createElement('style'); st.id='sanCss2'; st.textContent=[\n"
    + CSS.map(function(c){ return '    '+JSON.stringify(c); }).join(',\n')
    + "\n  ].join('\\n'); document.head.appendChild(st); })();   // r331 연차·주간 윗줄\n";
  return s.replace(ANCHOR, code+ANCHOR);
}
if(typeof module!=='undefined') module.exports=r331Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r331Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
