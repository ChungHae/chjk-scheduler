// r328 적용기 — 대카테고리 정리 (사용자 12-23)
//  · "일정" → "사내" : 일정 · 완료 · 주간 · 달력 · 회의 · 내규 (내규를 대카테고리에서 사내 안으로)
//  · 사내 하위 탭 '달력' → '연차'
//  · "거래처" 새 대카테고리 : 업체 · 업체동향 (사내에서 빼냄)
//  · 대카테고리 순서 : 사내 · 거래처 · 견적 · 발주 · (거래명세서) · 회계 · 업무 · 자료실
//    — 매일 보는 사내 → 영업 흐름(거래처 → 견적 → 발주 → 명세서 → 회계) → 그 밖의 업무 → 자료실
var fs=require('fs');
function r328Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R328 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  // 1) 대카테고리 버튼 재배치
  var A='  <button class="page-tab active" id="tabSchedule">일정</button>\n';
  var Z='  <button class="page-tab" data-page="rules">내규</button><!-- r247 -->\n';
  var i=s.indexOf(A), j=s.indexOf(Z); if(i<0||j<0||j<i||s.indexOf(A,i+1)>=0) throw new Error('R328 FAIL NAV');
  var block=s.slice(i, j+Z.length); var lines=block.split('\n').filter(function(l){ return l.trim(); });
  function pick(re){ var l=lines.filter(function(x){ return re.test(x); })[0]; return l||null; }
  var est=pick(/data-page="estimate"/), ord=pick(/data-page="order"/), stmt=pick(/data-page="stmt"/), etc=pick(/id="tabEtc"/), acct=pick(/id="tabAccounting"/), files=pick(/data-page="files"/);
  if(!est||!ord||!etc||!acct||!files) throw new Error('R328 FAIL NAVPARTS');
  var nw=['  <button class="page-tab active" id="tabSchedule">사내</button><!-- r328: 일정 → 사내 (내규 포함) -->',
          '  <button class="page-tab" id="tabClients">거래처</button><!-- r328: 업체 · 업체동향 -->',
          est, ord].concat(stmt?[stmt]:[]).concat([acct, etc, files]).join('\n')+'\n';
  s=s.slice(0,i)+nw+s.slice(j+Z.length);
  // 2) 사내 하위 탭: 업체·업체동향 빼고 내규 넣기 · 거래처 하위 탭 새로
  var CL='  <button class="sub-tab" data-page="clients">업체정보</button>\n  <button class="sub-tab" data-page="trend">업체동향</button><!-- r294 · r302 이름 변경 · r308 회계 → 일정 -->\n';
  s=rep(s, CL, '', 1, "SUBCL");
  s=rep(s, '  <button class="sub-tab" data-page="meeting">회의</button><!-- r187 -->\n</nav>\n',
    '  <button class="sub-tab" data-page="meeting">회의</button><!-- r187 -->\n  <button class="sub-tab" data-page="rules">내규</button><!-- r328: 대카테고리에서 사내 안으로 -->\n</nav>\n'
    +'<nav class="sub-nav" id="clientsSubNav" style="display:none"><!-- r328 거래처 -->\n'+CL+'</nav>\n', 1, "SUBNAV");
  // 2b) 달력 → 연차 (사용자 12-23)
  s=rep(s, '  <button class="sub-tab" data-page="personal">달력</button>', '  <button class="sub-tab" data-page="personal">연차</button><!-- r328: 달력 → 연차 -->', 1, "PERSONAL");
  // 3) 페이지 전환
  s=rep(s, "    var _SCHED=['personal','weekly','biz','project','clients','memo','done','meeting','trend'];",
    "    var _SCHED=['personal','weekly','biz','project','memo','done','meeting','rules'];   // r328: 사내 (업체·업체동향은 거래처로, 내규는 여기로)\n    var _CLI=['clients','trend'];   // r328: 거래처", 1, "SCHED");
  s=rep(s, "    else if(_ETC.indexOf(page)>=0){ var _te=document.getElementById('tabEtc'); if(_te) _te.classList.add('active'); }\n",
    "    else if(_CLI.indexOf(page)>=0){ var _tc=document.getElementById('tabClients'); if(_tc) _tc.classList.add('active'); }   // r328\n    else if(_ETC.indexOf(page)>=0){ var _te=document.getElementById('tabEtc'); if(_te) _te.classList.add('active'); }\n", 1, "ACTIVE");
  s=rep(s, "    var _etcnav=document.getElementById('etcSubNav'); if(_etcnav) _etcnav.style.display = _ETC.indexOf(page)>=0 ? 'flex' : 'none';\n",
    "    var _etcnav=document.getElementById('etcSubNav'); if(_etcnav) _etcnav.style.display = _ETC.indexOf(page)>=0 ? 'flex' : 'none';\n    var _clinav=document.getElementById('clientsSubNav'); if(_clinav) _clinav.style.display = _CLI.indexOf(page)>=0 ? 'flex' : 'none';   // r328\n", 1, "CLINAV");
  s=rep(s, "  (function(){ var te=document.getElementById('tabEtc'); if(te) te.addEventListener('click', function(){ switchPage('links', true); }); })();\n",
    "  (function(){ var te=document.getElementById('tabEtc'); if(te) te.addEventListener('click', function(){ switchPage('links', true); }); })();\n  (function(){ var tc=document.getElementById('tabClients'); if(tc) tc.addEventListener('click', function(){ switchPage('clients', true); }); })();   // r328\n", 1, "CLICK");
  return s;
}
if(typeof module!=='undefined') module.exports=r328Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r328Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
