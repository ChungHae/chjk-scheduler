// r317 적용기 — 마진율 5% 이하 경고는 마진율 칸에만 (사용자 12-16 "해당건 5%에만 경고, 전체 품번으로 띄우지 말고").
//  품번(규격) 칸의 노란 바탕·빨간 줄·빨간 글씨는 DC율 40% 초과일 때만. 마진 칸 형광·표 위 안내 줄 수는 그대로.  r316 필요. 마커는 건드리지 않는다.
var fs=require('fs');
function r317Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R317 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["      if(_wDc||_wMg) cSpec=cSpec.replace(", "      if(_wDc) cSpec=cSpec.replace(", 1, "SPECIN"],
    ["${_wDc?' · DC율 40% 초과':''}${_wMg?' · 마진율 5% 이하':''}\"", "${_wDc?' · DC율 40% 초과':''}\"", 1, "TITLE"],
    ["text-overflow:ellipsis${(_wDc||_wMg)?';background:#fef08a", "text-overflow:ellipsis${_wDc?';background:#fef08a", 1, "SPECTD"],
    [" <span style=\"color:#a16207\">(노란색으로 표시한 품번)</span>", " <span style=\"color:#a16207\">(노란색으로 표시한 칸)</span>", 1, "BAR"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r317Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r317Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
