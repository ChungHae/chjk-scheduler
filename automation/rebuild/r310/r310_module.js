  // ─── r310: 회의록 항목 기간(시작일 ~ 마감일) — 한 달력에서 찍거나 글로 적기 · 마감 지나면 진행 확인 ───
  function _mtYmd(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function _mtD(s){ var p=String(s||'').split('-'); return (p.length===3)?new Date(+p[0],+p[1]-1,+p[2]):null; }
  function _mtMd(s){ var p=String(s||'').split('-'); return (p.length===3)?((+p[1])+'/'+(+p[2])):''; }
  function _mtPerText(it){ var s=(it&&it.start)||'', e=(it&&it.due)||''; if(s&&e) return _mtMd(s)+' ~ '+_mtMd(e); if(e) return '~ '+_mtMd(e); if(s) return _mtMd(s)+' ~'; return ''; }
  function _mtOverDays(it){ if(!it || it.done || !it.due) return 0; var a=_mtD(it.due), b=_mtD(_mmToday()); if(!a||!b) return 0; var n=Math.round((b-a)/86400000); return n>0?n:0; }
  function _mtTok(t, ref){
    t=String(t||'').trim().replace(/까지$/,'').trim(); if(!t) return null; var m, o=null;
    if((m=t.match(/^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?$/))) o={ y:+m[1], m:+m[2], d:+m[3], full:true };
    else if((m=t.match(/^(\d{2})([-./])(\d{1,2})\2(\d{1,2})$/))) o={ y:2000+(+m[1]), m:+m[3], d:+m[4], full:true };
    else if((m=t.match(/^(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?$/))) o={ y:ref.getFullYear(), m:+m[1], d:+m[2] };
    else if((m=t.match(/^(\d{1,2})\s*일?$/))) o={ y:ref.getFullYear(), m:ref.getMonth()+1, d:+m[1], dayOnly:true };
    if(!o || o.m<1 || o.m>12 || o.d<1 || o.d>new Date(o.y, o.m, 0).getDate()) return null;
    return o;
  }
  function _mtTokDate(o){ return new Date(o.y, o.m-1, o.d); }
  // "12/8~12/20" · "12.8-20" · "8~20" · "12월 8일부터 20일까지" · "20"(마감만) · "2026-12-08 ~ 2026-12-20"
  function _mtParsePeriod(str){
    var t=String(str||'').trim(); if(!t) return { s:'', e:'' };
    var today=_mtD(_mmToday())||new Date();
    var one=_mtTok(t, today);
    if(one){ var d1=_mtTokDate(one); if(!one.full && !one.dayOnly && d1<today && (today-d1)>180*86400000) d1=new Date(one.y+1, one.m-1, one.d); return { s:'', e:_mtYmd(d1) }; }
    var parts=t.split(/\s*(?:~|～|∼|→|–|—|부터)\s*|\s+-\s+/);
    if(parts.length!==2){ var mm=t.match(/^([^\-]+?)\s*-\s*([^\-]+)$/); parts=mm?[mm[1], mm[2]]:parts; }
    if(parts.length!==2) return null;
    var a=_mtTok(parts[0], today), sd, ed;
    if(!String(parts[0]).trim()){ var b0=_mtTok(parts[1], today); return b0?{ s:'', e:_mtYmd(_mtTokDate(b0)) }:null; }
    if(!a) return null; sd=_mtTokDate(a);
    if(!String(parts[1]).trim()) return { s:_mtYmd(sd), e:'' };
    var b=_mtTok(parts[1], sd); if(!b) return null; ed=_mtTokDate(b);
    if(ed<sd && !b.full){ if(b.dayOnly) ed=new Date(sd.getFullYear(), sd.getMonth()+1, b.d); else ed=new Date(b.y+1, b.m-1, b.d); }
    if(ed<sd){ var x=sd; sd=ed; ed=x; }
    return { s:_mtYmd(sd), e:_mtYmd(ed) };
  }
  window.mtPeriod = function(mid, iid, s, e){
    var m=_mtFind(mid); if(!m) return; var it=_mtItem(m, iid); if(!it) return; if(typeof _guardW==='function' && !_guardW()) return;
    it.start=String(s||''); it.due=String(e||''); if(!it.due) delete it.chkAt; it.upd=Date.now();
    try{ var ls=_mtMemoLinesOf(it); if(ls.length){ ls.forEach(function(l){ l.when=l.when||{ date:'', time:'' }; l.when.date=it.due||it.start||''; }); _mmSave(); } }catch(_e){}
    m.updatedAt=Date.now(); _mtSave(); renderMeetingPage(true);
    var tx=_mtPerText(it); _mtToast(tx?('기간 '+tx+(it.due?' — 마감일이 담당자 일정에도 들어갑니다':'')):'기간을 지웠습니다');
  };
  // ── 달력 하나로 시작일·마감일 고르기 ──
  var _mtPP=null;
  function _mtPPCal(){
    var p=_mtPP; if(!p) return ''; var y=p.y, mo=p.m, first=new Date(y, mo-1, 1), n=new Date(y, mo, 0).getDate(), t=_mmToday();
    var h='<div class="mt-pp-h"><button type="button" onclick="mtPerNav(-1)" title="이전 달">‹</button><b>'+y+'년 '+mo+'월</b><button type="button" onclick="mtPerNav(1)" title="다음 달">›</button></div><div class="mt-pp-g">';
    ['일','월','화','수','목','금','토'].forEach(function(w, i){ h+='<span class="w'+(i===0?' sun':'')+'">'+w+'</span>'; });
    for(var i=0;i<first.getDay();i++) h+='<span></span>';
    for(var d=1; d<=n; d++){ var ds=y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0');
      var c='d'; if(ds===p.s) c+=' s'; if(ds===p.e) c+=' e'; if(p.s && p.e && ds>p.s && ds<p.e) c+=' in'; if(ds===t) c+=' today';
      h+='<span class="'+c+'" data-d="'+ds+'" onclick="mtPerPick(\''+ds+'\')">'+d+'</span>'; }
    h+='</div><div class="mt-pp-hint">'+((p.s && !p.e)?'이제 <b>마감일</b>을 누르세요':(p.s && p.e?('시작 '+_mtMd(p.s)+' · 마감 '+_mtMd(p.e)):(p.e?('마감 '+_mtMd(p.e)+' (시작일 없음)'):'먼저 <b>시작일</b>, 다음에 <b>마감일</b>을 누르세요')))+'</div>';
    return h;
  }
  function _mtPPSync(skipInput){
    var p=_mtPP; if(!p) return; var c=document.getElementById('mtPerCal'); if(c) c.innerHTML=_mtPPCal();
    if(!skipInput){ var i=document.getElementById('mtPerIn'); if(i) i.value=(p.s&&p.e)?(_mtMd(p.s)+'~'+_mtMd(p.e)):(p.e?_mtMd(p.e):(p.s?(_mtMd(p.s)+'~'):'')); }
  }
  window.mtPerOpen = function(mid, iid, el){
    var m=_mtFind(mid); if(!m) return; var it=_mtItem(m, iid); if(!it) return;
    var base=_mtD(it.start||it.due||_mmToday())||new Date();
    _mtPP={ mid:mid, iid:iid, s:it.start||'', e:it.due||'', y:base.getFullYear(), m:base.getMonth()+1 };
    var pop=document.getElementById('mtPerPop');
    if(!pop){ pop=document.createElement('div'); pop.id='mtPerPop'; pop.className='mt-pp'; document.body.appendChild(pop);
      document.addEventListener('mousedown', function(ev){ var pp=document.getElementById('mtPerPop'); if(!pp || pp.style.display==='none') return; if(pp.contains(ev.target) || (ev.target.closest && ev.target.closest('.mt-per'))) return; mtPerClose(); }); }
    pop.innerHTML='<div class="mt-pp-t">기간 <span>'+_mtEsc(_mtItText(it)).slice(0,40)+'</span></div>'
      +'<input id="mtPerIn" autocomplete="off" placeholder="적어도 됩니다 — 12/8~12/20 · 8~20 · 20" onkeydown="mtPerKey(event)" onchange="mtPerType()">'
      +'<div class="mt-pp-q"><span>오늘부터</span><button type="button" onclick="mtPerQuick(7)">1주</button><button type="button" onclick="mtPerQuick(14)">2주</button><button type="button" onclick="mtPerQuick(30)">한 달</button></div>'
      +'<div id="mtPerCal"></div>'
      +'<div class="mt-pp-f"><button type="button" onclick="mtPerClear()">지우기</button><span style="flex:1"></span><button type="button" onclick="mtPerClose()">닫기</button><button type="button" class="pri" onclick="mtPerSave()">저장</button></div>';
    pop.style.display='block'; _mtPPSync();
    var r=(el && el.getBoundingClientRect)?el.getBoundingClientRect():{ left:window.innerWidth/2-130, bottom:window.innerHeight/2-170, top:window.innerHeight/2-170 };
    var w=264, hgt=pop.offsetHeight||340, left=Math.max(8, Math.min(r.left, window.innerWidth-w-8)), top=r.bottom+4; if(top+hgt>window.innerHeight-8) top=Math.max(8, r.top-hgt-4);
    pop.style.left=left+'px'; pop.style.top=top+'px';
    setTimeout(function(){ var i=document.getElementById('mtPerIn'); if(i){ try{ i.focus(); i.select(); }catch(_e){} } }, 30);
  };
  window.mtPerClose = function(){ var p=document.getElementById('mtPerPop'); if(p) p.style.display='none'; _mtPP=null; };
  window.mtPerNav = function(n){ var p=_mtPP; if(!p) return; var d=new Date(p.y, p.m-1+n, 1); p.y=d.getFullYear(); p.m=d.getMonth()+1; _mtPPSync(true); };
  window.mtPerPick = function(ds){ var p=_mtPP; if(!p) return;
    if(!p.s || (p.s && p.e)){ p.s=ds; p.e=''; } else if(ds<p.s){ p.s=ds; } else { p.e=ds; }
    _mtPPSync(); };
  window.mtPerQuick = function(n){ var p=_mtPP; if(!p) return; var t=_mtD(_mmToday()); p.s=_mtYmd(t); var e=new Date(t.getFullYear(), t.getMonth(), t.getDate()+n); p.e=_mtYmd(e); p.y=e.getFullYear(); p.m=e.getMonth()+1; _mtPPSync(); };
  window.mtPerType = function(){ var p=_mtPP, i=document.getElementById('mtPerIn'); if(!p || !i) return false;
    var r=_mtParsePeriod(i.value); if(!r){ i.classList.add('bad'); return false; } i.classList.remove('bad');
    p.s=r.s; p.e=r.e; var b=_mtD(r.s||r.e); if(b){ p.y=b.getFullYear(); p.m=b.getMonth()+1; } _mtPPSync(true); return true; };
  window.mtPerKey = function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); if(mtPerType()) mtPerSave(); } else if(ev.key==='Escape'){ mtPerClose(); } };
  window.mtPerClear = function(){ var p=_mtPP; if(!p) return; var a=p.mid, b=p.iid; mtPerClose(); mtPeriod(a, b, '', ''); };
  window.mtPerSave = function(){ var p=_mtPP; if(!p) return; var i=document.getElementById('mtPerIn');
    if(i && document.activeElement===i && String(i.value).trim()){ if(!mtPerType()){ _mtToast('날짜를 알아보지 못했습니다 — 예) 12/8~12/20'); return; } }
    var a=p.mid, b=p.iid, s=p.s, e=p.e; mtPerClose(); mtPeriod(a, b, s, e); };
  // ── 마감이 지난 일: 표시 + 진행 확인 ──
  function _mtOvrHtml(m, it){ var n=_mtOverDays(it); if(!n) return '';
    return '<button type="button" class="mt-ovr" onclick="mtChk(\''+m.id+'\',\''+it.id+'\')" title="마감일이 지났습니다 — 눌러서 진행 여부를 확인하세요">기한 지남 '+n+'일 · '+(it.chkAt?(_mtFmtShort(it.chkAt)+' 확인'):'진행 확인')+'</button>'; }
  function _mtDueHtmlOf(m, it, isAgenda){
    var tx=_mtPerText(it);
    if(it.done) return tx?('<span class="mt-by">기간 '+_mtEsc(tx)+'</span>'):'';
    return '<button type="button" class="mt-per'+(tx?'':' none')+(_mtOverDays(it)?' over':'')+'" onclick="mtPerOpen(\''+m.id+'\',\''+it.id+'\',this)" title="기간(시작일 ~ 마감일) 정하기">'+(tx?_mtEsc(tx):'＋기간')+'</button>'+_mtOvrHtml(m, it);
  }
  function _mtPerPrint(it){ var tx=_mtPerText(it); return tx?('<span class="mt-by">기간 '+_mtEsc(tx)+(_mtOverDays(it)?' · 기한 지남':'')+'</span>'):''; }
  function _mtPerCell(o){ var tx=_mtPerText(o.it), n=_mtOverDays(o.it); if(!tx) return '<span class="dim">-</span>'; return '<span class="'+(n?'over':'')+'">'+_mtEsc(tx)+'</span>'+(n?(' <span class="over">+'+n+'일</span>'):''); }
  function _mtChkBtn(o){ return _mtOverDays(o.it)?('<button type="button" class="mt-ovr" onclick="mtChk(\''+o.m.id+'\',\''+o.it.id+'\')">'+(o.it.chkAt?(_mtFmtShort(o.it.chkAt)+' 확인'):'진행 확인')+'</button> '):''; }
  var _mtChkCur=null;
  window.mtChk = function(mid, iid){
    var m=_mtFind(mid); if(!m) return; var it=_mtItem(m, iid); if(!it) return; _mtChkCur={ mid:mid, iid:iid };
    var ov=document.getElementById('mtChkOv');
    if(!ov){ ov=document.createElement('div'); ov.id='mtChkOv'; ov.className='mt-chkov'; document.body.appendChild(ov); ov.addEventListener('click', function(e){ if(e.target===ov) mtChkDo(''); }); }
    var lg=_mtLogsOf(it), last=lg.length?lg[lg.length-1]:null;
    ov.innerHTML='<div class="box"><div class="hd">진행 확인</div><div class="bd"><div class="tx">'+_mtEsc(_mtItText(it))+'</div>'
      +'<div class="meta">기간 '+_mtEsc(_mtPerText(it))+' · <b>'+_mtOverDays(it)+'일 지남</b></div>'
      +(last?('<div class="meta">최근 내역 — '+_mtFmtShort(last.at)+' '+_mtEsc(last.by||'')+': '+_mtEsc(last.text||'')+'</div>'):'<div class="meta">아직 남긴 내역이 없습니다.</div>')
      +'<div class="q">지금 어떻게 됐나요?</div>'
      +'<button type="button" class="b done" onclick="mtChkDo(\'done\')">끝났습니다 <span>완료로 표시</span></button>'
      +'<button type="button" class="b" onclick="mtChkDo(\'ing\')">진행 중입니다 <span>지금 상황을 한 줄 남기기</span></button>'
      +'<button type="button" class="b" onclick="mtChkDo(\'per\')">기간을 다시 정합니다 <span>마감일 변경</span></button>'
      +'</div><div class="ft"><button type="button" onclick="mtChkDo(\'\')">닫기</button></div></div>';
    ov.style.display='flex';
  };
  window.mtChkDo = function(act){
    var cur=_mtChkCur; _mtChkCur=null; var ov=document.getElementById('mtChkOv'); if(ov) ov.style.display='none';
    if(!cur || !act) return; var m=_mtFind(cur.mid); if(!m) return; var it=_mtItem(m, cur.iid); if(!it) return;
    if(act==='done'){ if(!it.done) mtToggle(cur.mid, cur.iid); return; }
    if(act==='per'){ mtPerOpen(cur.mid, cur.iid, null); return; }
    if(typeof _guardW==='function' && !_guardW()) return;
    showPromptModal('진행 중', '"'+_mtEsc(_mtItText(it))+'"<br>지금 상황을 한 줄 적어 두세요. (비워 둬도 확인한 날짜는 남습니다)', '', function(v){
      v=String(v||'').trim(); it.chkAt=Date.now(); it.upd=it.chkAt;
      if(v) _mtAddLog(m, it, v); else { m.updatedAt=Date.now(); _mtSave(); }
      renderMeetingPage(true); _mtToast('확인했습니다'+(v?' — 내역을 남겼습니다':''));
    }, '확인');
  };
