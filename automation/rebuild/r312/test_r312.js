// r312 테스트 — 담당 없는 공동 회의 내용은 할 일이 아니다
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r312.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1500,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.clock.install({ time: new Date(2026, 11, 7, 10, 0, 0) });
  await pg.goto('file://'+tmp); await pg.clock.runFor(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c); const W=ms=>pg.clock.runFor(ms);
  const saveIsFinal=await T(`/m\\.status='final'/.test(String(window.mtSaveNow))`);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'},{id:'m2',name:'함현식',group:'서울'}]; myMemberId='m1'; _guardW=function(){return true;}; doFbSave=function(){}; memoLines=[];
    meetings=[{id:'M1',date:'2026-12-07',title:'주간회의',place:'서울',author:'김재성',attendees:['김재성','함현식'],agenda:[],reports:[{name:'함현식',items:[]},{name:'김재성',items:[]}],createdAt:1,updatedAt:1}];
    switchPage('meeting'); mtOpen('M1'); 1`); await W(300);
  await pg.fill('#mtAgIn','내년 단가 인상 공지 예정\n연말 휴무 12/31\n함현식 대국산기 견적 회신'); await T(`mtSaveAgenda('M1'); 1`); await W(200);
  ok(await T(`_mtFind('M1').agenda.length`)===2 && await T(`_mtFind('M1').reports[0].items.length`)===1, '이름 없는 2줄 = 공동 내용, 이름으로 시작한 1줄 = 담당 업무');
  const ag=await pg.evaluate(()=>{ const sec=document.querySelectorAll('#mtBody .mt-sec')[0]; const its=[...sec.querySelectorAll('.mt-it')]; return {n:its.length, chk:sec.querySelectorAll('.mt-chk').length, dot:sec.querySelectorAll('.mt-dot').length, per:sec.querySelectorAll('.mt-per,.mt-dd').length, log:sec.querySelectorAll('.mt-logbtn').length, who:sec.querySelectorAll('.mt-who').length, del:sec.querySelectorAll('.mt-del').length, title:sec.querySelector('h3').textContent}; });
  ok(ag.n===2 && ag.chk===0 && ag.dot===2, '공동 내용은 체크칸 없이 점(·)으로 표시');
  ok(ag.per===0 && ag.log===0, '공동 내용에는 기간·내역 버튼 없음');
  ok(ag.who===2 && ag.del===2, '담당 지정(이름 버튼)·삭제는 그대로 가능');
  ok(/공동/.test(ag.title), '제목에 공동 표시: '+ag.title.slice(0,60));
  ok(await T(`JSON.stringify(_mtProg(_mtFind('M1')))`)==='{"t":1,"d":0}', '진행 수는 담당 업무만 센다(0/1)');
  await T(`mtBack(); 1`); await W(150);
  const wt=await pg.evaluate(()=>(document.querySelector('.mt-watch')||{innerText:''}).innerText);
  ok(/안 끝난 일 1건/.test(wt) && !/담당 없음/.test(wt) && !/단가 인상/.test(wt), '안 끝난 일 표에는 담당 업무만(공동 내용 제외)');
  // 공동 내용만 있는 회의: 저장하면 작성 완료
  await T(`meetings.push({id:'M2',date:'2026-12-06',title:'공지',place:'서울',author:'김재성',attendees:['김재성'],agenda:[{id:'n1',title:'',text:'사무실 이전 안내',done:false}],reports:[],createdAt:2,updatedAt:2}); mtOpen('M2'); 1`); await W(150);
  if(saveIsFinal){ await pg.click('.mt-tools button.pri'); await W(200);
    ok(/작성 완료/.test(await pg.evaluate(()=>document.querySelector('.mt-tools .mt-badge').textContent)), '공동 내용만 있는 회의는 저장하면 작성 완료(진행중 아님)'); }
  else { await T(`_mtFind('M2').status='final'; renderMeetingPage(true); 1`); ok(/작성 완료/.test(await pg.evaluate(()=>document.querySelector('.mt-tools .mt-badge').textContent)), '공동 내용만 있는 회의: 작성 완료(진행중 아님)'); }
  ok(/사무실 이전 안내/.test(await T(`_mtDocHtml(_mtFind('M2'), true)`)) && !/mt-chk/.test(await T(`_mtDocHtml(_mtFind('M2'), true)`)), '인쇄본에도 공동 내용이 체크칸 없이 나옴');
  // 이름을 누르면 할 일로
  await T(`mtOpen('M1'); 1`); await W(100);
  const nid=await T(`_mtFind('M1').agenda[0].id`); await T(`mtAssign('M1','${nid}','김재성'); 1`); await W(150);
  ok(await T(`_mtFind('M1').agenda.length`)===1 && await T(`JSON.stringify(_mtProg(_mtFind('M1')))`)==='{"t":2,"d":0}', '이름을 누르면 그 사람 할 일로 옮겨 가고 진행 수에 포함');
  // 새 회의: 공동 내용은 이월 안 됨
  await T(`mtBack(); mtNew(); 1`); await W(200);
  const cf=await pg.evaluate(()=>{ const o=document.getElementById('confirmOverlay'); return o&&getComputedStyle(o).display!=='none'?o.innerText:''; });
  ok(/미완료 항목 2건/.test(cf), '새 회의로 가져오는 것은 담당 업무 2건만(공동 내용 제외)');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
