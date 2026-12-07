// r310 적용기 — 회의록 항목에 기간(시작일 ~ 마감일). 달력 하나에서 두 번 눌러 정하거나 글로 적는다("12/8~12/20", "8~20", "20").
//  마감일이 지나면 항목과 '안 끝난 일' 표에 [기한 지남 n일 · 진행 확인] 이 뜨고, 누르면 끝남/진행 중(내역)/기간 변경을 고른다.
//  r305 필요. 마커는 건드리지 않는다.
var fs=require('fs'), path=require('path');
var MOD=fs.readFileSync(path.join(__dirname,'r310_module.js'),'utf8');
function r310Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R310 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var ANCH="  function _mailAcctOf(branch){ return (branch==='화성')?'hs':'seoul'; }   // r238";
  var CSS="    .mt-per { border:1px solid #cbd5e1; background:#fff; color:#334155; border-radius:4px; font-size:11px; padding:1px 7px; cursor:pointer; white-space:nowrap; }\n"
    +"    .mt-per:hover { border-color:#1B3A6B; color:#1B3A6B; background:#eef4fb; }\n"
    +"    .mt-per.none { color:#9aa5b5; border-style:dashed; }\n"
    +"    .mt-per.over { border-color:#dc2626; color:#dc2626; background:#fef2f2; }\n"
    +"    .mt-ovr { border:1px solid #dc2626; background:#dc2626; color:#fff; border-radius:4px; font-size:11px; font-weight:700; padding:1px 7px; cursor:pointer; white-space:nowrap; }\n"
    +"    .mt-ovr:hover { background:#b91c1c; }\n"
    +"    .mt-pp { position:fixed; z-index:2000090; width:264px; box-sizing:border-box; background:#fff; border:1px solid #9fb0c5; box-shadow:0 10px 30px rgba(15,23,42,.22); padding:10px; display:none; font-size:12.5px; color:#1f2937; }\n"
    +"    .mt-pp-t { font-weight:700; color:#14305c; margin-bottom:6px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .mt-pp-t span { font-weight:400; color:#6b7280; margin-left:4px; }\n"
    +"    .mt-pp input { width:100%; box-sizing:border-box; border:1px solid #c8d2de; padding:6px 8px; font-size:13px; font-family:inherit; outline:none; } .mt-pp input:focus { border-color:#1B3A6B; } .mt-pp input.bad { border-color:#dc2626; background:#fef2f2; }\n"
    +"    .mt-pp-q { display:flex; align-items:center; gap:4px; margin:6px 0 4px; color:#6b7280; font-size:11.5px; } .mt-pp-q button { border:1px solid #cbd5e1; background:#f8fafc; font-size:11.5px; padding:1px 8px; cursor:pointer; color:#334155; }\n"
    +"    .mt-pp-h { display:flex; align-items:center; justify-content:space-between; margin:4px 0; } .mt-pp-h button { border:none; background:none; font-size:18px; line-height:1; cursor:pointer; color:#1B3A6B; padding:0 8px; }\n"
    +"    .mt-pp-g { display:grid; grid-template-columns:repeat(7,1fr); gap:1px; text-align:center; } .mt-pp-g .w { font-size:11px; color:#9ca3af; padding:2px 0; } .mt-pp-g .w.sun { color:#dc2626; }\n"
    +"    .mt-pp-g .d { padding:5px 0; cursor:pointer; border-radius:3px; } .mt-pp-g .d:hover { background:#e2e8f0; } .mt-pp-g .d.today { outline:1px solid #94a3b8; outline-offset:-1px; }\n"
    +"    .mt-pp-g .d.in { background:#dbeafe; border-radius:0; } .mt-pp-g .d.s, .mt-pp-g .d.e { background:#1B3A6B; color:#fff; font-weight:700; }\n"
    +"    .mt-pp-hint { font-size:11.5px; color:#6b7280; margin:6px 0 8px; min-height:16px; } .mt-pp-hint b { color:#1B3A6B; }\n"
    +"    .mt-pp-f { display:flex; gap:6px; } .mt-pp-f button { border:1px solid #c8d2de; background:#fff; padding:4px 11px; font-size:12px; cursor:pointer; } .mt-pp-f button.pri { background:#1B3A6B; border-color:#1B3A6B; color:#fff; font-weight:700; }\n"
    +"    .mt-chkov { position:fixed; inset:0; z-index:2000080; background:rgba(15,23,42,.45); display:none; align-items:center; justify-content:center; padding:16px; }\n"
    +"    .mt-chkov .box { width:100%; max-width:400px; background:#fff; border:1px solid #c8d2de; } .mt-chkov .hd { padding:9px 14px; border-bottom:1px solid #c8d2de; background:#f4f6f9; font-weight:700; font-size:13.5px; }\n"
    +"    .mt-chkov .bd { padding:14px; } .mt-chkov .tx { font-size:14px; font-weight:700; color:#1a1a1a; margin-bottom:6px; white-space:pre-wrap; } .mt-chkov .meta { font-size:12px; color:#6b7280; margin-bottom:3px; } .mt-chkov .meta b { color:#dc2626; }\n"
    +"    .mt-chkov .q { margin:12px 0 6px; font-size:12.5px; font-weight:700; color:#14305c; }\n"
    +"    .mt-chkov .b { display:block; width:100%; text-align:left; border:1px solid #c8d2de; background:#fff; padding:9px 12px; margin-bottom:6px; font-size:13px; font-weight:700; cursor:pointer; color:#1a1a1a; } .mt-chkov .b span { font-weight:400; color:#6b7280; font-size:12px; margin-left:6px; }\n"
    +"    .mt-chkov .b:hover { border-color:#1B3A6B; background:#eef4fb; } .mt-chkov .b.done { border-color:#166534; } .mt-chkov .ft { padding:8px 14px; border-top:1px solid #e5e7eb; text-align:right; } .mt-chkov .ft button { border:1px solid #c8d2de; background:#fff; padding:4px 12px; font-size:12px; cursor:pointer; }\n";
  var OPS=[
    ["    .mt-badge.prog { background:#dbeafe; color:#1e40af; }\n", "    .mt-badge.prog { background:#dbeafe; color:#1e40af; }\n"+CSS, 1, "CSS"],
    ["  function _mtDueHtmlOf(m, it, isAgenda){", "  function _mtDueHtmlOf0(m, it, isAgenda){", 1, "OLD"],
    [ANCH, MOD+ANCH, 1, "JS"],
    ["    if(print) return h+logs;", "    if(print){ var _pp=_mtPerPrint(it), _pi=h.lastIndexOf('</div>'); return (_pp?(h.slice(0,_pi)+_pp+'</div>'):h)+logs; }   // r310 인쇄본에 기간", 1, "PRINT"],
    ["if(it.due) ni.due=it.due;   // r305", "if(it.due) ni.due=it.due; if(it.start) ni.start=it.start; if(it.chkAt) ni.chkAt=it.chkAt;   // r305 · r310", 1, "KEEP"],
    ["+'<td>'+(o.it.due?('<span class=\"'+(o.over?'over':'')+'\">'+_mtEsc(o.it.due.slice(5).replace('-','/'))+'</span>'):'<span class=\"dim\">-</span>')+'</td>'", "+'<td>'+_mtPerCell(o)+'</td>'", 1, "WCELL"],
    ["<th>할 일</th><th>담당</th><th>기한</th>", "<th>할 일</th><th>담당</th><th>기간</th>", 1, "WHEAD"],
    ["+'<td><button type=\"button\" class=\"mt-logbtn\" onclick=\"mtLog(\\''+o.m.id+'\\',\\''+o.it.id+'\\')\">내역</button></td></tr>'", "+'<td>'+_mtChkBtn(o)+'<button type=\"button\" class=\"mt-logbtn\" onclick=\"mtLog(\\''+o.m.id+'\\',\\''+o.it.id+'\\')\">내역</button></td></tr>'", 1, "WBTN"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r310Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r310Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
