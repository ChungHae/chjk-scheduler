// r349 적용기 — (사용자 12-28) 업체동향 첫 칸에 '회계 건강성'(DART 매주 자동 + 직접 입력). r346 덩어리 위에 얹는다.
//   자료: automation/dart_fin.py + .github/workflows/dart-fin-sync.yml 이 {_FB_PATH}_trend/{키}/fin 에 쓴다. 손 입력은 finm.
// 사용: node apply_r349.js <입력.html> <출력.html>
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const [,,IN,OUT]=process.argv; const s=fs.readFileSync(IN,'utf8');
const A='  // ─── r294: 업체동향 — 거래 흐름', B='  // ─── r305: 회의록 — 작성 완료 표시';
const BASE='a91805a0b5b3df569be246e5054afb7d62fe279c8766030434e958158f817a40';
const i=s.indexOf(A), j=s.indexOf(B); if(i<0||j<i||s.indexOf(A,i+1)>=0||s.indexOf(B,j+1)>=0) throw new Error('R349 FAIL 자리');
const old=s.slice(i,j), nw=fs.readFileSync(path.join(__dirname,'trend_block.js'),'utf8');
if(old===nw){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
const h=crypto.createHash('sha256').update(old).digest('hex'); if(h!==BASE) throw new Error('R349 FAIL 바탕이 다름 '+h);
fs.writeFileSync(OUT, s.slice(0,i)+nw+s.slice(j)); console.log('r349 ok');
