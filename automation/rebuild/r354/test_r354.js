// r354 테스트 — 바로 확정된 CDC 주문 안내·기록. 사용: node test_r354.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r354.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(), pg=await br.newPage({viewport:{width:1600,height:900}}), errs=[], dlg=[]; pg.on('pageerror',e=>errs.push(String(e))); pg.on('dialog',d=>{ dlg.push(d.message()); d.accept(); });
  await pg.route(/^https?:\/\//,r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(x=>window.__T(x),c), msg=()=>pg.evaluate(()=>document.getElementById('cdcoMsg').innerText);
  const run=async(res)=>{ await T(`_authUser={id:'k',name:'김재성',role:'admin'}; saveAll=function(){}; _cdcConn=async function(){ return {}; }; _cdcCall=async function(){ var r=${JSON.stringify(res)}; if(!r.ok){ var e=new Error(r.error); throw e; } return r; }; quoteSaved=[{id:'q1',title:'Q',vname:'A',savedAt:Date.now()}]; switchPage('order'); _poNew(); _ds.qid='q1'; _ds.vt='cdc'; _ds.lines=[{v:'cdc',pn:'A',name:'A',code:'C',price:10,qty:1,on:true,st:'ok'}]; renderOrderPage(); 1`); await T(`window.poCdcSubmit()`); await pg.waitForTimeout(200); };
  await run({ok:true,orderNo:'',confirmed:true,sum:10,warn:''});
  ok(/바로 확정했습니다/.test(await msg()),'바로 확정된 주문 안내'); ok(await T(`quoteSaved[0].dsOrders[0].no`)==='바로 확정 (번호 없음)','견적 기록에 표시');
  await run({ok:true,orderNo:'CA-1',confirmed:false,sum:10,warn:''}); ok(/주문번호 CA-1/.test(await msg()),'미확정이면 주문번호');
  await run({ok:false,error:'x'}); await T(`_cdc.must={ok:true}; poCdcUnlock()`); ok(/확정된 주문을 모두/.test(dlg.pop()),'다시 발주 전에 확정된 주문도 보라고 안내');
  ok(!errs.length,'페이지 오류 없음 '+errs.join('|')); console.log(`\n[r354] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
