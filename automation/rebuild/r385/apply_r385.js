// r385 적용기 — r382 마진율 칸에서 '12.5%' 끝이 '(실 18.8%)' 앞에서 잘리는 것 고침: 칸 110→130px, (실 %) 앞뒤 여백 줄임.
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
rep("<col style=\"width:110px\">${_qColsColAt('margin')}","<col style=\"width:130px\">${_qColsColAt('margin')}",'col');
rep("min-width:${1140+_nameW","min-width:${1160+_nameW",'minw');
rep("flex-shrink:0;font-size:12px;color:#1d4ed8;font-weight:700;white-space:nowrap;padding-right:5px","flex-shrink:0;font-size:12px;color:#1d4ed8;font-weight:700;white-space:nowrap;padding:0 4px 0 2px",'tag');
fs.writeFileSync(OUT,s); console.log('ok');
