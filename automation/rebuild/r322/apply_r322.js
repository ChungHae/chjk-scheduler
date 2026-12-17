// r322 적용기 — 발주 화면: 예전 디자인의 색깔 강조는 그대로 (사용자 12-17 "기존 디자인에서 색깔이 들어간 것들은 그대로 색깔 유지")
//  r320 에서 남색으로 바꿨던 주황 강조를 되돌린다: 제목 '대성산업 발주' · 고른 견적 줄 바탕 · '대성 발주 N' 배지 · 대성가 칸 ·
//  지점 고른 버튼 · [대성에 발주] · 최근 대성 발주 주문번호. 모양(각짐·가로 전체·칸선)은 r320/r321 그대로. r321 필요. 마커는 건드리지 않는다.
var fs=require('fs');
function r322Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R322 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["'#pageOrder table.po-tbl tr.po-cur td{ background:#eaf1fb; }',", "'#pageOrder table.po-tbl tr.po-cur td{ background:#fff7ed; }',   // r322 주황", 1, "CUR"],
    ["<span class=\"po-chip\" style=\"color:#2f5288;background:#eaf1fb\" title=\"'+_poA((x.dsOrders", "<span class=\"po-chip\" style=\"color:#c2410c;background:#fff7ed;border:1px solid #fed7aa\" title=\"'+_poA((x.dsOrders", 1, "BADGE"],
    ["<td class=\"r\" style=\"color:#1B3A6B;font-weight:700\" title=\"대리점가", "<td class=\"r\" style=\"color:#c2410c;font-weight:700\" title=\"대리점가", 1, "DSP"],
    ["'#pageOrder .po-seg button.on{ background:#1B3A6B; color:#fff; font-weight:700; }',", "'#pageOrder .po-seg button.on{ background:#c2410c; color:#fff; font-weight:700; }',", 1, "SEG"],
    ["'#pageOrder .po-go{ background:#1B3A6B; border-color:#1B3A6B; color:#fff; font-weight:700; padding:7px 18px; }',", "'#pageOrder .po-go{ background:#c2410c; border-color:#c2410c; color:#fff; font-weight:700; padding:7px 18px; }',", 1, "GO"],
    ["'#pageOrder .po-go:hover{ background:#14305c; border-color:#14305c; }',", "'#pageOrder .po-go:hover{ background:#9a3412; border-color:#9a3412; }',", 1, "GOH"],
    ["<td style=\"font-weight:700;color:#1B3A6B\">'+esc(o.no||'')", "<td style=\"font-weight:700;color:#c2410c\">'+esc(o.no||'')", 1, "NO"],
    ["<span class=\"po-sub\">대성산업 발주 · WMIS · SMC · 저장하면 바로 접수</span>", "<span class=\"po-sub\"><b style=\"font-size:13px;color:#c2410c\">대성산업 발주</b> · WMIS · SMC · 저장하면 바로 접수</span>", 1, "TITLE"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s,o[0],o[1],o[2],o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r322Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r322Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
