// r387 적용기 — (사용자 12-30) 예상납기·E가 머리칸 버튼: 글씨 '조회', 이름 옆 한 줄, 글씨 상하좌우 가운데, 조금 작게.
//  마진율 옆 (실 %) 작게, 칸 115px. 실 마진금액·율 글씨 색은 원래 파란색으로 (r386 모양·자리는 그대로)
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
// 납기
rep('title="품목을 다 적은 뒤 누르면 SMC 재고로 예상납기를 한꺼번에 조회합니다">납기 조회</button>','title="품목을 다 적은 뒤 누르면 SMC 재고로 예상납기를 한꺼번에 조회합니다">조회</button>','eta text');
rep("b.textContent=_setaBusy?'조회 중…':'납기 조회';","b.textContent=_setaBusy?'…':'조회';",'eta busy');
// E가
rep(`style="padding:6px 2px;text-align:center">E가'+(_egaOn()?'<br><button type="button" id="qEgaBtn" class="qc-etabtn"`,`style="padding:8px 2px;text-align:center;white-space:nowrap">E가'+(_egaOn()?' <button type="button" id="qEgaBtn" class="qc-etabtn qc-etasm"`,'ega hdr');
rep('견적과 가격표에 반영합니다">E가 조회</button>','견적과 가격표에 반영합니다">조회</button>','ega text');
rep("b.disabled=true; b.textContent='확인 중…';","b.disabled=true; b.textContent='…';",'ega busy');
// 작은 버튼 모양: 글씨 가운데
rep('.qc-etabtn.qc-etasm { margin:0 0 0 4px; padding:1px 5px; font-size:11px; line-height:1.3; vertical-align:middle; } /* r386 */',
    '.qc-etabtn.qc-etasm { display:inline-flex; align-items:center; justify-content:center; height:18px; min-width:32px; margin:0 0 0 4px; padding:0 5px; font-size:10.5px; line-height:1; vertical-align:middle; box-sizing:border-box; } /* r386·r387 */','css');
// 실 마진 색 — 파란색으로
rep(`style="display:flex;flex-direction:column;gap:6px;font-size:14px;color:#6b7280;font-weight:400;flex:1;min-width:0;padding-right:22px;border-right:1px solid #d3dce6"><div style="display:flex;justify-content:space-between;gap:14px"><span>실 마진금액 <span style="font-size:11px;color:#9ca3af">(SMC 대성 35%)</span></span><span><span style="color:#1B3A6B;font-weight:700">'+_qFmt(_rp)+'</span>원</span></div><div style="display:flex;justify-content:space-between;gap:14px"><span>실 마진율</span><span><span style="color:#1B3A6B;font-weight:700">'`,
    `style="display:flex;flex-direction:column;gap:6px;font-size:14px;color:#1d4ed8;font-weight:400;flex:1;min-width:0;padding-right:22px;border-right:1px solid #d3dce6"><div style="display:flex;justify-content:space-between;gap:14px"><span>실 마진금액 <span style="font-size:11px;color:#6b7280">(SMC 대성 35%)</span></span><span><span style="color:#1d4ed8;font-weight:700">'+_qFmt(_rp)+'</span>원</span></div><div style="display:flex;justify-content:space-between;gap:14px"><span>실 마진율</span><span><span style="color:#1d4ed8;font-weight:700">'`,'real color');
// 마진율 옆 (실 %) 작게 → 마진율 칸 130→115
rep("flex-shrink:0;font-size:12px;color:#1d4ed8;font-weight:700;white-space:nowrap;padding:0 4px 0 2px","flex-shrink:0;font-size:10.5px;color:#1d4ed8;font-weight:700;white-space:nowrap;padding:0 4px 0 1px;letter-spacing:-0.2px",'real tag');
rep("<col style=\"width:130px\">${_qColsColAt('margin')}","<col style=\"width:115px\">${_qColsColAt('margin')}",'margin col');
rep("min-width:${1160+_nameW","min-width:${1145+_nameW",'minw');
fs.writeFileSync(OUT,s); console.log('ok');
