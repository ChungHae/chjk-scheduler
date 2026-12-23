// r325 적용기 — 업체 주소 검색(카카오 우편번호) 스크립트 주소 변경 (사용자 12-23: 주소 확인 서비스에 공지가 뜸)
//  카카오 공지(2026-10-29, kakao-postcode-QnA #1562): t1.daumcdn.net 은 2026-11-30 까지만, 12-01 부터 예고 없이 종료될 수 있음.
//  새 주소 t1.kakaocdn.net (경로·사용법 동일). 새 스크립트는 kakao.Postcode 와 daum.Postcode 를 모두 제공 → kakao 우선, 없으면 daum.
var fs=require('fs');
function r325Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R325 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  s=rep(s, "    sc.src='https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';", "    sc.src='https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';   // r325: 카카오 새 도메인 (daumcdn 은 2026-12-01 종료)", 1, "URL");
  s=rep(s, "        new daum.Postcode({\n          oncomplete: function(data){\n            var f=document.getElementById('clxForm');", "        var _PC=(window.kakao&&window.kakao.Postcode)||(window.daum&&window.daum.Postcode);   // r325\n        new _PC({\n          oncomplete: function(data){\n            var f=document.getElementById('clxForm');", 1, "CTOR");
  s=rep(s, "    if(window.daum && window.daum.Postcode){ run(); return; }\n    var sc=document.createElement('script');", "    if((window.kakao && window.kakao.Postcode) || (window.daum && window.daum.Postcode)){ run(); return; }\n    var sc=document.createElement('script');", 1, "READY");
  return s;
}
if(typeof module!=='undefined') module.exports=r325Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r325Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
