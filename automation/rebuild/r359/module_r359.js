  // ─── r359: SMC 예상납기 — 한국SMC 재고정보 페이지(로그인 없음)를 메일 Worker /smc/stock 으로 조회해 예상납기 칸을 채운다 ───
  //  페이지는 납기가 아니라 대전 물류창고의 여유/부족/없음만 준다 → 사용자 기준(12-07 쇼핑몰 납기 문구)으로 바꿔 적는다.
  //  c.smcEta = 자동으로 넣은 문구. c.eta 와 같을 때만 '자동'으로 보고 다시 바꾼다. 직접 적은 납기·원장 납기는 [바꾸기]를 눌러야 바뀐다.
  var _SETA_TXT={ '여유':'3~5일', '부족':'2~4주 예상', '없음':'2~4주 예상' };
  var _setaQ=[], _setaT=null, _setaRes={}, _setaBusy=false, _setaErr='', _setaOld=false, _setaHide=false, _SETA_TTL=600000;
  function _setaPn(c){ return String(c&&c.spec||'').trim().toUpperCase(); }
  function _setaQty(c){ return Math.min(999999, Math.max(1, Math.ceil(Number(c&&c.qty)||1))); }
  function _setaKey(c){ return _setaPn(c)+'|'+_setaQty(c); }
  function _setaAuto(c){ return !!(c.smcEta && c.smcEta===c.eta); }
  function _setaRow(c){   // 조회할 줄: SMC 이거나 메이커를 모르는 줄. 단종·변경 제안 줄은 빼고
    if(!c || c.altOf || c.altOff || (c.disc!=null&&String(c.disc).trim()!=='')) return false;
    var pn=_setaPn(c); if(pn.length<3 || pn.length>60 || !/^[A-Z0-9][A-Z0-9 .,_\/+()*=#-]*$/.test(pn) || !/\d/.test(pn)) return false;
    var m=_qhMakerOf(c); return m.cls==='SMC' || !m.name;
  }
  function _setaVal(c, r){ return (r && r.check==='정품번') ? (_SETA_TXT[r.stock]||'') : ''; }   // 정품번으로 확인된 것만 채운다
  function _setaPut(c, v){
    c.eta=v; if(v) c.smcEta=v; else delete c.smcEta;
    var tr=document.querySelectorAll('#qCart .qcart-tbl tbody tr')[_qCart.indexOf(c)], inp=tr&&tr.querySelector('input[data-mf="eta"]');
    if(inp) inp.value=v;   // 다시 그리지 않는다 — 옆 칸에 적고 있는 글이 날아가지 않게
  }
  function _setaApply(list, force){
    var n=0; list.forEach(function(c){
      if(_qCart.indexOf(c)<0 || !_setaRow(c)) return;
      var r=_setaRes[_setaKey(c)]; if(!r) return;
      var v=_setaVal(c,r), blank=!String(c.eta||'').trim();
      if(!(blank || _setaAuto(c) || (force&&v)) || (blank&&!v) || v===(c.eta||'')) return;
      _setaPut(c, v); n++;
    });
    if(n){ _qCartSave(); try{ _qFitInputs(); }catch(_e){} }
    return n;
  }
  async function _setaFetch(list){
    if(!_qPriceIdx && _fbDbUrl){ try{ await _qBuildPriceIdx(); }catch(_e){} }   // 메이커 판별용
    var now=Date.now(), want={};
    list.forEach(function(c){ if(_qCart.indexOf(c)<0 || !_setaRow(c)) return; var k=_setaKey(c), r=_setaRes[k]; if(!r || now-r.at>_SETA_TTL) want[k]={pn:_setaPn(c), qty:_setaQty(c)}; });
    var ks=Object.keys(want); if(!ks.length) return;
    var m=await _mailLoadCfg(); if(!m || m._loadErr || !m.url || !m.key) throw new Error('서버 연결 설정이 필요합니다 (견적 > 다운로드 > 메일 설정)');
    for(var i=0;i<ks.length;i+=100){
      var r=await fetch(_mailUrl(m,'/smc/stock'), {method:'POST', headers:{'Content-Type':'application/json','X-Mail-Key':m.key}, body:JSON.stringify({items:ks.slice(i,i+100).map(function(k){ return want[k]; })})});
      var j=null; try{ j=await r.json(); }catch(_e){}
      if(r.status===404 || (j&&!j.ok&&/받는 사람이 없습니다/.test(j.error||''))){ _setaOld=true; throw new Error('서버가 옛 버전입니다. Cloudflare 의 메일 Worker(chjk-mail) 코드를 mail/worker.js(v12)로 바꿔 주세요'); }
      if(!j || !j.ok) throw new Error((j&&j.error)||('서버 응답 이상 (HTTP '+r.status+')'));
      _setaOld=false; j.items.forEach(function(x){ x.at=Date.now(); _setaRes[x.pn+'|'+x.qty]=x; });
    }
  }
  // 규격·수량을 적은 줄을 모아 두었다가 한 번에 조회 (빈 칸과 자동으로 넣은 칸만 바뀐다)
  function _setaQueue(c){
    if(!c || _setaOld || (typeof _isViewer==='function'&&_isViewer())) return;
    if(_setaQ.indexOf(c)<0) _setaQ.push(c);
    clearTimeout(_setaT); _setaT=setTimeout(_setaRun, 900);
  }
  async function _setaRun(){
    if(_setaBusy){ clearTimeout(_setaT); _setaT=setTimeout(_setaRun, 500); return; }
    var list=_setaQ.filter(function(c){ return _qCart.indexOf(c)>=0; }); _setaQ=[]; if(!list.length) return;
    _setaBusy=true; _setaErr='';
    try{ await _setaFetch(list); _setaHide=false; _setaApply(list,false);
      list.forEach(function(c){ if(_qCart.indexOf(c)>=0 && _setaRow(c) && !_setaRes[_setaKey(c)]) _setaQueue(c); });   // 조회 중에 수량·규격이 바뀐 줄
    }catch(e){ if(!_setaOld){ _setaErr=String(e&&e.message||e); _setaHide=false; } }
    finally{ _setaBusy=false; _setaBar(); }
  }
  window.qSmcEta=async function(){   // 윗줄 단추: 견적 전체
    if(!_guardW() || _setaBusy) return;
    if(!_qCart.some(function(c){ return String(c&&c.spec||'').trim(); })){ showInfoModal('SMC 예상납기','먼저 규격을 적어 주세요.'); return; }
    _setaBusy=true; _setaErr=''; _setaHide=false; _setaBar();
    try{ var l=_qCart.slice(); l.forEach(function(c){ delete _setaRes[_setaKey(c)]; }); await _setaFetch(l); _qPushUndo(); _setaApply(l,false);
      if(!_qCart.some(function(c){ return _setaRow(c)&&_setaRes[_setaKey(c)]; })){ _setaBusy=false; showInfoModal('SMC 예상납기','이 견적에는 조회할 SMC 품번이 없습니다.'); }
    }catch(e){ _setaErr=String(e&&e.message||e); }
    finally{ _setaBusy=false; _setaBar(); }
  };
  window.qSmcEtaForce=function(){ if(!_guardW()) return; _qPushUndo(); _setaApply(_qCart.slice(),true); _setaBar(); };
  window.qSmcEtaHide=function(){ _setaHide=true; _setaErr=''; _setaBar(); };
  function _setaBar(){
    var el=document.getElementById('qSmcBar'); if(!el) return;
    var h='', btn=function(f,t){ return '<button type="button" onclick="'+f+'" style="border:1px solid #1B3A6B;background:#fff;color:#1B3A6B;border-radius:0;font:inherit;font-size:12px;padding:2px 9px;cursor:pointer;white-space:nowrap">'+t+'</button>'; };
    if(_setaBusy) h='<span>SMC 재고 조회 중…</span>';
    else if(_setaErr) h='<span>SMC 재고를 조회하지 못했습니다. 예상납기는 그대로 두었습니다. ('+esc(_setaErr)+')</span>'+btn('qSmcEta()','다시 조회')+btn('qSmcEtaHide()','닫기');
    else if(!_setaHide){
      var ok=0, no=0, chk=[], keep=0, cons=[], at=0;
      _qCart.forEach(function(c){
        if(!_setaRow(c)) return; var r=_setaRes[_setaKey(c)]; if(!r) return;
        var v=_setaVal(c,r), smc=_qhMakerOf(c).cls==='SMC';
        if(!v){ if(!smc) return; chk.push(c.spec+' ('+(r.old?'구형 · ':'')+(r.check==='정품번'?'재고 표시 없음':(r.check||'확인 안 됨'))+')'); }
        else { if(r.stock==='여유') ok++; else no++; if(v!==(c.eta||'')) keep++; }
        if(r.consign) cons.push(c.spec); at=Math.max(at,r.at);
      });
      if(at){
        var d=new Date(at), p=[]; if(ok) p.push('재고 여유 <b>'+ok+'줄</b> ('+_SETA_TXT['여유']+')'); if(no) p.push('재고 부족·없음 <b>'+no+'줄</b> ('+_SETA_TXT['없음']+')');
        if(chk.length) p.push('SMC에 확인 필요 <b>'+chk.length+'줄</b>: '+esc(chk.slice(0,4).join(', '))+(chk.length>4?' 외 '+(chk.length-4)+'줄':''));
        if(cons.length) p.push('위탁점 재고 있음: '+esc(cons.slice(0,4).join(', ')));
        h='<span><b>SMC 재고</b> '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+' 조회 — '+p.join(' · ')+(keep?' · 이미 적힌 납기 <b>'+keep+'줄</b>은 그대로 두었습니다':'')+'</span>'+(keep?btn('qSmcEtaForce()','조회 결과로 바꾸기'):'')+btn('qSmcEtaHide()','닫기');
      }
    }
    el.innerHTML=h?('<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px;padding:10px 14px;border:1px solid #bfdbfe;background:#eff6ff;color:#1e3a8a;font-size:13px;border-radius:0">'+h+'</div>'):'';
  }
