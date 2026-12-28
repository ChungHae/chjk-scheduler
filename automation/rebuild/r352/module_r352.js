  // ─── r352: 발주 — 품목을 발주처(대성 SMC · CDC · 닛다)로 나누고 CDC 웹발주에 바로 발주 ───
  //  줄 l.v = 'ds' | 'cdc' | 'nt' (없으면 'ds'). 서버 = 메일 Worker v9 /cdc/items · /cdc/item · /cdc/order. CDC 는 '저장 = 주문 접수'.
  //  발주 기록은 대성과 같은 견적 dsOrders 에 v:'cdc' 를 붙여 남긴다(서버 병합·업체 이력이 그대로 동작).
  var _PO_V=[['ds','대성 (SMC)'],['cdc','CDC'],['nt','닛다']];
  function _poVOf(l){ return (l&&l.v)||'ds'; }
  function _poVName(v){ return v==='cdc'?'CDC':v==='nt'?'닛다':'대성'; }
  function _poVLines(v){ return _ds?_ds.lines.filter(function(l){ return _poVOf(l)===v; }):[]; }
  function _poIdxOf(pn){ return (_qPriceIdx&&_qPriceIdx[_qNorm(pn)])||null; }
  function _poGuessV(pn, mk){
    var m=String(mk||(_poIdxOf(pn)||{}).maker||'').toUpperCase();
    return /CDC|씨디씨/.test(m)?'cdc':/NITTA|닛다|니타/.test(m)?'nt':'ds';
  }
  function _poC(){ if(!_ds.cdc) _ds.cdc={ direct:false, cust:'', tel:'', addr:'', date:_cdcKst(0), remk:'', msg:'', busy:false, done:false, unsure:false }; return _ds.cdc; }
  function _poLocked(v){ if(v==='ds') return !!(_ds.busy||_ds.done); if(v==='cdc'){ var c=_poC(); return !!(c.busy||c.done||c.unsure); } return false; }
  window.poTab=function(v){ if(!_ds) return; _ds.vt=v; renderOrderPage(); };
  window.poMove=function(k,v){
    var l=_ds&&_ds.lines[k]; if(!l) return; var from=_poVOf(l); if(from===v) return;
    if(_poLocked(from)||_poLocked(v)){ showInfoModal('발주처', '이미 발주했거나 처리 중인 발주처의 품목은 옮길 수 없습니다. [새 발주]로 다시 시작해 주세요.'); renderOrderPage(); return; }
    l.v=v; l.st='wait'; l.on=true; l.code=''; l.cands=null; l.pnUsed=''; l.price=null; l.stock=null; l.box=null;
    if(v==='ds') _dsLookup(); else if(v==='cdc') _poCdcLookup(true); else renderOrderPage();
  };
  function _poMoveSel(k){ var v=_poVOf(_ds.lines[k]); return '<select class="po-in po-mv" onchange="poMove('+k+',this.value)" title="발주처 바꾸기"'+(_poLocked(v)?' disabled':'')+'>'+_PO_V.map(function(x){ return '<option value="'+x[0]+'"'+(x[0]===v?' selected':'')+'>'+_poVName(x[0])+'</option>'; }).join('')+'</select>'; }
  function _poVSeg(){ return '<span class="po-vseg">'+_PO_V.map(function(x){ var n=_poVLines(x[0]).length; return '<button class="'+((_ds.vt||'ds')===x[0]?'on':'')+'" onclick="poTab(\''+x[0]+'\')">'+x[1]+' <b>'+n+'</b></button>'; }).join('')+'</span>'; }

  // ── CDC 조회 ──
  async function _poCdcLookup(onlyNew){
    if(!_ds) return; var d=_ds, c=_poC(); if(c.done||c.unsure) return;
    var L=_poVLines('cdc').filter(function(l){ return !onlyNew||l.st==='wait'; }); if(!L.length){ renderOrderPage(); return; }
    c.n=(c.n||0)+1; c.busy=true; c.msg='CDC에서 품번 확인 중…'; renderOrderPage();
    try{
      for(var i=0;i<L.length;i+=30){
        var part=L.slice(i,i+30), names=part.map(function(l){ return l.pnUsed||String((_poIdxOf(l.pn)||{}).spec||l.pn).trim(); });
        var j=await _cdcCall('/items',{pns:names});
        part.forEach(function(l,n){ var it=(j.items||[])[n]||{}; if(it.found) _poCdcSet(l,it); else { l.st=it.error?'err':'none'; l.on=false; l.code=''; } });
      }
      var miss=L.filter(function(l){ return l.st==='none'; });
      for(var m=0;m<miss.length&&m<8;m++){ try{ miss[m].cands=((await _cdcCall('/item',{q:miss[m].pn})).items||[]).slice(0,4); }catch(_e){} }
      var nf=_poVLines('cdc').filter(function(l){ return l.st==='none'||l.st==='err'; }).length;
      c.msg=nf?'<span style="color:#dc2626">CDC에서 찾지 못한 품번 '+nf+'개는 빼고 발주합니다. 비슷한 품번이 있으면 눌러서 고르세요.</span>':'<span style="color:#15803d">모든 품번을 CDC에서 찾았습니다.</span>';
    }catch(e){
      L.forEach(function(l){ if(l.st==='wait'){ l.st='err'; l.on=false; } });
      c.msg='<span style="color:#dc2626">CDC 확인 실패: '+esc(e&&e.message||String(e))+'</span>';
    }
    if(--c.n<=0){ c.n=0; c.busy=false; }
    if(d===_ds) renderOrderPage();
  }
  function _poCdcSet(l,it){ l.st='ok'; l.on=true; l.code=it.code; l.name=it.name||''; l.price=it.price; l.stock=it.stock; l.box=it.box; l.cands=null; l.pnUsed=it.name||''; }
  window.poCdcLookup=function(){ if(!_ds||_poC().busy) return; _poVLines('cdc').forEach(function(l){ l.st='wait'; }); _poCdcLookup(); };
  window.poCdcPick=function(k,n){ var l=_ds&&_ds.lines[k]; if(!l||_poLocked('cdc')||!l.cands||!l.cands[n]) return; _poCdcSet(l,l.cands[n]); renderOrderPage(); };
  window.poCdcToggle=function(k,v){ if(_ds&&_ds.lines[k]&&!_poLocked('cdc')) _ds.lines[k].on=!!v; renderOrderPage(); };
  window.poCdcQty=function(k,v){ if(_ds&&_ds.lines[k]&&!_poLocked('cdc')) _ds.lines[k].qty=Math.max(1,parseInt(v,10)||1); renderOrderPage(); };
  window.poCdcDel=function(k){ if(_ds&&_ds.lines[k]&&!_poLocked(_poVOf(_ds.lines[k]))){ _ds.lines.splice(k,1); renderOrderPage(); } };
  window.poCdcF=function(k,v){ if(_ds) _poC()[k]=String(v||'').trim(); };
  window.poCdcDirect=function(b){
    var c=_poC(); if(_poLocked('cdc')) return; c.direct=!!b;
    if(b&&!c.cust&&!c.addr&&_dsBranch()==='화성'){ var S=_qSupplierInfo('화성'); c.cust='충해전기 화성영업소'; c.tel=S.tel; c.addr=String(S.addr||'').replace(/\s*\n\s*/g,' '); }
    renderOrderPage();
  };

  // ── CDC 발주 ──
  window.poCdcSubmit=async function(){
    if(!_ds||_poLocked('cdc')) return; var d=_ds, c=_poC();
    var bad=function(t){ c.msg='<span style="color:#dc2626">'+t+'</span>'; renderOrderPage(); };
    var L=_poVLines('cdc').filter(function(l){ return l.on&&l.st==='ok'; }); if(!L.length) return;
    if(L.length>30) return bad('CDC는 한 번에 30품목까지 발주합니다. 나눠서 발주해 주세요.');
    if(!c.date||c.date<_cdcKst(0)) return bad('출고일자를 오늘 이후로 넣어 주세요.');
    if(c.direct&&!(c.cust&&c.tel&&c.addr)) return bad('직송은 배송지, 전화번호, 주소를 모두 넣어 주세요.');
    var sum=L.reduce(function(a,l){ return a+(Number(l.price)||0)*l.qty; },0);
    var q=_poQuotes().find(function(x){ return x.id===d.qid; }), old=((q&&q.dsOrders)||[]).filter(function(o){ return o.v==='cdc'; });
    var low=L.filter(function(l){ return l.stock!=null&&l.stock<l.qty; });
    if(!confirm('CDC에 발주합니다. 저장하면 바로 CDC에 접수됩니다.\n\n'+(old.length?'⚠ 이 견적은 이미 CDC에 '+old.length+'번 발주했습니다 ('+old.map(function(o){ return o.no; }).join(', ')+')\n\n':'')
      +L.slice(0,15).map(function(l){ return l.name+' × '+l.qty; }).join('\n')+(L.length>15?'\n외 '+(L.length-15)+'품목':'')+'\n\n'+L.length+'품목 · 합계 '+_dsFmt(sum)+'원 (부가세 별도)'
      +(low.length?'\n재고보다 많은 품목: '+low.map(function(l){ return l.name+' (재고 '+_dsFmt(l.stock)+')'; }).join(', '):'')
      +'\n출고일자: '+c.date+'\n배송: '+(c.direct?'직송 / '+c.cust+' / '+c.addr:'일반')+'\n\n발주할까요?')) return;
    c.busy=true; c.msg='CDC에 저장 중… 창을 닫지 마세요.'; renderOrderPage();
    try{ await _cdcConn(); }catch(e0){ c.busy=false; return bad('발주 실패 (주문은 들어가지 않았습니다): '+esc(e0.message||String(e0))); }   // 설정 문제는 보내기 전에 거른다
    try{
      var j=await _cdcCall('/order',{ items:L.map(function(l){ return {code:l.code, pn:l.name, qty:l.qty}; }), chulDate:c.date, remk:c.remk, direct:c.direct?{cust:c.cust,tel:c.tel,addr:c.addr}:null });
      c.done=true;
      _dsLog(d.qid, j.orderNo||'', L.map(function(l){ return {pn:l.name, qty:l.qty}; }), j.sum!=null?j.sum:sum, c.direct?'직송':'일반', 'cdc');
      c.msg='<span style="color:#15803d;font-weight:700">CDC에 발주했습니다 — 주문번호 '+esc(j.orderNo||'')+'.</span> <span style="color:#6b7280">CDC에서 다시 읽어 품목과 수량이 맞는 것을 확인했습니다.</span>'+(j.warn?'<div style="color:#dc2626;font-weight:700">⚠ '+esc(j.warn)+' — CDC 사이트에서 확인해 주세요.</div>':'');
      try{ _mtToast('CDC 발주 완료 · '+(j.orderNo||'')); }catch(_e2){}
    }catch(e){
      // 서버가 '저장 안 됨' 이라고 분명히 답한 때만 다시 발주할 수 있게 둔다
      if(e&&e.sure) c.msg='<span style="color:#dc2626">발주 실패 (주문은 들어가지 않았습니다): '+esc(e.message||String(e))+'</span>';
      else { c.unsure=true; c.msg='<span style="color:#dc2626;font-weight:700">⚠ CDC에 주문이 들어갔는지 확인하지 못했습니다.</span> <span style="color:#6b7280">'+esc(e&&e.message||String(e))+'</span><div style="margin-top:6px"><button class="btn" onclick="poCdcSee()">CDC 주문 목록 보기</button> <button class="btn" onclick="poCdcUnlock()">주문이 없는 것을 확인함</button></div>'; }
    }
    c.busy=false; renderOrderPage();
  };
  window.poCdcSee=function(){ switchPage('cdc'); cdcTab('orders'); };
  window.poCdcUnlock=function(){ if(!confirm('CDC 주문 목록에 이 주문이 없는 것을 확인하셨나요?\n주문이 있는데 다시 발주하면 두 번 접수됩니다.')) return; var c=_poC(); c.unsure=false; c.msg=''; renderOrderPage(); };

  // ── 화면: ② 품목 · ③ 배송·발주 (CDC · 닛다) ──
  function _poCdcRows(v){
    return _ds.lines.map(function(l,k){
      if(_poVOf(l)!==v) return '';
      var lock=_poLocked(v), head='<td style="font-weight:700;color:#14305c">'+esc(l.pn)+(l.alt?' <span style="font-size:10.5px;font-weight:400;color:#7c3aed">변경 제안</span>':'')+'</td>';
      var qty='<td class="po-inc"><input type="number" class="po-in" min="1" value="'+l.qty+'"'+(lock?' disabled':'')+' onchange="poCdcQty('+k+',this.value)" style="text-align:right"></td>';
      var tail='<td class="po-inc">'+_poMoveSel(k)+'</td><td class="c" style="padding:4px"><button class="btn po-del" onclick="poCdcDel('+k+')" title="이 줄 빼기"'+(lock?' disabled':'')+' style="padding:1px 8px;color:#dc2626;border-color:#fecaca">×</button></td>';
      if(v==='nt') return '<tr>'+head+qty+'<td class="r">'+_dsFmt(l.buy)+'</td><td class="r">'+_dsFmt(l.sell)+'</td>'+tail+'</tr>';
      var ok=l.st==='ok', gain=(ok&&l.buy>0)?(l.buy-l.price):null, low=ok&&l.stock!=null&&l.stock<l.qty, odd=ok&&l.box>1&&l.qty%l.box!==0;
      var st=ok?'<span style="color:#15803d">✔ '+esc(l.code)+'</span>'+(l.pnUsed&&l.pnUsed!==l.pn?'<div style="font-size:10.5px;color:#6b7280">'+esc(l.pnUsed)+' 로 발주</div>':'')
        :l.st==='none'?'<span style="color:#dc2626">CDC에 없음</span>'+((l.cands||[]).length?'<div style="font-size:10.5px;color:#6b7280">비슷한 품번: '+l.cands.map(function(x,n){ return '<a href="javascript:;" onclick="poCdcPick('+k+','+n+')" style="color:#1B3A6B">'+esc(x.name)+'</a>'; }).join(', ')+'</div>':'')
        :l.st==='err'?'<span style="color:#9ca3af">CDC 미확인</span>':'<span style="color:#9ca3af">확인 중…</span>';
      return '<tr'+(l.on?'':' class="po-off"')+'><td class="c"><input type="checkbox" '+(l.on?'checked':'')+((ok&&!lock)?'':' disabled')+' onchange="poCdcToggle('+k+',this.checked)"></td>'+head+qty
        +'<td class="r">'+_dsFmt(l.buy)+'</td><td class="r">'+_dsFmt(l.sell)+'</td>'
        +'<td class="r" style="color:#6d28d9;font-weight:700">'+(ok?_dsFmt(l.price):'')+(gain?'<div style="font-size:10.5px;font-weight:400;color:'+(gain>0?'#15803d':'#dc2626')+'">구매가보다 '+_dsFmt(Math.abs(gain))+(gain>0?' 싸게':' 비싸게')+'</div>':'')+'</td>'
        +'<td class="r"'+(low?' style="color:#dc2626;font-weight:700"':'')+'>'+(ok?(l.stock==null?'확인 안 됨':_dsFmt(l.stock)):'')+(low?'<div style="font-size:10.5px;font-weight:400">재고 부족</div>':'')+'</td>'
        +'<td class="r">'+(ok?_dsFmt(l.box):'')+(odd?'<div style="font-size:10.5px;color:#b45309">박스 단위 아님</div>':'')+'</td>'
        +'<td class="r">'+(ok?_dsFmt(l.price*l.qty):'')+'</td><td style="font-size:12px">'+st+'</td>'+tail+'</tr>';
    }).join('');
  }
  function _poOtherSecs(v){
    var d=_ds, rows=_poCdcRows(v), nt=v==='nt';
    var th=nt?'<th>품번</th><th style="width:76px">수량</th><th>구매가</th><th>판매가</th>':'<th style="width:34px"></th><th>품번</th><th style="width:76px">수량</th><th>구매가</th><th>판매가</th><th>CDC 단가</th><th>CDC 재고</th><th>박스</th><th>금액</th><th>CDC 코드</th>';
    var h='<div class="po-sec"><div class="po-sh">② 발주 품목 '+(d.qno?'<span class="po-note">'+esc(d.qno)+' · '+esc(d.vname||'')+'</span>':'')+_poVSeg()+'</div>'
      +'<div class="po-tw"><table class="po-tbl"><thead><tr>'+th+'<th style="width:78px">발주처</th><th style="width:44px"></th></tr></thead><tbody>'+(rows||'<tr><td colspan="12" class="po-emp">'+_poVName(v)+' 품목이 없습니다. 다른 발주처의 품목은 표의 [발주처] 칸에서 옮길 수 있습니다.</td></tr>')+'</tbody></table></div></div>';
    if(!rows) return h;
    if(nt) return h+'<div class="po-sec"><div class="po-msg" style="color:#b45309">닛다 발주 기능은 아직 없습니다. 지금은 품목만 따로 모아 보여 줍니다.</div></div>';
    var c=_poC(), lock=_poLocked('cdc'), dis=lock?' disabled':'', L=_poVLines('cdc').filter(function(l){ return l.on&&l.st==='ok'; }), sum=L.reduce(function(a,l){ return a+(Number(l.price)||0)*l.qty; },0);
    var FI=function(id,k,ph){ return '<input id="'+id+'" class="po-in" value="'+_poA(c[k])+'" placeholder="'+(ph||'')+'"'+dis+' onchange="poCdcF(\''+k+'\',this.value)">'; };
    return h+'<div class="po-sec"><div class="po-sh">③ 배송 · 발주</div><div class="po-tw"><table class="po-tbl po-form"><colgroup><col style="width:110px"><col><col style="width:110px"><col></colgroup><tbody>'
      +'<tr><th>배송</th><td><div class="po-seg">'+[[0,'일반'],[1,'직송']].map(function(x){ return '<button class="'+(!!x[0]===c.direct?'on':'')+'"'+dis+' onclick="poCdcDirect('+x[0]+')">'+x[1]+'</button>'; }).join('')+'</div></td>'
        +'<th>출고일자</th><td><input type="date" id="cdcoDate" class="po-in" value="'+esc(c.date)+'"'+dis+' onchange="poCdcF(\'date\',this.value)"></td></tr>'
      +(c.direct?'<tr><th>배송지</th><td>'+FI('cdcoCust','cust')+'</td><th>전화번호</th><td>'+FI('cdcoTel','tel')+'</td></tr><tr><th>주소</th><td colspan="3">'+FI('cdcoAddr','addr')+'</td></tr>':'')
      +'<tr><th>비고</th><td colspan="3">'+FI('cdcoRemk','remk')+'</td></tr></tbody></table></div>'
      +'<div id="cdcoMsg" class="po-msg">'+(c.msg||'')+'</div>'
      +'<div class="po-foot" style="border-top:1px solid #d3dce6"><span style="font-size:13px;color:#14305c">발주 <b>'+L.length+'</b>품목 · CDC 단가 합계 <b>'+_dsFmt(sum)+'</b>원 <span style="font-size:11px;color:#6b7280">(부가세 별도)</span></span>'
      +'<span><button class="btn" onclick="poCdcLookup()"'+dis+'>CDC 다시 확인</button> <button class="btn po-go po-go-cdc" id="cdcoGo" onclick="poCdcSubmit()" '+((lock||!L.length)?'disabled':'')+'>'+(c.done?'발주 완료':'CDC에 발주')+'</button></span></div></div>';
  }
  (function(){ if(document.getElementById('poV352Css')) return; var st=document.createElement('style'); st.id='poV352Css'; st.textContent=[
    '#pageOrder .po-vseg{ display:inline-flex; border:1px solid #d3dce6; } #pageOrder .po-vseg button{ margin:0; border:none; border-right:1px solid #e4e9f0; background:#fff; color:#475569; padding:3px 12px; font-size:12px; font-weight:400; font-family:inherit; cursor:pointer; white-space:nowrap; } #pageOrder .po-vseg button:last-child{ border-right:none; }',
    '#pageOrder .po-vseg button.on{ background:#1B3A6B; color:#fff; font-weight:700; }',
    '#pageOrder .po-mv{ padding:7px 4px; font-size:12px; cursor:pointer; }',
    '#pageOrder .po-go-cdc, #pageOrder .po-go-cdc:hover{ background:#6d28d9; border-color:#6d28d9; }'
  ].join('\n'); document.head.appendChild(st); })();
