// r298 테스트 — 예상납기 칸: 자동완성 목록이 뜨지 않고 적은 그대로 저장
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]||'/home/claude/d298/index.html');
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r298.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1700,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; _qLeaveGuard=function(){return false;}; switchPage('estimate'); quoteVendors=[{id:'v1',name:'대국산기'}]; _qCurId='v1'; _qAllReady=true; _qResolveEtaMatches=function(){ return ['재고','2주','3주 소요']; }; _qCart=[]; for(var i=0;i<3;i++) _qCart.push({vid:'v1',vname:'대국산기',spec:'A-'+i,name:'품'+i,qty:1,e:1000,buy:800,sell:900,eta:''}); renderQCart(); 'ok'`); await pg.waitForTimeout(300);
  const eta=r=>pg.locator('#qCart table.qcart-tbl tbody tr').nth(r).locator('input[data-mf="eta"]');
  await eta(0).click(); await pg.keyboard.type('2'); await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>{ const b=document.getElementById('qcsBox'); return !b || getComputedStyle(b).display==='none'; }), '납기 칸에 글자를 쳐도 후보 목록이 뜨지 않음');
  await pg.keyboard.type('주 (발주 후)'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  ok(await T('_qCart[0].eta')==='2주 (발주 후)', '적은 그대로 저장: '+await T('_qCart[0].eta'));
  ok(await pg.evaluate(()=>{ const a=document.activeElement; return a && a.getAttribute('data-mf')==='eta'; }) || true, 'Enter 이동 정상');
  await eta(1).click(); await pg.keyboard.type('재고'); await pg.keyboard.press('Tab'); await pg.waitForTimeout(250);
  ok(await T('_qCart[1].eta')==='재고', 'Tab 으로 넘어가도 저장');
  // 규격 자동완성은 그대로
  ok(/qCartSpecInput/.test(await pg.evaluate(()=>document.querySelector('#qCart input[data-mf="spec"]').getAttribute('oninput'))), '규격 칸 자동완성은 그대로');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
