// r359 적용기 — 견적: SMC 예상납기 자동 조회. 사용: node apply_r359.js <in.html> <out.html>
const fs=require('fs'),path=require('path'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('─── r359:')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,90)); s=s.replace(a,()=>b); }
const M=fs.readFileSync(path.join(__dirname,'module_r359.js'),'utf8');
rep(`  window.qCartSpecChanged = function(i, el){`, M+`  window.qCartSpecChanged = function(i, el){`);
// 단추 + 안내 띠
rep(`      <button class="qic" id="qBulkBtn"`,`      <button class="qic" id="qSmcEtaBtn" onclick="qSmcEta()" data-tip="SMC 예상납기 조회" aria-label="SMC 예상납기 조회" style="border-color:#1B3A6B;color:#1B3A6B"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6h11v10h-11z"/><path d="M13.5 9.5h4l3.5 3.5v3h-7.5z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg></button><!-- r359 -->
      <button class="qic" id="qBulkBtn"`);
rep(`    <div id="qCart"></div>`,`    <div id="qSmcBar"></div><!-- r359 -->\n    <div id="qCart"></div>`);
rep(`    try{ _qpbAutoAsk(); }catch(_e){}   // r226`,`    try{ _qpbAutoAsk(); }catch(_e){}   // r226\n    try{ _setaBar(); }catch(_e){}   // r359`);
// 조회 시점: 규격이 바뀜(직접 입력·붙여넣기) · 자동완성 선택 · 검색 결과 담기 · 수량 변경
rep(`    if(key && key===String(c.psrc==null?'':c.psrc)) return '';   // 가격이 온 규격 그대로면 건드리지 않는다`,`    if(key) _setaQueue(c);   // r359\n    if(key && key===String(c.psrc==null?'':c.psrc)) return '';   // 가격이 온 규격 그대로면 건드리지 않는다`);
rep(`    _qCartSave(); _qcsHide(); renderQCart();
    if(advance) _qCartNextRow(i);`,`    _qCartSave(); _qcsHide(); renderQCart(); _setaQueue(c);   // r359
    if(advance) _qCartNextRow(i);`);
rep(`    try{ _qCartCopyAbove(_qCart.length-1); }catch(_e){}   // r194: 위에 같은 규격이 있으면 그 가격으로`,`    try{ _qCartCopyAbove(_qCart.length-1); }catch(_e){}   // r194: 위에 같은 규격이 있으면 그 가격으로\n    _setaQueue(_qCart[_qCart.length-1]);   // r359`);
if(s.includes('_qQtyParse(val)')) rep(`else delete _qCart[i].unit; } _qCartSave(); renderQCart(); };   // r315 단위`,`else delete _qCart[i].unit; } _qCartSave(); if(_setaAuto(_qCart[i])) _setaQueue(_qCart[i]); renderQCart(); };   // r315 단위 · r359`);
else rep(`||1)); _qCartSave(); renderQCart(); };
  window.qCartQtyTab`,`||1)); _qCartSave(); if(_setaAuto(_qCart[i])) _setaQueue(_qCart[i]); renderQCart(); };   // r359
  window.qCartQtyTab`);   // 정식(r315 단위 없음)
rep(`window.qCartQtyAdj = function(i,d){ if(!_qCart[i]) return; _qPushUndo(); _qCart[i].qty=Math.max(1,(Number(_qCart[i].qty)||1)+d); _qCartSave();`,`window.qCartQtyAdj = function(i,d){ if(!_qCart[i]) return; _qPushUndo(); _qCart[i].qty=Math.max(1,(Number(_qCart[i].qty)||1)+d); _qCartSave(); if(_setaAuto(_qCart[i])) _setaQueue(_qCart[i]);`);
// 같은 규격 줄로 납기를 옮길 때 '자동' 표시도 같이
rep(`      if(p.eta && !c.eta) c.eta=p.eta;`,`      if(p.eta && !c.eta){ c.eta=p.eta; if(p.smcEta) c.smcEta=p.smcEta; }   // r359`);
rep(`        if(!p.eta && src.eta) p.eta=src.eta;`,`        if(!p.eta && src.eta){ p.eta=src.eta; if(src.smcEta) p.smcEta=src.smcEta; }   // r359`);
// 오늘 재고로 넣은 납기는 원장에 남기지 않는다 (다음 견적에 옛 재고가 나오지 않게)
if(s.includes('if(!c.altOf) row.eta')) rep(`      if(!c.altOf) row.eta =c.eta||'';`,`      if(!c.altOf && !_setaAuto(c)) row.eta =c.eta||'';`);
else rep(`      row.eta =c.eta||'';`,`      if(!_setaAuto(c)) row.eta =c.eta||'';`);
fs.writeFileSync(OUT,s); console.log('ok');
