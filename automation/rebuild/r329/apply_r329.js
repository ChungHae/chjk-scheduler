// r329 적용기 — 테스트 사이트의 [거래명세서] 대카테고리 숨기기 (사용자 12-23 "일단 빼")
//  r273 기능 코드와 저장 자료는 그대로 두고 탭 버튼만 숨긴다 → 다시 쓰려면 display:none 만 지우면 된다.
var fs=require('fs');
function r329Apply(s){
  var old='  <button class="page-tab" data-page="stmt">거래명세서</button><!-- r273 -->';
  var n=s.split(old).length-1; if(n===0) return s;   // 정식 사이트엔 탭이 없다
  if(n!==1) throw new Error('R329 FAIL count '+n);
  return s.replace(old, '  <button class="page-tab" data-page="stmt" style="display:none">거래명세서</button><!-- r273 · r329: 숨김 (사용자 12-23) -->');
}
if(typeof module!=='undefined') module.exports=r329Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r329Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
