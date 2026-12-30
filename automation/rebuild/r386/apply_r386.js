// r386 적용기 — (사용자 12-30) ① 합계 칸: 실 마진(왼쪽)·합계(오른쪽) 구분선을 가운데로, 왼쪽 글씨를 오른쪽과 같은 모양·같은 높이(위에서부터)로
//  ② [납기 조회] 버튼은 머리칸에 두고 작게, '예상납기' 옆 한 줄로
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
// ① 왼쪽 상자
rep(`style="display:flex;flex-direction:column;gap:6px;color:#1d4ed8;font-size:14px;min-width:230px;padding-right:22px;border-right:1px dashed #c7d2fe"><div style="display:flex;justify-content:space-between;gap:14px"><span>실 마진금액 <span style="font-size:11px;color:#6b7280">(SMC 대성 35%)</span></span><span><b>'+_qFmt(_rp)+'</b>원</span></div><div style="display:flex;justify-content:space-between;gap:14px"><span>실 마진율</span><span><b>'+(_rpp!=null?_rpp.toFixed(1):'-')+'</b>%</span></div></div>'`,
    `style="display:flex;flex-direction:column;gap:6px;font-size:14px;color:#6b7280;font-weight:400;flex:1;min-width:0;padding-right:22px;border-right:1px solid #d3dce6"><div style="display:flex;justify-content:space-between;gap:14px"><span>실 마진금액 <span style="font-size:11px;color:#9ca3af">(SMC 대성 35%)</span></span><span><span style="color:#1B3A6B;font-weight:700">'+_qFmt(_rp)+'</span>원</span></div><div style="display:flex;justify-content:space-between;gap:14px"><span>실 마진율</span><span><span style="color:#1B3A6B;font-weight:700">'+(_rpp!=null?_rpp.toFixed(1):'-')+'</span>%</span></div></div>'`,'left box');   // r386
rep(`<div style="display:flex;align-items:center;gap:28px">\${_qRealBox}<div style="display:flex;flex-direction:column;gap:6px;font-size:14px;color:#6b7280;font-weight:400;max-width:250px;margin-left:auto;flex:1">`,
    `<div style="display:flex;align-items:stretch">\${_qRealBox}<div style="display:flex;flex-direction:column;gap:6px;font-size:14px;color:#6b7280;font-weight:400;\${_qRealBox?'flex:1;min-width:0;padding-left:22px':'max-width:250px;margin-left:auto;flex:1'}">`,'right box');
// ② [납기 조회] 버튼: 작게 만들어 '예상납기' 옆에 한 줄로
rep('style="padding:6px 2px;text-align:center;white-space:nowrap">예상납기<br><button type="button" id="qSmcEtaBtn" class="qc-etabtn"',
    'style="padding:8px 2px;text-align:center;white-space:nowrap">예상납기 <button type="button" id="qSmcEtaBtn" class="qc-etabtn qc-etasm"','eta btn');
rep('.qc-etabtn { margin-top:4px;', '.qc-etabtn.qc-etasm { margin:0 0 0 4px; padding:1px 5px; font-size:11px; line-height:1.3; vertical-align:middle; } /* r386 */\n    .qc-etabtn { margin-top:4px;','css');
fs.writeFileSync(OUT,s); console.log('ok');
