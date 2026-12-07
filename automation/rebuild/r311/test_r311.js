// r311 테스트 — 회의록 [저장] = 작성 완료, 할 일이 남으면 '업무 진행중'
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r311.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1500,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.clock.install({ time: new Date(2026, 11, 7, 10, 0, 0) });
  await pg.goto('file://'+tmp); await pg.clock.runFor(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c); const W=ms=>pg.clock.runFor(ms);
  const hasPeriod=await T(`typeof _mtOverDays==='function'`);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'},{id:'m2',name:'함현식',group:'서울'}]; myMemberId='m1'; _guardW=function(){return true;}; doFbSave=function(){}; memoLines=[];
    meetings=[{id:'M1',date:'2026-12-07',title:'주간회의',place:'서울',author:'김재성',attendees:['김재성','함현식'],agenda:[],reports:[{name:'함현식',items:[{id:'i1',text:'견적 회신',done:false}]},{name:'김재성',items:[]}],createdAt:1,updatedAt:1},
              {id:'M2',date:'2026-12-01',title:'공지',place:'서울',author:'김재성',attendees:['김재성'],agenda:[],reports:[],createdAt:1,updatedAt:1}];
    switchPage('meeting'); mtOpen('M1'); 1`); await W(300);
  const tools=()=>pg.evaluate(()=>({badge:document.querySelector('.mt-tools .mt-badge').textContent, cls:document.querySelector('.mt-tools .mt-badge').className, btns:[...document.querySelectorAll('.mt-tools button')].map(b=>b.textContent.trim()).join('|')}));
  let t=await tools();
  ok(/작성중/.test(t.badge) && /저장/.test(t.btns) && !/작성 완료/.test(t.btns), '작성 중: [저장] 만 있고 [작성 완료] 버튼은 없음 — '+t.btns);
  // 적다 만 글 + 저장
  await pg.fill('#mtAgIn','함현식 샘플 발송\n연말 재고 실사'); await pg.click('.mt-tools button.pri'); await W(300);
  ok(await T(`_mtFind('M1').status`)==='final' && await T(`_mtFind('M1').finalBy`)==='김재성', '[저장] → 확인창 없이 바로 작성 완료 처리');
  ok(await T(`_mtFind('M1').agenda.length`)===1 && await T(`_mtFind('M1').reports[0].items.length`)===2, '적다 만 글 2줄도 같이 저장됨');
  t=await tools();
  ok(/업무 진행중 0\/3/.test(t.badge) && /prog/.test(t.cls), '할 일이 남아 있으면 배지: '+t.badge);
  ok(/다시 수정/.test(t.btns) && !/^저장|\|저장/.test(t.btns), '저장 뒤에는 [다시 수정]');
  ok(await pg.evaluate(()=>!!document.querySelector('.mt-tools .mt-badge .ic')), '진행중 표시 아이콘(깜빡이는 점)');
  ok(await pg.evaluate(()=>!document.getElementById('mtAgIn')), '작성란은 잠김');
  // 목차
  await T(`mtBack(); 1`); await W(150);
  let lt=await pg.evaluate(()=>document.querySelector('.mt-list').innerText);
  ok(/주간회의\s*업무 진행중 0\/3/.test(lt) && /공지\s*작성중/.test(lt), '목차 배지: 진행중 / 작성중');
  // 할 일 없는 회의 저장 → 작성 완료
  await T(`mtOpen('M2'); 1`); await W(100); await pg.click('.mt-tools button.pri'); await W(200);
  t=await tools(); ok(/작성 완료/.test(t.badge) && /fin/.test(t.cls), '할 일이 없는 회의는 저장하면 바로 작성 완료: '+t.badge);
  // 다 끝내면 완료
  await T(`mtOpen('M1'); 1`); await W(100);
  for(const id of await T(`[].concat(_mtFind('M1').agenda.map(function(a){return a.id;}), [].concat.apply([], _mtFind('M1').reports.map(function(r){return r.items.map(function(i){return i.id;});})))`)){ await T(`mtToggle('M1','${id}'); 1`); await W(100); await pg.evaluate(()=>{ const o=document.getElementById('promptOverlay'); if(o) o.style.display='none'; }); }
  t=await tools(); ok(/완료 · 모두 이수/.test(t.badge) && /fin/.test(t.cls), '할 일을 다 끝내면: '+t.badge);
  // 다시 수정 → 작성중 → 저장 → 다시 완료
  await T(`mtUnfinal('M1'); 1`); await W(150); await pg.evaluate(()=>{ const ov=document.getElementById('confirmOverlay'); const bs=[...ov.querySelectorAll('button')]; bs[bs.length-1].click(); }); await W(200);
  t=await tools(); ok(/작성중/.test(t.badge), '[다시 수정] → 작성중');
  await pg.click('.mt-tools button.pri'); await W(200); t=await tools(); ok(/완료/.test(t.badge), '다시 [저장] → 완료');
  if(hasPeriod){
    await T(`var _i=_mtFind('M1').reports[0].items[0]; _i.done=false; _i.due='2026-12-04'; renderMeetingPage(true); 1`); await W(100);
    t=await tools(); ok(/업무 진행중 2\/3 · 기한 지남 1/.test(t.badge) && /late/.test(t.cls), '기한 지난 일이 있으면 빨간 배지: '+t.badge);
  } else console.log('  (r310 기간 기능이 없는 바탕 — 기한 지남 배지 시험 건너뜀)');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
