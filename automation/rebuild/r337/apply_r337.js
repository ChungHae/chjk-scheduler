// r337 적용기 — 연차: 본인 연차 수정(기존 기간을 바꾸는 진짜 수정)·삭제를 쉽게
//  1) [수정]은 기존 연차를 지우고 새로 등록하는 '수정 모드' (잔여 계산에서 기존 일수 제외, 실패 시 원상복구)
//  2) 달력의 본인 연차 막대 전체를 누르면 수정/삭제 창 (작은 이름 글자만 누르던 것)
//  3) [연차 현황]의 날짜 칩을 눌러도 수정/삭제 (휴대폰처럼 달력이 안 보이는 화면용)
//  4) 수정/삭제 창 각진 모양
const fs=require('fs'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r337: 연차 수정 모드')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
rep('<div><h2>연차 등록</h2><div class="sub" id="vacModalSub">','<div><h2 id="vacModalTitle">연차 등록</h2><div class="sub" id="vacModalSub">');
rep(`<button class="btn btn-primary" onclick="applyVacationRange()">연차 등록</button>`,`<button class="btn btn-primary" id="vacModalOk" onclick="applyVacationRange()">연차 등록</button>`);
// 막대 전체 클릭 (본인 연차가 들어 있는 막대, 관리자가 아닐 때)
rep(`      out.push('<div onclick="event.stopPropagation()" title="'+esc(list.map(function(m){return m.name;}).join(', ')+tag)+'" style="'+base+'">'+namesHtml+esc(tag)+'</div>');`,
`      var _ownIn = !_isAdmin() && !_isViewer() && list.some(function(m){ return m.id===myMemberId; });   // r337
      var _barClk = _ownIn ? ('event.stopPropagation();openVacationEdit(\\''+myMemberId+'\\',\\''+dStr+'\\')') : 'event.stopPropagation()';
      out.push('<div onclick="'+_barClk+'" title="'+esc(_ownIn?'내 연차 · 클릭하여 수정/삭제':(list.map(function(m){return m.name;}).join(', ')+tag))+'" style="'+base+(_ownIn?';cursor:pointer':'')+'">'+namesHtml+esc(tag)+'</div>');`);
// 연차 현황 칩 클릭
rep(`        return '<span style="display:inline-block;background:'+vacColor(x.v.type)+';color:#fff;border-radius:5px;font-size:10px;padding:1px 5px;margin:1px">'+lab+tg+'</span>';`,
`        var _canE = (m.id===myMemberId || _admin) && !_isViewer();   // r337
        return '<span'+(_canE?(' onclick="openVacationEdit(\\''+m.id+'\\',\\''+x.date+'\\')" title="클릭하여 수정/삭제"'):'')+' style="display:inline-block;background:'+vacColor(x.v.type)+';color:#fff;border-radius:0;font-size:10px;padding:1px 5px;margin:1px'+(_canE?';cursor:pointer':'')+'">'+lab+tg+'</span>';`);
// 수정/삭제 창 각지게
rep(`    ov.innerHTML = '<div style="width:100%;max-width:480px;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 14px 44px rgba(27,58,107,.22)">'`,
`    ov.innerHTML = '<div style="width:100%;max-width:480px;background:#fff;border-radius:0;overflow:hidden;box-shadow:0 14px 44px rgba(27,58,107,.22)">'`);
// 수정 모드
rep(`  // ─── 개인 일정 보기 모드 (list / cal) ──────────────────`,
`  // r337: 연차 수정 모드 — [수정]은 기존 연차를 바꾸는 것 (새로 하나 더 등록되지 않게)
  (function(){
    var _orig = null;   // {memberId, dates:[...], snap:{key:entry}}
    function _clearOrig(){ if(!_orig) return; _orig.dates.forEach(function(ds){ var k=_orig.memberId+'_'+ds, e=entries[k]; if(e){ var c=Object.assign({},e); delete c.vacation; c.status=''; entries[k]=c; } }); }
    function _restoreOrig(){ if(!_orig) return; Object.keys(_orig.snap).forEach(function(k){ entries[k]=_orig.snap[k]; }); }
    function _setMode(edit){
      var t=document.getElementById('vacModalTitle'), b=document.getElementById('vacModalOk');
      if(t) t.textContent = edit ? '연차 수정' : '연차 등록';
      if(b) b.textContent = edit ? '수정 저장' : '연차 등록';
    }
    var _open = window.openVacationModal;
    window.openVacationModal = function(targetId){ _orig=null; _setMode(false); return _open.apply(this, arguments); };
    var _prev = window.previewVacation;
    window.previewVacation = function(){
      if(!_orig) return _prev.apply(this, arguments);
      _clearOrig(); try{ return _prev.apply(this, arguments); } finally { _restoreOrig(); }
    };
    var _apply = window.applyVacationRange;
    window.applyVacationRange = function(){
      if(!_orig) return _apply.apply(this, arguments);
      var o=_orig; _clearOrig(); var _c=getVacContext();
      var modal=document.getElementById('vacationModal');
      try{ _apply.apply(this, arguments); }catch(e){ _restoreOrig(); throw e; }
      if(modal && modal.style.display!=='none'){ _restoreOrig(); return; }   // 날짜 없음·잔여 부족 → 원래대로
      _orig=null; _setMode(false);
      try{ saveAll(); render(); renderPersonalPage(); updateTodayWidget(); }catch(_e){}
      var vo=document.getElementById('vacAdminOverlay'); if(vo && vo.style.display!=='none'){ try{ openVacAdmin(); }catch(_e){} }
      try{ showInfoModal('연차 수정 완료', '기존 '+o.dates.length+'일을 지우고 '+_c.tName+' '+_c.dates.length+'일 ('+_c.from+'~'+_c.to+')으로 수정했습니다.'); }catch(_e){}
    };
    window.editVacationDay = function(memberId, dkStr){
      var ov=document.getElementById('vacEditOverlay'); if(ov) ov.style.display='none';
      var en=entries[memberId+'_'+dkStr]||{}; var v=en.vacation||{};
      if(en.status!=='휴가' || !en.vacation) return;
      var dates = v.type==='연차' ? _vacRunDates(memberId, dkStr).filter(function(ds){ var e=entries[memberId+'_'+ds]; return e && e.vacation && e.vacation.type==='연차'; }) : [dkStr];
      if(!dates.length) dates=[dkStr];
      openVacationModal(memberId);
      var snap={}; dates.forEach(function(ds){ var k=memberId+'_'+ds; snap[k]=entries[k]; });
      _orig={memberId:memberId, dates:dates, snap:snap}; _setMode(true);
      if(v.type==='반차'){
        setVacType('반차'); document.getElementById('vacSingle').value=dkStr; setVacHalf(v.timeFrom==='09:00'?'오전':'오후');
      } else if(v.type==='반반차'){
        setVacType('반반차'); document.getElementById('vacSingle').value=dkStr;
        var sel=document.getElementById('vacQuarterStart'); if(sel && v.timeFrom) sel.value=v.timeFrom;
      } else {
        setVacType('연차'); document.getElementById('vacStart').value=dates[0]; document.getElementById('vacEnd').value=dates[dates.length-1];
      }
      // 잔여 표시도 기존 연차를 뺀 값으로
      try{ _clearOrig(); var r=calcVacationRemain(memberId), a=calcVacationAlloc(memberId); _restoreOrig();
        var sub=document.getElementById('vacModalSub'); if(sub && !_vacUnlimited(memberId)) sub.textContent='수정 중 · 기존 '+dates.length+'일을 빼면 잔여 '+r+'/'+a+'일'; }catch(_e){ _restoreOrig(); }
      previewVacation();
    };
    window.__vacEditing = function(){ return !!_orig; };
  })();

  // ─── 개인 일정 보기 모드 (list / cal) ──────────────────`);
fs.writeFileSync(OUT,s); console.log('ok');
