// r342 테스트 — 윗줄 순서 · 누른 기간 버튼 색 · 엑셀 아이콘 오른쪽 끝 · 마지막 받음 위치. 사용: node test_r342.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r342.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; var K=function(off){ return new Date(Date.now()+9*3600000+off*86400000).toISOString().slice(0,10); };
    window.__store={upd:Date.now(), minFrom:K(-120), orders:{'CN-1':{no:'CN-1',seq:1,date:K(0),status:'승인',n:1,items:[{code:'S',name:'P',qty:1,price:1}]}}};
    _fbFetch=async function(u,o){ if(o&&o.method==='PATCH') return {ok:true}; return {ok:true,json:async function(){ return JSON.parse(JSON.stringify(window.__store)); }}; };
    switchPage('dsstatus'); 1`);
  await pg.waitForTimeout(500);
  const order=await pg.evaluate(()=>{ const tb=document.querySelector('#pageDsStatus .po-toolbar'); const pick=el=>Math.round(el.getBoundingClientRect().left);
    return {to:pick(document.getElementById('dsoTo')), rg:pick(document.querySelector('.dso-rg[data-rg="3d"]')), rg4:pick(document.querySelector('.dso-rg[data-rg="3m"]')), sync:pick(document.getElementById('dsoSyncBtn')), msg:pick(document.getElementById('dsoMsg')), xl:pick(document.getElementById('dsoExcelBtn')), xr:Math.round(document.getElementById('dsoExcelBtn').getBoundingClientRect().right), tbr:Math.round(tb.getBoundingClientRect().right), msgTxt:document.getElementById('dsoMsg').innerText}; });
  ok(order.to<order.rg && order.rg4<order.sync,'기간 버튼 = 날짜칸과 [새로 받기] 사이 '+JSON.stringify(order));
  ok(order.sync<order.msg && /마지막 받음/.test(order.msgTxt),'마지막 받음 = [새로 받기] 오른쪽');
  ok(order.msg<order.xl && order.tbr-order.xr<40,'엑셀 아이콘 = 오른쪽 끝');
  ok(await pg.evaluate(()=>{ const b=document.getElementById('dsoExcelBtn'); return b.classList.contains('qic')&&!!b.querySelector('svg')&&b.getAttribute('data-tip')==='엑셀 다운로드'; }),'엑셀 = 카드매출과 같은 아이콘 버튼');
  const on=async()=>pg.evaluate(()=>[...document.querySelectorAll('.dso-rg.on')].map(b=>b.textContent).join(','));
  ok(await on()==='','처음엔 선택 없음');
  await pg.click('.dso-rg[data-rg="1w"]'); await pg.waitForTimeout(100); ok(await on()==='1주일','1주일 누르면 그 버튼만 색');
  await pg.mouse.move(5,880); await pg.waitForTimeout(500);
  const bg=await pg.evaluate(()=>getComputedStyle(document.querySelector('.dso-rg.on')).backgroundColor+' / '+getComputedStyle(document.querySelector('.dso-rg:not(.on)')).backgroundColor);
  ok(/rgb\(27, 58, 107\)/.test(bg.split(' / ')[0]) && /255, 255, 255/.test(bg.split(' / ')[1]),'누른 것 남색 · 나머지 흰색 '+bg);
  await pg.click('.dso-rg[data-rg="3m"]'); await pg.waitForTimeout(100); ok(await on()==='3개월','3개월로 바뀜');
  await pg.fill('#dsoFrom','2026-12-01'); await pg.dispatchEvent('#dsoFrom','change'); await pg.waitForTimeout(100); ok(await on()==='','날짜를 직접 바꾸면 선택 풀림');
  await pg.setViewportSize({width:390,height:800}); await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=392),'390px 가로 넘침 없음');
  ok(!errs.length,'페이지 오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n[r342] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
