  // ─── r384: 구품번 → 신품번 안내 — 규격 칸 아래에 신품번을 적으면 규격이 신품번으로 바뀌고, 구품번은 c.oldpn 에 남아 견적서에 함께 나간다 ───
  //   규격을 신품번으로 두는 까닭: 가격·재고 조회, 발주, 원장이 모두 신품번으로 이어지게 하려고.
  var _npnOpen=null;   // 우클릭으로 칸을 연 줄
  function _npnEmpty(v){ return v==null||v===''; }
  function _npnOld(c){ return c&&String(c.oldpn||'').trim()&&String(c.spec||'').trim()?String(c.oldpn).trim():''; }
  function _npnText(c){ var o=_npnOld(c); return o?('구품번 '+o+' → 신품번'):''; }
  function _npnCount(){ return (_qCart||[]).filter(_npnOld).length; }
  function _npnWant(c){   // 가격을 못 찾은 줄·단종/변경 줄에는 저절로, 나머지는 우클릭으로
    if(!c || !String(c.spec||'').trim() || c.altOf || c.altOff) return false;
    if(_npnOld(c) || _npnOpen===c) return true;
    return (c.disc!=null&&String(c.disc).trim()!=='') || (_npnEmpty(c.e)&&_npnEmpty(c.buy)&&_npnEmpty(c.sell));
  }
  function _npnHtml(c,i){
    if(!_npnWant(c)) return ''; var o=_npnOld(c), ro=_isViewer(); if(ro&&!o) return '';
    return '<div class="qc-npn'+(o?' on':'')+'" onmousedown="event.stopPropagation()" title="'+(o?'견적서 규격 아래에 함께 적힙니다. 비우면 안내가 빠집니다':'구품번이면 신품번을 적으세요. 규격이 신품번으로 바뀌고, 견적서에 구품번이 함께 적힙니다')+'"><span>'+(o?'구품번':'신품번')+'</span>'
      +'<input type="text" autocomplete="off" data-npn="'+i+'" value="'+esc(o)+'" placeholder="'+(o?'':'구품번이면 신품번 입력')+'" '+(ro?'readonly ':'')+'onchange="qNpnSet('+i+',this.value)" onkeydown="event.stopPropagation(); if(event.key===\'Enter\'&&!event.isComposing) this.blur(); else if(event.key===\'Escape\'){ this.value=this.defaultValue; this.blur(); }"></div>';
  }
  window.qNpnOpen=function(i){ var c=_qCart[i]; if(!c||!String(c.spec||'').trim()||!_guardW()) return; _npnOpen=c; renderQCart(); var el=document.querySelector('#qCart input[data-npn="'+i+'"]'); if(el){ el.focus(); el.select(); } };
  window.qNpnSet=function(i,val){
    var c=_qCart[i]; if(!c) return; if(!_guardW()){ renderQCart(); return; }
    var v=String(val==null?'':val).trim(), old=String(c.spec||'').trim();
    if(_npnOld(c)){   // 이미 바꾼 줄: 구품번 고치기·지우기
      _qPushUndo(); if(v && _qRowKey(v)!==_qRowKey(old)) c.oldpn=v; else delete c.oldpn;
      _npnOpen=null; _qCartSave(); renderQCart(); return;
    }
    if(!v || _qRowKey(v)===_qRowKey(old)){ _npnOpen=null; renderQCart(); return; }
    _qPushUndo(); _npnOpen=null;
    if(_setaAuto(c)){ c.eta=''; delete c.smcEta; }
    c.disc=''; c.changed=false; c.spec=v; c.oldpn=old;
    var K=['name','e','buy','sell','small','pl','eta','dc'], keep={}, had=_qHasAnyPrice(c); K.forEach(function(k){ if(k in c) keep[k]=c[k]; });
    var act=''; _qgObk=null; try{ act=_qCartOnSpecChanged(i); }catch(_e){}
    if(act==='cleared') Object.assign(c,keep);   // 신품번 가격을 못 찾으면 적어 둔 값은 지우지 않고 알린다
    if(act!=='filled'&&had) _qMarkPriceSrc(c);
    _qCartSave(); renderQCart();
    if(act!=='filled'&&had) showInfoModal('신품번 가격 확인', '신품번 '+v+' 은(는) 원장·가격표에 없습니다.\n이 줄에 적혀 있던 가격을 그대로 두었으니 신품번 가격이 맞는지 확인해 주세요.');
  };
