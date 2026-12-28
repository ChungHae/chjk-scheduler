// r351 적용기 — 발주 > 소카테고리 'CDC' (CDC 웹발주 가격·재고 실시간 + 매입 내역·세금계산서·외상매입금·주문 목록, 조회만). 서버는 mail/worker.js v8 필요.
const fs=require('fs'); const path=require('path'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r351: 발주 > CDC')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
const mod=fs.readFileSync(path.join(__dirname,'module_r351.js'),'utf8');
rep(`  <button class="sub-tab" data-page="dsstatus">대성 발주현황</button><!-- r339 -->\n`, `  <button class="sub-tab" data-page="dsstatus">대성 발주현황</button><!-- r339 -->\n  <button class="sub-tab" data-page="cdc">CDC</button><!-- r351 -->\n`);
rep(`  <div id="pageDsStatus" class="page-section"></div><!-- r339 대성 발주현황 -->`, `  <div id="pageDsStatus" class="page-section"></div><!-- r339 대성 발주현황 -->\n  <div id="pageCdc" class="page-section"></div><!-- r351 CDC -->`);
rep(`    var _ORD=['order','dsstatus'];`, `    var _ORD=['order','dsstatus','cdc'];   // r351 CDC ·`);
rep(`    const pageMap = { dsstatus:'pageDsStatus',`, `    const pageMap = { cdc:'pageCdc', dsstatus:'pageDsStatus',`);
rep(`    if (page === 'dsstatus'){ try{ renderDsStatusPage(); }catch(_e){} }   // r339`, `    if (page === 'dsstatus'){ try{ renderDsStatusPage(); }catch(_e){} }   // r339\n    if (page === 'cdc'){ try{ renderCdcPage(); }catch(_e){} }   // r351`);
rep(`  // ─── r272: 휴대폰 견적 — 표 대신 카드`, mod+`  // ─── r272: 휴대폰 견적 — 표 대신 카드`);
fs.writeFileSync(OUT,s); console.log('ok');
