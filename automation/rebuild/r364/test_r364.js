// r364 테스트 — 발주 자료 복사·엑셀. 사용: node test_r364.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), SH=process.argv[3]; let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r364.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(), pg=await br.newPage({viewport:{width:1600,height:700},deviceScaleFactor:2}), errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//,r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(x=>window.__T(x),c), click=n=>pg.evaluate(n=>[...document.querySelectorAll('#pageOrder button')].find(b=>b.textContent.trim()===n).click(),n), toast=()=>pg.evaluate(()=>document.getElementById('mtToast').textContent);
  await T(`_authUser={id:'k',name:'김재성',role:'admin'}; saveAll=function(){}; quoteSaved=[]; switchPage('order'); _poNew();
    _ds.lines=[{v:'nt',pn:'N2-1-1/4-BU',qty:20,on:true},{v:'tpc',pn:'TCQ2B20-10D',qty:3,on:true},{v:'tpc',pn:'001-5',qty:12,on:true}]; _ds.vt='tpc'; renderOrderPage();
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async function(t){ if(window.__no) throw new Error('x'); window.__cp=t; }}});
    window.XLSX={utils:{aoa_to_sheet:function(a){ return {a:a}; },book_new:function(){ return {}; },book_append_sheet:function(w,s){ w.s=s; }},writeFile:function(w,n){ window.__x={a:w.s.a,n:n}; }}; 1`);
  await click('품번·수량 복사'); await pg.waitForTimeout(100); ok(await T(`__cp`)==='TCQ2B20-10D\t3\r\n001-5\t12','TPC 품목만 표로 붙는 모양으로 복사'); ok(/TPC 2품목 복사됨/.test(await toast()),'복사 알림');
  await click('엑셀 받기'); const x=await T(`__x`); ok(JSON.stringify(x.a)==='[["품번","수량"],["TCQ2B20-10D",3],["001-5",12]]'&&/^발주_TPC_\d{8}\.xlsx$/.test(x.n),'엑셀 '+x.n);
  await T(`window.__no=true; document.execCommand=function(){ return false; }; 1`); await click('품번·수량 복사'); await pg.waitForTimeout(100); ok(/복사하지 못했습니다/.test(await toast()),'실패하면 실패로 알림');
  if(SH){ await pg.evaluate(()=>document.getElementById('mtToast').remove()); await pg.screenshot({path:path.join(SH,'r364_tpc.png')}); }
  await T(`window.__no=false; poTab('nt')`); await click('품번·수량 복사'); await pg.waitForTimeout(100); ok(await T(`__cp`)==='N2-1-1/4-BU\t20','NITTA MOORE 탭도 동작'); ok(/보안 프로그램/.test(await pg.evaluate(()=>document.getElementById('pageOrder').innerText)),'닛다 안내');
  ok(!errs.length,'페이지 오류 없음 '+errs.join('|')); console.log(`\n[r364] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
