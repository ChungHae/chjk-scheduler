// r344 테스트 — 진행상태 칸 (표 · 엑셀). 사용: node test_r344.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r344.html'); fs.writeFileSync(tmp,src);
  const xl=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8');
  const br=await chromium.launch(); const ctx=await br.newContext({viewport:{width:1600,height:900},acceptDownloads:true}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>/xlsx/.test(r.request().url())?r.fulfill({body:xl,contentType:'text/javascript'}):r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  await pg.evaluate(()=>window.__T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; var K=function(off){ return new Date(Date.now()+9*3600000+off*86400000).toISOString().slice(0,10); };
    window.__store={upd:Date.now(), minFrom:K(-60), orders:{'CN-1':{no:'CN-1',seq:1,date:K(0),status:'반려',n:1,by:'전승철',remk:'메모',items:[{code:'S1',name:'P1',qty:1,price:10}]},'CN-2':{no:'CN-2',seq:1,date:K(-1),status:'승인',n:1,by:'양지은',items:[{code:'S2',name:'P2',qty:2,price:20}]}}};
    _fbFetch=async function(u,o){ if(o&&o.method==='PATCH') return {ok:true}; return {ok:true,json:async function(){ return JSON.parse(JSON.stringify(window.__store)); }}; };
    switchPage('dsstatus'); 1`));
  await pg.waitForTimeout(500);
  const h=await pg.evaluate(()=>[...document.querySelectorAll('#pageDsStatus thead th')].map(t=>t.textContent));
  ok(h[9]==='진행자'&&h[10]==='진행상태'&&h[11]==='비고','진행자 오른쪽에 진행상태 칸 '+h.join(','));
  const r=await pg.evaluate(()=>[...document.querySelectorAll('#dsoBody tr')].map(tr=>[...tr.children].map(td=>td.textContent)));
  ok(r[0][10]==='반려'&&r[1][10]==='승인'&&r[0][11]==='메모','진행상태 값 (반려 · 승인)');
  ok(await pg.evaluate(()=>getComputedStyle(document.querySelector('#dsoBody td.dso-st')).color)==='rgb(220, 38, 38)','반려는 빨간 글씨');
  await pg.evaluate(()=>{ const w=XLSX.writeFile; XLSX.writeFile=function(wb,n,o){ window.__wb=wb; }; });
  await pg.evaluate(()=>dsoExcel());
  const aoa=await pg.evaluate(()=>XLSX.utils.sheet_to_json(window.__wb.Sheets[window.__wb.SheetNames[0]],{header:1}));
  ok(aoa[0][10]==='진행상태'&&aoa[1][10]==='반려'&&aoa[1][11]==='메모','엑셀에도 진행상태');
  ok(!errs.length,'페이지 오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n[r344] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
