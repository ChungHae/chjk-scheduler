  // ─── r339: 대성 발주현황 — 대성 웹(WMIS) 주문현황 + 모든 세부내역을 받아 와서 본다 (조회만) ───
  //  서버(메일 Worker v5) /wmis/orders · /wmis/orderDetails. 받은 자료는 <_AUTH_BASE>/sched_ds_orders 에 저장해 두고 화면을 열면 바로 보여 준다.
  //  저장 모양: { upd, orders:{ 'CN-202612-1298': {no,seq,date,deliDate,saleNo,status,statusCd,n,by,updt,first,items:[{code,name,qty,price,list}],remk,deliPlace,dAt} } }
  var _dso = { data:null, loading:false, busy:false, msg:'', q:'', st:'all', page:1, from:'', to:'' };
  var _DSO_URL = function(){ return _fbDbUrl+'/'+_AUTH_BASE+'/sched_ds_orders'; };
  var _DSO_STALE = 3*3600*1000;   // 3시간 지나면 화면 열 때 자동으로 새로 받기
  function _dsoYmd(d){ return d.toISOString().slice(0,10); }
  function _dsoKst(off){ return new Date(Date.now()+9*3600000+(off||0)*86400000); }
  async function _dsoLoad(force){
    if(_dso.data && !force) return _dso.data;
    try{ var r=await _fbFetch(_DSO_URL()+'.json'); if(r&&r.ok){ _dso.data=(await r.json())||{}; } }catch(_e){}
    if(!_dso.data) _dso.data={};
    if(!_dso.data.orders) _dso.data.orders={};
    return _dso.data;
  }
  async function _dsoSave(patch){
    try{ await _fbFetch(_DSO_URL()+'.json',{method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(patch)}); }catch(_e){}
  }
  function _dsoNeedDetail(o, old){
    if(!o) return false;
    if((o.n||1)<=1) return false;                     // 1품목은 목록 줄이 곧 세부내역
    if(!old || !Array.isArray(old.items) || !old.items.length) return true;
    return String(old.seq)!==String(o.seq) || String(old.updt||'')!==String(o.updt||'') || old.items.length!==(o.n||1);
  }
  // 받아 오기: 목록(기간) → 바뀐 주문만 세부내역(15건씩)
  async function _dsoSync(from, to, silent){
    if(_dso.busy) return; _dso.busy=true; _dso.msg='대성 주문현황 받는 중…'; _dsoPaint();
    try{
      var c=await _dsConn(); var D=await _dsoLoad();
      var lj=await _dsPost(c,'/orders',{from:from, to:to});
      if(!lj.ver || lj.ver<5 || !Array.isArray(lj.orders)) throw new Error('서버가 옛 버전입니다 — Cloudflare 메일 Worker 를 저장소 mail/worker.js(v5)로 바꿔 주세요');
      var patch={}, need=[];
      lj.orders.forEach(function(o){
        var old=D.orders[o.no];
        var rec=Object.assign({}, old||{}, o);
        if((o.n||1)<=1){ rec.items=[{code:(old&&old.items&&old.items[0]&&old.items[0].code)||'', name:o.first.name, qty:o.first.qty, price:o.first.price, list:0}]; }
        else if(_dsoNeedDetail(o, old)){ need.push({no:o.no, seq:o.seq}); }
        D.orders[o.no]=rec; patch['orders/'+o.no]=rec;
      });
      for(var i=0;i<need.length;i+=15){
        _dso.msg='세부내역 받는 중… '+Math.min(i+15,need.length)+'/'+need.length; _dsoPaint();
        var dj=await _dsPost(c,'/orderDetails',{orders:need.slice(i,i+15)});
        (dj.details||[]).forEach(function(d){ if(!d.ok) return; var rec=D.orders[d.no]; if(!rec) return;
          rec.items=d.items; rec.remk=d.remk||''; rec.deliPlace=d.deliPlace||''; rec.dAt=Date.now(); patch['orders/'+d.no]=rec; });
      }
      D.upd=Date.now(); patch.upd=D.upd;
      await _dsoSave(patch);
      _dso.msg=''; if(!silent) showInfoModal('대성 발주현황', '주문 '+lj.orders.length+'건을 받았습니다'+(need.length?(' (세부내역 '+need.length+'건 새로 받음)'):'')+'.');
    }catch(e){ _dso.msg='받기 실패: '+(e&&e.message||e); }
    finally{ _dso.busy=false; _dsoPaint(); }
  }
  function _dsoList(){
    var D=_dso.data||{orders:{}}; var q=_dso.q.toLowerCase().replace(/\s+/g,'');
    var arr=Object.keys(D.orders||{}).map(function(k){ return D.orders[k]; }).filter(Boolean);
    if(_dso.from) arr=arr.filter(function(o){ return String(o.date||'')>=_dso.from; });
    if(_dso.to)   arr=arr.filter(function(o){ return String(o.date||'')<=_dso.to; });
    if(_dso.st!=='all') arr=arr.filter(function(o){ return o.status===_dso.st; });
    arr.sort(function(a,b){ return String(b.date||'').localeCompare(String(a.date||'')) || String(b.no||'').localeCompare(String(a.no||'')); });
    return arr.map(function(o){
      var items=Array.isArray(o.items)&&o.items.length?o.items:(o.first?[{code:'',name:o.first.name,qty:o.first.qty,price:o.first.price,list:0}]:[]);
      if(!q) return {o:o, items:items, all:true};
      var hd=(String(o.no||'')+String(o.remk||'')+String(o.by||'')+String(o.saleNo||'')).toLowerCase().replace(/\s+/g,'');
      if(hd.indexOf(q)>=0) return {o:o, items:items, all:true};
      var m=items.filter(function(it){ return (String(it.name||'')+String(it.code||'')).toLowerCase().replace(/[\s\-]/g,'').indexOf(q.replace(/-/g,''))>=0; });
      return m.length ? {o:o, items:m, all:false} : null;
    }).filter(Boolean);
  }
  function _dsoStCls(s){ return s==='승인'?'#15803d':(s==='반려'?'#dc2626':(/수정/.test(s)?'#c2410c':'#6b7280')); }
  function _dsoPaint(){
    var box=document.getElementById('pageDsStatus'); if(!box || !box.classList.contains('active')) return;
    var b=document.getElementById('dsoBody'), m=document.getElementById('dsoMsg');
    if(m){ var u=_dso.data&&_dso.data.upd; m.innerHTML=_dso.msg?('<span style="color:'+(/실패/.test(_dso.msg)?'#dc2626':'#2f5288')+'">'+esc(_dso.msg)+'</span>'):(u?('마지막 받음 '+esc(new Date(u).toLocaleString('ko-KR',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}))):'아직 받은 자료 없음'); }
    var rb=document.getElementById('dsoSyncBtn'); if(rb) rb.disabled=_dso.busy;
    if(!b) return;
    if(!_dso.data){ b.innerHTML='<tr><td colspan="7" class="po-emp">불러오는 중…</td></tr>'; return; }
    var list=_dsoList(); var PER=40; var pages=Math.max(1,Math.ceil(list.length/PER)); if(_dso.page>pages) _dso.page=pages;
    var cnt=document.getElementById('dsoCnt'); if(cnt){ var ni=0, sum=0; list.forEach(function(x){ x.items.forEach(function(it){ ni++; sum+=(Number(it.qty)||0)*(Number(it.price)||0); }); }); cnt.textContent='주문 '+list.length+'건 · 품목 '+ni+'줄 · 매입 '+_dsFmt(sum)+'원'; }
    if(!list.length){ b.innerHTML='<tr><td colspan="7" class="po-emp">'+(Object.keys((_dso.data||{}).orders||{}).length?'조건에 맞는 주문이 없습니다':'[새로 받기]를 누르면 대성 주문현황을 받아 옵니다')+'</td></tr>'; }
    else b.innerHTML=list.slice((_dso.page-1)*PER, _dso.page*PER).map(function(x){
      var o=x.o, tot=0; x.items.forEach(function(it){ tot+=(Number(it.qty)||0)*(Number(it.price)||0); });
      var head='<tr class="dso-h"><td colspan="7"><span class="dso-d">'+esc(o.date||'')+'</span><span class="dso-no">'+esc(o.no||'')+'</span>'
        +'<span class="dso-st" style="color:'+_dsoStCls(o.status)+'">'+esc(o.status||'')+'</span>'
        +'<span class="dso-n">'+(o.n||x.items.length)+'품목'+(x.all?'':(' 중 '+x.items.length+'개 일치'))+'</span>'
        +(o.by?'<span class="dso-by">'+esc(o.by)+'</span>':'')
        +(o.remk?'<span class="dso-rm" title="'+esc(o.remk)+'">'+esc(o.remk)+'</span>':'<span class="dso-rm"></span>')
        +'<span class="dso-sum">'+_dsFmt(tot)+'원</span></td></tr>';
      var rows=x.items.map(function(it){ var a=(Number(it.qty)||0)*(Number(it.price)||0);
        return '<tr><td class="c dso-code">'+esc(it.code||'')+'</td><td class="dso-nm">'+esc(it.name||'')+'</td><td class="r">'+_dsFmt(it.qty)+'</td><td class="r">'+_dsFmt(it.price)+'</td><td class="r"><b>'+_dsFmt(a)+'</b></td><td class="r dso-list">'+(it.list?_dsFmt(it.list):'')+'</td><td class="c dso-dd">'+esc(o.deliDate||'')+'</td></tr>'; }).join('');
      return head+rows;
    }).join('');
    var pg=document.getElementById('dsoPager');
    if(pg) pg.innerHTML = pages>1 ? Array.from({length:pages},function(_,i){ return '<button class="btn po-tbtn'+(i+1===_dso.page?' btn-primary':'')+'" onclick="dsoPage('+(i+1)+')">'+(i+1)+'</button>'; }).join('') : '';
  }
  window.dsoPage=function(n){ _dso.page=n; _dsoPaint(); try{ document.getElementById('pageDsStatus').scrollIntoView({block:'start'}); }catch(_e){} };
  window.dsoSearch=function(v){ _dso.q=String(v||'').trim(); _dso.page=1; _dsoPaint(); };
  window.dsoSetSt=function(v){ _dso.st=v||'all'; _dso.page=1; _dsoPaint(); };
  window.dsoSetRange=function(){ var f=document.getElementById('dsoFrom'), t=document.getElementById('dsoTo'); _dso.from=f?f.value:''; _dso.to=t?t.value:''; _dso.page=1; _dsoPaint(); };
  window.dsoSync=function(){
    var f=(document.getElementById('dsoFrom')||{}).value || _dsoYmd(_dsoKst(-60));
    var t=(document.getElementById('dsoTo')||{}).value || _dsoYmd(_dsoKst(0));
    if(f>t){ showInfoModal('대성 발주현황','시작일이 끝일보다 늦습니다.'); return; }
    _dsoSync(f, t, false);
  };
  window.renderDsStatusPage=async function(){
    var box=document.getElementById('pageDsStatus'); if(!box) return;
    if(!_dso.from) _dso.from=_dsoYmd(_dsoKst(-60)); if(!_dso.to) _dso.to=_dsoYmd(_dsoKst(0));
    var sts=['all','승인','수정','재수정','반려'];
    box.innerHTML='<div class="po-wrap">'
      +'<div class="po-toolbar"><span class="po-lb">대성 발주현황</span>'
      +'<input class="po-flat" id="dsoQ" placeholder="규격 · 대성코드 · 주문번호 · 요청사항 검색" value="'+esc(_dso.q)+'" oninput="dsoSearch(this.value)" autocomplete="off">'
      +'<span class="po-div"></span><select class="po-flat" id="dsoSt" onchange="dsoSetSt(this.value)">'+sts.map(function(s){ return '<option value="'+s+'"'+(_dso.st===s?' selected':'')+'>'+(s==='all'?'상태 전체':s)+'</option>'; }).join('')+'</select>'
      +'<span class="po-div"></span><input type="date" class="po-flat" id="dsoFrom" value="'+esc(_dso.from)+'" onchange="dsoSetRange()" style="width:128px"><span class="po-sub" style="display:inline">~</span><input type="date" class="po-flat" id="dsoTo" value="'+esc(_dso.to)+'" onchange="dsoSetRange()" style="width:128px">'
      +'<button class="btn btn-primary po-tbtn" id="dsoSyncBtn" onclick="dsoSync()" title="이 기간의 대성 주문현황과 세부내역을 새로 받아 옵니다">새로 받기</button>'
      +'<span class="po-cnt" id="dsoMsg"></span><span style="flex:1"></span><span class="po-cnt" id="dsoCnt"></span></div>'
      +'<div class="po-sec" style="margin-top:24px"><div class="po-tw"><table class="po-tbl dso-tbl"><colgroup><col style="width:140px"><col><col style="width:70px"><col style="width:100px"><col style="width:120px"><col style="width:100px"><col style="width:100px"></colgroup>'
      +'<thead><tr><th>대성코드</th><th>규격</th><th>수량</th><th>매입가</th><th>금액</th><th>대리점가</th><th>납품요청일</th></tr></thead><tbody id="dsoBody"></tbody></table></div>'
      +'<div id="dsoPager" style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;padding:12px 0"></div></div></div>';
    _dsoPaint();
    await _dsoLoad(true); _dsoPaint();
    var u=_dso.data&&_dso.data.upd;
    if(!u || Date.now()-u>_DSO_STALE){ _dsoSync(_dsoYmd(_dsoKst(u?-30:-60)), _dsoYmd(_dsoKst(0)), true); }   // 화면 열 때 자동으로 (최근 30일, 처음이면 60일)
  };
  (function(){ if(document.getElementById('dsoCss')) return; var po=document.getElementById('poCss'); var st=document.createElement('style'); st.id='dsoCss';
    st.textContent=(po?po.textContent.split('#pageOrder').join('#pageDsStatus'):'')+'\n'+[
      '#pageDsStatus tr.dso-h td{ background:#f4f6f9 !important; padding:6px 10px; font-size:12.5px; border-top:1px solid #d3dce6; }',
      '#pageDsStatus tr.dso-h td > span{ margin-right:12px; white-space:nowrap; }',
      '#pageDsStatus .dso-d{ color:#6b7280; } #pageDsStatus .dso-no{ font-weight:700; color:#14305c; } #pageDsStatus .dso-st{ font-weight:700; }',
      '#pageDsStatus .dso-n, #pageDsStatus .dso-by{ color:#6b7280; } #pageDsStatus .dso-rm{ color:#374151; display:inline-block; max-width:420px; overflow:hidden; text-overflow:ellipsis; vertical-align:bottom; }',
      '#pageDsStatus .dso-sum{ float:right; font-weight:700; color:#14305c; margin-right:0 !important; }',
      '#pageDsStatus .dso-code{ color:#6b7280; font-size:12px; } #pageDsStatus .dso-nm{ font-weight:600; color:#14305c; } #pageDsStatus .dso-list, #pageDsStatus .dso-dd{ color:#9ca3af; font-size:12px; }',
      '#pageDsStatus select.po-flat{ width:auto; } #pageDsStatus #dsoMsg{ white-space:normal; min-width:0; }',
      '@media (max-width:900px){ #pageDsStatus .po-toolbar input#dsoQ{ width:200px; } #pageDsStatus .dso-rm{ max-width:200px; } }'
    ].join('\n'); document.head.appendChild(st); })();
