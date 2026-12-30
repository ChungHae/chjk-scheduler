// r389 테스트 — 예상납기 5가지 구분 (충해전기 재고·물류·국내생산·일본발주·공급불가) + 아이디별 5칸 문구. 사용: node test_r389.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r389.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  const N=k=>'AQ'+k+'0-01'; const ST={}, DT={}; Object.entries({L1:'여유',H1:'없음',M1:'없음',J1:'없음',X1:'없음',P1:'부족'}).forEach(([k,v])=>ST[N(k)]=v); Object.entries({H1:{combo:50},M1:{prod:true},J1:{},X1:{nosup:true},P1:{prod:true}}).forEach(([k,v])=>DT[N(k)]=v);
  let detailOn=true, detCalls=[], store={};
  await pg.route(/^https?:\/\//, async r=>{ const u=r.request().url(); const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
    if(u.endsWith('/smc/stock')){ const b=JSON.parse(r.request().postData()); return J({ok:true,items:b.items.map(x=>({pn:x.pn,qty:x.qty,stock:ST[x.pn]||'',check:ST[x.pn]?'정품번':'',old:false,consign:false}))}); }
    if(u.endsWith('/smc/detail')){ if(!detailOn) return r.fulfill({status:404,contentType:'application/json',body:'{"ok":false,"error":"not found"}'}); const b=JSON.parse(r.request().postData()); detCalls.push(b.pns.slice().sort().join()); return J({ok:true,items:b.pns.map(pn=>Object.assign({pn,found:true,logi:'0',combo:0,prod:false,nosup:false,ask:true},DT[pn]||{}))}); }
    const m=u.match(/_etaTxt\/([^.?]+)\.json/); if(m){ if(r.request().method()==='PUT'){ store[m[1]]=r.request().postData(); return r.fulfill({status:200,contentType:'application/json',body:store[m[1]]}); } return r.fulfill({status:200,contentType:'application/json',body:store[m[1]]||'null'}); }
    return r.abort(); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(1300); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _fbDbUrl='https://x.test'; quoteVendors=[{id:'v1',name:'테스트상사'}]; _mailLoadCfg=async function(){ return {url:'https://w.test',key:'K'}; }; switchPage('estimate'); 1`);
  await pg.waitForTimeout(300); await T(`_qSelectVendorNow('v1', true)`); await pg.waitForTimeout(400);
  const cart=`_qCart=['L1','H1','M1','J1','X1','P1'].map(function(p){ return {spec:'AQ'+p+'0-01',mk:'SMC',qty:5,buy:100,sell:120}; }); renderQCart(); 1`;
  await T(cart); await pg.waitForTimeout(300);
  await T(`_setaMax=async function(){}; 1`);
  await pg.evaluate(()=>qSmcEta()); await pg.waitForTimeout(800);
  const eta=()=>T(`JSON.stringify(_qCart.map(function(c){ return c.eta||''; }))`);
  ok(await eta()===JSON.stringify(['3~5일','3~5일','2~3주 예상','2~4주 예상','별도 문의','2~3주 예상']),'5가지 구분 기본 문구 '+await eta());
  ok(detCalls.length===1 && detCalls[0]===['H1','J1','M1','P1','X1'].map(N).join(),'상세는 물류로 안 되는 줄만 한 번 '+JSON.stringify(detCalls));
  const bar=await pg.evaluate(()=>(document.getElementById('qSmcBar')||{}).innerText||''); ok(/물류 2줄/.test(bar)&&/국내생산 2줄/.test(bar)&&/일본발주 1줄/.test(bar)&&/공급불가 1줄/.test(bar),'윗줄 요약 '+bar.slice(0,160));
  // 아이디별 문구
  await pg.click('#qEtaCfgBtn'); await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>['own','logi','prod','jp','nosup'].every(k=>!!document.getElementById('etaCfg_'+k))),'설정 창 5칸');
  await pg.fill('#etaCfg_prod','국내생산 2주'); await pg.fill('#etaCfg_jp','일본 4주'); await pg.evaluate(()=>qEtaCfgSave()); await pg.waitForTimeout(500);
  ok(await eta()===JSON.stringify(['3~5일','3~5일','국내생산 2주','일본 4주','별도 문의','국내생산 2주']),'저장하면 자동 줄이 새 문구로 '+await eta());
  ok(JSON.parse(store.kjs).prod==='국내생산 2주','아이디별 저장 '+store.kjs);
  // r388 때 저장분 이어 쓰기
  store.lee=JSON.stringify({ok:'바로 출고',none:'한 달'}); await T(`_authUser={id:'lee',name:'이',role:'user'}; _etaLoadMine(); 1`); await pg.waitForTimeout(400);
  ok(await T(`_SETA_CLS.logi+'|'+_SETA_CLS.jp+'|'+_SETA_CLS.prod`)==='바로 출고|한 달|2~3주 예상','r388 문구(ok·none) → 물류·일본발주');
  // 옛 서버: 상세 없음 → 일본발주로
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _etaLoadMine(true); _setaDet={}; _setaDetOld=false; 1`); await pg.waitForTimeout(400); detailOn=false;
  await T(cart); await pg.waitForTimeout(200); await pg.evaluate(()=>qSmcEta()); await pg.waitForTimeout(800);
  ok(await eta()===JSON.stringify(['3~5일','일본 4주','일본 4주','일본 4주','일본 4주','일본 4주']),'옛 서버면 물류 / 일본발주 둘로 '+await eta());
  ok(errs.length===0,'페이지 오류 없음 '+errs.join(' / '));
  await br.close(); fs.unlinkSync(tmp);
  console.log(`\n[r389] ${pass}/${pass+fail}`); process.exit(fail?1:0);
})();
