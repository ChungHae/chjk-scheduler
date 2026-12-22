// r323 적용기 — 발주: 대성 코드가 없는 품번도 발주 (사용자 12-22 "대성코드가 없을때에도 발주 진행 · 신규로 임시품번으로 품번을 따야함").
//  WMIS 주문등록 화면의 [신규상품추가] 줄(ITEM_CD '임시N' · 품명 직접 입력 · 금액 0)과 같은 모양으로 보낸다 → 서버(Worker) v4 필요.
//   · 대성에 없는 줄도 체크해 포함(기본 켬), 표시 "임시품번으로 발주". 서버가 v4 가 아니면(조회 응답 ver<4) 그 줄은 끄고 막는다
//     (옛 서버는 코드 없는 줄을 조용히 빼 버리므로).
//   · 보내는 값: {code:'', tmp:true, pn, qty}. 대성가·합계에는 들어가지 않음(대성에서 단가를 정함).
//  마커는 건드리지 않는다.
var fs=require('fs');
function r323Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R323 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["      (j.items||[]).forEach(function(it, k){ var l=_ds.lines[k]; if(!l) return;", "      _ds.tmpOk=Number(j.ver||0)>=4;   // r323: 서버 v4 = 임시품번 발주 가능\n      (j.items||[]).forEach(function(it, k){ var l=_ds.lines[k]; if(!l) return;", 1, "VER"],
    ["else { l.st='none'; l.on=false; l.cands=it.cands||[]; } });", "else { l.st='none'; l.on=!!_ds.tmpOk; l.code=''; l.cands=it.cands||[]; } });   // r323: 임시품번으로 기본 포함", 1, "LOOKUP"],
    ["_ds.msg=nf?('<span style=\"color:#b45309\">대성에서 못 찾은 품번 '+nf+'개는 빼고 발주합니다. (비슷한 품번을 누르면 포함)</span>')",
     "_ds.msg=nf?(_ds.tmpOk?('<span style=\"color:#b45309\">대성 코드가 없는 품번 '+nf+'개는 <b>임시품번</b>(신규상품)으로 같이 발주합니다. 단가는 대성에서 정합니다. (비슷한 품번을 누르면 대성 코드로 · 체크를 끄면 뺌)</span>'):('<span style=\"color:#dc2626\">대성 코드가 없는 품번 '+nf+'개 — 임시품번 발주는 서버 갱신(v4) 뒤에 됩니다. 지금은 빼고 발주합니다.</span>'))", 1, "MSG"],
    ["(l.st==='ok'?'':' disabled')+' onchange=\"dsToggle(", "((l.st==='ok'||(l.st==='none'&&_ds.tmpOk))?'':' disabled')+' onchange=\"dsToggle(", 1, "CHK"],
    ["var sum=0, sumDs=0, cnt=0; d.lines.forEach(function(l){ if(l.on&&l.st==='ok'){ cnt++;",
     "var sum=0, sumDs=0, cnt=0, cntNo=0; d.lines.forEach(function(l){ if(l.on&&l.st==='none'&&d.tmpOk) cntNo++; if(l.on&&l.st==='ok'){ cnt++;", 1, "CNT"],
    ["'<span style=\"color:#dc2626\">대성에 없음</span>'",
     "'<span style=\"color:#dc2626\">대성에 없음</span>'+((l.on&&_ds.tmpOk)?'<div style=\"font-size:10.5px;color:#b45309;font-weight:700\">임시품번으로 발주</div>':'')", 1, "LABEL"],
    ["발주 <b>'+cnt+'</b>품목 · 대성가 합계", "발주 <b>'+(cnt+cntNo)+'</b>품목'+(cntNo?' <span style=\"color:#b45309\">(임시품번 '+cntNo+' 포함 · 합계 제외)</span>':'')+' · 대성가 합계", 1, "FOOT"],
    ["((d.busy||!cnt||d.done)?'disabled':'')", "((d.busy||!(cnt||cntNo)||d.done)?'disabled':'')", 1, "BTNDIS"],
    ["var items=d.lines.filter(function(l){ return l.on&&l.st==='ok'; }).map(function(l){ return {code:l.code, qty:l.qty, pn:l.pnUsed||l.pn}; });\n    if(!items.length) return;",
     "var items=d.lines.filter(function(l){ return l.on&&l.st==='ok'; }).map(function(l){ return {code:l.code, qty:l.qty, pn:l.pnUsed||l.pn}; });\n"
    +"    var noc=d.tmpOk?d.lines.filter(function(l){ return l.on&&l.st==='none'; }).map(function(l){ return {code:'', tmp:true, qty:l.qty, pn:l.pn}; }):[];   // r323 임시품번 줄\n"
    +"    if(!items.length && !noc.length) return;", 1, "SUBMIT"],
    ["items.length+'품목 · 대리점가 합계 '", "items.length+'품목'+(noc.length?(' + 임시품번 '+noc.length+'품목('+noc.map(function(x){ return x.pn+'×'+x.qty; }).join(', ')+')'):'')+' · 대리점가 합계 '", 1, "CONFIRM"],
    ["remk:d.remk, items:items});", "remk:d.remk, items:items.concat(noc)});\n      var _tmpBad=(noc.length && Number(j.tmp||0)!==noc.length);   // r323: 옛 서버면 임시 줄이 빠진다", 1, "REMK"],
    ["      _dsLog(d.qid, j.orderNo||'', items, sum, d.deli.branch);", "      _dsLog(d.qid, j.orderNo||'', items.concat(noc.map(function(x){ return {code:'', qty:x.qty, pn:x.pn+'(임시)'}; })), sum, d.deli.branch);", 1, "LOG"]
  ];
  OPS.push(["d.done=true; d.msg='<span style=\"color:#15803d;font-weight:700\">대성에 발주했습니다'+(j.orderNo?' — 주문번호 '+esc(j.orderNo):'')+'.</span> <span style=\"color:#6b7280\">대성 사이트 주문현황에서 확인할 수 있습니다.</span>';",
    "d.done=true; d.msg='<span style=\"color:#15803d;font-weight:700\">대성에 발주했습니다'+(j.orderNo?' — 주문번호 '+esc(j.orderNo):'')+'.</span> <span style=\"color:#6b7280\">대성 사이트 주문현황에서 확인할 수 있습니다.</span>'+(_tmpBad?'<div style=\"color:#dc2626;font-weight:700\">⚠ 임시품번 줄이 대성 주문에 들어가지 않았습니다 — 대성 주문현황에서 확인하고, 서버를 v4 로 갱신해 주세요.</div>':'');", 1, "DONEMSG"]);
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r323Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r323Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
