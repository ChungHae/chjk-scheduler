// r377 테스트 — CDC 하위 카테고리 순서·이름 (가격·재고 · 발주 현황 · 매입 내역 · 세금계산서 · 외상매입금). 사용: NODE_PATH=…xlsx node test_r377.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const raw=fs.readFileSync(file,'utf8'); ok(!/CDC 주문 목록|'주문 목록'/.test(raw),'옛 이름 "주문 목록" 남지 않음');
  const src=raw.replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r377.html'); fs.writeFileSync(tmp,src);
  let xl=''; try{ xl=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8'); }catch(e){}
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>{ const u=r.request().url(); if(/xlsx/.test(u)&&xl) return r.fulfill({body:xl,contentType:'text/javascript'});
    const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
    if(u.endsWith('/cdc/orders')) return J({ok:true,orders:[{date:'2026/12/29',seq:'80',confirm:'N',n:1}]}); if(u.endsWith('/cdc/confirmed')) return J({ok:true,orders:[]});
    return r.abort(); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _cdcCfg={id:'c',pw:'p',url:'https://w.test',key:'K'}; _fbFetch=async function(){ return {ok:true,json:async function(){return null;}}; }; switchPage('cdc'); 1`); await pg.waitForTimeout(300);
  const sub=await pg.evaluate(()=>[...document.querySelectorAll('#pageCdc .cdc-subnav .sub-tab')].map(b=>b.textContent.trim()).join(','));
  ok(sub==='가격·재고,발주 현황,매입 내역,세금계산서,외상매입금','하위 카테고리 순서 '+sub);
  await pg.click('#pageCdc .cdc-subnav .sub-tab:nth-child(2)'); await pg.waitForTimeout(700);
  ok(await T(`_cdc.tab`)==='orders','둘째 칸 = 발주 현황(주문) 화면');
  ok(await pg.evaluate(()=>document.querySelector('#pageCdc .cdc-head .po-toolbar .po-lb').textContent)==='발주 현황','툴바 제목 발주 현황');
  ok(/미확정/.test(await pg.evaluate(()=>document.getElementById('cdcTbl').innerText)),'발주 현황 자료 표시');
  if(xl){ await pg.evaluate(()=>{ XLSX.writeFile=function(wb,n){ window.__xn=n; }; cdcExcel(); }); ok(/^CDC_발주현황_\d{8}\.xlsx$/.test(await pg.evaluate(()=>window.__xn)),'엑셀 파일 이름 '+await pg.evaluate(()=>window.__xn)); }
  ok(errs.length===0,'페이지 오류 없음 '+errs.join(' / '));
  await br.close(); fs.unlinkSync(tmp);
  console.log(`\n[r377] ${pass}/${pass+fail}`); process.exit(fail?1:0);
})();
