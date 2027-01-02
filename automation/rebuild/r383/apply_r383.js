// r383 적용기 — LOT품 표시 + 수량 구간별 가격. 사용: node apply_r383.js <in.html> <out.html>  (test·live 공용, 이미 있으면 그대로)
const fs=require('fs'),path=require('path'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,100)); s=s.split(a).join(b); }
const R=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
if(s.includes('// ─── r383:')){   // 이미 있으면 모듈·CSS 만 새 것으로 (01-02 구간 판매가)
  const cut=(a,b,nw)=>{ const p=s.indexOf(a), q=s.indexOf(b,p); if(p<0||q<0||s.indexOf(a,p+1)>=0) throw new Error('갱신 자리 '+a); s=s.slice(0,p)+nw+s.slice(q); };
  cut('  // ─── r383:','  // ─── r269: SMC 확인 — SMC 품번조회에',R('module_r383.js')); const re=/    \/\* r383 LOT품 \*\/\n[\s\S]*?#lotOverlay button\.x[^\n]*\n/; if(!re.test(s)) throw new Error('css 갱신'); s=s.replace(re,()=>R('style_r383.css'));
  fs.writeFileSync(OUT,s); console.log('updated'); process.exit(0); }
const A={ mod:`  // ─── r269: SMC 확인 — SMC 품번조회에` }; rep(A.mod, R('module_r383.js')+A.mod);
{ const m=s.match(/^    #qCart \.qc-in \{[^\n]*\n/m); if(!m) throw new Error('css'); rep(m[0], R('style_r383.css')+m[0]); }
// 가격표 읽기: LOT품은 한 가격으로 연동하지 않고 구간표로
rep(`    var map={};\n    var mk=(priceMakers||[]).filter(`, `    var map={}, lots={};   // r383\n    var mk=(priceMakers||[]).filter(`);
rep(`        if(r.st==='차단품') return;\n`, `        if(r.st==='차단품') return;\n        if(_lotIs(r)){ _lotAdd(lots, r, mk[i].id); return; }   // r383\n`);
rep(`_priceSyncMap=map; _priceSyncReady=true; return map;`, `try{ await _lotRest(lots, mk); }catch(_e){} _lotMap=lots; setTimeout(_lotRefresh,0);   // r383\n    _priceSyncMap=map; _priceSyncReady=true; return map;`);
rep(`if(m){ m.count=_merged.length; } else { priceMakers.push({id:id,name:nm,count:_merged.length}); }`, `if(m){ m.count=_merged.length; } else { priceMakers.push({id:id,name:nm,count:_merged.length}); }\n          var _lm=priceMakers.find(function(x){ return x.id===id; }); if(_lm){ if(_merged.some(_lotIs)) _lm.lot=1; else delete _lm.lot; }   // r383`);
// 견적: 수량·규격이 바뀔 때
{ const a='_qCartSave(); if(_setaAuto(_qCart[i])||_setaRows.has(_qCart[i])) _setaQueue(_qCart[i]);', n=s.split(a).length-1; if(n!==2) throw new Error('qty x'+n); s=s.split(a).join('_lotQty(_qCart[i]); '+a); }   // qCartQty · qCartQtyAdj
rep(`ex.qty=(Number(ex.qty)||1)+1; _qCartSave();`, `ex.qty=(Number(ex.qty)||1)+1; _lotQty(ex); _qCartSave();`);
rep(`    try{ _qCartCopyAbove(_qCart.length-1); }catch(_e){}   // r194: 위에 같은 규격이 있으면 그 가격으로\n`, `    try{ _qCartCopyAbove(_qCart.length-1); }catch(_e){}   // r194: 위에 같은 규격이 있으면 그 가격으로\n    _lotPrice(_qCart[_qCart.length-1]);   // r383\n`);
rep(`    try{ _qCartCopyAbove(i); }catch(_e){}   // r194: 위에 같은 규격이 있으면 그 가격으로\n    _qCartSave(); _qcsHide(); renderQCart();`, `    try{ _qCartCopyAbove(i); }catch(_e){}   // r194: 위에 같은 규격이 있으면 그 가격으로\n    _lotPrice(c);   // r383\n    _qCartSave(); _qcsHide(); renderQCart();`);
rep(`    _qMarkPriceSrc(c);   // r200\n    return true;\n  }\n  var _QPASTE_MAX`, `    _qMarkPriceSrc(c);   // r200\n    _lotPrice(c);   // r383\n    return true;\n  }\n  var _QPASTE_MAX`);
rep(`    try{ if(_qCartCopyAbove(i)){ _qMarkPriceSrc(c); return 'filled'; } }catch(_e){}\n`, `    try{ if(_qCartCopyAbove(i)){ _qMarkPriceSrc(c); _lotPrice(c); return 'filled'; } }catch(_e){}\n    if(_lotOf(c)){ if(_qHasAnyPrice(c)) _qClearRowPrices(c); if(_lotPrice(c)) return 'filled'; }   // r383: 원장에 없는 LOT품\n`);
// 같은 규격 자동 맞춤·원장 저장에서 제외
{ const F='  function _qCartCopyAbove(i){', p=s.indexOf(F); if(p<0||s.indexOf(F,p+1)>=0) throw new Error('copyAbove'); const k="    var key=_qRowKey(c.spec||''); if(!key) return false;\n", q=s.indexOf(k,p); if(q<0||q-p>400) throw new Error('copyAbove key');
  s=s.slice(0,q)+`    if(_lotOf(c)) return false;   // r383\n`+s.slice(q); }
{ const F='  function _qCartSyncSameSpec(){', p=s.indexOf(F), k="      var k=_qRowKey(c.spec||''); if(!k) continue;\n", q=s.indexOf(k,p); if(p<0||q<0||q-p>500) throw new Error('sync'); s=s.slice(0,q)+`      if(_lotOf(c)) continue;   // r383\n`+s.slice(q); }
{ const F='  function _qCartSpreadTargets(i){', p=s.indexOf(F), k="    var key=_qRowKey(c.spec||''); if(!key) return [];\n", q=s.indexOf(k,p); if(p<0||q<0||q-p>300) throw new Error('spread'); s=s.slice(0,q)+`    if(_lotOf(c)) return [];   // r383\n`+s.slice(q); }
rep(`      if(!c || c.once) return;                 // 일회성`, `      if(!c || c.once || _lotOf(c)) return;     // r383 LOT품은 원장에 한 가격으로 두지 않는다 · 일회성`);
// 표시
rep(`if(!c.pl && hasSell && _hasBuy && Number(c.e)>0 && _qhMakerOf(c).cls==='SMC'){ var _rb0`, `if(!c.pl && !_lotOf(c) && hasSell && _hasBuy && Number(c.e)>0 && _qhMakerOf(c).cls==='SMC'){ var _rb0`);   // LOT품은 대성 DC 35% 로 사는 품목이 아니다
{ const m=s.match(/^      var cSpec=\(_m\?[^\n]*;\n/m); if(!m) throw new Error('cSpec'); rep(m[0], m[0]+`      cSpec+=_lotChip(c,i);   // r383\n`); }
rep(`var tags=[]; if(c.small)`, `var tags=[]; if(_lotOf(c)){ var _lt=_lotTier(_lotOf(c),q); tags.push('LOT품'+(_lt?' '+_lotTxt(_lt):'')); } if(c.small)`);
rep(`      +it('행 삽입 (I)'`, `      +it(_lotOf(_qCart[i])?'LOT품 구간 가격':'LOT품으로 등록 <span style="color:#9ca3af;font-size:11px">· 수량 구간별 가격</span>','lotEdit('+i+')','#1B3A6B')\n      +it('행 삽입 (I)'`);
{ const k="    if(!c.altOf && _apOkPn(_apPn(c.spec))) h+=it('qAltFind('+i+')'"; if(s.includes(k)) rep(k, "    if(!c.altOf) h+=it('lotEdit('+i+')',_lotOf(c)?'LOT품 구간 가격':'LOT품으로 등록','수량 구간마다 다른 가격');   // r383\n"+k); }   // 규격 칸 우클릭 메뉴(r262)는 test 에만
// 가격확인
rep(`        var _buyNum=null;`, `        var _lot=_lotIs(r), _buyNum=(_lot&&!blocked&&_directBuy!=null)?_directBuy:null;   // r383`);
rep(`          if(_isSMC){ if(!_smcLocked && _egaP>0) _buyG=`, `          if(_lot && _hasBuy) _buyG=_buyNum;   // r383\n          else if(_isSMC){ if((_lot||!_smcLocked) && _egaP>0) _buyG=`);
rep(`locked:(_isSMC&&_smcLocked)});`, `locked:(_isSMC&&_smcLocked&&!_lot)});`);
rep(`          +td(r.st?('<span class="pc-st-txt" style="display:inline-block;max-width:100%">'+esc(r.st)+'</span>'):''`, `          +td(_lot?('<span class="pc-st-txt" role="button" title="누르면 구간 가격을 고칩니다" data-sp="'+esc(r.spec).replace(/"/g,'&quot;')+'" onclick="lotEdit(null,this.dataset.sp,_priceMkId())" style="display:inline-block;max-width:100%;color:#1B3A6B;font-weight:700;text-decoration:underline;cursor:pointer">'+esc(r.st)+'</span>'):r.st?('<span class="pc-st-txt" style="display:inline-block;max-width:100%">'+esc(r.st)+'</span>'):''`);
rep(`  window.priceSearch=function(){`, `  window._priceMkId=function(){ return _priceMakerId; };   // r383\n  window.priceSearch=function(){`);
rep(`      +'<span style="flex:1"></span>'\n      +(_isAdmin()?'<button class="qic" onclick="priceOpenUpload()"`, `      +'<span style="flex:1"></span>'\n      +((makers.length&&!_isViewer())?'<button class="qic" onclick="lotEdit(null,document.getElementById(\\'priceSpec\\').value,_priceMkId())" data-tip="LOT품 구간 가격" aria-label="LOT품 구간 가격" style="border-color:#a9bcd6;color:#1B3A6B;font-size:10px;font-weight:700;padding:0">LOT</button>':'')   // r383\n      +(_isAdmin()?'<button class="qic" onclick="priceOpenUpload()"`);
fs.writeFileSync(OUT,s); console.log('ok');
