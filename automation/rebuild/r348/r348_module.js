  // ─── r348: 업체 이력 — 견적별 메일 발송·가격 변경·진행 상태·인계 메모 (보기 화면, 견적서 작성과 분리) ───
  //  저장 자리(견적마다 따로 쓰므로 동시에 저장해도 서로 덮지 않는다):
  //   _qsaved/_hst/<견적id> = {st,stAt,stBy,why, next,nextDate,nextWho, note,noteBy,noteAt, sentAt, upBy,upAt}
  //   _qsaved/_hev/<견적id>/<기록id> = {at,by,k:'save'|'st'|'note'|'log', …}
  //   _qsaved/_hvm/<업체> = {name,memo,by,at}
  //  메일 발송·대성 발주·매입처 문의는 이미 있는 기록(q.mail · q.dsOrders · pvInq)을 그대로 읽는다.
  var _QH_ST=['작성 중','답변 대기','수주','발주 완료','종료'];
  var _qh={ vn:'', st:'', page:1, open:'', hst:null, vm:{}, ev:{}, items:{}, err:'', seq:0, draft:null };
  var _QH_PER=15;
  function _qhWho(){ return (typeof _authUser!=='undefined'&&_authUser&&_authUser.name)||''; }
  function _qhUrl(p){ return _fbDbUrl+'/'+_FB_PATH+'_qsaved/'+p+'.json'; }
  function _qhKey(vn){ return encodeURIComponent(String(vn||'').trim()).replace(/[_.!~*'()]/g,function(c){ return '%'+c.charCodeAt(0).toString(16).toUpperCase(); }).replace(/%/g,'_'); }
  function _qhId(){ return 'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
  async function _qhGet(p){ var r=await _fbFetch(_qhUrl(p)); if(!r||!r.ok) throw new Error('읽기 실패 (HTTP '+(r?r.status:'네트워크')+')'); return await r.json(); }
  async function _qhWrite(p, body, method){ var r=await _fbFetch(_qhUrl(p),{method:method||'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)}); if(!r||!r.ok) throw new Error('저장 실패 (HTTP '+(r?r.status:'네트워크')+')'); }
  // 자동 기록은 실패해도 견적 저장을 막지 않는다 — 이 PC 에 모아 두었다가 다음에 다시 보낸다
  function _qhQ(v){ if(v===undefined){ try{ return JSON.parse(localStorage.getItem('qh_queue')||'[]')||[]; }catch(_e){ return []; } } try{ localStorage.setItem('qh_queue', JSON.stringify(v.slice(-200))); }catch(_e2){} }
  var _qhFlushP=null;
  function _qhFlush(){
    if(_qhFlushP) return _qhFlushP;
    _qhFlushP=(async function(){
      try{ for(;;){ var q=_qhQ(); if(!q.length || !_fbDbUrl) break; await _qhWrite(q[0].p, q[0].b, q[0].m); _qhQ(_qhQ().slice(1)); } }catch(_e){}
    })();
    var p=_qhFlushP; p.then(function(){ _qhFlushP=null; }); return p;
  }
  function _qhAuto(list){ if(_isViewer()) return Promise.resolve(); _qhQ(_qhQ().concat(list)); return _qhFlush(); }
  // ── 가격 요약: 견적 화면 합계 상자와 같은 셈(단종 줄 제외, NEGO 반영, SMC 는 대성 35% 기준 실마진) ──
  function _qhNum(v){ return (v===null||v===undefined||v==='')?null:Number(v); }
  function _qhRow(c){
    var qty=Number(c.qty)||1, e=_qhNum(c.e), buy=_qhNum(c.buy), disc=(c.disc!=null&&String(c.disc).trim()!==''), sell=disc?null:_qhNum(c.sell), rb=null;
    try{ if(!c.pl && sell!=null && buy!=null && e>0 && _qhMakerOf(c).cls==='SMC'){ var r0=_qCalcBuy(e,0.35); if(r0<buy) rb=r0; } }catch(_e){}
    return { qty:qty, e:e, buy:buy, sell:sell, rb:rb, dc:(e>0&&buy!=null)?_qDcOf(e,buy):null, mg:(sell>0&&buy!=null)?_qMarginOf(buy,sell):null, rm:rb!=null?_qMarginOf(rb,sell):null };
  }
  function _qhSum(items, nego){
    var se=0, sb=0, ts=0, tb=0, tr=0, real=false, miss=0;
    (items||[]).forEach(function(c){ if(!c) return; var r=_qhRow(c);
      if(r.sell!=null) ts+=r.sell*r.qty;
      if(r.dc!=null){ se+=r.e*r.qty; sb+=r.buy*r.qty; }
      if(r.sell!=null&&r.buy!=null){ tb+=r.buy*r.qty; tr+=(r.rb!=null?r.rb:r.buy)*r.qty; if(r.rb!=null) real=true; }
      if(r.sell!=null&&r.buy==null) miss++; });
    var f=ts-(Number(nego)||0), ok=tb>0&&f>0;
    return { total:f, dc:se>0?(1-sb/se):null, mg:ok?(1-tb/f):null, rm:(ok&&real)?(1-tr/f):null, miss:miss };
  }
  function _qhPct(v){ return (v==null||isNaN(v))?'-':(v*100).toFixed(1)+'%'; }
  function _qhR(v){ return v==null?null:Math.round(v*1000)/1000; }
  // 무엇이 바뀌었나 — 같은 규격끼리(같은 규격이 여러 줄이면 순서대로) 견준다
  function _qhDiff(a, b){
    var F=['e','buy','sell','qty'], idx=function(L){ var n={}, m={}, o=[]; (L||[]).forEach(function(c){ if(!c||(!String(c.spec||'').trim()&&!String(c.name||'').trim())) return; var k=_qNorm(c.spec||c.name); n[k]=(n[k]||0)+1; k+='#'+n[k]; m[k]=c; o.push(k); }); return {m:m,o:o}; };
    var A=idx(a), B=idx(b), out=[];
    B.o.forEach(function(k){ var y=B.m[k], x=A.m[k], s=String(y.spec||y.name||''); if(!x){ out.push({s:s,f:'add'}); return; }
      F.forEach(function(f){ var p=f==='qty'?(Number(x.qty)||1):_qhNum(x[f]), q=f==='qty'?(Number(y.qty)||1):_qhNum(y[f]); if(p!==q) out.push({s:s,f:f,a:p,b:q}); }); });
    A.o.forEach(function(k){ if(!B.m[k]) out.push({s:String(A.m[k].spec||A.m[k].name||''),f:'del'}); });
    return out;
  }
  async function _qhBefore(id){   // 견적을 덮어쓰기 직전 상태
    var ex=(quoteSaved||[]).find(function(x){ return x.id===id; }); if(!ex) return { isNew:true };
    var o={ isNew:false, nego:ex.nego, items:null }; try{ var it=await _qsBlobGet(id); if(Array.isArray(it)) o.items=it; }catch(_e){}
    return o;
  }
  function _qhAfterSave(id, prev, items, nego, who){
    var now=Date.now(), s=_qhSum(items,nego), ev={ at:now, by:who||'', k:'save', dc:_qhR(s.dc), mg:_qhR(s.mg), total:s.total, n:items.length };
    if(prev.isNew) ev.first=true;
    else if(prev.items){
      var d=_qhDiff(prev.items,items), p=_qhSum(prev.items,prev.nego); if(!d.length && (Number(prev.nego)||0)===(Number(nego)||0)) return Promise.resolve();   // 내용이 같으면(다시 내려받기 등) 남기지 않는다
      ev.pdc=_qhR(p.dc); ev.pmg=_qhR(p.mg); ev.ptotal=p.total; ev.ch=d.slice(0,40); ev.chN=d.length;
    } else ev.noPrev=true;
    delete _qh.items[id]; delete _qh.ev[id];
    return _qhAuto([{p:'_hev/'+id+'/'+_qhId(), b:ev, m:'PUT'},{p:'_hst/'+id, b:{upBy:who||'', upAt:now}, m:'PATCH'}]);
  }
  // ── 진행 상태: 담당자가 누른 것 + 그 뒤에 일어난 발송·발주 ──
  function _qhLast(L){ return (L||[]).reduce(function(m,x){ return Math.max(m, Number(x&&x.at)||0); },0); }
  function _qhState(q){
    var h=(_qh.hst||{})[q.id]||{}, m=Math.max(_qhLast(q.mail), Number(h.sentAt)||0), po=_qhLast(q.dsOrders), st=h.st||'', at=Number(h.stAt)||0;
    if(m>at && st!=='수주' && st!=='발주 완료'){ st='답변 대기'; }
    if(po>(Number(h.stAt)||0)){ st='발주 완료'; }
    if(!st && h.upAt) st='작성 중';
    return { st:st, sent:m, h:h, days:(st==='답변 대기'&&m)?Math.floor((new Date(dk(new Date())+'T00:00:00')-new Date(dk(new Date(m))+'T00:00:00'))/864e5):null };
  }
  function _qhAct(st){ return !!st && st!=='종료'; }
  function _qhStHtml(s){ if(!s.st) return '<span class="qh-g">기록 없음</span>'; var c={'답변 대기':'#b45309','수주':'#1d4ed8','발주 완료':'#15803d','종료':'#6b7280'}[s.st]||'#14305c';
    return '<b style="color:'+c+'">'+s.st+'</b>'+(s.days!=null?' <span class="qh-g">'+(s.days?(s.days+'일째'):'오늘')+'</span>':'')+(s.st==='종료'&&s.h.why?'<div class="qh-g">'+esc(s.h.why)+'</div>':''); }
  function _qhT(t){ if(!t) return ''; var d=new Date(t), p=function(n){ return ('0'+n).slice(-2); }; return (d.getFullYear()!==new Date().getFullYear()?d.getFullYear()+'/':'')+p(d.getMonth()+1)+'/'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes()); }
  function _qhDate(q){ var m=String(q.title||'').match(/(\d{4})(\d{2})(\d{2})/); return m?(m[1]+'-'+m[2]+'-'+m[3]):_poYmd(q.savedAt); }
  function _qhList(){
    var k=_qh.vn.trim(), n=_qNorm(k), L=_poQuotes(), ex=L.filter(function(q){ return String(q.vname||'').trim()===k; });
    if(k) L=ex.length?ex:L.filter(function(q){ return _qNorm(q.vname).indexOf(n)>=0 || _qNorm(q.title).indexOf(n)>=0 || _qNorm(q.note).indexOf(n)>=0; });
    return { exact:ex.length>0, all:L.slice().sort(function(a,b){ return _qWorkAt(b)-_qWorkAt(a); }) };
  }
  // ── 화면 ──
  (function(){ if(document.getElementById('qhCss')) return; var po=document.getElementById('poCss'), st=document.createElement('style'); st.id='qhCss';
    st.textContent=(po?po.textContent.split('#pageOrder').join('#qSubHist'):'')+'\n'+[
      '#qSubHist .po-toolbar input.po-flat{ width:300px; } #qSubHist .qh-g{ color:#6b7280; font-size:11.5px; font-weight:400; }',
      '#qSubHist .qh-bar{ display:flex; gap:8px 26px; flex-wrap:wrap; align-items:center; margin:0 calc(var(--mpx) * -1); padding:10px var(--mpx); font-size:13px; border-bottom:1px solid #d3dce6; }',
      '#qSubHist .qh-ro{ background:#f4f6f9; color:#4b5563; font-size:12.5px; } #qSubHist .qh-bar b{ color:#14305c; }',
      '#qSubHist tr.qh-row{ cursor:pointer; } #qSubHist tr.qh-row:hover td, #qSubHist tr.qh-on td{ background:#f6f9fd; } #qSubHist table.po-tbl td.qh-dt{ padding:0; background:#fff; }',
      '#qSubHist .qh-two{ display:grid; grid-template-columns:1fr 1fr; } #qSubHist .qh-two > div{ padding:14px var(--mpx); min-width:0; } #qSubHist .qh-two > div + div{ border-left:1px solid #e4e9f0; }',
      '#qSubHist .qh-h{ font-weight:700; color:#14305c; margin:0 0 8px; } #qSubHist .qh-ev{ display:grid; grid-template-columns:96px 64px 1fr; gap:4px; padding:6px 0; border-top:1px solid #eef1f5; line-height:1.55; overflow-wrap:anywhere; }',
      '#qSubHist .qh-it{ overflow-x:auto; border:1px solid #e4e9f0; margin-bottom:14px; } #qSubHist .qh-it table{ width:100%; border-collapse:collapse; font-size:12.5px; } #qSubHist table.po-tbl .qh-it th, #qSubHist table.po-tbl .qh-it td{ position:static !important; padding:5px 8px; white-space:nowrap; }',
      '#qSubHist .qh-f{ display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:8px; } #qSubHist .qh-in{ box-sizing:border-box; border:1px solid #d3dce6; border-radius:0; padding:5px 8px; font:inherit; font-size:12.5px; background:#fff; color:#14305c; } #qSubHist .qh-in:focus{ outline:none; box-shadow:inset 0 0 0 2px #1B3A6B; }',
      '#qSubHist .qh-l{ width:70px; font-size:12px; color:#6b7280; } #qSubHist .qh-s{ padding:4px 10px; font-size:12px; } #qSubHist .qh-s.on{ background:#1B3A6B; border-color:#1B3A6B; color:#fff; }',
      '#qSubHist .qh-pg{ display:flex; justify-content:center; align-items:center; gap:10px; padding:12px; font-size:12px; color:#6b7280; }',
      '#qSubHist .qh-err{ background:#fef2f2; border:1px solid #fca5a5; color:#b91c1c; padding:10px 14px; font-size:13px; margin:12px 0; }',
      '@media (max-width:900px){ #qSubHist .po-toolbar{ position:static; } #qSubHist .qh-two{ grid-template-columns:1fr; } #qSubHist .qh-two > div + div{ border-left:0; border-top:1px solid #e4e9f0; } #qSubHist table.po-tbl{ min-width:1050px !important; } }'
    ].join('\n'); document.head.appendChild(st); })();
  function _qhLeave(){ if(_qh.draft&&_qh.draft.dirty&&!confirm('저장하지 않은 진행 상태·메모가 있습니다. 버리고 넘어갈까요?')) return false; _qh.draft=null; return true; }
  window.qhOpen=function(){   // 견적서 작성 화면의 [업체 이력] 단추 — 작성 중인 견적은 건드리지 않는다
    if(!_qhLeave()){ qSetSubTab('hist'); return; }
    _qh.vn=_qVName(_qCurId)||((_qCart||[])[0]&&_qCart[0].vname)||''; _qh.st=''; _qh.page=1; _qh.open=''; _qh.draft=null; qSetSubTab('hist');
  };
  window.qhVendor=function(v){ if(!_qhLeave()){ document.getElementById('qhVn').value=_qh.vn; return; } _qh.vn=String(v||''); _qh.page=1; _qh.open=''; _qh.draft=null; _qhPaint(); _qhVm(); };
  window.qhFilter=function(v){ if(!_qhLeave()){ document.getElementById('qhSt').value=_qh.st; return; } _qh.st=v; _qh.page=1; _qh.open=''; _qh.draft=null; _qhPaint(); };
  window.qhPage=function(d){ if(!_qhLeave()) return; _qh.page+=d; _qh.open=''; _qh.draft=null; _qhPaint(); };
  window.qhReload=function(){ if(!_qhLeave()) return; _qh.ev={}; _qh.items={}; _qh.vm={}; _qh.draft=null; renderHistPage(); };
  window.renderHistPage=async function(){
    var el=document.getElementById('qSubHist'); if(!el) return; var seq=++_qh.seq;
    var dn=_qCartHasContent()?(_qQuoteNo||_qVName(_qCurId)||'새 견적'):'';
    el.innerHTML='<div class="po-wrap"><div class="po-toolbar"><span class="po-lb">업체 이력</span><span class="po-div"></span><input id="qhVn" class="po-flat" list="qhVnList" autocomplete="off" placeholder="업체명 검색 (비우면 전체)…" value="'+_poA(_qh.vn)+'" oninput="qhVendor(this.value)"><datalist id="qhVnList">'+_poVendors().slice(0,300).map(function(v){ return '<option value="'+_poA(v)+'">'; }).join('')+'</datalist>'
      +'<select id="qhSt" class="po-flat" aria-label="진행 상태" onchange="qhFilter(this.value)">'+['','진행 중'].concat(_QH_ST).map(function(s){ return '<option value="'+s+'"'+(s===_qh.st?' selected':'')+'>'+(s||'모든 상태')+'</option>'; }).join('')+'</select><span class="po-cnt" id="qhCnt"></span><span style="flex:1"></span>'
      +'<button class="btn po-tbtn" onclick="qhReload()">새로고침</button><button class="btn po-tbtn" onclick="qSetSubTab(\'quote\')">← 견적서 작성으로</button></div>'
      +'<div class="qh-bar qh-ro"><span><b>보기 전용</b> · 지난 견적을 확인하는 화면입니다. 여기서는 견적 내용과 가격이 바뀌지 않습니다.</span>'+(dn?'<span>작성 중인 견적 <b>'+esc(dn)+'</b> 은 그대로 있습니다.</span>':'')+'</div><div id="qhBody"></div></div>';
    _qhPaint();
    try{ await _qhFlush(); var h=await _qhGet('_hst'); if(seq!==_qh.seq) return; _qh.hst=h||{}; _qh.err=''; }catch(e){ if(seq!==_qh.seq) return; _qh.hst=_qh.hst||{}; _qh.err=(e&&e.message)||String(e); }
    _qhPaint(); _qhVm();
  };
  async function _qhVm(){ var L=_qhList(), v=_qh.vn.trim(); if(!L.exact || _qh.vm[v]!==undefined) return; try{ _qh.vm[v]=(await _qhGet('_hvm/'+_qhKey(v)))||null; }catch(_e){ return; } if(_qh.vn.trim()===v) _qhSumPaint(); }
  function _qhSumPaint(){ var b=document.getElementById('qhSum'); if(b) b.innerHTML=_qhSumHtml(); }
  function _qhSumHtml(){
    var R=_qhList(), v=_qh.vn.trim(); if(!R.exact) return '';
    var act=R.all.filter(function(q){ return _qhAct(_qhState(q).st); }).length, q0=R.all[0], s=q0&&_qh.items[q0.id]?_qhSum(_qh.items[q0.id],q0.nego):null, lm=null;
    R.all.forEach(function(q){ (q.mail||[]).forEach(function(m){ if(!lm||m.at>lm.at) lm=m; }); });
    var vm=_qh.vm[v];
    return '<span><b>진행 중</b> '+act+'건</span><span><b>최근 견적</b> DC율 '+(s?_qhPct(s.dc):'…')+' · 마진율 '+(s?_qhPct(s.mg)+(s.rm!=null?' <span class="qh-g">(SMC 실마진 '+_qhPct(s.rm)+')</span>':''):'…')+'</span><span><b>마지막 메일</b> '+(lm?(_qhT(lm.at)+' · '+esc(lm.by||'')+' → '+esc(lm.to||'')):'없음')+'</span>'
      +'<span><b>업체 메모</b> '+(vm&&vm.memo?esc(vm.memo)+' <span class="qh-g">'+esc(vm.by||'')+' '+_qhT(vm.at)+'</span>':'<span class="qh-g">없음</span>')+(_isViewer()?'':' <button class="btn qh-s" onclick="qhVmEdit()">'+(vm&&vm.memo?'고치기':'적기')+'</button>')+'</span>';
  }
  window.qhVmEdit=function(){ if(!_guardW()) return; var v=_qh.vn.trim(), vm=_qh.vm[v]; if(vm===undefined){ showInfoModal('업체 메모','메모를 아직 불러오지 못했습니다. [새로고침]을 누른 뒤 다시 시도해 주세요.'); return; }
    showPromptModal('업체 메모', '이 업체 견적을 맡을 때 알아야 할 내용을 적어 주세요.<br>예: SMC 는 판매 DC 30% 로 약속', (vm&&vm.memo)||'', async function(t){ var o={ name:v, memo:String(t||'').trim(), by:_qhWho(), at:Date.now() }; try{ await _qhWrite('_hvm/'+_qhKey(v), o); }catch(e){ showInfoModal('업체 메모', e.message); return; } _qh.vm[v]=o; _qhSumPaint(); }, '저장'); };
  function _qhPaint(){
    var box=document.getElementById('qhBody'); if(!box) return;
    var R=_qhList(), L=R.all.map(function(q){ return { q:q, s:_qhState(q) }; }); if(_qh.st) L=L.filter(function(x){ return _qh.st==='진행 중'?_qhAct(x.s.st):x.s.st===_qh.st; });
    var pages=Math.max(1,Math.ceil(L.length/_QH_PER)); _qh.page=Math.min(Math.max(1,_qh.page),pages);
    var V=L.slice((_qh.page-1)*_QH_PER,_qh.page*_QH_PER), c=document.getElementById('qhCnt'); if(c) c.textContent='견적 '+L.length+'건';
    box.innerHTML=(_qh.err?'<div class="qh-err">진행 상태와 메모를 읽지 못했습니다 — '+esc(_qh.err)+'. 메일 발송과 가격은 볼 수 있습니다.</div>':'')+(_qhQ().length&&!_qhFlushP?'<div class="qh-err">이 PC 에서 아직 올리지 못한 변경 기록이 '+_qhQ().length+'건 있습니다. [새로고침]을 누르면 다시 보냅니다.</div>':'')
      +(R.exact?'<div class="qh-bar" id="qhSum" style="background:#f4f8fe">'+_qhSumHtml()+'</div>':'')
      +'<div class="po-sec" style="margin-top:'+(R.exact?0:24)+'px"><div class="po-tw"><table class="po-tbl"><thead><tr><th style="width:92px">견적일</th><th>견적번호 · 메모</th><th style="width:130px">작성 / 마지막 수정</th><th style="width:48px">품목</th><th style="width:104px">공급가</th><th style="width:66px">DC율</th><th style="width:78px">마진율</th><th style="width:140px">마지막 메일</th><th style="width:130px">진행 상태</th><th style="width:210px">다음 할 일</th><th style="width:36px"></th></tr></thead><tbody>'
      +(V.length?V.map(function(x){ var q=x.q, h=x.s.h, on=_qh.open===q.id, lm=(q.mail||[]).slice(-1)[0], late=h.nextDate&&h.nextDate<dk(new Date())&&_qhAct(x.s.st);
        return '<tr class="qh-row'+(on?' qh-on':'')+'" data-q="'+_poA(q.id)+'" onclick="qhToggle(\''+_poA(q.id)+'\')"><td class="c" style="white-space:nowrap">'+_qhDate(q)+'</td><td><b style="color:#14305c">'+esc(q.title||'')+'</b>'+(q.note?' <span class="qh-g">'+esc(q.note)+'</span>':'')+'</td><td class="c">'+esc(q.savedBy||'-')+(h.upBy&&h.upBy!==q.savedBy?' / '+esc(h.upBy):'')+'</td><td class="c">'+(q.count||0)+'</td><td class="r">'+(q.total!=null?_qFmt(q.total-(q.nego||0)):'-')+'</td><td class="c" data-dc>'+_qhCell(q,'dc')+'</td><td class="c" data-mg>'+_qhCell(q,'mg')+'</td>'
          +'<td class="c">'+(lm?_qhT(lm.at)+(q.mail.length>1?' <span class="qh-g">'+q.mail.length+'회</span>':''):'<span class="qh-g">-</span>')+'</td><td class="c">'+_qhStHtml(x.s)+'</td><td>'+((h.next||h.nextDate)?('<span'+(late?' style="color:#b91c1c;font-weight:700"':'')+'>'+esc([h.nextDate?h.nextDate.slice(5).replace('-','/'):'',h.next||''].filter(Boolean).join(' '))+'</span>'+(h.nextWho?' <span class="qh-g">'+esc(h.nextWho)+'</span>':'')):'<span class="qh-g">-</span>')+'</td>'
          +'<td class="c"><button class="btn" aria-label="'+(on?'접기':'펼치기')+'" aria-expanded="'+on+'" style="border:0;background:none;padding:2px 6px">'+(on?'▲':'▼')+'</button></td></tr>'
          +(on?'<tr><td class="qh-dt" colspan="11"><div id="qhDt">'+_qhDetail(q)+'</div></td></tr>':''); }).join(''):'<tr><td colspan="11" class="c" style="padding:32px;color:#9ca3af">조건에 맞는 견적이 없습니다.</td></tr>')
      +'</tbody></table></div></div>'+(pages>1?'<div class="qh-pg"><button class="btn" onclick="qhPage(-1)"'+(_qh.page<=1?' disabled':'')+'>‹ 이전</button>'+_qh.page+' / '+pages+'<button class="btn" onclick="qhPage(1)"'+(_qh.page>=pages?' disabled':'')+'>다음 ›</button></div>':'');
    _qhFill(V.map(function(x){ return x.q; }));
  }
  function _qhCell(q,f){ var it=_qh.items[q.id]; if(it===undefined) return '<span class="qh-g">…</span>'; if(!it) return '-'; var s=_qhSum(it,q.nego); return _qhPct(s[f])+(f==='mg'&&s.rm!=null?'<div class="qh-g" style="color:#1d4ed8" title="SMC 대성 DC 35% 매입 기준">실 '+_qhPct(s.rm)+'</div>':''); }
  var _qhFillT=null;
  function _qhFill(L){ clearTimeout(_qhFillT); _qhFillT=setTimeout(function(){ L.forEach(async function(q){   // 글자를 치는 동안 매번 받지 않게 잠깐 기다린다
    if(_qh.items[q.id]!==undefined) return; var it=await _qsBlobGet(q.id); _qh.items[q.id]=Array.isArray(it)?it:null;
    var tr=document.querySelector('#qhBody tr[data-q="'+q.id+'"]'); if(tr){ tr.querySelector('[data-dc]').innerHTML=_qhCell(q,'dc'); tr.querySelector('[data-mg]').innerHTML=_qhCell(q,'mg'); }
    if(_qh.open===q.id) _qhItemsPaint(q); var z=_qhList(); if(z.exact&&z.all[0]&&z.all[0].id===q.id) _qhSumPaint(); }); },250); }
  function _qhQuote(id){ return _poQuotes().find(function(x){ return x.id===id; }); }
  window.qhToggle=async function(id){
    if(!_qhLeave()) return; _qh.open=_qh.open===id?'':id; _qhPaint(); if(!_qh.open) return;
    await _qhEvLoad(id); var q=_qhQuote(id);
    if(q&&(q.dsOrders||[]).length&&!_dso.data){ try{ await _dsoLoad(); }catch(_e){} if(_qh.open===id) _qhEvPaint(q); }
  };
  async function _qhEvLoad(id){ try{ _qh.ev[id]=(await _qhGet('_hev/'+id))||{}; }catch(e){ _qh.ev[id]={_err:(e&&e.message)||String(e)}; } var q=_qhQuote(id); if(q&&_qh.open===id) _qhEvPaint(q); }
  function _qhEvPaint(q){ var b=document.getElementById('qhEv'); if(b) b.innerHTML=_qhEvHtml(q); }
  function _qhItemsPaint(q){ var b=document.getElementById('qhItems'); if(b) b.innerHTML=_qhItemsHtml(q); }
  function _qhPoSt(no){ var k=String(no||'').replace(/[^0-9A-Za-z]/g,''), O=(_dso.data&&_dso.data.orders)||{}; if(!k) return ''; var f=Object.keys(O).find(function(x){ return x.replace(/[^0-9A-Za-z]/g,'')===k; }); return f&&O[f].status?' · 대성 <b>'+esc(O[f].status)+'</b>':''; }
  function _qhEvHtml(q){
    var E=_qh.ev[q.id]; if(!E) return '<div class="qh-g">불러오는 중…</div>';
    var FN={e:'E가',buy:'구매가',sell:'판매가',qty:'수량'}, L=[], hasFirst=false;
    Object.keys(E).forEach(function(k){ var e=E[k]; if(!e||typeof e!=='object') return; var h='';
      if(e.k==='save'){ if(e.first) hasFirst=true;
        if(e.first||e.noPrev) h='<b>'+(e.first?'견적 저장':'견적 수정')+'</b> · DC율 '+_qhPct(e.dc)+' · 마진율 '+_qhPct(e.mg);
        else { var ch=e.ch||[], P=function(n,a,b){ return a===b||(a==null&&b==null)?'':' · '+n+' '+_qhPct(a)+' → <b>'+_qhPct(b)+'</b>'; }; h='<b>견적 수정</b>'+P('DC율',e.pdc,e.dc)+P('마진율',e.pmg,e.mg)+(e.ptotal!==e.total?' · 공급가 '+_qFmt(e.ptotal)+' → '+_qFmt(e.total):'')
          +(ch.length?'<div class="qh-g">'+ch.slice(0,6).map(function(c){ return esc(c.s)+' '+(c.f==='add'?'추가':c.f==='del'?'삭제':FN[c.f]+' '+_qFmt(c.a)+' → '+_qFmt(c.b)); }).join('<br>')+((e.chN||ch.length)>6?'<br>외 '+((e.chN||ch.length)-6)+'건':'')+'</div>':''); }
        if(e.why) h+='<div>이유: '+esc(e.why)+'</div>'; if(!e.first&&!_isViewer()) h+=' <button class="btn" style="padding:1px 7px;font-size:11px" onclick="qhWhy(\''+_poA(q.id)+'\',\''+_poA(k)+'\')">'+(e.why?'이유 고치기':'이유 적기')+'</button>';
      } else if(e.k==='st') h='진행 상태 → <b>'+esc(e.st||'')+'</b>'+(e.why?' · '+esc(e.why):'');
      else if(e.k==='note') h='인계 내용 수정'+(e.next?' · 다음 할 일: '+esc(e.next):'')+(e.note?'<div class="qh-g">'+esc(e.note)+'</div>':'');
      else if(e.k==='log') h='<b>'+esc(e.kind||'기록')+'</b> · '+esc(e.text||'');
      L.push({at:e.at,by:e.by,h:h}); });
    if(!hasFirst && q.savedAt) L.push({at:q.savedAt,by:q.savedBy,h:'<b>견적 저장</b>'});
    (q.mail||[]).forEach(function(m){ L.push({at:m.at,by:m.by,h:'<b style="color:#1B3A6B">메일 발송</b> → '+esc(m.to||'')+((m.files||[]).length?'<div class="qh-g">첨부 '+esc(m.files.join(', '))+'</div>':'')}); });
    (q.dsOrders||[]).forEach(function(o){ L.push({at:o.at,by:o.by,h:'<b style="color:#c2410c">대성 발주</b> '+esc(o.no||'')+' · '+(o.n||0)+'품목'+_qhPoSt(o.no)}); });
    (pvInq||[]).forEach(function(p){ if(p&&q.title&&p.quoteNo===q.title) L.push({at:p.at,by:p.by,h:'<b>매입처 문의</b> '+esc([].concat(p.vendors||p.brand||[]).join(', '))+' · '+({wait:'답변 대기',reply:'답변 받음',done:'완료'}[p.status]||'')}); });
    L.sort(function(a,b){ return (b.at||0)-(a.at||0); });
    return (E._err?'<div class="qh-err">변경 기록을 읽지 못했습니다 — '+esc(E._err)+'</div>':'')+L.map(function(x){ return '<div class="qh-ev"><span class="qh-g">'+_qhT(x.at)+'</span><span>'+esc(x.by||'-')+'</span><div>'+x.h+'</div></div>'; }).join('');
  }
  function _qhItemsHtml(q){
    var it=_qh.items[q.id]; if(it===undefined) return '<div class="qh-g" style="padding:10px">불러오는 중…</div>'; if(!it) return '<div class="qh-g" style="padding:10px">품목 자료를 읽지 못했습니다.</div>';
    return '<table><thead><tr><th>규격</th><th>수량</th><th>E가</th><th>DC율</th><th>구매가</th><th>마진율</th><th>판매가</th></tr></thead><tbody>'+it.filter(function(c){ return c&&(String(c.spec||'').trim()||String(c.name||'').trim()); }).map(function(c){ var r=_qhRow(c);
      return '<tr><td title="'+_poA(c.name)+'">'+esc(c.spec||c.name)+(c.disc?' <span style="color:#dc2626">'+esc(c.disc)+'</span>':'')+'</td><td class="c">'+r.qty.toLocaleString()+esc(typeof _qUnitSfx==='function'?_qUnitSfx(c):'')+'</td><td class="r">'+_qFmt(r.e)+'</td><td class="c">'+_qhPct(r.dc)+'</td><td class="r">'+_qFmt(r.buy)+'</td><td class="c">'+_qhPct(r.mg)+(r.rm!=null?' <span style="color:#1d4ed8;font-size:11px">실 '+_qhPct(r.rm)+'</span>':'')+'</td><td class="r">'+_qFmt(r.sell)+'</td></tr>'; }).join('')+'</tbody></table>';
  }
  function _qhDraft(q){ if(!_qh.draft||_qh.draft.id!==q.id){ var h=((_qh.hst||{})[q.id])||{}; _qh.draft={ id:q.id, st:'', why:h.why||'', next:h.next||'', nextDate:h.nextDate||'', nextWho:h.nextWho||'', note:h.note||'', base:h, dirty:false }; } return _qh.draft; }
  window.qhD=function(f,v){ var q=_qhQuote(_qh.open); if(!q) return; var d=_qhDraft(q); d[f]=v; d.dirty=true; if(f==='st') _qhFormPaint(q); };
  function _qhFormPaint(q){ var b=document.getElementById('qhForm'); if(b) b.innerHTML=_qhFormHtml(q); }
  function _qhFormHtml(q){
    var h=((_qh.hst||{})[q.id])||{}, cur=_qhState(q).st;
    if(_isViewer()) return '<div>'+(h.note?esc(h.note):'<span class="qh-g">인계 메모 없음</span>')+'</div>';
    var d=_qhDraft(q), st=d.st||cur, names=(members||[]).map(function(m){ return m.name; }).filter(Boolean); if(d.nextWho&&names.indexOf(d.nextWho)<0) names.push(d.nextWho);
    return '<div class="qh-f"><span class="qh-l">진행 상태</span>'+_QH_ST.map(function(s){ return '<button class="btn qh-s'+(s===st?' on':'')+'" aria-pressed="'+(s===st)+'" onclick="qhD(\'st\',\''+s+'\')">'+s+'</button>'; }).join('')+(st==='종료'?'<input class="qh-in" style="flex:1;min-width:150px" placeholder="종료 이유 (예: 납품 완료, 가격)" value="'+_poA(d.why)+'" oninput="qhD(\'why\',this.value)">':'')+'</div>'
      +'<div class="qh-f"><span class="qh-l">다음 할 일</span><input class="qh-in" style="flex:1;min-width:150px" placeholder="예: 회신 확인 전화" value="'+_poA(d.next)+'" oninput="qhD(\'next\',this.value)"><input class="qh-in" type="date" aria-label="할 일 날짜" value="'+_poA(d.nextDate)+'" onchange="qhD(\'nextDate\',this.value)"><select class="qh-in" aria-label="할 일 담당" onchange="qhD(\'nextWho\',this.value)"><option value="">담당</option>'+names.map(function(n){ return '<option'+(n===d.nextWho?' selected':'')+'>'+esc(n)+'</option>'; }).join('')+'</select></div>'
      +'<div class="qh-f" style="align-items:flex-start"><span class="qh-l" style="padding-top:6px">인계 메모</span><textarea class="qh-in" rows="2" style="flex:1;min-width:200px;resize:vertical" placeholder="다음 사람이 알아야 할 내용 (고객에게 나가지 않습니다)" oninput="qhD(\'note\',this.value)">'+esc(d.note)+'</textarea></div>'
      +'<div class="qh-f"><span class="qh-l"></span><button class="btn btn-primary qh-s" id="qhSave" onclick="qhSave()">상태·메모 저장</button>'+(h.noteBy?'<span class="qh-g">마지막 '+esc(h.noteBy)+' '+_qhT(h.noteAt)+'</span>':'')+'</div>'
      +'<div class="qh-f" style="border-top:1px solid #e4e9f0;padding-top:10px;margin:12px 0 0"><select class="qh-in" id="qhLk" aria-label="기록 종류"><option>견적 보냄 (웍스·카톡)</option><option>고객 답변</option><option>전화</option><option>기타</option></select><input class="qh-in" id="qhLt" style="flex:1;min-width:150px" placeholder="전산 밖에서 한 일을 한 줄로 남기기" onkeydown="if(event.key===\'Enter\'&&!event.isComposing) qhLog()"><button class="btn qh-s" onclick="qhLog()">기록 추가</button></div>';
  }
  function _qhDetail(q){
    return '<div class="qh-two"><div><div class="qh-h">진행 기록</div><div id="qhEv">'+_qhEvHtml(q)+'</div></div><div><div class="qh-h" style="display:flex;align-items:center;gap:8px"><span style="flex:1">품목별 적용 가격 <span class="qh-g">보기 전용'+(q.nego?' · NEGO '+_qFmt(q.nego)+'원':'')+'</span></span>'+(_isViewer()?'':'<button class="btn qh-s" onclick="qhEdit(\''+_poA(q.id)+'\')">이 견적을 작성 화면에서 열기</button>')+'</div><div class="qh-it" id="qhItems">'+_qhItemsHtml(q)+'</div><div class="qh-h">진행 상태 · 인계</div><div id="qhForm">'+_qhFormHtml(q)+'</div></div></div>';
  }
  window.qhEdit=function(id){ if(!_qhLeave()) return; qLoadSaved(id); };
  window.qhSave=async function(){
    if(!_guardW()) return; var q=_qhQuote(_qh.open); if(!q) return; var d=_qhDraft(q), cur=_qhState(q).st, b=document.getElementById('qhSave'); if(b) b.disabled=true;
    try{
      if(_qh.err) throw new Error('진행 상태를 아직 읽지 못했습니다. [새로고침] 뒤 다시 저장해 주세요.');
      var f=(await _qhGet('_hst/'+q.id))||{}, B=d.base||{};
      if(['st','why','next','nextDate','nextWho','note'].some(function(k){ return (f[k]||'')!==(B[k]||''); })){ d.base=f; _qh.hst[q.id]=f; showInfoModal('다른 사람이 먼저 고쳤습니다', esc(f.noteBy||f.stBy||'다른 직원')+'님이 이 견적의 상태나 메모를 바꿨습니다.\n\n상태: '+esc(f.st||cur||'-')+'\n다음 할 일: '+esc(f.next||'-')+'\n인계 메모: '+esc(f.note||'-')+'\n\n적은 내용은 화면에 그대로 있습니다. 확인한 뒤 다시 저장하면 지금 화면의 내용으로 바뀝니다.'); return; }
      var now=Date.now(), who=_qhWho(), p={}, ev=[], T=function(v){ return String(v||'').trim(); };
      if(d.st&&d.st!==cur || (d.st||cur)==='종료'&&T(d.why)!==T(B.why)){ p.st=d.st||cur; p.stAt=now; p.stBy=who; p.why=p.st==='종료'?T(d.why):''; ev.push({at:now,by:who,k:'st',st:p.st,why:p.why}); }
      if(['next','nextDate','nextWho','note'].some(function(k){ return T(d[k])!==T(B[k]); })){ p.next=T(d.next); p.nextDate=T(d.nextDate); p.nextWho=T(d.nextWho); p.note=T(d.note); p.noteBy=who; p.noteAt=now; ev.push({at:now,by:who,k:'note',next:[p.nextDate,p.next,p.nextWho].filter(Boolean).join(' '),note:p.note}); }
      if(!ev.length){ _mtToast('바뀐 내용이 없습니다'); d.dirty=false; return; }
      await _qhWrite('_hst/'+q.id, p, 'PATCH'); _qh.hst[q.id]=Object.assign({},f,p); _qh.draft=null;
      await _qhAuto(ev.map(function(e){ return {p:'_hev/'+q.id+'/'+_qhId(), b:e, m:'PUT'}; }));
      _qhPaint(); await _qhEvLoad(q.id); _mtToast('저장했습니다');
    }catch(e){ showInfoModal('저장 실패', esc((e&&e.message)||String(e))+'\n\n적은 내용은 화면에 그대로 있습니다.'); }
    finally{ b=document.getElementById('qhSave'); if(b) b.disabled=false; }
  };
  window.qhLog=async function(){
    if(!_guardW()) return; var q=_qhQuote(_qh.open), k=document.getElementById('qhLk'), t=document.getElementById('qhLt'); if(!q||!t) return; var kind=k.value, sent=kind.indexOf('견적 보냄')===0, txt=t.value.trim(); if(!txt&&!sent){ t.focus(); return; }
    var now=Date.now();
    try{ await _qhWrite('_hev/'+q.id+'/'+_qhId(), {at:now,by:_qhWho(),k:'log',kind:kind,text:txt}); if(sent){ await _qhWrite('_hst/'+q.id,{sentAt:now},'PATCH'); _qh.hst=_qh.hst||{}; _qh.hst[q.id]=Object.assign({},_qh.hst[q.id],{sentAt:now}); } }
    catch(e){ showInfoModal('기록 추가 실패', esc((e&&e.message)||String(e))); return; }
    _qhPaint(); await _qhEvLoad(q.id);
  };
  window.qhWhy=function(id,k){ if(!_guardW()) return; var e=(_qh.ev[id]||{})[k]; if(!e) return; showPromptModal('가격을 바꾼 이유','다음 사람이 볼 수 있게 한 줄로 적어 주세요.',e.why||'',async function(v){ v=String(v||'').trim(); try{ await _qhWrite('_hev/'+id+'/'+k,{why:v},'PATCH'); }catch(x){ showInfoModal('저장 실패',esc(x.message)); return; } e.why=v; var q=_qhQuote(id); if(q) _qhEvPaint(q); },'저장'); };
