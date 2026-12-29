// r360 적용기 — 제품 요약을 CDC · NITTA MOORE · CONVUM 까지 (r358 위에). 사용: node apply_r360.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(!s.includes('r358: HTML 견적서')) throw new Error('r358 먼저');
if(s.includes('var _QSM_M=')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
const {R,U}=require('./maker_rules'),q=x=>"'"+x+"'";
const m='{\n'+Object.keys(R).map(k=>'    '+k+':[\n'+R[k].map(r=>'    ['+r[0]+','+q(r[1])+','+q(r[2])+']').join(',\n')+']').join(',\n')+'\n  }';
rep(`  // 품번 → {name, use} · 확인되지 않은`, `  // r360: CDC·NITTA MOORE·CONVUM (제조사 카탈로그 이름)\n  var _QSM_M=${m};\n  Object.assign(_QSM_U,{${Object.keys(U).map(k=>k+':'+q(U[k])).join(',')}});
  function _qsmMk(s, cls){
    var L=_QSM_M[cls], f=function(x){ for(var i=0;i<L.length;i++) if(L[i][0].test(x)) return {name:L[i][1], use:_QSM_U[L[i][2]]||''}; return null; };
    return f(s)||(cls==='CONVUM'&&/^B/.test(s)?f(s.slice(1)):null);   // 국내 CONVUM 품번은 앞에 B 가 붙기도 한다
  }\n  // 품번 → {name, use} · 확인되지 않은`);
rep(`    if(!mk || mk.cls!=='SMC') return null;`, `    if(mk && _QSM_M[mk.cls]) return _qsmMk(s, mk.cls);\n    if(!mk || mk.cls!=='SMC') return null;`);
fs.writeFileSync(OUT,s); console.log('ok', s.length);
