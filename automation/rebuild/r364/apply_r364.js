// r364 적용기 — NITTA MOORE·TPC 탭: 품번·수량 복사, 엑셀 받기. r363 위에. 사용: node apply_r364.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('/* r364 */')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
rep(`    if(nt) return h+'<div class="po-sec"><div class="po-msg" style="color:#b45309">'+_poVName(v)+' 발주 기능은 아직 없습니다. 지금은 품목만 따로 모아 보여 줍니다.</div></div>';`,
`    if(nt) return h+'<div class="po-sec"><div class="po-sh">③ 발주 자료</div><div class="po-msg"><button class="btn btn-primary" onclick="poListCopy(\\''+v+'\\')">품번·수량 복사</button> <button class="btn" onclick="poListXlsx(\\''+v+'\\')">엑셀 받기</button>'
      +'<div style="margin-top:8px;color:#b45309">'+_poVName(v)+' 발주 기능은 아직 없습니다. '+(_poVDef(v)[5]||'')+'</div></div></div>';`);
rep(`/NITTA|닛다|니타/,false]`,`/NITTA|닛다|니타/,false,'보안 프로그램을 실행하고 닛다 발주 사이트에 접속해 직접 넣어 주세요.']`);
rep(`/TPC|티피씨/,false]`,`/TPC|티피씨/,false,'TPC 발주 프로그램(KSystem)에서 직접 넣어 주세요.']`);
rep(`  function _poOtherSecs(v){`,`  /* r364 */ // 바로 발주가 안 되는 발주처에 넘길 자료
  window.poListCopy=function(v){
    var L=_poVLines(v); if(!L.length) return; var t=L.map(function(l){ return l.pn+'\\t'+l.qty; }).join('\\r\\n');
    var fin=function(ok){ _mtToast(ok?_poVName(v)+' '+L.length+'품목 복사됨':'복사하지 못했습니다. 엑셀 받기를 써 주세요.'); };
    var fb=function(){ var ta=document.createElement('textarea'); ta.value=t; ta.style.cssText='position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); var ok=false; try{ ok=document.execCommand('copy'); }catch(e){} document.body.removeChild(ta); fin(ok); };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function(){ fin(true); }, fb); else fb();
  };
  window.poListXlsx=function(v){
    if(typeof XLSX==='undefined'){ showInfoModal('엑셀','엑셀 도구를 아직 불러오지 못했습니다. 잠시 후 다시 눌러 주세요.'); return; }
    var L=_poVLines(v); if(!L.length) return;
    var ws=XLSX.utils.aoa_to_sheet([['품번','수량']].concat(L.map(function(l){ return [l.pn,l.qty]; }))); ws['!cols']=[{wch:28},{wch:8}];
    var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, '발주'); XLSX.writeFile(wb, '발주_'+_poVName(v).replace(/\\s/g,'')+'_'+_cdcKst(0).replace(/-/g,'')+'.xlsx');
  };
  function _poOtherSecs(v){`);
fs.writeFileSync(OUT,s); console.log('ok');
