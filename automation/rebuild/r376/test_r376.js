// r376 테스트 — 매입 내역·세금계산서 최신 것부터 · 외상매입금 카드. 사용: NODE_PATH=…xlsx node test_r376.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), SH=process.argv[3]; let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r376.html'); fs.writeFileSync(tmp,src);
  let xl=''; try{ xl=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8'); }catch(e){}
  const br=await chromium.launch(); const errs=[];
  const D=k=>new Date(Date.now()+9*3600000-k*86400000).toISOString().slice(0,10).replace(/-/g,'/');
  for(const W of [1600,390]){
  const pg=await br.newPage({viewport:{width:W,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>{ const u=r.request().url(); if(/xlsx/.test(u)&&xl) return r.fulfill({body:xl,contentType:'text/javascript'});
    const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
    if(u.endsWith('/cdc/purchases')) return J({ok:true,rows:[{pn:'OLDEST',specDate:D(40),taxDate:D(40),qty:1,amt:1},{pn:'MID',specDate:D(20),taxDate:D(20),qty:1,amt:1},{pn:'NEWEST',specDate:D(2),taxDate:D(2),qty:1,amt:1}]});
    if(u.endsWith('/cdc/taxbills')) return J({ok:true,rows:[{date:D(50),desc:'A',amt:1,vat:0,total:1},{date:D(5),desc:'B',amt:2,vat:0,total:2}]});
    if(u.endsWith('/cdc/payable')) return J({ok:true,groups:[{title:'전기이월',rows:[['선급금',0],['미지급금',0],['합계',0]]},{title:'당월발생',rows:[['선급금입금',0],['매입총액',4693190],['합계',4693190]]},{title:'지급액',rows:[['선급금대체',0],['지급액',4157464],['합계',4157464]]},{title:'미지급액',rows:[['선급잔액',0],['미지급잔액',2390444],['합계',2390444]]}]});
    return r.abort(); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _cdcCfg={id:'c',pw:'p',url:'https://w.test',key:'K'}; _fbFetch=async function(){ return {ok:true,json:async function(){return null;}}; }; switchPage('cdc'); cdcTab('purchases'); 1`); await pg.waitForTimeout(800);
  const col=i=>pg.evaluate(i=>[...document.querySelectorAll('#cdcTbl tbody tr')].map(r=>r.cells[i]&&r.cells[i].textContent.trim()),i);
  ok((await col(2)).join(',')==='NEWEST,MID,OLDEST',W+': 매입 내역 최신 것부터 '+(await col(2)).join(','));
  await T(`_cdc.data.purchases.rows.reverse(); _cdcPaint(); 1`);   // 예전 저장본(오래된 것부터)도
  ok((await col(2)).join(',')==='NEWEST,MID,OLDEST',W+': 예전 저장본도 최신 것부터');
  await T(`cdcTab('taxbills'); 1`); await pg.waitForTimeout(600);
  ok((await col(1)).join(',')==='B,A',W+': 세금계산서 최신 것부터');
  await T(`cdcTab('payable'); 1`); await pg.waitForTimeout(600);
  const cards=await pg.evaluate(()=>[...document.querySelectorAll('#pageCdc .cdc-pc')].map(c=>({h:c.querySelector('.cdc-pch').textContent, t:c.querySelector('.cdc-pct').textContent, w:Math.round(c.getBoundingClientRect().width)})));
  ok(cards.map(c=>c.h).join(',')==='전기이월,당월발생,지급액,미지급액',W+': 외상매입금 카드 4개 '+cards.map(c=>c.h+' '+c.t).join(' · '));
  ok(cards[3].t.startsWith('2,390,444'),W+': 미지급액 크게');
  ok(await pg.evaluate(()=>[...document.querySelectorAll('#pageCdc .cdc-pop')].map(e=>e.textContent).join('')==='+−='),W+': 사이 기호 + − =');
  if(W===1600) ok(cards.every(c=>Math.abs(c.w-cards[0].w)<=2)&&cards[0].w>250,W+': 카드 너비 같고 화면 폭에 맞음 '+cards.map(c=>c.w).join('/'));
  ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),W+': 옆으로 넘치지 않음');
  if(SH) await pg.screenshot({path:path.join(SH,'r376_pay_'+W+'.png')});
  if(xl&&W===1600){ await pg.evaluate(()=>{ XLSX.writeFile=function(wb){ window.__wb=wb; }; cdcExcel(); }); const a=await pg.evaluate(()=>XLSX.utils.sheet_to_json(window.__wb.Sheets.CDC,{header:1}).length); ok(a===13,'외상매입금 엑셀 (머리줄+12) '+a); }
  await pg.close(); }
  ok(errs.length===0,'페이지 오류 없음 '+errs.join(' / '));
  await br.close(); fs.unlinkSync(tmp);
  console.log(`\n[r376] ${pass}/${pass+fail}`); process.exit(fail?1:0);
})();
