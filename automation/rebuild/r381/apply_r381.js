// r381 적용기 — (사용자 12-30) 견적 상단 'SMC n줄 — 대성 DC 35% 매입 기준 실 마진…' 안내 줄 삭제. 실 마진 숫자 표시는 그대로.
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const re=/    var _rBar=_rN\.n\?\('<div class="qc-realbar"[^\n]*?\):'';   \/\/ r319/;
if(!re.test(s)) throw new Error('rBar 줄 없음');
s=s.replace(re,"    var _rBar='';   // r381: 실 마진 안내 줄 삭제 (r319)");
fs.writeFileSync(OUT,s); console.log('ok');
