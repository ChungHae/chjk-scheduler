// r305 적용기 — 회의록: 작성 완료 표시(작성중/작성 완료·이수 n/m/완료) · 항목별 진행·이수 내역 · 기한(담당자 일정 날짜와 연결) · 안 끝난 일 모아보기
//  + 견적 규격 검색: 하이픈 위치까지 맞는 것이 하나도 없으면 느슨한 결과를 보여 준다 ("TKA 60" → TKa-60). r275 가 들어간 바탕 필요. 마커는 건드리지 않는다.
var fs=require('fs'), path=require('path');
var MOD=fs.readFileSync(path.join(__dirname,'r305_module.js'),'utf8');
function r305Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R305 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var ANCH="  function _mailAcctOf(branch){ return (branch==='화성')?'hs':'seoul'; }   // r238";
  var CSS="    .mt-badge.prog { background:#dbeafe; color:#1e40af; }\n"
    +"    .mt-it .mt-del { order:9; }\n"
    +"    .mt-logbtn { border:1px solid #cbd5e1; background:#fff; color:#475569; border-radius:4px; font-size:11px; padding:1px 7px; cursor:pointer; white-space:nowrap; }\n"
    +"    .mt-logbtn:hover { background:#eef4fb; color:#1B3A6B; border-color:#1B3A6B; }\n"
    +"    .mt-dd { border:1px solid #cbd5e1; border-radius:4px; font-size:11px; padding:0 3px; height:21px; width:112px; color:#334155; background:#fff; }\n"
    +"    .mt-dd.none { color:#9ca3af; width:112px; }\n"
    +"    .mt-dd.over { border-color:#dc2626; color:#dc2626; background:#fef2f2; }\n"
    +"    .mt-logs { margin:0 6px 4px 30px; padding:3px 9px; border-left:2px solid #cbd5e1; font-size:12px; color:#475569; line-height:1.55; }\n"
    +"    .mt-logs .d { color:#9ca3af; font-size:11px; margin-right:6px; }\n"
    +"    .mt-watch { border:1px solid #c8d2de; background:#fff; margin:0 0 12px; }\n"
    +"    .mt-watch summary { padding:8px 12px; background:#f4f6f9; cursor:pointer; font-size:13px; color:#1a1a1a; display:flex; align-items:center; gap:10px; }\n"
    +"    .mt-watch summary label { margin-left:auto; font-size:12px; color:#475569; cursor:pointer; }\n"
    +"    .mt-watch table { width:100%; border-collapse:collapse; font-size:12.5px; }\n"
    +"    .mt-watch th { text-align:left; font-weight:600; color:#6b7280; font-size:11.5px; padding:5px 8px; border-bottom:1px solid #e5e7eb; white-space:nowrap; }\n"
    +"    .mt-watch td { padding:5px 8px; border-bottom:1px dashed #e5e7eb; vertical-align:top; white-space:nowrap; }\n"
    +"    .mt-watch td.tx, .mt-watch td.lg { white-space:normal; min-width:160px; }\n"
    +"    .mt-watch td a { color:#1B3A6B; cursor:pointer; text-decoration:underline; }\n"
    +"    .mt-watch .mt-chk { display:inline-block; width:15px; height:15px; border:1.5px solid #94a3b8; border-radius:3px; cursor:pointer; }\n"
    +"    .mt-watch .over { color:#dc2626; font-weight:700; } .mt-watch .no { color:#b45309; font-weight:600; } .mt-watch .dim { color:#9ca3af; font-size:11.5px; }\n"
    +"    .mt-watch-empty { padding:8px 12px; font-size:12.5px; color:#9ca3af; }\n"
    +"    @media (max-width:760px){ .mt-watch { overflow-x:auto; } .mt-it { flex-wrap:wrap; } }\n";
  var OPS=[
    ["    .mt-badge.fin { background:#dcfce7; color:#166534; }\n", "    .mt-badge.fin { background:#dcfce7; color:#166534; }\n"+CSS, 1, "CSS"],
    ["  function _mtItemHtml(m, it, isAgenda, print){", "  function _mtItemHtml0(m, it, isAgenda, print){", 1, "ITEM0"],
    [ANCH, MOD+ANCH, 1, "JS"],
    // 상세 화면 배지·버튼
    ["+'<span class=\"mt-badge '+(_lk?'fin':'draft')+'\">'+(_lk?('확정 · '+_mtEsc(m.finalBy||'')+' '+_mtFmtShort(m.finalAt)):'작성중')+'</span>'", "+_mtBadge(m, true)", 1, "BADGE1"],
    ["('<button class=\"mt-btn\" onclick=\"mtUnfinal(\\''+m.id+'\\')\">확정 해제</button>'):('<button class=\"mt-btn\" onclick=\"mtFinal(\\''+m.id+'\\')\">회의록 확정</button>')", "('<button class=\"mt-btn\" onclick=\"mtUnfinal(\\''+m.id+'\\')\">다시 수정</button>'):('<button class=\"mt-btn pri\" onclick=\"mtFinal(\\''+m.id+'\\')\" title=\"다 적었으면 누르세요 — 그 뒤로는 이수 여부만 챙깁니다\">작성 완료</button>')", 1, "BTN"],
    ["+(_lk?'':'<button class=\"mt-btn pri\" onclick=\"mtSaveNow(\\''+m.id+'\\')\">저장</button>')", "+(_lk?'':'<button class=\"mt-btn\" onclick=\"mtSaveNow(\\''+m.id+'\\')\">저장</button>')", 1, "SAVEBTN"],
    // 목차 배지 + 모아보기
    ["+(m.status==='final'?' <span class=\"mt-badge fin\">확정</span>':' <span class=\"mt-badge draft\">작성중</span>')+", "+' '+_mtBadge(m, false)+", 1, "BADGE2"],
    ["    var _dueH=_mtDueHtml();   // r227 회의 필요 안내", "    var _dueH=_mtDueHtml()+_mtWatchHtml();   // r227 회의 필요 안내 · r305 안 끝난 일", 1, "WATCH"],
    // 문구
    ["showConfirmModal('회의록 확정', _mtEsc(_mtFmtD(m.date))+' '+_mtEsc(m.title||'')+' 회의록을 확정할까요?<br><span style=\"font-size:12px;color:#6b7280\">확정하면 내용이 잠깁니다. 업무 완료 체크는 계속 할 수 있고, [확정 해제] 로 다시 열 수 있습니다.</span>'", "showConfirmModal('작성 완료', _mtEsc(_mtFmtD(m.date))+' '+_mtEsc(m.title||'')+' 회의록 작성을 마칠까요?<br><span style=\"font-size:12px;color:#6b7280\">글은 잠기고, 그 뒤로는 완료 체크·기한·진행 내역만 적습니다. [다시 수정] 으로 언제든 다시 열 수 있습니다.</span>'", 1, "CONF"],
    ["}, '확정', '#1B3A6B');", "}, '작성 완료', '#1B3A6B');", 1, "CONFBTN"],
    ["showInfoModal('회의록','확정된 회의록입니다.\\n수정하려면 위의 [확정 해제] 를 누르세요.')", "showInfoModal('회의록','작성 완료된 회의록입니다.\\n글을 고치려면 위의 [다시 수정] 을 누르세요.')", 1, "LOCKMSG"],
    ["showInfoModal('회의록','확정한 사람 또는 작성자·관리자만 확정을 해제할 수 있습니다.')", "showInfoModal('회의록','작성 완료한 사람 또는 작성자·관리자만 다시 열 수 있습니다.')", 1, "UNMSG"],
    ["showConfirmModal('확정 해제', '다시 수정할 수 있게 확정을 해제할까요?'", "showConfirmModal('다시 수정', '글을 다시 고칠 수 있게 열까요?'", 1, "UNCONF"],
    ["}, '해제', '#1B3A6B');", "}, '열기', '#1B3A6B');", 1, "UNBTN"],
    // 완료 체크 → 이수 내역 묻기
    ["    try{ _mtSyncToMemo(it); }catch(_e){}   // r189\n    m.updatedAt=Date.now(); _mtSave(); renderMeetingPage(true);\n", "    try{ _mtSyncToMemo(it); }catch(_e){}   // r189\n    m.updatedAt=Date.now(); _mtSave(); renderMeetingPage(true);\n    if(it.done){ try{ _mtAskLog(m, it); }catch(_e){} }   // r305\n", 1, "ASKLOG"],
    // 담당 바꿔도 내역·기한 유지
    ["if(it.from) ni.from=it.from;\n", "if(it.from) ni.from=it.from; if(it.logs) ni.logs=it.logs; if(it.due) ni.due=it.due;   // r305\n", 1, "KEEP"],
    // 견적 규격 검색
    ["    if(qh) view = view.filter(function(vw){ return _qNormH(vw.r && vw.r.spec).indexOf(qh) >= 0; });", "    if(qh){ var _vf = view.filter(function(vw){ return _qNormH(vw.r && vw.r.spec).indexOf(qh) >= 0; }); if(_vf.length) view=_vf; }   // r305: 하나도 안 맞으면 느슨한 결과", 1, "QSEARCH"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r305Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r305Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
