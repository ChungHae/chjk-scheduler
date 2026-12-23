// r336 적용기 — 업체정보 검색창을 업체동향과 같은 너비(300px) · 제목 '업체 관리' → '업체관리' (사용자 12-23)
var fs=require('fs');
function rep(s,a,b,name){ var n=s.split(a).length-1; if(n!==1) throw new Error('R336 FAIL '+name+' '+n); return s.replace(a,b); }
function r336Apply(s){
  if(s.indexOf('<span class="inv-flat-label">업체관리</span>')>=0) return s;
  s=rep(s,'    #pageClients input.q-flat { width:260px; max-width:100%; }','    #pageClients input.q-flat { width:300px; max-width:100%; }   /* r336: 업체동향과 같게 */','W');
  s=rep(s,'      <span class="inv-flat-label">업체 관리</span>\n      <input type="text" id="clxSearch"','      <span class="inv-flat-label">업체관리</span>\n      <input type="text" id="clxSearch"','LB');
  return s;
}
if(typeof module!=='undefined') module.exports=r336Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r336Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
