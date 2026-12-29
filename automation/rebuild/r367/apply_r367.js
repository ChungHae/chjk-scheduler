// r367 적용기 — 대체 제안 화면에 [품번 정리]. 사용: node apply_r367.js <in.html> <out.html>  (r360·r361 이 들어 있는 파일)
const fs=require('fs'),path=require('path'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('─── r367: 품번 정리')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,90)); s=s.replace(a,()=>b); }
rep(`  window.renderAltPage=function(){`, fs.readFileSync(path.join(__dirname,'module_r367.js'),'utf8')+`  window.renderAltPage=function(){`);
rep(`<button class="btn po-tbtn" onclick="qSetSubTab(\\'quote\\')">← 견적서 작성으로</button></div><div id="apBody">`, `<button class="btn po-tbtn" onclick="ptOpen()">품번 정리</button><button class="btn po-tbtn" onclick="qSetSubTab(\\'quote\\')">← 견적서 작성으로</button></div><div id="apBody">`);
rep(`    var box=document.getElementById('apBody'); if(!box) return; var A=_ap,`, `    if(_pt.on){ _ptPaint(); return; }   // r367\n    var box=document.getElementById('apBody'); if(!box) return; var A=_ap,`);
rep(`  function _apOpen(orig, qty, row){`, `  function _apOpen(orig, qty, row){\n    _pt.on=false;`);
rep(`  window.apSearch=function(){ var p=`, `  window.apSearch=function(){ _pt.on=false; var p=`);
fs.writeFileSync(OUT,s); console.log('ok', s.length);
