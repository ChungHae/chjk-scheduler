  // ─── r305: 회의록 — 작성 완료 표시 · 이수 내역 · 기한 · 안 끝난 일 모아보기 ───
  function _mtStat(m){ var p=_mtProg(m); if(!m || m.status!=='final') return { k:'draft', t:'작성중' }; if(p.t && p.d<p.t) return { k:'prog', t:'작성 완료 · 이수 '+p.d+'/'+p.t }; return { k:'fin', t:(p.t?'완료 · 모두 이수':'작성 완료') }; }
  function _mtBadge(m, long){ var s=_mtStat(m); return '<span class="mt-badge '+s.k+'">'+s.t+((long && m.status==='final' && m.finalBy)?(' · '+_mtEsc(m.finalBy)+' '+_mtFmtShort(m.finalAt)):'')+'</span>'; }
  function _mtLogsOf(it){
    var a=((it&&it.logs)||[]).slice(), seen={}; a.forEach(function(g){ seen[(g.at||0)+'|'+(g.text||'')]=1; });
    try{ _mtMemoLinesOf(it).forEach(function(l){ (l.feedback||[]).forEach(function(f){ var k=(f.ts||0)+'|'+(f.text||''); if(!seen[k]){ seen[k]=1; a.push({ at:f.ts, by:f.by, text:f.text }); } }); }); }catch(_e){}
    a.sort(function(x,y){ return (x.at||0)-(y.at||0); }); return a;
  }
  function _mtLogsHtml(it){ var a=_mtLogsOf(it); if(!a.length) return ''; return '<div class="mt-logs">'+a.map(function(g){ return '<div><span class="d">'+_mtFmtShort(g.at)+' '+_mtEsc(g.by||'')+'</span>'+_mtEsc(g.text||'')+'</div>'; }).join('')+'</div>'; }
  function _mtAddLog(m, it, v){
    var now=Date.now(), me=_mtMe(); it.logs=(it.logs||[]).concat([{ at:now, by:me, text:v }]); it.upd=now;
    try{ var ls=_mtMemoLinesOf(it); if(ls.length){ ls.forEach(function(l){ l.feedback=l.feedback||[]; l.feedback.push({ by:me, text:v, ts:now }); }); _mmSave(); } }catch(_e){}
    m.updatedAt=now; _mtSave();
  }
  function _mtItText(it){ return (it.title?(it.title+': '):'')+(it.text||''); }
  function _mtAskLog(m, it){
    showPromptModal('이수 내역', '"'+_mtEsc(_mtItText(it))+'"<br>어떻게 끝냈는지 한 줄 남겨 두세요. (없으면 비워 두고 닫아도 됩니다)', '', function(v){
      v=String(v||'').trim(); if(!v) return; _mtAddLog(m, it, v); renderMeetingPage(true);
    }, '남기기');
  }
  window.mtLog = function(mid, iid){
    var m=_mtFind(mid); if(!m) return; var it=_mtItem(m, iid); if(!it) return; if(typeof _guardW==='function' && !_guardW()) return;
    showPromptModal('진행 내역', '"'+_mtEsc(_mtItText(it))+'"<br>지금까지 어떻게 됐는지 적으세요. 담당자 일정에도 같이 남습니다.', '', function(v){
      v=String(v||'').trim(); if(!v) return; _mtAddLog(m, it, v); renderMeetingPage(true); _mtToast('내역을 남겼습니다');
    }, '남기기');
  };
  window.mtDue = function(mid, iid, val){
    var m=_mtFind(mid); if(!m) return; var it=_mtItem(m, iid); if(!it) return; if(typeof _guardW==='function' && !_guardW()) return;
    it.due=String(val||''); it.upd=Date.now();
    try{ var ls=_mtMemoLinesOf(it); if(ls.length){ ls.forEach(function(l){ l.when=l.when||{ date:'', time:'' }; l.when.date=it.due; }); _mmSave(); } }catch(_e){}
    m.updatedAt=Date.now(); _mtSave(); renderMeetingPage(true);
    _mtToast(it.due?('기한 '+it.due.slice(5).replace('-','/')+' — 담당자 일정에도 그 날짜로 들어갑니다'):'기한을 지웠습니다');
  };
  function _mtDueHtmlOf(m, it, isAgenda){
    if(isAgenda || it.done) return (it.due?('<span class="mt-by">기한 '+_mtEsc(it.due.slice(5).replace('-','/'))+'</span>'):'');
    var over=(it.due && it.due<_mmToday());
    return '<input type="date" class="mt-dd'+(over?' over':'')+(it.due?'':' none')+'" value="'+_mtEsc(it.due||'')+'" title="'+(over?'기한이 지났습니다':'기한 — 담당자 일정에 그 날짜로 들어갑니다')+'" onchange="mtDue(\''+m.id+'\',\''+it.id+'\',this.value)">';
  }
  function _mtItemHtml(m, it, isAgenda, print){
    var h=_mtItemHtml0(m, it, isAgenda, print), logs=_mtLogsHtml(it);
    if(print) return h+logs;
    var ex=_mtDueHtmlOf(m, it, isAgenda)+'<button type="button" class="mt-logbtn" onclick="mtLog(\''+m.id+'\',\''+it.id+'\')" title="진행·이수 내역 남기기">내역'+((it.logs&&it.logs.length)?(' '+it.logs.length):'')+'</button>';
    var i=h.lastIndexOf('</div>'); return h.slice(0,i)+ex+'</div>'+logs;
  }
  // 안 끝난 일 모아보기 — 회의가 끝난 뒤에도 계속 지켜볼 것들
  var _mtWatchMine=false;
  function _mtOpenItems(){
    var out=[], carried={};
    (meetings||[]).forEach(function(m){ var f=function(i){ if(i && i.from) carried[i.from+'|'+(i.text||'')]=1; }; (m.agenda||[]).forEach(f); (m.reports||[]).forEach(function(r){ (r.items||[]).forEach(f); }); });
    (meetings||[]).forEach(function(m){
      (m.reports||[]).forEach(function(r){ (r.items||[]).forEach(function(i){ if(i && !i.done && !carried[m.id+'|'+(i.text||'')]) out.push({ m:m, it:i, name:r.name }); }); });
      (m.agenda||[]).forEach(function(a){ if(a && !a.done && !carried[m.id+'|'+(a.text||'')]) out.push({ m:m, it:a, name:'' }); });
    });
    var t=_mmToday();
    out.forEach(function(o){ var d=String(o.m.date||''); var days=0; try{ if(d){ var p=d.split('-'); days=Math.round((new Date(t.replace(/-/g,'/'))-new Date(+p[0],+p[1]-1,+p[2]))/86400000); } }catch(_e){} o.days=days; o.over=!!(o.it.due && o.it.due<t); });
    out.sort(function(a,b){ if(a.over!==b.over) return a.over?-1:1; var da=a.it.due||'9999', db=b.it.due||'9999'; if(da!==db) return da<db?-1:1; return b.days-a.days; });
    return out;
  }
  window.mtWatchMine = function(on){ _mtWatchMine=!!on; renderMeetingPage(true); };
  function _mtWatchHtml(){
    var all=_mtOpenItems(); if(!all.length) return '';
    var me=_mtMe(), list=_mtWatchMine?all.filter(function(o){ return o.name===me; }):all;
    var nOver=all.filter(function(o){ return o.over; }).length, nNo=all.filter(function(o){ return !o.name; }).length;
    var h='<details class="mt-watch" open><summary><b>안 끝난 일 '+all.length+'건</b>'+(nOver?(' <span class="over">기한 지남 '+nOver+'</span>'):'')+(nNo?(' <span class="no">담당 없음 '+nNo+'</span>'):'')
      +'<label onclick="event.stopPropagation()"><input type="checkbox"'+(_mtWatchMine?' checked':'')+' onchange="mtWatchMine(this.checked)"> 내 것만</label></summary>';
    if(!list.length) h+='<div class="mt-watch-empty">내 담당으로 남은 일이 없습니다.</div>';
    else { h+='<table><thead><tr><th></th><th>할 일</th><th>담당</th><th>기한</th><th>회의</th><th>최근 내역</th><th></th></tr></thead><tbody>';
      list.slice(0,60).forEach(function(o){ var lg=_mtLogsOf(o.it), last=lg.length?lg[lg.length-1]:null;
        h+='<tr><td><span class="mt-chk" onclick="mtToggle(\''+o.m.id+'\',\''+o.it.id+'\')" title="완료"></span></td>'
          +'<td class="tx">'+_mtEsc(_mtItText(o.it))+'</td>'
          +'<td>'+(o.name?_mtEsc(o.name):'<span class="no">담당 없음</span>')+'</td>'
          +'<td>'+(o.it.due?('<span class="'+(o.over?'over':'')+'">'+_mtEsc(o.it.due.slice(5).replace('-','/'))+'</span>'):'<span class="dim">-</span>')+'</td>'
          +'<td><a onclick="mtOpen(\''+o.m.id+'\')">'+_mtEsc(String(o.m.date||'').slice(5).replace('-','/'))+' '+_mtEsc(o.m.title||'')+'</a><span class="dim"> · '+o.days+'일 전</span></td>'
          +'<td class="lg">'+(last?('<span class="dim">'+_mtFmtShort(last.at)+' '+_mtEsc(last.by||'')+'</span> '+_mtEsc(last.text||'')):'<span class="dim">아직 없음</span>')+'</td>'
          +'<td><button type="button" class="mt-logbtn" onclick="mtLog(\''+o.m.id+'\',\''+o.it.id+'\')">내역</button></td></tr>'; });
      h+='</tbody></table>'+(list.length>60?('<div class="mt-watch-empty">… 외 '+(list.length-60)+'건</div>'):''); }
    return h+'</details>';
  }
