// r318 적용기 — 소물류(소물가가 있는 줄)는 DC율이 45~60% 가 보통이라 DC 40% 초과여도 형광·품번 표시·안내 줄 수에서 빼고,
//  DC율 숫자만 굵게(사용자 12-17 "소물류는 60% 숫자에만 굵은 글씨로 명기만").  r317 필요. 마커는 건드리지 않는다.
var fs=require('fs');
function r318Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R318 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["      if(_wDc) _wN.dc++; if(_wMg) _wN.mg++;",
     "      var _wDcSm=_wDc && c.small!=null && c.small!=='';   // r318: 소물류는 DC 가 높은 게 보통 — 숫자만 굵게\n      if(_wDcSm) _wDc=false;\n      if(_wDc) _wN.dc++; if(_wMg) _wN.mg++;", 1, "SM"],
    ["      if(_wDc) cSpec=cSpec.replace(",
     "      if(_wDcSm) cDc=cDc.slice(0,-2)+';font-weight:800\">';   // r318\n      if(_wDc) cSpec=cSpec.replace(", 1, "BOLD"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r318Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r318Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
