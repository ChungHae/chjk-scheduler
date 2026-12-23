// r327 적용기 — "업체 정보 등록 대기 N건" 안내 띠 없애기 (사용자 12-23: 글자 하나만 달라도 매칭이 안 돼 이미 등록한 업체도 대기로 떠서 보일 이유가 없음)
//  업체 화면·일정 화면 둘 다 _pendBanner() 를 쓰므로 빈 문자열을 돌려주게 한다. 대기 목록 자료(clientPend)는 지우지 않는다.
var fs=require('fs');
function r327Apply(s){
  var old="  function _pendBanner(){\n    var n=_pendWaitCount(); if(!n) return '';";
  var n=s.split(old).length-1; if(n!==1) throw new Error('R327 FAIL count '+n);
  return s.replace(old, "  function _pendBanner(){\n    return '';   // r327: 안내 띠 숨김 (사용자 12-23)\n    var n=_pendWaitCount(); if(!n) return '';");
}
if(typeof module!=='undefined') module.exports=r327Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r327Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
