// r396 테스트 — LOT품 수량별 확인 (가짜 DB). 사용: node test_r396.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r396.html'); fs.writeFileSync(tmp,src);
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
  const qty=async(i,v)=>{ const q=pg.locator('#qCart .qCartQtyInput').nth(i); await q.fill(String(v)); await q.press('Tab'); await W(120); };
  const type=async(i,v)=>{ const sp=pg.locator('#qCart input[data-mf=spec]').nth(i); await sp.fill(v); await sp.press('Tab'); };
  const cell=(r,c)=>pg.locator('#lotOverlay tbody tr').nth(r).locator('input').nth(c), lotRows=async s=>(await T(`__DB.pmS`)).filter(r=>r.spec===s);
  const Z='ZS-46-5L-X240', today=await T('_lotToday()');
  // 1) 품번을 넣으면 한 번만 묻는다
  await T(`_qRows=[{spec:'ZS-46-5L-X240',e:3000,buy:3000,sell:3750,vid:'v1'}]; _qgObk=null; 1`);
  await T(`window.__ASK=[]; window.__OLD=false; _mailLoadCfg=async function(){ return {url:'https://w.test',key:'k'}; };
    _lotPost0=async function(m,items){ __ASK.push(items); return items.map(function(x){ var o={pn:x.pn,ok:true,qty:x.qty}; if(!__OLD) o.lot=/X240|X69/.test(x.pn); return o; }); };
    _qCart=[RW_(''),RW_(''),RW_('')]; renderQCart();1`);
  ok(await pg.locator('.qc-lot').count()===0,'처음에는 표시 없음');
  await type(0,Z); await W(1200); ok(await chip(0).count()===1,'품번을 넣으면 LOT품으로 저절로 표시',await T('__ASK'));
  ok(J((await row(0)).slice(1))===J([null,null,null])&&/1개 가격 확인 필요/.test(await chip(0).innerText()),'원장 가격을 그대로 쓰지 않고 가격 확인을 알린다',[await row(0),await chip(0).innerText()]);
  await type(1,'D-M9BL'); await W(1200); ok(await chip(1).count()===0,'일반 품번은 표시 없음'); 
  await qty(0,1320); await qty(1,77); await type(2,'D-M9BL'); await W(1200); let a=await T('__ASK'); ok(a.length===2&&a.every(x=>x.length===1&&x[0].qty===1),'품번마다 한 번만, 수량별로는 묻지 않는다',a);
  // 2) 그 수량만 적고 저장하면 등록
  await shot('need.png'); await T(`qCartField(0,'e','2640');1`); ok(J(await row(0))===J([1320,2640,2640,3300]),'E가를 적으면 기억한 DC율·마진율로 나머지 칸',await row(0)); ok(/저장하면 등록/.test(await chip(0).innerText()),'저장하면 등록된다고 알림',await chip(0).innerText());
  await T(`_lotFlush()`); let d=await lotRows(Z); ok(d.length===1&&d[0].qr==='1320'&&d[0].st==='LOT품'&&d[0].ega===2640&&d[0].buy===2640&&d[0].extra['LOT 확인일']===today&&!d[0].extra['LOT 판매가'],'가격표에 이 수량만 등록',d);
  ok(/1,320개 가격 · /.test(await chip(0).innerText()),'확인일 표시',await chip(0).innerText());
  // 3) 수량이 바뀌면 다시 확인
  await qty(0,500); ok(J((await row(0)).slice(1))===J([null,null,null])&&/500개 가격 확인 필요/.test(await chip(0).innerText()),'다른 수량이면 비우고 확인하게 한다',await row(0));
  await qty(0,1320); ok(J(await row(0))===J([1320,2640,2640,3300]),'확인해 둔 수량으로 돌아오면 가격이 들어온다',await row(0));
  await qty(0,500); await T(`qCartField(0,'e','3500');1`); ok(J(await row(0))===J([500,3500,3500,4380]),'500개 가격',await row(0)); await T(`_lotFlush()`); d=await lotRows(Z); ok(J(d.map(r=>[r.qr,r.ega]).sort())===J([['1320',2640],['500',3500]]),'수량별로 쌓인다',d);
  await T(`qCartField(0,'sell','4000');_lotFlush()`); ok((await lotRows(Z)).length===2&&(await row(0))[3]===4000,'판매가만 고치면 등록 내용은 그대로');
  await T(`qCartField(0,'e','3600');1`); await qty(0,1320); ok((await row(0))[1]===2640,'등록 전 적은 값도 수량이 바뀌면 바뀐다'); await T(`_lotFlush()`); ok((await lotRows(Z)).every(r=>r.ega!==3600),'수량을 바꾸기 전 적은 값은 등록하지 않는다');
  // 저장 실패
  await qty(0,700); await T(`qCartField(0,'e','3300');qCartField(0,'buy','3300');__FAIL=true;_lotFlush()`); ok((await T('__MSG')).some(x=>/등록 실패/.test(x))&&(await row(0))[1]===3300,'등록 실패를 알리고 값은 남는다'); await T(`__FAIL=false;_lotFlush()`); ok((await lotRows(Z)).length===3,'다시 저장하면 등록');
  // 4) 저장된 견적은 그대로
  await T(`_qCart=[RW_('${Z}',{qty:1320,e:9999,buy:9999,sell:12000}),RW_('${Z}',{qty:88,e:8000,buy:8000,sell:9000}),RW_('TU0604B-20',{qty:5})]; renderQCart(); _lotFlush()`); ok(J([await row(0),await row(1)])===J([[1320,9999,9999,12000],[88,8000,8000,9000]])&&(await lotRows(Z)).length===3,'불러온 견적은 가격도 등록 내용도 바꾸지 않는다'); ok(await chip(2).count()===0,'일반 수량범위 품번은 LOT 표시 없음');
  await T(`_lotMark('KQ-OLD'); _qCart.push(RW_('KQL03-34-X69',{qty:3,e:100,buy:90,sell:120})); _lotMark('KQL03-34-X69'); renderQCart();1`); ok(J(await row(3))===J([3,100,90,120])&&await chip(3).count()===1,'불러온 줄은 LOT 표시만 붙는다');
  // 5) 창
  await T(`_qCart=[RW_('${Z}',{qty:3000,e:2500,buy:2500,sell:3000})]; renderQCart(); lotEdit(0)`); await W(400); ok(await cell(0,0).inputValue()==='3,000'&&await cell(0,1).inputValue()==='2,500'&&await pg.locator('#lotOverlay tbody tr').count()===4,'창: 지금 수량이 첫 줄',await cell(0,0).inputValue());
  await cell(0,0).fill('1000~4999'); await cell(0,3).fill('3100'); await shot('edit.png'); await pg.click('#lotOverlay .p'); await W(400); ok(J(await row(0))===J([3000,2500,2500,3100]),'구간으로도 적고 판매가를 쓴다',await row(0));
  await qty(0,1320); ok((await row(0))[1]===2640,'그 수량만의 가격이 구간보다 먼저',await row(0)); await qty(0,2000); ok((await row(0))[3]===3100,'구간 가격',await row(0));
  await T(`lotEdit(0)`); await W(400); const n=await pg.locator('#lotOverlay tbody tr').count(); await pg.click('.lot-add'); await cell(n,0).fill('1320'); await cell(n,1).fill('1'); await pg.click('#lotOverlay .p'); ok(/겹칩니다/.test(await pg.innerText('.lot-m')),'같은 수량 두 번이면 안내'); await cell(n,0).fill('abc'); await pg.click('#lotOverlay .p'); ok(/1320 또는/.test(await pg.innerText('.lot-m')),'수량 형식 안내');
  await pg.click('text=LOT품 해제'); await W(300); ok(await chip(0).count()===0&&!(await lotRows(Z)).some(r=>r.st),'해제'); await T(`_lotMark('${Z}');1`); ok(await chip(0).count()===0,'해제한 품번은 다시 저절로 붙지 않는다');
  // 6) 수동 등록(가격 모름), 옛 서버, E가 조회 글자
  await T(`__OLD=true; _qCart=[RW_('')]; renderQCart();1`); await type(0,'LVQ40-Z11N'); await W(1200); ok(await chip(0).count()===0,'서버가 옛 버전이면 조용히 넘어간다'); await T(`lotEdit(0)`); await W(400); await pg.click('#lotOverlay .p'); await W(300); ok(/가격 확인 필요/.test(await chip(0).innerText()),'직접 등록, 가격은 비워 둬도 된다');
  await T(`qCartField(0,'buy','700');_lotFlush()`); d=await lotRows('LVQ40-Z11N'); ok(d.length===1&&d[0].buy===700&&d[0].qr==='1','빈 등록 줄이 그 수량 가격으로 바뀐다',d);
  // 7) 일반 품번 영향 없음
  await T(`_qCart=[RW_('D-M9BL',{e:20000,buy:14000,sell:16000}),RW_('${'KQL03-34-X69'}',{qty:2,e:10,buy:9,sell:12})]; renderQCart(); _qFlushLedgerFromCart()`); const led=await T('__LED'); ok(led.some(r=>r.spec==='D-M9BL')&&!led.some(r=>/X69/.test(r.spec)),'원장에는 일반 품번만',led);
  ok(errs.length===0,'스크립트 오류 없음',errs); await br.close(); fs.unlinkSync(tmp); console.log(pass+'/'+(pass+fail)); process.exit(fail?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
