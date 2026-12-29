// r375 테스트 — 제목 오른쪽 정렬(글자 오른쪽 끝이 모두 같은 위치) + 입력칸 시작 위치 그대로. 사용: node test_r375.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r375.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _cdcCfg={id:'c',pw:'p',url:'https://w.test',key:'K'}; _fbFetch=async function(){ return {ok:true,json:async function(){return null;}}; }; _dsoLoad=async function(){ _dso.data={upd:Date.now(),orders:{}}; }; _dsoSync=function(){}; cdcLoad=function(){}; 1`);
  const meas=p=>pg.evaluate(p=>{ const tb=document.querySelector('#'+p+' .cdc-head .po-toolbar'); const lb=tb.querySelector('.po-lb'); const r=document.createRange(); r.selectNodeContents(lb); const tr=r.getBoundingClientRect(); const nx=[...tb.querySelectorAll('input,select')].find(e=>e.offsetParent); return {t:lb.textContent, right:Math.round(tr.right), left:Math.round(tr.left), x:Math.round(nx.getBoundingClientRect().left)}; }, p);
  const res=[]; await T(`switchPage('dsstatus'); 1`); await pg.waitForTimeout(400); res.push(await meas('pageDsStatus'));
  await T(`switchPage('cdc'); 1`); await pg.waitForTimeout(200);
  for(const t of ['stock','purchases','taxbills','payable','orders']){ await T(`cdcTab('${t}'); 1`); await pg.waitForTimeout(150); res.push(await meas('pageCdc')); }
  console.log('   ', res.map(r=>r.t+' '+r.left+'~'+r.right+'/'+r.x).join(' · '));
  ok(res.every(r=>Math.abs(r.right-res[0].right)<=1),'제목 글자 오른쪽 끝이 모두 같음 (오른쪽 정렬)');
  ok(new Set(res.map(r=>r.left)).size>1,'글자 길이에 따라 왼쪽 시작은 다름');
  ok(res.every(r=>r.x===res[0].x),'입력칸 시작 위치 그대로 같음 '+res.map(r=>r.x).join('/'));
  ok(errs.length===0,'페이지 오류 없음 '+errs.join(' / '));
  await br.close(); fs.unlinkSync(tmp);
  console.log(`\n[r375] ${pass}/${pass+fail}`); process.exit(fail?1:0);
})();
