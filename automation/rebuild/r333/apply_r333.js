// r333 적용기 — (사용자 12-23) 업체정보·업체동향 느림 → 바로 뜨게 · 회의 화면 가로 전체
//  1) 업체정보: '계산서 종사업장번호 채우기' 후보 찾기가 업체(2천여 곳)마다 계산서 전체를 처음부터 훑었다 (업체 × 계산서).
//     계산서를 한 번만 훑어 색인을 만들고 찾는다. 결과는 예전과 똑같다.
//  2) 업체동향: 처음 열 때 매입매출 자료를 그때서야 받느라 "자료 불러오는 중" 이 떴다.
//     로그인 뒤 잠시 쉬는 틈에, 그리고 거래처 탭에 들어가거나 마우스를 올리는 순간 미리 받아 둔다.
//  3) 회의: 본문(띠 제외)과 표를 가로 전체로, 표 양끝 세로 테두리 없음, 칸선·머리줄 색 견적 기준.
var fs=require('fs');
function rep(s,a,b,name){ var n=s.split(a).length-1; if(n!==1) throw new Error('R333 FAIL '+name+' '+n); return s.replace(a,b); }
var OLD_SB=[
'  function _clxSbScan(){',
'    var one=[], many=[];',
'    (allClients()||[]).forEach(function(c){',
'      if(_cliSb(c)) return;',
'      var list=_fxVsbList(_cliBr(c), c[0], c[1]);'
].join('\n');
var NEW_SB=[
'  // r333: _fxVsbList 와 같은 결과를 색인으로 — 계산서를 한 번만 훑는다',
'  function _fxVsbIndex(){',
'    var byBd={}, byNm={};',
'    function add(m,k,v){ var o=m[k]||(m[k]={}); o[v]=1; }',
'    function scan(arr){ for(var i=0;i<(arr||[]).length;i++){ var e=arr[i]; if(!e||!e.vsb) continue; var v=_cliSbNorm(e.vsb); if(!v) continue;',
'      var d=String(e.vbiz||\'\').replace(/\\D/g,\'\'); if(d) add(byBd, e.biz+\'|\'+d, v); add(byNm, e.biz+\'|\'+e.vendor, v); } }',
'    scan(fxSalesInv); scan(fxPurchInv);',
'    return function(biz, name, vbiz){ var bd=String(vbiz||\'\').replace(/\\D/g,\'\'); var o=bd ? byBd[biz+\'|\'+bd] : byNm[biz+\'|\'+name]; return o ? Object.keys(o).sort() : []; };',
'  }',
'  function _clxSbScan(){',
'    var one=[], many=[];',
'    var _vix=_fxVsbIndex();   // r333',
'    (allClients()||[]).forEach(function(c){',
'      if(_cliSb(c)) return;',
'      var list=_vix(_cliBr(c), c[0], c[1]);'
].join('\n');
// 거래처 탭 들어갈 때 매입매출 자료 미리 받기
var OLD_CLI="    else if(_CLI.indexOf(page)>=0){ var _tc=document.getElementById('tabClients'); if(_tc) _tc.classList.add('active'); }   // r328";
var NEW_CLI="    else if(_CLI.indexOf(page)>=0){ var _tc=document.getElementById('tabClients'); if(_tc) _tc.classList.add('active'); try{ _fxPrewarm(); }catch(_e){} }   // r328 · r333 업체동향 자료 미리";
var OLD_TC="  (function(){ var tc=document.getElementById('tabClients'); if(tc) tc.addEventListener('click', function(){ switchPage('clients', true); }); })();   // r328";
var NEW_TC=OLD_TC+"\n"
 +"  // r333: 업체동향(매입매출 자료)을 미리 받아 두어 처음 열 때도 기다리지 않게\n"
 +"  function _fxPrewarm(){ try{ if(!_fbDbUrl || typeof _authUser==='undefined' || !_authUser) return; if(!_fxLoaded && !_fxLoading) _fxEnsureData().catch(function(){}); if(typeof _tdLoadNews==='function') _tdLoadNews(); }catch(_e){} }\n"
 +"  (function(){ var tc=document.getElementById('tabClients'); if(tc){ tc.addEventListener('mouseenter', _fxPrewarm); tc.addEventListener('touchstart', _fxPrewarm, {passive:true}); }\n"
 +"    var n=0; setTimeout(function tick(){ n++; if(typeof _fxLoaded!=='undefined' && _fxLoaded) return; if(typeof _authUser!=='undefined' && _authUser && _fbDbUrl){ var go=function(){ _fxPrewarm(); }; if(window.requestIdleCallback) requestIdleCallback(go, {timeout:4000}); else go(); return; } if(n<40) setTimeout(tick, 3000); }, 3000); })();   // 첫 확인은 3초 뒤(로그인 정보 변수가 아래쪽에서 만들어진다)";
var ANCHOR="  (function(){ if(document.getElementById('poCss')) return;";
var CSS=[
 '#mtBody{ margin:0 calc(var(--mpx) * -1); padding:12px 0 60px !important; }',
 '#pageMeeting .mt-due{ margin:0 var(--mpx) 12px !important; }',
 '#pageMeeting .mt-empty{ padding:40px var(--mpx); }',
 '#pageMeeting .mt-watch{ border-left:none; border-right:none; border-color:#d3dce6; margin:0 0 18px; }',
 '#pageMeeting .mt-watch summary{ padding:8px var(--mpx); background:#fafafa; }',
 '#pageMeeting .mt-watch th{ background:#fafafa; color:#888; font-weight:500; font-size:12px; border-bottom:1px solid #d3dce6; }',
 '#pageMeeting .mt-watch td{ border-bottom-color:#e4e9f0; }',
 '#pageMeeting .mt-watch tr > *:first-child{ padding-left:var(--mpx); } #pageMeeting .mt-watch tr > *:last-child{ padding-right:var(--mpx); }',
 '#pageMeeting .mt-list{ border-top:1px solid #d3dce6; border-bottom:1px solid #d3dce6; }',
 '#pageMeeting .mt-list th, #pageMeeting .mt-list td{ border-color:#e4e9f0; }',
 '#pageMeeting .mt-list th{ background:#fafafa; color:#888; font-weight:500; font-size:12px; border-top:none; border-bottom-color:#d3dce6; }',
 '#pageMeeting .mt-list tr > *:first-child{ border-left:none; } #pageMeeting .mt-list tr > *:last-child{ border-right:none; }',
 '#pageMeeting .mt-list tr:last-child > td{ border-bottom:none; }',
 '@media (max-width:700px){ #mtBody{ margin-left:-8px !important; margin-right:-8px !important; } }'
];
function r333Apply(s){
  if(s.indexOf("st.id='mtWideCss'")>=0) return s;
  s=rep(s, OLD_SB, NEW_SB, 'SB');
  s=rep(s, OLD_CLI, NEW_CLI, 'CLI');
  s=rep(s, OLD_TC, NEW_TC, 'TC');
  var code="  (function(){ if(document.getElementById('mtWideCss')) return; var st=document.createElement('style'); st.id='mtWideCss'; st.textContent=[\n"
    + CSS.map(function(c){ return '    '+JSON.stringify(c); }).join(',\n')
    + "\n  ].join('\\n'); document.head.appendChild(st); })();   // r333 회의 가로 전체\n";
  return rep(s, ANCHOR, code+ANCHOR, 'ANCHOR');
}
if(typeof module!=='undefined') module.exports=r333Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r333Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
