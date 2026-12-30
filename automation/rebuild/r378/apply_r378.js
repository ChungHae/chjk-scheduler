// r378 적용기 — 예상납기 머리칸 [납기 조회] 버튼. 규격을 적을 때마다 자동으로 조회하던 것은 끔. 적힌 납기 밑에 조회 결과를 작게. r362 위에.
// 사용: node apply_r378.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('/* r378 */')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b,k){ const n=s.split(a).length-1; if(n!==(k||1)) throw new Error('anchor x'+n+': '+a.slice(0,90)); s=s.split(a).join(b); }
// 윗줄 트럭 단추 → 머리칸 버튼
{ const a=s.indexOf('      <button class="qic" id="qSmcEtaBtn"'), z=s.indexOf('<!-- r359 -->\n',a); if(a<0||z<0||z-a>1200) throw new Error('btn'); s=s.slice(0,a)+s.slice(z+14); }
rep(`oncontextmenu="qColHeaderMenu(event,\\'eta_col\\')" style="padding:8px 10px;text-align:center;white-space:nowrap">예상납기</th>`,
`oncontextmenu="qColHeaderMenu(event,\\'eta_col\\')" style="padding:6px 2px;text-align:center;white-space:nowrap">예상납기<br><button type="button" id="qSmcEtaBtn" class="qc-etabtn" onclick="qSmcEta()" title="품목을 다 적은 뒤 누르면 SMC 재고로 예상납기를 한꺼번에 조회합니다">납기 조회</button></th>`);
rep(`::placeholder { color:#9ca3af; opacity:1; } /* r362 */`,`::placeholder { color:#9ca3af; opacity:1; } /* r362 */
    #qCart .qc-etabtn { margin-top:4px; padding:3px 7px; border:1px solid #1B3A6B; border-radius:0; background:#1B3A6B; color:#fff; font:inherit; font-size:12px; font-weight:700; line-height:1.3; cursor:pointer; white-space:nowrap; } /* r378 */
    #qCart .qc-etabtn:hover { background:#14305c; } #qCart .qc-etabtn:disabled { opacity:.6; cursor:default; }
    #qCart .qc-etah { font-size:11px; line-height:1.2; color:#9ca3af; padding-bottom:3px; white-space:nowrap; }`);
// 자동 조회 끔. 규격이 바뀌면 옛 품번의 회색 납기는 지운다
rep(`    if(key) _setaQueue(c);   // r359`,`    if(_setaAuto(c)) _setaPut(c, _setaVal(c,_setaRes[_setaKey(c)])); else delete c.smcEta;   // r378`);
rep(`renderQCart(); _setaQueue(c);   // r359`,`renderQCart();`);
rep(`    _setaQueue(_qCart[_qCart.length-1]);   // r359\n`,``);
rep(`else { delete _sc.smcEta; if(_sc.eta) _setaQueue(_sc); } }`,`else delete _sc.smcEta; }`);
rep(`      if(p.eta && !c.eta){ c.eta=p.eta; if(p.smcEta) c.smcEta=p.smcEta; }   // r359`,`      if(p.eta && !c.eta && !_setaAuto(p)) c.eta=p.eta;   // r378`);
rep(`        if(!p.eta && src.eta){ p.eta=src.eta; if(src.smcEta) p.smcEta=src.smcEta; }   // r359`,`        if(!p.eta && src.eta && !_setaAuto(src)) p.eta=src.eta;   // r378`);
rep(`  // 규격·수량을 적은 줄을 모아 두었다가 한 번에 조회 (빈 칸과 자동으로 넣은 칸만 바뀐다)`,`  // r378: 조회는 [납기 조회]를 누를 때. 여기로는 이미 조회한 줄의 수량을 바꿨을 때만 온다`);
rep(`mail/worker.js(v12)로 바꿔 주세요`,`저장소 mail/worker.js 최신본으로 바꿔 주세요`);
// 적힌 납기와 조회 결과가 다르면 그 줄 밑에 작게
rep(`  function _setaBar(){
    var el=document.getElementById('qSmcBar'); if(!el) return;`,`  function _setaHints(){
    var b=document.getElementById('qSmcEtaBtn'); if(b){ b.disabled=_setaBusy; b.textContent=_setaBusy?'조회 중…':'납기 조회'; }
    document.querySelectorAll('#qCart .qcart-tbl tbody tr').forEach(function(tr,i){
      var inp=tr.querySelector('input[data-mf="eta"]'), c=_qCart[i]; if(!inp||!c) return;
      var v=_setaRow(c)?_setaVal(c,_setaRes[_setaKey(c)]):'', h=inp.parentNode.querySelector('.qc-etah'), on=v && v!==(c.eta||'');
      if(!on){ if(h) h.remove(); return; }
      if(!h){ h=document.createElement('div'); h.className='qc-etah'; inp.parentNode.appendChild(h); }
      h.textContent='조회 '+v;
    });
  }
  function _setaBar(){
    try{ _setaHints(); }catch(_e){}
    var el=document.getElementById('qSmcBar'); if(!el) return;`);
rep(`    qCartFieldNoRender(i,'eta',_sv||el.value);`,`    setTimeout(_setaHints,0);\n    qCartFieldNoRender(i,'eta',_sv||el.value);`);
fs.writeFileSync(OUT,s); console.log('ok');
