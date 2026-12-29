// r372 적용기 — (사용자 12-29) 대성 카테고리: 하위 카테고리 줄 '발주 현황'(CDC와 같은 모양) + [대성 설정] 버튼(관리자)
// 사용: node apply_r372.js <in.html> <out.html>   (index.html · test/index.html 둘 다)
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
rep("    box.innerHTML='<div class=\"po-wrap\">'\n      +'<div class=\"po-toolbar\"><span class=\"po-lb\">대성 발주현황</span>'",
    "    box.innerHTML='<div class=\"po-wrap\"><div class=\"cdc-head\"><nav class=\"sub-nav cdc-subnav\"><button class=\"sub-tab active\">발주 현황</button></nav>'   // r372: 하위 카테고리 줄\n      +'<div class=\"po-toolbar\"><span class=\"po-lb\">발주 현황</span>'",'head');
rep("      +'<span style=\"flex:1\"></span><button type=\"button\" class=\"qic\" id=\"dsoExcelBtn\"",
    "      +'<span style=\"flex:1\"></span>'+(_isAdmin()?'<button class=\"btn po-tbtn\" onclick=\"dsOpenCfg()\">대성 설정</button>':'')+'<button type=\"button\" class=\"qic\" id=\"dsoExcelBtn\"",'cfg btn');
// 툴바 닫힌 뒤 cdc-head 닫기
rep("      +'<div class=\"po-sec\" style=\"margin-top:24px\"><div class=\"po-tw\"><table class=\"po-tbl dso-tbl\">",
    "      +'</div><div class=\"po-sec\" style=\"margin-top:24px\"><div class=\"po-tw\"><table class=\"po-tbl dso-tbl\">",'close head');
rep("      '#pageDsStatus tr.dso-h td{ background:#f4f6f9 !important;",
    "      '#pageDsStatus .cdc-head{ position:sticky; top:var(--tfh,140px); z-index:60; margin:calc(var(--mpy) * -1) calc(var(--mpx) * -1) 0; background:#fff; box-shadow:0 2px 6px rgba(15,23,42,.06); } #pageDsStatus .cdc-head .po-toolbar{ position:static; margin:0 !important; box-shadow:none; } #pageDsStatus .cdc-subnav{ background:#fbfcfd; padding:4px var(--mpx,16px); border-bottom:1px solid #eef1f4; } #pageDsStatus .cdc-subnav .sub-tab{ font-size:12px; padding:4px 11px; } @media (max-width:700px){ #pageDsStatus .cdc-head{ margin-left:-8px; margin-right:-8px; } }',\n      '#pageDsStatus tr.dso-h td{ background:#f4f6f9 !important;",'css');
fs.writeFileSync(OUT,s); console.log('ok');
