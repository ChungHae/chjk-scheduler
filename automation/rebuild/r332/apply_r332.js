// r332 적용기 — 카드매출 수집 안내 띠(#csSyncStatus)를 회의 "업무회의 필요" 띠와 같은 모양으로 (각짐·1px 테두리·13px). 색은 그대로. (사용자 12-23)
var fs=require('fs');
var ANCHOR="  (function(){ if(document.getElementById('poCss')) return;";
var CSS=[
 '#csSyncStatus{ border-radius:0 !important; border-width:1px !important; padding:10px 14px !important; font-size:13px !important; line-height:1.5; }'
];
function r332Apply(s){
  if(s.indexOf("st.id='csWarnCss'")>=0) return s;
  var a=s.split(ANCHOR).length-1; if(a!==1) throw new Error('R332 FAIL anchor '+a);
  var code="  (function(){ if(document.getElementById('csWarnCss')) return; var st=document.createElement('style'); st.id='csWarnCss'; st.textContent=[\n"
    + CSS.map(function(c){ return '    '+JSON.stringify(c); }).join(',\n')
    + "\n  ].join('\\n'); document.head.appendChild(st); })();   // r332 카드매출 안내 띠\n";
  return s.replace(ANCHOR, code+ANCHOR);
}
if(typeof module!=='undefined') module.exports=r332Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r332Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
