// r313 테스트 — 회의록 [저장] 뒤 목차로 나간다
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r313.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1500,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.clock.install({ time: new Date(2026, 11, 7, 10, 0, 0) });
  await pg.goto('file://'+tmp); await pg.clock.runFor(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c); const W=ms=>pg.clock.runFor(ms);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'},{id:'m2',name:'함현식',group:'서울'}]; myMemberId='m1'; _guardW=function(){return true;}; doFbSave=function(){}; memoLines=[];
    meetings=[{id:'M1',date:'2026-12-07',title:'주간회의',place:'서울',author:'김재성',attendees:['김재성','함현식'],agenda:[],reports:[{name:'함현식',items:[]},{name:'김재성',items:[]}],createdAt:1,updatedAt:1}];
    switchPage('meeting'); mtOpen('M1'); 1`); await W(300);
  await pg.fill('#mtAgIn','연말 휴무 12/31\n함현식 대국산기 견적 회신'); await pg.click('.mt-tools button.pri'); await W(300);
  ok(await T(`_mtOpen===null`) && await pg.evaluate(()=>!!document.querySelector('#mtBody .mt-list') && !document.querySelector('#mtBody .mt-doc')), '[저장] → 회의 목차 화면으로 나감');
  ok(await T(`_mtFind('M1').status`)==='final' && await T(`_mtFind('M1').agenda.length`)===1 && await T(`_mtFind('M1').reports[0].items.length`)===1, '저장 내용은 그대로(작성 완료 · 적다 만 글 포함)');
  ok(/주간회의\s*업무 진행중 0\/1/.test(await pg.evaluate(()=>document.querySelector('.mt-list').innerText)), '목차에서 상태가 바로 보임(업무 진행중 0/1)');
  ok(/저장했습니다/.test(await pg.evaluate(()=>(document.getElementById('mtToast')||{}).textContent||'')), '저장 안내 표시');
  await T(`mtOpen('M1'); 1`); await W(100);
  ok(await pg.evaluate(()=>[...document.querySelectorAll('.mt-tools button')].some(b=>/다시 수정/.test(b.textContent))), '다시 열면 [다시 수정] 으로 고칠 수 있음');
  // 아래 작성란의 [저장](줄 저장)은 나가지 않는다
  await T(`meetings.push({id:'M2',date:'2026-12-06',title:'공지',place:'서울',author:'김재성',attendees:['김재성'],agenda:[],reports:[],createdAt:2,updatedAt:2}); mtOpen('M2'); 1`); await W(100);
  await pg.fill('#mtAgIn','사무실 이전 안내'); await pg.click('.mt-write-bar button'); await W(200);
  ok(await T(`_mtOpen`)==='M2' && await T(`_mtFind('M2').status!=='final'`), '작성란 아래 [저장](줄 저장)은 계속 작성 화면에 머묾');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
