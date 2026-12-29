  // ─── r358: HTML 견적서 품번별 제품 요약 (SMC = 한국SMC 카탈로그 이름) ───
  var _QSM_R=/*RULES*/;
  var _QSM_U=/*USE*/;
  // 품번 → {name, use} · 확인되지 않은 품번은 null (추측하지 않는다). 팀이 [옵션 보기]에 적은 시리즈 이름이 먼저.
  function _qsmOf(c, mk){
    var s=String((c&&c.spec)||'').trim().toUpperCase(); if(!s) return null;
    try{ var p=(typeof _qOptParse==='function')?_qOptParse(s):null; if(p && p.seriesName) return {name:String(p.seriesName).trim(), use:''}; }catch(_e){}
    if(!mk || mk.cls!=='SMC') return null;
    var pre='', m=s.match(/^(25A|1[0-3]|2[0-2])-(?=[A-Z])/); if(m){ s=s.slice(m[0].length); pre=(m[1]==='25A')?'2차전지 대응 ':(m[1]==='20'?'동계·불소계 불가 사양 ':'클린 사양 '); }
    var r=null; for(var i=0;i<_QSM_R.length;i++){ if(_QSM_R[i][0].test(s)){ r=_QSM_R[i]; break; } }
    if(!r || !r[1]) return null;
    if(/-X\d{3,}/.test(s)) return {name:pre+r[1]+' (주문제작 사양)', use:''};   // 주문제작은 쓰임이 달라질 수 있어 이름만
    return {name:pre+r[1], use:_QSM_U[r[2]]||''};
  }
  function _qsmHtml(c, mk){
    var d=_qsmOf(c, mk); if(!d) return '';
    var n=function(x){ return String(x||'').replace(/[\s·()\/]/g,''); }, same=n(c.name)===n(d.name);
    if(same && !d.use) return '';
    return '<div class="ds">'+(same?'':'<b>'+esc(d.name)+'</b>')+(d.use?(same?'':' · ')+esc(d.use):'')+'</div>';
  }
  // 메일 창: HTML 을 붙일 때 요약이 없는 품번을 미리 알려 준다
  window.qsmMissShow=async function(){
    var el=document.getElementById('mlHtmlMiss'), cb=document.getElementById('mlAttHtml'); if(!el||!cb) return;
    if(!cb.checked){ el.textContent=''; return; }
    if(typeof _qPriceIdx!=='undefined' && !_qPriceIdx && typeof _qBuildPriceIdx==='function'){ el.textContent='제품 요약 확인 중…'; try{ await _qBuildPriceIdx(); }catch(_e){} if(!cb.checked){ el.textContent=''; return; } }
    var a=(_qCart||[]).filter(function(c){ return c && String(c.spec||'').trim(); }), miss=a.filter(function(c){ return !_qsmOf(c, _qhMakerOf(c)); }).map(function(c){ return String(c.spec).trim(); });
    el.textContent='제품 요약 '+(a.length-miss.length)+'/'+a.length+'품목'+(miss.length?(' · 요약 없이 나가는 품번: '+miss.slice(0,8).join(', ')+(miss.length>8?(' 외 '+(miss.length-8)+'개'):'')+(typeof qOptView==='function'?' (규격 우클릭 → 옵션 보기에서 시리즈 이름을 적으면 나옵니다)':'')):'');
  };
