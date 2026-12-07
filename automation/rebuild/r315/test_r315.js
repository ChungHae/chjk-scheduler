// r315 테스트 — 견적 줄 단위(EA 대신 M 등)
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r315.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1700,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  const P=s=>T(`JSON.stringify(_qQtyParse(${JSON.stringify(s)}))`);
  ok(await P('10')==='{"qty":10}', '"10" → 수량만(단위 그대로)');
  ok(await P('10M')==='{"qty":10,"unit":"M"}' && await P('10 m')==='{"qty":10,"unit":"M"}', '"10M" · "10 m" → M');
  ok(await P('1,000m')==='{"qty":1000,"unit":"M"}', '"1,000m" → 1000 M');
  ok(await P('3롤')==='{"qty":3,"unit":"롤"}' && await P('5 set')==='{"qty":5,"unit":"SET"}', '"3롤" · "5 set"');
  ok(await P('10EA')==='{"qty":10,"unit":""}' && await P('2개')==='{"qty":2,"unit":""}', '"10EA" · "2개" → 기본(EA)으로');
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; _guardW=function(){return true;}; _qLeaveGuard=function(){return false;}; switchPage('estimate'); quoteVendors=[{id:'v1',name:'대국산기'}]; _qCurId='v1'; 1`);
  await pg.waitForTimeout(300);
  await T(`_qPriceIdx={}; _qAllIdx={}; _qAllReady=true; _qRows=[];
    _qCart=[{vid:'v1',vname:'대국산기',spec:'TU0604B-100',name:'튜브',qty:1,buy:100,sell:150},{vid:'v1',vname:'대국산기',spec:'KQ2H06-01S',name:'피팅',qty:5,buy:10,sell:20},{vid:'v1',vname:'대국산기',spec:'',name:'',qty:1}]; renderQCart(); 1`); await pg.waitForTimeout(200);
  const qv=i=>pg.evaluate(i=>document.querySelectorAll('#qCart .qCartQtyInput')[i].value, i);
  const setQ=async(i,v)=>{ await pg.evaluate(([i,v])=>{ const el=document.querySelectorAll('#qCart .qCartQtyInput')[i]; el.focus(); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }, [i,v]); await pg.waitForTimeout(150); };
  ok(await qv(0)==='1' && await qv(1)==='5', '기본(EA)은 지금처럼 숫자만 보임');
  await setQ(0,'100m');
  ok(await T(`_qCart[0].qty+'|'+_qCart[0].unit`)==='100|M' && await qv(0)==='100 M', '수량 칸에 "100m" → 100 M 로 저장·표시');
  ok(/15,000/.test(await pg.evaluate(()=>document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[0].innerText+document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[0].innerHTML)), '금액은 수량×단가 그대로(100×150)');
  await setQ(0,'250');
  ok(await T(`_qCart[0].qty+'|'+_qCart[0].unit`)==='250|M', '숫자만 다시 적으면 단위는 유지(250 M)');
  await setQ(1,'5ea'); ok(await T(`_qCart[1].unit===undefined`) && await qv(1)==='5', 'EA 줄은 그대로');
  // 출력물
  await T(`window.__ph=''; _qPrintDoc=function(h){ window.__ph=h; }; _qPersistQuote=async function(){}; _qQuoteNo='T-1'; qExportPdf(true); 1`); await pg.waitForTimeout(1200);
  const html=await T(`window.__ph`);
  ok(/>250 M</.test(html), '견적서(PDF·인쇄): M 줄은 "250 M"');
  ok(/<td class="r">5<\/td>/.test(html) && !/5 EA/.test(html), '견적서(PDF·인쇄): EA 줄은 지금처럼 숫자만');
  // 원장 기억
  await T(`_fbDbUrl='x'; _qBlobPut=async function(){}; saveAll=function(){}; _qFlushLedgerFromCart().then(function(){ window.__fl=1; }); 1`); await pg.waitForTimeout(300);
  ok(await T(`_qRows.find(function(x){return x.spec==='TU0604B-100';}).unit`)==='M' && await T(`_qRows.find(function(x){return x.spec==='KQ2H06-01S';}).unit===undefined`), '견적 저장 시 원장에 단위 기록(M), EA 는 기록 안 함');
  await T(`_qCart.push({vid:'v1',vname:'대국산기',spec:'',name:'',qty:1}); renderQCart(); 1`); await pg.waitForTimeout(100);
  await pg.evaluate(()=>{ const els=document.querySelectorAll('[data-mf="spec"]'); const el=els[2]; el.focus(); el.value='TU0604B-100'; el.dispatchEvent(new Event('input',{bubbles:true})); }); await pg.waitForTimeout(400);
  await pg.evaluate(()=>{ const it=document.querySelector('#qcsBox .qcs-it'); if(it) it.click(); }); await pg.waitForTimeout(300);
  await pg.evaluate(()=>{ document.querySelectorAll('[id$="Overlay"]').forEach(o=>{ if(getComputedStyle(o).position==='fixed') o.style.display='none'; }); });
  ok(await T(`_qCart[2].spec+'|'+_qCart[2].unit`)==='TU0604B-100|M', '같은 규격을 다시 넣으면 원장의 단위(M)가 따라옴');
  ok(await pg.evaluate(()=>document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[0].querySelectorAll('input.qc-in').length)===10, '입력 칸 수 그대로');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
