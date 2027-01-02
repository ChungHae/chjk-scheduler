  // ─── r383: LOT품 — 수량 구간마다 E가·구매가가 다른 품번 ───
  //  저장: 가격표(메이커 blob)의 같은 규격 여러 줄. 상태(st)='LOT품', 수량범위(qr)='1~999' · '1000~'. 엑셀 업로드·다운로드도 같은 칸을 쓴다.
  //  견적: 수량이 다른 구간으로 넘어갈 때만 그 구간의 E가·구매가를 넣고, 판매가는 구간에 적어 둔 값(extra['LOT 판매가'], 01-02), 없으면 마진율을 지켜 다시 계산한다(c.lotT=적용한 구간의 시작 수량).
  //  같은 규격 자동 맞춤(r194/r195)과 거래처 원장 저장에서는 뺀다 — 수량마다 가격이 달라 한 값으로 둘 수 없다.
  function _lotIs(r){ return !!r && /(^|[^A-Z])LOT|로트/i.test(String(r.st||'')); }
  function _lotKey(s){ return String(s==null?'':s).toUpperCase().replace(/\s+/g,''); }
  function _lotNum(v){ var n=Number(String(v==null?'':v).replace(/[^\d.]/g,'')); return n>0?n:null; }
  function _lotRange(qr){   // '1,000~4,999' · '5000~' · '~99' → {from,to}
    var s=String(qr==null?'':qr).replace(/[,\s]/g,''), m=s.match(/^(\d*)\D*[~\-–]\D*(\d*)/); if(!m) m=s.match(/^(\d+)()/); if(!m) return null;
    return { from:Number(m[1])||1, to:m[2]?Number(m[2]):null };
  }
  var _LOT_SELL='LOT 판매가';   // 가격표 엑셀에서도 이 이름의 열로 오간다
  function _lotAdd(map, r, mid){
    var k=_lotKey(r.spec); if(!k) return; var L=map[k]||(map[k]={mid:mid, tiers:[]});
    var e=_lotNum(r.ega), b=_lotNum(r.buy), s=_lotNum(r.extra&&r.extra[_LOT_SELL]), g=_lotRange(r.qr); if(!e && !b && !s) return;
    L.tiers.push({ from:g?g.from:1, to:g?g.to:null, e:e, buy:b, sell:s }); L.tiers.sort(function(x,y){ return x.from-y.from; });
  }
  async function _lotRest(map, done){   // SMC·CDC 는 _buildPriceSyncMap 이 읽는다. 다른 메이커는 LOT품이 있는 가격표만
    var ms=(priceMakers||[]).filter(function(m){ return m.lot && done.indexOf(m)<0; });
    for(var i=0;i<ms.length;i++){ var rows=await _priceBlobGet(ms[i].id); if(Array.isArray(rows)) rows.forEach(function(r){ if(r && r.st!=='차단품' && _lotIs(r)) _lotAdd(map, r, ms[i].id); }); }
  }
  var _lotMap=null;
  function _lotOf(c){ return (_lotMap && c && _lotMap[_lotKey(c.spec)])||null; }
  function _lotTier(L, qty){ var t=null; qty=Number(qty)||1; L.tiers.forEach(function(x){ if(qty>=x.from && (x.to==null||qty<=x.to)) t=x; }); return t; }
  function _lotTxt(t){ return t.from.toLocaleString()+'~'+(t.to!=null?t.to.toLocaleString():'')+'개'; }
  function _lotPrice(c){   // 지금 수량의 구간 가격을 넣는다
    var L=_lotOf(c); if(!L){ if(c) delete c.lotT; return false; }
    var t=_lotTier(L, c.qty); if(!t){ delete c.lotT; return false; }
    if(c.disc!=null && String(c.disc).trim()!=='') return false;
    var oe=_lotNum(c.e), ob=_lotNum(c.buy), os=_lotNum(c.sell);
    var dc=(oe&&ob)?Math.round((1-ob/oe)*1000)/1000:null, mg=(ob&&os)?Math.round((1-ob/os)*1000)/1000:null;
    if(t.e) c.e=t.e;
    var b=t.buy||((t.e&&dc!=null)?_qCalcBuy(t.e, dc):null); if(!t.e && !t.buy) b=ob;
    c.pl=false; c.small=null; delete c.hp;
    if(b!==ob){ c.buy=b; if(os) c.sell=(b&&mg!=null&&mg<1)?_qCalcSell(b, mg):null; }
    if(t.sell) c.sell=t.sell;
    c.lotT=t.from; _qMarkPriceSrc(c); return true;
  }
  function _lotQty(c){ var L=_lotOf(c); if(!L) return; var t=_lotTier(L, c.qty); if((t?t.from:null)!=(c.lotT==null?null:c.lotT)) _lotPrice(c); }   // 구간이 바뀔 때만 — 같은 구간에서 직접 고친 가격은 그대로
  function _lotChip(c, i){
    var L=_lotOf(c); if(!L) return '';
    var t=_lotTier(L, c.qty), no=!t&&L.tiers.length, nx=L.tiers.find(function(x){ return x.from>(Number(c.qty)||1); });
    var won=function(x){ return [x.buy?('구매가 '+_qFmt(x.buy)):(x.e?('E가 '+_qFmt(x.e)):''), x.sell?('판매가 '+_qFmt(x.sell)):''].filter(Boolean).join(' · '); };
    var tip='LOT품 — 수량 구간마다 가격이 다릅니다.\n'+(L.tiers.length?L.tiers.map(function(x){ return (x===t?'▶ ':'')+_lotTxt(x)+' : '+won(x); }).join('\n'):'아직 구간 가격이 없습니다.')+'\n누르면 구간 가격을 고칩니다. 거래처 원장에는 저장하지 않습니다.';
    var txt=t?_lotTxt(t):(L.tiers.length?(nx?('최소 '+nx.from.toLocaleString()+'개부터'):'이 수량의 구간 없음'):'구간 가격 입력');
    return '<div class="qc-lot" role="button" onclick="lotEdit('+i+')" title="'+esc(tip).replace(/"/g,'&quot;')+'"><b>LOT품</b> <span'+(t?'':' class="no"')+'>'+txt+'</span></div>';
  }
  function _lotRefresh(){ try{ if(!(_qCart||[]).some(_lotOf)) return; var a=document.activeElement; if(a && a.classList && a.classList.contains('qc-in')) return; renderQCart(); }catch(_e){} }
  // ─ 구간 가격 창 ─
  var _lotEd=null;
  window.lotEdit=async function(i, spec, mid){
    if(!_guardW()) return; try{ _qcsHide(); }catch(_e){}
    var c=(i!=null&&i>=0)?_qCart[i]:null; if(c && !String(c.spec||'').trim()){ showInfoModal('LOT품','먼저 규격을 적어 주세요.'); return; }
    if(!(priceMakers||[]).length || !_fbDbUrl){ showInfoModal('LOT품','가격표를 불러올 수 없습니다. 팀 동기화 연결을 확인해 주세요.'); return; }
    var st=_lotEd={ c:c, spec:String(c?c.spec:(spec||'')).trim(), mid:mid||'', tiers:[], on:false, busy:true, msg:'' }; _lotRender();
    if(!st.mid && _lotOf(st)) st.mid=_lotOf(st).mid;
    if(!st.mid){
      if(!_qPriceIdx){ try{ await _qBuildPriceIdx(); }catch(_e){} }
      var nm=_qhMakerOf(c||{spec:st.spec}).name, up=String(nm||'SMC').toUpperCase(), ms=priceMakers;
      st.mid=((nm&&ms.find(function(m){ return m.name===nm; }))||ms.find(function(m){ return String(m.name).toUpperCase().indexOf(up)>=0; })||ms[0]).id;
    }
    if(_lotEd===st) await _lotLoad();
  };
  async function _lotRows(mid){
    try{ delete _priceBlobCache[mid]; }catch(_e){}
    var rows=await _priceBlobGet(mid), m=priceMakers.find(function(x){ return x.id===mid; });
    if(rows==null && m && !m.count) rows=[];
    if(!Array.isArray(rows)) throw new Error('가격표를 읽지 못했습니다. 잠시 뒤 다시 해 주세요');
    return rows.filter(function(r){ return r!=null; });
  }
  function _lotMine(rows, spec){ var k=_lotKey(spec); return rows.filter(function(r){ return _lotKey(r.spec)===k && !/차단/.test(String(r.st||'')); }); }
  async function _lotLoad(){
    var st=_lotEd; if(!st) return; st.busy=true; st.msg=''; _lotRender();
    try{
      var mine=st.spec?_lotMine(await _lotRows(st.mid), st.spec):[]; if(_lotEd!==st) return;
      st.on=mine.some(_lotIs); var use=st.on?mine.filter(_lotIs):mine, mp={}; use.forEach(function(r){ _lotAdd(mp, r); });
      var L=mp[_lotKey(st.spec)]; st.tiers=(L?L.tiers:[]).map(function(t){ return { from:t.from, to:t.to, e:t.e||'', buy:t.buy||'', sell:t.sell||'' }; });
      if(!st.tiers.length && st.c && (_lotNum(st.c.e)||_lotNum(st.c.buy))) st.tiers=[{ from:'', e:st.c.e||'', buy:st.c.buy||'', sell:'' }];
    }catch(e){ st.msg=e.message||String(e); }
    while(st.tiers.length<3) st.tiers.push({from:'',e:'',buy:''});
    st.busy=false; if(_lotEd===st) _lotRender();
  }
  window.lotEdSpec=function(v){ if(!_lotEd) return; _lotEd.spec=String(v||'').trim(); _lotEd.tiers=[]; _lotLoad(); };
  window.lotEdMaker=function(v){ if(!_lotEd) return; _lotEd.mid=v; _lotEd.tiers=[]; _lotLoad(); };
  window.lotEdSet=function(j,k,el){ var t=_lotEd&&_lotEd.tiers[j]; if(!t) return; _qNumInput(el); t[k]=el.value; _lotEd.msg=''; var m=document.querySelector('#lotOverlay .lot-m'); if(m) m.textContent=''; if(k==='from') _lotEnds(); };
  window.lotEdAdd=function(){ if(!_lotEd) return; _lotEd.tiers.push({from:'',e:'',buy:''}); _lotRender(); var a=document.querySelectorAll('#lotOverlay .lot-from'); if(a.length) a[a.length-1].focus(); };
  window.lotEdDel=function(j){ if(!_lotEd) return; _lotEd.tiers.splice(j,1); if(!_lotEd.tiers.length) _lotEd.tiers.push({from:'',e:'',buy:''}); _lotRender(); };
  window.lotEdClose=function(){ _lotEd=null; var o=document.getElementById('lotOverlay'); if(o) o.style.display='none'; };
  function _lotNext(t){ var f=_lotNum(t.from), n=null; _lotEd.tiers.forEach(function(x){ var y=_lotNum(x.from); if(f && y>f && (n==null||y<n)) n=y; }); return n; }
  function _lotEnds(){ (_lotEd?_lotEd.tiers:[]).forEach(function(t,j){ var s=document.getElementById('lotTo'+j), n=_lotNext(t); if(s) s.textContent=!_lotNum(t.from)?'':(n?(n-1).toLocaleString():'그 이상'); }); }
  function _lotRender(){
    var st=_lotEd, ov=document.getElementById('lotOverlay'); if(!st) return;
    if(!ov){ ov=document.createElement('div'); ov.id='lotOverlay'; document.body.appendChild(ov); }
    var A=function(v){ return esc(String(v==null?'':v)).replace(/"/g,'&quot;'); }, N=function(v){ var n=_lotNum(v); return n?n.toLocaleString():''; };
    var inp=function(j,k,v,lab,ph){ return '<input class="'+(k==='from'?'lot-from':'')+'" inputmode="numeric" autocomplete="off" aria-label="'+lab+'" placeholder="'+(ph||'')+'" value="'+N(v)+'" oninput="lotEdSet('+j+',\''+k+'\',this)">'; };
    ov.innerHTML='<div class="lot-box" role="dialog" aria-label="LOT품 구간 가격"><div class="lot-h"><b>LOT품 구간 가격</b><button type="button" onclick="lotEdClose()">닫기</button></div>'
      +'<div class="lot-f"><label>규격 '+(st.c?'<b>'+esc(st.spec)+'</b>':'<input id="lotSpec" autocomplete="off" value="'+A(st.spec)+'" onchange="lotEdSpec(this.value)">')+'</label>'
      +'<label>가격표 <select onchange="lotEdMaker(this.value)"'+(st.busy?' disabled':'')+'>'+priceMakers.map(function(m){ return '<option value="'+A(m.id)+'"'+(m.id===st.mid?' selected':'')+'>'+esc(m.name)+'</option>'; }).join('')+'</select></label></div>'
      +(st.busy?'<div class="lot-wait">잠시만 기다려 주세요…</div>':
        '<table><thead><tr><th>시작 수량</th><th>끝 수량</th><th>E가</th><th>구매가</th><th>판매가</th><th style="width:34px"></th></tr></thead><tbody>'
        +st.tiers.map(function(t,j){ return '<tr><td>'+inp(j,'from',t.from,'시작 수량')+'</td><td class="to" id="lotTo'+j+'"></td><td>'+inp(j,'e',t.e,'E가')+'</td><td>'+inp(j,'buy',t.buy,'구매가')+'</td><td>'+inp(j,'sell',t.sell,'판매가',t.sell?'':'마진율 유지')+'</td><td><button type="button" class="x" onclick="lotEdDel('+j+')" aria-label="구간 빼기">×</button></td></tr>'; }).join('')
        +'</tbody></table><button type="button" class="lot-add" onclick="lotEdAdd()">+ 구간 추가</button>'
        +'<div class="lot-n">끝 수량은 다음 구간 바로 앞까지로 정해집니다. 구매가를 비우면 E가에 견적의 DC율을 적용합니다. 판매가를 적으면 모든 거래처에 그 값이 들어가고, 비우면 견적의 마진율을 지켜 다시 계산합니다. 가격을 아직 모르면 비워 두고 저장해도 LOT품으로 표시됩니다.</div>')
      +'<div class="lot-m" role="alert">'+esc(st.msg)+'</div>'
      +'<div class="lot-b">'+(st.on&&!st.busy?'<button type="button" onclick="lotEdSave(true)">LOT품 해제</button>':'')+'<span style="flex:1"></span><button type="button" class="p" onclick="lotEdSave()"'+(st.busy?' disabled':'')+'>저장</button></div></div>';
    ov.style.display='flex'; _lotEnds();
  }
  function _lotSell(r, v){ var x=Object.assign({}, r.extra||{}); delete x[_LOT_SELL]; if(v) x[_LOT_SELL]=v; if(Object.keys(x).length) r.extra=x; else delete r.extra; }
  window.lotEdSave=async function(off){
    var st=_lotEd; if(!st||st.busy||!_guardW()) return;
    var bad=function(m){ st.msg=m; var e=document.querySelector('#lotOverlay .lot-m'); if(e) e.textContent=m; };
    if(!st.spec) return bad('규격을 적어 주세요.');
    var T=[], err='', seen={};
    if(!off) st.tiers.forEach(function(t){ var f=_lotNum(t.from), e=_lotNum(t.e), b=_lotNum(t.buy), s=_lotNum(t.sell); if(!f&&!e&&!b&&!s) return;
      if(!f) err='시작 수량이 빈 구간이 있습니다.'; else if(!e&&!b&&!s) err=f.toLocaleString()+'개 구간의 가격을 적어 주세요.'; else if(f!==Math.floor(f)) err='시작 수량은 정수로 적어 주세요.'; else if(seen[f]) err='시작 수량 '+f.toLocaleString()+'개가 두 번 있습니다.';
      seen[f]=1; T.push({from:f,e:e,buy:b,sell:s}); });
    if(err) return bad(err);
    T.sort(function(a,b){ return a.from-b.from; });
    st.busy=true; _lotRender();
    try{
      var rows=await _lotRows(st.mid), mine=_lotMine(rows, st.spec), out, m=priceMakers.find(function(x){ return x.id===st.mid; });
      if(off){ mine.forEach(function(r){ if(_lotIs(r)) delete r.st; }); out=rows; }
      else{
        var own=function(f){ var src=mine.find(function(r){ var g=_lotRange(r.qr); return (g?g.from:1)===f; })||mine[0]; var b=src?JSON.parse(JSON.stringify(src)):Object.assign({ spec:st.spec, unit:'EA' }, (st.c&&st.c.name)?{name:st.c.name}:{}); delete b.qr; b.st='LOT품'; return b; };
        var add=T.length?T.map(function(t,j){ var r=own(t.from); r.ega=t.e||0; if(t.buy) r.buy=t.buy; else delete r.buy; _lotSell(r, t.sell); r.qr=t.from+'~'+(T[j+1]?T[j+1].from-1:''); return r; }):[Object.assign(own(1),{ega:0})];
        if(!T.length){ delete add[0].buy; _lotSell(add[0], null); }
        var at=mine.length?rows.indexOf(mine[0]):rows.length; out=rows.filter(function(r){ return mine.indexOf(r)<0; });
        at=rows.slice(0,at).filter(function(r){ return mine.indexOf(r)<0; }).length; out.splice.apply(out,[at,0].concat(add));
      }
      await _priceBlobPut(st.mid, out);
      if(m){ m.count=out.length; if(out.some(_lotIs)) m.lot=1; else delete m.lot; } saveAll();
      if(_priceLoadedId===st.mid){ _priceRows=JSON.parse(JSON.stringify(out)); }
      await _ensurePriceSyncMap(true); try{ _qInvalidateAllIdx(); }catch(_e){}
      var hit=_qCart.filter(function(c){ return c && _lotKey(c.spec)===_lotKey(st.spec); });
      if(hit.length){ if(!off) _qPushUndo(); hit.forEach(function(c){ _lotPrice(c); }); _qCartSave(); renderQCart(); }
      if(document.getElementById('priceResult')) priceRenderResult();
      if(_lotEd===st) lotEdClose();
    }catch(e){ st.busy=false; st.msg='저장하지 못했습니다: '+(e.message||String(e)); if(_lotEd===st) _lotRender(); }
  };
