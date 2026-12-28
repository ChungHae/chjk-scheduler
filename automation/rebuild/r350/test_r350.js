// r350 테스트 — 견적 'SMC 확인' 탭 삭제 (자료는 보존). 사용: node test_r350.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const raw=fs.readFileSync(file,'utf8');
  ok(!raw.includes('id="qSubTabSmc"'),'SMC 확인 탭 버튼 없음');
  ok(!/await _smcCollectFromCart\(\)/.test(raw),'견적 저장 때 SMC 대기열 쌓기 호출 없음');
  ok(/sched_smc_queue: smcQueue/.test(raw)&&/load\('sched_smc_queue'\)/.test(raw),'기존 SMC 자료(sched_smc_queue)는 그대로 읽고 저장');
  const src=raw.replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r350.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  await pg.evaluate(()=>window.__T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; smcQueue.length=0; smcQueue.push({id:'s1',spec:'AAA',status:'wait',at:Date.now()}); switchPage('estimate'); 1`));
  await pg.waitForTimeout(300);
  const tabs=await pg.evaluate(()=>[...document.querySelectorAll('#estimateSubNav button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()));
  ok(tabs.indexOf('SMC 확인')<0 && tabs.indexOf('견적 관리')===0,'견적 하위 탭: '+tabs.join(' · '));
  const vis=()=>pg.evaluate(()=>['qSubQuote','qSubHist','qSubPrice','qSubSmc'].map(id=>{ const e=document.getElementById(id); return e&&e.style.display!=='none'?id:''; }).filter(Boolean).join(','));
  await pg.evaluate(()=>qSetSubTab('price')); ok(await vis()==='qSubPrice','가격 확인 탭 정상');
  if(raw.includes('qSubTabHist')){ await pg.evaluate(()=>qSetSubTab('hist')); ok(await vis()==='qSubHist','업체 이력 탭 정상'); }
  await pg.evaluate(()=>qSetSubTab('smc')); ok(await vis()==='qSubQuote','예전 SMC 확인으로 가려 해도 견적 관리로');
  await pg.evaluate(()=>{ qSetSubTab('price'); smcGo(); }); ok(await vis()==='qSubQuote','SMC 바로가기(smcGo)도 견적 관리로');
  ok(await pg.evaluate(()=>window.__T(`_mmSmcBanner()`))==='','대기 1건이 있어도 메인 SMC 배너 없음');
  ok(await pg.evaluate(()=>window.__T(`smcQueue.length`))===1,'기존 SMC 자료는 지워지지 않음');
  ok(!errs.length,'페이지 오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n[r350] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
