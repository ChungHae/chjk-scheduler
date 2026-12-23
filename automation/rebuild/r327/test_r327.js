// r327 테스트 — 업체 화면·일정 화면에 "업체 정보 등록 대기" 띠가 안 나온다
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const fs=require('fs');
(async()=>{
 const src=fs.readFileSync(process.argv[2],'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
 fs.writeFileSync('/tmp/r327h.html',src);
 const b=await chromium.launch(); const pg=await b.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,150)));
 await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
 await pg.goto('file:///tmp/r327h.html'); await pg.waitForTimeout(2000);
 const T=c=>pg.evaluate(c2=>window.__T(c2),c); let pass=0,fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('✓',m);} else {fail++;console.log('✗',m);} };
 await T(`_authUser={id:'chjk',name:'충해전기(주)',role:'admin'}; clientPend=[{id:'p1',name:'가나다',status:'wait',at:1}]`);
 ok((await T(`_pendWaitCount()`))>=1, '대기 자료는 그대로 남아 있음');
 ok((await T(`_pendBanner()`))==='', '안내 띠 문구 없음');
 await T(`_clxRender()`); ok(!/업체 정보 등록 대기/.test(await pg.evaluate(()=>(document.getElementById('clxPendBar')||{}).innerHTML||'')), '업체 화면 띠 없음');
 ok(errs.length===0, '오류 없음 '+JSON.stringify(errs));
 console.log(`\n${pass} pass / ${fail} fail`); await b.close(); process.exit(fail?1:0);
})();
