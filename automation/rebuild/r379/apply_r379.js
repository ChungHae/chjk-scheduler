// r379 적용기 — [납기 조회]: 수량 기준 납기 · SMC 가 모자라면 남은 개수 · 충해전기 재고(업무 > 재고) 표시와 [빼기]. r378 위에. Worker 변경 없음.
// 사용: node apply_r379.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('/* r379 */')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b,k){ const n=s.split(a).length-1; if(n!==(k||1)) throw new Error('anchor x'+n+': '+a.slice(0,90)); s=s.split(a).join(b); }
rep(`padding-bottom:3px; white-space:nowrap; }`,`padding-bottom:3px; white-space:nowrap; }
    #qCart .qc-etah b { color:#1B3A6B; } #qCart .qc-etah button { margin-left:4px; padding:1px 6px; border:1px solid #1B3A6B; border-radius:0; background:#fff; color:#1B3A6B; font:inherit; cursor:pointer; } #qCart .qc-etah div { white-space:normal; } /* r379 */`);
rep(`  function _setaVal(c, r){ return (r && r.check==='정품번') ? (_SETA_TXT[r.stock]||'') : ''; }   // 정품번으로 확인된 것만 채운다`,
`  // r379: 충해전기 재고 — 업무 > 재고(invList)에서 같은 품번을 찾는다. [납기 조회]를 누른 품번만(_setaSeen).
  //  견적만으로는 재고를 줄이지 않는다. 출고가 정해졌을 때 그 줄의 [빼기]로 빼고, c.invUse 에 입출고 기록 id 를 남긴다(기록이 취소되면 저절로 풀린다).
  var _SETA_OWN='충해전기 재고', _setaSeen={}, _setaRows=new WeakSet();
  function _setaLogs(c){   // 이 줄에서 뺀 기록. 줄을 복사했으면 앞줄 것으로만 센다
    var ids=(c&&c.invUse)||[]; if(!ids.length) return [];
    var i=_qCart.indexOf(c), k=_invNorm(c.spec);
    return invUseLog.filter(function(e){ return ids.indexOf(e.id)>=0 && _invNorm(e.name)===k && !_qCart.some(function(x,j){ return j<i && x && (x.invUse||[]).indexOf(e.id)>=0 && _invNorm(x.spec)===k; }); });
  }
  function _setaOwn(c){   // → {n:이 줄이 쓸 수 있는 수량, items, logs, used:오늘 뺀 수량} | null
    if(!c || c.altOf || c.altOff || (c.disc!=null&&String(c.disc).trim()!=='')) return null;
    var k=_invNorm(c.spec); if(!k) return null;
    var logs=_setaLogs(c), items=_setaSeen[_setaPn(c)]?invList().filter(function(i){ return _invNorm(i.name)===k; }):[];
    if(!items.length && !logs.length) return null;
    var today=_invLogYmd(Date.now()), usedOf=function(l){ return l.reduce(function(a,e){ return a+(_invLogYmd(e.ts)===today?(Number(e.qty)||0):0); },0); };
    var n=items.reduce(function(a,i){ return a+(Number(i.qty)||0); },0);
    for(var j=0;j<_qCart.length && _qCart[j]!==c;j++){ var x=_qCart[j]; if(x && !x.altOf && !x.altOff && !(x.disc!=null&&String(x.disc).trim()!=='') && _invNorm(x.spec)===k) n-=Math.max(0,_setaQty(x)-usedOf(_setaLogs(x))); }   // 같은 품번이 여러 줄이면 앞줄부터
    return { n:Math.max(0,n), items:items, logs:logs, used:usedOf(logs) };
  }
  function _setaVal(c, r){   // 충해전기 재고로 되면 그 문구, 아니면 SMC(정품번으로 확인된 것만)
    var o=_setaOwn(c), own=o?o.n+o.used:0, q=_setaQty(c); if(own>=q) return _SETA_OWN;
    if(!_setaRow(c) || !r || r.check!=='정품번') return '';
    if(r.stock==='부족' && r.max>0 && own+r.max>=q) return _SETA_TXT['여유'];
    return _SETA_TXT[r.stock]||'';
  }
  // 모자란 품번이 몇 개까지 있는지: 페이지는 적은 수량에 대해 여유/부족만 답하므로 수량을 여러 개 넣어 좁힌다(1개 단위까지 맞음, 12-30 확인)
  async function _setaMax(m, list){
    var P={}; list.forEach(function(c){ var r=_setaRow(c)&&_setaRes[_setaKey(c)]; if(!r||r.check!=='정품번'||r.stock!=='부족'||r.max!=null) return; var p=P[r.pn]||(P[r.pn]={lo:0,hi:0,rs:[]}); p.hi=Math.max(p.hi,r.qty); if(p.rs.indexOf(r)<0) p.rs.push(r); });
    for(var t=0;t<30;t++){
      var ks=Object.keys(P).filter(function(k){ return P[k].hi-P[k].lo>1; }).slice(0,20); if(!ks.length) break;
      var per=Math.max(5,Math.min(19,Math.floor(100/ks.length))), it=[];
      ks.forEach(function(k){ var p=P[k], d=p.hi-p.lo, u={}; for(var i=1;i<=per;i++){ var q=p.lo+Math.round(d*i/(per+1)); if(q>p.lo&&q<p.hi) u[q]=1; } if(!Object.keys(u).length) u[p.lo+1]=1; Object.keys(u).forEach(function(q){ it.push({pn:k,qty:Number(q)}); }); });
      (await _setaPost(m,it)).forEach(function(x){ var p=P[x.pn]; if(!p) return; if(x.stock==='여유') p.lo=Math.max(p.lo,x.qty); else p.hi=Math.min(p.hi,x.qty); });
      ks.forEach(function(k){ if(P[k].lo>=P[k].hi) P[k].bad=true; });   // 조회하는 사이 재고가 바뀐 경우
    }
    Object.keys(P).forEach(function(k){ var p=P[k]; if(!p.bad && p.hi-p.lo===1) p.rs.forEach(function(r){ r.max=p.lo; }); });
  }
  async function _setaPost(m, items){
    var r=await fetch(_mailUrl(m,'/smc/stock'), {method:'POST', headers:{'Content-Type':'application/json','X-Mail-Key':m.key}, body:JSON.stringify({items:items})});
    var j=null; try{ j=await r.json(); }catch(_e){}
    if(r.status===404 || (j&&!j.ok&&/받는 사람이 없습니다/.test(j.error||''))){ _setaOld=true; throw new Error('서버가 옛 버전입니다. Cloudflare 의 메일 Worker(chjk-mail) 코드를 저장소 mail/worker.js 최신본으로 바꿔 주세요'); }
    if(!j || !j.ok) throw new Error((j&&j.error)||('서버 응답 이상 (HTTP '+r.status+')'));
    _setaOld=false; return j.items;
  }`);
rep(`      if(_qCart.indexOf(c)<0 || !_setaRow(c)) return;
      var r=_setaRes[_setaKey(c)]; if(!r) return;
      var v=`,`      if(_qCart.indexOf(c)<0) return;
      var r=_setaRes[_setaKey(c)]; if(!(r&&_setaRow(c)) && !_setaOwn(c)) return;
      var v=`);
// 조회
rep(`    var ks=Object.keys(want); if(!ks.length) return;\n    var m=await`,`    var ks=Object.keys(want), short=list.some(function(c){ var r=_setaRow(c)&&_setaRes[_setaKey(c)]; return r&&r.stock==='부족'&&r.max==null; }); if(!ks.length && !short) return;\n    var m=await`);
{ const a=s.indexOf(`      var r=await fetch(_mailUrl(m,'/smc/stock'), {method:'POST'`, s.indexOf('for(var i=0;i<ks.length;i+=100){')), e='_setaRes[x.pn+\'|\'+x.qty]=x; });\n    }\n', z=s.indexOf(e,a); if(a<0||z<0||z-a>1400) throw new Error('fetch');
  s=s.slice(0,a)+`      (await _setaPost(m, ks.slice(i,i+100).map(function(k){ return want[k]; }))).forEach(function(x){ x.at=Date.now(); _setaRes[x.pn+'|'+x.qty]=x; });
    }
    try{ await _setaMax(m, list.filter(function(c){ return _qCart.indexOf(c)>=0; })); }catch(_e){}   // 남은 개수를 못 구해도 납기는 채운다
`+s.slice(z+e.length); }
rep(`    _setaBusy=true; _setaErr=''; _setaHide=false; _setaBar();
    try{ var l=_qCart.slice(); l.forEach(function(c){ delete _setaRes[_setaKey(c)]; }); await _setaFetch(l); _qPushUndo(); _setaApply(l,false);
      if(!_qCart.some(function(c){ return _setaRow(c)&&_setaRes[_setaKey(c)]; })){ _setaBusy=false; showInfoModal('SMC 예상납기','이 견적에는 조회할 SMC 품번이 없습니다.'); }
    }catch(e){ _setaErr=String(e&&e.message||e); }`,`    _setaBusy=true; _setaErr=''; _setaHide=false; _setaSeen={}; _setaBar();
    var l=_qCart.slice(), er=''; l.forEach(function(c){ delete _setaRes[_setaKey(c)]; if(_setaPn(c)){ _setaSeen[_setaPn(c)]=1; _setaRows.add(c); } });
    try{ await _setaFetch(l); }catch(e){ er=String(e&&e.message||e); }   // SMC 조회가 안 돼도 충해전기 재고는 표시
    try{ _qPushUndo(); _setaApply(l,false); _setaErr=er;
      if(!er && !_qCart.some(function(c){ return (_setaRow(c)&&_setaRes[_setaKey(c)])||_setaOwn(c); })){ _setaBusy=false; showInfoModal('납기 조회','이 견적에는 SMC 품번이나 충해전기 재고에 있는 품번이 없습니다.'); }
    }catch(e){ _setaErr=String(e&&e.message||e); }`);
rep(`  window.qSmcEtaHide=function(){`,`  function _setaRedo(){ _setaApply(_qCart.slice(),false); _setaBar(); }
  window.qInvTake=function(i){   // [빼기]: 출고가 정해진 줄의 수량을 충해전기 재고에서 뺀다
    if(!_guardW()) return; var c=_qCart[i], o=_setaOwn(c); if(!o||!o.items.length) return;
    var it=o.items.slice().sort(function(a,b){ return (Number(b.qty)||0)-(Number(a.qty)||0); })[0], have=Number(it.qty)||0, need=Math.max(1,_setaQty(c)-o.used), vn=c.vname||'', reg=it.region||'서울';
    var prev=invUseLog.filter(function(e){ return e.type==='use' && e.vname && e.vname===vn && _invNorm(e.name)===_invNorm(it.name); }).sort(function(a,b){ return b.ts-a.ts; })[0];
    showConfirmModal('충해전기 재고에서 빼기', '<b>'+esc(it.name)+'</b>\\n'+esc(reg)+' 재고 '+have+'개 · 견적 수량 '+_setaQty(c)+'개\\n\\n뺄 수량 <input id="qInvTakeN" type="number" min="1" max="'+have+'" value="'+Math.min(need,have)+'" style="width:80px;height:28px;padding:0 6px;border:1px solid #c8d2de;border-radius:0;font:inherit;text-align:right"> 개\\n'
      +(prev?'\\n이 업체 건으로 '+_invLogYmd(prev.ts)+'에 '+(Number(prev.qty)||0)+'개를 뺀 기록이 있습니다.':'')+'\\n출고가 정해졌을 때 빼 주세요. 재고 화면의 수량이 바로 줄어듭니다.', function(){
      var n=Number((document.getElementById('qInvTakeN')||{}).value), now=invList().find(function(x){ return it.custom?x.id===it.id:(!x.custom&&x.name===it.name); }), av=now?(Number(now.qty)||0):0;
      if(!(n>0) || n!==Math.floor(n)){ showInfoModal('알림','뺄 수량을 1 이상의 숫자로 적어 주세요.'); return; }
      if(n>av){ showInfoModal('알림','지금 재고는 '+av+'개입니다. 수량을 줄여 주세요.'); return; }
      if(_qCart.indexOf(c)<0 || _invNorm(c.spec)!==_invNorm(it.name)){ showInfoModal('알림','견적 줄이 바뀌어 재고를 빼지 않았습니다. 다시 눌러 주세요.'); return; }
      var id='log_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      _invApplyDelta({name:it.name,custom:!!it.custom,id:it.id||'',region:reg}, -n);
      invUseLog.push({ id:id, ts:Date.now(), type:'use', name:it.name, qty:n, region:reg, custom:!!it.custom, itemId:it.id||'', user:(typeof _authUser!=='undefined'&&_authUser?_authUser.name:''), vname:vn });
      c.invUse=(c.invUse||[]).concat(id); _qCartSave(); saveAll();
      _setaRedo();
    }, '빼기', '#1B3A6B');
  };
  window.qInvUndo=function(i){ var l=_setaLogs(_qCart[i]); if(l.length) undoInvUse(l[l.length-1].id); };
  window.qSmcEtaHide=function(){`);
rep(`      renderInvLogPage();
      renderInventoryPage();
    }, '취소 진행', '#1B3A6B');`,`      renderInvLogPage();
      renderInventoryPage();
      try{ _setaRedo(); }catch(_e){}   // r379
    }, '취소 진행', '#1B3A6B');`);
rep(`+ esc(e.name) + '</td>'
        + '<td style="padding:9px 12px;text-align:center;color:#6b7280;white-space:nowrap">' + esc(reg)`,`+ esc(e.name) + (e.vname?'<div style="font-size:11px;font-weight:400;color:#6b7280">견적 · '+esc(e.vname)+'</div>':'') + '</td>'
        + '<td style="padding:9px 12px;text-align:center;color:#6b7280;white-space:nowrap">' + esc(reg)`);
rep(`(String(e.name||'')+' '+String(e.user||''))`.slice(1,-1),`String(e.name||'')+' '+String(e.user||'')+' '+String(e.vname||'')`);
rep(`&& _setaRow(_sc)){ _sv=`,`&& (_setaRow(_sc)||_setaOwn(_sc))){ _sv=`);
// 조회한 줄은 수량을 바꾸면 납기 칸이 비어 있어도 다시 본다
rep(`if(_setaAuto(_qCart[i])) _setaQueue(_qCart[i]);`,`if(_setaAuto(_qCart[i])||_setaRows.has(_qCart[i])) _setaQueue(_qCart[i]);`,2);
rep(`}catch(e){ if(!_setaOld){`,`}catch(e){ _setaApply(list,false); if(!_setaOld){`);
// 칸 밑 표시
rep(`      var v=_setaRow(c)?_setaVal(c,_setaRes[_setaKey(c)]):'', h=inp.parentNode.querySelector('.qc-etah'), on=v && v!==(c.eta||'');
      if(!on){ if(h) h.remove(); return; }
      if(!h){ h=document.createElement('div'); h.className='qc-etah'; inp.parentNode.appendChild(h); }
      h.textContent='조회 '+v;`,`      var r=_setaRow(c)?_setaRes[_setaKey(c)]:null, v=_setaVal(c,r), o=_setaOwn(c), L=[], h=inp.parentNode.querySelector('.qc-etah');
      if(v && v!==(c.eta||'')) L.push('조회 '+v);
      if(o){
        o.logs.forEach(function(e){ L.push('재고 <b>'+(Number(e.qty)||0)+'개</b> 뺌 '+_invLogYmd(e.ts).slice(5)); }); if(o.logs.length) L.push('<button type="button" onclick="qInvUndo('+i+')">빼기 취소</button>');
        if(o.n>0 && o.used<_setaQty(c)) L.push((v===_SETA_OWN&&v===c.eta?'':'충해전기 ')+'<b>'+o.n.toLocaleString()+'개</b>'+(v===_SETA_OWN&&v===c.eta?' 있음':'')+'<button type="button" onclick="qInvTake('+i+')" title="출고가 정해지면 눌러 충해전기 재고에서 뺍니다">빼기</button>');
      }
      if(v!==_SETA_OWN && r && r.check==='정품번' && r.stock==='부족' && r.max>0) L.push('SMC <b>'+r.max.toLocaleString()+'개</b>까지');
      if(!L.length){ if(h) h.remove(); return; }
      if(!h){ h=document.createElement('div'); h.className='qc-etah'; inp.parentNode.appendChild(h); }
      h.innerHTML=L.map(function(t){ return '<div>'+t+'</div>'; }).join('');`);
// 띠
s=s.replace(/(      var (?:alt=\[\], )?ok=0, no=0, chk=\[\], keep=0, cons=\[\], at=0;)\n      _qCart\.forEach\(function\(c\)\{\n        if\(!_setaRow\(c\)\) return; var r=/,(m,a)=>a.replace('ok=0,','ok=0, own=0, sh=[],')+`
      _qCart.forEach(function(c){
        if(_setaOwn(c) && _setaVal(c,_setaRes[_setaKey(c)])===_SETA_OWN){ own++; if(c.eta!==_SETA_OWN) keep++; return; }
        if(!_setaRow(c)) return; var r=`);
if(!s.includes('own=0, sh=[],')) throw new Error('bar');
rep(`if(r.stock==='여유') ok++; else`,`if(v===_SETA_TXT['여유']) ok++; else`);
rep(`        if(r.consign) cons.push(c.spec);`,`        if(r.stock==='부족' && r.max>0) sh.push(c.spec+' '+_setaQty(c).toLocaleString()+'개 중 '+r.max.toLocaleString()+'개');
        if(r.consign) cons.push(c.spec);`);
rep(`      if(at){
        var d=new Date(at), p=[];`,`      if(at||own){
        var d=new Date(at||Date.now()), p=[]; if(own) p.push('충해전기 재고 <b>'+own+'줄</b>');`);
rep(`        if(chk.length) p.push('SMC에`,`        if(sh.length) p.push('SMC 재고가 모자란 품번: '+esc(sh.slice(0,4).join(', '))+(sh.length>4?' 외 '+(sh.length-4)+'줄':''));
        if(chk.length) p.push('SMC에`);
rep(`h='<span><b>SMC 재고</b> '+String(d`,`h='<span><b>재고</b> '+String(d`);
fs.writeFileSync(OUT,s); console.log('ok');
