  // ─── r303: 견적 메일 — 참조(CC) 주소도 업체별로 저장 (clientInfo[키].ccMails) ───
  function _mlCcSaved(vname){ var ci=_mailClientInfo(vname); var a=Array.isArray(ci.ccMails)?ci.ccMails:[]; var seen={}, out=[]; a.forEach(function(e){ e=String(e||'').trim(); var k=e.toLowerCase(); if(_ML_RE.test(e) && !seen[k]){ seen[k]=1; out.push(e); } }); return out; }
  function _mlCcInit(base, vname){ var out=[], seen={}; _mlSplit(base).concat(_mlCcSaved(vname)).forEach(function(e){ var k=e.toLowerCase(); if(!seen[k]){ seen[k]=1; out.push(e); } }); return out.join(', '); }
  function _mlCcPut(vname, list){
    if(!vname || typeof clientInfo!=='object' || !clientInfo) return false;
    if(typeof _isViewer==='function' && _isViewer()) return false;
    var key=_clxInfoKey(vname); var info=clientInfo[key]||clientInfo[vname]||{};
    if(list.length) info.ccMails=list; else delete info.ccMails;
    clientInfo[key]=info;
    try{ if(typeof _cliFind==='function' && typeof _cliMake==='function' && typeof clientList!=='undefined' && !_cliFind(vname)) clientList.push(_cliMake(vname,'')); }catch(_e){}
    _clxPersist(); return true;
  }
  // 보낼 때: 참조 칸의 주소 중 '기본 참조(사내 공통)'가 아닌 새 주소를 이 업체의 참조로 저장. 반환 = 새로 저장한 개수
  function _mailCcRemember(vname, ccStr, baseCc){
    try{
      var base=_mlSplit(baseCc).map(function(a){ return a.toLowerCase(); });
      var saved=_mlCcSaved(vname), have=saved.map(function(a){ return a.toLowerCase(); }), n=0;
      _mlSplit(ccStr).forEach(function(a){ var k=a.toLowerCase(); if(!_ML_RE.test(a) || base.indexOf(k)>=0 || have.indexOf(k)>=0) return; saved.push(a); have.push(k); n++; });
      if(!n) return 0; return _mlCcPut(vname, saved)?n:0;
    }catch(_e){ return 0; }
  }
  function _mlCcRender(){
    var el=document.getElementById('mlCcBook'); var d=window._mlDraft; if(!el||!d) return;
    var saved=_mlCcSaved(d.vname); var cur=_mlSplit((document.getElementById('mlCc')||{}).value).map(function(a){ return a.toLowerCase(); });
    var h='<div class="ml-book" style="margin-top:6px">';
    if(!saved.length) h+='<span class="ml-book-empty">이 업체에 저장된 참조 주소가 없습니다. 참조에 적고 보내면(또는 [+ 참조 저장]) 다음부터 자동으로 들어갑니다.</span>';
    saved.forEach(function(e, i){ var on=cur.indexOf(e.toLowerCase())>=0;
      h+='<span class="ml-chip'+(on?' on':'')+'" onclick="mlCcToggle('+i+')" title="눌러서 참조에 넣기/빼기">'+(on?'✓ ':'')+esc(e)+'<a onclick="event.stopPropagation(); mlCcDel('+i+')" title="저장된 참조에서 지우기">✕</a></span>'; });
    h+='</div><div class="ml-book-add"><button type="button" class="btn" onclick="mlCcSave()">+ 참조 주소를 이 업체에 저장</button></div>';
    el.innerHTML=h;
  }
  window.mlCcToggle=function(i){ var d=window._mlDraft; if(!d) return; var e=_mlCcSaved(d.vname)[i]; if(!e) return; var inp=document.getElementById('mlCc'); var list=_mlSplit(inp.value); var k=e.toLowerCase(); var ix=list.findIndex(function(a){ return a.toLowerCase()===k; }); if(ix>=0) list.splice(ix,1); else list.push(e); inp.value=list.join(', '); _mlCcRender(); };
  window.mlCcDel=function(i){ var d=window._mlDraft; if(!d) return; var saved=_mlCcSaved(d.vname); var e=saved[i]; if(!e) return; saved.splice(i,1); if(!_mlCcPut(d.vname, saved)) return; var inp=document.getElementById('mlCc'); var k=e.toLowerCase(); inp.value=_mlSplit(inp.value).filter(function(a){ return a.toLowerCase()!==k; }).join(', '); _mlCcRender(); };
  window.mlCcSave=function(){
    var d=window._mlDraft; if(!d) return; var st=document.getElementById('mlStatus');
    var list=_mlSplit((document.getElementById('mlCc')||{}).value); var bad=list.find(function(a){ return !_ML_RE.test(a); });
    if(bad){ if(st) st.innerHTML='<span style="color:#dc2626">주소 형식이 이상합니다: '+esc(bad)+'</span>'; return; }
    var cfgCc=''; try{ cfgCc=(window._mlCfgCc||''); }catch(_e){}
    var n=_mailCcRemember(d.vname, list.join(','), cfgCc);
    if(st) st.innerHTML=n?('<span style="color:#15803d">참조 주소 '+n+'건을 "'+esc(d.vname)+'" 에 저장했습니다 — 다음부터 자동으로 들어갑니다.</span>'):'<span style="color:#6b7280">새로 저장할 참조 주소가 없습니다(이미 저장됐거나 기본 참조입니다).</span>';
    _mlCcRender();
  };
