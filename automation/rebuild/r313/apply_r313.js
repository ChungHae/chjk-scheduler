// r313 적용기 — 회의록 위쪽 [저장] 을 누르면 저장(작성 완료) 뒤 회의 목차 화면으로 나간다. r311 필요. 마커는 건드리지 않는다.
var fs=require('fs');
function r313Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R313 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["    try{ renderMeetingPage(true); var _p=_mtProg(m); _mtToast('저장했습니다 — '", "    try{ var _p=_mtProg(m); _mtOpen=null; renderMeetingPage(true); try{ window.scrollTo(0,0); }catch(_e2){}   // r313: 저장하면 목차로\n      _mtToast('저장했습니다 — '", 1, "BACK"],
    ["+' · 글을 고치려면 [다시 수정]'); }catch(_e){}\n", "+' · 고치려면 회의록을 열어 [다시 수정]'); }catch(_e){}\n    return;\n", 1, "RET"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r313Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r313Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
