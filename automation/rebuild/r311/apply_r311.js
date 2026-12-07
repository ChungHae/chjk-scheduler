// r311 적용기 — 회의록: 위의 [저장] 을 누르면 바로 '작성 완료' 로 처리(따로 [작성 완료] 버튼 없음). 적다 만 글이 있으면 같이 저장.
//  상태 표시: 작성중 → (저장) → 할 일이 남아 있으면 '업무 진행중 n/m'(기한 지난 것이 있으면 빨강 · 기한 지남 k) → 다 끝나면 '완료'.
//  r305 필요(r310 이 있으면 기한 지남 수도 표시). 마커는 건드리지 않는다.
var fs=require('fs');
function r311Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R311 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["    .mt-badge.prog { background:#dbeafe; color:#1e40af; }\n", "    .mt-badge.prog { background:#dbeafe; color:#1e40af; }\n    .mt-badge.late { background:#fee2e2; color:#b91c1c; }\n    .mt-badge .ic { display:inline-block; width:7px; height:7px; border-radius:50%; background:currentColor; margin-right:5px; vertical-align:1px; }\n    .mt-badge.prog .ic, .mt-badge.late .ic { animation:mtPulse 1.6s ease-in-out infinite; }\n    @keyframes mtPulse { 0%,100%{ opacity:1; } 50%{ opacity:.35; } }\n    @media (prefers-reduced-motion: reduce){ .mt-badge .ic { animation:none !important; } }\n", 1, "CSS"],
    ["if(p.t && p.d<p.t) return { k:'prog', t:'작성 완료 · 이수 '+p.d+'/'+p.t }; return { k:'fin', t:(p.t?'완료 · 모두 이수':'작성 완료') }; }",
     "if(p.t && p.d<p.t){ var _ov=0; try{ if(typeof _mtOverDays==='function'){ (m.agenda||[]).forEach(function(a){ if(_mtOverDays(a)) _ov++; }); (m.reports||[]).forEach(function(r){ (r.items||[]).forEach(function(i){ if(_mtOverDays(i)) _ov++; }); }); } }catch(_e){} return { k:(_ov?'late':'prog'), t:'<span class=\"ic\"></span>업무 진행중 '+p.d+'/'+p.t+(_ov?(' · 기한 지남 '+_ov):'') }; } return { k:'fin', t:(p.t?'완료 · 모두 이수':'작성 완료') }; }   // r311", 1, "STAT"],
    ["    m.savedAt=Date.now(); m.updatedAt=m.savedAt; _mtSave();\n    try{ doFbSave(); }catch(_e){}\n",
     "    try{ var _ta=document.getElementById('mtAgIn'); if(_ta && String(_ta.value||'').trim() && m.status!=='final'){ mtSaveAgenda(id); m=_mtFind(id)||m; } }catch(_e){}   // r311: 적다 만 글도 같이 저장\n"
    +"    m.savedAt=Date.now(); m.updatedAt=m.savedAt;\n"
    +"    if(m.status!=='final'){ m.status='final'; m.finalAt=m.savedAt; m.finalBy=_mtMe(); }   // r311: 저장 = 작성 완료\n"
    +"    _mtSave();\n    try{ doFbSave(); }catch(_e){}\n"
    +"    try{ renderMeetingPage(true); var _p=_mtProg(m); _mtToast('저장했습니다 — '+((_p.t && _p.d<_p.t)?('할 일 '+(_p.t-_p.d)+'건이 남아 업무 진행중으로 표시합니다'):'작성 완료')+' · 글을 고치려면 [다시 수정]'); }catch(_e){}\n", 1, "SAVE"],
    ["('<button class=\"mt-btn pri\" onclick=\"mtFinal(\\''+m.id+'\\')\" title=\"다 적었으면 누르세요 — 그 뒤로는 이수 여부만 챙깁니다\">작성 완료</button>')", "''", 1, "NOFINALBTN"],
    ["+(_lk?'':'<button class=\"mt-btn\" onclick=\"mtSaveNow(\\''+m.id+'\\')\">저장</button>')", "+(_lk?'':'<button class=\"mt-btn pri\" onclick=\"mtSaveNow(\\''+m.id+'\\')\" title=\"다 적었으면 누르세요 — 저장하면 작성 완료로 처리되고, 그 뒤로는 할 일의 진행만 챙깁니다\">저장</button>')", 1, "SAVEBTN"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r311Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r311Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
