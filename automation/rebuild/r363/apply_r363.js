// r363 적용기 — 발주처 목록을 _PO_V 한 곳으로 모으고 TPC 탭 추가 (발주 연결 전: 품목만 모음). 사용: node apply_r363.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('/* r363 */')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
rep(`  var _PO_V=[['ds','SMC (대성)'],['cdc','CDC'],['nt','NITTA MOORE']];`,
`  /* r363 */ // 발주처는 이 표에만 더한다: [줄 표시 v, 탭 이름, 짧은 이름, 메이커 이름 규칙(없으면 기본 발주처), 바로 발주가 연결됐는지]
  var _PO_V=[['ds','SMC (대성)','대성',null,true],['cdc','CDC','CDC',/CDC|씨디씨/,true],['nt','NITTA MOORE','NITTA MOORE',/NITTA|닛다|니타/,false],['tpc','TPC','TPC',/TPC|티피씨/,false]];
  function _poVDef(v){ return _PO_V.find(function(x){ return x[0]===v; })||_PO_V[0]; }`);
rep(`{ return v==='cdc'?'CDC':v==='nt'?'NITTA MOORE':'대성'; }`,`{ return _poVDef(v)[2]; }`);
rep(`    return /CDC|씨디씨/.test(m)?'cdc':/NITTA|닛다|니타/.test(m)?'nt':'ds';`,`    var hit=_PO_V.find(function(x){ return x[3]&&x[3].test(m); }); return hit?hit[0]:'ds';`);
rep(`_ds.vt=['ds','cdc','nt'].find(function(v){ return _poVLines(v).length; })||'ds';`,`_ds.vt=(_PO_V.find(function(x){ return _poVLines(x[0]).length; })||_PO_V[0])[0];`);
rep(`      if(v==='nt') return '<tr>'+head`,`      if(!_poVDef(v)[4]) return '<tr>'+head`);
rep(`rows=_poCdcRows(v), nt=v==='nt';`,`rows=_poCdcRows(v), nt=!_poVDef(v)[4];`);
rep(`color:#b45309">NITTA MOORE 발주 기능은 아직 없습니다.`,`color:#b45309">'+_poVName(v)+' 발주 기능은 아직 없습니다.`);
fs.writeFileSync(OUT,s); console.log('ok');
