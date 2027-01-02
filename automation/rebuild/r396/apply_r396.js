// r396 적용기 — LOT품을 수량 하나씩 확인하는 방식으로. r383(01-02) 위에만. 사용: node apply_r396.js <in.html> <out.html>
const fs=require('fs'),path=require('path'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('(r396:')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,100)); s=s.split(a).join(b); }
const R=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
rep(R('../r383/module_r383.js'), R('module_r396.js')); rep(R('../r383/style_r383.css'), R('style_r396.css'));
// 품번을 새로 넣으면 LOT품인지 한 번 묻는다
rep(`    try{ if(_qgFillFromLedger(i)){ _qMarkPriceSrc(c); return 'filled'; } }catch(_e){}\n`, `    _lotAsk(c);   // r396\n    try{ if(_qgFillFromLedger(i)){ _qMarkPriceSrc(c); return 'filled'; } }catch(_e){}\n`);
rep(`    _lotPrice(_qCart[_qCart.length-1]);   // r383\n`, `    _lotPrice(_qCart[_qCart.length-1]); _lotAsk(_qCart[_qCart.length-1]);   // r383 · r396\n`);
rep(`    _lotPrice(c);   // r383\n    _qCartSave(); _qcsHide(); renderQCart();`, `    _lotPrice(c); _lotAsk(c);   // r383 · r396\n    _qCartSave(); _qcsHide(); renderQCart();`);
rep(`    try{ await _qFlushLedgerFromCart(); }catch(_le){}`, `    try{ await _lotFlush(); }catch(_le){}   // r396: 직접 적은 LOT품 가격을 그 수량으로 등록\n    try{ await _qFlushLedgerFromCart(); }catch(_le){}`);
rep(`      if(_priceSyncMap){ var _pv=_priceSyncMap[_pKey(c.spec)];`, `      if(_priceSyncMap && !_lotOf(c)){ var _pv=_priceSyncMap[_pKey(c.spec)];`);
// E가 조회 결과의 'LOT관리품'
rep(`var line=rest.join(' '); put(pn, e,`, `var line=rest.join(' '); if(/LOT\\s*관리/i.test(line)) _lotMark(pn); put(pn, e,`);
rep(`line=seg.join(' '); put(_egaPn(tk[p]), e,`, `line=seg.join(' '); if(/LOT\\s*관리/i.test(line)) _lotMark(tk[p]); put(_egaPn(tk[p]), e,`);
rep(`if(r&&r.old) s+=' · 구형 품번';`, `if(r&&r.old) s+=' · 구형 품번'; if(_lotOf({spec:o.pn})) s+=' · LOT품 — 수량별로 가격 확인';`);
rep(`add=p.items.filter(function(it){ if(it.blocked) return false;`, `add=p.items.filter(function(it){ if(it.blocked || _lotOf({spec:it.pn})) return false;`);
// 글
if(s.includes(`'수량 구간마다 다른 가격'`)) rep(`_lotOf(c)?'LOT품 구간 가격':'LOT품으로 등록','수량 구간마다 다른 가격'`, `_lotOf(c)?'LOT품 수량별 가격':'LOT품으로 등록','수량마다 다른 가격'`);
rep(`_lotOf(_qCart[i])?'LOT품 구간 가격':'LOT품으로 등록 <span style="color:#9ca3af;font-size:11px">· 수량 구간별 가격</span>'`, `_lotOf(_qCart[i])?'LOT품 수량별 가격':'LOT품으로 등록 <span style="color:#9ca3af;font-size:11px">· 수량마다 다른 가격</span>'`);
rep(`누르면 구간 가격을 고칩니다`, `누르면 수량별 가격을 고칩니다`); rep(`data-tip="LOT품 구간 가격" aria-label="LOT품 구간 가격"`, `data-tip="LOT품 수량별 가격" aria-label="LOT품 수량별 가격"`);
fs.writeFileSync(OUT,s); console.log('ok');
