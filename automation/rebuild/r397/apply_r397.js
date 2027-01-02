// r397 적용기 — 발주 아래 NITTA MOORE · TPC 탭: 사내 가격표로 가격·규격 조회 (사용자 2027-01-02)
// 사용: node apply_r397.js <in.html> <out.html>   (test·live 공통)
const fs=require('fs'), path=require('path'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('/* r397 */')) throw new Error('이미 적용됨');
const rep=(a,b,l)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(l+': '+c+'곳'); s=s.replace(a,()=>b); };
const card='(function(){ '+fs.readFileSync(path.join(__dirname,'../../spec_tree/spec_tree.js'),'utf8').replace(/^module\.exports=.*$/m,'return card;')+'})()';
const js=fs.readFileSync(path.join(__dirname,'maker_lookup.js'),'utf8').replace('@@CARD@@',()=>card);
rep('<button class="sub-tab" data-page="cdc">CDC</button><!-- r351 -->','<button class="sub-tab" data-page="cdc">CDC</button><!-- r351 -->\n  <button class="sub-tab" data-page="nitta">NITTA MOORE</button><!-- r397 -->\n  <button class="sub-tab" data-page="tpc">TPC</button>','nav');
rep('<div id="pageCdc" class="page-section"></div><!-- r351 CDC -->','<div id="pageCdc" class="page-section"></div><!-- r351 CDC -->\n  <div id="pageMkr" class="page-section"></div><!-- r397 NITTA·TPC -->','section');
rep("var _ORD=['order','dsstatus','cdc'];","var _ORD=['order','dsstatus','cdc','nitta','tpc'];",'ORD');
rep("const pageMap = { cdc:'pageCdc',","const pageMap = { nitta:'pageMkr', tpc:'pageMkr', cdc:'pageCdc',",'map');
rep("    if (page === 'cdc'){","    if (page === 'nitta' || page === 'tpc'){ try{ renderMkPage(page==='tpc'?'tpc':'nt'); }catch(_e){} }   // r397\n    if (page === 'cdc'){",'render');
rep("  window.cdcGoOrder=function(){",js+"  window.cdcGoOrder=function(){",'js');
fs.writeFileSync(OUT,s);
