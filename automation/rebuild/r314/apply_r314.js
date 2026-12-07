// r314 적용기 — 견적 작성 표의 브랜드 표시를 전부 뺀다(사용자 12-07 "원상복귀 — 브랜드 표시 전체 빼기").
//  r304 칩 · r307 매입처 글씨 · r309 직접 입력(＋브랜드)이 표에 나오지 않고, ℹ️ 칸은 12-05 이전처럼 26px · ℹ️ 버튼/점만.
//  되돌리는 것은 '표에 그리는 한 줄'과 칸 폭뿐 — 함수(_qBrandChip 등)와 가격표의 메이커·매입처·품명 데이터, 가격표 조회의 다른 메이커 안내,
//  규격 검색 보정은 그대로 둔다. 이미 줄에 저장된 c.mk 값도 지우지 않는다(다시 켜면 그대로 보임).  r309 필요. 마커는 건드리지 않는다.
var fs=require('fs');
function r314Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R314 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["      cInfo=_qBrandChip(c, cInfo, i);   // r304 브랜드 · r309 직접 입력", "      /* r314: 브랜드 표시 끔 (되살리려면 → cInfo=_qBrandChip(c, cInfo, i);) */", 1, "CALL"],
    ['<col class="qm-h" style="width:46px"><col class="qm-h" style="width:62px">', '<col class="qm-h" style="width:46px"><col class="qm-h" style="width:26px">', 1, "COL"],
    ['min-width:${1136+_nameW+_etaW+90*_nC}px', 'min-width:${1100+_nameW+_etaW+90*_nC}px', 1, "MINW"],
    ['<td class="qm-h" style="padding:6px 2px;text-align:center;overflow:hidden;white-space:nowrap">${cInfo}</td>', '<td class="qm-h" style="padding:6px 2px;text-align:center">${cInfo}</td>', 1, "TD"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r314Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r314Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
