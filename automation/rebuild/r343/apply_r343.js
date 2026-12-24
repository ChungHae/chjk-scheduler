// r343 적용기 — (사용자 12-24) 기간 버튼은 받아 둔 기록에서 거르기만 (서버에서 새로 받지 않음)
const fs=require('fs'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r343: 기간 버튼은 거르기만')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
rep(`    var D=_dso.data||{}; var mf=D.minFrom||'';
    if(!_dso.busy && (!mf || from<mf)) _dsoSync(from, mf && mf>from ? mf : to, true);   // 아직 안 받은 앞 기간은 자동으로 받기
`, `    // r343: 기간 버튼은 거르기만 — 새로 받는 것은 [새로 받기]로만
`);
fs.writeFileSync(OUT,s); console.log('ok');
