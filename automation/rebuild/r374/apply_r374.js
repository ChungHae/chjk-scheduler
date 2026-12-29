// r374 적용기 — (사용자 12-29) CDC [견적 불러와 발주] 버튼 빼기 · 대성/CDC 툴바 제목 너비 통일(검색칸 시작 위치 같게)
// 사용: node apply_r374.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
rep("<button class=\"btn po-tbtn\" onclick=\"cdcGoOrder()\">견적 불러와 발주</button>","",'go btn');
const css="#pageCdc .cdc-head .po-toolbar > .po-lb:first-child, #pageDsStatus .cdc-head .po-toolbar > .po-lb:first-child{ width:76px; flex-shrink:0; white-space:nowrap; }";
const a="      '#pageDsStatus tr.dso-h td{ background:#f4f6f9 !important;";
if(s.split(a).length-1!==1) throw new Error('css anchor');
s=s.replace(a,"      '"+css+"',\n"+a);
rep("<span class=\"po-lb\">발주 현황</span>'","<span class=\"po-lb\">발주 현황</span><span class=\"po-div\"></span>'",'ds div');
fs.writeFileSync(OUT,s); console.log('ok');
