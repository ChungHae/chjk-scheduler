  // ─── r380: E가 조회 — 견적에서 E가가 없는 SMC 품번을 모아 복사 → SMC 품번일괄조회 결과를 붙여넣으면 견적·가격표에 E가 반영 ───
  //  SMC E가는 로그인한 사람만 볼 수 있어 자동 조회하지 않는다(r268 참고). 우선 김재성 계정에만 보인다 — 모두에게 열려면 _EGA_USERS=null.
  var _EGA_USERS=['김재성'], _EGA_MAX=100;   // SMC 한도 200개. 한 번에 많이 넣으면 거절된 적이 있어 100개씩
  var _ega=null;
  function _egaOn(){ try{ return !!_authUser && !_isViewer() && (!_EGA_USERS || _EGA_USERS.indexOf(String(_authUser.name||'').trim())>=0); }catch(_e){ return false; } }
  function _egaPn(s){ return String(s==null?'':s).toUpperCase().replace(/\s+/g,''); }   // 글자가 정확히 같은 품번만 (AB1-1 과 AB11 은 다른 품번)
  function _egaNum(s){ var t=String(s==null?'':s).replace(/[,\s원]/g,''); return /^\d+(\.\d+)?$/.test(t)&&Number(t)>0?Number(t):null; }
  function _egaHas(c){ return c.e!=null && c.e!=='' && Number(c.e)>0; }
  async function _egaTable(){   // SMC 가격표를 새로 읽는다: 품번 → 줄들
    var m=(priceMakers||[]).find(function(x){ return String(x.name||'').toUpperCase().indexOf('SMC')>=0; });
    if(!_fbDbUrl || !m) throw new Error('SMC 가격표를 불러올 수 없습니다. 팀 동기화 연결을 확인해 주세요');
    try{ delete _priceBlobCache[m.id]; }catch(_e){}
    var rows=await _priceBlobGet(m.id); if(!Array.isArray(rows)) throw new Error('SMC 가격표를 읽지 못했습니다. 잠시 뒤 다시 눌러 주세요');
    var t=new Map(); rows.forEach(function(r){ var k=_egaPn(r&&r.spec); if(!k) return; if(t.has(k)) t.get(k).push(r); else t.set(k,[r]); }); return t;
  }
  function _egaTabE(rs){   // 가격표의 E가. 수량 구간마다 다르면 'multi'
    var v=null, multi=false; (rs||[]).forEach(function(r){ if(/차단/.test(String(r.st||''))) return; var e=_egaNum(r.ega); if(!e) return; if(v==null) v=e; else if(v!==e) multi=true; });
    return multi?'multi':v;
  }
  window.qEga=async function(){
    if(!_egaOn() || !_guardW() || (_ega&&_ega.busy)) return;
    if(!_qCart.some(function(c){ return String(c&&c.spec||'').trim(); })){ showInfoModal('E가 조회','먼저 규격을 적어 주세요.'); return; }
    var b=document.getElementById('qEgaBtn'); if(b){ b.disabled=true; b.textContent='확인 중…'; }
    var st=_ega={ list:[], filled:0, multi:[], skip:[], res:null, over:false, busy:true, msg:'', text:'', done:false };
    try{
      if(!_qPriceIdx) await _qBuildPriceIdx();   // 메이커 판별용
      var tab=await _egaTable(), seen=new Map(), fill=[];
      _qCart.forEach(function(c){
        if(!c || !String(c.spec||'').trim() || c.altOf || c.altOff || (c.disc!=null&&String(c.disc).trim()!=='')) return;
        var mk=_qhMakerOf(c); if(mk.cls!=='SMC' && mk.name) return;
        var k=_egaPn(c.spec), rs=tab.get(k), te=_egaTabE(rs);
        if(te==='multi'){ if(!_egaHas(c)) st.multi.push(k); return; }
        if(te){ if(!_egaHas(c)) fill.push([c,te]); return; }
        if(!/^[A-Z0-9][A-Z0-9\-\/.+#]*$/.test(k) || !/\d/.test(k) || k.length<3 || k.length>60 || /\s/.test(String(c.spec).trim())){ st.skip.push(String(c.spec).trim()); return; }
        if(!seen.has(k)){ var o={ pn:k, name:c.name||'', blocked:!!rs&&rs.some(function(r){ return /차단/.test(String(r.st||'')); }), smc:mk.cls==='SMC' }; seen.set(k,o); st.list.push(o); }
      });
      if(fill.length){ _qPushUndo(); fill.forEach(function(f){ f[0].e=f[1]; _qMarkPriceSrc(f[0]); st.filled++; }); _qCartSave(); }
    }catch(e){ _ega=null; renderQCart(); showInfoModal('E가 조회', String(e&&e.message||e)); return; }
    st.busy=false; renderQCart();
    if(!st.list.length){
      _ega=null; var m=[]; if(st.filled) m.push('가격표에 있는 E가를 '+st.filled+'줄에 채웠습니다.');
      if(st.multi.length) m.push('수량에 따라 E가가 다른 품번이라 채우지 않았습니다: '+st.multi.slice(0,8).join(', '));
      if(st.skip.length) m.push('SMC 품번 모양이 아니어서 뺐습니다: '+st.skip.slice(0,8).join(', '));
      m.push('SMC에서 새로 조회할 품번은 없습니다.'); showInfoModal('E가 조회', m.join('\n')); return;
    }
    _egaRender(); if(st.list.length<=_EGA_MAX) qEgaCopy(0);
  };
  window.qEgaCopy=function(k){
    if(!_ega) return; var part=_ega.list.slice(k*_EGA_MAX,(k+1)*_EGA_MAX).map(function(o){ return o.pn; }), txt=part.join('\n'), st=_ega;
    var done=function(ok){ if(_ega!==st) return; st.copy=ok?'<b style="color:#15803d">'+part.length+'개를 복사했습니다.</b>':'<span style="color:#b45309">자동으로 복사하지 못했습니다. 아래 품번을 직접 복사해 주세요.</span>'; st.show=ok?'':txt; _egaRender(); };
    try{ navigator.clipboard.writeText(txt).then(function(){ done(true); }, function(){ done(false); }); }catch(_e){ done(false); }
  };
  // ● 색: 초록 정품번 · 노랑 문의요망 · 보라 확인필요 · 빨강 공급불가
  function _egaColor(s){
    s=String(s||'').trim().toLowerCase(); var n={red:'no',green:'ok',lime:'ok',yellow:'ask',orange:'ask',gold:'ask',purple:'chk',violet:'chk',magenta:'chk'}; if(n[s]) return n[s];
    var m=s.match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/), h=s.match(/^#([0-9a-f]{6})$/), r,g,b;
    if(m){ r=+m[1]; g=+m[2]; b=+m[3]; } else if(h){ r=parseInt(h[1].slice(0,2),16); g=parseInt(h[1].slice(2,4),16); b=parseInt(h[1].slice(4),16); } else return '';
    if(Math.max(r,g,b)-Math.min(r,g,b)<60) return '';
    if(g>=r && g>b) return (r>200&&g>200)?'ask':'ok'; if(r>150&&g>110&&b<130) return 'ask'; if(b>90&&r>70&&g<b) return 'chk'; if(r>140&&g<110&&b<110) return 'no'; return '';
  }
  function _egaParse(text, html, list){
    var want=new Map(); list.forEach(function(o){ want.set(o.pn,o); }); var out=new Map(), off=1, rich=false;
    var put=function(pn, e, st, old){ var x=out.get(pn); if(!x) out.set(pn,{e:e, st:st, old:old}); else if(e && x.e && x.e!==e) x.st='dup'; else if(e && !x.e){ x.e=e; x.st=st; } };
    var stat=function(line, col, e){ return /공급\s*불가|품번\s*아님/.test(line)||(!e&&/사양/.test(line))?'no':(/문의/.test(line)?'ask':(col||'')); };
    var row=function(cells, col){   // 칸이 나뉜 줄: 품번 칸 바로 다음(머리줄이 있으면 E가격 칸)이 E가. 비어 있으면 가격 없음 — 뒤의 재고 숫자를 E가로 읽지 않는다
      var p=cells.findIndex(function(x){ return /^품번$/.test(x); }), h=cells.findIndex(function(x){ return /^E\s*가격?$/i.test(x); }); if(p>=0&&h>p){ off=h-p; return; }
      for(var i=0;i<cells.length;i++){ var pn=_egaPn(cells[i]); if(!want.has(pn)){ pn=_egaPn(cells[i].split(/\s/)[0]); if(!want.has(pn)) continue; }
        var rest=cells.slice(i+1); if(rest.some(function(x){ return x; })) rich=true;
        var bin=rest.findIndex(function(x){ return /^[A-Z]*\s*\([\d,]*\)$/i.test(x); }), e=_egaNum(cells[i+off]); if(bin>=0 && bin<off) e=null;
        var line=rest.join(' '); put(pn, e, stat(line,col,e), /구형/.test(line)); return; }
    };
    if(html){ try{
      var d=new DOMParser().parseFromString(html,'text/html');
      d.querySelectorAll('tr').forEach(function(tr){
        var cells=[].map.call(tr.children,function(td){ var t=td.textContent.replace(/\s+/g,' ').trim(), i=!t&&td.querySelector('input[value]'); return i?i.getAttribute('value').trim():t; }), col='';
        [].some.call(tr.querySelectorAll('*'),function(el){ if(el.children.length || !/^[●○■◆]$/.test(el.textContent.trim())) return false; for(var x=el;x&&x!==tr&&!col;x=x.parentElement) col=_egaColor(x.style&&x.style.color)||_egaColor(x.getAttribute('color')); return true; });
        row(cells,col);
      });
    }catch(_e){} }
    if(!out.size){ off=1; String(text||'').split(/\r?\n/).forEach(function(l){ if(l.indexOf('\t')>=0) row(l.split('\t').map(function(x){ return x.trim(); }),''); }); }
    if(!out.size){   // 칸 구분이 없는 글: '품번 10,080 (0) …' 처럼 바로 뒤가 BIN 괄호인 숫자만 E가로 믿는다
      var tk=String(text||'').split(/\s+/).filter(Boolean), at=[]; tk.forEach(function(t,i){ if(want.has(_egaPn(t))) at.push(i); });
      at.forEach(function(p,j){ var seg=tk.slice(p+1, j+1<at.length?at[j+1]:tk.length); if(seg.length>1) rich=true;
        var e=/^[A-Z]*\([\d,]*\)$/i.test(seg[1]||'')?_egaNum(seg[0]):null, line=seg.join(' '); put(_egaPn(tk[p]), e, stat(line,'',e), /구형/.test(line)); });
    }
    return { map:out, rich:rich };
  }
  function _egaRead(text, html){
    var st=_ega; if(!st || st.busy) return; var r=_egaParse(text, html, st.list); st.done=false;
    if(!r.map.size){ st.msg='<span style="color:#b45309">붙여넣은 글에서 이 견적의 품번을 찾지 못했습니다. SMC 결과 표를 첫 줄부터 끝까지 끌어 복사했는지 확인해 주세요.</span>'; _egaRender(); return; }
    if(!r.rich){ st.msg='<span style="color:#b45309">SMC 결과가 아니라 품번 목록이 붙었습니다. SMC에서 [실행하기]를 누른 뒤 나온 결과 표를 복사해 주세요.</span>'; _egaRender(); return; }
    st.res=st.res||new Map(); r.map.forEach(function(v,k){ st.res.set(k,{ e:v.e, st:v.st, old:v.old, on:!!v.e&&(v.st===''||v.st==='ok') }); });   // 100개씩 나눠 붙여도 쌓인다
    st.msg=''; _egaRender();
  }
  window.qEgaPaste=function(ev){ var d=ev.clipboardData; if(!d) return; ev.preventDefault(); ev.stopPropagation(); _egaRead(d.getData('text/plain'), d.getData('text/html')); };
  window.qEgaTog=function(i, on){ var o=_ega&&_ega.list[i], r=o&&_ega.res&&_ega.res.get(o.pn); if(r){ r.on=!!on; _egaRender(); } };
  window.qEgaOver=function(on){ if(_ega){ _ega.over=!!on; _egaRender(); } };
  window.qEgaClose=function(){ if(_ega&&_ega.busy) return; _ega=null; var o=document.getElementById('egaOverlay'); if(o) o.style.display='none'; };
  function _egaPlan(){   // 지금 반영하면 바뀌는 것
    var p={ items:[], fill:0, diff:0, tab:0 }; if(!_ega||!_ega.res) return p;
    _ega.list.forEach(function(o){ var r=_ega.res.get(o.pn); if(!r||!r.e||!r.on) return; p.items.push({ pn:o.pn, name:o.name, e:r.e, blocked:o.blocked }); if(!o.blocked) p.tab++;
      _qCart.forEach(function(c){ if(!c||_egaPn(c.spec)!==o.pn) return; if(!_egaHas(c)) p.fill++; else if(Number(c.e)!==r.e) p.diff++; }); });
    return p;
  }
  window.qEgaApply=async function(){
    var st=_ega; if(!st||st.busy||!_egaOn()||!_guardW()) return; var p=_egaPlan(); if(!p.items.length) return;
    st.busy=true; st.msg='반영하는 중…'; _egaRender();
    var n=0, m=0, err='';
    // 견적
    _qPushUndo(); var sus=_qgSuspend; _qgSuspend=true;
    try{ p.items.forEach(function(it){ _qCart.forEach(function(c,i){ if(!c||_egaPn(c.spec)!==it.pn) return;
      if(!_egaHas(c)){ c.e=it.e; _qMarkPriceSrc(c); n++; } else if(st.over && Number(c.e)!==it.e){ qCartField(i,'e',String(it.e)); n++; } }); }); }
    finally{ _qgSuspend=sus; }
    _qCartSave();
    // 가격표: 방금 새로 읽어, 그 사이 등록된 품번과 차단품은 건드리지 않는다
    try{
      var tab=await _egaTable(), add=p.items.filter(function(it){ if(it.blocked) return false; var rs=tab.get(it.pn); return !rs || (!_egaTabE(rs) && !rs.some(function(r){ return r.qr || /차단/.test(String(r.st||'')); })); });
      if(add.length){ await _smcRegisterMany(add.map(function(it){ var q=(smcQueue||[]).find(function(x){ return x && (x.status||'wait')==='wait' && _egaPn(x.spec)===it.pn; }); return { q:q||{spec:it.pn, name:it.name}, e:it.e }; })); m=add.length; await _qBuildPriceIdx(); }
    }catch(e){ err=String(e&&e.message||e); }
    st.busy=false; st.done=!err; renderQCart(); if(_ega!==st) return;
    st.msg=(err?'<span style="color:#b45309">견적 '+n+'줄에는 넣었지만 가격표에는 넣지 못했습니다. [반영]을 다시 눌러 주세요. ('+esc(err)+')</span>':'<b style="color:#15803d">견적 '+n+'줄에 E가를 넣고, 가격표에 '+m+'건을 등록했습니다.</b>'+(n?' 견적은 저장해야 남습니다.':''));
    _egaRender();
  };
  function _egaRender(){
    var st=_ega; if(!st) return; var L=st.list, P=_egaPlan(), h='', S='border:1px solid #1B3A6B;border-radius:0;font:inherit;font-size:12.5px;font-weight:700;padding:5px 12px;cursor:pointer;';
    var btn=function(f,t,main,dis){ return '<button type="button" onclick="'+f+'" '+(dis?'disabled ':'')+'style="'+S+(main?'background:#1B3A6B;color:#fff;':'background:#fff;color:#1B3A6B;')+(dis?'opacity:.5;cursor:default;':'')+'">'+t+'</button>'; };
    var step=function(n,t){ return '<div style="font-weight:700;color:#14305c;margin:16px 0 6px">'+n+' '+t+'</div>'; };
    var cp=''; for(var k=0;k*_EGA_MAX<L.length;k++) cp+=btn('qEgaCopy('+k+')', L.length>_EGA_MAX?(k*_EGA_MAX+1)+'~'+Math.min(L.length,(k+1)*_EGA_MAX)+'번 복사':'품번 '+L.length+'개 복사')+' ';
    var note=[]; if(st.filled) note.push('가격표에 있던 E가 '+st.filled+'줄은 이미 채웠습니다.'); if(st.multi.length) note.push('수량에 따라 E가가 달라 채우지 않은 품번: '+esc(st.multi.slice(0,5).join(', '))); if(st.skip.length) note.push('품번 모양이 아니어서 뺀 줄: '+esc(st.skip.slice(0,5).join(', '))+(st.skip.length>5?' 외 '+(st.skip.length-5)+'줄':''));
    if(note.length) h+='<div style="padding:10px 14px;border:1px solid #bfdbfe;background:#eff6ff;color:#1e3a8a;font-size:13px">'+note.join('<br>')+'</div>';
    h+=step('①','E가가 없는 품번 '+L.length+'개 복사')+'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'+cp+'<span>'+(st.copy||'')+'</span></div>'+(st.show?'<textarea readonly onfocus="this.select()" style="width:100%;height:70px;box-sizing:border-box;border:1px solid #d3dce6;border-radius:0;margin-top:6px;font-size:12px">'+esc(st.show)+'</textarea>':'')
      +step('②','SMC 전산에서 조회')+'<div><a href="'+_SMC_BULK_URL+'" target="_blank" rel="noopener" style="color:#1B3A6B;font-weight:700">SMC 품번일괄조회 열기</a> (SMC 전산에 로그인되어 있어야 합니다. 안 열리면 제품정보 › 빨간 [품번일괄조회])<br>[전체삭제] → 첫 칸에 Ctrl+V → [실행하기]</div>'
      +step('③','결과 붙여넣기')+'<textarea id="egaPaste" onpaste="qEgaPaste(event)" oninput="this.value=\'\'" '+(st.busy?'disabled ':'')+'placeholder="SMC 결과 표를 끌어서 복사한 뒤, 여기를 누르고 Ctrl+V" style="width:100%;height:44px;box-sizing:border-box;padding:11px 12px;border:1px solid #1B3A6B;border-radius:0;font:inherit;font-size:13px;resize:none"></textarea>';
    if(st.msg) h+='<div id="egaMsg" style="margin-top:8px">'+st.msg+'</div>';
    if(st.res){
      var th=function(t,a){ return '<th style="position:sticky;top:0;background:#fafafa;color:#888;font-weight:500;font-size:12px;padding:7px 10px;text-align:'+(a||'center')+';border-bottom:1px solid #d3dce6;border-left:1px solid #e4e9f0">'+t+'</th>'; }, td=function(t,a,x){ return '<td style="padding:6px 10px;border-top:1px solid #e4e9f0;border-left:1px solid #e4e9f0;text-align:'+(a||'left')+';'+(x||'')+'">'+t+'</td>'; };
      h+='<div style="margin:12px -20px 0;max-height:300px;overflow:auto;border-top:1px solid #d3dce6;border-bottom:1px solid #d3dce6"><table id="egaTbl" style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr>'+th('반영')+th('품번')+th('견적 E가')+th('SMC E가')+th('상태')+'</tr></thead><tbody>'+L.map(function(o,i){
        var r=st.res.get(o.pn), qs=[]; _qCart.forEach(function(c){ if(c&&_egaPn(c.spec)===o.pn&&_egaHas(c)&&qs.indexOf(Number(c.e))<0) qs.push(Number(c.e)); });
        var s=!r?'아직 결과 없음':(r.st==='dup'?'결과에 가격이 두 가지 — 확인 필요':(!r.e?(r.st==='no'?'공급 불가 표시':(r.st==='ask'?'SMC 문의 필요':(o.smc?'SMC에 E가 없음 — 문의 필요':'SMC에 E가 없음 — 타사 제품일 수 있음'))):(r.st==='ask'?'문의 필요 표시':(r.st==='chk'?'확인 필요 표시':(r.st==='no'?'공급 불가 표시':'확인됨'))))); if(r&&r.old) s+=' · 구형 품번'; if(o.blocked) s+=' · 가격표 차단품(견적에만 반영)';
        return '<tr>'+td(r&&r.e?'<input type="checkbox" '+(r.on?'checked ':'')+(st.busy?'disabled ':'')+'onchange="qEgaTog('+i+',this.checked)">':'','center','border-left:none;width:44px')+td(esc(o.pn),'left','font-weight:700;color:#14305c')+td(qs.map(_qFmt).join(' / ')||'-','right')+td(r&&r.e?_qFmt(r.e):'-','right',r&&r.e&&qs.length&&qs.some(function(q){ return q!==r.e; })?'color:#b45309;font-weight:700':'')+td(s,'left',r&&r.e&&(r.st===''||r.st==='ok')?'color:#15803d':'color:#6b7280')+'</tr>'; }).join('')+'</tbody></table></div>';
      h+='<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:12px">'+(P.diff||st.over?'<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="egaOver" '+(st.over?'checked ':'')+'onchange="qEgaOver(this.checked)">견적에 이미 적힌 E가 '+P.diff+'줄도 SMC 값으로 바꾸기 (DC율·마진율 유지)</label>':'')+'<span style="flex:1"></span>'+(st.done?btn('qEgaClose()','닫기',true):btn('qEgaApply()','반영 (견적 '+(P.fill+(st.over?P.diff:0))+'줄 · 가격표 '+P.tab+'건)',true,st.busy||!P.items.length))+'</div>';
    }
    var ov=_mailOverlay('egaOverlay','<div style="padding:0 20px;min-height:44px;border-bottom:1px solid #e5e5e5;display:flex;justify-content:space-between;align-items:center"><span style="font-size:14px;font-weight:700;color:#14305c">E가 조회</span>'+btn('qEgaClose()','닫기',false,st.busy)+'</div><div style="padding:14px 20px 18px;font-size:13px;color:#374151;line-height:1.7">'+h+'</div>',820);
    ov.firstChild.style.borderRadius='0'; var t=document.getElementById('egaPaste'); if(t && !st.res && !st.busy) t.focus();
  }
