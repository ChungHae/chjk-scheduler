// r346 테스트 — 업체동향 보강.  사용: node test_r346.js <index.html(__T 주입본, 절대경로)> [라벨] [그림 폴더]
const { chromium } = require('playwright');
const FILE=process.argv[2], LABEL=process.argv[3]||'?', SHOT=process.argv[4]||'';
let pass=0, fail=0; const ok=(c,n,e)=>{ c?pass++:fail++; console.log((c?'  ok ':'FAIL ')+n+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const b=await chromium.launch({}); const pg=await (await b.newContext({ timezoneId:'Asia/Seoul', viewport:{width:1600,height:950} })).newPage();
  await pg.route(/^https?:\/\//, r=>r.abort()); const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200))); pg.on('dialog',d=>d.accept());
  pg.setDefaultTimeout(4000);
  await pg.goto('file://'+FILE); await pg.waitForTimeout(2500);
  const T=c=>pg.evaluate(x=>window.__T(x),c);
  await pg.evaluate(()=>{ const g=document.getElementById('authGate'); if(g) g.style.display='none'; });
  await T(`_authUser={id:'chjk',name:'김재성',role:'admin'}; debouncedFbSave=function(){}; doFbSave=function(){}; saveAll=function(){}; _fbDbUrl='https://stub'; _fxLoaded=true; _fxEnsureData=function(){return Promise.resolve();}; members=[{id:'a',name:'김재성'},{id:'b',name:'이영희'}]; clientOwner={m:{},a:{}}; quoteSaved=[]; fxOpenings={}; fxAdjusts=[]; fxExcluded=[]; fxTerms={}; fxPurchInv=[]; window.__PUT=[]; window.__DEL=[]; window.__MSG=[];
    showInfoModal=function(t,m){ window.__MSG.push(t+': '+m); };
    _fbFetch=async function(u,o){ if(o&&o.method==='PUT'){ window.__PUT.push([u,o.body]); return {ok:!window.__BAD,status:401}; } if(o&&o.method==='DELETE'){ window.__DEL.push(u); return {ok:true}; } return {ok:true,json:async function(){return {};}}; }; 'ok'`);
  await T(`(function(){ var D=function(n){ return _tdAgo(n); }, V=[
      ['나빠짐테크','111-11-11111',5e6], ['(주)가나다시험','222-22-22222',8e6], ['안정상사','333-33-33333',3e6], ['오래된미수','444-44-44444',4e6], ['라마바시험 주식회사','555-55-55555',6e6] ];
    fxSalesInv=[]; fxDeposits=[];
    V.forEach(function(v,vi){ for(var k=0;k<14;k++){ var t=v[2]*(vi===1&&k<3?2:1); fxSalesInv.push({ id:'s'+vi+k, biz:'서울', vendor:v[0], vbiz:v[1], date:D(12+k*30), supply:t, tax:t*.1, total:Math.round(t*1.1) }); } });
    var pay=function(vi,from,mul){ for(var k=0;k<14;k++){ if(12+k*30<from) continue; var t=V[vi][2]*(vi===1&&k<3?2:1); fxDeposits.push({ id:'d'+vi+k, biz:'서울', vendor:V[vi][0], vbiz:V[vi][1], date:D(Math.max(1,12+k*30-(mul||10))), amount:Math.round(t*1.1) }); } };
    pay(0,130); pay(1,0); pay(2,0); pay(3,400); pay(4,0);
    fxSalesInv.push({ id:'n1', biz:'서울', vendor:'새거래처', vbiz:'666-66-66666', date:D(5), supply:1e6, tax:1e5, total:1.1e6 });
    _fxCacheBump++; _td.news={}; _td.cache=null; switchPage('trend',true); })()`);
  await pg.waitForTimeout(400);
  // 1) 지난 상태 계산
  const same=await T(`_tdAll().map(function(r){ var x=_fxLedgers(r.rgn).find(function(z){return z.key===r.key;}), p=_tdPast(x,_tdAgo(0)); return [r.name, p.bal===r.bal&&p.over===r.over&&p.st===r.st&&p.score===r.score&&p.s3===r.s3]; })`);
  ok(same.length===6&&same.every(x=>x[1]),'오늘 날짜로 다시 셈하면 지금 상태와 같다',same);
  const st=await T(`_tdAll().map(function(r){ return [r.name,r.prev,r.st,r.chg,r.over]; })`), S=n=>st.find(x=>x[0].indexOf(n)>=0);
  ok(S('나빠짐')[3]>0,'한 달 전보다 나빠진 곳을 찾는다',st); ok(S('안정상사')[3]===0,'변화 없는 곳은 그대로',S('안정상사')); ok(S('새거래처')[1]==='','한 달 전 거래가 없으면 신규',S('새거래처'));
  // 과거 원장 독립 대조: 자료를 그날까지로 자르고 원래 원장 함수로 셈한 값(기일 경과는 due 로 직접)
  const ind=await T(`(function(){ var T=_tdAgo(75), s0=fxSalesInv, d0=fxDeposits, base=_fxLedgers('서울'); var P=base.map(function(x){ var p=_tdPast(x,T); return p&&[p.key,p.bal,p.lastDep]; }).filter(Boolean); fxSalesInv=s0.filter(function(e){return e.date<=T;}); fxDeposits=d0.filter(function(e){return e.date<=T;}); var Q=_fxLedgersOne('서울').map(function(x){ return [x.key,x.bal,x.lastDep]; }); fxSalesInv=s0; fxDeposits=d0; return [P,Q]; })()`);
  ok(JSON.stringify(ind[0].sort())===JSON.stringify(ind[1].sort()),'75일 전 미수 잔액이 원장 함수와 같다',ind);
  const op=await T(`(function(){ var T=_tdAgo(60), x={key:'k',name:'이월',term:'익월말',L:{invs:[{date:_tdAgo(100),total:-300000}],deps:[{date:_tdAgo(90),amount:200000}],adjs:[{date:_tdAgo(80),amount:100000},{date:_tdAgo(70),amount:-50000}],opening:1000000,openDate:_tdAgo(200)}}; var p=_tdPast(x,T); return [p.bal, p.over===Math.round((new Date(T+'T12:00:00')-new Date(_fxDue(_tdAgo(200),'익월말')+'T12:00:00'))/864e5)]; })()`);
  ok(op[0]===550000&&op[1],'기초이월·마이너스 계산서·조정까지 맞다',op);
  // 2) 화면
  const txt=()=>pg.evaluate(()=>document.getElementById('pageTrend').innerText);
  ok(/한 달 전/.test(await txt())&&/나빠진 곳 [1-9]/.test(await txt()),'한 달 전 칸 · 나빠진 곳 단추');
  if(SHOT) await pg.screenshot({path:SHOT+'/list.png'});
  await T(`tdSet('f','worse')`); const w=await pg.$$eval('#pageTrend tr.td-row',a=>a.length); ok(w===st.filter(x=>x[3]>0).length&&w>0,'나빠진 곳만 거르기',w); await T(`tdSet('f','all')`);
  const mc=()=>pg.$$eval('#pageTrend thead th',a=>a.findIndex(t=>/최근 3개월 매출/.test(t.innerText)));   // r349 에서 칸이 늘어 제목으로 찾는다
  const col=async n=>pg.$$eval('#pageTrend tr.td-row',(a,n)=>a.map(r=>+r.children[n].innerText.replace(/[^\d-]/g,'')||0),n), so=(a,s)=>a.every((v,i)=>!i||s*(v-a[i-1])>=0);
  await pg.click('#pageTrend th.td-s:has-text("최근 3개월 매출")'); ok(so(await col(await mc()),-1),'매출 칸 제목 → 큰 순'); await pg.click('#pageTrend th.td-s:has-text("최근 3개월 매출")'); ok(so(await col(await mc()),1),'한 번 더 → 작은 순'); await pg.click('#pageTrend th.td-s:has-text("최근 3개월 매출")'); ok(await T(`_td.sk`)==='','세 번째는 원래 차례');
  await pg.click('#pageTrend tr.td-row:has-text("나빠짐테크")'); await pg.waitForTimeout(100);
  ok(await pg.$$eval('.td-flow tr:first-child td',a=>a.length)===7,'6개월 상태 표');
  await pg.selectOption('#tdOwnerSel','이영희'); ok(await T(`clientOwner.m['나빠짐테크'].who+'/'+_tdAll().find(function(r){return r.name==='나빠짐테크';}).who`)==='이영희/이영희','담당 지정이 바로 반영');
  if(SHOT) await pg.screenshot({path:SHOT+'/detail.png',fullPage:true});
  await T(`_authUser.role='staff'; _authUser.name='이영희'; _td.cache=null; renderTrendPage()`); const adm=await T(`_isAdmin()`); ok(adm||!(await pg.$('#tdOwnerSel')),'관리자가 아니면 담당 고르기 없음'); await T(`_authUser.role='admin'; _authUser.name='김재성'; tdSet('q','')`); await pg.waitForTimeout(250);
  // 3) 소식 넣기
  await T(`tdSet('view','news')`); await pg.click('#pageTrend button:has-text("소식 한꺼번에 넣기")');
  const ym=await T(`_tdImp.ym`), mo=+ym.slice(5);
  const md=['| 거래처 | 판정 | 근거 | 출처 |','|---|---|---|---|',`| 라마바시험 (코스닥 000002) | **주의** | ${mo}/3 공시, ${mo}/5 「관리종목 지정우려」 | [뉴스](https://ex.com/a?x=1) · [둘](https://ex.com/b) |`,`| 가나다시험 GNDT (코스닥 000001) | **좋음** | 흑자전환 <b>x</b> | [기사](https://ex.com/c) |`,'| 목록에없는곳 (옛 이름) | **나쁨** | 회생계획안 연장 | — |','| 안정상사 (비상장) | 변화 없음 | 공시 없음. | — |'].join('\n');
  await pg.fill('#tdImpTx',md); await pg.waitForTimeout(100);
  const im=await T(`_tdImp.rows.map(function(o){return [o.name,o.hit,o.tone,o.on,o.src];})`);
  ok(im.length===4&&im[0][0]==='라마바시험 주식회사'&&im[0][2]==='warn'&&im[0][4]==='https://ex.com/a?x=1'&&im[1][0]==='(주)가나다시험'&&im[1][2]==='good','표를 읽어 거래처·구분을 맞춘다',im);
  ok(im[2][0]==='목록에없는곳'&&!im[2][1]&&im[2][3]&&!im[3][3],'못 찾은 곳 표시 · 변화 없음은 빼 둠',im);
  if(SHOT) await pg.screenshot({path:SHOT+'/import.png'});
  await T(`window.__BAD=true`); await pg.click('#tdImpGo'); await pg.waitForTimeout(150); ok(await T(`window.__MSG.pop().indexOf('저장 실패')>=0 && _tdImp.rows.filter(function(o){return o.on;}).length===3 && !_tdNewsIdx().all.length`),'저장이 막히면 알리고 줄을 남긴다');
  await T(`window.__BAD=false; window.__PUT=[]`); await pg.click('#tdImpGo'); await pg.waitForTimeout(250);
  ok(await T(`window.__PUT.length`)===6&&await T(`_tdNewsIdx().all.length`)===3,'3건 저장');
  ok(await T(`dk(new Date(_tdNewsOf('라마바시험 주식회사')[0].at))`)===ym+'-03','소식 날짜는 본문의 날짜');
  ok(await T(`_tdAll().find(function(r){return r.name==='라마바시험 주식회사';}).bad.join()`).then(s=>/소식:/.test(s)),'상태 판정에 반영');
  ok(await pg.$$eval('#pageTrend tr.td-row',a=>a.length)===3&&/목록 밖/.test(await txt())&&!(await pg.$('#pageTrend td b')),'소식 모아보기 3줄 · 목록 밖 업체도 보임');
  if(SHOT) await pg.screenshot({path:SHOT+'/news.png'});
  await T(`tdImpOpen()`); await pg.fill('#tdImpTx',md); await pg.waitForTimeout(100); ok(await T(`_tdImp.rows.filter(function(o){return o.dup;}).length`)===3&&await pg.isDisabled('#tdImpGo'),'같은 소식은 두 번 안 들어간다'); await T(`tdImpClose()`);
  await T(`_td.news[_tdKey('㈜ 가나다시험')]={name:'㈜ 가나다시험',items:{z:{id:'z',at:Date.now(),tone:'info',text:'표기만 다른 이름'}}}; _td.cache=null; _td.nidx=null`); ok(await T(`_tdNewsOf('(주)가나다시험').length`)===2,'이름 표기가 달라도 같은 업체로 모인다');
  await pg.click('#pageTrend tr.td-row:has-text("라마바시험") a:has-text("라마바시험")'); await pg.waitForTimeout(100); ok(await T(`_td.view+(_td.open?1:0)`)==='list1','소식에서 거래처로 이동');
  await pg.click('#pageTrend a:has-text("✕")'); await pg.waitForTimeout(150); ok(await T(`_tdNewsOf('라마바시험 주식회사').length+'/'+window.__DEL.length`)==='0/1','소식 지우기');
  // 4) 디자인: 고정·넘침
  await T(`_td.q=''; _td.open=''; for(var i=0;i<40;i++) fxSalesInv.push({ id:'x'+i, biz:'서울', vendor:'추가'+i, vbiz:'', date:_tdAgo(9), supply:1e6, tax:1e5, total:1.1e6 }); _fxCacheBump++; renderTrendPage()`);
  await pg.evaluate(()=>window.scrollTo(0,500)); await pg.waitForTimeout(150);
  const g=await pg.evaluate(()=>{ const t=document.querySelector('#pageTrend .td-tb').getBoundingClientRect(), h=document.querySelector('#pageTrend thead th').getBoundingClientRect(); return [scrollY,t.top,t.bottom,h.top,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tfh')),document.documentElement.scrollWidth-innerWidth]; });
  ok(g[0]>100&&Math.abs(g[1]-g[4])<2&&Math.abs(g[3]-g[2])<2&&g[5]<=0,'내려도 윗줄·표 머리가 붙어 있고 가로로 안 넘친다',g);
  await pg.setViewportSize({width:390,height:800}); await T(`renderTrendPage()`); await pg.evaluate(()=>window.scrollTo(0,0)); await pg.waitForTimeout(200); const m=await pg.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,getComputedStyle(document.querySelector('#pageTrend .td-tb')).position]); ok(m[0]<=0&&m[1]==='relative','휴대폰 폭에서 안 넘치고 고정 끔',m);
  if(SHOT) await pg.screenshot({path:SHOT+'/m.png'});
  // 5) 속도 — 거래처 800곳
  const ms=await T(`(function(){ fxSalesInv=[];fxDeposits=[]; for(var v=0;v<800;v++) for(var k=0;k<30;k++){ fxSalesInv.push({biz:v%2?'서울':'화성',vendor:'V'+v,vbiz:'',date:_tdAgo(5+k*18),supply:1e6,tax:1e5,total:1.1e6}); if(k>4) fxDeposits.push({biz:v%2?'서울':'화성',vendor:'V'+v,vbiz:'',date:_tdAgo(k*18),amount:1.1e6}); } _fxCacheBump++; _fxLedgers('서울'); _fxLedgers('화성'); _td.cache=null; var t=performance.now(); _tdAll(); return Math.round(performance.now()-t); })()`); ok(ms<400,'거래처 800곳 셈 '+ms+'ms',ms);
  ok(!errs.length,'pageerror 없음',errs);
  console.log(`[${LABEL}] ${pass}/${pass+fail}`); await b.close(); process.exit(fail?1:0);
})();
