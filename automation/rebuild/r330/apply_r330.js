// r330 적용기 — 사내(일정·완료·주간·연차·회의·내규) 화면 디자인을 견적·발주 기준으로 통일 (사용자 12-23)
//  · 윗줄 = 견적 툴바처럼 서브탭 밑에 붙는 흰 줄(고정, 그림자), 제목은 남색 굵은 12.5px, 입력칸은 테두리 없는 칸
//  · 본문 = 가로 전체(양끝까지), 각진 모양, 칸선 #e4e9f0 · 머리줄 #fafafa/회색 글씨, 양끝 세로 테두리 없음
//  · 색 강조(오늘·주말·공휴일·경고 띠 등)는 그대로
//  CSS 만 더한다. 기능·ID·자료는 그대로.
var fs=require('fs');
var ANCHOR="  (function(){ if(document.getElementById('poCss')) return;";
var CSS=[
 // ── 공통 윗줄(툴바) — 견적·발주처럼 화면 위에 붙어 고정되려면 .main 가로 스크롤을 풀어야 한다(넓은 화면만)
 '@media (min-width:901px){ .main:has(#pageMemo.active), .main:has(#pageDone.active), .main:has(#pageWeekly.active), .main:has(#pagePersonal.active), .main:has(#pageMeeting.active), .main:has(#pageRules.active){ overflow-x:visible !important; } }',
 '#pageMemo > .q-toolbar, #pageWeekly > .q-toolbar{ position:sticky; top:var(--tfh,140px); z-index:60; }',
 '#pageDone .dn-tb, #pageMeeting .mt-tb, #pageRules > .q-toolbar, #pagePersonal > div:first-child{ position:sticky; top:var(--tfh,140px); z-index:60; display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin:calc(var(--mpy) * -1) calc(var(--mpx) * -1) 0; min-height:var(--snh,36px); height:auto; padding:4px var(--mpx); background:#fff; border:0; border-bottom:1px solid #e5e5e5; border-radius:0; box-shadow:0 2px 6px rgba(15,23,42,.06); box-sizing:border-box; }',
 '#pageDone .dn-tb .dn-title, #pageMeeting .mt-tb .mt-title, #pageRules > .q-toolbar .inv-flat-label{ font-size:12.5px; font-weight:700; color:#14305c; white-space:nowrap; }',
 '#pageDone .dn-tb select, #pageDone .dn-tb input, #pageMeeting .mt-tb select, #pageMeeting .mt-tb input{ box-sizing:border-box; height:26px; padding:4px 6px; margin:0; border:none; border-radius:0; background:transparent; outline:none; font-size:13px; font-family:inherit; color:#14305c; }',
 '#pageDone .dn-tb select:hover, #pageDone .dn-tb input:hover, #pageMeeting .mt-tb select:hover, #pageMeeting .mt-tb input:hover{ background:rgba(27,58,107,.045); }',
 '#pageDone .dn-tb select:focus, #pageDone .dn-tb input:focus, #pageMeeting .mt-tb select:focus, #pageMeeting .mt-tb input:focus{ background:#f2f4f7; }',
 '#pageDone .dn-tb input::placeholder, #pageMeeting .mt-tb input::placeholder{ color:#aab4c2; }',
 '#pageDone .dn-tb input{ min-width:260px; }',
 '#pageMeeting .mt-btn, #pageRules .btn, #pageRules .rl-sec button, #pagePersonal .btn{ border-radius:0 !important; }',
 '#pageMeeting .mt-tb .mt-btn, #pageRules > .q-toolbar .btn{ height:26px; padding:0 10px; font-size:12px; box-sizing:border-box; }',
 // ── 일정(메모장)
 '#pageMemo .mm-pad{ width:auto; margin:0 calc(var(--mpx) * -1); border-left:none; border-right:none; border-color:#e4e9f0; }',
 '#pageMemo .mm-hint{ margin-top:8px; }',
 '#pageMemo .mm-smc, #pageMemo input, #pageMemo .mm-banners-bottom *{ border-radius:0 !important; }',
 // ── 완료
 '#dnList{ padding:6px 0 40px; }',
 '#pageDone .dn-undo, #pageDone .mm-chip{ border-radius:0 !important; }',
 // ── 주간
 '#pageWeekly > div:nth-child(2){ margin:0 calc(var(--mpx) * -1); border-top:1px solid #d3dce6; border-bottom:1px solid #d3dce6; }',
 '#pageWeekly .wk-tbl th, #pageWeekly .wk-tbl td{ border-color:#e4e9f0; }',
 '#pageWeekly .wk-tbl thead th, #pageWeekly .wk-tbl tr:first-child > th{ background:#fafafa; color:#888; font-weight:500; font-size:12px; border-top:none; border-color:#d3dce6; }',
 '#pageWeekly .wk-tbl th.wk-today{ background:#eaf1fb; color:#1B3A6B; font-weight:700; }',
 '#pageWeekly .wk-tbl tr > *:first-child{ border-left:none; } #pageWeekly .wk-tbl tr > *:last-child{ border-right:none; }',
 '#pageWeekly .wk-tbl tr:last-child > td{ border-bottom:none; }',
 '#pageWeekly .wk-tbl *{ border-radius:0 !important; }',
 // ── 연차(달력)
 '#pagePersonal > div:first-child{ margin-bottom:0 !important; position:sticky !important; min-height:var(--snh,36px) !important; }',   // 원래 줄에 position:relative 가 직접 적혀 있다
 '#pagePersonal #vacRemainBadge, #pagePersonal #personalVacBadge, #pagePersonal button{ border-radius:0 !important; }',
 '#pagePersonal #vacRemainBadge, #pagePersonal #btnVacationApply{ height:26px; box-sizing:border-box; padding:0 10px; font-size:12px; }',
 '#personalWeekView{ margin:0 calc(var(--mpx) * -1); gap:0 !important; }',
 '#personalWeekView > div{ height:calc(100vh - 222px) !important; }',
 '#personalWeekView > div > div{ gap:0 !important; margin:0 !important; }',
 '#personalWeekView > div > div:first-child{ background:#fafafa; border-bottom:1px solid #d3dce6; }',
 '#personalWeekView > div > div:first-child > div{ font-size:12px !important; font-weight:500 !important; padding:8px 0 !important; }',
 '#personalWeekView > div > div:first-child > div:not(:first-child):not(:last-child){ color:#888 !important; }',
 '#personalWeekView > div > div:nth-child(2) > div{ border:none !important; border-right:1px solid #e4e9f0 !important; border-bottom:1px solid #e4e9f0 !important; border-radius:0 !important; }',
 '#personalWeekView > div > div:nth-child(2) > div:nth-child(7n){ border-right:none !important; }',
 '#personalWeekView > div > div:nth-child(2) > div[style*="2px solid"]{ box-shadow:inset 0 0 0 2px #1B3A6B; }',
 '#personalWeekView > div > div:nth-child(2) > div:nth-last-child(-n+7){ border-bottom:1px solid #d3dce6 !important; }',
 '#personalWeekView span{ border-radius:0 !important; }',
 // ── 회의
 '#mtBody{ padding:12px 0 60px; }',
 '#pageMeeting .mt-due{ margin:10px 0 0; }',
 '#pageMeeting *{ border-radius:0 !important; }',
 // ── 내규
 '#pageRules > .q-toolbar .inv-flat-label{ margin-right:4px; }',
 '#rlBody.rl-wrap, #rlBody{ max-width:none; margin:0 calc(var(--mpx) * -1); padding:0 0 40px; }',
 '#pageRules .rl-toc{ margin:0; padding:9px var(--mpx); border-bottom:1px solid #d3dce6; background:#fff; }',
 '#pageRules .rl-toc a{ border-radius:0; }',
 '#pageRules .rl-sec{ margin:0; border:none; border-bottom:1px solid #e4e9f0; padding:14px var(--mpx); }',
 '#pageRules .rl-empty{ padding:40px var(--mpx); }',
 '#pageRules *{ border-radius:0 !important; }',
 // ── 좁은 화면(.main 좌우 여백 8px 구간은 발주와 같게)
 '@media (max-width:700px){ #pageDone .dn-tb, #pageMeeting .mt-tb, #pageRules > .q-toolbar, #pagePersonal > div:first-child{ margin-left:-8px; margin-right:-8px; } #pageMemo .mm-pad, #pageWeekly > div:nth-child(2), #personalWeekView, #rlBody{ margin-left:-8px !important; margin-right:-8px !important; } #pageDone .dn-tb input{ min-width:0; width:160px; } }'
];
function r330Apply(s){
  if(s.indexOf("st.id='sanCss'")>=0) return s;
  var n=s.split(ANCHOR).length-1; if(n!==1) throw new Error('R330 FAIL anchor '+n);
  var code="  (function(){ if(document.getElementById('sanCss')) return; var st=document.createElement('style'); st.id='sanCss'; st.textContent=[\n"
    + CSS.map(function(c){ return '    '+JSON.stringify(c); }).join(',\n')
    + "\n  ].join('\\n'); document.head.appendChild(st); })();   // r330 사내 화면 디자인 통일\n";
  return s.replace(ANCHOR, code+ANCHOR);
}
if(typeof module!=='undefined') module.exports=r330Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r330Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
