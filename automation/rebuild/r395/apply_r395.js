// r395 적용기 — [예상납기 자동 문구] 설정에 '물류 재고 부족·없음' 칸(기본 2~4주 예상). 대체 제안의 예상 납기에 쓴다. 견적표 칸은 r390 대로 비움.
// 사용: node apply_r395.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('// r395')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,90)); s=s.split(a).join(b); }
if(!s.includes('function _apEtaOf(')) throw new Error('대체 제안이 아직 없음 — 쓰이는 곳이 없어 넣지 않는다');
rep(`_ETA_KEYS=['logi'],`,`_ETA_KEYS=['logi','jp'],`);
rep(`      +'<div style="font-size:11.5px;color:#6b7280">물류 재고가 모자라거나 없는 줄은 예상납기를 비워 둡니다.</div>'`,
`      +row('jp','물류 재고 부족·없음','')   // r395
      +'<div style="font-size:11.5px;color:#6b7280;line-height:1.6">부족·없음 문구는 대체 제안의 예상 납기에 들어갑니다. 견적표의 예상납기 칸은 비워 둡니다.</div>'`);
fs.writeFileSync(OUT,s); console.log('ok');
