// r308 테스트 — 업체동향 탭이 일정 아래에 있고 회계 아래에는 없다
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r308.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1500,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; 1`);
  const nav=id=>pg.evaluate(id=>[...document.querySelectorAll('#'+id+' .sub-tab')].map(b=>b.dataset.page).join(','), id);
  ok(/clients,trend,meeting$/.test(await nav('scheduleSubNav')), '일정 아래 탭: '+await nav('scheduleSubNav'));
  ok(!/trend/.test(await nav('acctSubNav')), '회계 아래에는 없음: '+await nav('acctSubNav'));
  await pg.click('#scheduleSubNav .sub-tab[data-page="trend"]'); await pg.waitForTimeout(400);
  const st=await pg.evaluate(()=>({pg:document.getElementById('pageTrend').classList.contains('active'), top:document.getElementById('tabSchedule').classList.contains('active'), acc:document.getElementById('tabAccounting').classList.contains('active'), sn:getComputedStyle(document.getElementById('scheduleSubNav')).display, an:getComputedStyle(document.getElementById('acctSubNav')).display, sub:document.querySelector('#scheduleSubNav .sub-tab.active').dataset.page, txt:document.getElementById('pageTrend').innerText.slice(0,40)}));
  ok(st.pg && st.top && !st.acc, '누르면 업체동향 화면 · 상단은 일정이 켜짐');
  ok(st.sn!=='none' && st.an==='none' && st.sub==='trend', '일정 서브탭 줄 유지, 회계 줄 숨김');
  ok(/업체동향/.test(st.txt), '화면 내용 표시: '+st.txt.replace(/\n/g,' '));
  await T(`tdOpenMine(); 1`); await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>document.getElementById('pageTrend').classList.contains('active') && document.getElementById('tabSchedule').classList.contains('active')), '일정 카드의 [내 업체 동향] 바로가기도 같은 곳으로');
  await pg.click('#tabAccounting'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>document.getElementById('tabAccounting').classList.contains('active') && getComputedStyle(document.getElementById('acctSubNav')).display!=='none'), '회계 탭은 그대로 동작');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
