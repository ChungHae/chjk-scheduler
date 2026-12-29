// r363 테스트 — TPC 발주처 탭·나누기·옮기기. 사용: node test_r363.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), SH=process.argv[3]; let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r363.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(), pg=await br.newPage({viewport:{width:1600,height:900}}), errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//,r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(x=>window.__T(x),c), txt=()=>pg.evaluate(()=>document.getElementById('pageOrder').innerText);
  await T(`_authUser={id:'k',name:'김재성',role:'admin'}; saveAll=function(){}; _qPriceIdx={}; _dsCall=async function(p,b){ return {ok:true,ver:4,items:b.items.map(function(i){ return {pn:i.pn,found:true,code:'S',price:100,stock:{}}; })}; }; _cdcConn=async function(){ return {}; }; _cdcCall=async function(){ return {items:[]}; };
    _qsBlobGet=async function(){ return [{spec:'S1',qty:1,mk:'SMC'},{spec:'C1',qty:1,mk:'CDC'},{spec:'N1',qty:2,mk:'닛다무어'},{spec:'T1',qty:3,buy:10,sell:20,mk:'TPC'},{spec:'T2',qty:1,mk:'티피씨메카트로닉스'},{spec:'X1',qty:1}]; };
    quoteSaved=[{id:'q1',title:'Q-1',vname:'A',savedAt:Date.now()}]; switchPage('order'); _poNew(); 1`);
  await T(`poLoadQuote('q1')`); await pg.waitForTimeout(500);
  ok(await T(`_ds.lines.map(_poVOf).join()`)==='ds,cdc,nt,tpc,tpc,ds','메이커로 나눔, 모르면 대성');
  const seg=await pg.evaluate(()=>[...document.querySelectorAll('.po-vseg button')].map(b=>b.textContent.trim()).join('|')); ok(seg==='SMC (대성) 2|CDC 1|NITTA MOORE 1|TPC 2','탭 '+seg);
  await T(`poTab('tpc')`); let x=await txt(); ok(/T1/.test(x)&&/T2/.test(x)&&!/N1/.test(x)&&/TPC 발주 기능은 아직 없습니다/.test(x),'TPC 탭: TPC 품목과 안내'); ok(!(await pg.evaluate(()=>!!document.getElementById('cdcoGo'))),'TPC 탭에 CDC 발주 버튼 없음');
  if(SH){ await pg.screenshot({path:path.join(SH,'r363_tpc.png')}); }
  await T(`poMove(5,'tpc')`); ok(await T(`_poVLines('tpc').length`)===3,'다른 품목을 TPC로 옮김'); await T(`poMove(5,'ds')`); ok(await T(`_poVLines('ds').length`)===2,'다시 대성으로');
  await T(`poTab('nt')`); ok(/NITTA MOORE 발주 기능은 아직 없습니다/.test(await txt()),'NITTA MOORE 안내 그대로');
  await pg.setViewportSize({width:390,height:844}); await T(`poTab('tpc')`); ok(await pg.evaluate(()=>{ const r=[...document.querySelectorAll('.po-vseg button')].pop().getBoundingClientRect(); return r.right<=390&&r.left>=0; }),'휴대폰 너비에서 탭이 안 잘림');
  ok(!errs.length,'페이지 오류 없음 '+errs.join('|')); console.log(`\n[r363] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
