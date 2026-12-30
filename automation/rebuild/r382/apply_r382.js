// r382 적용기 — (사용자 12-30) 견적 실 마진 표시 위치
//  ① 마진율 칸 70→110px (규격 칸이 그만큼 줄어듦), 실 마진율은 마진율 옆에 '(실 **%)' 로
//  ② 표 오른쪽 아래 실 마진금액·실 마진율을 합계 칸 안 왼쪽 빈자리로
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
// ① 칸 너비
rep("<col style=\"width:70px\">${_qColsColAt('margin')}","<col style=\"width:110px\">${_qColsColAt('margin')}",'margin col');
rep("min-width:${1100+_nameW+_etaW+90*_nC}px","min-width:${1140+_nameW+_etaW+90*_nC}px",'min-width');
// ① 실 마진 — 아래 줄 대신 옆에 (경고 표시를 먼저 입힌 뒤 감싼다)
const oldR="      if(_rb!=null) cMg+='<div title=\"SMC 대성 DC 35% 매입 기준 실제 마진 (매입 '+_qFmt(_rb)+'원)\" style=\"font-size:10.5px;line-height:1;padding:0 5px 3px;text-align:right;color:#1d4ed8;font-weight:700\">실 '+_lmPct(_rm)+'</div>';   // r319\n";
rep(oldR,'','old real line');
const wMg="      if(_wMg) cMg=cMg.replace('<input ','<input title=\"마진율 5% 이하 — 확인 필요\" ').slice(0,-2)+_wSt+'\">';   // r316\n";
rep(wMg, wMg+"      if(_rb!=null){ var _rTag='<span class=\"qc-real\" title=\"SMC 대성 DC 35% 매입 기준 실제 마진 (매입 '+_qFmt(_rb)+'원)\" style=\"flex-shrink:0;font-size:12px;color:#1d4ed8;font-weight:700;white-space:nowrap;padding-right:5px\">(실 '+_lmPct(_rm)+')</span>';   // r382: 마진율 옆에 (실 %)\n"
  +"        cMg=_m?('<div style=\"display:flex;align-items:center\">'+cMg.replace('<input ','<input style=\"flex:1;min-width:0\" ').replace(/ style=\"flex:1;min-width:0\" ([^>]*?)style=\"/,' $1style=\"flex:1;min-width:0;')+_rTag+'</div>'):(cMg+' '+_rTag); }\n",'wMg');
// ② 실 마진 블록을 합계 칸 왼쪽으로
const a="<div style=\"display:flex;flex-direction:column;gap:6px;font-size:14px;color:#6b7280;font-weight:400;max-width:250px;margin-left:auto\"><div style=\"display:flex;justify-content:space-between;gap:14px\"><span>총 구매금액</span>";
rep(a, "<div style=\"display:flex;align-items:center;gap:28px\">${_qRealBox}"+a.replace('margin-left:auto','margin-left:auto;flex:1'),'sum open');
const i0=s.indexOf("${_rN.n?(function(){ var _rbT=totalBuy-_rN.save"); if(i0<0) throw new Error('real block');
const endTok="})():''}</div></td>"; const i1=s.indexOf(endTok,i0); if(i1<0) throw new Error('real end');
const blk=s.slice(i0+2, i1+7);   // _rN.n?(function(){...})():''
s=s.slice(0,i0)+"</div></div></td>"+s.slice(i1+endTok.length);
let fn=blk.replace('border-top:1px dashed #c7d2fe;padding-top:6px;display:flex;flex-direction:column;gap:4px;color:#1d4ed8','display:flex;flex-direction:column;gap:6px;color:#1d4ed8;font-size:14px;min-width:230px;padding-right:22px;border-right:1px dashed #c7d2fe');
const anchor="    el.innerHTML=`${_wBar}${_rBar}";
rep(anchor,"    var _qRealBox=("+fn+");   // r382: 실 마진은 합계 칸 왼쪽\n"+anchor,'anchor');
fs.writeFileSync(OUT,s); console.log('ok');
