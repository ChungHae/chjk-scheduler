  // ─── r383: LOT품 — 수량마다 E가·구매가가 다른 품번 (r396: 견적 수량 하나씩 확인해 쌓는 방식) ───
  //  저장: 가격표(메이커 blob)의 줄. 상태(st)='LOT품', 수량범위(qr)='1320'(그 수량만) · '1000~4999'(구간), extra['LOT 판매가'], extra['LOT 확인일'].
  //  견적: 지금 수량에 맞는 줄이 있으면 그 가격, 없으면 가격을 비우고 다시 확인하게 한다. 직접 적은 E가·구매가는 견적을 저장할 때 그 수량의 가격으로 가격표에 쌓는다.
  //  LOT품 가려내기: 품번을 넣으면 한국SMC 재고정보(Worker v15 /smc/stock 의 lot)에 한 번만 묻는다. 수량별로 묻지 않는다. E가 조회 결과의 'LOT관리품' 글자도 읽는다.
  //  같은 규격 자동 맞춤(r194/r195)과 거래처 원장 저장에서는 뺀다.
  var _LOT_SELL='LOT 판매가', _LOT_AT='LOT 확인일';   // 가격표 엑셀에서도 이 이름의 열로 오간다
  function _lotIs(r){ return !!r && /(^|[^A-Z])LOT|로트/i.test(String(r.st||'')); }
  function _lotKey(s){ return String(s==null?'':s).toUpperCase().replace(/\s+/g,''); }
  function _lotNum(v){ var n=Number(String(v==null?'':v).replace(/[^\d.]/g,'')); return n>0?n:null; }
  function _lotRange(qr){   // '1,320' 그 수량만 · '1,000~4,999' · '5000~' · '~99' → {from,to}
    var s=String(qr==null?'':qr).replace(/[,\s개]/g,''), m=s.match(/^(\d*)[~\-–](\d*)$/);
    if(m && (m[1]||m[2])) return { from:Number(m[1])||1, to:m[2]?Number(m[2]):null };
    return /^\d+$/.test(s)&&Number(s)>0?{ from:Number(s), to:Number(s) }:null;
  }
  function _lotQr(t){ return t.from===t.to?String(t.from):(t.from+'~'+(t.to==null?'':t.to)); }
  function _lotToday(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function _lotAdd(map, r, mid){
    var k=_lotKey(r.spec); if(!k) return; var L=map[k]||(map[k]={mid:mid, tiers:[]}), x=r.extra||{};
    var e=_lotNum(r.ega), b=_lotNum(r.buy), s=_lotNum(x[_LOT_SELL]), g=_lotRange(r.qr); if(!g || (!e && !b && !s)) return;   // 수량을 모르는 가격은 쓰지 않는다
    L.tiers.push({ from:g.from, to:g.to, e:e, buy:b, sell:s, at:String(x[_LOT_AT]||'') }); L.tiers.sort(function(a,c){ return a.from-c.from; });
  }
  async function _lotRest(map, done){   // SMC·CDC 는 _buildPriceSyncMap 이 읽는다. 다른 메이커는 LOT품이 있는 가격표만
    var ms=(priceMakers||[]).filter(function(m){ return m.lot && done.indexOf(m)<0; });
    for(var i=0;i<ms.length;i++){ var rows=await _priceBlobGet(ms[i].id); if(Array.isArray(rows)) rows.forEach(function(r){ if(r && r.st!=='차단품' && _lotIs(r)) _lotAdd(map, r, ms[i].id); }); }
  }
  var _lotMap=null, _lotHit=(function(){ try{ return JSON.parse(localStorage.getItem('sched_lot_hit'))||{}; }catch(_e){ return {}; } })();   // 1=SMC LOT관리품, 0=사람이 해제
  var _lotNo={}, _lotTyped=new WeakMap(), _lotFresh=new WeakSet(), _lotQ=[], _lotT0=null, _lotBusy=false, _lotSrvOld=false;
  function _lotSaveHit(){ try{ localStorage.setItem('sched_lot_hit', JSON.stringify(_lotHit)); }catch(_e){} }
  function _lotOf(c){ var k=c&&_lotKey(c.spec); if(!k) return null; return (_lotMap&&_lotMap[k]) || (_lotHit[k]?{mid:'',tiers:[]}:null); }
  function _lotTier(L, qty){ var t=null, w=Infinity; qty=Number(qty)||1; L.tiers.forEach(function(x){ var d=(x.to==null?1e12:x.to)-x.from; if(qty>=x.from && (x.to==null||qty<=x.to) && d<=w){ t=x; w=d; } }); return t; }   // 좁은 쪽(그 수량만)이 먼저
  function _lotTxt(t){ return t.from.toLocaleString()+(t.from===t.to?'':'~'+(t.to!=null?t.to.toLocaleString():''))+'개'; }
  function _lotRates(c){ var oe=_lotNum(c.e), ob=_lotNum(c.buy), os=_lotNum(c.sell), k=c.lotKeep||{}; return { dc:(oe&&ob)?Math.round((1-ob/oe)*1000)/1000:k.dc, mg:(ob&&os)?Math.round((1-ob/os)*1000)/1000:k.mg }; }
  function _lotKeep(c, r){ if(r.dc==null && r.mg==null) delete c.lotKeep; else { c.lotKeep={}; if(r.dc!=null) c.lotKeep.dc=r.dc; if(r.mg!=null) c.lotKeep.mg=r.mg; } }
  function _lotPrice(c){   // 지금 수량의 가격을 넣는다. 확인된 가격이 없으면 비운다(DC율·마진율만 기억)
    var L=_lotOf(c); if(!L){ if(c) delete c.lotT; return false; }
    if(c.disc!=null && String(c.disc).trim()!=='') return false;
    var q=Number(c.qty)||1, t=_lotTier(L, q), R=_lotRates(c);
    if(!t){ delete c.lotT; if(_lotTyped.get(c)===q) return false; if(!_qHasAnyPrice(c)) return false; _lotKeep(c,R); c.e=c.buy=c.sell=c.small=null; c.pl=false; delete c.hp; return true; }
    var ob=_lotNum(c.buy), os=_lotNum(c.sell), b=t.buy||((t.e&&R.dc!=null)?_qCalcBuy(t.e, R.dc):null); if(!t.e && !t.buy) b=ob;
    if(t.e) c.e=t.e;
    c.pl=false; c.small=null; delete c.hp;
    if(b!==ob || !os){ c.buy=b; c.sell=(b&&R.mg!=null&&R.mg<1)?_qCalcSell(b, R.mg):null; }
    if(t.sell) c.sell=t.sell;
    delete c.lotKeep; _lotTyped.delete(c); c.lotT=_lotQr(t); _qMarkPriceSrc(c); return true;
  }
  function _lotQty(c){ var L=_lotOf(c); if(!L) return; var t=_lotTier(L, c.qty); if(t && _lotQr(t)===String(c.lotT==null?'':c.lotT)) return; _lotPrice(c); }   // 같은 구간에서 직접 고친 가격은 그대로
  // 직접 적은 가격 = 지금 수량의 가격. 비우면서 기억해 둔 DC율·마진율로 나머지 칸을 채운다
  var _lotField0=window.qCartField;
  window.qCartField=function(i, field, val){
    var r=_lotField0.apply(this, arguments), c=_qCart[i]; if(!c || ['e','buy','dc','sell','margin'].indexOf(field)<0) return r;
    _lotTyped.set(c, Number(c.qty)||1); if(!_lotOf(c)) return r;
    var k=c.lotKeep||{}, ch=false;
    if(field==='e' && _lotNum(c.e) && !_lotNum(c.buy) && k.dc!=null){ c.buy=_qCalcBuy(c.e, k.dc); ch=true; }
    if(_lotNum(c.buy) && !_lotNum(c.sell) && k.mg!=null && k.mg<1 && field!=='sell' && !(c.disc&&String(c.disc).trim())){ c.sell=_qCalcSell(c.buy, k.mg); ch=true; }
    if(_lotNum(c.buy) && _lotNum(c.sell)) delete c.lotKeep;
    if(ch) _qCartSave(); renderQCart(); return r;
  };
  // ─ LOT품 가려내기 ─
  function _lotMark(pn){
    var k=_lotKey(pn); if(!k || _lotHit[k]!=null) return; _lotHit[k]=1; _lotSaveHit(); var n=0;
    _qCart.forEach(function(c){ if(c && _lotKey(c.spec)===k && _lotFresh.has(c)) if(_lotPrice(c)) n++; });   // 방금 넣은 줄만 — 불러온 견적의 가격은 그대로
    if(n) _qCartSave(); _lotRefresh();
  }
  function _lotSeen(items){ (items||[]).forEach(function(x){ if(!x) return; if(!('lot' in x)){ _lotSrvOld=true; return; } _lotSrvOld=false; if(x.lot) _lotMark(x.pn); else _lotNo[_lotKey(x.pn)]=1; }); }
  var _lotPost0=_setaPost; _setaPost=async function(m, items){ var r=await _lotPost0(m, items); try{ _lotSeen(r); }catch(_e){} return r; };
  function _lotAsk(c){   // 품번을 새로 넣은 줄
    if(!c) return; _lotFresh.add(c); var k=_lotKey(c.spec);
    if(!k || _lotSrvOld || _lotNo[k] || _lotHit[k]!=null || (_lotMap&&_lotMap[k]) || _isViewer()) return;
    if(_lotQ.indexOf(c)<0) _lotQ.push(c); clearTimeout(_lotT0); _lotT0=setTimeout(_lotRun, 700);
  }
  async function _lotRun(){
    if(_lotBusy){ clearTimeout(_lotT0); _lotT0=setTimeout(_lotRun, 500); return; }
    var L=_lotQ; _lotQ=[]; _lotBusy=true;
    try{
      if(!_qPriceIdx && _fbDbUrl) await _qBuildPriceIdx();   // 메이커 판별용 — SMC 이거나 메이커를 모르는 품번만 묻는다
      var P={}; L.forEach(function(c){ var k=_lotKey(c.spec); if(_qCart.indexOf(c)>=0 && _setaRow(c) && !_lotNo[k] && _lotHit[k]==null && !(_lotMap&&_lotMap[k])) P[_setaPn(c)]=1; });
      var ps=Object.keys(P), m=ps.length?await _mailLoadCfg():null;
      if(m && !m._loadErr && m.url && m.key) for(var i=0;i<ps.length;i+=100) await _setaPost(m, ps.slice(i,i+100).map(function(p){ return {pn:p, qty:1}; }));
    }catch(_e){}   // 못 물어도 견적은 그대로 쓴다. 우클릭으로 직접 표시할 수 있다
    _lotBusy=false;
  }
  function _lotRefresh(n){   // 칸에 적는 중인 글이 있으면 기다렸다 그린다
    try{ if(!(_qCart||[]).some(_lotOf)) return; var a=document.activeElement;
      if(a && a.classList && a.classList.contains('qc-in') && a.value!==a.defaultValue){ if((n||0)<100) setTimeout(function(){ _lotRefresh((n||0)+1); }, 600); return; }
      renderQCart(); }catch(_e){}
  }
  function _lotChip(c, i){
    var L=_lotOf(c); if(!L) return '';
    var q=Number(c.qty)||1, t=_lotTier(L, q), has=_lotNum(c.e)||_lotNum(c.buy)||_lotNum(c.sell), ty=_lotTyped.get(c)===q&&(_lotNum(c.e)||_lotNum(c.buy));
    var won=function(x){ return [x.e?('E가 '+_qFmt(x.e)):'', x.buy?('구매가 '+_qFmt(x.buy)):'', x.sell?('판매가 '+_qFmt(x.sell)):''].filter(Boolean).join(' · ')+(x.at?' ('+x.at+' 확인)':''); };
    var tip='LOT품 — 수량마다 가격이 다릅니다.\n'+(L.tiers.length?'확인해 둔 가격\n'+L.tiers.map(function(x){ return (x===t?'▶ ':'')+_lotTxt(x)+' : '+won(x); }).join('\n'):'아직 확인해 둔 가격이 없습니다.')+'\nE가·구매가를 적고 견적을 저장하면 이 수량의 가격으로 등록됩니다. 누르면 수량별 가격을 봅니다.';
    var md=t&&/^\d{4}-\d\d-\d\d$/.test(t.at)?' · '+Number(t.at.slice(5,7))+'/'+Number(t.at.slice(8))+' 확인':'', n=q.toLocaleString()+'개';
    var txt=ty?(n+' 가격 · 저장하면 등록'):t?(_lotTxt(t)+' 가격'+md):has?(n+' 가격'):(n+' 가격 확인 필요');
    return '<div class="qc-lot" role="button" onclick="lotEdit('+i+')" title="'+esc(tip).replace(/"/g,'&quot;')+'"><b>LOT품</b> <span'+(t||has?'':' class="no"')+'>'+txt+'</span></div>';
  }
  // ─ 가격표에 쓰기 ─
  async function _lotRows(mid){
    try{ delete _priceBlobCache[mid]; }catch(_e){}
    var rows=await _priceBlobGet(mid), m=priceMakers.find(function(x){ return x.id===mid; });
    if(rows==null && m && !m.count) rows=[];
    if(!Array.isArray(rows)) throw new Error('가격표를 읽지 못했습니다. 잠시 뒤 다시 해 주세요');
    return rows.filter(function(r){ return r!=null; });
  }
  function _lotMine(rows, spec){   // 이 품번의 LOT품 줄. 없으면 수량범위가 있는 줄(바꿀 후보). 수량 없는 보통 줄은 건드리지 않는다
    var k=_lotKey(spec), a=rows.filter(function(r){ return _lotKey(r.spec)===k && !/차단/.test(String(r.st||'')); }), l=a.filter(_lotIs); return l.length?l:a.filter(function(r){ return !!_lotRange(r.qr); });
  }
  function _lotMid(spec, c){
    var L=_lotOf({spec:spec}); if(L && L.mid) return L.mid;
    var nm=_lotHit[_lotKey(spec)]?'':_qhMakerOf(c||{spec:spec}).name, up=String(nm||'SMC').toUpperCase(), ms=priceMakers||[];
    var m=(nm&&ms.find(function(x){ return x.name===nm; }))||ms.find(function(x){ return String(x.name).toUpperCase().indexOf(up)>=0; }); return m?m.id:'';
  }
  function _lotMake(src, spec, name, t){
    var r=src?JSON.parse(JSON.stringify(src)):Object.assign({ spec:spec, unit:'EA' }, name?{name:name}:{}), x=Object.assign({}, r.extra||{}); delete x[_LOT_SELL]; delete x[_LOT_AT];
    r.st='LOT품'; r.ega=(t&&t.e)||0; if(t&&t.buy) r.buy=t.buy; else delete r.buy; if(t) r.qr=_lotQr(t); else delete r.qr;
    if(t&&t.sell) x[_LOT_SELL]=t.sell; if(t&&t.at) x[_LOT_AT]=t.at; if(Object.keys(x).length) r.extra=x; else delete r.extra; return r;
  }
  async function _lotPut(mid, out){
    await _priceBlobPut(mid, out); var m=priceMakers.find(function(x){ return x.id===mid; });
    if(m){ m.count=out.length; if(out.some(_lotIs)) m.lot=1; else delete m.lot; }
    if(_priceLoadedId===mid) _priceRows=JSON.parse(JSON.stringify(out));
    await _ensurePriceSyncMap(true); try{ _qInvalidateAllIdx(); }catch(_e){}
  }
  async function _lotFlush(){   // 견적을 저장할 때: 직접 적은 E가·구매가를 그 수량의 가격으로 쌓는다. 판매가는 거래처마다 달라 넣지 않는다
    if(_isViewer() || !_fbDbUrl) return; var by={}, done=[];
    _qCart.forEach(function(c){ var L=_lotOf(c), q=Number(c.qty)||1; if(!L || _lotTyped.get(c)!==q || (c.disc&&String(c.disc).trim()) || !(_lotNum(c.e)||_lotNum(c.buy))) return;
      var t=_lotTier(L,q), mid=_lotMid(c.spec,c); if(!mid) return; done.push(c); if(t && t.e===_lotNum(c.e) && t.buy===_lotNum(c.buy)) return; (by[mid]=by[mid]||[]).push(c); });
    try{
      for(var mid in by){ var rows=await _lotRows(mid);
        by[mid].forEach(function(c){ var q=Number(c.qty)||1, mine=_lotMine(rows,c.spec).filter(_lotIs), old=mine.find(function(r){ var g=_lotRange(r.qr); return g&&g.from===q&&g.to===q; }), blank=mine.find(function(r){ return !_lotRange(r.qr); });
          var s=old&&old.extra&&_lotNum(old.extra[_LOT_SELL]), nr=_lotMake(old||mine[0], String(c.spec).trim(), c.name, { from:q, to:q, e:_lotNum(c.e), buy:_lotNum(c.buy), sell:s, at:_lotToday() });
          if(old||blank) rows[rows.indexOf(old||blank)]=nr; else if(mine.length) rows.splice(rows.indexOf(mine[mine.length-1])+1,0,nr); else rows.push(nr); });
        await _lotPut(mid, rows); }
      done.forEach(function(c){ _lotTyped.delete(c); var t=_lotOf(c)&&_lotTier(_lotOf(c),c.qty); if(t) c.lotT=_lotQr(t); }); if(done.length) renderQCart();
    }catch(e){ showInfoModal('LOT품 가격 등록 실패', (e&&e.message||String(e))+'\n\n견적은 저장됩니다. 가격은 견적을 다시 저장하면 등록됩니다.'); }
  }
  // ─ 수량별 가격 창 ─
  var _lotEd=null;
  window.lotEdit=async function(i, spec, mid){
    if(!_guardW()) return; try{ _qcsHide(); }catch(_e){}
    var c=(i!=null&&i>=0)?_qCart[i]:null; if(c && !String(c.spec||'').trim()){ showInfoModal('LOT품','먼저 규격을 적어 주세요.'); return; }
    if(!(priceMakers||[]).length || !_fbDbUrl){ showInfoModal('LOT품','가격표를 불러올 수 없습니다. 팀 동기화 연결을 확인해 주세요.'); return; }
    var st=_lotEd={ c:c, spec:String(c?c.spec:(spec||'')).trim(), mid:mid||'', tiers:[], on:false, busy:true, msg:'' }; _lotRender();
    if(!st.mid){ if(!_qPriceIdx){ try{ await _qBuildPriceIdx(); }catch(_e){} } st.mid=_lotMid(st.spec, c)||priceMakers[0].id; }
    if(_lotEd===st) await _lotLoad();
  };
  async function _lotLoad(){
    var st=_lotEd; if(!st) return; st.busy=true; st.msg=''; _lotRender(); var c=st.c;
    try{
      var mine=st.spec?_lotMine(await _lotRows(st.mid), st.spec):[]; if(_lotEd!==st) return;
      st.on=mine.some(_lotIs)||!!_lotHit[_lotKey(st.spec)]; var mp={}; mine.forEach(function(r){ _lotAdd(mp, r); }); var L=mp[_lotKey(st.spec)]||{tiers:[]};
      st.tiers=L.tiers.map(function(t){ return { q:_lotQr(t), e:t.e||'', buy:t.buy||'', sell:t.sell||'', at:t.at }; });
      if(c && !_lotTier(L, c.qty)) st.tiers.unshift({ q:String(Number(c.qty)||1), e:c.e||'', buy:c.buy||'', sell:'', at:'', now:1, ch:1 });
    }catch(e){ st.msg=e.message||String(e); }
    if(!st.tiers.length) st.tiers.push({q:'',e:'',buy:'',sell:''});
    st.busy=false; if(_lotEd===st){ _lotRender(); var f=document.querySelector('#lotOverlay tbody tr '+(st.tiers[0].now?'td:nth-child(2) input':'input')); if(f) f.focus(); }
  }
  window.lotEdSpec=function(v){ if(!_lotEd) return; _lotEd.spec=String(v||'').trim(); _lotEd.tiers=[]; _lotLoad(); };
  window.lotEdMaker=function(v){ if(!_lotEd) return; _lotEd.mid=v; _lotEd.tiers=[]; _lotLoad(); };
  window.lotEdSet=function(j,k,el){ var t=_lotEd&&_lotEd.tiers[j]; if(!t) return; if(k!=='q') _qNumInput(el); t[k]=el.value; t.ch=1; _lotEd.msg=''; var m=document.querySelector('#lotOverlay .lot-m'); if(m) m.textContent=''; };
  window.lotEdAdd=function(){ if(!_lotEd) return; _lotEd.tiers.push({q:'',e:'',buy:'',sell:''}); _lotRender(); var a=document.querySelectorAll('#lotOverlay .lot-from'); if(a.length) a[a.length-1].focus(); };
  window.lotEdDel=function(j){ if(!_lotEd) return; _lotEd.tiers.splice(j,1); if(!_lotEd.tiers.length) _lotEd.tiers.push({q:'',e:'',buy:'',sell:''}); _lotRender(); };
  window.lotEdClose=function(){ _lotEd=null; var o=document.getElementById('lotOverlay'); if(o) o.style.display='none'; };
  function _lotRender(){
    var st=_lotEd, ov=document.getElementById('lotOverlay'); if(!st) return;
    if(!ov){ ov=document.createElement('div'); ov.id='lotOverlay'; document.body.appendChild(ov); }
    var A=function(v){ return esc(String(v==null?'':v)).replace(/"/g,'&quot;'); }, N=function(v){ var n=_lotNum(v); return n?n.toLocaleString():''; }, Q=function(v){ var g=_lotRange(v); return g?_lotTxt(g).replace('개',''):v; };
    var inp=function(j,k,v,lab,ph){ return '<input class="'+(k==='q'?'lot-from':'')+'" '+(k==='q'?'':'inputmode="numeric" ')+'autocomplete="off" aria-label="'+lab+'" placeholder="'+(ph||'')+'" value="'+A(k==='q'?Q(v):N(v))+'" oninput="lotEdSet('+j+',\''+k+'\',this)">'; };
    ov.innerHTML='<div class="lot-box" role="dialog" aria-label="LOT품 수량별 가격"><div class="lot-h"><b>LOT품 수량별 가격</b><button type="button" onclick="lotEdClose()">닫기</button></div>'
      +'<div class="lot-f"><label>규격 '+(st.c?'<b>'+esc(st.spec)+'</b>':'<input id="lotSpec" autocomplete="off" value="'+A(st.spec)+'" onchange="lotEdSpec(this.value)">')+'</label>'
      +'<label>가격표 <select onchange="lotEdMaker(this.value)"'+(st.busy?' disabled':'')+'>'+priceMakers.map(function(m){ return '<option value="'+A(m.id)+'"'+(m.id===st.mid?' selected':'')+'>'+esc(m.name)+'</option>'; }).join('')+'</select></label></div>'
      +(st.busy?'<div class="lot-wait">잠시만 기다려 주세요…</div>':
        '<table><thead><tr><th>수량</th><th>E가</th><th>구매가</th><th>판매가</th><th>확인일</th><th style="width:34px"></th></tr></thead><tbody>'
        +st.tiers.map(function(t,j){ return '<tr'+(t.now?' class="now"':'')+'><td>'+inp(j,'q',t.q,'수량','예: 1320')+'</td><td>'+inp(j,'e',t.e,'E가')+'</td><td>'+inp(j,'buy',t.buy,'구매가')+'</td><td>'+inp(j,'sell',t.sell,'판매가','마진율 유지')+'</td><td class="to">'+(t.now?'이번 견적':A(t.at))+'</td><td><button type="button" class="x" onclick="lotEdDel('+j+')" aria-label="줄 빼기">×</button></td></tr>'; }).join('')
        +'</tbody></table><button type="button" class="lot-add" onclick="lotEdAdd()">+ 수량 추가</button>'
        +'<div class="lot-n">확인한 수량의 가격만 적으면 됩니다. 가격이 같은 구간을 알면 1000~4999처럼 적어도 됩니다. 가격을 아직 모르면 비워 두고 저장해도 LOT품으로 표시됩니다. 판매가를 적으면 모든 거래처 견적에 들어가고, 비우면 견적의 마진율을 유지합니다.</div>')
      +'<div class="lot-m" role="alert">'+esc(st.msg)+'</div>'
      +'<div class="lot-b">'+(st.on&&!st.busy?'<button type="button" onclick="lotEdSave(true)">LOT품 해제</button>':'')+'<span style="flex:1"></span><button type="button" class="p" onclick="lotEdSave()"'+(st.busy?' disabled':'')+'>저장</button></div></div>';
    ov.style.display='flex';
  }
  window.lotEdSave=async function(off){
    var st=_lotEd; if(!st||st.busy||!_guardW()) return;
    var bad=function(m){ st.msg=m; var e=document.querySelector('#lotOverlay .lot-m'); if(e) e.textContent=m; };
    if(!st.spec) return bad('규격을 적어 주세요.');
    var T=[], err='';
    if(!off) st.tiers.forEach(function(t){ var qs=String(t.q||'').trim(), g=_lotRange(qs), e=_lotNum(t.e), b=_lotNum(t.buy), s=_lotNum(t.sell); if(!e&&!b&&!s&&(!qs||t.now)) return;
      if(!qs) err='수량이 빈 줄이 있습니다.'; else if(!g||(g.to!=null&&g.to<g.from)) err='수량은 1320 또는 1000~4999처럼 적어 주세요.'; else if(!e&&!b&&!s) err=_lotTxt(g)+'의 가격을 적어 주세요.';
      else if(T.some(function(x){ return (g.from===g.to)===(x.from===x.to) && g.from<=(x.to==null?Infinity:x.to) && x.from<=(g.to==null?Infinity:g.to); })) err=_lotTxt(g)+' 수량이 다른 줄과 겹칩니다.';
      if(g) T.push({ from:g.from, to:g.to, e:e, buy:b, sell:s, at:t.ch?_lotToday():t.at }); });
    if(err) return bad(err);
    T.sort(function(a,b){ return a.from-b.from; });
    st.busy=true; _lotRender(); var k=_lotKey(st.spec);
    try{
      var rows=await _lotRows(st.mid), mine=_lotMine(rows, st.spec), out=rows;
      if(off) mine.forEach(function(r){ if(_lotIs(r)){ delete r.st; if(r.extra){ delete r.extra[_LOT_AT]; if(!Object.keys(r.extra).length) delete r.extra; } } });
      else{
        var add=T.length?T.map(function(t){ var src=mine.find(function(r){ var g=_lotRange(r.qr); return g&&g.from===t.from; })||mine[0]; return _lotMake(src, st.spec, st.c&&st.c.name, t); }):[_lotMake(mine[0], st.spec, st.c&&st.c.name, null)];
        var at=mine.length?rows.indexOf(mine[0]):rows.length; out=rows.filter(function(r){ return mine.indexOf(r)<0; }); out.splice.apply(out,[at,0].concat(add));   // mine[0] 앞에는 mine 이 없으니 자리가 그대로다
      }
      if(!off || mine.length) await _lotPut(st.mid, out); saveAll();
      if(off) _lotHit[k]=0; else if(_lotHit[k]===0) delete _lotHit[k]; _lotSaveHit();
      var hit=_qCart.filter(function(c){ return c && _lotKey(c.spec)===k; });
      if(hit.length){ if(!off) _qPushUndo(); hit.forEach(function(c){ var L=_lotOf(c); if(L && _lotTier(L,c.qty)) _lotPrice(c); }); _qCartSave(); renderQCart(); }
      if(document.getElementById('priceResult')) priceRenderResult();
      if(_lotEd===st) lotEdClose();
    }catch(e){ st.busy=false; st.msg='저장하지 못했습니다: '+(e.message||String(e)); if(_lotEd===st) _lotRender(); }
  };
