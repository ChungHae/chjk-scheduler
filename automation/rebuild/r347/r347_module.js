  // ─── r347: 세금계산서 바로 발행 (팝빌 → 국세청) + 화면을 견적·발주 디자인으로 ───
  //  발행은 메일 Worker(v6) 의 /tax/* 가 한다. 팝빌 키는 Worker 비밀값에만 있고 이 화면은 모른다.
  //  문서번호 = 명세서 id + '-' + 차수. 같은 번호는 팝빌이 두 번 받지 않으므로 다시 눌러도 한 장만 나간다. 발행 취소 뒤에만 차수가 오른다.
  var _stx={ L:[], live:null, running:false, checked:false };
  function _stKey(x){ return x.id+'-'+(x.taxRev||1); }
  function _stIssued(x){ return !!(x&&x.tax&&x.tax.st==='issued'); }
  function _stAuto(x){ return !!(x&&x.tax&&x.tax.via==='popbill'&&(x.tax.st==='issued'||x.tax.st==='mock')); }
  function _stLate(date){ var m=/^(\d{4})-(\d{2})/.exec(date||''); if(!m) return false; var y=Number(m[1]), n=Number(m[2])+1; if(n>12){ n=1; y++; } return _stToday()>(y+'-'+('0'+n).slice(-2)+'-10'); }   // 발급 기한 = 다음 달 10일
  async function _stTaxCall(path, body){
    var cfg=await _mailLoadCfg(); if(!cfg||!cfg.url||!cfg.key) throw new Error('메일 서버 설정이 없습니다. 견적 > [메일 설정]에서 주소와 열쇠를 먼저 넣어 주세요.');
    var r; try{ r=await fetch(_mailUrl(cfg,'/tax/'+path), {method:'POST', headers:{'Content-Type':'application/json','X-Mail-Key':cfg.key}, body:JSON.stringify(body)}); }catch(e){ throw new Error('발행 서버에 연결하지 못했습니다.'); }
    var j=null; try{ j=await r.json(); }catch(_j){}
    if(r.status===404||(j&&j.error==='not found')) throw new Error('발행 서버가 옛 버전입니다. Cloudflare chjk-mail 에 새 worker.js 를 붙여넣어 주세요.');
    if(!j||!j.ok) throw new Error((j&&j.error)||('HTTP '+r.status));
    return j;
  }
  async function _stTaxSave(x){   // 세금계산서 칸만 고친다 (다른 사람이 고친 품목을 덮지 않게)
    var r=await _fbFetch(_stUrl(x.id), {method:'PATCH', body:JSON.stringify({tax:x.tax||null, taxRev:x.taxRev||1})}); if(!r||!r.ok) throw new Error('발행 표시 저장 실패');
    var i=(_st.list||[]).findIndex(function(s){ return s.id===x.id; }); if(i>=0){ _st.list[i].tax=x.tax; _st.list[i].taxRev=x.taxRev||1; }
    if(_st.cur&&_st.cur.id===x.id){ _st.cur.tax=x.tax?JSON.parse(JSON.stringify(x.tax)):null; _st.cur.taxRev=x.taxRev||1; }
  }
  function _stTaxInv(d){
    var S=_stSup(d.branch), t=_stTot(d);
    return { date:d.date, claim:d.claim==='01'?'01':'02', zero:!!d.taxFree, memo:d.memo||'', supply:t.supply, tax:t.tax,
      supplier:{ name:S.corp, ceo:S.ceo, addr:S.addr, uptae:S.uptae, jongmok:S.jongmok, tel:S.tel, mail:S.mail, person:(_authUser&&_authUser.name)||'' },
      buyer:{ biz:d.biz||'', sub:d.sub||'', name:d.vname||'', ceo:d.ceo||'', addr:d.addr||'', uptae:d.uptae||'', jongmok:d.jongmok||'', email:d.email||'' },
      lines:_stRealLines(d).map(function(l){ var x=_stLine(l); return { name:l.name||l.spec||'', spec:l.name?(l.spec||''):'', qty:_stN(l.qty), price:_stN(l.price), supply:x.supply, tax:d.taxFree?0:x.tax, note:l.note||'' }; }) };
  }
  function _stxProblems(d){ var p=_stHtProblems(d).map(function(s){ return s+' 없음'; }); if(d.date>_stToday()) p.push('작성일자가 미래'); if(_stTot(d).supply<0) p.push('금액이 마이너스'); return p; }
  function _stxHead(t){ return '<div class="stx-hd"><span>'+t+'</span><button type="button" class="stx-x" onclick="stTaxClose()" aria-label="닫기">×</button></div>'; }
  function _stxOpen(html, w){ var ov=_mailOverlay('stTaxOv', html, w||720); var b=ov.firstChild; if(b){ b.style.borderRadius='0'; b.classList.add('stx'); } }
  window.stTaxClose=function(){ if(_stx.running) return; var ov=document.getElementById('stTaxOv'); if(ov) ov.style.display='none'; };
  // ── 발행: 확인 창 → 한 건씩 ──
  window.stTaxIssue=async function(one){
    if(typeof _guardW==='function' && !_guardW()) return; if(_stx.running) return;
    var ids;
    if(one){ if(!(await stSave(true))) return; ids=[_st.cur.id]; renderStmtPage(); } else ids=Object.keys(_st.sel).filter(function(k){ return _st.sel[k]; });
    if(!ids.length){ showInfoModal('세금계산서','목록에서 발행할 거래명세서를 체크해 주세요.'); return; }
    _stxOpen(_stxHead('세금계산서 발행')+'<div class="stx-p">확인하는 중…</div>');
    try{
      var L=[]; for(var i=0;i<ids.length;i++){ var r=await _fbFetch(_stUrl(ids[i])); if(!r||!r.ok) throw new Error('거래명세서를 다시 읽지 못했습니다.'); var x=await r.json(); if(x&&x.id) L.push(x); }   // 다른 사람이 방금 발행했을 수 있어 새로 읽는다
      var done=L.filter(_stIssued); L=L.filter(function(x){ return !_stIssued(x); });
      if(!L.length) throw new Error('이미 발행한 명세서입니다.');
      L.sort(function(a,b){ return String(a.date).localeCompare(String(b.date))||String(a.no).localeCompare(String(b.no)); });
      var brs=L.map(function(x){ return x.branch==='화성'?'화성':'서울'; }).filter(function(b,i,a){ return a.indexOf(b)===i; }), live=null, warn=[];
      for(var k=0;k<brs.length;k++){ var p=await _stTaxCall('ping',{branch:brs[k]}); live=p.live; if(p.certError) warn.push(brs[k]+' 인증서: '+p.certError); }
      var bad=L.filter(function(x){ return _stxProblems(x).length; }), xl=L.filter(function(x){ return x.tax&&x.tax.st==='exported'; }), late=L.filter(function(x){ return _stLate(x.date); });
      if(done.length) warn.push('이미 발행한 '+done.length+'건은 뺐습니다.');
      if(xl.length) warn.push('홈택스 엑셀을 만든 적이 있는 명세서가 '+xl.length+'건 있습니다. 홈택스에서 이미 발급했다면 두 번 발행됩니다.');
      if(late.length) warn.push('발급 기한(다음 달 10일)이 지난 명세서가 '+late.length+'건 있습니다. 발행하면 지연발급 가산세가 붙을 수 있습니다.');
      if(bad.length) warn.push('빠진 정보가 있는 '+bad.length+'건은 발행하지 않습니다. 명세서를 열어 채워 주세요.');
      _stx.L=L.filter(function(x){ return !_stxProblems(x).length; }); _stx.live=live;
      var sum=0; _stx.L.forEach(function(x){ sum+=_stTot(x).total; });
      _stxOpen(_stxHead('세금계산서 발행')
        +'<div class="stx-mode '+(live?'live':'mock')+'">'+(live?'<b>실제 발행</b> · 국세청에 신고되고 거래처 메일로 계산서가 갑니다.':'<b>테스트 발행</b> · 국세청에 신고되지 않고 거래처에 메일도 가지 않습니다.')+'</div>'
        +(warn.length?'<div class="stx-warn">'+warn.map(function(w){ return '<div>'+esc(w)+'</div>'; }).join('')+'</div>':'')
        +'<div class="stx-tw"><table><thead><tr><th>작성일자</th><th>공급자</th><th>공급받는자</th><th>사업자번호</th><th>받는 메일</th><th>공급가액</th><th>세액</th><th>합계</th><th>결과</th></tr></thead><tbody>'
        +L.map(function(x){ var t=_stTot(x), pr=_stxProblems(x); return '<tr data-x="'+_stA(x.id)+'"><td>'+esc(x.date)+'</td><td>'+esc(x.branch||'서울')+'</td><td><b>'+esc(x.vname)+'</b></td><td>'+esc(_stBiz(x.biz))+'</td><td>'+(x.email?esc(x.email):'<span class="dim">없음</span>')+'</td><td class="r">'+_stF(t.supply)+'</td><td class="r">'+_stF(t.tax)+'</td><td class="r"><b>'+_stF(t.total)+'</b></td><td class="res">'+(pr.length?'<span class="ng">'+esc(pr.join(' · '))+'</span>':'<span class="dim">대기</span>')+'</td></tr>'; }).join('')
        +'</tbody></table></div><div class="stx-ft"><span>'+_stx.L.length+'건 · 합계 <b>'+_stF(sum)+'</b>원</span><span style="flex:1"></span><button type="button" class="btn" onclick="stTaxClose()">닫기</button>'
        +(_stx.L.length?'<button type="button" class="btn stx-go" id="stxGo" onclick="stTaxRun()">'+(live?_stx.L.length+'건 발행':_stx.L.length+'건 테스트 발행')+'</button>':'')+'</div>', 980);
    }catch(e){ _stxOpen(_stxHead('세금계산서 발행')+'<div class="stx-p ng">'+esc(e.message||String(e))+'</div><div class="stx-ft"><span style="flex:1"></span><button type="button" class="btn" onclick="stTaxSet()">발행 설정</button><button type="button" class="btn" onclick="stTaxClose()">닫기</button></div>'); }
  };
  window.stTaxRun=async function(){
    if(_stx.running||!_stx.L.length) return; _stx.running=true; var go=document.getElementById('stxGo'); if(go){ go.disabled=true; go.textContent='발행 중…'; }
    var L=_stx.L, ok=0; _stx.L=[];
    for(var i=0;i<L.length;i++){
      var x=L[i], td=document.querySelector('#stTaxOv tr[data-x="'+x.id+'"] .res'), put=function(c,s){ if(td) td.innerHTML='<span class="'+c+'">'+esc(s)+'</span>'; };
      put('dim','발행 중…');
      try{
        var j=await _stTaxCall('issue',{branch:x.branch==='화성'?'화성':'서울', key:_stKey(x), live:_stx.live, late:_stLate(x.date), inv:_stTaxInv(x)});
        x.tax={ st:j.live?'issued':'mock', via:'popbill', at:Date.now(), by:(_authUser&&_authUser.name)||'', nts:j.nts||'', key:_stKey(x), sc:300 }; ok++; delete _st.sel[x.id];
        try{ await _stTaxSave(x); put('good',(j.live?'발행 ':'테스트 발행 ')+(j.nts||'')); }
        catch(_s){ put('ng','발행은 됐지만 표시를 저장하지 못했습니다. 다시 발행을 누르면 새로 나가지 않고 표시만 맞춥니다.'); }
      }catch(e){ put('ng', e.message||String(e)); }
    }
    _stx.running=false; if(go) go.remove();
    _st.msg=(ok===L.length?'<span style="color:#15803d">':'<span style="color:#b45309">')+(_stx.live?'세금계산서 ':'테스트 발행 ')+ok+'건 완료'+(ok<L.length?' · '+(L.length-ok)+'건은 발행하지 못했습니다':'')+'</span>'; renderStmtPage();
  };
  // ── 국세청 전송 상태 · 취소 · 보기 ──
  window.stTaxRefresh=async function(silent){
    var P=(_st.list||[]).filter(function(x){ return _stAuto(x)&&!(x.tax.sc>=304); }); if(!P.length){ if(!silent){ _st.msg='새로 확인할 계산서가 없습니다.'; renderStmtPage(); } return; }
    var n=0;
    try{ for(var b=0;b<2;b++){ var br=b?'화성':'서울', B=P.filter(function(x){ return (x.branch==='화성'?'화성':'서울')===br; });
      for(var i=0;i<B.length;i+=50){ var G=B.slice(i,i+50), j=await _stTaxCall('info',{branch:br, keys:G.map(function(x){ return x.tax.key; })});
        for(var k=0;k<G.length;k++){ var x=G[k]; if((x.tax.st==='issued')!==!!j.live) continue; var it=j.items.find(function(t){ return t.key===x.tax.key; }); if(!it||!it.stateCode||it.stateCode===x.tax.sc) continue;
          var y={ id:x.id, taxRev:x.taxRev||1, tax:Object.assign({},x.tax,{ sc:it.stateCode, nts:it.nts||x.tax.nts, err:it.errCode||'' }) }; if(it.stateCode===600){ y.tax.st='canceled'; y.taxRev++; } await _stTaxSave(y); n++; } } }
      if(!silent||n) _st.msg='<span style="color:#15803d">국세청 전송 상태를 확인했습니다'+(n?' ('+n+'건 바뀜)':'')+'.</span>';
    }catch(e){ if(!silent) _st.msg='<span style="color:#dc2626">'+esc(e.message||String(e))+'</span>'; }
    if((!silent||n)&&!_st.cur) renderStmtPage();
  };
  window.stTaxCancel=async function(id){
    if(typeof _guardW==='function' && !_guardW()) return;
    var x=(_st.list||[]).find(function(s){ return s.id===id; }); if(!_stAuto(x)) return;
    if(!confirm((x.vname||'')+' '+(x.date||'')+' 세금계산서 발행을 취소할까요?\n국세청으로 전송되기 전에만 취소됩니다.')) return;
    try{ await _stTaxCall('cancel',{branch:x.branch==='화성'?'화성':'서울', key:x.tax.key}); await _stTaxSave({ id:x.id, taxRev:(x.taxRev||1)+1, tax:Object.assign({},x.tax,{ st:'canceled', sc:600, cat:Date.now() }) }); _st.msg='<span style="color:#15803d">발행을 취소했습니다.</span>'; }
    catch(e){ showInfoModal('발행 취소', (e.message||String(e))+'\n\n이미 국세청으로 전송된 계산서는 취소할 수 없고 수정세금계산서를 발행해야 합니다.'); }
    renderStmtPage();
  };
  async function _stxGo(body){ var w=window.open('', '_blank'); if(!w){ showInfoModal('세금계산서','팝업이 차단되었습니다. 이 사이트의 팝업을 허용해 주세요.'); return; } try{ var j=await _stTaxCall('url', body); w.location.href=j.url; }catch(e){ w.close(); showInfoModal('세금계산서', e.message||String(e)); } }
  window.stTaxView=function(id){ var x=(_st.list||[]).find(function(s){ return s.id===id; }); if(_stAuto(x)) _stxGo({branch:x.branch==='화성'?'화성':'서울', what:'view', key:x.tax.key}); };
  window.stTaxUrl=function(b, what){ if(!_isAdmin()){ showInfoModal('권한','관리자만 할 수 있습니다.'); return; } _stxGo({branch:b?'화성':'서울', what:what}); };
  // ── 발행 설정: 연결 상태 + 공급자 업태·종목 ──
  window.stTaxSet=async function(){
    if(!_isAdmin()){ showInfoModal('권한','발행 설정은 관리자만 할 수 있습니다.'); return; }
    var BR=['서울','화성'], row=function(b,i){ var S=_stSup(b); return '<tr><td><b>'+b+'</b><div class="dim">'+esc(_stBiz(S.biz))+'</div></td><td id="stxS'+i+'"><span class="dim">확인 중…</span></td><td class="in"><input id="stxU'+i+'" value="'+_stA(S.uptae)+'"></td><td class="in"><input id="stxJ'+i+'" value="'+_stA(S.jongmok)+'"></td><td><button type="button" class="btn" onclick="stTaxUrl('+i+',\'cert\')">인증서 등록</button> <button type="button" class="btn" onclick="stTaxUrl('+i+',\'charge\')">포인트 충전</button></td></tr>'; };
    _stxOpen(_stxHead('세금계산서 발행 설정')+'<div class="stx-tw"><table><thead><tr><th>공급자</th><th>연결 상태</th><th>업태</th><th>종목</th><th>팝빌</th></tr></thead><tbody>'+BR.map(row).join('')+'</tbody></table></div>'
      +'<div class="stx-p dim">업태·종목은 사업자등록증에 적힌 대로 넣어 주세요. 계산서와 거래명세서에 그대로 찍힙니다.</div>'
      +'<div class="stx-ft"><span id="stxMsg"></span><span style="flex:1"></span><button type="button" class="btn" onclick="stTaxClose()">닫기</button><button type="button" class="btn stx-go" onclick="stTaxSetSave()">저장</button></div>', 860);
    BR.forEach(async function(b,i){ var h; try{ var p=await _stTaxCall('ping',{branch:b}); h='<b class="'+(p.live?'good':'mk')+'">'+(p.live?'실제 발행':'테스트 발행')+'</b><div class="dim">건당 '+(p.unitCost==null?'?':_stF(p.unitCost))+'원 · 남은 포인트 '+(p.point==null?'?':_stF(p.point))+'</div>'+(p.certError?'<div class="ng">인증서: '+esc(p.certError)+'</div>':'<div class="dim">인증서 만료 '+esc(String(p.certExpire||'').replace(/(\d{4})(\d{2})(\d{2})/,'$1-$2-$3'))+'</div>'); }catch(e){ h='<span class="ng">'+esc(e.message||String(e))+'</span>'; } var el=document.getElementById('stxS'+i); if(el) el.innerHTML=h; });
  };
  window.stTaxSetSave=async function(){
    var sup={}; ['서울','화성'].forEach(function(b,i){ sup[b]={ uptae:(document.getElementById('stxU'+i).value||'').trim(), jongmok:(document.getElementById('stxJ'+i).value||'').trim() }; });
    var m=document.getElementById('stxMsg'); try{ await _fbPutOk(_stUrl('_cfg'), {sup:sup}, '발행 설정'); _st.cfg={sup:sup}; m.innerHTML='<span class="good">저장했습니다.</span>'; }catch(e){ m.innerHTML='<span class="ng">'+esc(e.message||String(e))+'</span>'; }
  };
  function _stTotHtml(t){ return '공급가액 <b>'+_stF(t.supply)+'</b> · 세액 <b>'+_stF(t.tax)+'</b> · 합계 <b style="font-size:16px;color:#1B3A6B">'+_stF(t.total)+'</b>원'; }
  function _stTaxBadge(x){ var t=x.tax, c=function(k,s){ return '<span class="stx-b '+k+'" title="'+_stA(t.nts?('승인번호 '+t.nts):'')+'">'+s+'</span>'; };
    if(!t||!t.st) return '<span style="color:#9ca3af">미발행</span>';
    if(t.st==='mock') return c('mk','테스트 발행'); if(t.st==='canceled') return c('gr','발행 취소'); if(t.st==='exported') return c('mk','엑셀 만듦');
    if(t.st==='issued'&&t.sc===305) return c('bad','국세청 반려'); if(t.st==='issued'&&t.sc===304) return c('ok','국세청 전송 완료'); return c('ok','발행 완료'); }
  window.renderStmtPage=function(){
    var pg=document.getElementById('pageStmt'); if(!pg) return;
    if(!_st.list){ pg.innerHTML='<div style="padding:30px;text-align:center;color:#9ca3af">불러오는 중…</div>'; _stLoad().then(function(){ if(!_st.list) _st.list=[]; renderStmtPage(); }); return; }
    if(!_stx.checked){ _stx.checked=true; setTimeout(function(){ stTaxRefresh(true); }, 500); }
    var msg=_st.msg?'<div class="st-msg">'+_st.msg+'</div>':'', B=function(fn,t,c,x){ return '<button type="button" class="btn po-tbtn '+(c||'')+'" onclick="'+fn+'" '+(x||'')+'>'+t+'</button>'; };
    if(!_st.cur){   // ── 목록 ──
      var L=_stListView(), n=Object.keys(_st.sel).filter(function(k){ return _st.sel[k]; }).length;
      var rows=L.slice(0,200).map(function(x){ var iss=_stIssued(x), au=_stAuto(x), l0=(x.lines||[])[0]||{}, m=(x.lines||[]).length, q="('"+x.id+"')";
        return '<tr><td class="c"><input type="checkbox" '+(_st.sel[x.id]&&!iss?'checked':'')+(iss?' disabled':'')+' onchange="stSel(\''+x.id+'\',this.checked)" aria-label="선택"></td><td class="c">'+esc(x.date||'')+'</td><td class="c st-d">'+esc(x.no||'')+'</td><td class="c">'+esc(x.branch||'서울')+'</td>'
          +'<td><a href="javascript:;" onclick="stOpen'+q+'" class="st-v">'+esc(x.vname||'')+'</a></td><td>'+esc(l0.name||l0.spec||'')+(m>1?' 외 '+(m-1)+'건':'')+'</td><td class="r">'+_stF(x.supply)+'</td><td class="r">'+_stF(x.taxAmt)+'</td><td class="r"><b>'+_stF(x.total)+'</b></td>'
          +'<td class="c">'+_stTaxBadge(x)+'</td><td class="c st-d">'+esc(x.by||'')+'</td><td class="st-act">'
          +(au?B('stTaxView'+q,'보기')+(x.tax.sc===300?B('stTaxCancel'+q,'발행 취소'):''):'')+B('stCopy'+q,'복사')
          +(au&&iss?'':(iss?B("stTaxMark('"+x.id+"','')",'발행 표시 풀기'):B("stTaxMark('"+x.id+"','issued')",'발행 완료 표시')+B('stDelete'+q,'삭제')))+'</td></tr>'; }).join('');
      pg.innerHTML='<div class="po-wrap"><div class="po-toolbar"><span class="po-lb">세금계산서</span><span class="po-div"></span><input id="stQ" class="po-flat" value="'+_stA(_st.q)+'" placeholder="업체명·번호·날짜 검색" oninput="stSearch(this.value)"><span class="po-cnt">'+L.length+'건</span><span style="flex:1"></span>'
        +B('stNew()','+ 새 거래명세서')+B('stTaxRefresh()','전송 상태 확인')+B('stHtExport()','홈택스 엑셀'+(n?' ('+n+')':''),'','id="stHtBtn" title="수수료 없이 홈택스 일괄발급에 직접 올릴 때"')+B('stHtHelp()','?','','title="홈택스 엑셀로 발급하는 순서"')+B('stTaxSet()','설정')+B('stTaxIssue()','세금계산서 발행'+(n?' ('+n+')':''),'st-go','id="stGoBtn"')+'</div>'+msg
        +'<div class="po-sec" style="margin-top:'+(msg?'0':'24px')+'"><div class="po-tw"><table class="po-tbl"><thead><tr><th style="width:34px"><input type="checkbox" onchange="stSelAll(this.checked)" aria-label="미발행 전체 선택"></th><th>거래일자</th><th>번호</th><th>공급자</th><th>업체</th><th>품목</th><th>공급가액</th><th>세액</th><th>합계</th><th>세금계산서</th><th>작성</th><th></th></tr></thead><tbody>'
        +(rows||'<tr><td colspan="12" class="po-emp">'+(_st.q?'검색 결과가 없습니다.':'아직 거래명세서가 없습니다. [+ 새 거래명세서]로 시작하세요.')+'</td></tr>')+'</tbody></table></div></div></div>';
      return;
    }
    // ── 작성 화면 ──
    var d=_st.cur, t=_stTot(d), S=_stSup(d.branch), lock=_stIssued(d), auto=lock&&d.tax.via==='popbill', dis=auto?' disabled':'';
    var cl=''; try{ cl=allClients().slice(0,4000).map(function(c){ return '<option value="'+_stA(c[0])+'">'; }).join(''); }catch(_e){}
    var F=function(lb,f,v,ph,x){ return '<th>'+lb+'</th><td><input class="po-in" data-sf="'+f+'" value="'+_stA(v)+'" placeholder="'+(ph||'')+'" '+(x||'')+dis+'></td>'; };
    var lrows=d.lines.map(function(l,k){ var x=_stLine(l), I=function(f,ph,num){ return '<td class="po-inc"><input class="po-in" data-lf="'+f+'" value="'+_stA(l[f])+'" placeholder="'+ph+'"'+(num?' inputmode="numeric" oninput="stRecalc()" style="text-align:right"':'')+dis+'></td>'; };
      return '<tr data-sl="'+k+'"><td class="c st-d">'+(k+1)+'</td>'+I('name','품목')+I('spec','규격·품번')+I('qty','',1)+I('price','',1)+'<td class="r st-sup">'+_stF(x.supply)+'</td><td class="r st-tax">'+(d.taxFree?'0':_stF(x.tax))+'</td>'+I('note','')+'<td class="c">'+(auto?'':'<button type="button" class="st-del" onclick="stDelLine('+k+')" title="이 줄 빼기" aria-label="이 줄 빼기">×</button>')+'</td></tr>'; }).join('');
    var qbox='';
    if(_st.quotes&&!auto){ var ql=String(d.vname||'').toLowerCase().replace(/\s+/g,'');
      var Q=_poQuotes().filter(function(x){ return !ql||String(x.vname||'').toLowerCase().replace(/\s+/g,'').indexOf(ql)>=0; }).sort(function(a,b){ return (b.upd||b.savedAt||0)-(a.upd||a.savedAt||0); }).slice(0,15);
      qbox='<div class="po-tw po-scroll" style="margin-bottom:12px"><table class="po-tbl"><thead><tr><th>날짜</th><th>업체</th><th>견적번호</th><th></th></tr></thead><tbody>'+(Q.length?Q.map(function(x){ return '<tr><td class="c">'+esc(_poYmd(x.upd||x.savedAt))+'</td><td><b>'+esc(x.vname||'')+'</b></td><td>'+esc(x.title||'')+'</td><td class="c">'+B("stLoadQuote('"+x.id+"')",'불러오기')+'</td></tr>'; }).join(''):'<tr><td colspan="4" class="po-emp">'+(d.vname?'"'+esc(d.vname)+'"의 저장 견적이 없습니다.':'저장된 견적이 없습니다.')+'</td></tr>')+'</tbody></table></div>'; }
    pg.innerHTML='<div class="po-wrap"><datalist id="stClients">'+cl+'</datalist><div class="po-toolbar">'+B('stBack()','← 목록')+'<span class="po-lb">'+(d.id?'거래명세서 '+esc(d.no||''):'새 거래명세서')+'</span>'+(d.tax?_stTaxBadge(d):'')+'<span style="flex:1"></span>'
      +B('stPrint()','인쇄')+B('stPdf()','PDF')+B('stMailOpen()','메일')+(auto?B("stTaxView('"+d.id+"')",'계산서 보기'):B('stSave()','저장')+(lock?'':B('stTaxIssue(1)','세금계산서 발행','st-go')))+'</div>'+msg
      +(lock?'<div class="st-band">'+(auto?'세금계산서를 발행한 명세서라 고칠 수 없습니다.'+(d.tax.nts?' 승인번호 '+esc(d.tax.nts):''):'세금계산서 발행 완료로 표시된 명세서입니다. 내용을 고치면 발행한 계산서와 달라집니다.')+'</div>':'')
      +'<div class="po-sec" style="margin-top:'+(msg||lock?'0':'24px')+'"><div class="po-sh">거래 정보 <span class="po-note">업체를 고르면 사업자 정보가 채워집니다</span></div><div class="po-tw"><table class="po-tbl po-form st-form"><tbody>'
        +'<tr>'+F('거래일자','date',d.date,'','type="date"')+'<th>공급자</th><td><select class="po-in" onchange="stBranchSet(this.value)" title="'+_stA(S.corp+' '+_stBiz(S.biz))+'"'+dis+'><option'+(d.branch!=='화성'?' selected':'')+'>서울</option><option'+(d.branch==='화성'?' selected':'')+'>화성</option></select></td>'
          +'<th>영수/청구</th><td><select class="po-in" data-sf="claim"'+dis+'><option value="02"'+(d.claim!=='01'?' selected':'')+'>청구</option><option value="01"'+(d.claim==='01'?' selected':'')+'>영수</option></select></td></tr>'
        +'<tr>'+F('업체명','vname',d.vname,'업체명 입력/선택','list="stClients" onchange="stVendorPick(this.value)" style="font-weight:700"')+F('사업자번호','biz',_stBiz(d.biz),'000-00-00000')+F('대표자','ceo',d.ceo)+'</tr>'
        +'<tr>'+F('주소','addr',d.addr)+F('업태','uptae',d.uptae)+F('종목','jongmok',d.jongmok)+'</tr>'
        +'<tr>'+F('계산서 메일','email',d.email)+F('종사업장번호','sub',d.sub,'있을 때만 4자리')+F('비고','memo',d.memo,'명세서·계산서 비고란')+'</tr></tbody></table></div></div>'
      +'<div class="po-sec"><div class="po-sh">품목'+(d.qno?' <span class="po-note">견적 '+esc(d.qno)+'</span>':'')+'<span style="flex:1"></span><label class="po-note"><input type="checkbox" data-sf="taxFree" '+(d.taxFree?'checked':'')+' onchange="stRecalc()"'+dis+'> 영세율(세액 0)</label>'+(auto?'':B('stQuotesToggle()',_st.quotes?'견적 목록 닫기':'견적에서 불러오기')+B('stAddLine()','+ 줄 추가'))+'</div>'+qbox
        +'<div class="po-tw"><table class="po-tbl"><thead><tr><th style="width:40px">No</th><th style="width:22%">품목</th><th style="width:24%">규격</th><th style="width:80px">수량</th><th style="width:120px">단가</th><th style="width:120px">공급가액</th><th style="width:110px">세액</th><th>비고</th><th style="width:40px"></th></tr></thead><tbody>'+lrows+'</tbody></table></div>'
        +'<div class="po-foot"><span></span><div id="stTotBox" style="font-size:13px;color:#14305c">'+_stTotHtml(t)+'</div></div></div></div>';
  };
  (function(){ if(document.getElementById('stCss')) return; var po=document.getElementById('poCss'), st=document.createElement('style'); st.id='stCss';
    st.textContent=(po?po.textContent.split('#pageOrder').join('#pageStmt'):'')+'\n'+[
      '#pageStmt .po-toolbar input.po-flat{ width:240px; } #pageStmt .st-go, .stx .stx-go{ background:#1B3A6B; border-color:#1B3A6B; color:#fff; font-weight:700; }',
      '#pageStmt .st-msg{ padding:10px var(--mpx); margin:0 calc(var(--mpx) * -1); font-size:13px; } #pageStmt .st-band{ margin:12px 0; padding:10px 14px; font-size:13px; border:1px solid #fcd34d; background:#fffbeb; color:#92400e; }',
      '#pageStmt .st-v{ font-weight:700; color:#14305c; text-decoration:none; } #pageStmt td.st-d{ color:#6b7280; white-space:nowrap; } #pageStmt td.st-act{ white-space:nowrap; } #pageStmt td.st-act .btn{ margin-right:4px; padding:0 8px; }',
      '#pageStmt .st-form{ table-layout:fixed; } #pageStmt .st-form select.po-in{ height:33px; } #pageStmt .po-in:disabled{ color:#6b7280; background:#fafafa; }',
      '#pageStmt .st-del{ border:none; background:none; color:#9ca3af; font-size:16px; cursor:pointer; } #pageStmt .st-del:hover{ color:#dc2626; } #pageStmt .po-sh label{ display:flex; align-items:center; gap:4px; }',
      '.stx-b{ display:inline-block; padding:1px 7px; font-size:11.5px; font-weight:700; white-space:nowrap; } .stx-b.ok{ background:#dcfce7; color:#15803d; } .stx-b.mk{ background:#fef3c7; color:#b45309; } .stx-b.gr{ background:#f3f4f6; color:#6b7280; } .stx-b.bad{ background:#fee2e2; color:#b91c1c; }',
      '.stx .stx-hd{ display:flex; justify-content:space-between; align-items:center; padding:12px 18px; border-bottom:2px solid #1B3A6B; font-size:15px; font-weight:700; color:#1B3A6B; } .stx .stx-x{ border:none; background:none; font-size:22px; line-height:1; color:#6b7280; cursor:pointer; }',
      '.stx .stx-p{ padding:14px 18px; font-size:13px; line-height:1.6; } .stx .dim{ color:#6b7280; font-size:12px; } .stx .ng{ color:#b91c1c; } .stx .good{ color:#15803d; } .stx .mk{ color:#b45309; }',
      '.stx .stx-mode{ margin:14px 18px 0; padding:10px 14px; font-size:13px; border:1px solid; } .stx .stx-mode.live{ background:#fef2f2; border-color:#fca5a5; color:#b91c1c; } .stx .stx-mode.mock{ background:#f0fdf4; border-color:#86efac; color:#15803d; }',
      '.stx .stx-warn{ margin:8px 18px 0; padding:10px 14px; font-size:13px; line-height:1.6; border:1px solid #fcd34d; background:#fffbeb; color:#92400e; }',
      '.stx .stx-tw{ margin-top:14px; overflow-x:auto; border-top:1px solid #d3dce6; border-bottom:1px solid #d3dce6; } .stx table{ width:100%; border-collapse:collapse; font-size:12.5px; } .stx th, .stx td{ border:1px solid #e4e9f0; padding:7px 8px; } .stx tr > :first-child{ border-left:none; } .stx tr > :last-child{ border-right:none; } .stx thead th{ background:#fafafa; color:#888; font-weight:500; font-size:12px; border-top:none; white-space:nowrap; } .stx td.r{ text-align:right; white-space:nowrap; } .stx td.in{ padding:0; } .stx td.in input{ width:100%; box-sizing:border-box; border:none; background:transparent; padding:9px 8px; font:inherit; } .stx td.in input:focus{ outline:none; background:#f2f4f7; box-shadow:inset 0 0 0 2px #1B3A6B; }',
      '.stx .stx-ft{ display:flex; align-items:center; gap:8px; padding:12px 18px; font-size:13px; } .stx .btn{ border-radius:0; }',
      '@media (max-width:900px){ #pageStmt .st-form{ min-width:820px; } #pageStmt .po-tbl:not(.st-form){ min-width:900px; } }'
    ].join('\n'); document.head.appendChild(st); })();
