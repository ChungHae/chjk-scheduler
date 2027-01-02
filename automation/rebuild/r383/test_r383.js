// r383 테스트 — LOT품 (가짜 DB). 사용: node test_r383.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r383.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(), pg=await (await br.newContext({viewport:{width:1600,height:800}})).newPage(); pg.setDefaultTimeout(4000);
  const errs=[]; pg.on('pageerror',e=>errs.push(String(e))); await pg.route(/^https?:\/\//,r=>r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(1200); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), W=ms=>pg.waitForTimeout(ms), shot=n=>shots&&pg.screenshot({path:path.join(shots,n)});
  await T(`_authUser={id:'김재성',name:'김재성',role:'admin'}; _fbDbUrl='https://x.test'; saveAll=function(){ window.__SV=(window.__SV||0)+1; }; debouncedFbSave=function(){}; doFbSave=function(){}; window.__MSG=[]; showInfoModal=function(t,m){ __MSG.push(t+' '+m); };
    quoteVendors=[{id:'v1',name:'가나다정밀(주)'}]; _qRows=[{spec:'ZS-46-5L-X240',e:3000,buy:3000,sell:3750}]; _qAllReady=true; _qAllIdx={}; priceMakers=[{id:'pmS',name:'SMC',count:4},{id:'pmX',name:'기타',count:1}];
    window.__DB={pmS:[{spec:'D-M9BL',ega:20000},{spec:'TU0604B-20',ega:100,qr:'1~9'},{spec:'TU0604B-20',ega:90,qr:'10~'},{spec:'VQ7-6',ega:5000,st:'차단품'}],pmX:[{spec:'X-1',ega:10}]}; window.__FAIL=false;
    _priceBlobGet=async function(id){ return JSON.parse(JSON.stringify(__DB[id]||null)); }; _priceBlobPut=async function(id,r){ if(__FAIL) throw new Error('끊김'); __DB[id]=JSON.parse(JSON.stringify(r)); }; window.__LED=[]; _qLedgerSaveMerged=async function(v,b,c){ __LED=JSON.parse(JSON.stringify(c)); return c; };
    window.RW_=function(s,x){ return Object.assign({vid:'v1',vname:'가나다정밀(주)',spec:s,name:'품목',qty:1,e:null,buy:null,sell:null,disc:'',eta:''},x||{}); };
    switchPage('estimate',true); _qCurId='v1'; _qCart=[RW_('ZS-46-5L-X240',{qty:1320,e:2640,buy:2640,sell:3110}),RW_('D-M9BL',{e:20000,buy:14000,sell:16000}),RW_('D-M9BL',{qty:50,e:20000,buy:14000,sell:16000})]; _ensurePriceSyncMap(true).then(function(){renderQCart();}); 1`); await W(300);
  const row=i=>T(`(function(c){return [c.qty,c.e,c.buy,c.sell];})(_qCart[${i}])`), J=x=>JSON.stringify(x), chip=i=>pg.locator('#qCart .qcart-tbl tbody tr').nth(i).locator('.qc-lot');
  ok(await pg.locator('.qc-lot').count()===0,'LOT품이 없으면 표시도 없다');
  await pg.locator('#qCart input[data-mf=spec]').first().click({button:'right'}); await W(100); await pg.locator('text=LOT품으로 등록 >> visible=true').click(); await W(500);
  ok(await pg.locator('#lotOverlay b:text-is("ZS-46-5L-X240")').count()===1 && await pg.inputValue('#lotOverlay select')==='pmS','오른쪽 클릭으로 열고 메이커를 고른다');
  const cell=(r,c)=>pg.locator('#lotOverlay tbody tr').nth(r).locator('input').nth(c);
  ok(await cell(0,2).inputValue()==='2,640','견적의 지금 가격이 첫 줄에');
  await pg.click('#lotOverlay .p'); ok(/시작 수량이 빈/.test(await pg.innerText('.lot-m')),'시작 수량이 비면 안내');
  const put=async(a)=>{ for(let r=0;r<a.length;r++) for(let c=0;c<3;c++) await cell(r,c).fill(String(a[r][c])); };
  await put([[1,3500,3500],[1000,2640,2640],[1000,2400,'']]); await pg.click('#lotOverlay .p'); ok(/두 번/.test(await pg.innerText('.lot-m')),'같은 시작 수량이면 안내');
  await put([[1,3500,3500],[1000,2640,2640],[5000,2400,'']]); ok(await pg.innerText('#lotTo1')==='4,999'&&await pg.innerText('#lotTo2')==='그 이상','끝 수량 자동'); await shot('r383_edit.png');
  await T(`__FAIL=true;1`); await pg.click('#lotOverlay .p'); await W(200); ok(/저장하지 못했습니다/.test(await pg.innerText('.lot-m'))&&await cell(2,0).inputValue()==='5,000','저장 실패해도 적은 값이 남는다'); await T(`__FAIL=false;1`);
  await pg.click('#lotOverlay .p'); await W(400); const db=()=>T(`__DB.pmS`); let d=await db();
  ok(J(d.filter(r=>r.spec==='ZS-46-5L-X240').map(r=>[r.st,r.qr,r.ega,r.buy||0]))===J([['LOT품','1~999',3500,3500],['LOT품','1000~4999',2640,2640],['LOT품','5000~',2400,0]])&&d.length===7,'가격표에 구간별로 저장, 다른 줄 그대로',d);
  ok(J(await row(0))===J([1320,2640,2640,3110])&&/LOT품\s*1,000~4,999개/.test(await chip(0).innerText()),'같은 가격이면 판매가를 건드리지 않고 LOT품 표시',[await row(0),await chip(0).innerText()]); await shot('r383_quote.png');
  const real=async(i)=>{ await T(`window.__KEEP=_qCart; _qCart=[_qCart[${i}]]; _qCart[0].mk='SMC'; renderQCart();1`); const t=await pg.innerText('#qCart'); await T(`delete _qCart[0].mk; _qCart=__KEEP; renderQCart();1`); return /실 마진/.test(t); };
  const rr=[await real(0),await real(1)]; ok(J(rr)==='[false,true]','LOT품에는 대성 DC 35% 실 마진을 계산하지 않는다',rr);
  const qty=async(i,v)=>{ const q=pg.locator('#qCart .qCartQtyInput').nth(i); await q.fill(String(v)); await q.press('Tab'); await W(120); };
  await qty(0,500); ok(J(await row(0))===J([500,3500,3500,4130]),'수량 500 → 1구간 가격, 마진율 15.1% 유지',await row(0));
  await T(`qCartField(0,'sell','4000');1`); await qty(0,600); ok(J(await row(0))===J([600,3500,3500,4000]),'같은 구간 안에서는 직접 고친 가격 유지',await row(0));
  await qty(0,6000); ok(J((await row(0)).slice(0,3))===J([6000,2400,2400]),'구매가를 비운 구간: E가에 DC율 적용',await row(0));
  await T(`_qRows=[{spec:'ZS-46-5L-X240',e:3000,buy:3000,sell:3750,vid:'v1'}]; _qgObk=null; _qCart.push(RW_('')); renderQCart(); 1`); const sp=pg.locator('#qCart input[data-mf=spec]').nth(3); await sp.fill('zs-46-5l-x240'); await sp.press('Tab'); await W(200);
  ok(J(await row(3))===J([1,3500,3500,4380]),'새 줄: 1개 구간 가격, 원장 마진율 20% (윗줄 복사 안 함)',await row(3)); ok((await row(0))[1]===2400,'윗줄은 그대로');
  await T(`qCartField(3,'buy','3600');1`); await W(700); ok((await row(0))[2]===2400&&!(await pg.locator('#confirmOverlay').isVisible().catch(()=>false)),'같은 규격 맞추기를 묻지 않는다');
  await T(`qCartField(1,'buy','15000');1`); await W(100); ok(await pg.locator('#confirmOverlay').isVisible(),'일반 품번은 예전처럼 묻는다'); await T(`document.getElementById('confirmOverlay').style.display='none';1`);
  await T(`_qFlushLedgerFromCart()`); await W(100); const led=await T(`__LED`); ok(led.find(r=>r.spec==='ZS-46-5L-X240').buy===3000&&led.some(r=>r.spec==='D-M9BL'),'원장에는 LOT품 가격을 덮어쓰지 않는다',led);
  // 구간 판매가
  await T(`_qCart=[RW_('ZS-46-5L-X240',{qty:1320,e:2640,buy:2640,sell:3110}),RW_('ZS-46-5L-X240',{qty:1})]; renderQCart(); lotEdit(0)`); await W(400); await cell(0,3).fill('4200'); await cell(1,3).fill('3100'); await shot('r383_edit.png'); await pg.click('#lotOverlay .p'); await W(300);
  ok((await row(0))[3]===3100&&(await row(1))[3]===4200,'구간 판매가: 저장하면 견적 판매가에',[await row(0),await row(1)]); await qty(0,100); ok(J(await row(0))===J([100,3500,3500,4200]),'구간이 바뀌면 그 구간 판매가로',await row(0));
  await qty(0,7000); ok(J(await row(0))===J([7000,2400,2400,2890]),'판매가를 비운 구간은 직전 마진율 유지',await row(0)); d=await db(); ok(d.filter(r=>r.extra&&r.extra['LOT 판매가']).length===2&&d.filter(r=>r.spec==='ZS-46-5L-X240').length===3,'가격표에 구간 판매가 저장',d);
  // 최소 수량
  await chip(0).click(); await W(300); ok(await cell(1,0).inputValue()==='1,000','표시를 누르면 저장한 구간이 나온다'); await pg.locator('#lotOverlay .x').first().click(); await pg.click('#lotOverlay .p'); await W(300);
  await qty(0,10); ok(/최소 1,000개부터/.test(await chip(0).innerText()),'첫 구간보다 적으면 최소 수량 안내',await chip(0).innerText());
  // 불러온 견적은 그대로
  await T(`_qCart=[RW_('ZS-46-5L-X240',{qty:2000,e:9999,buy:9999,sell:12000}),RW_('TU0604B-20',{qty:5})]; renderQCart();1`); ok((await row(0))[1]===9999&&await chip(1).count()===0,'저장된 견적 가격은 저절로 바뀌지 않고, 일반 수량범위 품번은 LOT 표시 없음');
  // 가격 모름 + 해제
  await T(`lotEdit(1)`); await W(300); ok(await cell(1,0).inputValue()==='10','이미 있는 수량범위를 불러온다'); await pg.click('#lotOverlay .p'); await W(300); ok(await chip(1).count()===1,'그대로 LOT품으로 바꾼다');
  await chip(1).click(); await W(300); await pg.click('text=LOT품 해제'); await W(300); d=await db(); ok(await chip(1).count()===0&&J(d.filter(r=>r.spec==='TU0604B-20'))===J([{spec:'TU0604B-20',ega:100,qr:'1~9'},{spec:'TU0604B-20',ega:90,qr:'10~'}]),'해제하면 원래 줄로',d);
  await T(`_qCart=[RW_('KQL03-34-X69')]; renderQCart(); lotEdit(0)`); await W(400); await pg.click('#lotOverlay .p'); await W(300); ok(/구간 가격 입력/.test(await chip(0).innerText()),'가격을 몰라도 LOT품 표시');
  // 가격확인 화면, 다른 메이커
  await T(`qSetSubTab('price'); priceSelectMaker('pmS'); 1`); await W(200); await pg.fill('#priceSpec','ZS-46'); await W(200); ok(await pg.locator('#priceResult .pc-st-txt[data-sp]').count()===2&&/1000~4999/.test(await pg.innerText('#priceResult')),'가격확인: LOT품·수량범위'); await shot('r383_price.png');
  await pg.fill('#priceSpec','X-1'); await T(`priceSelectMaker('pmX');1`); await W(150); await pg.fill('#priceSpec','X-1'); await pg.click('button[aria-label="LOT품 구간 가격"]'); await W(300); await put([[1,10,9],[100,8,7]]); await pg.click('#lotOverlay .p'); await W(300);
  ok(await T(`priceMakers[1].lot===1 && !!_lotMap['X-1'] && _lotMap['X-1'].tiers.length===2`)&&/100~/.test(await pg.innerText('#priceResult')),'다른 메이커도 되고 화면이 바로 바뀐다');
  ok(errs.length===0,'스크립트 오류 없음',errs); await br.close(); fs.unlinkSync(tmp); console.log(pass+'/'+(pass+fail)); process.exit(fail?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
