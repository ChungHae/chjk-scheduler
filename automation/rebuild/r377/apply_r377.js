// r377 적용기 — (사용자 12-29) CDC 하위 카테고리: '주문 목록' → '발주 현황', 가격·재고 바로 오른쪽으로.
// 발주 화면 안내의 'CDC 주문 목록' 도 'CDC 발주 현황' 으로. 사용: node apply_r377.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
rep("var _CDC_TABS=[['stock','가격·재고'],['purchases','매입 내역'],['taxbills','세금계산서'],['payable','외상매입금'],['orders','주문 목록']];",
    "var _CDC_TABS=[['stock','가격·재고'],['orders','발주 현황'],['purchases','매입 내역'],['taxbills','세금계산서'],['payable','외상매입금']];   // r377",'tabs');
rep("<thead><tr><th>주문 목록</th></tr></thead>","<thead><tr><th>발주 현황</th></tr></thead>",'wait head');
const n=s.split('CDC 주문 목록').length-1; s=s.split('CDC 주문 목록').join('CDC 발주 현황'); console.log('CDC 주문 목록 → 발주 현황', n);
fs.writeFileSync(OUT,s); console.log('ok');
