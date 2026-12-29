// r374 테스트 — [견적 불러와 발주] 없음 · 대성/CDC 제목 너비 같음 → 검색칸 시작 위치 같음. 사용: node test_r374.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r374.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _cdcCfg={id:'c',pw:'p',url:'https://w.test',key:'K'}; _fbFetch=async function(){ return {ok:true,json:async function(){return null;}}; }; _dsoLoad=async function(){ _dso.data={upd:Date.now(),orders:{}}; }; _dsoSync=function(){}; cdcLoad=function(){}; 1`);
  const meas=(pid)=>pg.evaluate(p=>{ const tb=document.querySelector('#'+p+' .cdc-head .po-toolbar'); const lb=tb.querySelector('.po-lb'); const nx=[...tb.querySelectorAll('input,select')].find(e=>e.offsetParent); return {t:lb.textContent, w:Math.round(lb.getBoundingClientRect().width), x:nx?Math.round(nx.getBoundingClientRect().left):-1}; }, pid);
  const res=[];
  await T(`switchPage('dsstatus'); 1`); await pg.waitForTimeout(400); res.push(await meas('pageDsStatus'));
  await T(`switchPage('cdc'); 1`); await pg.waitForTimeout(200);
  for(const t of ['stock','purchases','taxbills','payable','orders']){ await T(`cdcTab('${t}'); 1`); await pg.waitForTimeout(150); res.push(await meas('pageCdc')); }
  console.log('   ', res.map(r=>r.t+' '+r.w+'/'+r.x).join(' · '));
  ok(res.every(r=>r.w===res[0].w),'제목 너비 모두 같음 '+res.map(r=>r.w).join('/'));
  ok(res.every(r=>r.x===res[0].x),'바로 옆 입력칸 시작 위치 모두 같음 '+res.map(r=>r.x).join('/'));
  ok(res.every(r=>r.w>=r.t.length*12),'제목이 잘리지 않음');
  ok(!(await pg.evaluate(()=>[...document.querySelectorAll('#pageCdc button')].some(b=>/견적 불러와 발주/.test(b.textContent)))),'[견적 불러와 발주] 버튼 없음');
  ok(errs.length===0,'페이지 오류 없음 '+errs.join(' / '));
  await br.close(); fs.unlinkSync(tmp);
  console.log(`\n[r374] ${pass}/${pass+fail}`); process.exit(fail?1:0);
})();
