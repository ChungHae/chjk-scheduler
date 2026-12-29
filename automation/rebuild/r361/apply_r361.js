// r361 적용기 — 견적 [대체 제안] 화면. 사용: node apply_r361.js <in.html> <out.html>  (r262·r359·r362 가 들어 있는 파일)
const fs=require('fs'),path=require('path'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('─── r361:')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,90)); s=s.replace(a,()=>b); }
rep(`  window.qCartSpecChanged = function(i, el){`, fs.readFileSync(path.join(__dirname,'module_r361.js'),'utf8')+`  window.qCartSpecChanged = function(i, el){`);
rep(`  <button id="qSubTabHist" class="file-grp-tab"`,`  <button id="qSubTabAlt" class="file-grp-tab" onclick="qSetSubTab('alt')">대체 제안</button><!-- r361 -->\n  <button id="qSubTabHist" class="file-grp-tab"`);
rep(`    <div id="qSubHist" style="display:none"></div><!-- r348 -->`,`    <div id="qSubAlt" style="display:none"></div><!-- r361 -->\n    <div id="qSubHist" style="display:none"></div><!-- r348 -->`);
rep(`var tabs={quote:'qSubQuote',hist:'qSubHist',`,`var tabs={quote:'qSubQuote',alt:'qSubAlt',hist:'qSubHist',`);
rep(`btns={quote:'qSubTabQuote',hist:'qSubTabHist',`,`btns={quote:'qSubTabQuote',alt:'qSubTabAlt',hist:'qSubTabHist',`);
rep(`if(which==='hist') renderHistPage(); };`,`if(which==='hist') renderHistPage(); if(which==='alt') renderAltPage(); };`);
rep(`    if(c.altOff) h+=it('qAltCancel('+i+')'`,`    if(!c.altOf && _apOkPn(_apPn(c.spec))) h+=it('qAltFind('+i+')','대체품 찾기','한국SMC 재고 품번과 사양 비교');   // r361\n    if(c.altOff) h+=it('qAltCancel('+i+')'`);
// 재고 띠: 부족·없음 줄에서 바로 대체품 찾기
rep(`if(r.stock==='여유') ok++; else no++;`,`if(r.stock==='여유') ok++; else { no++; alt.push(c); }`);
rep(`var ok=0, no=0, chk=[]`,`var alt=[], ok=0, no=0, chk=[]`);
rep(`if(chk.length) p.push('SMC에 확인 필요`,`if(alt.length) p.push('대체품 찾기: '+alt.slice(0,5).map(function(c){ return '<a href="#" onclick="qAltFind('+_qCart.indexOf(c)+');return false" style="color:#1B3A6B;font-weight:700">'+esc(c.spec)+'</a>'; }).join(', ')+(alt.length>5?' 외 '+(alt.length-5)+'줄 (규격 우클릭)':''));   // r361\n        if(chk.length) p.push('SMC에 확인 필요`);
fs.writeFileSync(OUT,s); console.log('ok', s.length);
