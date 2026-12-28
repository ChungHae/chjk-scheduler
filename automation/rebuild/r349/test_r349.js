// r349 테스트 — 업체동향 회계 건강성.  사용: node test_r349.js <index.html(__T 주입본, 절대경로)> [라벨] [그림 폴더]
const { chromium } = require('playwright'); const FILE=process.argv[2], LABEL=process.argv[3]||'?', SHOT=process.argv[4]||'';
let pass=0, fail=0; const ok=(c,n,e)=>{ c?pass++:fail++; console.log((c?'  ok ':'FAIL ')+n+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const b=await chromium.launch({}); const pg=await (await b.newContext({ timezoneId:'Asia/Seoul', viewport:{width:1600,height:950} })).newPage(); pg.setDefaultTimeout(4000);
  await pg.route(/^https?:\/\//, r=>r.abort()); const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200))); pg.on('dialog',d=>d.accept());
  await pg.clock.setFixedTime(new Date('2026-12-28T03:00:00Z')); await pg.goto('file://'+FILE); await pg.waitForTimeout(2000);
  const T=c=>pg.evaluate(x=>window.__T(x),c);
  await pg.evaluate(()=>{ const g=document.getElementById('authGate'); if(g) g.style.display='none'; });
  await T(`_authUser={id:'chjk',name:'김재성',role:'admin'}; debouncedFbSave=function(){}; doFbSave=function(){}; saveAll=function(){}; _fbDbUrl='https://stub'; _fxLoaded=true; _fxEnsureData=function(){return Promise.resolve();}; members=[]; clientOwner={m:{},a:{}}; quoteSaved=[]; fxOpenings={}; fxAdjusts=[]; fxExcluded=[]; fxTerms={}; fxPurchInv=[]; fxDeposits=[]; window.__REQ=[]; window.__MSG=[]; showInfoModal=function(t,m){ window.__MSG.push(t+': '+m); };
    _fbFetch=async function(u,o){ if(o) window.__REQ.push([o.method,u,o.body]); return {ok:!window.__BAD,status:401,json:async function(){return {};}}; };
    (function(){ var V=['튼튼기계','적자전자','잠식산업','의견거절테크','지점상사','공시없음','오래된자료','못읽음'], F=[
      {kind:'biz',match:'biz',op:'적정',rcp:'20260320000001',filed:'2026-03-20',y:[{y:2025,rev:50e8,op:6e8,ni:5e8,as:100e8,li:30e8,eq:70e8,cp:5e8,ca:50e8,cl:20e8},{y:2024,rev:45e8,op:5e8}],q:{y:2026,t:'3분기',m:9,rev:40e8,op:4e8,as:110e8,li:35e8,eq:75e8,ca:50e8,cl:20e8}},
      {kind:'audit',match:'biz',op:'적정',filed:'2026-04-10',rcp:'20260410000001',y:[{y:2025,rev:30e8,op:-2e8,ni:-3e8,as:50e8,li:30e8,eq:20e8,cp:5e8,ca:20e8,cl:10e8},{y:2024,rev:32e8,op:-1e8,ni:-1e8,as:50e8,li:28e8,eq:22e8}]},
      {kind:'audit',match:'biz',op:'적정',filed:'2026-12-20',y:[{y:2025,rev:10e8,op:1e8,as:20e8,li:30e8,eq:-10e8}]},
      {kind:'audit',match:'biz',op:'의견거절',gc:true,filed:'2026-04-10',err:'read'},
      {kind:'audit',match:'name',cn:'지점상사',op:'적정',filed:'2026-04-10',y:[{y:2025,rev:10e8,op:-1e8,as:20e8,li:30e8,eq:-10e8}]}, null,
      {kind:'audit',match:'biz',op:'적정',filed:'2024-04-10',y:[{y:2023,rev:10e8,op:1e8,as:20e8,li:5e8,eq:15e8}]},
      {kind:'audit',match:'biz',op:'적정',filed:'2026-04-10',err:'read',rcp:'20260410000002'} ];
      fxSalesInv=[]; _td.news={ _fin:{at:Date.now(),n:8,hit:7} };
      V.forEach(function(v,i){ var bz='10'+i+'-00-0000'+i; fxSalesInv.push({ id:'s'+i, biz:'서울', vendor:'(주)'+v, vbiz:bz, date:_tdAgo(9), supply:1e6, tax:1e5, total:1.1e6 }); fxSalesInv.push({ id:'o'+i, biz:'서울', vendor:'(주)'+v, vbiz:bz, date:_tdAgo(40), supply:1e6, tax:1e5, total:1.1e6 }); if(F[i]){ F[i].vbiz=bz.replace(/-/g,''); F[i].at=Date.now(); _td.news['k'+i]={ name:v, fin:F[i] }; } });
      fxSalesInv.push({ id:'x', biz:'화성', vendor:'튼튼기계', vbiz:'999-99-99999', date:_tdAgo(9), supply:1e6, tax:1e5, total:1.1e6 });
      _fxCacheBump++; _td.cache=null; _td.nidx=null; switchPage('trend',true); })(); 'ok'`);
  await pg.waitForTimeout(300);
  const G=async()=>Object.fromEntries((await T(`_tdAll().map(function(r){ return [r.name+(r.rgn==='화성'?'#':''),[r.fin.g,r.st,r.fin.why.join('/'),r.fin.lab,!!r.fin.old,r.prev]]; })`)).map(x=>[x[0].replace('(주)',''),x[1]]));
  let g=await G();
  ok(g['튼튼기계'][0]==='양호'&&g['튼튼기계'][3]==='26년 3분기','양호 · 올해 분기까지',g['튼튼기계']); ok(g['적자전자'][0]==='주의'&&g['적자전자'][2]==='2년 연속 영업손실','2년 연속 영업손실 → 주의',g['적자전자']);
  ok(g['잠식산업'][0]==='위험'&&g['잠식산업'][1]==='주의'&&g['잠식산업'][5]==='안정','자본잠식 → 위험, 상태에도 반영(공시 전 날짜에는 반영 안 함)',g['잠식산업']);
  ok(g['의견거절테크'][0]==='위험'&&/의견거절/.test(g['의견거절테크'][2]),'숫자를 못 읽어도 의견거절이면 위험',g['의견거절테크']);
  ok(g['지점상사'][1]==='안정'&&g['지점상사'][0]==='확인 필요','이름만 같은 자료는 상태에 넣지 않는다',g['지점상사']); ok(g['튼튼기계#'][0]==='자료 없음','같은 이름·다른 사업자번호에는 붙지 않는다',g['튼튼기계#']);
  ok(g['공시없음'][0]==='자료 없음'&&g['못읽음'][0]==='확인 필요'&&g['오래된자료'][4]===true&&!g['적자전자'][4],'자료 없음 · 확인 필요 · 갱신 필요',g);
  ok(await pg.$eval('#pageTrend thead th',e=>e.innerText)==='회계 건강성','표의 첫 칸이 회계 건강성');
  if(SHOT) await pg.screenshot({path:SHOT+'/fin_list.png'});
  await pg.click('#pageTrend thead th:first-child'); ok(/위험/.test(await pg.$eval('#pageTrend tr.td-row td',e=>e.innerText)),'눌러서 위험한 곳부터'); await T(`tdSort('fin');tdSort('fin')`);
  await pg.selectOption('#tdFh','old'); ok(await pg.$$eval('#pageTrend tr.td-row',a=>a.length)===1,'갱신 필요만 보기'); await pg.selectOption('#tdFh','');
  await pg.click('#pageTrend tr.td-row:has-text("적자전자")'); const tx=await pg.$eval('.td-fin',e=>e.innerText); ok(/-2.00억/.test(tx)&&/150%/.test(tx)&&/200%/.test(tx)&&/공시일 2026-04-10/.test(tx)&&await pg.$('.td-fin a[href*="rcpNo=20260410000001"]')!==null,'펼치면 연도별 재무 · 원문 링크',tx);
  if(SHOT) await pg.screenshot({path:SHOT+'/fin_detail.png',fullPage:true});
  await pg.click('#pageTrend tr.td-row:has-text("공시없음")'); await pg.click('.td-fin button'); await pg.fill('#tdF_rev0','1,200'); await pg.fill('#tdF_op0','-50.5'); await pg.fill('#tdF_as0','1000'); await pg.fill('#tdF_li0','900'); await pg.fill('#tdF_grade','ccc'); await pg.fill('#tdF_src','<b>제출</b>');
  if(SHOT) await pg.screenshot({path:SHOT+'/fin_input.png'});
  await T(`window.__BAD=true`); await pg.click('#tdF_go'); await pg.waitForTimeout(80); ok(await T(`window.__MSG.pop()`).then(s=>/저장 실패/.test(s))&&(await G())['공시없음'][0]==='자료 없음','저장이 막히면 알린다');
  await T(`window.__BAD=false; window.__REQ=[]`); await pg.click('#tdF_go'); await pg.waitForTimeout(80); g=await G(); const rq=await T(`window.__REQ`), bd=JSON.parse(rq[1][2]);
  ok(rq.length===2&&/_trend\/v\w+\/name\.json$/.test(rq[0][1])&&/_trend\/v\w+\/finm\.json$/.test(rq[1][1])&&bd.y[0].rev===12e8&&bd.y[0].op===-5050e4&&bd.y[0].eq===1e8&&bd.vbiz==='1050000005','직접 넣기: 정한 자리에만 저장',rq);
  ok(g['공시없음'][0]==='위험'&&/신용등급 CCC/.test(g['공시없음'][2])&&/부채비율 900%/.test(g['공시없음'][2])&&!(await pg.$('.td-fin b b')),'직접 넣은 자료로 판정',g['공시없음']);
  await T(`tdFinOpen(_td.open)`); await pg.fill('#tdF_rev0','십억'); await pg.click('#tdF_go'); ok(await T(`window.__MSG.pop()`).then(s=>/매출액/.test(s)),'숫자가 아니면 알린다'); await pg.click('#tdFinOverlay button:has-text("지우기")'); await pg.waitForTimeout(80); ok((await G())['공시없음'][0]==='자료 없음','지우면 자료 없음으로');
  await T(`_td.news.k1.finm={src:'manual',y:[{y:2024,rev:1,op:1,as:2,li:1,eq:1}],at:Date.now()}; _td.cache=null; _td.nidx=null`); ok((await G())['적자전자'][0]==='주의','직접 넣은 것이 더 오래됐으면 DART 를 쓴다');
  ok(/매주 월요일/.test(await T(`_tdFinMeta()`))&&/2주 넘게/.test(await T(`_td.news._fin.at-=20*864e5, _tdFinMeta()`)),'마지막 확인일 · 2주 넘으면 알림'); ok(await T(`tdSet('view','news'); _tdNewsIdx().all.length`)===0,'재무 자료가 소식 목록에 섞이지 않는다');
  await T(`_td.open=''; tdSet('view','list')`); await pg.setViewportSize({width:390,height:800}); await pg.waitForTimeout(100); ok(await pg.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0,'휴대폰 폭에서 안 넘친다');
  ok(!errs.length,'pageerror 없음',errs); console.log(`[${LABEL}] ${pass}/${pass+fail}`); await b.close(); process.exit(fail?1:0);
})();
