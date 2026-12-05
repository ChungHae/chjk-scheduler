// r308 적용기 — '업체동향' 탭을 회계 아래에서 일정 아래로 옮긴다 (일정 · 완료 · 주간 · 달력 · 업체 · 업체동향 · 회의). 화면 내용은 그대로. 마커는 건드리지 않는다.
var fs=require('fs');
function r308Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R308 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ['  <button class="sub-tab" data-page="trend">업체동향</button><!-- r294 · r302 이름 변경 -->\n', '', 1, "OUT"],
    ['  <button class="sub-tab" data-page="clients">업체</button>\n', '  <button class="sub-tab" data-page="clients">업체</button>\n  <button class="sub-tab" data-page="trend">업체동향</button><!-- r294 · r302 이름 변경 · r308 회계 → 일정 -->\n', 1, "IN"],
    ["var _SCHED=['personal','weekly','biz','project','clients','memo','done','meeting'];", "var _SCHED=['personal','weekly','biz','project','clients','memo','done','meeting','trend'];   // r308 업체동향", 1, "SCHED"],
    ["var _ACCT=['fx','fxsum','fxfind','fxup','cardsales','carduse','trend'];", "var _ACCT=['fx','fxsum','fxfind','fxup','cardsales','carduse'];", 1, "ACCT"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r308Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r308Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
