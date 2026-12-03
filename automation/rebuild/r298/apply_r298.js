// r298 적용기 — 견적 표 '예상납기' 칸의 자동완성(아래로 뜨는 후보 목록)을 끈다. 납기는 사람마다 자유롭게 적어서 목록이 오히려 방해(사용자 12-03).
//  qCartEtaPick·_qResolveEtaMatches 는 남겨 둔다(호출만 안 됨). 마커는 건드리지 않는다(r297 작업 중인 다른 대화창과 충돌 방지).
var fs=require('fs');
function r298Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R298 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OLD="    qCartFieldNoRender(i,'eta',el.value);\n    var q=_qNorm(el.value);\n    if(!q){ _qcsHide(); return; }";
  var NEW="    qCartFieldNoRender(i,'eta',el.value);\n    _qcsHide(); return;   // r298: 납기 자동완성 끔 — 적은 그대로 들어간다\n    var q=_qNorm(el.value);\n    if(!q){ _qcsHide(); return; }";
  return rep(s, OLD, NEW, 1, "ETA");
}
if(typeof module!=='undefined') module.exports=r298Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r298Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
