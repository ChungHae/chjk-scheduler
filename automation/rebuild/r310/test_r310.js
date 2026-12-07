// r310 테스트 — 회의록 기간(시작~마감) 달력·글 입력, 마감 지난 일 진행 확인
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r310.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1500,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.clock.install({ time: new Date(2026, 11, 7, 10, 0, 0) });
  await pg.goto('file://'+tmp); await pg.clock.runFor(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c); const W=ms=>pg.clock.runFor(ms);
  ok(await T(`_mmToday()`)==='2026-12-07', '시험 기준일 2026-12-07');
  // 글로 적기
  const P=s=>T(`JSON.stringify(_mtParsePeriod(${JSON.stringify(s)}))`);
  ok(await P('12/8~12/20')==='{"s":"2026-12-08","e":"2026-12-20"}', '"12/8~12/20"');
  ok(await P('12.8-20')==='{"s":"2026-12-08","e":"2026-12-20"}', '"12.8-20" (마감은 날짜만)');
  ok(await P('8~20')==='{"s":"2026-12-08","e":"2026-12-20"}', '"8~20" (이번 달)');
  ok(await P('20')==='{"s":"","e":"2026-12-20"}', '"20" → 마감만');
  ok(await P('12월 28일부터 1월 5일까지')==='{"s":"2026-12-28","e":"2027-01-05"}', '"12월 28일부터 1월 5일까지" → 해 넘김');
  ok(await P('2026-12-08 ~ 2026-12-20')==='{"s":"2026-12-08","e":"2026-12-20"}', '"2026-12-08 ~ 2026-12-20"');
  ok(await P('25~3')==='{"s":"2026-12-25","e":"2027-01-03"}', '"25~3" → 다음 달 3일');
  ok(await P('아무말')==='null' && await P('13/40')==='null', '알 수 없는 글·없는 날짜는 거절');
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'},{id:'m2',name:'함현식',group:'서울'}]; myMemberId='m1'; _guardW=function(){return true;};
    memoLines=[{id:'L1',owner:'함현식',text:'대국산기 견적 회신',done:false,feedback:[],when:{date:'',time:''},mtRef:{mid:'M1',iid:'i1'}}];
    meetings=[{id:'M1',date:'2026-11-30',title:'주간회의',place:'서울',author:'김재성',status:'final',finalBy:'김재성',finalAt:1,attendees:['김재성','함현식'],
      agenda:[{id:'a1',title:'',text:'연말 재고 실사',done:false}],
      reports:[{name:'함현식',items:[{id:'i1',text:'대국산기 견적 회신',done:false,memoId:'L1'},{id:'i2',text:'샘플 발송',done:true,doneBy:'함현식',doneAt:1,start:'2026-12-01',due:'2026-12-03'}]},{name:'김재성',items:[{id:'i3',text:'미수 독촉',done:false,start:'2026-11-25',due:'2026-12-04'}]}],createdAt:1,updatedAt:1}];
    switchPage('meeting'); mtOpen('M1'); 1`); await W(300);
  ok(await pg.evaluate(()=>document.querySelectorAll('#mtBody .mt-per').length)===3 && await pg.evaluate(()=>[...document.querySelectorAll('#mtBody .mt-per')].filter(b=>b.classList.contains('none')).length)===2, '안 끝난 항목마다 기간 버튼(없으면 ＋기간) — 작성 완료 뒤에도');
  ok(/기한 지남 3일 · 진행 확인/.test(await pg.evaluate(()=>(document.querySelector('#mtBody .mt-ovr')||{}).textContent||'')), '마감 지난 항목에 [기한 지남 3일 · 진행 확인]');
  ok(/기간 12\/1 ~ 12\/3/.test(await pg.evaluate(()=>document.getElementById('mtBody').innerText)) , '끝난 항목은 기간을 글로만 표시');
  // 달력: 두 번 눌러 시작·마감
  await pg.evaluate(()=>{ [...document.querySelectorAll('#mtBody .mt-per')].find(b=>b.classList.contains('none') && b.closest('.mt-rep')).click(); }); await W(100);
  ok(await pg.evaluate(()=>getComputedStyle(document.getElementById('mtPerPop')).display)==='block' && /2026년 12월/.test(await pg.evaluate(()=>document.getElementById('mtPerPop').innerText)), '기간 버튼 → 달력 하나 열림(이번 달)');
  await pg.click('#mtPerPop .d[data-d="2026-12-08"]'); ok(/마감일/.test(await pg.evaluate(()=>document.querySelector('#mtPerPop .mt-pp-hint').textContent)), '첫 번째 누름 = 시작일, 다음은 마감일 안내');
  await pg.click('#mtPerPop .d[data-d="2026-12-20"]');
  ok(await pg.evaluate(()=>document.getElementById('mtPerIn').value)==='12/8~12/20' && await pg.evaluate(()=>document.querySelectorAll('#mtPerPop .d.in').length)===11, '두 번째 누름 = 마감일 · 사이 날짜 표시 · 글 칸에도 반영');
  await pg.click('#mtPerPop .mt-pp-f .pri'); await W(200);
  ok(await T(`(function(){ var i=_mtItem(_mtFind('M1'),'i1'); return i.start+'|'+i.due; })()`)==='2026-12-08|2026-12-20' && await T(`memoLines[0].when.date`)==='2026-12-20', '저장 → 시작·마감 기록, 마감일이 담당자 일정 날짜로');
  ok(/12\/8 ~ 12\/20/.test(await pg.evaluate(()=>document.getElementById('mtBody').innerText)), '항목에 기간 표시');
  // 글로 적고 Enter
  await pg.evaluate(()=>{ [...document.querySelectorAll('#mtBody .mt-per')].find(b=>b.classList.contains('none')).click(); }); await W(100);
  await pg.fill('#mtPerIn','15~31'); await pg.press('#mtPerIn','Enter'); await W(200);
  ok(await T(`(function(){ var i=_mtItem(_mtFind('M1'),'a1'); return i.start+'|'+i.due; })()`)==='2026-12-15|2026-12-31', '글로 "15~31" 적고 Enter → 저장');
  // 잘못 적으면 저장 안 됨
  await pg.evaluate(()=>{ [...document.querySelectorAll('#mtBody .mt-per')][0].click(); }); await W(100);
  await pg.fill('#mtPerIn','모름'); await pg.press('#mtPerIn','Enter'); await W(100);
  ok(await pg.evaluate(()=>document.getElementById('mtPerIn').classList.contains('bad') && getComputedStyle(document.getElementById('mtPerPop')).display==='block'), '알 수 없는 글은 빨갛게 표시하고 닫지 않음');
  await T(`mtPerClose(); 1`);
  // 빠른 버튼
  await T(`mtPerOpen('M1','a1',null); mtPerQuick(14); 1`); ok(await pg.evaluate(()=>document.getElementById('mtPerIn').value)==='12/7~12/21', '[2주] → 오늘부터 2주');
  await T(`mtPerClose(); 1`);
  // 진행 확인
  await pg.click('#mtBody .mt-ovr'); await W(100);
  let t=await pg.evaluate(()=>document.getElementById('mtChkOv').innerText);
  ok(/미수 독촉/.test(t) && /3일 지남/.test(t) && /끝났습니다/.test(t) && /진행 중입니다/.test(t) && /기간을 다시/.test(t), '진행 확인 창: 끝남 / 진행 중 / 기간 변경');
  await T(`mtChkDo('ing'); 1`); await W(150);
  await pg.evaluate(()=>{ const ov=document.getElementById('promptOverlay'); ov.querySelector('input,textarea').value='업체 회신 대기 중'; document.getElementById('promptOk').click(); }); await W(200);
  ok(await T(`(function(){ var i=_mtItem(_mtFind('M1'),'i3'); return !!i.chkAt && i.logs.length===1 && !i.done; })()`), '진행 중 → 확인 날짜와 내역이 남고 완료는 아님');
  ok(/기한 지남 3일 · 12\/7 확인/.test(await pg.evaluate(()=>document.querySelector('#mtBody .mt-ovr').textContent)), '표시가 "12/7 확인" 으로 바뀜');
  // 목차의 안 끝난 일 표
  await T(`mtBack(); 1`); await W(150);
  t=await pg.evaluate(()=>document.querySelector('.mt-watch').innerText);
  ok(/기한 지남 1/.test(t) && /11\/25 ~ 12\/4/.test(t) && /\+3일/.test(t) && /12\/7 확인/.test(t), '안 끝난 일 표: 기간 · +3일 · 확인 버튼');
  ok(await pg.evaluate(()=>document.querySelector('.mt-watch tbody tr td.tx').textContent)==='미수 독촉', '기한 지난 일이 맨 위');
  // 기간 다시 정하기 → 표시 사라짐
  await T(`mtChk('M1','i3'); mtChkDo('per'); 1`); await W(100);
  await pg.fill('#mtPerIn','11/25~12/31'); await pg.press('#mtPerIn','Enter'); await W(200);
  ok(!/기한 지남/.test(await pg.evaluate(()=>document.querySelector('.mt-watch').innerText)), '마감을 뒤로 옮기면 기한 지남 표시가 사라짐');
  // 끝났습니다
  await T(`_mtItem(_mtFind('M1'),'i3').due='2026-12-04'; renderMeetingPage(true); mtChk('M1','i3'); mtChkDo('done'); 1`); await W(150);
  await pg.evaluate(()=>{ document.getElementById('promptOverlay').style.display='none'; });
  ok(await T(`_mtItem(_mtFind('M1'),'i3').done`)===true, '끝났습니다 → 완료 처리');
  ok(/기간 11\/25 ~ 12\/4/.test(await T(`_mtDocHtml(_mtFind('M1'), true)`)), '인쇄본에 기간');
  await T(`meetings[0].status='draft'; mtAssign('M1','i1','김재성'); 1`); await W(100);
  ok(await T(`(function(){ var r=_mtFind('M1').reports.find(function(x){return x.name==='김재성';}); var i=r.items.find(function(x){return x.text==='대국산기 견적 회신';}); return i && i.start==='2026-12-08' && i.due==='2026-12-20'; })()`), '담당을 바꿔도 기간 유지');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
