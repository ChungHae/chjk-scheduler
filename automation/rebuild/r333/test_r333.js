// r333 테스트 — 업체정보 빠르게(색인 결과 = 예전 결과) · 업체동향 자료 미리 받기 · 회의 가로 전체
const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
const FILE=process.argv[2]||'test/index.html';
(async()=>{
 const src=fs.readFileSync(FILE,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
 const tmp=path.dirname(FILE)+'/_h_r333.html'; fs.writeFileSync(tmp,src);
 const b=await chromium.launch(); const pg=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();
 const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+path.resolve(tmp)); await pg.waitForTimeout(2500);
 let pass=0, fail=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); c?pass++:fail++; };
 await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; __T(`_authUser={id:'chjk',name:'김재성',role:'admin'}; saveAll=function(){};
  clientList.length=0; for(var i=0;i<2200;i++){ var nm='업체'+i; clientList.push(_cliMake(nm, (i%4? (100+i%900)+'-'+(10+i%90)+'-'+(10000+i) : ''), i%3?'서울':'화성', '')); }
  fxSalesInv=[]; fxPurchInv=[]; for(var j=0;j<30000;j++){ var k=j%2600; var e={biz:(k%3?'서울':'화성'), vendor:'업체'+k, vbiz:(k%4? (100+k%900)+'-'+(10+k%90)+'-'+(10000+k):''), vsb:(j%5==0?'0000':(j%7==0?String(1+(j%3)).padStart(4,'0'):(j%11==0?'':'0001')))}; (j%2?fxSalesInv:fxPurchInv).push(e); } _fxLoaded=true;`); });
 const eq=await pg.evaluate(()=>__T(`(function(){ var ix=_fxVsbIndex(), bad=0, n=0; allClients().forEach(function(c){ n++; var a=JSON.stringify(_fxVsbList(_cliBr(c),c[0],c[1])), b2=JSON.stringify(ix(_cliBr(c),c[0],c[1])); if(a!==b2) bad++; }); [['서울','없는업체',''],['화성','업체5','']].forEach(function(t){ n++; if(JSON.stringify(_fxVsbList(t[0],t[1],t[2]))!==JSON.stringify(ix(t[0],t[1],t[2]))) bad++; }); return {bad:bad,n:n}; })()`));
 ok(eq.bad===0 && eq.n>2000, '색인 결과 = 예전 결과 ('+eq.n+'곳, 다름 '+eq.bad+')');
 await pg.click('#tabClients'); await pg.waitForTimeout(300);
 const ms=await pg.evaluate(()=>{ const t0=performance.now(); renderClientsPage(); return Math.round(performance.now()-t0); });
 ok(ms<150, '업체정보 그리기 '+ms+'ms (업체 2,200 · 계산서 30,000)');
 // 미리 받기: 거래처 탭에 마우스 올리면 _fxEnsureData 호출
 const pre=await pg.evaluate(async()=>{ __T(`_fxLoaded=false; _fxLoading=null; _fbDbUrl=_fbDbUrl||'https://x.invalid'; window.__pw=0; _fxEnsureData=function(){ window.__pw++; _fxLoaded=true; fxSalesInv=[]; fxPurchInv=[]; return Promise.resolve(); };`); document.querySelector('#tabSchedule').click(); await new Promise(r=>setTimeout(r,100)); const a=window.__pw; document.getElementById('tabClients').dispatchEvent(new MouseEvent('mouseenter')); await new Promise(r=>setTimeout(r,50)); const b1=window.__pw; document.querySelector('.sub-tab[data-page="trend"]').click(); await new Promise(r=>setTimeout(r,50)); return [a,b1,window.__pw]; });
 ok(pre[1]>pre[0], '거래처 탭에 마우스 올리면 매입매출 자료 미리 받기 '+pre);
 // 회의 가로 전체
 const mt=await pg.evaluate(async()=>{ document.querySelector('#tabSchedule').click(); await new Promise(r=>setTimeout(r,100)); document.querySelector('.sub-tab[data-page="meeting"]').click(); await new Promise(r=>setTimeout(r,400)); const r=document.getElementById('mtBody').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.width)]; });
 ok(mt[0]===0 && mt[1]===1600, '회의 본문 가로 전체 '+mt);
 ok(errs.length===0, '페이지 오류 없음 '+errs.slice(0,2).join(' | '));
 console.log(pass+' pass / '+fail+' fail'); fs.unlinkSync(tmp); await b.close(); process.exit(fail?1:0);
})();
