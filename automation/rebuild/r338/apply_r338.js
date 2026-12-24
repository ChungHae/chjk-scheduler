// r338 적용기 — (사용자 12-24) 회계 ↔ 업무 자리 바꾸기 · 발주 아래에 소카테고리 '대성 발주'
const fs=require('fs'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r338: 발주 소카테고리')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
rep(`  <button class="page-tab" data-page="order">발주</button><!-- r267 -->`, `  <button class="page-tab" id="tabOrder">발주</button><!-- r267 · r338: 발주 소카테고리 (대성 발주) -->`);
const acc=`  <button class="page-tab" id="tabAccounting">회계</button>\n`;
const etcRe=/  <button class="page-tab" id="tabEtc">업무<\/button>[^\n]*\n/;
const m=s.match(etcRe); if(!m) throw new Error('etc');
rep(acc+m[0], m[0]+acc);
rep(`<nav class="sub-nav" id="clientsSubNav" style="display:none"><!-- r328 거래처 -->`,
`<nav class="sub-nav" id="orderSubNav" style="display:none"><!-- r338 발주 -->
  <button class="sub-tab" data-page="order">대성 발주</button>
</nav>
<nav class="sub-nav" id="clientsSubNav" style="display:none"><!-- r328 거래처 -->`);
rep(`    var _CLI=['clients','trend'];`, `    var _ORD=['order'];   // r338
    var _CLI=['clients','trend'];`);
rep(`    else if(_ETC.indexOf(page)>=0){ var _te=document.getElementById('tabEtc');`,
`    else if(_ORD.indexOf(page)>=0){ var _to=document.getElementById('tabOrder'); if(_to) _to.classList.add('active'); }   // r338
    else if(_ETC.indexOf(page)>=0){ var _te=document.getElementById('tabEtc');`);
rep(`    var _clinav=document.getElementById('clientsSubNav');`,
`    var _ordnav=document.getElementById('orderSubNav'); if(_ordnav) _ordnav.style.display = _ORD.indexOf(page)>=0 ? 'flex' : 'none';   // r338
    var _clinav=document.getElementById('clientsSubNav');`);
rep(`  (function(){ var tc=document.getElementById('tabClients'); if(tc) tc.addEventListener('click', function(){ switchPage('clients', true); }); })();`,
`  (function(){ var tc=document.getElementById('tabClients'); if(tc) tc.addEventListener('click', function(){ switchPage('clients', true); }); })();
  (function(){ var to=document.getElementById('tabOrder'); if(to) to.addEventListener('click', function(){ switchPage('order', true); }); })();   // r338: 발주 소카테고리`);
fs.writeFileSync(OUT,s); console.log('ok');
