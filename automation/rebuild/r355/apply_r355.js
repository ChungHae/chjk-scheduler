// r355 적용기 — (사용자 12-29) 발주 이름·표 정리.
//  · 소카테고리 '대성 발주' → '발주', '대성 발주현황' → '대성'
//  · 발주처 탭 '닛다' → 'NITTA MOORE', 탭 버튼 너비 통일
//  · 발주 품목 표: 대성가·대성 재고·대성 코드 / CDC 단가·CDC 재고·CDC 코드 → 발주처 공통 '매입가 · 재고 · 품목코드'
//    (지금 고른 발주처 탭이 곧 출처라 칸 이름에서 회사 이름을 뺀다. 칸 순서도 두 표를 같게)
// 사용: node apply_r355.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label,n)=>{ const c=s.split(a).length-1; if(c!==(n||1)) throw new Error(label+': '+c+'곳'); s=s.split(a).join(b); };

rep('<button class="sub-tab" data-page="order">대성 발주</button>','<button class="sub-tab" data-page="order">발주</button>','subtab order');
rep('<button class="sub-tab" data-page="dsstatus">대성 발주현황</button>','<button class="sub-tab" data-page="dsstatus">대성</button>','subtab dsstatus');

rep("var _PO_V=[['ds','대성 (SMC)'],['cdc','CDC'],['nt','닛다']];","var _PO_V=[['ds','대성 (SMC)'],['cdc','CDC'],['nt','NITTA MOORE']];",'tabs');
rep("function _poVName(v){ return v==='cdc'?'CDC':v==='nt'?'닛다':'대성'; }","function _poVName(v){ return v==='cdc'?'CDC':v==='nt'?'NITTA MOORE':'대성'; }",'vname');
rep("닛다 발주 기능은 아직 없습니다. 지금은 품목만 따로 모아 보여 줍니다.","NITTA MOORE 발주 기능은 아직 없습니다. 지금은 품목만 따로 모아 보여 줍니다.",'nt msg');
rep("#pageOrder .po-vseg button{ margin:0; border:none; border-right:1px solid #e4e9f0; background:#fff; color:#475569; padding:3px 12px;","#pageOrder .po-vseg button{ margin:0; border:none; border-right:1px solid #e4e9f0; background:#fff; color:#475569; padding:3px 8px; min-width:118px; text-align:center;",'seg width');

// 대성 표 머리줄
rep("<th>판매가</th><th>대성가</th><th>대성 재고</th><th>대성 코드</th>","<th>판매가</th><th title=\"대리점가 × (1 − 대성 DC)\">매입가</th><th>재고</th><th>품목코드</th>",'ds head');
rep("견적 DC = 1 − 구매가 ÷ E가 · 대성가 = 대리점가 × (1 − 대성 DC)","견적 DC = 1 − 구매가 ÷ E가 · 매입가 = 대성 대리점가 × (1 − 대성 DC)",'ds note');

// CDC 표: 칸 이름 + 순서(매입가·재고·박스·금액·품목코드)는 이미 같은 흐름 → 이름만
rep("<th>판매가</th><th>CDC 단가</th><th>CDC 재고</th><th>박스</th><th>금액</th><th>CDC 코드</th>","<th>판매가</th><th>매입가</th><th>재고</th><th>박스</th><th>금액</th><th>품목코드</th>",'cdc head');
rep("    '#pageOrder .po-vseg button.on{ background:#1B3A6B; color:#fff; font-weight:700; }',","    '#pageOrder .po-vseg button.on{ background:#1B3A6B; color:#fff; font-weight:700; }',\n    '@media (max-width:700px){ #pageOrder .po-vseg button{ min-width:0; padding:3px 7px; font-size:11.5px; } }',",'seg mobile');
rep("대성가 합계 ","매입가 합계 ",'ds foot');
rep("CDC 단가 합계 <b>","매입가 합계 <b>",'cdc foot');
s=s.replace("품목 · 대성가 '+_dsFmt(","품목 · 매입가 '+_dsFmt(");
fs.writeFileSync(OUT,s); console.log('ok');
