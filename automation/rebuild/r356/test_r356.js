// r356 테스트 — SMC (대성) · 선택 버튼 너비 · CDC 하위 카테고리 줄 · CDC 자료 누적 저장. 가짜 서버·가짜 저장소. 사용: node test_r356.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), SH=process.argv[3]; let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r356.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  let calls=[];
  await pg.route(/^https?:\/\//, r=>{ const u=r.request().url(); if(!u.startsWith('https://w.test/cdc/')) return r.abort();
    const p=u.slice(19), b=JSON.parse(r.request().postData()||'{}'); calls.push({p,b}); const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
    if(p==='purchases'){ const z=b.to.replace(/-/g,'/'); return J({ok:true,rows:[{pn:'NEW '+b.from,specDate:z,taxDate:z,qty:1,price:10,amt:10,vat:1}]}); }
    if(p==='orders') return J({ok:true,orders:[]}); if(p==='confirmed') return J({ok:true,orders:[]});
    return r.fulfill({status:404,contentType:'application/json',body:'{"ok":false,"error":"not found"}'}); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _cdcCfg={id:'ch',pw:'pw',url:'https://w.test',key:'K'}; window.__db={}; window.__puts=[];
    _fbFetch=async function(u,o){ var k=String(u).replace(/^.*?_cdc\\//,'cdc/'); if(o&&o.method==='PUT'){ window.__db[k]=JSON.parse(o.body); window.__puts.push(k); return {ok:true,json:async function(){return null;}}; } return {ok:true,json:async function(){ return window.__db[k]===undefined?null:JSON.parse(JSON.stringify(window.__db[k])); }}; }; 1`);
  // ── 발주: SMC (대성) · 선택 버튼 ──
  await T(`members=[{id:'m1',name:'김재성',group:'화성'}]; saveAll=function(){}; _qPriceIdx={}; _dsCall=async function(p,b){ return {ok:true,ver:4,items:b.items.map(function(i){ return {pn:i.pn,found:true,code:'S-'+i.pn,price:100,stock:{}}; })}; };
    _qsBlobGet=async function(){ return [{spec:'SY5120',qty:2,e:100,buy:60,sell:80}]; }; quoteSaved=[{id:'q1',title:'Q-1',vname:'A',count:1,total:1,savedBy:'김재성',savedAt:Date.now()}]; switchPage('order'); _poNew(); 1`);
  await T(`poLoadQuote('q1')`); await pg.waitForTimeout(600);
  const seg=await pg.evaluate(()=>[...document.querySelectorAll('#pageOrder .po-vseg button')].map(b=>b.textContent.replace(/\s+\d+$/,'').trim()));
  ok(seg[0]==='SMC (대성)','발주처 탭 '+seg.join(' · '));
  const sw=await pg.evaluate(()=>[...document.querySelectorAll('#pageOrder .po-selb')].map(b=>Math.round(b.getBoundingClientRect().width)));
  ok(sw.length===3&&sw.every(w=>w===sw[0]),'선택 버튼 3개 너비 같음 '+sw.join('/'));
  // ── CDC 하위 카테고리 ──
  await T(`switchPage('cdc'); cdcTab('stock'); 1`); await pg.waitForTimeout(200);
  const sub=await pg.evaluate(()=>[...document.querySelectorAll('#pageCdc .cdc-subnav .sub-tab')].map(b=>(b.classList.contains('active')?'*':'')+b.textContent.trim()).join(','));
  ok(sub==='*가격·재고,매입 내역,세금계산서,외상매입금,주문 목록','하위 카테고리 줄 '+sub);
  ok(await pg.evaluate(()=>!document.querySelector('#pageCdc .cdc-seg button')),'툴바 안 탭 버튼 없음');
  if(SH) await pg.screenshot({path:path.join(SH,'r356_cdc.png')});
  // ── 누적 저장 ──
  calls=[]; await T(`cdcTab('purchases'); 1`); await pg.waitForTimeout(700);
  ok(calls.filter(c=>c.p==='purchases').length===1,'처음: 저장본 없으니 CDC에서 받음');
  const k90=await T(`_cdcKst(-90)`); ok(calls[0]&&calls[0].b.from===k90,'처음 받는 기간 90일 '+(calls[0]&&calls[0].b.from));
  ok(await T(`!!window.__db['cdc/purchases.json'] && window.__db['cdc/purchases.json'].rows.length===1`),'받은 자료를 저장소에 저장');
  ok(/받음/.test(await pg.evaluate(()=>document.getElementById('cdcMsg').textContent)),'받음 표시');
  // 다른 사람(새로 연 화면): 저장본이 새것이면 받지 않음
  await T(`var d=window.__db['cdc/purchases.json']; d.rows.push({pn:'OLD',specDate:_cdcKst(-60).replace(/-/g,'/'),qty:5,price:1,amt:5}); _cdc.st={}; _cdc.data={}; 1`);
  calls=[]; await T(`cdcTab('purchases'); 1`); await pg.waitForTimeout(500);
  ok(calls.length===0,'저장본이 3시간 안이면 CDC를 부르지 않음');
  ok(/OLD/.test(await pg.evaluate(()=>document.getElementById('cdcTbl').innerText)),'저장본을 바로 보여 줌');
  ok(/저장본/.test(await pg.evaluate(()=>document.getElementById('cdcMsg').textContent)),'저장본 표시');
  // 3시간 지남 → 최근 30일만, 나머지(OLD)는 남김
  await T(`window.__db['cdc/purchases.json'].at=Date.now()-4*3600000; _cdc.st={}; _cdc.data={}; 1`);
  calls=[]; await T(`cdcTab('purchases'); 1`); await pg.waitForTimeout(800);
  const k30=await T(`_cdcKst(-30)`); ok(calls.length===1&&calls[0].b.from===k30,'3시간 지나면 최근 30일만 다시 받음 '+(calls[0]&&calls[0].b.from));
  const names=await T(`window.__db['cdc/purchases.json'].rows.map(function(r){return r.pn}).join(',')`);
  ok(/OLD/.test(names)&&/NEW /.test(names),'받은 기간 밖 자료는 그대로 쌓임 '+names);
  // 기간 버튼: 거르기만
  calls=[]; await T(`cdcRange('1m'); 1`); await pg.waitForTimeout(300);
  ok(calls.length===0,'기간 버튼은 CDC를 부르지 않음');
  ok(!/OLD/.test(await pg.evaluate(()=>document.getElementById('cdcTbl').innerText)),'1개월로 거르면 60일 전 자료 숨김');
  await T(`cdcRange('3m'); 1`); await pg.waitForTimeout(200);
  ok(/OLD/.test(await pg.evaluate(()=>document.getElementById('cdcTbl').innerText)),'3개월로 넓히면 다시 보임');
  // 새로 받기 버튼
  ok(await pg.evaluate(()=>[...document.querySelectorAll('#pageCdc button')].some(b=>b.textContent.trim()==='새로 받기')),'[새로 받기] 버튼');
  calls=[]; await T(`cdcLoad(); 1`); await pg.waitForTimeout(500); ok(calls.length===1&&calls[0].b.from===await T(`_cdcKst(-90)`),'[새로 받기] = 고른 기간 받기');
  ok(errs.length===0,'페이지 오류 없음 '+errs.join(' / '));
  await br.close(); fs.unlinkSync(tmp);
  console.log(`\n[r356] ${pass}/${pass+fail}`); process.exit(fail?1:0);
})();
