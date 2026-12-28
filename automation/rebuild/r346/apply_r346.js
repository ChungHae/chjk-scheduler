// r346 적용기 — (사용자 12-28) 업체동향 보강
//   한 달 전과 비교·나빠진 곳 · 최근 6개월 상태 · 소식 모아보기 · 소식 한꺼번에 넣기 · 담당 지정 · 칸 제목 정렬 · 윗줄/표 머리 고정
//   업체동향 코드 덩어리(r294 머리말 ~ r305 머리말 앞)를 trend_block.js 로 통째로 바꾼다.
//   바탕 덩어리가 r345 때와 다르면 멈춘다(다른 대화창의 수정을 덮어쓰지 않게).
// 사용: node apply_r346.js <입력.html> <출력.html>
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const [,,IN,OUT]=process.argv; const s=fs.readFileSync(IN,'utf8');
const A='  // ─── r294: 업체동향 — 거래 흐름', B='  // ─── r305: 회의록 — 작성 완료 표시';
const BASE='80bc5ccc3bbc8b014c4b568cbd3753641252e3dcac52d38d44b77c69ceda9e50';
const i=s.indexOf(A), j=s.indexOf(B); if(i<0||j<i||s.indexOf(A,i+1)>=0||s.indexOf(B,j+1)>=0) throw new Error('R346 FAIL 자리');
const old=s.slice(i,j), nw=fs.readFileSync(path.join(__dirname,'trend_block.js'),'utf8');
if(old===nw){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
const h=crypto.createHash('sha256').update(old).digest('hex'); if(h!==BASE) throw new Error('R346 FAIL 바탕이 다름 '+h);
fs.writeFileSync(OUT, s.slice(0,i)+nw+s.slice(j)); console.log('r346 ok');
