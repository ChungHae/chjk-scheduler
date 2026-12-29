// r362 적용기 — 자동 예상납기를 회색 글씨(placeholder)로. 직접 적으면 사라지고, 지우면 다시 나온다. 견적서에는 회색 문구 그대로 들어간다(c.eta). r359 위에.
// 사용: node apply_r362.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('/* r362 */')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,90)); s=s.replace(a,()=>b); }
rep(`    #qCart .qc-in::placeholder { color:#c7d0da; }`,`    #qCart .qc-in::placeholder { color:#c7d0da; }\n    #qCart .qc-in[data-mf="eta"]::placeholder { color:#9ca3af; opacity:1; } /* r362 */`);
rep(`data-mf="eta" autocomplete="off" value="'+esc(c.eta||'')+'" oninput=`,`data-mf="eta" autocomplete="off" value="'+(_setaAuto(c)?'':esc(c.eta||''))+'" placeholder="'+(_setaAuto(c)?esc(c.eta):'')+'" oninput=`);
rep(`    if(inp) inp.value=v;   // 다시`,`    if(inp){ inp.value=''; inp.placeholder=v; if(inp.parentNode) inp.parentNode.title=v; }   // r362 회색 글씨. 다시`);
rep(`  window.qCartEtaInput = function(i, el){
    qCartFieldNoRender(i,'eta',el.value);`,`  window.qCartEtaInput = function(i, el){
    var _sc=_qCart[i], _sv='';   // r362: 적으면 직접 쓴 납기, 다 지우면 조회 결과가 회색으로 다시
    if(_sc){ if(String(el.value||'').trim()==='' && _setaRow(_sc)){ _sv=_setaVal(_sc,_setaRes[_setaKey(_sc)])||(_setaAuto(_sc)?_sc.eta:''); if(_sv) _sc.smcEta=_sv; else { delete _sc.smcEta; if(_sc.eta) _setaQueue(_sc); } } else delete _sc.smcEta; el.placeholder=_sv; }
    qCartFieldNoRender(i,'eta',_sv||el.value); if(el.parentNode) el.parentNode.title=_sv||el.value;`);
rep(`var inp=(g[r]||[])[c]; cells.push(inp?String(inp.value||''):''); } lines.push(cells.join('\\t')); } return lines.join('\\n'); }
  function _qgSetInput`,`var inp=(g[r]||[])[c]; cells.push(inp?String(inp.value||(inp.getAttribute('data-mf')==='eta'?inp.placeholder:'')||''):''); } lines.push(cells.join('\\t')); } return lines.join('\\n'); }
  function _qgSetInput`);
fs.writeFileSync(OUT,s); console.log('ok');
