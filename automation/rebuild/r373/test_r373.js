// r373 테스트 — 한 페이지 50건: 대성 발주현황 · CDC 목록(엑셀은 전체). 사용: NODE_PATH=…xlsx node test_r373.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const raw=fs.readFileSync(file,'utf8'); ok(/var list=_dsoList\(\); var PER=50;/.test(raw),'대성 발주현황 한 페이지 주문 50건');
  const src=raw.replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r373.html'); fs.writeFileSync(tmp,src);
  let xl=''; try{ xl=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8'); }catch(e){}
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>{ const u=r.request().url(); if(/xlsx/.test(u)&&xl) return r.fulfill({body:xl,contentType:'text/javascript'});
    if(u.startsWith('https://w.test/cdc/purchases')){ const d=new Date(Date.now()+9*3600000-5*86400000).toISOString().slice(0,10).replace(/-/g,'/'); return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,rows:Array.from({length:120},(_,k)=>({pn:'P'+(k+1),specDate:d,taxDate:d,qty:1,price:10,amt:10,vat:1}))})}); }
    return r.abort(); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _cdcCfg={id:'c',pw:'p',url:'https://w.test',key:'K'}; _fbFetch=async function(u,o){ return {ok:true,json:async function(){return null;}}; }; switchPage('cdc'); cdcTab('purchases'); 1`); await pg.waitForTimeout(900);
  const n=()=>pg.evaluate(()=>document.querySelectorAll('#cdcTbl tbody tr').length);
  ok(await n()===50,'CDC 매입 내역 한 페이지 50줄 ('+await n()+')');
  const pb=await pg.evaluate(()=>[...document.querySelectorAll('#pageCdc .cdc-pager button')].map(b=>b.textContent).join(','));
  ok(pb==='1,2,3','페이지 버튼 '+pb);
  ok(/합계 120줄|120/.test(await pg.evaluate(()=>(document.querySelector('#cdcTbl tfoot')||{}).textContent||'')),'합계는 전체 120줄 기준');
  await T(`cdcPage(3); 1`); await pg.waitForTimeout(200);
  ok(await n()===20&&/P101/.test(await pg.evaluate(()=>document.querySelector('#cdcTbl tbody').textContent)),'3쪽 = 101~120번째 줄');
  await T(`cdcPq('P11'); 1`); await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>!document.querySelector('#pageCdc .cdc-pager'))&&await n()===11,'품번 검색하면 1쪽부터 (11줄, 페이지 버튼 없음)');
  await T(`cdcPq(''); 1`);
  if(xl){ await pg.evaluate(()=>{ XLSX.writeFile=function(wb,n){ window.__wb=wb; }; cdcExcel(); });
    const a=await pg.evaluate(()=>XLSX.utils.sheet_to_json(window.__wb.Sheets.CDC,{header:1}).length); ok(a===121,'엑셀은 보이는 쪽이 아니라 전체 (머리줄+120) '+a); }
  ok(errs.length===0,'페이지 오류 없음 '+errs.join(' / '));
  await br.close(); fs.unlinkSync(tmp);
  console.log(`\n[r373] ${pass}/${pass+fail}`); process.exit(fail?1:0);
})();
