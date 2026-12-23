// r328 테스트 — 사내 · 거래처 대카테고리
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const fs=require('fs');
(async()=>{
 const src=fs.readFileSync(process.argv[2],'utf8'); fs.writeFileSync('/tmp/r328h.html',src);
 const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1400,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,150)));
 await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
 await pg.goto('file:///tmp/r328h.html'); await pg.waitForTimeout(2000);
 await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
 let pass=0,fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('✓',m);} else {fail++;console.log('✗',m);} };
 const top=await pg.evaluate(()=>[...document.querySelectorAll('.page-tab')].filter(t=>getComputedStyle(t).display!=='none').map(t=>t.textContent.trim()));
 const want=src.includes('data-page="stmt">')?['사내','거래처','견적','발주','거래명세서','회계','업무','자료실']:['사내','거래처','견적','발주','회계','업무','자료실'];
 ok(JSON.stringify(top)===JSON.stringify(want), '대카테고리 순서 '+top.join(' · '));
 const vis=id=>pg.evaluate(i=>{ const e=document.getElementById(i); return !!e && getComputedStyle(e).display!=='none'; }, id);
 const subs=id=>pg.evaluate(i=>[...document.querySelectorAll('#'+i+' .sub-tab')].map(t=>t.textContent.trim()), id);
 ok(JSON.stringify(await subs('scheduleSubNav'))===JSON.stringify(['일정','완료','주간','연차','회의','내규']), '사내 하위 탭');
 ok(JSON.stringify(await subs('clientsSubNav'))===JSON.stringify(['업체정보','업체동향']), '거래처 하위 탭');
 await pg.click('#tabClients'); await pg.waitForTimeout(400);
 ok(await vis('clientsSubNav') && !(await vis('scheduleSubNav')) && await pg.evaluate(()=>document.getElementById('tabClients').classList.contains('active') && document.getElementById('pageClients').classList.contains('active')), '거래처 → 업체 화면');
 await pg.click('#clientsSubNav .sub-tab[data-page="trend"]'); await pg.waitForTimeout(400);
 ok(await pg.evaluate(()=>document.getElementById('tabClients').classList.contains('active') && document.getElementById('pageTrend').classList.contains('active')), '업체동향도 거래처 아래');
 await pg.click('#tabSchedule'); await pg.waitForTimeout(400);
 ok(await vis('scheduleSubNav') && !(await vis('clientsSubNav')), '사내 → 하위 탭 표시');
 await pg.click('#scheduleSubNav .sub-tab[data-page="rules"]'); await pg.waitForTimeout(400);
 ok(await pg.evaluate(()=>document.getElementById('tabSchedule').classList.contains('active') && !!document.querySelector('.page-section.active') && document.querySelector('.page-section.active').id==='pageRules'), '내규는 사내 아래에서 열림');
 ok(errs.length===0, '오류 없음 '+JSON.stringify(errs));
 console.log(`\n${pass} pass / ${fail} fail`); await b.close(); process.exit(fail?1:0);
})();
