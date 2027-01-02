  /* r397 */ // ── NITTA MOORE · TPC 제품 조회: 사내 가격표(가격 확인과 같은 자료)에서 찾는다. 재고는 발주처에서 못 받으므로 보여 주지 않는다.
  var _mkCard=@@CARD@@;
  var _mk={nt:{q:'',res:null}, tpc:{q:'',res:null}, v:'nt', busy:false, seq:0};
  function _mkKey(s){ return String(s||'').toLowerCase().replace(/[×*]/g,'x').replace(/[\s\-_.]/g,''); }
  function _mkSpecTxt(v, pn){
    var s=String(pn||'').trim().toUpperCase().replace(/(\d)\s*[X*]\s*(?=\d)/g,'$1×'), nm=_qsmMk(s, v==='nt'?'NITTA':'TPC'); if(!nm) return null;
    var z=[];
    if(v==='nt'&&!/매니폴드|부속|공구|커터|릴$/.test(nm.name)){ var c=_mkCard('NITTA', s.replace(/\s+/g,'-'), nm.name), mm=function(x){ return String(x).replace('φ','')+(/"$/.test(x)?'':'mm'); };
      if(c.kind==='튜브'){ if(c.a) z.push('외경 '+mm(c.a)+(c.id?' × 내경 '+mm(c.id):'')); }
      else { if(c.a) z.push('튜브 '+c.a+(c.b&&c.b!==c.a?' ↔ '+c.b:'')); if(c.sz) z.push('나사 '+(c.th==='M'?'':(c.th==='R'&&/암나사/.test(c.shape||'')?'Rc':(c.th||'')))+c.sz); if(c.ctl) z.push(c.ctl); } }
    return {name:nm.name, size:z.join(' · '), use:nm.use||''};
  }
  async function _mkFind(v, q){
    var mks=(priceMakers||[]).filter(function(m){ return _poVDef(v)[3].test(String(m.name||'').toUpperCase()); });
    if(!mks.length) return {none:true, groups:[]};
    var bl=await _qConc(mks.map(function(m){ return m.id; }), _priceBlobGet, 6), all=[], bad=0;
    mks.forEach(function(m,i){ if(!Array.isArray(bl[i])){ bad++; return; } bl[i].forEach(function(r){ if(r&&r.spec) all.push({r:r, k:_mkKey(r.spec), mk:m.name}); }); });
    if(bad) return {err:true, groups:[]};
    var mn=function(x){ return parseInt(String(x||'').split('~')[0].replace(/[^0-9]/g,''),10)||0; };
    return {n:all.length, groups:String(q).split(/[,\n]+/).map(function(x){ return x.trim(); }).filter(function(x){ return _mkKey(x); }).map(function(w){
      var k=_mkKey(w), rk=function(x){ return x.k===k?0:x.k.indexOf(k)===0?1:2; };
      var L=all.filter(function(x){ return x.k.indexOf(k)>=0; }).sort(function(a,b){ return rk(a)-rk(b)||(a.r.spec<b.r.spec?-1:a.r.spec>b.r.spec?1:mn(a.r.qr)-mn(b.r.qr)); });
      return {w:w, tot:L.length, rows:L.slice(0,100)};
    })};
  }
  window.renderMkPage=function(v){
    var box=document.getElementById('pageMkr'); if(!box) return; if(v) _mk.v=v; v=_mk.v; var S=_mk[v];
    box.innerHTML='<div class="po-wrap"><div class="cdc-head"><nav class="sub-nav cdc-subnav"><button class="sub-tab active">가격·규격</button></nav><div class="po-toolbar"><span class="po-lb">가격·규격</span><span class="po-div"></span>'
      +'<input class="po-flat" id="mkQ" placeholder="'+(v==='nt'?'품번 (예: U2-4-8x5)':'품번 (예: DV3120)')+' · 여러 개는 쉼표로" value="'+_poA(S.q)+'" onkeydown="if(event.key===\'Enter\') mkSearch()" autocomplete="off"><button class="btn btn-primary po-tbtn" onclick="mkSearch()">조회</button><span class="po-cnt" id="mkMsg"></span><span style="flex:1"></span>'
      +(v==='nt'?'<button class="btn po-tbtn" onclick="ntGo(\'on\')">보안접속 켜기</button><button class="btn po-tbtn" onclick="ntGo(\'off\')">보안접속 끄기</button><button class="btn po-tbtn" onclick="ntSetup()">이 PC 준비</button>'+(_isAdmin()?'<button class="btn po-tbtn" onclick="ntOpenCfg()">닛다 설정</button>':''):'')
      +'</div></div><div class="po-sec" style="margin-top:24px"><div class="po-tw" id="mkBody"></div></div></div>';
    _mkPaint();
  };
  function _mkPaint(){
    var b=document.getElementById('mkBody'), v=_mk.v, S=_mk[v], R=S.res, nm=_poVName(v); if(!b) return;
    var note=v==='nt'?'사내 닛다 가격표에서 찾습니다. 재고는 닛다 사이트와 아직 연결되지 않아 나오지 않습니다.':'사내 TPC 가격표에서 찾습니다. 재고는 TPC 발주 프로그램에서 확인해 주세요.';
    var H=['품번','종류 · 규격','대리점가 (E가)','매입가','단위','수량범위','박스 단위','상태'], msg='', rows='';
    var emp=function(t){ return '<tr><td colspan="'+H.length+'" class="po-emp">'+t+'</td></tr>'; }, nf=function(x){ return x==null||x===''||isNaN(Number(x))?'':Math.round(Number(x)).toLocaleString('ko-KR'); };
    if(_mk.busy) rows=emp('가격표를 찾는 중입니다…');
    else if(!R) rows=emp('품번을 넣고 [조회]를 눌러 주세요. 일부만 넣어도 찾습니다.');
    else if(R.err) rows=emp('<b style="color:#dc2626">가격표를 불러오지 못했습니다. 없는 품번이라는 뜻이 아닙니다.</b> 잠시 후 다시 조회해 주세요.');
    else if(R.none) rows=emp('등록된 '+esc(nm)+' 가격표가 없습니다. 견적의 [가격 확인]에서 '+esc(nm)+' 단가표를 먼저 올려 주세요.');
    else { var tot=0; rows=R.groups.map(function(g){ tot+=g.tot;
        var sp=function(p){ var o=_mkSpecTxt(v,p); return o?esc(o.name)+(o.size?'<div class="cdc-spec">'+esc(o.size)+'</div>':''):''; };
        if(!g.tot) return '<tr><td class="cdc-pn">'+esc(g.w)+'</td><td>'+sp(g.w)+'</td><td colspan="5"></td><td class="c"><span class="cdc-no">가격표에 없는 품번</span></td></tr>';
        return g.rows.map(function(x){ var r=x.r, p=_qPriceVals(r, x.mk), bx=String(r.box==null?'':r.box).trim(); if(/^0(\s*pcs)?$/i.test(bx)) bx='';
          return '<tr><td class="cdc-pn">'+esc(r.spec)+'</td><td>'+(sp(r.spec)||esc(r.name||''))+'</td><td class="r">'+(p.blocked?'':nf(p.e))+'</td><td class="r"><b>'+(p.blocked?'':nf(p.buy))+'</b></td><td class="c">'+esc(r.unit||'')+'</td><td class="c">'+esc(r.qr||'')+'</td><td class="r">'+(bx&&!isNaN(Number(bx))?nf(bx):esc(bx))+'</td><td class="c">'+(p.blocked?'<span class="cdc-no">'+esc(r.st)+'</span>':esc(r.st||''))+'</td></tr>'; }).join('')
          +(g.tot>g.rows.length?'<tr><td colspan="'+H.length+'" class="cdc-dim" style="text-align:center">'+esc(g.w)+' — '+nf(g.tot)+'줄 중 100줄만 보입니다. 품번을 더 길게 넣어 주세요.</td></tr>':'');
      }).join('')||emp('품번을 넣어 주세요.'); msg=nf(tot)+'줄'; }
    b.innerHTML='<table class="po-tbl cdc-tbl" id="mkTbl"><thead><tr>'+H.map(function(h){ return '<th>'+h+'</th>'; }).join('')+'</tr></thead><tbody>'+rows+'</tbody></table><div class="cdc-help">'+note+'</div>';
    var m=document.getElementById('mkMsg'); if(m) m.textContent=msg;
  }
  window.mkSearch=async function(){
    var v=_mk.v, S=_mk[v], el=document.getElementById('mkQ'); S.q=(el&&el.value||'').trim(); var my=++_mk.seq;
    if(!_mkKey(S.q)){ S.res=null; _mk.busy=false; _mkPaint(); return; }
    _mk.busy=true; _mkPaint(); var R; try{ R=await _mkFind(v,S.q); }catch(_e){ R={err:true,groups:[]}; }
    if(my!==_mk.seq) return; S.res=R; _mk.busy=false; _mkPaint();
  };
  (function(){ if(document.getElementById('mkrCss')) return; var c=document.getElementById('cdcCss'), st=document.createElement('style'); st.id='mkrCss';
    st.textContent=(c?c.textContent.split('#pageCdc').join('#pageMkr'):'')+'\n#pageMkr .po-toolbar input#mkQ{ width:300px; } #pageMkr .cdc-spec{ font-size:12px; color:#6b7280; margin-top:2px; } @media (max-width:900px){ #pageMkr .po-toolbar input#mkQ{ width:200px; } }';
    document.head.appendChild(st); })();
