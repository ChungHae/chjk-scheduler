  // ─── r361: 대체 제안 — 재고 없는 SMC 품번의 대체 후보를 한국SMC 에서 찾아 사양을 비교하고, 고객에게 따로 보내거나 견적에 넣는다 ───
  //  Worker v13: /smc/alt(후보·수량 기준 재고) · /smc/spec(품번 사양, 품번당 2~4초라 나눠 받는다). 사양은 바뀌지 않으므로 이 PC 에 모아 둔다.
  //  고객 자료(PDF·메일)에는 가격을 넣지 않는다(사용자 12-29: 납기와 스펙 비교가 중요).
  //  저장 = altSugg(r262 변경 제안 이력) 항목의 prop. 그림은 크기 때문에 저장하지 않는다. 재고는 열 때마다 새로 조회.
  var _AP_MAX=4, _AP_MAN=['소비전력','최고사용압력','유량 (Cv)','치수 (mm)','질량'], _apSeq=0;
  function _apNew(orig,qty){ return { orig:orig||'', qty:qty||1, row:null, vn:'', mgr:'', st:{}, list:[], add:[], picks:[], rec:'', eta:{}, vd:{}, hide:{}, img:{}, man:_AP_MAN.map(function(k){ return {k:k,v:{}}; }), why:'', note:'', parts:'', sent:[], at:0, busy:'', err:'', all:false, from:'' }; }
  var _ap=_apNew('',1), _apMem={}, _apSpec=null;
  function _apSpecs(){ if(!_apSpec){ try{ _apSpec=JSON.parse(localStorage.getItem('smc_spec_cache')||'{}')||{}; }catch(_e){ _apSpec={}; } } return _apSpec; }
  function _apSpecPut(o){ var s=_apSpecs(); Object.keys(o).forEach(function(k){ if(o[k]&&o[k].length) s[k]=o[k]; }); try{ localStorage.setItem('smc_spec_cache', JSON.stringify(s)); }catch(_e){ try{ localStorage.removeItem('smc_spec_cache'); }catch(_e2){} } }
  function _apPn(s){ return String(s||'').trim().toUpperCase(); }
  function _apOkPn(p){ return p.length>=3 && p.length<=60 && /^[A-Z0-9][A-Z0-9 .,_\/+()*=#-]*$/.test(p) && /\d/.test(p); }
  function _apT(t){ var d=new Date(t), p=function(n){ return String(n).padStart(2,'0'); }; return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes()); }
  // ── 사양 비교 ──
  function _apN(s){ return String(s==null?'':s).replace(/[～∼〜]/g,'~').replace(/；/g,';').replace(/\s+/g,'').toLowerCase(); }
  function _apNil(s){ return /^(|-|—|표준|표준\(.*\)|.*없음)$/.test(String(s||'').trim()); }
  function _apSub(d){ var a=String(d||'').split(/[;,]\s*(?=[^:;,]+:)/).map(function(x){ var i=x.indexOf(':'); return i>0?[x.slice(0,i).trim(), x.slice(i+1).trim()]:null; }); return (a.length>1 && a.every(Boolean))?a:null; }
  function _apVal(c){ if(!c) return '—'; return (_apN(c[2])===_apN(c[0])||c[2]===''||/^\d$/.test(c[2]))?c[1]:c[2]; }
  function _apRows(orig, pns){   // → [{k, v:[원품,…], d:[false,…]}]  d = 원품과 다름
    var S=_apSpecs(), all=[orig].concat(pns), keys=[], out=[];
    all.forEach(function(p){ (S[p]||[]).forEach(function(c){ if(keys.indexOf(c[0])<0) keys.push(c[0]); }); });
    keys.forEach(function(k){
      var cs=all.map(function(p){ return (S[p]||[]).find(function(c){ return c[0]===k; })||null; }), o=cs[0];
      var have=cs.filter(Boolean), subs=have.map(function(c){ return _apSub(c[2]); }), n=subs[0]?subs[0].length:0, rs=[];
      if(n && subs.every(function(x){ return x&&x.length===n; })){
        for(var i=0;i<n;i++) (function(i){ rs.push({ k:subs[0][i][0], v:cs.map(function(c){ return c?_apSub(c[2])[i][1]:'—'; }) }); })(i);
      } else rs.push({ k:k, v:cs.map(_apVal) });
      rs.forEach(function(r){ r.d=r.v.map(function(v,i){ if(!i) return false; if(!S[all[i]]) return false; if(!o||!cs[i]) return !_apNil(o?r.v[0]:v); return _apN(v)!==_apN(r.v[0]); }); });
      cs.forEach(function(c,i){   // 설명은 같은데 모델번호가 다르면 숨기지 않고 번호로 보여 준다
        if(!i||!c||!o||c[1]===o[1]||rs.some(function(r){ return r.d[i]; })) return;
        rs[0].d[i]=true; rs[0].v[i]+=' ['+c[1]+']'; if(!/\[.*\]$/.test(rs[0].v[0])) rs[0].v[0]+=' ['+o[1]+']'; });
      rs.forEach(function(r){ if(r.d.some(Boolean) || !r.v.every(_apNil)) out.push(r); });
    });
    return out;
  }
  // 재질·전압·작동 방식처럼 바꾸기 어려운 항목이 다르면 뒤로 보낸다 (순서만 정하고, 고르는 것은 사람)
  function _apHard(k){ return /재질|전압|코일|유체|밸브\s?형식|전환\s?방식|작동|동작|압력범위|설정압력|튜브내경|스트로크|출력/.test(k) && !/서지/.test(k); }
  function _apDiff(p){ var r=_apRows(_apPn(_ap.orig),[p]).filter(function(x){ return x.d[1]; }); return { rows:r, w:r.reduce(function(a,x){ return a+(_apHard(x.k)?10:1); },0) }; }
  function _apHas(p){ return !!_apSpecs()[p]; }
  function _apShown(){
    var o=_apPn(_ap.orig), hs=_apHas(o), L=_ap.list.filter(function(p){ var s=_ap.st[p]; return _ap.all || _ap.picks.indexOf(p)>=0 || _ap.add.indexOf(p)>=0 || (s&&s.stock==='여유'); });
    var R=L.map(function(p,i){ var d=(hs&&_apHas(p))?_apDiff(p):null, s=_ap.st[p]||{}; return { p:p, d:d, s:s, o:[s.stock==='여유'?0:1, d?d.w:9999, i] }; });
    return R.sort(function(a,b){ return a.o[0]-b.o[0]||a.o[1]-b.o[1]||a.o[2]-b.o[2]; });
  }
  function _apEtaOf(p){ if(_ap.eta[p]!=null) return _ap.eta[p]; var s=_ap.st[p]; return (s&&s.check==='정품번')?(_SETA_TXT[s.stock]||''):''; }
  function _apStk(p){ var s=_ap.st[p]; return (!s)?'조회 전':(s.check!=='정품번'?(s.check||'확인 안 됨'):(s.stock||'표시 없음')); }
  // ── 조회 ──
  async function _apPost(path, body){
    var m=await _mailLoadCfg(); if(!m || m._loadErr || !m.url || !m.key) throw new Error('서버 연결 설정이 필요합니다 (견적 > 다운로드 > 메일 설정)');
    var r=await fetch(_mailUrl(m,path), {method:'POST', headers:{'Content-Type':'application/json','X-Mail-Key':m.key}, body:JSON.stringify(body)});
    var j=null; try{ j=await r.json(); }catch(_e){}
    if(r.status===404) throw new Error('서버가 옛 버전입니다. Cloudflare 의 메일 Worker(chjk-mail) 코드를 mail/worker.js(v13)로 바꿔 주세요');
    if(!j || !j.ok) throw new Error((j&&j.error)||('서버 응답 이상 (HTTP '+r.status+')')); return j;
  }
  async function _apFetch(find){
    var A=_ap, o=_apPn(A.orig), seq=++_apSeq, live=function(){ return seq===_apSeq && _ap===A; }; if(!_apOkPn(o)){ A.err='원품 품번을 적어 주세요.'; _apPaint(); return false; }
    A.orig=o; A.err=''; A.busy=find?'재고 있는 비슷한 품번을 찾는 중…':'재고 조회 중…'; _apPaint();
    try{
      var add=A.add.concat(A.picks, find?[]:A.list).filter(function(p,i,a){ return p!==o && a.indexOf(p)===i; });
      if(!find && add.length>20) add=A.picks.concat(A.add,add).filter(function(p,i,a){ return a.indexOf(p)===i; }).slice(0,20);
      var j=await _apPost('/smc/alt',{pn:o,qty:A.qty,add:add.slice(0,20),find:!!find}); if(!live()) return false;
      if(find){ A.st={}; A.list=[]; } j.items.forEach(function(x){ A.st[x.pn]=x; if(x.pn!==o && A.list.indexOf(x.pn)<0) A.list.push(x.pn); }); A.at=Date.now();
      if(!A.why) A.why=(A.st[o]&&A.st[o].stock==='부족')?'재고 부족 · 납기 단축':'재고 없음 · 납기 단축';
      var need=[o].concat(A.picks,A.list.filter(function(p){ return A.st[p].stock==='여유'; }),A.list).filter(function(p,i,a){ return a.indexOf(p)===i && !_apHas(p) && A.st[p] && (p===o||A.st[p].check==='정품번'||A.st[p].old); }), n=need.length;
      for(var i=0;i<n;i+=8){ A.busy='사양 비교 중… '+i+'/'+n; _apPaint(); var s=await _apPost('/smc/spec',{pns:need.slice(i,i+8)}); _apSpecPut(s.spec); if(!live()) return false; }
      A.busy=''; _apPaint(); return true;
    }catch(e){ if(live()){ A.busy=''; A.err=String(e&&e.message||e); _apPaint(); } return false; }
  }
  // ── 열기 ──
  function _apOpen(orig, qty, row){
    var k=_qNorm(orig), old=_apMem[k]; if(_ap.orig) _apMem[_qNorm(_ap.orig)]=_ap;
    if(old) _ap=old; else { _ap=_apNew(_apPn(orig),qty); var h=_qAltOf(orig).filter(function(x){ return x.prop; }).slice(-1)[0]; if(h) _apLoadProp(h); }
    if(qty) _ap.qty=qty; if(row) _ap.row=row; var c=row||(_qCart||[])[0]||{}; if(!_ap.vn) _ap.vn=(typeof _qVName==='function'&&_qVName(_qCurId))||c.vname||'';
    var mg=document.getElementById('qManager'); if(!_ap.mgr && mg && !mg.disabled) _ap.mgr=String(mg.value||'').trim();
    qSetSubTab('alt'); if(!_ap.at || Date.now()-_ap.at>600000 || (row&&old)) _apFetch(!_ap.list.length||!_ap.at);
  }
  function _apLoadProp(h){ var p=JSON.parse(JSON.stringify(h.prop)); ['picks','rec','vd','hide','man','note','parts','sent'].forEach(function(k){ if(p[k]!=null) _ap[k]=p[k]; }); _ap.add=_ap.picks.slice(); _ap.why=h.reason||''; _ap.from=_qAltDate(h.at)+(h.by?' '+h.by:''); }
  window.qAltFind=function(i){ var c=_qCart[i]; if(!c || !String(c.spec||'').trim()) return; _apOpen(c.spec, Math.max(1,Math.ceil(Number(c.qty)||1)), c); };
  window.apOpenSaved=function(v){ if(!v) return; var h=_qAltOf(v).filter(function(x){ return x.prop; }).slice(-1)[0]; if(h) _apOpen(h.orig, (h.prop&&h.prop.qty)||1, null); };
  window.apSearch=function(){ var p=_apPn((document.getElementById('apPn')||{}).value), q=Math.max(1,Math.ceil(Number((document.getElementById('apQty')||{}).value)||1)); if(!p){ document.getElementById('apPn').focus(); return; }
    if(_qNorm(p)!==_qNorm(_ap.orig)) _apOpen(p,q,null); else { _ap.qty=q; _apFetch(true); } };
  window.apKey=function(e){ if(e.key==='Enter'){ e.preventDefault(); apSearch(); } };
  window.apAdd=function(){ var el=document.getElementById('apAddPn'), L=String(el&&el.value||'').split(/[\n,;]+/).map(_apPn).filter(function(p){ return p && p!==_apPn(_ap.orig); }), bad=L.filter(function(p){ return !_apOkPn(p); }); if(!L.length) return; if(bad.length){ showInfoModal('품번 추가','품번을 확인해 주세요: '+bad.join(', ')); return; }
    L.forEach(function(p){ if(_ap.add.indexOf(p)<0) _ap.add.push(p); }); _apFetch(false); };
  window.apPick=function(p,on){ var a=_ap.picks, i=a.indexOf(p); if(on && i<0){ if(a.length>=_AP_MAX){ showInfoModal('대체 제안','한 번에 '+_AP_MAX+'개까지 비교할 수 있습니다.'); _apPaint(); return; } a.push(p); } else if(!on && i>=0) a.splice(i,1); if(a.indexOf(_ap.rec)<0) _ap.rec=a[0]||''; _apPaint(); };
  window.apRec=function(p){ _ap.rec=p; _apPaint(); };
  window.apAll=function(on){ _ap.all=!!on; _apPaint(); };
  window.apSet=function(k,v){ _ap[k]=v; };
  window.apCell=function(k,p,v){ _ap[k][p]=v; };
  window.apMan=function(i,p,v){ if(p===null) _ap.man[i].k=v; else _ap.man[i].v[p]=v; };
  window.apHide=function(k){ if(_ap.hide[k]) delete _ap.hide[k]; else _ap.hide[k]=1; _apPaint(); };
  window.apManAdd=function(){ _ap.man.push({k:'',v:{}}); _apPaint(); };
  window.apImg=function(inp,p){ var f=inp.files&&inp.files[0]; if(f) _apImgPut(f,p); };
  window.apImgDel=function(p){ delete _ap.img[p]; _apPaint(); };
  window.apPaste=function(e,p){ var it=[].slice.call((e.clipboardData&&e.clipboardData.items)||[]).find(function(x){ return /^image\//.test(x.type); }); if(!it) return; e.preventDefault(); _apImgPut(it.getAsFile(),p); };
  function _apImgPut(f,p){ var A=_ap, u=URL.createObjectURL(f), im=new Image(); im.onload=function(){ var k=Math.min(1,360/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.max(1,Math.round(im.width*k)); c.height=Math.max(1,Math.round(im.height*k)); var x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,0,0,c.width,c.height); A.img[p]=c.toDataURL('image/jpeg',.85); URL.revokeObjectURL(u); _apPaint(); }; im.onerror=function(){ URL.revokeObjectURL(u); showInfoModal('외형 그림','그림 파일을 읽지 못했습니다.'); }; im.src=u; }
  // ── 저장 ──
  function _apParts(){ return String(_ap.parts||'').split(/\n+/).map(function(l){ l=l.trim(); if(!l) return null; var m=l.match(/^(.*?)(?:\s*[x×*,\t]\s*|\s+)(\d+)\s*(?:개|ea)?$/i); return m&&m[1].trim()?{spec:m[1].trim(),qty:Number(m[2])}:{spec:l,qty:_ap.qty}; }).filter(Boolean); }
  function _apSave(){
    var alt=[_ap.rec].concat(_ap.picks.filter(function(p){ return p!==_ap.rec; })).join(' OR ');
    _qAltRemember(_ap.orig, alt, _ap.why); var h=_qAltOf(_ap.orig).slice(-1)[0];
    h.prop=JSON.parse(JSON.stringify({ qty:_ap.qty, picks:_ap.picks, rec:_ap.rec, vd:_ap.vd, hide:_ap.hide, man:_ap.man.filter(function(r){ return r.k && Object.keys(r.v).some(function(x){ return String(r.v[x]||'').trim(); }); }), note:_ap.note, parts:_ap.parts, sent:(_ap.sent||[]).slice(-10) }));
    saveAll();
  }
  function _apReady(){ if(_ap.busy){ showInfoModal('대체 제안','조회가 끝난 뒤 다시 눌러 주세요.'); return false; } if(!_ap.picks.length||!_ap.rec){ showInfoModal('대체 제안','제안할 품번을 먼저 골라 주세요.'); return false; }
    var miss=[_apPn(_ap.orig)].concat(_ap.picks).filter(function(p){ return !_apHas(p); }); if(miss.length){ showInfoModal('대체 제안','사양을 확인하지 못한 품번이 있습니다: '+miss.join(', ')+'\n품번을 확인하거나 다시 조회해 주세요.'); return false; } return true; }
  window.apSaveBtn=function(){ if(!_guardW() || !_apReady()) return; _apSave(); _apPaint(); _mtToast('대체 제안을 저장했습니다'); };
  // 10분이 지난 재고로 나가지 않게 다시 조회. 추천품 재고가 여유가 아니면 물어본다
  async function _apFresh(next){
    if(Date.now()-_ap.at>600000 && !(await _apFetch(false))) return;
    var s=_ap.st[_ap.rec]; if(s && s.stock==='여유' && s.check==='정품번'){ next(); return; }
    showConfirmModal('추천품 재고 확인', _ap.rec+' 의 재고가 '+_ap.qty+'개 기준 "'+_apStk(_ap.rec)+'" 입니다. 그대로 진행할까요?', next, '진행');
  }
  // ── 견적에 넣기 ──
  window.apToQuote=function(){ if(!_guardW() || !_apReady()) return; _apFresh(_apInsert); };
  function _apInsert(){
    var A=_ap, k=_qNorm(A.orig), i=_qCart.indexOf(A.row); if(i<0 || _qNorm(_qCart[i].spec)!==k || _qCart[i].altOf) i=_qCart.findIndex(function(c){ return c && !c.altOf && _qNorm(c.spec)===k; });
    var c0=_qCart[0]||{}, vid=_qCurId||c0.vid||'', vn=(vid&&_qVName(vid))||c0.vname||''; if(!vn){ showInfoModal('견적에 넣기','견적 관리에서 거래처를 먼저 골라 주세요. 제안 내용은 그대로 있습니다.'); return; }
    var mk=function(s,q){ return {vid:vid, vname:vn, spec:s, name:'', e:null, buy:null, small:null, pl:false, sell:null, disc:'', eta:'', qty:q, manual:true}; }, fill=function(j){ try{ _qgObk=null; _qgFillFromLedger(j); }catch(_e){} };
    _qPushUndo();
    if(i<0){ i=_qCart.length; while(i>0 && !String(_qCart[i-1].spec||'').trim() && !String(_qCart[i-1].name||'').trim()) i--; _qCart.splice(i,0,mk(A.orig,A.qty)); fill(i); }
    var c=_qCart[i]; while(_qCart[i+1] && _qCart[i+1].altOf && _qNorm(_qCart[i+1].altOf)===k) _qCart.splice(i+1,1);
    var low=/부족/.test(A.why); c.altDiscPrev=(c.altDiscPrev!==undefined)?c.altDiscPrev:''; c.altOff=true; c.disc='재고 '+(low?'부족':'없음')+' · 아래 변경 제안'; A.row=c;
    var eta=_apEtaOf(A.rec), oth=A.picks.filter(function(p){ return p!==A.rec; });
    var nr=mk(A.rec,A.qty); _qCart.splice(i+1,0,nr); fill(i+1); nr.disc=''; nr.eta='변경 제안'+(A.why?' · '+A.why:'')+(eta?' · 납기 '+eta:'')+(oth.length?' · 대안: '+oth.join(', '):''); nr.altOf=c.spec;
    _apParts().forEach(function(x,n){ var r=mk(x.spec,x.qty); _qCart.splice(i+2+n,0,r); fill(i+2+n); r.eta='대체품 연결용'; r.altOf=c.spec; });
    _apSave(); _qCartSave(); qSetSubTab('quote'); renderQCart(); _mtToast(A.orig+' → '+A.rec+' 대체 줄을 넣었습니다'+(nr.sell==null?' · 판매가를 넣어 주세요':''));
  }
  // ── 고객 자료 (가격 없음) ──
  function _apDoc(){
    var o=_apPn(_ap.orig), ps=[_ap.rec].concat(_ap.picks.filter(function(p){ return p!==_ap.rec; })), all=[o].concat(ps), R=[], cell=function(m){ return all.map(function(p){ return String(m[p]==null?'':m[p]).trim(); }); };
    R.push({k:'예상 납기', t:'eta', v:all.map(function(p){ return _apEtaOf(p)||'확인 필요'; })});
    R.push({k:'한국SMC 재고 ('+_ap.qty.toLocaleString()+'개 기준)', t:'stk', v:all.map(_apStk)});
    if(all.some(function(p){ return _ap.img[p]; })) R.push({k:'외형', t:'img', v:all.map(function(p){ return _ap.img[p]||''; })});
    _apRows(o,ps).forEach(function(r){ if(!_ap.hide[r.k]) R.push({k:r.k, v:r.v, d:r.d}); });
    _ap.man.forEach(function(r){ var v=cell(r.v); if(!r.k || !v.some(Boolean)) return; R.push({k:r.k+' *', m:1, v:v.map(function(x){ return x||'—'; }), d:v.map(function(x,i){ return i>0 && !!x && !!v[0] && _apN(x)!==_apN(v[0]); })}); });
    var vd=cell(_ap.vd); if(vd.some(Boolean)) R.push({k:'검토 의견', t:'vd', v:vd.map(function(x){ return x||'—'; })});
    var nm=null; try{ nm=_qsmOf({spec:o},{cls:'SMC'}); }catch(_e){}
    return { o:o, cols:all, name:(nm&&nm.name)||'', rows:R, man:R.some(function(r){ return r.m; }), note:String(_ap.note||'').split(/\n+/).map(function(x){ return x.trim(); }).filter(Boolean), parts:_apParts(), at:_ap.at };
  }
  function _apSame(r,i){ return i>0 && !r.t && r.d && !r.d[i] && r.v[i]!=='—' && _apN(r.v[i])===_apN(r.v[0]); }
  function _apBg(r,i){ if(r.t==='eta'||r.t==='stk'){ if(r.t==='stk'?r.v[i]==='여유':(_ap.st[r.p?r.p[i]:'']||{}).stock==='여유') return '#e3f4e8'; return i===0?'#fde2e2':''; } return (r.d&&r.d[i])?'#fff1d2':''; }
  function _apSrc(D){ return '출처: 한국SMC 재고정보·품번 사양 비교 (smckorea.co.kr, '+_apT(D.at)+' 조회)'+(D.man?' · * 표시는 카탈로그 확인값':'')+' · 재고와 납기는 수시로 바뀌므로 주문 전에 다시 확인해 드립니다.'; }
  function _apSupp(){ var staff=(typeof _authUser!=='undefined'&&_authUser&&_authUser.name)||'', me=(typeof members!=='undefined'&&members||[]).find(function(x){ return (x.name||'').trim()===staff; })||{}; return { staff:staff, phone:me.phone||'', branch:me.group||'서울' }; }
  function _apPdfDef(FONT){
    var D=_apDoc(), n=D.cols.length, W=782, k=128, w=(W-k)/n, S=_qSupplierInfo(_apSupp().branch);
    var hd=[{text:'항목',color:'#fff',fillColor:'#1B3A6B',bold:true,alignment:'center',margin:[0,5,0,5]}].concat(D.cols.map(function(p,i){ return {stack:[{text:p,bold:true,fontSize:n>4?9.5:11},{text:i===0?'원품':(i===1?'추천':'대안 '+(i-1)),fontSize:8}],color:'#fff',fillColor:i===1?'#0f7a43':'#1B3A6B',alignment:'center',margin:[0,2,0,2]}; }));
    var body=[hd].concat(D.rows.map(function(r){ r.p=D.cols; return [{text:r.k,bold:true,color:'#14305c',fillColor:'#eef2f7'}].concat(r.v.map(function(v,i){
      if(r.t==='img') return v?{image:v,fit:[w-12,64],alignment:'center'}:{text:''};
      var same=_apSame(r,i), o={text:same?'동일':v, alignment:'center', color:same?'#8a94a3':'#1a1a1a', bold:!!((r.d&&r.d[i])||r.t==='eta')}; if(r.t==='eta') o.fontSize=11; var bg=_apBg(r,i); if(bg) o.fillColor=bg; return o; })); }));
    var ct=[{columns:[{text:'SMC 대체품 비교 제안',fontSize:17,bold:true,color:'#1B3A6B'},{image:_QPDF_IMG1,fit:[110,24],alignment:'right',width:120}]},
      {text:[(_ap.vn?_ap.vn+' 귀하 · ':''),(D.name?D.name+' · ':''),'원품 '+D.o+' · 수량 '+_ap.qty.toLocaleString()+'개'],color:'#4b5563',margin:[0,2,0,8]},
      {table:{headerRows:1,dontBreakRows:true,widths:[k-9].concat(D.cols.map(function(){ return w-9; })),body:body},layout:{hLineWidth:function(){return .6;},vLineWidth:function(){return .6;},hLineColor:function(){return '#c9d3df';},vLineColor:function(){return '#c9d3df';},paddingLeft:function(){return 4;},paddingRight:function(){return 4;},paddingTop:function(){return 3;},paddingBottom:function(){return 3;}}}];
    if(D.parts.length) ct.push({text:[{text:'추가로 필요한 부품  ',bold:true,color:'#1B3A6B'},D.parts.map(function(x){ return x.spec+' '+x.qty+'개'; }).join(', ')],margin:[0,8,0,0]});
    if(D.note.length) ct.push({stack:[{text:'확인할 점',bold:true,color:'#1B3A6B',margin:[0,0,0,2]},{ol:D.note}],margin:[0,8,0,0],unbreakable:true});
    ct.push({text:_apSrc(D),fontSize:7.5,color:'#6b7280',margin:[0,8,0,0]});
    return { pageSize:'A4', pageOrientation:'landscape', pageMargins:[30,26,30,34], defaultStyle:{font:FONT,fontSize:9}, info:{title:'대체품 비교 '+D.o}, content:ct,
      footer:function(pg,tot){ return {columns:[{text:S.corp+' · TEL '+S.tel+' · '+S.mail},{text:pg+' / '+tot,alignment:'right'}],margin:[30,8,30,0],fontSize:7.5,color:'#6b7280'}; } };
  }
  async function _apPdf(){ var pm=await _ensurePdfMake(), F=await _qPdfFontLoad(pm), dd=_apPdfDef(F); return new Promise(function(res,rej){ try{ pm.createPdf(dd).getBlob(res); }catch(e){ rej(e); } }); }
  function _apFn(){ return ('대체품 비교 '+_apPn(_ap.orig)).replace(/[<>:"/\\|?*]/g,' ').replace(/\s+/g,' ').trim()+'.pdf'; }
  window.apPdf=function(){ if(!_apReady()) return; _apFresh(async function(){ try{ var b=await _apPdf(), u=URL.createObjectURL(b), a=document.createElement('a'); a.href=u; a.download=_apFn(); document.body.appendChild(a); a.click(); setTimeout(function(){ a.remove(); URL.revokeObjectURL(u); },1500); }catch(e){ showInfoModal('비교표 PDF','만들지 못했습니다: '+(e&&e.message||e)); } }); };
  function _apHtml(){   // 메일 본문에 바로 보이는 비교표
    var D=_apDoc(), B='border:1px solid #c9d3df;padding:6px 8px;', h='<table style="border-collapse:collapse;font-size:13px;line-height:1.45;color:#1a1a1a;white-space:normal"><tr><th style="'+B+'background:#1B3A6B;color:#fff">항목</th>'+D.cols.map(function(p,i){ return '<th style="'+B+'background:'+(i===1?'#0f7a43':'#1B3A6B')+';color:#fff">'+esc(p)+'<br><span style="font-size:11px;font-weight:400">'+(i===0?'원품':(i===1?'추천':'대안 '+(i-1)))+'</span></th>'; }).join('')+'</tr>';
    D.rows.forEach(function(r){ if(r.t==='img') return; r.p=D.cols; h+='<tr><td style="'+B+'background:#eef2f7;color:#14305c;font-weight:700">'+esc(r.k)+'</td>'+r.v.map(function(v,i){ var s=_apSame(r,i), bg=_apBg(r,i); return '<td style="'+B+'text-align:center;'+(bg?'background:'+bg+';':'')+(s?'color:#8a94a3':(((r.d&&r.d[i])||r.t==='eta')?'font-weight:700':''))+'">'+(s?'동일':esc(v))+'</td>'; }).join('')+'</tr>'; });
    h+='</table>'; if(D.parts.length) h+='<p style="margin:12px 0 0"><b>추가로 필요한 부품</b> '+esc(D.parts.map(function(x){ return x.spec+' '+x.qty+'개'; }).join(', '))+'</p>';
    if(D.note.length) h+='<p style="margin:12px 0 0"><b>확인할 점</b><br>'+D.note.map(function(x,i){ return (i+1)+'. '+esc(x); }).join('<br>')+'</p>';
    return h+'<p style="margin:12px 0 0;font-size:11.5px;color:#6b7280">'+esc(_apSrc(D))+'</p>';
  }
  // ── 따로 보내기 (견적서 메일과 별개) ──
  function _apMailBody(br){ var s=_apSupp(), S=_qSupplierInfo(br), e=_apEtaOf(_ap.rec);
    return (_ap.vn?_ap.vn+' ':'')+(_ap.mgr?_ap.mgr+' 님':'담당자님')+', 안녕하세요.\n'+S.corp+' '+s.staff+'입니다.\n\n요청하신 '+_apPn(_ap.orig)+' '+_ap.qty.toLocaleString()+'개는 현재 한국SMC 재고가 '+(/부족/.test(_ap.why)?'부족하여':'없어')+' 대체품을 제안드립니다.\n· 추천 품번: '+_ap.rec+(e?'\n· 예상 납기: '+e:'')+'\n\n아래 비교표에서 원품과 다른 사양을 확인하시고, 사용에 문제가 없는지 회신 부탁드립니다.\n\n감사합니다.\n\n'+s.staff+(s.phone?' · '+s.phone:'')+' · '+S.mail+'\n'+S.corp+' · TEL '+S.tel+' · FAX '+S.fax; }
  window.apMail=function(){ if(!_guardW() || !_apReady()) return; _apFresh(async function(){
    var cfg=await _mailLoadCfg(true); if(cfg._loadErr||!cfg.url||!cfg.key){ showInfoModal('메일 설정 필요','메일 설정을 불러오지 못했거나 아직 등록되지 않았습니다. 견적 > 다운로드 > 메일 설정을 확인해 주세요.'); return; }
    var ac=_mailAcctOf(_apSupp().branch), to=_ap.vn?_mailClientEmails(_ap.vn,_ap.mgr):[], cc=''; try{ cc=_mlCcInit(cfg.cc,_ap.vn)||''; }catch(_e){} window._apmBody=_apMailBody(_mailBranchOf(ac));
    _mailOverlay('apMailOverlay','<div style="padding:16px 20px;border-bottom:2px solid #1B3A6B;display:flex;justify-content:space-between;align-items:center"><span style="font-size:16px;font-weight:700;color:#1B3A6B">대체 제안 메일 보내기 <span style="font-size:12px;font-weight:500;color:#6b7280;margin-left:6px">견적서와 별도로 나갑니다 · 가격 없음</span></span><button class="btn" onclick="document.getElementById(\'apMailOverlay\').style.display=\'none\'" style="padding:4px 10px">닫기</button></div>'
      +'<div style="padding:16px 20px;display:flex;flex-direction:column;gap:11px"><div><div style="'+_MLL+'">받는 사람 <span style="font-weight:400;color:#9ca3af">— 여러 명은 쉼표</span></div><input id="apmTo" list="apmBook" value="'+esc(to.slice(0,1).join(', '))+'" placeholder="고객 메일 주소" style="'+_MLI+'"><datalist id="apmBook">'+to.map(function(a){ return '<option value="'+esc(a)+'">'; }).join('')+'</datalist></div>'
      +'<div><div style="'+_MLL+'">참조(CC)</div><input id="apmCc" value="'+esc(cc)+'" style="'+_MLI+'"></div>'
      +'<div><div style="'+_MLL+'">제목</div><input id="apmSubj" value="'+esc('[충해전기] '+_apPn(_ap.orig)+' 대체품 제안 — 납기·사양 비교')+'" style="'+_MLI+'"></div>'
      +'<div><div style="'+_MLL+'">본문</div><textarea id="apmBody" rows="11" style="'+_MLI+';line-height:1.55;resize:vertical">'+esc(window._apmBody)+'</textarea></div>'
      +'<div><div style="'+_MLL+'">본문 아래에 붙는 비교표</div><div id="apmTbl" style="overflow:auto;max-height:300px;border:1px solid #d3dce6;padding:10px">'+_apHtml()+'</div></div>'
      +'<div style="display:flex;gap:16px;align-items:center;font-size:12.5px;flex-wrap:wrap"><label style="display:flex;align-items:center;gap:5px;cursor:pointer"><input type="checkbox" id="apmPdf" checked> 비교표 PDF 첨부</label><span><b style="color:#14305c">보내는 계정</b> <select id="apmAcct" onchange="apMailAcct(this.value)" style="padding:4px 6px;border:1px solid #d6e0ec;font-size:12px;font-family:inherit"><option value="seoul">서울 · chjk@chjk.co.kr</option><option value="hs"'+(ac==='hs'?' selected':'')+'>화성 · hs-chjk@chjk.co.kr</option></select></span></div>'
      +'<div id="apmSt" style="font-size:12.5px;color:#6b7280;min-height:18px"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" onclick="document.getElementById(\'apMailOverlay\').style.display=\'none\'">닫기</button><button class="btn btn-primary" id="apmBtn" onclick="apMailSend()">보내기</button></div></div>',860);
  }); };
  window.apMailAcct=function(v){ var b=document.getElementById('apmBody'), t=_apMailBody(_mailBranchOf(v)); if(b.value===window._apmBody) b.value=t; window._apmBody=t; };
  window.apMailSend=async function(){
    var g=function(i){ return document.getElementById(i); }, st=g('apmSt'), btn=g('apmBtn'), to=g('apmTo').value.trim(), cc=g('apmCc').value.trim(), body=g('apmBody').value, er=function(m){ st.innerHTML='<span style="color:#dc2626">'+esc(m)+'</span>'; };
    if(!to){ er('받는 사람을 입력하세요.'); return; } var bad=(to+','+cc).split(/[,;\s]+/).filter(Boolean).find(function(a){ return !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(a); }); if(bad){ er('주소 형식이 이상합니다: '+bad); return; }
    btn.disabled=true; btn.textContent='보내는 중…'; var ok=false;
    try{
      var atts=[], S=_apSupp(), ac=g('apmAcct').value; if(g('apmPdf').checked){ st.textContent='비교표 PDF 만드는 중…'; atts.push({name:_apFn(), type:'application/pdf', b64:await _blobToB64(await _apPdf())}); }
      st.textContent='발송 중…'; var html='<div style="font-family:\'Malgun Gothic\',\'맑은 고딕\',sans-serif;font-size:14px;line-height:1.7;color:#1f2937"><div style="white-space:pre-wrap;margin-bottom:18px">'+esc(body)+'</div>'+_apHtml()+'</div>';
      await _apPost('/send',{account:ac, to:to, cc:cc, subject:g('apmSubj').value.trim(), text:body, html:html, fromName:_qSupplierInfo(_mailBranchOf(ac)).corp+' '+S.staff, attachments:atts}); ok=true;
    }catch(e){ er('발송 실패: '+(e&&e.message||e)); } finally{ btn.disabled=false; btn.textContent='보내기'; }
    if(!ok) return;
    (_ap.sent=_ap.sent||[]).push({at:Date.now(), to:to, by:_apSupp().staff, vn:_ap.vn}); _apSave(); if(_ap.vn){ try{ _mailRemember(_ap.vn,_ap.mgr,to); }catch(_e){} }
    g('apMailOverlay').style.display='none'; _apPaint(); showInfoModal('메일 발송 완료', _apPn(_ap.orig)+' 대체 제안을 보냈습니다.\n\n받는 사람: '+to+(cc?'\n참조: '+cc:'')+'\n제안 내용은 저장되었습니다.');
  };
  // ── 화면 ──
  function _apCss(){ if(document.getElementById('apCss')) return; var po=document.getElementById('poCss'), st=document.createElement('style'); st.id='apCss';
    st.textContent=(po?po.textContent.split('#pageOrder').join('#qSubAlt'):'')+'\n'+[
      '#qSubAlt .po-toolbar input.po-flat{ width:210px; } #qSubAlt .po-toolbar input.ap-q{ width:64px; text-align:right; } #qSubAlt .ap-g{ color:#6b7280; font-size:11.5px; }',
      '#qSubAlt .ap-df{ display:inline-block; margin:1px 10px 1px 0; } #qSubAlt .ap-df b{ color:#92400e; } #qSubAlt .ap-df.h b{ color:#b91c1c; }',
      '#qSubAlt table.ap-cmp th.k{ background:#fafafa; color:#14305c; font-weight:700; font-size:12.5px; text-align:left; padding:6px 10px; width:190px; } #qSubAlt table.ap-cmp td{ text-align:center; } #qSubAlt table.ap-cmp td.d{ background:#fff7e6; font-weight:700; } #qSubAlt table.ap-cmp td.s{ color:#9ca3af; } #qSubAlt table.ap-cmp td.ok{ background:#f0fdf4; color:#15803d; font-weight:700; } #qSubAlt table.ap-cmp td.no{ background:#fef2f2; color:#b91c1c; }',
      '#qSubAlt table.ap-cmp td.i{ padding:0; } #qSubAlt table.ap-cmp .po-in{ text-align:center; } #qSubAlt table.ap-cmp th.k .po-in{ text-align:left; font-weight:700; color:#14305c; padding:0; } #qSubAlt table.ap-cmp th.rec{ background:#f0fdf4; color:#15803d; }',
      '#qSubAlt .ap-img{ min-height:44px; display:flex; align-items:center; justify-content:center; gap:6px; outline:none; font-size:11.5px; color:#9ca3af; } #qSubAlt .ap-img:focus{ box-shadow:inset 0 0 0 2px #1B3A6B; } #qSubAlt .ap-img img{ max-height:90px; max-width:150px; } #qSubAlt .ap-img label{ cursor:pointer; text-decoration:underline; }',
      '#qSubAlt .ap-two{ display:grid; grid-template-columns:1fr 1fr; } #qSubAlt .ap-two > div{ padding:10px var(--mpx); } #qSubAlt .ap-two > div + div{ border-left:1px solid #e4e9f0; } #qSubAlt .ap-two textarea{ width:100%; min-height:84px; box-sizing:border-box; border:1px solid #d3dce6; border-radius:0; padding:8px 10px; font:inherit; font-size:13px; resize:vertical; }',
      '#qSubAlt .ap-bn{ padding:10px 14px; margin-top:12px; font-size:13px; border:1px solid #bfdbfe; background:#eff6ff; color:#1e3a8a; } #qSubAlt .ap-bn.e{ border-color:#fca5a5; background:#fef2f2; color:#b91c1c; }',
      '#qSubAlt .ap-x{ border:0; background:none; color:#9ca3af; font:inherit; font-size:11px; font-weight:400; cursor:pointer; padding:0; white-space:nowrap; } #qSubAlt tr.ap-off td, #qSubAlt tr.ap-off th.k > span > span{ opacity:.4; text-decoration:line-through; }',
      '#qSubAlt .ap-go{ background:#1B3A6B; border-color:#1B3A6B; color:#fff; font-weight:700; }',
      '@media (max-width:900px){ #qSubAlt .po-toolbar{ position:static; height:auto; } #qSubAlt .ap-two{ grid-template-columns:1fr; } #qSubAlt .ap-two > div + div{ border-left:0; } #qSubAlt table.po-tbl{ min-width:820px !important; } }'
    ].join('\n'); document.head.appendChild(st); }
  function _apSavedL(){ var a=[], m=_qAltMem(); Object.keys(m).forEach(function(k){ var h=(Array.isArray(m[k])?m[k]:[]).filter(function(x){ return x.prop; }).slice(-1)[0]; if(h) a.push(h); }); return a.sort(function(x,y){ return (y.at||0)-(x.at||0); }); }
  window.renderAltPage=function(){
    var el=document.getElementById('qSubAlt'); if(!el) return; _apCss(); var L=_apSavedL();
    el.innerHTML='<div class="po-wrap"><div class="po-toolbar"><span class="po-lb">대체 제안</span><span class="po-div"></span><span class="po-lb">원품</span><input id="apPn" class="po-flat" autocomplete="off" placeholder="재고 없는 SMC 품번" value="'+_qa(_ap.orig)+'" onkeydown="apKey(event)"><span class="po-lb">수량</span><input id="apQty" class="po-flat ap-q" inputmode="numeric" value="'+_ap.qty+'" onkeydown="apKey(event)"><button class="btn po-tbtn" onclick="apSearch()">대체품 찾기</button>'
      +(L.length?'<span class="po-div"></span><select class="po-flat" aria-label="저장된 제안" onchange="apOpenSaved(this.value)"><option value="">저장된 제안 '+L.length+'건</option>'+L.slice(0,200).map(function(h){ return '<option value="'+_qa(h.orig)+'">'+esc(h.orig+' → '+h.alt+' · '+_qAltDate(h.at)+' '+(h.by||''))+'</option>'; }).join('')+'</select>':'')
      +'<span style="flex:1"></span><button class="btn po-tbtn" onclick="qSetSubTab(\'quote\')">← 견적서 작성으로</button></div><div id="apBody"></div></div>';
    _apPaint();
  };
  function _apPaint(){
    var box=document.getElementById('apBody'); if(!box) return; var A=_ap, o=_apPn(A.orig), h='', J=function(s){ return _qa(JSON.stringify(s)); }, S=A.st[o], hs=_apHas(o);
    var pi=document.getElementById('apPn'); if(pi && document.activeElement!==pi) pi.value=A.orig;
    if(A.err) h+='<div class="ap-bn e">'+esc(A.err)+' <button class="btn" style="padding:2px 9px;font-size:12px" onclick="apSearch()">다시 조회</button></div>';
    if(!A.at){ box.innerHTML=h+(A.busy?'<div class="ap-bn">'+esc(A.busy)+'</div>':'<div class="ap-bn">재고 없는 SMC 품번과 수량을 넣으면 한국SMC에 재고가 있는 비슷한 품번을 찾아 사양을 비교합니다. 견적 표에서 규격을 우클릭해 [대체품 찾기]를 눌러도 됩니다.</div>'); return; }
    h+='<div class="ap-bn"><b>'+esc(o)+'</b> '+A.qty.toLocaleString()+'개 — 재고 <b>'+esc(_apStk(o))+'</b>'+(S&&S.old?' · 구형':'')+' · '+_apT(A.at).slice(5)+' 조회'+(A.from?' · '+esc(A.from)+'에 저장한 제안을 불러왔고 재고는 새로 조회했습니다':'')+(A.busy?' · '+esc(A.busy):'')+(!A.busy&&(!hs||(S&&S.check!=='정품번'))?'<br><b>원품이 SMC 정품번으로 확인되지 않았습니다.</b> 후보가 엉뚱할 수 있으니 품번을 확인해 주세요.':'')+'</div>';
    var R=_apShown(), hid=A.list.length-R.length;
    h+='<div class="po-sec"><div class="po-sh">1. 제안할 품번 고르기 <span class="po-note">원품과 다른 항목이 적은 순서입니다. 재질·전압·작동 방식이 다르면 뒤로 갑니다. 용도에 맞는지는 직접 확인해 주세요.</span><span style="flex:1"></span><label class="po-note" style="cursor:pointer"><input type="checkbox"'+(A.all?' checked':'')+' onchange="apAll(this.checked)"> 재고 부족·없음도 보기'+(hid>0?' ('+hid+')':'')+'</label><input id="apAddPn" class="po-flat" style="width:190px;text-align:left" placeholder="목록에 없는 품번 추가" onkeydown="if(event.key===\'Enter\')apAdd()"><button class="btn" onclick="apAdd()">추가</button></div>'
      +'<div class="po-tw"><table class="po-tbl"><thead><tr><th style="width:52px">선택</th><th style="width:220px">품번</th><th style="width:110px">재고 ('+A.qty.toLocaleString()+'개)</th><th style="width:80px">다른 항목</th><th>원품과 다른 점</th><th style="width:90px">자료</th></tr></thead><tbody>'
      +(R.length?R.map(function(x){ var on=A.picks.indexOf(x.p)>=0, st=_apStk(x.p); return '<tr'+(on?' style="background:#f4f8fe"':'')+'><td class="c"><input type="checkbox" aria-label="'+_qa(x.p)+' 선택"'+(on?' checked':'')+' onchange="apPick('+J(x.p)+',this.checked)"></td><td><b style="color:#14305c">'+esc(x.p)+'</b></td><td class="c" style="color:'+(st==='여유'?'#15803d':'#b45309')+';font-weight:700">'+esc(st)+'</td><td class="c">'+(x.d?x.d.rows.length:'-')+'</td><td>'
        +(x.d?(x.d.rows.length?x.d.rows.map(function(r){ return '<span class="ap-df'+(_apHard(r.k)?' h':'')+'">'+esc(r.k)+' '+esc(r.v[0])+' → <b>'+esc(r.v[1])+'</b></span>'; }).join(''):'<span class="ap-g">사양 표시가 같습니다</span>'):'<span class="ap-g">'+(A.busy?'사양 조회 중…':'사양을 확인하지 못했습니다')+'</span>')
        +'</td><td class="c"><a href="https://www.smcworld.com/webcatalog/s3s/en-jp/detail/?partNumber='+encodeURIComponent(x.p)+'" target="_blank" rel="noopener" style="color:#1B3A6B">제품 정보</a></td></tr>'; }).join(''):'<tr><td class="po-emp" colspan="6">'+(A.busy?esc(A.busy):'재고가 여유인 후보가 없습니다. [재고 부족·없음도 보기]를 켜거나 아는 품번을 추가해 보세요.')+'</td></tr>')+'</tbody></table></div></div>';
    if(A.picks.length){
      var all=[o].concat(A.picks), inp=function(k,p,ph){ var v=k==='eta'?_apEtaOf(p):(A[k][p]||''); return '<td class="i"><input class="po-in" aria-label="'+_qa(p+' '+ph)+'" value="'+_qa(v)+'" placeholder="'+_qa(ph)+'" oninput="apCell('+_qa(JSON.stringify(k))+','+J(p)+',this.value)"></td>'; };
      h+='<div class="po-sec"><div class="po-sh">2. 비교표 <span class="po-note">고객에게 나가는 내용입니다. 가격은 들어가지 않습니다. 빈 항목은 빠집니다.</span></div><div class="po-tw"><table class="po-tbl ap-cmp"><thead><tr><th style="width:190px">항목</th><th>'+esc(o)+' <span class="ap-g">원품</span></th>'+A.picks.map(function(p){ var r=p===A.rec; return '<th'+(r?' class="rec"':'')+'>'+esc(p)+' <label style="cursor:pointer"><input type="radio" name="apRec"'+(r?' checked':'')+' onchange="apRec('+J(p)+')"> 추천</label></th>'; }).join('')+'</tr></thead><tbody>'
        +'<tr><th class="k">예상 납기</th>'+all.map(function(p){ return inp('eta',p,'납기'); }).join('')+'</tr>'
        +'<tr><th class="k">재고 ('+A.qty.toLocaleString()+'개 기준)</th>'+all.map(function(p){ var s=_apStk(p); return '<td class="'+(s==='여유'?'ok':'no')+'">'+esc(s)+'</td>'; }).join('')+'</tr>'
        +'<tr><th class="k">외형 <span class="ap-g" style="font-weight:400">(선택)</span></th>'+all.map(function(p){ return '<td class="i"><div class="ap-img" tabindex="0" onpaste="apPaste(event,'+J(p)+')">'+(A.img[p]?'<img src="'+A.img[p]+'" alt=""><button class="btn" style="padding:1px 6px;font-size:11px" onclick="apImgDel('+J(p)+')">지우기</button>':'<label>그림 넣기<input type="file" accept="image/*" style="display:none" onchange="apImg(this,'+J(p)+')"></label> · Ctrl+V')+'</div></td>'; }).join('')+'</tr>'
        +_apRows(o,A.picks).map(function(r){ var hd=!!A.hide[r.k]; return '<tr'+(hd?' class="ap-off"':'')+'><th class="k"><span style="display:flex;gap:6px;justify-content:space-between"><span>'+esc(r.k)+'</span><button type="button" class="ap-x" onclick="apHide('+J(r.k)+')">'+(hd?'넣기':'빼기')+'</button></span></th>'+r.v.map(function(v,i){ var s=_apSame(r,i); return '<td class="'+(r.d[i]?'d':(s?'s':''))+'">'+(s?'동일':esc(v))+'</td>'; }).join('')+'</tr>'; }).join('')
        +A.man.map(function(r,i){ return '<tr><th class="k"><input class="po-in" aria-label="항목 이름" value="'+_qa(r.k)+'" placeholder="항목 이름" oninput="apMan('+i+',null,this.value)"></th>'+all.map(function(p){ return '<td class="i"><input class="po-in" aria-label="'+_qa(p+' '+r.k)+'" value="'+_qa(r.v[p]||'')+'" placeholder="카탈로그 확인" oninput="apMan('+i+','+J(p)+',this.value)"></td>'; }).join('')+'</tr>'; }).join('')
        +'<tr><th class="k">검토 의견</th>'+all.map(function(p){ return inp('vd',p,'예: 배선 그대로'); }).join('')+'</tr></tbody></table></div><div class="po-sh"><button class="btn" onclick="apManAdd()">＋ 항목 추가</button><span class="po-note">소비전력·압력·유량·치수·질량은 한국SMC 조회에 없어 카탈로그를 보고 적습니다.</span></div></div>'
        +'<div class="po-sec"><div class="po-sh">3. 고객에게 알릴 내용</div><div class="po-tw"><div class="ap-two"><div><div class="ap-g">확인할 점 (한 줄에 하나)</div><textarea aria-label="확인할 점" oninput="apSet(\'note\',this.value)" placeholder="예: 높이가 11mm 커지므로 설치 공간을 확인해 주세요.">'+esc(A.note)+'</textarea></div><div><div class="ap-g">추가로 필요한 부품 (한 줄에 하나, 품번과 수량)</div><textarea aria-label="추가 부품" oninput="apSet(\'parts\',this.value)" placeholder="예: SUS 레듀싱 부싱 R3/4×Rc1/2, 20개">'+esc(A.parts)+'</textarea></div></div></div>'
        +'<div class="po-foot"><span class="ap-g">거래처 <input class="po-flat" style="width:200px;border-bottom:1px solid #d3dce6" value="'+_qa(A.vn)+'" placeholder="업체명" oninput="apSet(\'vn\',this.value)"> 담당자 <input class="po-flat" style="width:100px;border-bottom:1px solid #d3dce6" value="'+_qa(A.mgr)+'" placeholder="(선택)" oninput="apSet(\'mgr\',this.value)"> 사유 <input class="po-flat" style="width:190px;border-bottom:1px solid #d3dce6" value="'+_qa(A.why)+'" oninput="apSet(\'why\',this.value)">'+((A.sent||[]).length?' · 마지막 발송 '+_apT(A.sent[A.sent.length-1].at).slice(5)+' '+esc(A.sent[A.sent.length-1].to):'')+'</span><span style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" onclick="apSaveBtn()">저장</button><button class="btn" onclick="apPdf()">비교표 PDF</button><button class="btn" onclick="apToQuote()">견적에 넣기</button><button class="btn ap-go" onclick="apMail()">고객에게 보내기</button></span></div></div>';
    }
    box.innerHTML=h;
  }
