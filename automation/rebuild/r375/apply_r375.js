// r375 적용기 — (사용자 12-29) 대성/CDC 툴바 제목(같은 너비) 오른쪽 정렬. 사용: node apply_r375.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const a="#pageDsStatus .cdc-head .po-toolbar > .po-lb:first-child{ width:76px; flex-shrink:0; white-space:nowrap; }";
if(s.split(a).length-1!==1) throw new Error('anchor');
s=s.replace(a,"#pageDsStatus .cdc-head .po-toolbar > .po-lb:first-child{ width:76px; flex-shrink:0; white-space:nowrap; text-align:right; justify-content:flex-end; }");
fs.writeFileSync(OUT,s); console.log('ok');
