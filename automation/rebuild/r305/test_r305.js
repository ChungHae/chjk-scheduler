// r305 테스트 — 회의록 작성 완료 표시 · 이수 내역 · 기한 · 안 끝난 일 · 견적 규격 느슨한 검색
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]||'/home/claude/d305/index.html');
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r305.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1500,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  const promptOk=async(v)=>{ await pg.waitForTimeout(150); await pg.evaluate(v=>{ const ov=document.getElementById('promptOverlay'); const i=ov.querySelector('input,textarea'); i.value=v; const bs=[...ov.querySelectorAll('button')]; bs[bs.length-1].click(); }, v); await pg.waitForTimeout(150); };
  const confirmOk=async()=>{ await pg.waitForTimeout(150); await pg.evaluate(()=>{ const ov=document.getElementById('confirmOverlay'); const bs=[...ov.querySelectorAll('button')]; bs[bs.length-1].click(); }); await pg.waitForTimeout(150); };
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'},{id:'m2',name:'함현식',group:'서울'}]; myMemberId='m1'; _guardW=function(){return true;};
    memoLines=[{id:'L1',owner:'함현식',text:'대국산기 견적 회신',done:false,feedback:[],when:{date:'',time:''},mtRef:{mid:'M1',iid:'i1'}}];
    meetings=[{id:'M1',date:'2026-11-20',title:'주간회의',place:'서울',author:'김재성',attendees:['김재성','함현식'],
      agenda:[{id:'a1',title:'',text:'연말 재고 실사',done:false}],
      reports:[{name:'함현식',items:[{id:'i1',text:'대국산기 견적 회신',done:false,memoId:'L1'},{id:'i2',text:'샘플 발송',done:true,doneBy:'함현식',doneAt:1}]},{name:'김재성',items:[{id:'i3',text:'미수 독촉',done:false,due:'2026-11-25'}]}],createdAt:1,updatedAt:1}];
    switchPage('meeting'); _mtOpen=null; renderMeetingPage(true); 'ok'`);
  await pg.waitForTimeout(200);
  let t=await pg.evaluate(()=>document.getElementById('mtBody').innerText);
  ok(/작성중/.test(t), '목차: 작성 완료 전에는 작성중');
  ok(/안 끝난 일 3건/.test(t) && /기한 지남 1/.test(t) && /담당 없음 1/.test(t), '목차 위 안 끝난 일 3건 · 기한 지남 1 · 담당 없음 1');
  ok(await pg.evaluate(()=>document.querySelector('.mt-watch tbody tr td.tx').textContent)==='미수 독촉', '기한 지난 일이 맨 위');
  await T(`mtOpen('M1'); 1`); await pg.waitForTimeout(150);
  ok(await pg.evaluate(()=>!!document.querySelector('.mt-tools button[onclick^="mtFinal"]') && /작성 완료/.test(document.querySelector('.mt-tools button[onclick^="mtFinal"]').textContent)), '버튼 이름: 작성 완료');
  await T(`mtFinal('M1'); 1`); await confirmOk();
  t=await pg.evaluate(()=>document.querySelector('.mt-tools .mt-badge').textContent);
  ok(/작성 완료 · 이수 1\/4/.test(t) && /김재성/.test(t), '작성 완료 후 배지: '+t);
  ok(await pg.evaluate(()=>document.querySelectorAll('#mtBody .mt-logbtn').length)===4 && await pg.evaluate(()=>document.querySelectorAll('#mtBody input.mt-dd').length)===2, '작성 완료 뒤에도 내역 버튼 4 · 기한 칸 2(안 끝난 담당 업무)');
  await T(`mtLog('M1','i1'); 1`); await promptOk('업체에 메일 발송, 회신 대기');
  ok(await T(`_mtItem(_mtFind('M1'),'i1').logs.length`)===1 && await T(`memoLines[0].feedback.length`)===1, '내역 저장 + 담당자 일정 줄에도 남음');
  ok(/업체에 메일 발송/.test(await pg.evaluate(()=>(document.querySelector('#mtBody .mt-logs')||{}).textContent||'')), '항목 아래에 내역 표시');
  await T(`mtDue('M1','i1','2026-12-10'); 1`); await pg.waitForTimeout(100);
  ok(await T(`memoLines[0].when.date`)==='2026-12-10', '기한 → 담당자 일정 줄 날짜');
  await T(`memoLines[0].feedback.push({by:'함현식',text:'회신 받음',ts:Date.now()+5}); renderMeetingPage(true); 1`);
  ok(/회신 받음/.test(await pg.evaluate(()=>document.querySelector('#mtBody .mt-logs').textContent)), '일정 쪽에서 남긴 말도 회의록 내역에 보임');
  await T(`mtToggle('M1','i1'); 1`); await promptOk('12/8 견적 제출 완료');
  ok(await T(`_mtItem(_mtFind('M1'),'i1').done`)===true && await T(`_mtItem(_mtFind('M1'),'i1').logs.length`)===2 && await T(`memoLines[0].done`)===true, '완료 체크 → 이수 내역 묻고 저장, 일정 줄도 완료');
  await T(`mtToggle('M1','i3'); 1`); await pg.evaluate(()=>{ document.getElementById('promptOverlay').style.display='none'; });
  await T(`mtToggle('M1','a1'); 1`); await pg.evaluate(()=>{ document.getElementById('promptOverlay').style.display='none'; });
  t=await pg.evaluate(()=>document.querySelector('.mt-tools .mt-badge').textContent);
  ok(/완료 · 모두 이수/.test(t), '모두 끝나면 배지: '+t);
  await T(`mtBack(); 1`); await pg.waitForTimeout(100);
  t=await pg.evaluate(()=>document.getElementById('mtBody').innerText);
  ok(/완료 · 모두 이수/.test(t) && !/안 끝난 일/.test(t), '목차: 완료 표시, 안 끝난 일 상자 사라짐');
  // 이월된 항목은 한 번만
  await T(`meetings[0].reports[1].items[0].done=false; meetings.push({id:'M2',date:'2026-12-01',title:'주간회의',place:'서울',attendees:['김재성'],agenda:[],reports:[{name:'김재성',items:[{id:'j1',text:'미수 독촉',done:false,from:'M1'}]}],createdAt:2,updatedAt:2}); renderMeetingPage(true); 1`);
  ok(/안 끝난 일 1건/.test(await pg.evaluate(()=>document.getElementById('mtBody').innerText)), '다음 회의로 넘긴 항목은 한 번만 센다');
  await T(`mtWatchMine(true); 1`);
  ok(await pg.evaluate(()=>document.querySelectorAll('.mt-watch tbody tr').length)===1, '내 것만 보기');
  // 인쇄본에 내역
  ok(/견적 제출 완료/.test(await T(`_mtDocHtml(_mtFind('M1'), true)`)), '인쇄본에도 이수 내역');
  // 담당 바꿔도 내역 유지
  await T(`meetings[0].status='draft'; mtAssign('M1','i1','김재성'); 1`); await pg.waitForTimeout(100);
  ok(await T(`(function(){ var r=_mtFind('M1').reports.find(function(x){return x.name==='김재성';}); var i=r.items.find(function(x){return x.text==='대국산기 견적 회신';}); return i && i.logs.length===2 && i.due==='2026-12-10'; })()`), '담당을 바꿔도 내역·기한 유지');
  // 견적 검색
  await T(`_qRows=[]; _qAllIdx={}; _qAllReady=true; _qPriceIdx={}; _qPriceIdx[_qNorm('TKa-60')]={spec:'TKa-60',maker:'청호산업',e:5096000,buy:5096000}; _qPriceIdx[_qNorm('KQ2H06-01')]={spec:'KQ2H06-01',maker:'X',e:10,buy:5}; _qPriceIdx[_qNorm('XKQ2H0-601')]={spec:'XKQ2H0-601',maker:'X',e:10,buy:5}; 1`);
  ok(await T(`_qResolveMatches(_qNorm('TKA 60'), _qNormH('TKA 60')).map(function(v){return v.r.spec;}).join(',')`)==='TKa-60', '"TKA 60"(띄어쓰기) → TKa-60 검색됨');
  ok(await T(`_qResolveMatches(_qNorm('KQ2H06-01'), _qNormH('KQ2H06-01')).map(function(v){return v.r.spec;}).join(',')`)==='KQ2H06-01', '하이픈까지 맞는 것이 있으면 그것만(기존 동작)');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
