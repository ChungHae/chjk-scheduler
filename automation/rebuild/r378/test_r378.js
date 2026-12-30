// r378 테스트 — 예상납기 머리칸 [납기 조회] 버튼 (가짜 서버). r359·r362 시험을 대체. 사용: node test_r378.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r378.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await (await br.newContext({timezoneId:'Asia/Seoul',viewport:{width:1600,height:700}})).newPage(); pg.setDefaultTimeout(4000); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  const calls=[]; let mode='', delay=0; const S={'KQ2T06-00A':'여유','D-M9BL':'여유','ISG190-030':'없음','AW30-03BG-A':'없음','PLJ06':''};
  await pg.route(/^https?:\/\//, async r=>{ if(!/w\.test\/smc\/stock/.test(r.request().url())) return r.abort(); const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}; if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:H});
    const it=JSON.parse(r.request().postData()).items; calls.push(it.map(x=>x.pn+'|'+x.qty).join()); if(delay) await new Promise(z=>setTimeout(z,delay));
    if(mode==='old') return r.fulfill({status:400,headers:H,json:{ok:false,error:'받는 사람이 없습니다'}}); if(mode==='err') return r.fulfill({status:502,headers:H,json:{ok:false,error:'SMC 페이지 응답 이상 (HTTP 500)'}});
    r.fulfill({headers:H,json:{ok:true,items:it.map(x=>{ const bad=/^(AW30-03BG-A|PLJ06)$/.test(x.pn); return {pn:x.pn,qty:x.qty,stock:x.qty>9999?'부족':S[x.pn]||'',check:bad?'생성불가/공급불가 품번':'정품번',old:x.pn==='AW30-03BG-A',consign:false}; })}}); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), W=ms=>pg.waitForTimeout(ms), eta=()=>T(`_qCart.map(function(c){return c.eta||'';})`), bar=()=>pg.innerText('#qSmcBar');
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _fbDbUrl='https://x.test'; saveAll=function(){}; debouncedFbSave=function(){}; doFbSave=function(){}; window.__MSG=[]; showInfoModal=function(t,m){ __MSG.push(t+' '+m); };
    _mailLoadCfg=async function(){ return {url:'https://w.test/',key:'K'}; }; quoteVendors=[{id:'v1',name:'가나다정밀(주)'}]; _qCurId='v1'; _qRows=[]; _qAllReady=true; _qAllIdx={};
    _qPriceIdx={}; _qSmcSet={}; ['KQ2T06-00A','D-M9BL','ISG190-030','AW30-03BG-A'].forEach(function(p){ var k=_qNorm(p); _qSmcSet[k]=1; _qPriceIdx[k]={spec:p,maker:'SMC',isSMC:true,e:1000,buy:600}; }); _qPriceIdx[_qNorm('CDC-12')]={spec:'CDC-12',maker:'CDC',e:1,buy:1};
    window.RW_=function(s,q,x){ return Object.assign({vid:'v1',vname:'가나다정밀(주)',spec:s,name:'품목',qty:q||1,e:1000,buy:600,sell:800,disc:'',eta:''},x||{}); };
    _qCart=[RW_('',1,{e:null,buy:null,sell:null,name:''})]; switchPage('estimate',true); 1`); await W(300); await T(`_qCurId='v1'; _qRows=[]; _qCart=[RW_('',1,{e:null,buy:null,sell:null,name:''})]; renderQCart(); 1`);
  const spec=i=>pg.locator('#qCart tbody tr').nth(i).locator('input[data-mf="spec"]'), qty=i=>pg.locator('#qCart tbody tr').nth(i).locator('.qCartQtyInput');
  const E=i=>pg.locator('#qCart tbody tr').nth(i).locator('input[data-mf="eta"]'), look=i=>E(i).evaluate(e=>[e.value,e.placeholder,getComputedStyle(e,'::placeholder').color]);
  const B=pg.locator('#qSmcEtaBtn'), hint=()=>pg.evaluate(()=>[...document.querySelectorAll('#qCart tbody tr')].map(t=>(t.querySelector('.qc-etah')||{}).textContent||'')), go=async()=>{ await B.click(); await W(500); }; let L, n;
  ok(await B.evaluate(b=>!!b.closest('th.qc-etadiv')&&b.offsetWidth<=b.closest('th').clientWidth&&b.innerText==='납기 조회')&&await pg.locator('#qSmcEtaBtn').count()===1,'버튼은 예상납기 머리칸 하나');
  await go(); ok(/먼저 규격/.test((await T(`__MSG.join()`)))&&!calls.length,'빈 견적이면 안내만');
  await spec(0).fill('KQ2T06-00A'); await spec(0).press('Tab'); await W(1400); ok(!calls.length&&(await eta())[0]==='','적기만 하면 조회하지 않는다',calls);
  await go(); L=await look(0); ok(calls.length===1&&L[0]===''&&L[1]==='3~5일'&&L[2]==='rgb(156, 163, 175)'&&(await eta())[0]==='3~5일','누르면 조회해 회색으로',[L,calls]);
  await qty(0).fill('20000'); await qty(0).press('Tab'); await W(1500); ok((await eta())[0]==='2~4주 예상','조회한 줄은 수량을 바꾸면 다시 맞춘다',await eta());
  n=calls.length; await spec(0).fill('ISG190-030'); await spec(0).press('Tab'); await W(1300); L=await look(0); ok(calls.length===n&&(await eta())[0]===''&&L[1]==='','규격을 바꾸면 옛 품번의 회색 납기는 지운다',[await eta(),L]);
  await E(0).click(); await pg.keyboard.type('내일'); await go(); L=await look(0); ok(L[0]==='내일'&&(await hint())[0]==='조회 2~4주 예상','직접 적은 납기는 두고 밑에 조회 결과',[L,await hint()]);
  await E(0).fill(''); await W(50); L=await look(0); ok(L[1]==='2~4주 예상'&&(await eta())[0]==='2~4주 예상'&&(await hint())[0]==='','다 지우면 회색 글씨',L);
  // 여러 줄 (사용자 화면처럼 원장 납기 '재고'가 이미 있음)
  await T(`_qCart=[RW_('KQ2T06-00A',10),RW_('D-M9BL',5,{eta:'재고'}),RW_('ISG190-030',1,{eta:'재고'}),RW_('AW30-03BG-A',2),RW_('CDC-12',1),RW_('PLJ06',1),RW_('ISG190-030',1,{disc:'단종'})]; renderQCart(); 1`); n=calls.length; await W(1200); ok(calls.length===n,'불러온 견적도 저절로 조회하지 않는다');
  delay=500; await B.click(); await W(150); ok(await B.innerText()==='조회 중…'&&await B.isDisabled(),'조회 중 표시'); await W(700); delay=0; let e=await eta(), h=await hint();
  ok(e.join('/')==='3~5일/재고/재고////'&&h.join('/')==='/조회 3~5일/조회 2~4주 예상////','빈 칸만 채우고 적힌 납기 밑에는 조회 결과',[e,h]); ok(!/CDC-12/.test(calls.slice(-1)[0]),'타사 품번은 보내지 않는다'); ok(/이미 적힌 납기 2줄/.test(await bar())&&/AW30-03BG-A/.test(await bar()),'안내 띠',await bar());
  await T(`renderQCart(); 1`); ok((await hint()).join('/')===h.join('/'),'다시 그려도 남는다'); if(shots) await pg.screenshot({path:path.join(shots,'r378_quote.png')});
  const P=()=>T(`(function(){ var d=_qBuildPdfDoc({}); return JSON.stringify(d&&d.content||d); })()`); let p=await P(); ok(/3~5일/.test(p)&&/재고/.test(p)&&!/2~4주 예상/.test(p),'견적서에는 칸에 있는 납기만');
  await pg.click('text=조회 결과로 바꾸기'); e=await eta(); ok(e[1]==='3~5일'&&e[2]==='2~4주 예상'&&(await hint()).join('')==='','바꾸기',e); await T(`qUndo(); 1`); ok((await eta())[2]==='재고','실행 취소');
  // 원장
  await T(`window.__L=null; _qRows=[{spec:'KQ2T06-00A',eta:'1주'}]; _qBase=[]; _qLedgerSaveMerged=async function(v,b,r){ __L=JSON.parse(JSON.stringify(r)); return r; }; _qAdoptRows=function(){}; _qFlushLedgerFromCart()`); ok(await T(`__L.find(function(r){return r.spec==='KQ2T06-00A';}).eta==='1주'`),'조회한 납기는 원장에 남기지 않는다');
  // 붙여넣기 뒤 버튼
  await T(`_qRows=[]; _qCart=[RW_('',1,{e:null,buy:null,sell:null,name:''})]; renderQCart(); 1`); n=calls.length; await spec(0).click(); await T(`_qgPasteText('KQ2T06-00A\\t30\\nISG190-030\\t2'); 1`); await W(1200); ok(calls.length===n,'붙여넣어도 조회하지 않는다'); await go(); ok((await eta()).join()==='3~5일,2~4주 예상'&&calls.length===n+1,'한꺼번에 조회',await eta());
  mode='err'; await go(); ok(/조회하지 못했습니다/.test(await bar())&&(await eta()).join()==='3~5일,2~4주 예상'&&await B.isEnabled(),'실패하면 그대로',await bar()); mode='old'; await go(); ok(/최신본으로 바꿔/.test(await bar()),'옛 서버 안내'); mode=''; await go(); ok(/재고 여유 1줄/.test(await bar()),'서버를 바꾸면 바로 된다');
  ok(errs.length===0,'스크립트 오류 없음',errs); await br.close(); fs.unlinkSync(tmp); console.log(pass+'/'+(pass+fail)); process.exit(fail?1:0);
})();
