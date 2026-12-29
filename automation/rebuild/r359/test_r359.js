// r359 테스트 — SMC 예상납기 (가짜 서버). 사용: node test_r359.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r359.html'); fs.writeFileSync(tmp,src);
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
  // 직접 입력
  await spec(0).fill('KQ2T06-00A'); await spec(0).press('Tab'); await W(1500);
  ok((await eta())[0]==='3~5일'&&calls.length===1,'규격을 적으면 자동으로 채운다',[await eta(),calls]); ok(/재고 여유 1줄/.test(await bar()),'안내 띠',await bar());
  await qty(0).fill('20000'); await qty(0).press('Tab'); await W(1500); ok((await eta())[0]==='2~4주 예상'&&/\|20000/.test(calls[1]),'수량을 바꾸면 다시 조회',[await eta(),calls]);
  // 다른 칸 입력 중에 결과가 와도 그대로
  delay=700; await spec(0).fill('ISG190-030'); await spec(0).press('Tab'); await W(950); const nm=pg.locator('#qCart tbody tr').nth(0).locator('input[data-mf="name"]'); await nm.click(); await nm.fill('압력'); await W(1100);
  ok(await nm.inputValue()==='압력'&&await pg.evaluate(()=>document.activeElement.getAttribute('data-mf')==='name')&&(await eta())[0]==='2~4주 예상','적고 있는 칸은 건드리지 않는다',await eta()); delay=0;
  // 공급 불가로 바꾸면 자동 납기를 지운다
  await spec(0).fill('AW30-03BG-A'); await spec(0).press('Tab'); await W(1500); ok((await eta())[0]===''&&/AW30-03BG-A \(구형 · 생성불가\/공급불가 품번\)/.test(await bar()),'공급 불가는 비우고 알린다',[await eta(),await bar()]);
  // 불러온 견적은 저절로 바뀌지 않음, 단추로 조회
  let n=calls.length; await T(`_qCart=[RW_('KQ2T06-00A',10),RW_('D-M9BL',5,{eta:'재고'}),RW_('ISG190-030',1),RW_('AW30-03BG-A',2),RW_('CDC-12',1),RW_('PLJ06',1),RW_('ISG190-030',1,{disc:'단종'}),RW_('D-M9BL',1,{altOf:'X',eta:'변경 제안'})]; renderQCart(); 1`); await W(1300);
  ok(calls.length===n&&(await eta())[0]==='','불러온 견적은 저절로 조회하지 않는다');
  await pg.click('#qSmcEtaBtn'); await W(500); let e=await eta(); ok(e.join('/')==='3~5일/재고/2~4주 예상//////변경 제안'.replace('//////','/////'),'빈 칸만 채우고 적힌 납기는 지킨다',e);
  ok(!/CDC-12/.test(calls.slice(-1)[0])&&/PLJ06/.test(calls.slice(-1)[0])&&!/PLJ06/.test(await bar()),'타사 품번은 보내지 않고, 메이커 모르는 줄은 조용히',calls.slice(-1));
  ok(/이미 적힌 납기 1줄/.test(await bar()),'그대로 둔 줄 안내',await bar()); if(shots) await pg.screenshot({path:path.join(shots,'r359_quote.png')});
  await pg.click('text=조회 결과로 바꾸기'); e=await eta(); ok(e[1]==='3~5일'&&e[7]==='변경 제안'&&!/그대로/.test(await bar()),'바꾸기',e); await T(`qUndo(); 1`); ok((await eta())[1]==='재고','실행 취소');
  // 원장
  await T(`window.__L=null; _qRows=[{spec:'KQ2T06-00A',eta:'1주'}]; _qBase=[]; _qLedgerSaveMerged=async function(v,b,r){ __L=JSON.parse(JSON.stringify(r)); return r; }; _qAdoptRows=function(){}; _qFlushLedgerFromCart()`);
  ok(await T(`(function(){ var g=function(s){ return __L.find(function(r){return r.spec===s;})||{}; }; return g('KQ2T06-00A').eta==='1주' && g('ISG190-030').eta!=='2~4주 예상'; })()`),'오늘 재고로 넣은 납기는 원장에 남기지 않는다',await T('__L'));
  // 붙여넣기
  await T(`_qRows=[]; _qCart=[RW_('',1,{e:null,buy:null,sell:null,name:''})]; renderQCart(); 1`); n=calls.length; await spec(0).click(); await T(`_qgPasteText('KQ2T06-00A\\t30\\nISG190-030\\t2'); 1`); await W(1500);
  ok((await eta()).join()==='3~5일,2~4주 예상'&&calls.length===n+1,'붙여넣기도 한 번에',[await eta(),calls.slice(n)]);
  // 오류
  mode='err'; await pg.click('#qSmcEtaBtn'); await W(400); ok(/조회하지 못했습니다/.test(await bar())&&(await eta()).join()==='3~5일,2~4주 예상','실패하면 납기는 그대로',await bar());
  mode='old'; await pg.click('#qSmcEtaBtn'); await W(400); ok(/v12/.test(await bar()),'옛 서버 안내',await bar()); n=calls.length; await pg.click('#qSmcBar >> text=닫기'); await spec(0).fill('D-M9BL'); await spec(0).press('Tab'); await W(1300); ok(calls.length===n&&await bar()==='','옛 서버면 자동 조회는 조용히 쉰다');
  mode=''; await pg.click('#qSmcEtaBtn'); await W(400); n=calls.length; await spec(0).fill('KQ2T06-00A'); await spec(0).press('Tab'); await W(1300); ok(calls.length>=n&&(await eta())[0]==='3~5일','서버를 바꾸면 자동 조회가 돌아온다',[await eta(),calls.slice(n)]);
  ok(errs.length===0,'스크립트 오류 없음',errs); await br.close(); fs.unlinkSync(tmp); console.log(pass+'/'+(pass+fail)); process.exit(fail?1:0);
})();
