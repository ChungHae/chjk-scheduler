// HTML 견적서 제품 요약 정식 배포: r358 → r360 → r366 → r370 을 차례로 얹는다. 사용: node apply_html_live.js <정식 index.html> <out.html>
// optDict(r262)가 정식에 없으면 저장할 곳이 없으므로 설명 입력칸을 숨긴다. r262 가 들어가면 저절로 나온다.
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process'); const [IN,OUT]=process.argv.slice(2);
const d=fs.mkdtempSync(path.join(os.tmpdir(),'hl-')); let cur=IN;
for(const r of ['r358','r360','r366','r370']){ const o=path.join(d,r+'.html'); execFileSync('node',[path.join(__dirname,'..',r,'apply_'+r+'.js'),cur,o],{stdio:'inherit'}); cur=o; }
let s=fs.readFileSync(cur,'utf8'); const a=`var ro=_isViewer(), td=`, b=`var ro=_isViewer()||typeof optDict==='undefined', td=`;
if(!s.includes(b)){ if(s.split(a).length!==2) throw new Error('ro anchor'); s=s.replace(a,()=>b); }
if(/_npnOld|_npnText/.test(s)) throw new Error('신품번 안내(r384)가 섞여 있다');
fs.writeFileSync(OUT,s); console.log('ok',s.length);
