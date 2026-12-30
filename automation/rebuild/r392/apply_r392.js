// r392 적용기 — (사용자 12-30) 마진율 옆 '(실 %)' 없앰. 마진율 칸은 원래 70px, 규격 칸이 그만큼 다시 넓어짐. 아래 실 마진 칸은 그대로.
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
rep(`if(_rb!=null){ var _rTag='<span class="qc-real"`,`if(false && _rb!=null){ var _rTag='<span class="qc-real"`,'tag');
rep("<col style=\"width:115px\">${_qColsColAt('margin')}","<col style=\"width:70px\">${_qColsColAt('margin')}",'col');
rep("min-width:${1145+_nameW+_etaW+90*_nC}px","min-width:${1100+_nameW+_etaW+90*_nC}px",'minw');
fs.writeFileSync(OUT,s); console.log('ok');
