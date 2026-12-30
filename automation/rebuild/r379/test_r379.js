// r379 테스트 — 수량 기준 납기, SMC 남은 개수, 충해전기 재고 표시·빼기 (가짜 서버). 사용: node test_r379.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r379.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await (await br.newContext({timezoneId:'Asia/Seoul',viewport:{width:1600,height:760}})).newPage(); pg.setDefaultTimeout(4000); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  const calls=[]; let mode=''; const S={'KQ2L06-00A':7971,'KQ2T06-00A':25956,'MXS6-30':92,'ISG190-030':0,'MHZ2-20D':0,'CXSJL10-30':3,'NOQ1':0};
  await pg.route(/^https?:\/\//, async r=>{ if(!/w\.test\/smc\/stock/.test(r.request().url())) return r.abort(); const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}; if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:H});
    const it=JSON.parse(r.request().postData()).items; calls.push(it); if(mode==='err') return r.fulfill({status:502,headers:H,json:{ok:false,error:'SMC 페이지 응답 이상 (HTTP 500)'}});
    r.fulfill({headers:H,json:{ok:true,items:it.map(x=>({pn:x.pn,qty:x.qty,stock:!S[x.pn]?'없음':x.qty<=S[x.pn]?'여유':'부족',check:'정품번',old:false,consign:false}))}}); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), W=ms=>pg.waitForTimeout(ms), eta=()=>T(`_qCart.map(function(c){return c.eta||'';})`), bar=()=>pg.innerText('#qSmcBar'), hint=()=>pg.evaluate(()=>[...document.querySelectorAll('#qCart tbody tr')].map(t=>{ const h=t.querySelector('.qc-etah'); return h?[...h.children].map(d=>d.textContent).join('|'):''; }));
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _fbDbUrl='https://x.test'; window.__SV=0; saveAll=function(){__SV++;}; debouncedFbSave=function(){}; doFbSave=function(){}; window.__MSG=[]; showInfoModal=function(t,m){ __MSG.push(t+' '+m); };
    _mailLoadCfg=async function(){ return {url:'https://w.test/',key:'K'}; }; quoteVendors=[{id:'v1',name:'가나다정밀(주)'}]; _qCurId='v1'; _qRows=[]; _qAllReady=true; _qAllIdx={}; invAdjust={}; invUseLog=[]; invHidden=[]; invResetVer=1; invCustom=[{id:'c1',custom:true,region:'화성',name:'CDC-12',qty:6,normal:10,supply:5,total:30}];
    _qPriceIdx={}; _qSmcSet={}; ['KQ2L06-00A','KQ2T06-00A','MXS6-30','ISG190-030','MHZ2-20D','CXSJL10-30'].forEach(function(p){ var k=_qNorm(p); _qSmcSet[k]=1; _qPriceIdx[k]={spec:p,maker:'SMC',isSMC:true,e:1000,buy:600}; }); _qPriceIdx[_qNorm('CDC-12')]={spec:'CDC-12',maker:'CDC',e:1000,buy:600};
    window.RW_=function(s,q,x){ return Object.assign({vid:'v1',vname:'가나다정밀(주)',spec:s,name:'품목',qty:q||1,e:1000,buy:600,sell:800,disc:'',eta:''},x||{}); };
    switchPage('estimate',true); 1`); await W(300);
  const set=x=>T(`_qCurId='v1'; _qRows=[]; _qCart=[${x}]; renderQCart(); 1`), go=async()=>{ await pg.click('#qSmcEtaBtn'); await pg.waitForFunction(()=>{const b=document.getElementById('qSmcEtaBtn');return b&&!b.disabled;}); await W(100); }, stock=n=>T(`(invList().find(function(i){return i.name==='${n}';})||{qty:0}).qty`);
  const base=await T(`JSON.stringify(['MHZ2-20D','MXS6-30','CXSJL10-30'].map(function(n){return (invList().find(function(i){return i.name===n;})||{}).qty;}))`); console.log('  기본 재고',base);
  const [mh,mx,cx]=JSON.parse(base);
  await set(`RW_('KQ2L06-00A',10000),RW_('KQ2T06-00A',100),RW_('ISG190-030',2),RW_('MHZ2-20D',2),RW_('CDC-12',4),RW_('MXS6-30',${mx+92}),RW_('MXS6-30',5),RW_('CXSJL10-30',${cx+20},{eta:'1주'})`);
  ok((await hint()).join('')===''&&!calls.length,'누르기 전에는 표시 없음'); await go(); let e=await eta(), h=await hint();
  ok(e[0]==='2~4주 예상'&&h[0]==='SMC 7,971개까지','모자라면 SMC 에 몇 개까지 있는지',[e[0],h[0]]); ok(e[1]==='3~5일'&&h[1]===''&&e[2]==='2~4주 예상'&&h[2]==='','여유·없음은 그대로',[e,h]);
  ok(e[3]==='충해전기 재고'&&h[3]==='${}'.replace('${}',mh+'개 있음빼기'),'충해전기 재고',[e[3],h[3]]); ok(e[4]==='충해전기 재고'&&h[4]==='6개 있음빼기','타사 품번도 충해전기 재고면 표시',[e[4],h[4]]);
  ok(e[5]==='3~5일'&&/충해전기 \d+개빼기\|SMC 92개까지/.test(h[5]),'두 재고를 합쳐 되면 3~5일',[e[5],h[5]]); ok(e[6]==='3~5일'&&!/충해전기/.test(h[6]),'같은 품번 두 줄이면 앞줄이 먼저 쓴다',[e[6],h[6]]);
  ok(e[7]==='1주'&&/조회 2~4주 예상\|충해전기 \d+개빼기\|SMC 3개까지/.test(h[7]),'적힌 납기는 그대로',[e[7],h[7]]);
  ok(calls.length<=6&&calls.every(c=>c.length<=100)&&!calls.flat().some(x=>x.pn==='CDC-12'),'조회 횟수',calls.map(c=>c.length)); let b=await bar(); ok(/충해전기 재고 2줄/.test(b)&&/KQ2L06-00A 10,000개 중 7,971개/.test(b),'위 띠',b);
  ok(await stock('MHZ2-20D')===mh&&await T('invUseLog.length')===0,'조회·견적만으로는 재고가 줄지 않는다'); if(shots) await pg.screenshot({path:path.join(shots,'r379_quote.png')});
  ok(await pg.evaluate(()=>[...document.querySelectorAll('.qc-etah div')].every(d=>d.scrollWidth<=d.closest('td').clientWidth)),'칸 안에 들어간다');
  const row=i=>pg.locator('#qCart tbody tr').nth(i), cfm=()=>pg.click('#cfmOk');
  // 빼기
  await row(4).locator('text=빼기').click(); await W(200); ok(await pg.inputValue('#qInvTakeN')==='4'&&/화성 재고 6개/.test(await pg.innerText('#confirmOverlay')),'견적 수량이 미리 적힘'); if(shots) await pg.screenshot({path:path.join(shots,'r379_take.png')});
  await pg.click('#cfmCancel'); ok(await stock('CDC-12')===6,'닫으면 그대로'); await row(4).locator('text=빼기').click(); await pg.fill('#qInvTakeN','9'); await cfm(); ok(await stock('CDC-12')===6&&/6개입니다/.test(await T('__MSG.join()')),'재고보다 많이는 못 뺀다');
  await row(4).locator('text=빼기').click(); await cfm(); await W(100); h=await hint(); let L=await T('JSON.stringify(invUseLog)'); L=JSON.parse(L);
  ok(await stock('CDC-12')===2&&L.length===1&&L[0].qty===4&&L[0].region==='화성'&&L[0].itemId==='c1'&&L[0].vname==='가나다정밀(주)'&&await T('__SV')===1,'재고가 줄고 입출고 기록이 남는다',L); ok(/재고 4개 뺌 \d\d-\d\d\|빼기 취소$/.test(h[4])&&(await eta())[4]==='충해전기 재고','뺀 줄 표시, 또 빼기 단추는 없음',h[4]);
  await T(`if(!document.getElementById("invLogList")){ var d=document.createElement("div"); d.id="invLogList"; document.body.appendChild(d); } renderInvLogPage(); 1`); ok(/견적 · 가나다정밀/.test(await T(`document.getElementById('invLogList').innerHTML`)),'입출고 내역에 업체');
  await T(`_qCart.push(Object.assign({},_qCart[4])); renderQCart(); 1`); h=await hint(); ok(!/뺌/.test(h[8])&&/충해전기 2개/.test(h[8]),'줄을 복사해도 뺀 것으로 세지 않는다',h[8]); await row(8).locator('text=빼기').click(); ok(/4개를 뺀 기록/.test(await pg.innerText('#confirmOverlay')),'같은 업체 기록을 알려 준다'); await pg.click('#cfmCancel');
  await row(4).locator('text=빼기 취소').click(); await cfm(); await W(100); ok(await stock('CDC-12')===6&&await T('invUseLog.length')===0&&/^6개 있음/.test((await hint())[4]),'취소하면 돌아온다',await hint());
  // 기본 목록 품번
  await row(3).locator('text=빼기').click(); await cfm(); await W(100); ok(await stock('MHZ2-20D')===mh-2&&await T(`invAdjust['MHZ2-20D']`)===mh-2,'기본 목록 품번도 빠진다');
  // 수량 바꾸기
  const q=row(4).locator('.qCartQtyInput'); await q.fill('20'); await q.press('Tab'); await W(1500); ok((await eta())[4]===''&&/충해전기 6개빼기/.test((await hint())[4]),'수량이 재고보다 많아지면 문구가 빠진다',[await eta(),await hint()]); await row(4).locator('.qCartQtyInput').fill('3'); await pg.keyboard.press('Tab'); await W(1500); ok((await eta())[4]==='충해전기 재고','줄이면 다시',await eta());
  const p=await T(`(function(){ var d=_qBuildPdfDoc({}); return JSON.stringify(d&&d.content||d); })()`); ok(/충해전기 재고/.test(p)&&!/7,971|빼기/.test(p),'견적서에는 납기 문구만');
  mode='err'; await set(`RW_('CDC-12',1),RW_('KQ2T06-00A',1)`); await go(); ok((await eta()).join()==='충해전기 재고,'&&/조회하지 못했습니다/.test(await bar()),'SMC 조회가 안 돼도 충해전기 재고는 표시',[await eta(),await bar()]);
  ok(errs.length===0,'스크립트 오류 없음',errs); await br.close(); fs.unlinkSync(tmp); console.log(pass+'/'+(pass+fail)); process.exit(fail?1:0);
})();
