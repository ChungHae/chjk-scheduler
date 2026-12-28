  // ─── r351: 발주 > CDC — CDC 웹발주(order.cdcpneumatics.com) 가격·재고 실시간 조회 + 매입 내역 · 세금계산서 · 외상매입금 · 주문 목록 (조회만) ───
  //  서버 = 메일 Worker v8 /cdc/*. CDC 아이디·비밀번호 = <_AUTH_BASE>/sched_cdc_cfg {id,pw,url?,key?} (대성 설정과 같은 방식, 관리자만)
  //  재고는 CDC 화면에 보이지 않고 주문 화면이 내부에서 부르는 재고 조회 값을 쓴다.
  var _cdcCfg=null;
  var _cdc={ tab:'stock', q:'', items:[], at:0, busy:false, msg:'', from:'', to:'', pq:'', rg:'', data:{} };
  async function _cdcLoadCfg(force){
    if(_cdcCfg && !force) return _cdcCfg;
    for(var _t=0;_t<2;_t++){
      try{ var r=await _fbFetch(_fbDbUrl+'/'+_AUTH_BASE+'/sched_cdc_cfg.json'); if(r&&r.ok){ _cdcCfg=(await r.json())||{}; return _cdcCfg; } }catch(_e){}
      await new Promise(function(res){ setTimeout(res,700); });
    }
    _cdcCfg=null; return {_loadErr:true};
  }
  async function _cdcConn(){
    var cfg=await _cdcLoadCfg(); if(!cfg||cfg._loadErr) throw new Error('CDC 설정을 불러오지 못했습니다. 잠시 후 다시 시도하세요');
    var url=cfg.url, key=cfg.key;
    if(!url||!key){ var m=null; try{ m=await _mailLoadCfg(); }catch(_e){} if(m&&!m._loadErr){ url=url||m.url; key=key||m.key; } }
    if(!url||!key) throw new Error('서버 연결 설정 필요 — 관리자가 견적 > 다운로드 > [메일 설정]에 서버 주소·열쇠를 넣어야 합니다');
    if(!cfg.id||!cfg.pw) throw new Error('CDC 아이디·비밀번호 설정 필요 — 관리자가 [CDC 설정]에서 넣어 주세요');
    return { url:String(url).replace(/\/+$/,''), key:key, cred:{id:cfg.id, pw:cfg.pw} };
  }
  async function _cdcPost(c, path, body){
    var r=await fetch(c.url+'/cdc'+path, {method:'POST', headers:{'Content-Type':'application/json','X-Mail-Key':c.key}, body:JSON.stringify(Object.assign({cred:c.cred}, body||{}))});
    var j=null; try{ j=await r.json(); }catch(_e){}
    if(!j || (r.status===404 && j.error==='not found')) throw new Error('서버가 옛 버전입니다 — Cloudflare 의 메일 Worker(chjk-mail) 코드를 저장소 mail/worker.js(v7)로 바꿔 주세요');
    if(!j.ok) throw new Error(j.error||('HTTP '+r.status));
    return j;
  }
  window._cdcCall=async function(path, body){ return _cdcPost(await _cdcConn(), path, body); };   // 다른 화면(발주 등)도 쓴다
  window.cdcOpenCfg=async function(){
    if(!_isAdmin()){ showInfoModal('권한','CDC 설정은 관리자만 할 수 있습니다.'); return; }
    var cfg=await _cdcLoadCfg(true);
    if(cfg._loadErr){ showInfoModal('CDC 설정','저장된 설정을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'); return; }
    var I='width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #d6e0ec;border-radius:0;font-size:13px;font-family:inherit';
    var L='font-size:12px;font-weight:700;color:#14305c;margin-bottom:4px';
    var ov=_mailOverlay('cdcCfgOverlay',
      '<div style="padding:14px 20px;border-bottom:2px solid #1B3A6B;display:flex;justify-content:space-between;align-items:center"><span style="font-size:16px;font-weight:700;color:#1B3A6B">CDC 설정</span><button class="btn" onclick="document.getElementById(\'cdcCfgOverlay\').style.display=\'none\'">닫기</button></div>'
      +'<div style="padding:16px 20px;display:flex;flex-direction:column;gap:12px">'
      +'<div style="background:#f4f8fe;border:1px solid #d6e0ec;padding:10px 13px;font-size:11.5px;color:#374151;line-height:1.8">CDC 웹발주(order.cdcpneumatics.com) <b>아이디·비밀번호</b>만 넣으면 됩니다. 접속은 메일 발송 서버가 대신 합니다(서버 주소는 메일 설정 것을 그대로 씁니다). 조회만 하고 주문은 넣지 않습니다.</div>'
      +'<div><div style="'+L+'">CDC 아이디</div><input id="cdcCfgId" value="'+_poA(cfg.id||'')+'" autocomplete="off" style="'+I+'"></div>'
      +'<div><div style="'+L+'">CDC 비밀번호</div><input id="cdcCfgPw" type="password" autocomplete="new-password" placeholder="'+(cfg.pw?'저장됨 — 바꿀 때만 입력':'비밀번호')+'" style="'+I+'"></div>'
      +'<details style="font-size:12px;color:#6b7280"><summary style="cursor:pointer">고급 — 서버를 따로 쓸 때만</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">'
        +'<input id="cdcCfgUrl" placeholder="서버 주소 (비우면 메일 설정 것)" value="'+_poA(cfg.url||'')+'" style="'+I+'">'
        +'<input id="cdcCfgKey" type="password" placeholder="열쇠 (비우면 메일 설정 것)" value="'+_poA(cfg.key||'')+'" style="'+I+'"></div></details>'
      +'<div id="cdcCfgMsg" style="font-size:12px;color:#6b7280;min-height:18px"></div>'
      +'<div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" onclick="cdcCfgPing()" style="border-radius:0">연결 확인</button><button class="btn btn-primary" onclick="cdcCfgSave()" style="border-radius:0">저장</button></div></div>', 520);
    if(ov&&ov.firstChild) ov.firstChild.style.borderRadius='0';
  };
  function _cdcCfgForm(){
    var g=function(id){ var e=document.getElementById(id); return e?String(e.value||'').trim():''; };
    var obj={ id:g('cdcCfgId'), url:g('cdcCfgUrl'), key:g('cdcCfgKey') }; var pw=document.getElementById('cdcCfgPw'); pw=pw?pw.value:'';
    obj.pw=pw || ((_cdcCfg&&_cdcCfg.pw)||'');
    return obj;
  }
  window.cdcCfgPing=async function(){
    var m=document.getElementById('cdcCfgMsg'); var f=_cdcCfgForm();
    if(!f.id||!f.pw){ m.textContent='아이디와 비밀번호를 넣으세요.'; return; }
    m.textContent='CDC에 로그인해 보는 중…';
    try{
      var url=f.url, key=f.key; if(!url||!key){ var mc=await _mailLoadCfg(); if(mc&&!mc._loadErr){ url=url||mc.url; key=key||mc.key; } }
      if(!url||!key) throw new Error('메일 설정(서버 주소·열쇠)이 없습니다 — 견적 > 다운로드 > [메일 설정] 먼저');
      var j=await _cdcPost({url:String(url).replace(/\/+$/,''), key:key, cred:{id:f.id, pw:f.pw}}, '/ping');
      m.innerHTML='<span style="color:#15803d">연결됨</span> · '+esc(j.user||'')+(j.cust?' · '+esc(j.cust):'')+' <span style="color:#6b7280">— [저장]을 누르세요</span>';
    }catch(e){ m.innerHTML='<span style="color:#dc2626">'+esc(e.message||String(e))+'</span>'; }
  };
  window.cdcCfgSave=async function(){
    var m=document.getElementById('cdcCfgMsg'); var f=_cdcCfgForm();
    if(!f.id||!f.pw){ m.textContent='아이디와 비밀번호를 넣으세요.'; return; }
    if(f.url && !/^https:\/\//.test(f.url)){ m.textContent='서버 주소는 https:// 로 시작해야 합니다.'; return; }
    try{ var r=await _fbFetch(_fbDbUrl+'/'+_AUTH_BASE+'/sched_cdc_cfg.json',{method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(f)});
      if(!r||!r.ok) throw new Error('저장 실패 (HTTP '+(r?r.status:'네트워크')+')'); _cdcCfg=f; m.innerHTML='<span style="color:#15803d">저장했습니다.</span>'; }
    catch(e){ m.innerHTML='<span style="color:#dc2626">'+esc(e.message||String(e))+'</span>'; }
  };
  var _CDC_TABS=[['stock','가격·재고'],['purchases','매입 내역'],['taxbills','세금계산서'],['payable','외상매입금'],['orders','주문 목록']];
  function _cdcKst(off){ return new Date(Date.now()+9*3600000+(off||0)*86400000).toISOString().slice(0,10); }
  function _cdcN(v){ return (Number(v)||0).toLocaleString('ko-KR'); }
  function _cdcAt(t){ if(!t) return ''; var d=new Date(t); return ('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
  window.renderCdcPage=function(){
    var box=document.getElementById('pageCdc'); if(!box) return;
    if(!_cdc.from){ _cdc.from=_cdcKst(-90); _cdc.to=_cdcKst(0); }
    var t=_cdc.tab;
    var seg='<span class="cdc-seg">'+_CDC_TABS.map(function(x){ return '<button class="'+(t===x[0]?'on':'')+'" onclick="cdcTab(\''+x[0]+'\')">'+x[1]+'</button>'; }).join('')+'</span>';
    var ctl='';
    if(t==='stock') ctl='<input class="po-flat" id="cdcQ" placeholder="품번 (예: PLJ 06N) · 여러 개는 쉼표로" value="'+_poA(_cdc.q)+'" onkeydown="if(event.key===\'Enter\') cdcSearch()" autocomplete="off"><button class="btn btn-primary po-tbtn" onclick="cdcSearch()">조회</button>';
    else if(t==='payable') ctl='<input type="month" class="po-flat" id="cdcFrom" value="'+_poA(_cdc.from.slice(0,7))+'" style="width:128px" onchange="cdcSetRange()"><span class="po-sub" style="display:inline">~</span><input type="month" class="po-flat" id="cdcTo" value="'+_poA(_cdc.to.slice(0,7))+'" style="width:128px" onchange="cdcSetRange()"><button class="btn btn-primary po-tbtn" onclick="cdcLoad()">조회</button>';
    else ctl='<input type="date" class="po-flat" id="cdcFrom" value="'+_poA(_cdc.from)+'" style="width:128px" onchange="cdcSetRange()"><span class="po-sub" style="display:inline">~</span><input type="date" class="po-flat" id="cdcTo" value="'+_poA(_cdc.to)+'" style="width:128px" onchange="cdcSetRange()">'
      +'<span class="cdc-rgs">'+[['1m','1개월'],['3m','3개월'],['6m','6개월'],['1y','1년']].map(function(p){ return '<button class="btn po-tbtn cdc-rg'+(_cdc.rg===p[0]?' on':'')+'" onclick="cdcRange(\''+p[0]+'\')">'+p[1]+'</button>'; }).join('')+'</span>'
      +'<button class="btn btn-primary po-tbtn" onclick="cdcLoad()">조회</button>'+(t==='purchases'?'<span class="po-div"></span><input class="po-flat" id="cdcPq" placeholder="품번 검색" value="'+_poA(_cdc.pq)+'" oninput="cdcPq(this.value)" style="width:150px" autocomplete="off">':'');
    box.innerHTML='<div class="po-wrap"><div class="po-toolbar"><span class="po-lb">CDC</span>'+seg+'<span class="po-div"></span>'+ctl+'<span class="po-cnt" id="cdcMsg">'+(_cdc.msg||'')+'</span>'
      +'<span style="flex:1"></span>'+(_isAdmin()?'<button class="btn po-tbtn" onclick="cdcOpenCfg()">CDC 설정</button>':'')
      +'<button type="button" class="qic" id="cdcExcelBtn" onclick="cdcExcel()" data-tip="엑셀 다운로드" aria-label="엑셀 다운로드"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12"/><path d="M7.5 11.5 12 16l4.5-4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg></button></div>'
      +'<div class="po-sec" style="margin-top:24px"><div class="po-tw" id="cdcBody"></div></div></div>';
    _cdcPaint();
    if(t!=='stock' && !_cdc.data[t] && !_cdc.busy) cdcLoad();
  };
  function _cdcMsg(h){ _cdc.msg=h||''; var m=document.getElementById('cdcMsg'); if(m) m.innerHTML=_cdc.msg; }
  function _cdcTable(head, rows, foot, cls){ return '<table class="po-tbl cdc-tbl '+(cls||'')+'" id="cdcTbl"><thead><tr>'+head.map(function(h){ return '<th>'+h+'</th>'; }).join('')+'</tr></thead><tbody>'+(rows.length?rows.join(''):'<tr><td colspan="'+head.length+'" class="po-emp">'+(foot===false?'':'자료가 없습니다.')+'</td></tr>')+'</tbody>'+(foot&&rows.length?'<tfoot>'+foot+'</tfoot>':'')+'</table>'; }
  function _cdcPaint(){
    var b=document.getElementById('cdcBody'); if(!b) return; var t=_cdc.tab, d=_cdc.data[t];
    if(t==='stock'){
      var rows=_cdc.items.map(function(x){ var st=x.stock; return '<tr><td class="cdc-pn">'+esc(x.name||x.pn||'')+'</td><td class="c cdc-code">'+esc(x.code||'')+'</td><td class="r">'+(x.found===false?'':_cdcN(x.price))+'</td>'
        +'<td class="r cdc-stk'+(st===0?' zero':'')+'">'+(x.found===false?'':(st==null?'-':_cdcN(st)))+'</td><td class="r">'+(x.box?_cdcN(x.box):'')+'</td>'
        +'<td class="c">'+(x.found===false?'<span class="cdc-no">CDC에 없는 품번</span>':(st>0?'<span class="cdc-ok">재고 있음</span>':'<span class="cdc-zero">재고 없음</span>'))+'</td><td class="c cdc-at">'+_cdcAt(_cdc.at)+'</td></tr>'; });
      b.innerHTML=_cdcTable(['품번','CDC 품목코드','단가','재고','박스 단위','상태','조회 시각'], rows, false)+(!_cdc.items.length?'<div class="cdc-help">품번을 넣고 [조회]를 누르면 CDC에서 지금 단가·재고를 바로 가져옵니다. 일부만 넣어도 비슷한 품번을 최대 10개까지 찾습니다.</div>':'');
      return;
    }
    if(!d){ b.innerHTML=_cdcTable(['불러오는 중…'],[],false); return; }
    if(t==='purchases'){
      var q=String(_cdc.pq||'').trim().toUpperCase().replace(/\s+/g,'');
      var L=(d.rows||[]).filter(function(r){ return !q || String(r.pn||'').toUpperCase().replace(/\s+/g,'').indexOf(q)>=0; });
      var sq=0,sa=0,sv=0; L.forEach(function(r){ sq+=r.qty; sa+=r.amt; sv+=r.vat; });
      b.innerHTML=_cdcTable(['계산서일자','명세서일자','품번','대분류','중분류','구분','수량','단위','단가','공급가액','부가세','비고'], L.map(function(r){ return '<tr><td class="c">'+esc(r.taxDate)+'</td><td class="c cdc-dim">'+esc(r.specDate)+'</td><td class="cdc-pn">'+esc(r.pn)+'</td><td class="cdc-dim">'+esc(r.grp1)+'</td><td class="cdc-dim">'+esc(r.grp2)+'</td><td class="c">'+esc(r.kind)+'</td><td class="r">'+_cdcN(r.qty)+'</td><td class="c">'+esc(r.unit)+'</td><td class="r">'+_cdcN(r.price)+'</td><td class="r">'+_cdcN(r.amt)+'</td><td class="r">'+_cdcN(r.vat)+'</td><td>'+esc(r.memo||'')+'</td></tr>'; }),
        '<tr><td colspan="6" class="c">합계 '+L.length+'줄</td><td class="r">'+_cdcN(sq)+'</td><td></td><td></td><td class="r">'+_cdcN(sa)+'</td><td class="r">'+_cdcN(sv)+'</td><td class="r">'+_cdcN(sa+sv)+'</td></tr>');
    } else if(t==='taxbills'){
      var s1=0,s2=0,s3=0; (d.rows||[]).forEach(function(r){ s1+=r.amt; s2+=r.vat; s3+=r.total; });
      b.innerHTML=_cdcTable(['발행일','적요','공급가액','부가세','합계','매출전표 No.','국세청 인증번호'], (d.rows||[]).map(function(r){ return '<tr><td class="c">'+esc(r.date)+'</td><td>'+esc(r.desc)+'</td><td class="r">'+_cdcN(r.amt)+'</td><td class="r">'+_cdcN(r.vat)+'</td><td class="r"><b>'+_cdcN(r.total)+'</b></td><td class="c cdc-dim">'+esc(r.slip)+'</td><td class="c cdc-dim">'+esc(r.nts)+'</td></tr>'; }),
        '<tr><td colspan="2" class="c">합계</td><td class="r">'+_cdcN(s1)+'</td><td class="r">'+_cdcN(s2)+'</td><td class="r">'+_cdcN(s3)+'</td><td></td><td></td></tr>');
    } else if(t==='payable'){
      var rows2=[]; (d.groups||[]).forEach(function(g){ (g.rows||[]).forEach(function(r,i){ rows2.push('<tr'+(i===0?' class="cdc-g"':'')+'><td class="c">'+(i===0?'<b>'+esc(g.title)+'</b>':'')+'</td><td>'+esc(r[0])+'</td><td class="r'+(/합계/.test(r[0])?' cdc-b':'')+'">'+_cdcN(r[1])+'</td></tr>'); }); });
      b.innerHTML=_cdcTable(['구분','항목','금액'], rows2, null, 'cdc-pay');
    } else if(t==='orders'){
      b.innerHTML=_cdcTable(['주문일','순번','주문번호','품목 수','확정','출고','출고일','비고'], (d.orders||[]).map(function(o){ return '<tr><td class="c">'+esc(o.date)+'</td><td class="c">'+esc(o.seq)+'</td><td class="c">'+esc(o.orderNo||'')+'</td><td class="r">'+_cdcN(o.n)+'</td><td class="c">'+(o.confirm==='Y'?'<span class="cdc-ok">확정</span>':'<span class="cdc-dim">미확정</span>')+'</td><td class="c">'+(o.chul==='Y'?'<span class="cdc-ok">출고</span>':'')+'</td><td class="c">'+esc(o.chulDate||'')+'</td><td>'+esc(o.memo||'')+'</td></tr>'; }));
    }
  }
  window.cdcTab=function(t){ _cdc.tab=t; _cdc.msg=''; renderCdcPage(); };
  window.cdcSetRange=function(){ var f=document.getElementById('cdcFrom'), e=document.getElementById('cdcTo'); if(!f||!e) return; var a=f.value, z=e.value; if(a.length===7){ a+='-01'; z+='-28'; } _cdc.from=a||_cdc.from; _cdc.to=z||_cdc.to; _cdc.rg=''; document.querySelectorAll('#pageCdc .cdc-rg').forEach(function(x){ x.classList.remove('on'); }); };
  window.cdcRange=function(k){ var days={'1m':30,'3m':90,'6m':182,'1y':365}[k]||90; _cdc.from=_cdcKst(-days); _cdc.to=_cdcKst(0); _cdc.rg=k; renderCdcPage(); cdcLoad(); };
  window.cdcPq=function(v){ _cdc.pq=v; _cdcPaint(); };
  window.cdcSearch=async function(){
    var el=document.getElementById('cdcQ'); var q=String(el?el.value:_cdc.q).trim(); _cdc.q=q; if(!q){ _cdcMsg('품번을 넣어 주세요.'); return; }
    if(_cdc.busy) return; _cdc.busy=true; _cdcMsg('<span style="color:#6b7280">CDC에서 조회 중…</span>');
    try{
      var pns=q.split(/[,\n;]+/).map(function(x){ return x.trim(); }).filter(Boolean);
      var j=pns.length>1 ? await _cdcCall('/items',{pns:pns}) : await _cdcCall('/item',{q:q});
      _cdc.items=j.items||[]; _cdc.at=j.at||Date.now();
      _cdcMsg(_cdc.items.length?'':'<span style="color:#b45309">CDC에서 찾지 못했습니다. 품번을 확인해 주세요.</span>');
    }catch(e){ _cdcMsg('<span style="color:#dc2626">'+esc(e.message||String(e))+'</span>'); }
    _cdc.busy=false; _cdcPaint();
  };
  window.cdcLoad=async function(){
    var t=_cdc.tab; if(t==='stock'){ cdcSearch(); return; }
    if(_cdc.busy) return; _cdc.busy=true; _cdcMsg('<span style="color:#6b7280">CDC에서 불러오는 중…</span>');
    var body=t==='payable'?{from:_cdc.from.slice(0,7), to:_cdc.to.slice(0,7)}:{from:_cdc.from, to:_cdc.to};
    try{ _cdc.data[t]=await _cdcCall('/'+t, body); _cdcMsg('<span style="color:#9ca3af">'+_cdcAt(Date.now())+' 받음</span>'); }
    catch(e){ _cdc.data[t]=_cdc.data[t]||{rows:[],groups:[],orders:[]}; _cdcMsg('<span style="color:#dc2626">'+esc(e.message||String(e))+'</span>'); }
    _cdc.busy=false; if(_cdc.tab===t) _cdcPaint();
  };
  window.cdcExcel=function(){
    if(typeof XLSX==='undefined'){ showInfoModal('엑셀','엑셀 도구를 아직 불러오지 못했습니다. 잠시 후 다시 눌러 주세요.'); return; }
    var tb=document.getElementById('cdcTbl'); if(!tb||!tb.tBodies[0]||tb.querySelector('td.po-emp')){ showInfoModal('엑셀','받을 줄이 없습니다.'); return; }
    var num=function(s){ var t=String(s).replace(/,/g,'').trim(); return /^-?\d+(\.\d+)?$/.test(t)?Number(t):s; };
    var rows=[[].map.call(tb.tHead.rows[0].cells,function(c){ return c.textContent.trim(); })];
    [].forEach.call(tb.tBodies[0].rows,function(r){ rows.push([].map.call(r.cells,function(c){ return num(c.textContent.trim()); })); });
    var ws=XLSX.utils.aoa_to_sheet(rows); var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'CDC');
    var nm=(_CDC_TABS.find(function(x){ return x[0]===_cdc.tab; })||['','CDC'])[1].replace(/[·\s]/g,'');
    XLSX.writeFile(wb, 'CDC_'+nm+'_'+_cdcKst(0).replace(/-/g,'')+'.xlsx');
  };
  (function(){ if(document.getElementById('cdcCss')) return; var po=document.getElementById('poCss'); var st=document.createElement('style'); st.id='cdcCss';
    st.textContent=(po?po.textContent.split('#pageOrder').join('#pageCdc'):'')+'\n'+[
      '#pageCdc .cdc-seg{ display:inline-flex; } #pageCdc .cdc-seg button{ height:26px; padding:0 11px; border:1px solid #c8d2de; background:#fff; color:#14305c; font-size:12px; font-family:inherit; cursor:pointer; margin-left:-1px; border-radius:0; }',
      '#pageCdc .cdc-seg button.on{ background:#1B3A6B; border-color:#1B3A6B; color:#fff; font-weight:700; position:relative; z-index:1; }',
      '#pageCdc .cdc-rgs{ display:inline-flex; gap:4px; } #pageCdc .cdc-rg{ padding:0 8px; background:#fff; color:#14305c; border:1px solid #c8d2de; } #pageCdc .cdc-rg.on{ background:#1B3A6B; color:#fff; border-color:#1B3A6B; }',
      '#pageCdc .po-toolbar input#cdcQ{ width:300px; } #pageCdc #cdcMsg{ white-space:normal; min-width:0; }',
      '#pageCdc table.cdc-tbl td.r{ text-align:right; } #pageCdc table.cdc-tbl td.c{ text-align:center; } #pageCdc .cdc-pn{ font-weight:600; color:#14305c; white-space:nowrap; } #pageCdc .cdc-code, #pageCdc .cdc-dim, #pageCdc .cdc-at{ color:#6b7280; font-size:12px; white-space:nowrap; }',
      '#pageCdc td.cdc-stk{ font-weight:700; color:#14305c; } #pageCdc td.cdc-stk.zero{ color:#dc2626; } #pageCdc .cdc-ok{ color:#15803d; font-weight:700; } #pageCdc .cdc-zero, #pageCdc .cdc-no{ color:#dc2626; font-weight:700; }',
      '#pageCdc table.cdc-tbl tfoot td{ background:#fafafa; font-weight:700; color:#14305c; border-top:1px solid #c8d2de; } #pageCdc table.cdc-pay{ max-width:560px; } #pageCdc tr.cdc-g td{ border-top:1px solid #c8d2de; } #pageCdc td.cdc-b{ font-weight:700; color:#14305c; }',
      '#pageCdc .cdc-help{ padding:14px 4px; font-size:12px; color:#9ca3af; }',
      '#pageCdc #cdcExcelBtn{ width:26px; min-width:26px; height:26px; border-radius:0; border-color:#1B3A6B; color:#1B3A6B; flex:0 0 auto; } #pageCdc #cdcExcelBtn svg{ width:15px; height:15px; }',
      '#pageCdc #cdcExcelBtn[data-tip]:hover::after, #pageCdc #cdcExcelBtn[data-tip]:focus-visible::after{ left:auto; right:0; transform:none; }',
      '@media (max-width:900px){ #pageCdc .po-toolbar{ flex-wrap:wrap; padding-top:4px; padding-bottom:4px; } #pageCdc .po-toolbar input#cdcQ{ width:200px; } #pageCdc .po-tw{ overflow-x:auto; } }'
    ].join('\n'); document.head.appendChild(st); })();
