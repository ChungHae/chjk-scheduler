// r339 적용기 — 발주 > 소카테고리 '대성 발주현황' (대성 WMIS 주문현황 + 모든 세부내역, 조회만). 서버는 mail/worker.js v5 필요.
const fs=require('fs'); const path=require('path'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r339: 대성 발주현황')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
const mod=fs.readFileSync(path.join(__dirname,'module_r339.js'),'utf8');
rep(`  <button class="sub-tab" data-page="order">대성 발주</button>\n`, `  <button class="sub-tab" data-page="order">대성 발주</button>\n  <button class="sub-tab" data-page="dsstatus">대성 발주현황</button><!-- r339 -->\n`);
rep(`  <div id="pageOrder" class="page-section"></div><!-- r267 대성 발주 -->`, `  <div id="pageOrder" class="page-section"></div><!-- r267 대성 발주 -->\n  <div id="pageDsStatus" class="page-section"></div><!-- r339 대성 발주현황 -->`);
rep(`    var _ORD=['order'];   // r338`, `    var _ORD=['order','dsstatus'];   // r338 · r339 대성 발주현황`);
rep(`    const pageMap = { trend:'pageTrend',`, `    const pageMap = { dsstatus:'pageDsStatus', trend:'pageTrend',`);
rep(`    if (page === 'order'){ try{ renderOrderPage(); }catch(_e){} }   // r267`, `    if (page === 'order'){ try{ renderOrderPage(); }catch(_e){} }   // r267\n    if (page === 'dsstatus'){ try{ renderDsStatusPage(); }catch(_e){} }   // r339`);
rep(`  // ─── r272: 휴대폰 견적 — 표 대신 카드`, mod+`  // ─── r272: 휴대폰 견적 — 표 대신 카드`);
fs.writeFileSync(OUT,s); console.log('ok');
