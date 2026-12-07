// r312 적용기 — 회의록 '1. 회의 내용' 의 담당 없는 줄 = 공동 회의 내용(메모). 할 일이 아니다.
//  · 체크칸 대신 점(·), 기간·내역 버튼 없음, 진행 수(n/m)와 '안 끝난 일' 표에서 제외, 다음 회의로 이월하지 않음.
//  · 할 일로 만들려면 전처럼 이름을 누르면 그 사람 담당 업무로 옮겨 간다.
//  r275·r305 필요. 마커는 건드리지 않는다.
var fs=require('fs');
function r312Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R312 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["    .mt-badge.prog { background:#dbeafe; color:#1e40af; }\n", "    .mt-badge.prog { background:#dbeafe; color:#1e40af; }\n    .mt-it .mt-dot { flex:0 0 16px; width:16px; height:16px; margin-top:2px; display:inline-flex; align-items:center; justify-content:center; }\n    .mt-it .mt-dot::before { content:''; width:5px; height:5px; border-radius:50%; background:#94a3b8; }\n", 1, "CSS"],
    ["  function _mtProg(m){ var t=0, d=0; (m.agenda||[]).forEach(function(a){ t++; if(a.done) d++; }); ", "  function _mtProg(m){ var t=0, d=0; /* r312: 공동 회의 내용(agenda)은 할 일이 아니라 세지 않는다 */ ", 1, "PROG"],
    ["      (m.agenda||[]).forEach(function(a){ if(a && !a.done && !carried[m.id+'|'+(a.text||'')]) out.push({ m:m, it:a, name:'' }); });\n", "", 1, "WATCH"],
    ["    var h=_mtItemHtml0(m, it, isAgenda, print), logs=_mtLogsHtml(it);\n", "    var h=_mtItemHtml0(m, it, isAgenda, print), logs=_mtLogsHtml(it);\n    if(isAgenda) h=h.replace(/<span class=\"mt-chk\"[^>]*>[^<]*<\\/span>/, '<span class=\"mt-dot\"></span>').replace('class=\"mt-it done\"', 'class=\"mt-it\"');   // r312: 공동 내용은 체크칸 없이\n", 1, "NOTE"],
    ["    var i=h.lastIndexOf('</div>'); return h.slice(0,i)+ex+'</div>'+logs;", "    if(isAgenda) ex='';   // r312\n    var i=h.lastIndexOf('</div>'); return h.slice(0,i)+ex+'</div>'+logs;", 1, "NOEX"],
    ["<h3>1. 회의 내용'+", "<h3>1. 회의 내용 <span class=\"mt-goal-hint\">공동</span>'+", 1, "TITLE"],
    ["' <span class=\"mt-goal-hint\">— 이름을 누르면 그 사람 담당이 됩니다</span>'", "' <span class=\"mt-goal-hint\">— 그대로 두면 공동 내용, 할 일이면 이름을 눌러 담당을 정하세요</span>'", 1, "HINT"],
    ["(' — '+na+'줄은 이름을 눌러 담당을 정하세요')", "(' — '+na+'줄은 공동 내용으로 남겼습니다(할 일이면 이름을 눌러 담당 지정)')", 1, "TOAST"],
    ["(prev.agenda||[]).forEach(function(a){ if(!a.done) carry.push({sec:'agenda', a:a}); }); ", "/* r312: 공동 내용은 이월하지 않는다 */ ", 1, "CARRY"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r312Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r312Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
