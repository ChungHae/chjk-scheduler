  // ─── r294: 업체동향 — 거래 흐름(매출·입금·미수)과 업체 소식으로 '어려워지는지 / 잘되는지' 를 미리 본다 ───
  var _td={ f:'all', q:'', rgn:'all', mine:false, open:'', news:null, newsErr:'', loading:false, cache:null, stamp:'', page:1, view:'list', nf:'all', sk:'', sd:-1, fh:'', nidx:null, nref:null };   // r346: view 거래처|소식 · nf 소식 구분 · sk/sd 정렬
  var _TD_ST={ '위험':{c:'#dc2626',b:'#fef2f2'}, '주의':{c:'#d97706',b:'#fffbeb'}, '성장':{c:'#15803d',b:'#f0fdf4'}, '안정':{c:'#475569',b:'#f1f5f9'} };
  function _tdA(s){ return esc(String(s==null?'':s)).replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function _tdF(n){ return Math.round(Number(n)||0).toLocaleString('ko-KR'); }
  function _tdEok(n){ n=Number(n)||0; var a=Math.abs(n); if(a>=100000000) return (n/100000000).toFixed(2)+'억'; if(a>=10000) return Math.round(n/10000).toLocaleString('ko-KR')+'만'; return _tdF(n); }
  function _tdAgo(days){ var d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()-days); return dk(d); }
  function _tdKey(name){ var s=String(name||'').replace(/\s+/g,'').toLowerCase(), h=5381; for(var i=0;i<s.length;i++){ h=((h<<5)+h+s.charCodeAt(i))>>>0; } return 'v'+h.toString(36); }
  function _tdSup(e){ var s=Number(e.supply); if(!isNaN(s) && s!==0) return s; return Math.round((Number(e.total)||0)/1.1); }
  // r346: 업체명이 '(주)○○' · '○○ 주식회사' 처럼 조금 달라도 같은 업체의 소식으로 본다
  function _tdNorm(s){ return String(s||'').replace(/㈜|\(주\)|\(유\)|주식회사|유한회사/g,'').replace(/[\s.,·()\-_]/g,'').toLowerCase(); }
  function _tdNewsIdx(){
    if(_td.nidx && _td.nref===_td.news) return _td.nidx;
    var N={}, K={}, all=[], nw=_td.news||{}, FB={}, FN={};
    Object.keys(nw).forEach(function(k){ var n=nw[k]; if(!n||k.charAt(0)==='_') return;
      if(n.fin||n.finm){ var fo={ k:k, d:n.fin||null, m:n.finm||null }, bz=String((n.fin&&n.fin.vbiz)||(n.finm&&n.finm.vbiz)||'').replace(/\D/g,''), put=function(M,q){ if(!q) return; var o=M[q]; M[q]=o?{ k:o.k, d:o.d||fo.d, m:o.m||fo.m }:fo; }; put(FB,bz); put(FN,_tdNorm(n.name)); }   // r349
      if(!n.items) return;
      var a=(Array.isArray(n.items)?n.items:Object.keys(n.items).map(function(i){ return n.items[i]; })).filter(Boolean).map(function(z){ var o=Object.assign({}, z); o.k=k; o.vn=n.name||''; return o; });
      K[k]=a; all=all.concat(a); var nn=_tdNorm(n.name); if(nn) N[nn]=(N[nn]||[]).concat(a); });
    all.sort(function(x,y){ return (y.at||0)-(x.at||0); });
    _td.nidx={ n:N, k:K, all:all, fb:FB, fn:FN }; _td.nref=_td.news; return _td.nidx;
  }
  function _tdNewsOf(name){ var ix=_tdNewsIdx(), a=(ix.n[_tdNorm(name)]||[]).slice(); (ix.k[_tdKey(name)]||[]).forEach(function(z){ if(a.indexOf(z)<0) a.push(z); }); return a.sort(function(x,y){ return (y.at||0)-(x.at||0); }); }
  // ─── r349: 회계 건강성 — DART(매주 자동, automation/dart_fin.py 가 fin 에 씀) · 공시 없는 곳은 직접 입력(finm) ───
  var _TD_FG={ '위험':{c:'#dc2626',o:0}, '주의':{c:'#d97706',o:1}, '보통':{c:'#475569',o:2}, '양호':{c:'#15803d',o:3}, '확인 필요':{c:'#6b7280',o:4}, '자료 없음':{c:'#9ca3af',o:5} };
  function _tdFinRaw(name, vbiz){ var ix=_tdNewsIdx(), bz=String(vbiz||'').replace(/\D/g,''), a=bz&&ix.fb[bz], c=ix.fn[_tdNorm(name)];
    if(c && bz && [c.d,c.m].some(function(z){ var q=z&&String(z.vbiz||'').replace(/\D/g,''); return q && q!==bz; })) c=null;   // 이름만 같은 다른 업체의 자료는 쓰지 않는다
    if(a && c) return { d:a.d||c.d, m:a.m||c.m }; return a||c||null; }
  function _tdFin(name, vbiz){
    var R=_tdFinRaw(name, vbiz), none={ g:'자료 없음', why:[], y:[], use:false }; if(!R) return none;
    var top=function(z){ return (z&&z.y&&z.y[0]&&z.y[0].y)||0; }, d=R.d, m=R.m, src=(m && top(m)>top(d))?m:(d||m), man=src===m;
    var ys=(src.y||[]).filter(function(v){ return v&&v.y; }), y=ys[0], p=ys[1], q=(!man&&src.q)||null, cr=String((m&&m.grade)||'').toUpperCase().replace(/\s/g,'');
    var s=0, why=[], add=function(n,t){ s+=n; why.push(t); };
    if(src.op && src.op!=='적정') add(4,'감사의견 '+src.op);
    if(src.gc) add(3,'감사인이 계속기업 불확실성 언급');
    var n=function(v){ return typeof v==='number'; }, B=(q&&n(q.as)&&n(q.eq))?q:y;
    if(B && n(B.eq)){
      if(B.eq<0) add(4,'자본잠식(자본이 마이너스)');
      else { if(n(B.cp)&&B.cp>0&&B.eq<B.cp) add(2,'일부 자본잠식');
        if(n(B.li)&&B.eq>0){ var dr=B.li/B.eq*100; if(dr>=400) add(2,'부채비율 '+Math.round(dr)+'%'); else if(dr>=200) add(1,'부채비율 '+Math.round(dr)+'%'); } } }
    if(B && n(B.ca)&&B.cl>0){ var cu=B.ca/B.cl*100; if(cu<50) add(2,'유동비율 '+Math.round(cu)+'%'); else if(cu<100) add(1,'유동비율 '+Math.round(cu)+'%'); }
    if(y){ if(y.op<0) (p&&p.op<0)?add(2,'2년 연속 영업손실'):add(1,'영업손실'); else if(y.ni<0) add(1,'순손실');
      if(p&&p.rev>0&&n(y.rev)&&y.rev<p.rev*0.7) add(1,'매출 '+Math.round((1-y.rev/p.rev)*100)+'% 감소'); }
    if(q&&q.op<0&&!(y&&y.op<0)) add(1,'올해 '+q.t+'까지 영업손실');
    if(/^(C|D)/.test(cr)) add(3,'신용등급 '+cr); else if(/^B(?!B)/.test(cr)) add(1,'신용등급 '+cr);
    var judged=!!(B&&(n(B.eq)||n(B.op)))||!!cr||!!src.gc||(!!src.op&&src.op!=='적정');
    var g=!judged?(src.err?'확인 필요':'자료 없음'):(s>=4?'위험':(s>=2?'주의':(s===1||!(B&&n(B.eq)&&n(B.li)&&y&&n(y.op))?'보통':'양호')));
    var ey=q?q.y:(y?y.y:0), em=q?q.m:(Number(src.mm)||12), now=new Date(), age=ey?((now.getFullYear()-ey)*12+(now.getMonth()+1)-em):null;
    var nm=!man&&src.match==='name';   // 사업자번호가 달라 이름만으로 찾은 곳 — 상태 판정에는 넣지 않는다
    if(nm) g='확인 필요';
    return { g:g, s:s, why:why, y:ys, q:q, src:src, man:man, d:d, m:m, cr:cr, lab:q?(String(q.y).slice(2)+'년 '+q.t):(y?(String(y.y).slice(2)+'년 결산'):''), old:age!==null&&age>17, nm:nm, use:judged&&!nm, day:src.filed||(src.at?dk(new Date(src.at)):'') };
  }
  // r300: 날짜 기준값은 거래처마다 새로 만들 까닭이 없다 — 한 번 만들어 돌려 쓴다.
  // r346: 기준일(T)을 주면 그날 기준 — 지난달 상태를 같은 셈으로 다시 낸다.
  function _tdDays(T){
    var f=function(n){ if(!T) return _tdAgo(n); var d=new Date(T+'T12:00:00'); d.setDate(d.getDate()-n); return dk(d); };
    return { t0:f(0), a60:f(60), a90:f(90), a180:f(180), y0:f(365), y90:f(455), a360:f(360), now:(T?new Date(T+'T23:59:59').getTime():Date.now()) };
  }
  // r346: 원장을 T 날짜까지만 잘라 그날의 미수·기일 경과를 다시 낸다(_fxLedgersOne 과 같은 선입선출). 그날까지 거래가 없으면 null.
  function _tdPast(x, T, D){
    var S=x.L||{}, le=function(e){ return e.date && e.date<=T; };
    var L={ name:S.name, invs:(S.invs||[]).filter(le), deps:(S.deps||[]).filter(le), adjs:(S.adjs||[]).filter(le), openDate:S.openDate||null, opening:(S.opening && (!S.openDate || S.openDate<=T))?S.opening:0 };
    if(!L.invs.length && !L.deps.length && !L.opening) return null;
    var ob=[], cr=0, sum=0;
    if(L.opening>0) ob.push({ d:L.openDate||'0000-00-00', a:L.opening, u:_fxDue(L.openDate||T, x.term) }); else cr-=L.opening;
    L.invs.forEach(function(e){ var v=Number(e.total)||0; if(v>0) ob.push({ d:e.date, a:v, u:_fxDue(e.date, x.term) }); else cr-=v; });
    L.adjs.forEach(function(e){ var v=Number(e.amount)||0; if(v>0) ob.push({ d:e.date, a:v, u:_fxDue(e.date, x.term) }); else cr-=v; });
    L.deps.forEach(function(e){ cr+=Number(e.amount)||0; });
    ob.sort(function(a,b){ return a.d<b.d?-1:a.d>b.d?1:0; });
    var left=cr, due='';
    ob.forEach(function(o){ sum+=o.a; if(left>=o.a){ left-=o.a; } else { left=0; if(!due || o.u<due) due=o.u; } });
    var over=due?Math.floor((new Date(T+'T12:00:00')-new Date(due+'T12:00:00'))/86400000):0;
    var mx=function(a){ return a.reduce(function(m,e){ return e.date>m?e.date:m; },''); };
    return _tdOne({ key:x.key, rgn:x.rgn, name:x.name, vbiz:x.vbiz, bal:sum-cr, over:over>0?over:0, lastInv:mx(L.invs), lastDep:mx(L.deps), term:x.term, L:L }, D||_tdDays(T));
  }
  // 최근 6개월 — 지난 다섯 달의 말일과 오늘
  function _tdFlow(r){
    var d=new Date(), out=[]; for(var i=5;i>=1;i--){ var T=dk(new Date(d.getFullYear(), d.getMonth()-i+1, 0, 12)); out.push({ t:T, r:_tdPast(r, T) }); }
    out.push({ t:'', r:r }); return out;
  }
  var _TD_RK={ '위험':2, '주의':1, '성장':0, '안정':0 };
  function _tdOne(x, D){
    D = D || _tdDays();
    var L=x.L||{invs:[],deps:[],adjs:[]}, t0=D.t0, a90=D.a90, a180=D.a180, y0=D.y0, y90=D.y90, a360=D.a360;
    var s3=0,p3=0,y3=0,d3=0,nNow=0,dNow=0,nPrev=0,dPrev=0;
    // r300: 3개월 전 잔액(bal90)을 따로 한 바퀴 더 돌지 않고 같은 루프에서 모은다.
    var b90=0; if(L.opening && (!L.openDate || L.openDate<=a90)) b90+=L.opening;
    L.invs.forEach(function(e){ var d=e.date, v=_tdSup(e); if(d>a90&&d<=t0) s3+=v; else if(d>a180&&d<=a90) p3+=v; if(d>y90&&d<=y0) y3+=v; if(d<=a90) b90+=Number(e.total)||0; });
    L.deps.forEach(function(e){ var d=e.date, v=Number(e.amount)||0; if(d>a90&&d<=t0) d3+=v; if(d>a180&&d<=t0){ dNow+=v; if(e.kind==='note') nNow+=v; } else if(d>a360&&d<=a180){ dPrev+=v; if(e.kind==='note') nPrev+=v; } if(d<=a90) b90-=v; });
    (L.adjs||[]).forEach(function(a){ if(a.date<=a90) b90+=Number(a.amount)||0; });
    var bal=x.bal, bal90=b90, over=x.over||0, od=(x.aging?(x.aging[1]+x.aging[2]+x.aging[3]+x.aging[4]):0);
    var score=0, bad=[], good=[];
    if(over>90){ score+=3; bad.push('결제기일 '+over+'일 경과'); } else if(over>30){ score+=2; bad.push('결제기일 '+over+'일 경과'); } else if(over>0){ score+=1; bad.push('결제기일 '+over+'일 경과'); }
    if(over>0 && bal>0 && (!x.lastDep || x.lastDep<D.a60)){ score+=2; bad.push(x.lastDep?'60일 넘게 입금 없음':'입금 이력 없음'); }
    if(over>0 && bal>bal90*1.3 && bal-bal90>=1000000){ score+=1; bad.push('미수가 3개월 전보다 '+_tdEok(bal-bal90)+' 늘어남'); }
    if(y3>=3000000 && s3<y3*0.5){ score+=1; bad.push('매출이 작년 같은 기간의 '+Math.round(s3/y3*100)+'%'); }
    else if(p3>=3000000 && s3<p3*0.5){ score+=1; bad.push('매출이 직전 3개월의 '+Math.round(s3/p3*100)+'%'); }
    if(dNow>0 && nNow/dNow>=0.5 && (dPrev<=0 || nPrev/dPrev<0.2)){ score+=1; bad.push('최근 결제가 어음 위주로 바뀜'); }
    if(s3>=3000000 && y3>0 && s3>=y3*1.3) good.push('매출이 작년 같은 기간보다 '+Math.round((s3/y3-1)*100)+'% 증가');
    else if(s3>=3000000 && y3<=0 && p3>0 && s3>=p3*1.3) good.push('매출이 직전 3개월보다 '+Math.round((s3/p3-1)*100)+'% 증가');
    var news=_tdNewsOf(x.name), recent=news.filter(function(n){ return (n.at||0) > D.now-120*86400000 && (n.at||0)<=D.now; });
    recent.forEach(function(n){ if(n.tone==='bad'){ score+=2; bad.push('소식: '+String(n.text||'').slice(0,40)); } else if(n.tone==='warn'){ score+=1; bad.push('소식: '+String(n.text||'').slice(0,40)); } else if(n.tone==='good'){ good.push('소식: '+String(n.text||'').slice(0,40)); } });
    var fin=_tdFin(x.name, x.vbiz);   // r349: 재무 자료가 나온 날부터 상태 판정에 넣는다
    if(fin.use && (!fin.day||fin.day<=t0)){ if(fin.g==='위험'){ score+=2; bad.push('재무 위험: '+fin.why.slice(0,2).join(', ')); } else if(fin.g==='주의'){ score+=1; bad.push('재무 주의: '+fin.why.slice(0,2).join(', ')); } }
    var st = score>=4?'위험':(score>=2?'주의':((good.length&&!score)?'성장':'안정'));
    return { key:x.key, rgn:x.rgn, name:x.name, vbiz:x.vbiz, st:st, score:score, bad:bad, good:good, s3:s3, p3:p3, y3:y3, d3:d3, bal:bal, bal90:bal90, over:over, od:od, lastDep:x.lastDep||'', lastInv:x.lastInv||'', term:x.term||'', news:news, fin:fin, L:L };
  }
  function _tdOwners(){   // 원장 줄 → 담당자 (담당 업체 r225 의 이름을 사업자번호로 이어 준다)
    // r300: 전에는 담당 업체 한 곳마다 _fxClientVbiz() 를 불러 업체 목록(수백 곳)을 통째로
    //       다시 만들고 정렬했다 — 실측 100ms. 지도를 **한 번만** 만들어 쓴다.
    var mp={}, by={}; try{ mp=_coMap(); }catch(_e){}
    var vbOf={}; try{ _fxClientOpts().forEach(function(o){ if(o.vbiz) vbOf[o.name]=o.vbiz; }); }catch(_e){}
    Object.keys(mp).forEach(function(vn){
      by['N:'+String(vn).replace(/\s+/g,'')]=mp[vn].who;
      var vb=vbOf[vn];
      if(vb){ by[vb]=mp[vn].who; return; }
      ['서울','화성'].forEach(function(b){ try{ var v2=_fxVbizOf(b, vn); if(v2) by[v2]=mp[vn].who; }catch(_e){} });
    });
    return function(r){ return by[r.vbiz] || by['N:'+String(r.name).replace(/\s+/g,'')] || ''; };
  }
  function _tdAll(){
    var stamp=''; try{ stamp=_fxDataStamp()+'|'+JSON.stringify(_td.news||{}).length+'|'+_tdAgo(0)+'|'+JSON.stringify((typeof clientOwner!=='undefined'&&clientOwner)||{}).length+'|'+((typeof quoteSaved!=='undefined'&&quoteSaved)||[]).length; }catch(_e){ stamp=String(Date.now()); }
    if(_td.cache && _td.stamp===stamp) return _td.cache;
    _td.nidx=null; var out=[], lim=_tdAgo(550), own=_tdOwners(), D=_tdDays(), pT=_tdAgo(30), pD=_tdDays(pT);
    ['서울','화성'].forEach(function(rg){ var Ls=[]; try{ Ls=_fxLedgers(rg)||[]; }catch(_e){} Ls.forEach(function(x){ if(!(x.bal>0) && !(x.lastInv && x.lastInv>=lim)) return; var r=_tdOne(x, D); r.who=own(r); var p=_tdPast(x, pT, pD); r.prev=p?p.st:''; r.chg=p?(_TD_RK[r.st]-_TD_RK[p.st]):0; out.push(r); }); });
    _td.cache=out; _td.stamp=stamp; return out;
  }
  // r300: 한 번만 받고, 받아 오는 중이면 그 약속을 같이 쓴다. 다 받으면 동향 화면을 다시 그린다.
  var _tdNewsP=null;
  function _tdLoadNews(force){
    if(_td.news && !force) return Promise.resolve();
    if(_tdNewsP && !force) return _tdNewsP;
    if(!_fbDbUrl){ _td.news={}; return Promise.resolve(); }
    _tdNewsP = (async function(){
      try{ var r=await _fbFetch(_fbDbUrl+'/'+_FB_PATH+'_trend.json'); _td.news=(r&&r.ok)?((await r.json())||{}):{}; _td.newsErr=(r&&r.ok)?'':'소식 자료를 읽지 못했습니다'; }
      catch(e){ _td.news=_td.news||{}; _td.newsErr='소식 자료를 읽지 못했습니다'; }
      _td.cache=null; _tdNewsP=null;
      try{ var p=document.getElementById('pageTrend'); if(p && p.classList.contains('active')) renderTrendPage(); }catch(_e){}
    })();
    return _tdNewsP;
  }
  var _tdSearchT=null;
  window.tdSet=function(k,v){ if(k==='view'&&v!==_td.view) _td.q=''; _td[k]=v; _td.page=1;   // r299: 거르는 조건이 바뀌면 첫 쪽부터
    if(k!=='q'){ _td.open=''; renderTrendPage(); return; }
    // r300: 글자마다 화면을 통째로 다시 그리지 않는다 — 미수현황과 같은 180ms 디바운스
    if(_tdSearchT) clearTimeout(_tdSearchT);
    _tdSearchT=setTimeout(function(){ _tdSearchT=null; renderTrendPage();
      var el=document.getElementById('tdQ'); if(el){ el.focus(); try{ el.setSelectionRange(el.value.length, el.value.length); }catch(_e){} } }, 180); };
  // r299: 쪽 넘김 — 미수현황(fxArPageGo/fxArPageDelta)과 같은 짜임
  window.tdPageGo=function(n){ _td.page=(n<0)?999999:Math.max(1, n|0); _td.open=''; renderTrendPage(); _tdTop(); };
  window.tdPageDelta=function(d){ _td.page=Math.max(1, (_td.page||1)+d); _td.open=''; renderTrendPage(); _tdTop(); };
  function _tdTop(){ try{ var e=document.querySelector('#pageTrend .td-wrap'); if(e) e.scrollIntoView({block:'start'}); }catch(_e){} }
  window.tdOpen=function(key){ _td.open=(_td.open===key)?'':key; renderTrendPage(); };
  window.tdNewsAdd=async function(key){
    if(typeof _guardW==='function' && !_guardW()) return;
    var r=_tdAll().find(function(x){ return x.key===key; }); if(!r) return;
    var tx=(document.getElementById('tdNewsText')||{}).value||'', tone=(document.getElementById('tdNewsTone')||{}).value||'info', src=(document.getElementById('tdNewsSrc')||{}).value||'';
    tx=String(tx).trim(); if(!tx){ showInfoModal('업체 소식','내용을 적어 주세요.'); return; }
    if(!_fbDbUrl){ showInfoModal('동기화 필요','팀 동기화 연결 후 저장할 수 있습니다.'); return; }
    var it={ id:'n'+Date.now().toString(36), at:Date.now(), ym:_tdAgo(0).slice(0,7), tone:tone, text:tx.slice(0,400), src:String(src).trim().slice(0,300), by:(_authUser&&_authUser.name)||'' };
    try{ await _tdNewsPut(r.name, it); }
    catch(e){ showInfoModal('업체 소식 저장 실패', (e&&e.message)||String(e)); return; }
    renderTrendPage();
  };
  // r346: 소식 한 건 저장(손으로 적기·한꺼번에 넣기 공용)
  async function _tdNewsPut(name, it){
    var k=_tdKey(name), base=_fbDbUrl+'/'+_FB_PATH+'_trend/'+k;
    await _fbPutOk(base+'/name.json', name, '업체 소식'); await _fbPutOk(base+'/items/'+it.id+'.json', it, '업체 소식');
    _td.news=_td.news||{}; var n=_td.news[k]||(_td.news[k]={name:name, items:{}}); n.name=name;
    if(Array.isArray(n.items)){ var o={}; n.items.forEach(function(z){ if(z&&z.id) o[z.id]=z; }); n.items=o; }
    n.items=n.items||{}; n.items[it.id]=it; _td.cache=null; _td.nidx=null;
  }
  window.tdNewsDel=async function(k, id){   // r346: 소식이 저장된 자리(k)로 지운다 — 소식 모아보기에서도 쓴다
    if(typeof _guardW==='function' && !_guardW()) return;
    if(!confirm('이 소식을 지울까요?')) return;
    try{ var q=await _fbFetch(_fbDbUrl+'/'+_FB_PATH+'_trend/'+k+'/items/'+id+'.json', {method:'DELETE'}); if(!q||!q.ok) throw new Error('삭제 실패'); }catch(e){ showInfoModal('업체 소식', (e&&e.message)||String(e)); return; }
    var n=_td.news&&_td.news[k];
    if(n&&n.items){ if(Array.isArray(n.items)) n.items=n.items.filter(function(z){ return z&&z.id!==id; }); else delete n.items[id]; }
    _td.cache=null; _td.nidx=null; renderTrendPage();
  };
  // ─── r346: 소식 한꺼번에 넣기 — 월간 수집 표(| 거래처 | 판정 | 근거 | 출처 |)나 엑셀 줄을 붙여넣는다 ───
  var _tdImp=null;
  function _tdToneOf(s){ s=String(s||''); return /나쁨|나쁜|위험|악화/.test(s)?'bad':(/주의/.test(s)?'warn':(/좋음|좋은|호조|성장/.test(s)?'good':'info')); }
  function _tdNameList(){ var seen={}, out=[], add=function(n){ var k=_tdNorm(n); if(k && !seen[k]){ seen[k]=1; out.push({ n:n, k:k }); } };
    _tdAll().forEach(function(r){ add(r.name); }); try{ _fxClientOpts().forEach(function(o){ add(o.name); }); }catch(_e){} return out; }
  function _tdMatchName(raw, list){
    var s=String(raw||'').replace(/㈜|\(주\)|주식회사/g,' ').trim(), base=s.split('(')[0].trim()||s, c=[base].concat(base.split(/\s+/));
    (s.match(/\(([^)]*)\)/g)||[]).forEach(function(p){ p.slice(1,-1).split(/[,·]/).forEach(function(t){ c.push(t.replace(/^\s*옛\s*/,'')); }); });
    c=c.map(_tdNorm).filter(function(t,i,a){ return t.length>=2 && a.indexOf(t)===i; });
    for(var i=0;i<c.length;i++){ var e=list.find(function(o){ return o.k===c[i]; }); if(e) return { name:e.n, hit:true }; }
    var b0=c[0]||''; if(b0.length>=3){ var g=list.filter(function(o){ return o.k.indexOf(b0)===0 || (o.k.length>=3 && b0.indexOf(o.k)===0); }); if(g.length===1) return { name:g[0].n, hit:true }; }
    return { name:base, hit:false };
  }
  function _tdParse(txt, ym){
    var list=_tdNameList(), out=[];
    String(txt||'').split(/\r?\n/).forEach(function(ln){
      var c; ln=ln.trim(); if(!ln) return;
      if(ln.indexOf('\t')>=0) c=ln.split('\t'); else if(ln.indexOf('|')>=0) c=ln.replace(/^\|/,'').replace(/\|$/,'').split('|'); else return;
      c=c.map(function(z){ return z.replace(/\*\*/g,'').trim(); });
      if(c.length<3 || /^:?-{2,}/.test(c[0]) || /^(거래처|업체)(명)?(\(|$)/.test(c[0]) || !c[0]) return;
      var src=c.length>3?c[c.length-1]:'', tx=(c.length>3?c.slice(2,-1):c.slice(2)).join(' ');
      var u=(src.match(/https?:\/\/[^\s)]+/)||tx.match(/https?:\/\/[^\s)]+/)||[''])[0];
      tx=tx.replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').trim(); if(!tx) return; if(tx.length>400) tx=tx.slice(0,399)+'…';
      var m=_tdMatchName(c[0], list);
      out.push({ raw:c[0], name:m.name, hit:m.hit, tone:_tdToneOf(c[1]), text:tx, src:u.slice(0,300), on:!/변화\s*없음|자료\s*없음/.test(c[1]) });
    });
    return out.map(function(o){ o.dup=_tdIsDup(o, ym); if(o.dup) o.on=false; return o; });
  }
  function _tdIsDup(o, ym){ return _tdNewsOf(o.name).some(function(n){ return n.ym===ym && String(n.text||'')===o.text; }); }
  function _tdNewsAt(tx, ym){   // 본문의 '11/20' 가운데 그 달 것 중 처음 나온 날. 없으면 그 달 말일(오늘을 넘지 않게)
    var y=+ym.slice(0,4), m=+ym.slice(5,7), last=new Date(y, m, 0).getDate(), day=0;
    (String(tx).match(/(^|[^\d\/])\d{1,2}\/\d{1,2}(?![\d\/])/g)||[]).forEach(function(t){ var p=t.replace(/^[^\d]/,'').split('/'); if(+p[0]===m && +p[1]>=1 && +p[1]<=last && !day) day=+p[1]; });
    return Math.min(Date.now(), new Date(y, m-1, day||last, 12).getTime());
  }
  window.tdImpOpen=function(){
    if(typeof _guardW==='function' && !_guardW()) return;
    var d=new Date(); d.setDate(0); _tdImp={ ym:dk(d).slice(0,7), rows:[], busy:false };
    var I='box-sizing:border-box;border:1px solid #c8d2de;border-radius:0;font-size:12.5px;font-family:inherit;padding:6px 8px';
    var ov=_mailOverlay('tdImpOverlay','<div style="padding:12px 18px;border-bottom:2px solid #1B3A6B;display:flex;align-items:center;gap:8px"><b style="font-size:15px;color:#1B3A6B">업체 소식 한꺼번에 넣기</b><span style="flex:1"></span><button type="button" class="btn" style="border-radius:0" onclick="tdImpClose()">닫기</button></div>'
      +'<div style="padding:12px 18px"><div style="font-size:12.5px;color:#6b7280;margin-bottom:8px;line-height:1.6">매월 1일 수집한 소식 문서를 열거나, 표를 그대로 붙여넣어 주세요. 칸 차례는 <b>거래처 · 판정 · 내용 · 출처</b> 입니다(엑셀에서 복사해도 됩니다).</div>'
      +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;font-size:12.5px"><label>소식이 나온 달 <input type="month" id="tdImpYm" value="'+_tdImp.ym+'" onchange="tdImpRead()" style="'+I+'"></label><input type="file" accept=".md,.txt,.csv" onchange="tdImpFile(this)" style="font-size:12px"></div>'
      +'<textarea id="tdImpTx" oninput="tdImpRead()" placeholder="여기에 붙여넣기" style="'+I+';width:100%;height:110px;resize:vertical"></textarea><div id="tdImpList"></div></div>', 980);
    if(ov.firstChild) ov.firstChild.style.borderRadius='0'; _tdImpDraw();
  };
  window.tdImpClose=function(){ if(_tdImp&&_tdImp.busy) return; var o=document.getElementById('tdImpOverlay'); if(o) o.style.display='none'; };
  window.tdImpFile=function(el){ var f=el.files&&el.files[0]; if(!f) return; f.text().then(function(t){ var m=t.match(/(20\d\d)년\s*(\d{1,2})월/); if(m) document.getElementById('tdImpYm').value=m[1]+'-'+('0'+m[2]).slice(-2); document.getElementById('tdImpTx').value=t; tdImpRead(); }); };
  window.tdImpRead=function(){ if(!_tdImp||_tdImp.busy) return; var y=document.getElementById('tdImpYm').value; if(/^\d{4}-\d{2}$/.test(y)) _tdImp.ym=y; _tdImp.rows=_tdParse(document.getElementById('tdImpTx').value, _tdImp.ym); _tdImpDraw(); };
  window.tdImpSet=function(i,k,v){ var o=_tdImp&&_tdImp.rows[i]; if(!o) return; o[k]=v; if(k==='name'){ o.name=String(v).trim(); var q=_tdNorm(o.name); o.hit=_tdNameList().some(function(z){ return z.k===q; }); o.dup=_tdIsDup(o,_tdImp.ym); if(o.dup) o.on=false; } _tdImpDraw(); };
  function _tdImpDraw(){
    var h=document.getElementById('tdImpList'); if(!h||!_tdImp) return; var R=_tdImp.rows, n=R.filter(function(o){ return o.on; }).length;
    if(!R.length){ h.innerHTML=document.getElementById('tdImpTx').value.trim()?'<div style="padding:14px 0;font-size:12.5px;color:#b45309">읽을 수 있는 줄이 없습니다. 거래처 · 판정 · 내용이 칸으로 나뉜 표인지 확인해 주세요.</div>':''; return; }
    var TH='padding:7px 8px;background:#fafafa;color:#888;font-weight:500;font-size:12px;border-bottom:1px solid #d3dce6;border-right:1px solid #e4e9f0', TD='padding:6px 8px;border-bottom:1px solid #e4e9f0;border-right:1px solid #e4e9f0;font-size:12.5px;vertical-align:top';
    h.innerHTML='<datalist id="tdImpNames">'+_tdNameList().slice(0,3000).map(function(o){ return '<option value="'+_tdA(o.n)+'">'; }).join('')+'</datalist><table style="width:100%;border-collapse:collapse;table-layout:fixed;margin-top:10px;border-top:1px solid #d3dce6"><colgroup><col style="width:44px"><col style="width:200px"><col style="width:104px"><col></colgroup><thead><tr><th style="'+TH+'">넣기</th><th style="'+TH+'">거래처</th><th style="'+TH+'">구분</th><th style="'+TH+';border-right:none">내용</th></tr></thead><tbody>'
      +R.map(function(o,i){ return '<tr'+(o.on?'':' style="color:#9ca3af"')+'><td style="'+TD+';text-align:center"><input type="checkbox"'+(o.on?' checked':'')+(o.dup?' disabled':'')+' onchange="tdImpSet('+i+',\'on\',this.checked)"></td>'
        +'<td style="'+TD+'"><input list="tdImpNames" value="'+_tdA(o.name)+'" onchange="tdImpSet('+i+',\'name\',this.value)" style="width:100%;box-sizing:border-box;border:none;background:transparent;font:inherit;font-weight:700;color:#14305c;padding:0">'+(o.dup?'<div style="font-size:11px">이미 넣은 소식</div>':(o.hit?'':'<div style="font-size:11px;color:#b45309">거래처 목록에서 못 찾음</div>'))+'</td>'
        +'<td style="'+TD+'"><select onchange="tdImpSet('+i+',\'tone\',this.value)" style="width:100%;border:none;background:transparent;font:inherit;color:inherit">'+Object.keys(_TD_TN).map(function(t){ return '<option value="'+t+'"'+(o.tone===t?' selected':'')+'>'+_TD_TN[t][0]+'</option>'; }).join('')+'</select></td>'
        +'<td style="'+TD+';border-right:none;line-height:1.55">'+esc(o.text)+'</td></tr>'; }).join('')
      +'</tbody></table><div style="display:flex;align-items:center;gap:10px;padding-top:12px"><span style="font-size:12px;color:#6b7280">변화 없음 줄은 빼 두었습니다. 거래처를 못 찾은 줄은 이름을 고르면 상태 판정에도 반영됩니다.</span><span style="flex:1"></span><button type="button" class="btn btn-primary" id="tdImpGo" style="border-radius:0" onclick="tdImpSave()"'+(n&&!_tdImp.busy?'':' disabled')+'>'+(_tdImp.busy?'넣는 중…':(n+'건 넣기'))+'</button></div>';
  }
  window.tdImpSave=async function(){
    if(!_tdImp||_tdImp.busy) return; if(typeof _guardW==='function' && !_guardW()) return;
    if(!_fbDbUrl){ showInfoModal('동기화 필요','팀 동기화 연결 후 저장할 수 있습니다.'); return; }
    var R=_tdImp.rows.filter(function(o){ return o.on && o.name; }), ok=0, err='', t0=Date.now().toString(36); if(!R.length) return;
    _tdImp.busy=true; _tdImpDraw();
    for(var i=0;i<R.length;i++){ var o=R[i];
      try{ await _tdNewsPut(o.name, { id:'n'+t0+'_'+i, at:_tdNewsAt(o.text,_tdImp.ym), ym:_tdImp.ym, tone:o.tone, text:o.text, src:o.src, by:(_authUser&&_authUser.name)||'' }); ok++; o.on=false; o.dup=true; }
      catch(e){ err=(e&&e.message)||String(e); break; } }
    _tdImp.busy=false; _tdImpDraw(); renderTrendPage();
    if(err){ showInfoModal('업체 소식 저장 실패', ok+'건을 넣은 뒤 멈췄습니다. 남은 줄은 그대로 있으니 다시 눌러 주세요.\n'+err); return; }
    tdImpClose(); showInfoModal('업체 소식', ok+'건을 넣었습니다.');
  };
  // r349: 공시가 없는 업체 — 받은 재무제표나 신용평가서를 보고 직접 넣는다(단위 백만원)
  var _TD_FF=[['rev','매출액'],['op','영업이익'],['ni','순이익'],['as','자산총계'],['li','부채총계'],['ca','유동자산'],['cl','유동부채']];
  window.tdFinOpen=function(key){
    if(typeof _guardW==='function' && !_guardW()) return;
    var r=_tdAll().find(function(x){ return x.key===key; }); if(!r) return;
    var m=(r.fin&&r.fin.m)||{}, ys=m.y||[], y0=(ys[0]&&ys[0].y)||(new Date().getFullYear()-1), I='box-sizing:border-box;width:100%;border:none;background:transparent;font:inherit;font-size:12.5px;padding:7px 8px;text-align:right';
    var C='border:1px solid #e4e9f0;padding:0', T='border:1px solid #e4e9f0;padding:7px 8px;background:#fafafa;color:#888;font-size:12px;font-weight:500;text-align:center;white-space:nowrap';
    var at=function(i,k){ var o=ys.find(function(z){ return z.y===y0-i; }), v=o&&o[k]; return typeof v==='number'?String(Math.round(v/1e4)/100):''; };
    var ov=_mailOverlay('tdFinOverlay','<div style="padding:12px 18px;border-bottom:2px solid #1B3A6B;display:flex;align-items:center;gap:8px"><b style="font-size:15px;color:#1B3A6B">재무 자료 넣기 — '+esc(r.name)+'</b><span style="flex:1"></span><button type="button" class="btn" style="border-radius:0" onclick="tdFinClose()">닫기</button></div>'
      +'<div style="padding:12px 18px"><div style="font-size:12.5px;color:#6b7280;margin-bottom:8px;line-height:1.6">업체에서 받은 재무제표나 신용평가서를 보고 넣어 주세요. 단위는 <b>백만원</b>이고, 손실은 앞에 -를 붙입니다. 아는 칸만 채워도 됩니다.</div>'
      +'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;min-width:640px"><tr><td style="'+T+'">결산연도</td>'+_TD_FF.map(function(f){ return '<td style="'+T+'">'+f[1]+'</td>'; }).join('')+'</tr>'
      +[0,1,2].map(function(i){ return '<tr><td style="'+C+'"><input id="tdF_y'+i+'" value="'+(y0-i)+'" inputmode="numeric" style="'+I+';text-align:center"'+(i?' readonly tabindex="-1"':' oninput="tdFinYear(this.value)"')+'></td>'+_TD_FF.map(function(f){ return '<td style="'+C+'"><input id="tdF_'+f[0]+i+'" value="'+at(i,f[0])+'" inputmode="decimal" style="'+I+'"></td>'; }).join('')+'</tr>'; }).join('')+'</table></div>'
      +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px;font-size:12.5px"><label>신용등급 <input id="tdF_grade" value="'+_tdA(m.grade||'')+'" placeholder="예: BB-" style="width:80px;border:1px solid #c8d2de;padding:6px 8px;font:inherit"></label><label style="flex:1;display:flex;align-items:center;gap:6px;white-space:nowrap">출처 <input id="tdF_src" value="'+_tdA(m.from||'')+'" placeholder="예: 업체 제출 재무제표" style="flex:1;min-width:140px;border:1px solid #c8d2de;padding:6px 8px;font:inherit"></label>'
      +((r.fin&&r.fin.m)?'<button type="button" class="btn" style="border-radius:0" onclick="tdFinSave(\''+_tdA(key)+'\',true)">지우기</button>':'')+'<button type="button" class="btn btn-primary" id="tdF_go" style="border-radius:0" onclick="tdFinSave(\''+_tdA(key)+'\')">저장</button></div></div>', 900);
    if(ov.firstChild) ov.firstChild.style.borderRadius='0';
  };
  window.tdFinClose=function(){ var o=document.getElementById('tdFinOverlay'); if(o) o.style.display='none'; };
  window.tdFinYear=function(v){ v=parseInt(v,10); if(!(v>2000)) return; [1,2].forEach(function(i){ document.getElementById('tdF_y'+i).value=v-i; }); };
  window.tdFinSave=async function(key, del){
    if(typeof _guardW==='function' && !_guardW()) return;
    if(!_fbDbUrl){ showInfoModal('동기화 필요','팀 동기화 연결 후 저장할 수 있습니다.'); return; }
    var r=_tdAll().find(function(x){ return x.key===key; }); if(!r) return;
    var V=function(id){ var e=document.getElementById('tdF_'+id); return e?String(e.value||'').trim():''; }, bad='', rec=null;
    if(del){ if(!confirm('직접 넣은 재무 자료를 지울까요?')) return; }
    else {
      var y0=parseInt(V('y0'),10); if(!(y0>=2000 && y0<=new Date().getFullYear())){ showInfoModal('재무 자료','결산연도를 확인해 주세요.'); return; }
      var ys=[]; [0,1,2].forEach(function(i){ var o={ y:y0-i }, any=false; _TD_FF.forEach(function(f){ var t=V(f[0]+i).replace(/,/g,''); if(t==='') return; if(!/^-?\d+(\.\d+)?$/.test(t)){ bad=f[1]; return; } o[f[0]]=Math.round(parseFloat(t)*1e6); any=true; }); if(typeof o.as==='number'&&typeof o.li==='number') o.eq=o.as-o.li; if(any) ys.push(o); });
      if(bad){ showInfoModal('재무 자료',bad+' 칸에는 숫자만 넣어 주세요.'); return; }
      var gr=V('grade').slice(0,8); if(!ys.length && !gr){ showInfoModal('재무 자료','숫자나 신용등급을 하나 이상 넣어 주세요.'); return; }
      rec={ src:'manual', y:ys, grade:gr, from:V('src').slice(0,200), vbiz:String(r.vbiz||'').replace(/\D/g,''), at:Date.now(), by:(_authUser&&_authUser.name)||'' };
    }
    var k=_tdKey(r.name), base=_fbDbUrl+'/'+_FB_PATH+'_trend/'+k;
    if(del){ var hit=Object.keys(_td.news||{}).find(function(z){ return (_td.news[z]||{}).finm===r.fin.m; }); if(hit) k=hit; base=_fbDbUrl+'/'+_FB_PATH+'_trend/'+k; }
    try{ if(del){ var q=await _fbFetch(base+'/finm.json',{method:'DELETE'}); if(!q||!q.ok) throw new Error('삭제 실패'); } else { await _fbPutOk(base+'/name.json', r.name, '재무 자료'); await _fbPutOk(base+'/finm.json', rec, '재무 자료'); } }
    catch(e){ showInfoModal('재무 자료 저장 실패', (e&&e.message)||String(e)); return; }
    _td.news=_td.news||{}; var n=_td.news[k]||(_td.news[k]={ name:r.name }); if(del) delete n.finm; else { n.name=r.name; n.finm=rec; }
    _td.cache=null; _td.nidx=null; tdFinClose(); renderTrendPage();
  };
  function _tdFinHtml(r){   // 펼친 줄 맨 위 — 회계 건강성
    var f=r.fin, c=(_TD_FG[f.g]||{}).c, C='padding:6px 10px;border:1px solid #e4e9f0;font-size:12.5px;text-align:right;white-space:nowrap', H=C.replace('right','center')+';background:#fafafa;color:#888;font-weight:500;font-size:12px';
    var cols=f.y.slice(0,3).reverse().map(function(y){ return { t:y.y+'년', v:y }; }); if(f.q) cols.push({ t:f.q.y+'년 '+f.q.t+' 누계', v:f.q });
    var N=function(v){ return typeof v==='number'?('<span'+(v<0?' style="color:#dc2626"':'')+'>'+(v<0?'-':'')+_tdEok(Math.abs(v))+'</span>'):'<span style="color:#cbd5e1">-</span>'; }, P=function(a,b,hi,lo){ if(typeof a!=='number'||!(b>0)) return '<span style="color:#cbd5e1">-</span>'; var p=Math.round(a/b*100); return '<span'+((hi&&p>=hi)||(lo&&p<lo)?' style="color:#dc2626"':'')+'>'+p.toLocaleString('ko-KR')+'%</span>'; };
    var row=function(lb,fn){ return '<tr><td style="'+H+'">'+lb+'</td>'+cols.map(function(o){ return '<td style="'+C+'">'+fn(o.v)+'</td>'; }).join('')+'</tr>'; };
    var rcp=f.d&&/^\d{14}$/.test(f.d.rcp||'')?(' <a href="https://dart.fss.or.kr/dsaf001/main.do?rcpNo='+f.d.rcp+'" target="_blank" rel="noopener" style="color:#1B3A6B">DART 원문</a>'):'';
    return '<div class="td-fin" style="margin-bottom:16px"><div style="font-size:12.5px;font-weight:700;color:#14305c;margin-bottom:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">회계 건강성 <b style="color:'+c+';border:1px solid '+c+';padding:1px 7px;font-size:11px">'+f.g+'</b>'
      +(f.old?'<span style="font-weight:400;color:#b45309">오래된 자료입니다 — 새 결산 자료로 바꿔 주세요</span>':'')+(f.nm?'<span style="font-weight:400;color:#b45309">DART 에 이름만 같은 회사('+esc((f.d&&f.d.cn)||'')+')로 찾은 자료라 상태 판정에는 넣지 않았습니다</span>':'')
      +'<span style="flex:1"></span><button type="button" class="btn" style="border-radius:0;font-size:12px;padding:3px 10px" onclick="tdFinOpen(\''+_tdA(r.key)+'\')">'+(f.m?'직접 넣은 자료 고치기':'직접 넣기')+'</button></div>'
      +(cols.length?('<div style="overflow-x:auto"><table class="td-fintb" style="border-collapse:collapse;background:#fff;width:auto;min-width:560px"><tr><td style="'+H+'"></td>'+cols.map(function(o){ return '<td style="'+H+'">'+o.t+'</td>'; }).join('')+'</tr>'
        +row('매출액',function(v){ return N(v.rev); })+row('영업이익',function(v){ return N(v.op); })+row('순이익',function(v){ return N(v.ni); })+row('자본총계',function(v){ return N(v.eq); })+row('부채비율',function(v){ return v.eq<0?'<span style="color:#dc2626">자본잠식</span>':P(v.li,v.eq,200); })+row('유동비율',function(v){ return P(v.ca,v.cl,0,100); })+'</table></div>')
        :'<div style="font-size:12.5px;color:#6b7280">'+((f.src&&f.src.err)?'감사보고서는 있지만 숫자를 자동으로 읽지 못했습니다.'+rcp+'을 보고 직접 넣어 주세요.':(f.cr||f.why.length?'':'DART 에 공시가 없는 업체입니다. 재무제표나 신용평가서를 받으면 [직접 넣기]로 넣어 주세요.'))+'</div>')
      +'<div style="font-size:12.5px;color:#374151;margin-top:6px;line-height:1.7">'+(f.why.length?'<b style="color:'+c+'">살펴볼 점</b> '+f.why.map(esc).join(' · ')+'<br>':'')
      +(f.src?'<span style="color:#6b7280">'+(f.src.op?'감사의견 '+esc(f.src.op)+' · ':'')+(f.cr?'신용등급 '+esc(f.cr)+' · ':'')+(f.man?('직접 입력 '+(f.src.from?'('+esc(f.src.from)+') ':'')+esc(f.src.by||'')+' '+f.day):('공시일 '+esc(f.day)+(f.src.at?' · 마지막 확인 '+dk(new Date(f.src.at)):'')))+rcp+'</span>':'')+'</div></div>';
  }
  // r346: 담당 지정 — 이미 담당표에 있는 같은 업체(사업자번호·이름)가 있으면 그 이름으로 고친다
  function _tdOwnerVn(r){
    var S=_coStore(), names=Object.keys(Object.assign({}, _coMap(), S.m)), nn=_tdNorm(r.name), vb={};
    try{ _fxClientOpts().forEach(function(o){ if(o.vbiz) vb[o.name]=o.vbiz; }); }catch(_e){}
    return (r.vbiz && names.find(function(v){ return (vb[v]||_fxVbizOf(r.rgn, v))===r.vbiz; })) || names.find(function(v){ return _tdNorm(v)===nn; }) || r.name;
  }
  window.tdOwner=function(key, who){
    if(!_isAdmin()) return; if(typeof _guardW==='function' && !_guardW()) return;
    var r=_tdAll().find(function(x){ return x.key===key; }); if(!r) return;
    coSetOwner(_tdOwnerVn(r), who); _td.cache=null; renderTrendPage();
  };
  window.tdSort=function(k){ if(_td.sk!==k){ _td.sk=k; _td.sd=(k==='name'||k==='who')?1:-1; } else if(_td.sd===((k==='name'||k==='who')?1:-1)) _td.sd=-_td.sd; else _td.sk=''; _td.page=1; _td.open=''; renderTrendPage(); };
  window.tdGoClient=function(k){ var n=_td.news&&_td.news[k]; if(!n) return; var q=_tdNorm(n.name), r=_tdAll().find(function(x){ return _tdNorm(x.name)===q; }); if(!r) return;
    _td.view='list'; _td.fh=''; _td.rgn='all'; _td.f='all'; _td.mine=false; _td.q=r.name; _td.page=1; _td.open=r.key; renderTrendPage(); };
  // r297: 미수현황(#pageFx)과 같은 틀 — 툴바는 화면 전체 폭, 표는 좌우 끝까지. r300: 뼈대에서도 쓰려고 함수로.
  function _tdCss(){ return '<style>'
      +'#pageTrend .td-tb{display:flex;gap:6px;align-items:center;flex-wrap:wrap;position:sticky;top:var(--tfh,140px);z-index:60;margin:calc(var(--mpy)*-1) calc(var(--mpx)*-1) 14px;min-height:var(--snh,36px);padding:4px var(--mpx);background:#fff;border:0;border-bottom:1px solid #e5e5e5;box-shadow:0 2px 6px rgba(15,23,42,.06);box-sizing:border-box}'
      +'#pageTrend .td-lb{font-size:12.5px;font-weight:700;color:#14305c;white-space:nowrap;flex-shrink:0}'
      +'#pageTrend .td-dv{width:1px;height:18px;background:#e5e5e5;flex-shrink:0;margin:0 4px}'
      +'#pageTrend .btn{border-radius:0 !important}'
      +'#pageTrend .q-flat{box-sizing:border-box;height:26px;padding:4px 6px;margin:0;border:none !important;border-radius:0 !important;background:transparent;outline:none;font-size:13px;font-family:inherit;color:#14305c}'
      +'#pageTrend input.q-flat{width:300px;max-width:100%}'
      +'#pageTrend .q-flat:hover{background:rgba(27,58,107,.045)}'
      +'#pageTrend .q-flat:focus{background:#f2f4f7}'
      +'#pageTrend .q-flat::placeholder{color:#aab4c2}'
      +'#pageTrend .td-wrap{background:#fff;border:1px solid #d3dce6;border-left:none;border-right:none;margin:0 calc(var(--mpx, 24px)*-1);overflow-x:auto}'
      +'#pageTrend table.td-tbl{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:12.5px;min-width:1330px}'
      +'#pageTrend .td-tbl>*>tr>*:last-child{border-right:none !important}'
      +'#pageTrend th.td-s{cursor:pointer;user-select:none}#pageTrend th.td-s:hover{color:#1B3A6B}'
      // r346: 윗줄·표 머리 고정(견적·발주 기준). 900px 이하는 고정 끔, 표가 화면보다 넓으면 가로로 밀어 본다.
      +'@media (min-width:901px){.main:has(#pageTrend.active){overflow-x:visible !important}}'
      +'@media (max-width:900px){#pageTrend .td-tb{position:relative;top:auto}}'
      +'@media (min-width:1340px){#pageTrend .td-wrap{overflow:visible}#pageTrend .td-tbl thead th{position:sticky;top:calc(var(--tfh,140px) + var(--tdh,36px));z-index:20}}'
      +'#pageTrend tr.td-row:hover{background:#f7fafd}'
      +'</style>'; }
  // r297: 미수현황 상태 배지와 같은 모양(각진 테두리 칸)
  function _tdChip(st){ var c=_TD_ST[st]||_TD_ST['안정']; return '<span style="display:inline-block;font-size:11px;font-weight:700;color:'+c.c+';border:1px solid '+c.c+';padding:1px 7px;white-space:nowrap">'+st+'</span>'; }
  function _tdPct(a,b){ if(!(b>0)) return a>0?'<span style="color:#6b7280">신규</span>':'<span style="color:#cbd5e1">-</span>'; var p=Math.round((a/b-1)*100); return '<span style="font-weight:700;color:'+(p>=10?'#15803d':(p<=-10?'#dc2626':'#475569'))+'">'+(p>0?'+':'')+p+'%</span>'; }
  function _tdBars(L){   // 최근 12개월 매출(파랑)·입금(초록) 막대
    var ms=[], d=new Date(); d.setDate(1); for(var i=11;i>=0;i--){ var x=new Date(d.getFullYear(), d.getMonth()-i, 1); ms.push(x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)); }
    var S={}, D={}; ms.forEach(function(m){ S[m]=0; D[m]=0; });
    L.invs.forEach(function(e){ var m=String(e.date||'').slice(0,7); if(S[m]!==undefined) S[m]+=Number(e.total)||0; });
    L.deps.forEach(function(e){ var m=String(e.date||'').slice(0,7); if(D[m]!==undefined) D[m]+=Number(e.amount)||0; });
    var mx=1; ms.forEach(function(m){ if(S[m]>mx) mx=S[m]; if(D[m]>mx) mx=D[m]; });
    var W=46, H=70, h='<svg viewBox="0 0 '+(W*12)+' '+(H+18)+'" style="width:100%;max-width:640px;height:auto;display:block">';
    ms.forEach(function(m,i){ var a=Math.max(0,S[m])/mx*H, b=Math.max(0,D[m])/mx*H; h+='<rect x="'+(i*W+6)+'" y="'+(H-a)+'" width="15" height="'+a+'" fill="#1B3A6B"><title>'+m+' 매출 '+_tdF(S[m])+'</title></rect><rect x="'+(i*W+23)+'" y="'+(H-b)+'" width="15" height="'+b+'" fill="#34d399"><title>'+m+' 입금 '+_tdF(D[m])+'</title></rect><text x="'+(i*W+22)+'" y="'+(H+13)+'" font-size="10" text-anchor="middle" fill="#6b7280">'+m.slice(2).replace('-','.')+'</text>'; });
    return h+'</svg><div style="font-size:11px;color:#6b7280;margin-top:2px"><span style="display:inline-block;width:9px;height:9px;background:#1B3A6B;margin-right:4px"></span>매출(계산서, 부가세 포함) <span style="display:inline-block;width:9px;height:9px;background:#34d399;margin:0 4px 0 10px"></span>입금·어음</div>';
  }
  var _TD_TN={bad:['나쁜 소식','#dc2626'], warn:['주의','#d97706'], good:['좋은 소식','#15803d'], info:['참고','#475569']};
  function _tdSrc(n){ return /^https?:\/\//.test(n.src||'')?(' <a href="'+_tdA(n.src)+'" target="_blank" rel="noopener" style="color:#1B3A6B">출처</a>'):(n.src?(' <span style="color:#6b7280">('+esc(n.src)+')</span>'):''); }
  function _tdFlowHtml(r){   // r346: 최근 6개월 상태·미수
    var C='padding:5px 6px;border:1px solid #e4e9f0;text-align:center;font-size:12px', F=_tdFlow(r);
    var row=function(lb,fn){ return '<tr><td style="'+C+';background:#fafafa;color:#888;width:72px;white-space:nowrap">'+lb+'</td>'+F.map(function(o){ return '<td style="'+C+'">'+(o.r?fn(o.r):'<span style="color:#cbd5e1">-</span>')+'</td>'; }).join('')+'</tr>'; };
    return '<div style="font-size:12.5px;font-weight:700;color:#14305c;margin:12px 0 6px">최근 6개월 상태</div><table class="td-flow" style="width:100%;max-width:640px;border-collapse:collapse;table-layout:fixed;background:#fff"><tr><td style="'+C+';background:#fafafa;width:72px;white-space:nowrap"></td>'+F.map(function(o){ return '<td style="'+C+';background:#fafafa;color:#888">'+(o.t?(+o.t.slice(5,7)+'월 말'):'오늘')+'</td>'; }).join('')+'</tr>'
      +row('상태',function(p){ return '<b style="color:'+_TD_ST[p.st].c+'">'+p.st+'</b>'; })+row('미수',function(p){ return _tdEok(p.bal); })+row('기일 경과',function(p){ return p.over>0?p.over+'일':'-'; })+'</table>';
  }
  function _tdDetail(r){
    var I='box-sizing:border-box;padding:6px 8px;border:1px solid #c8d2de;border-radius:0;font-size:12.5px;font-family:inherit';   // r297 각지게
    var tn=_TD_TN;
    var nl=r.news.map(function(n){ var t=tn[n.tone]||tn.info; return '<div style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-top:1px solid #eef2f7;font-size:12.5px"><span style="flex:0 0 auto;color:'+t[1]+';font-weight:700">'+t[0]+'</span><span style="flex:1">'+esc(n.text||'')+_tdSrc(n)+' <span style="color:#9ca3af;font-size:11px">'+esc(n.ym||'')+' · '+esc(n.by||'')+'</span></span><a href="javascript:;" onclick="tdNewsDel(\''+_tdA(n.k)+'\',\''+_tdA(n.id)+'\')" style="color:#9ca3af;text-decoration:none">✕</a></div>'; }).join('');
    return '<tr><td colspan="12" style="padding:12px 16px 16px;background:#fafcff;border-top:1px solid #e5eaf1">'+_tdFinHtml(r)+'<div style="display:flex;gap:24px;flex-wrap:wrap">'
      +'<div style="flex:1 1 380px;min-width:300px"><div style="font-size:12.5px;font-weight:700;color:#14305c;margin-bottom:6px">최근 12개월 매출·입금</div>'+_tdBars(r.L)+_tdFlowHtml(r)
      +'<div style="margin-top:10px;font-size:12.5px;color:#374151;line-height:1.7">'+(r.bad.length?('<b style="color:#dc2626">주의 신호</b><br>· '+r.bad.map(esc).join('<br>· ')+'<br>'):'')+(r.good.length?('<b style="color:#15803d">좋은 신호</b><br>· '+r.good.map(esc).join('<br>· ')+'<br>'):'')+(!r.bad.length&&!r.good.length?'특이 신호 없음<br>':'')
      +'<span style="color:#6b7280">결제조건 '+esc(r.term||'기본(익익월말)')+' · 3개월 전 미수 '+_tdF(r.bal90)+' → 지금 '+_tdF(r.bal)+' · 마지막 계산서 '+esc(r.lastInv||'-')+'</span></div>'
      +(_isAdmin()?('<div style="margin-top:8px;font-size:12.5px;color:#374151">담당 <select id="tdOwnerSel" onchange="tdOwner(\''+_tdA(r.key)+'\',this.value)" style="'+I+'"><option value="">(담당 없음)</option>'+(members||[]).map(function(m){ return '<option value="'+_tdA(m.name)+'"'+(m.name===r.who?' selected':'')+'>'+esc(m.name)+'</option>'; }).join('')+'</select> <span style="font-size:11.5px;color:#9ca3af">지정한 사람의 일정 화면에 이 업체 동향이 뜹니다.</span></div>'):'')+'</div>'
      +'<div style="flex:1 1 320px;min-width:280px"><div style="font-size:12.5px;font-weight:700;color:#14305c;margin-bottom:4px">업체 소식 <span style="font-weight:400;color:#6b7280">— 기사·공시·현장에서 들은 내용</span></div>'+(nl||'<div style="font-size:12.5px;color:#9ca3af;padding:6px 0">아직 적힌 소식이 없습니다.</div>')
      +'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><select id="tdNewsTone" style="'+I+'"><option value="info">참고</option><option value="good">좋은 소식</option><option value="warn">주의</option><option value="bad">나쁜 소식</option></select><input id="tdNewsText" placeholder="예: 3분기 영업적자 전환, 신규 라인 증설 발표" style="'+I+';flex:1 1 200px"><input id="tdNewsSrc" placeholder="출처 주소(선택)" style="'+I+';flex:1 1 140px"><button class="btn btn-primary" onclick="tdNewsAdd(\''+_tdA(r.key)+'\')">추가</button></div>'
      +'<div style="font-size:11px;color:#9ca3af;margin-top:5px">\'나쁜 소식\'·\'주의\'는 4개월 동안 상태 판정에 반영됩니다.</div></div></div></td></tr>';
  }
  window.renderTrendPage=function(){
    var pg=document.getElementById('pageTrend'); if(!pg) return;
    // r300: 소식(_trend)은 기다리지 않는다 — 거래 자료만 오면 먼저 그리고, 소식이 오면 다시 그린다.
    //       기다리는 동안에도 툴바와 표 틀을 그려 둔다(빈 화면이 아니라).
    if(!_fxLoaded){
      pg.innerHTML=_tdCss()
        +'<div class="td-tb"><span class="td-lb">업체동향</span><span style="flex:1"></span>'
        +'<span style="font-size:11px;color:#9ca3af;white-space:nowrap">거래 자료를 불러오는 중…</span></div>'
        +'<div class="td-wrap"><div style="padding:56px 20px;text-align:center;color:#b6bec9;font-size:13px">자료 불러오는 중…</div></div>';
      if(!_td.loading){ _td.loading=true;
        _tdLoadNews();   // 같이 보내고 기다리지는 않는다
        _fxEnsureData().then(function(){ _td.loading=false; renderTrendPage(); },
          function(){ _td.loading=false; pg.innerHTML='<div style="padding:40px;text-align:center;color:#dc2626">거래 자료를 불러오지 못했습니다. 동기화 연결을 확인해 주세요.</div>'; });
      }
      return;
    }
    var all=_tdAll(), me=_coMe();
    var base=all.filter(function(r){ return (_td.rgn==='all'||r.rgn===_td.rgn) && (!_td.mine || r.who===me); });
    var cnt={'위험':0,'주의':0,'성장':0,'안정':0}, sum={s3:0,y3:0,d3:0,bal:0,od:0};
    base.forEach(function(r){ cnt[r.st]++; sum.s3+=r.s3; sum.y3+=r.y3; sum.d3+=r.d3; if(r.bal>0) sum.bal+=r.bal; sum.od+=r.od; });
    var ql=String(_td.q||'').toLowerCase().replace(/\s+/g,'');
    var rows=base.filter(function(r){ return (_td.f==='all'||(_td.f==='worse'?r.chg>0:r.st===_td.f)) && (!_td.fh || (_td.fh==='old'?r.fin.old:r.fin.g===_td.fh)) && (!ql || String(r.name).toLowerCase().replace(/\s+/g,'').indexOf(ql)>=0 || String(r.who).indexOf(_td.q)>=0); });
    var fcn={}, fOld=0; base.forEach(function(r){ fcn[r.fin.g]=(fcn[r.fin.g]||0)+1; if(r.fin.old) fOld++; });
    var nWorse=base.filter(function(r){ return r.chg>0; }).length;
    // r300: 미수현황처럼 — 위험 → 주의 → 성장 → 안정, 그 안에서 **미수 잔액 큰 순**
    var ord={'위험':0,'주의':1,'성장':2,'안정':3};
    rows.sort(function(a,b){ return (ord[a.st]-ord[b.st]) || (b.bal-a.bal) || (b.od-a.od) || (b.score-a.score) || (b.s3-a.s3); });
    if(_td.sk){ var sv={ fin:function(r){ return -((_TD_FG[r.fin.g]||{o:5}).o*100-(r.fin.s||0)); }, name:function(r){ return r.name; }, who:function(r){ return r.who||'힣힣'; }, s3:function(r){ return r.s3; }, yoy:function(r){ return r.y3>0?r.s3/r.y3:-1; }, bal:function(r){ return r.bal; }, over:function(r){ return r.over; }, dep:function(r){ return r.lastDep||''; }, news:function(r){ return r.news.length; } }[_td.sk];
      if(sv) rows.sort(function(a,b){ var x=sv(a), y=sv(b); return _td.sd*(typeof x==='string'?x.localeCompare(y,'ko'):x-y); }); }   // r346: 칸 제목을 누르면 정렬
    // r297: 미수현황과 같은 모양 — 각진 테두리, 같은 표 제목·칸 스타일
    var I='box-sizing:border-box;padding:4px 6px;border:1px solid #c8d2de;border-radius:0;font-size:12.5px;font-family:inherit;color:#14305c';
    var B=function(on){ return 'padding:3px 11px;border-radius:0;border:1px solid '+(on?'#1B3A6B':'#d3dce6')+';background:'+(on?'#1B3A6B':'#fff')+';color:'+(on?'#fff':'#374151')+';font-size:11.5px;font-weight:'+(on?'700':'500')+';cursor:pointer;font-family:inherit'; };
    var K=function(lb, v, sub){ return _fxChip(lb, v+(sub?(' <span style="font-weight:400;color:#6b7280;font-size:11.5px">'+sub+'</span>'):''), false); };
    var TH='padding:9px 10px;background:#fafafa;color:#888;font-weight:500;font-size:12px;text-align:center;border-bottom:1px solid #d3dce6;border-right:1px solid #e4e9f0;white-space:nowrap';
    var TD='padding:9px 10px;border-bottom:1px solid #e4e9f0;border-right:1px solid #e4e9f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle;font-size:12.5px';
    // r299: 한 쪽에 보여 주는 거래처 수도 미수현황과 같다(_fxArPageSize)
    var _tdPer=_fxArPageSize, _tdPages=Math.max(1, Math.ceil(rows.length/_tdPer));
    if(_td.page>_tdPages) _td.page=_tdPages;
    if(!(_td.page>=1)) _td.page=1;
    var _tdFrom=(_td.page-1)*_tdPer;
    var body=rows.slice(_tdFrom, _tdFrom+_tdPer).map(function(r){
      var sig=r.bad.concat(r.good.map(function(g){ return '↑ '+g; }));
      var f=r.fin, fc=(_TD_FG[f.g]||{}).c, h='<tr class="td-row" onclick="tdOpen(\''+_tdA(r.key)+'\')" style="cursor:pointer'+(_td.open===r.key?';background:#f4f8fe':'')+'">'
        +'<td class="td-fh" style="'+TD+';text-align:center;padding:4px 6px;line-height:1.35;color:'+fc+'" title="'+_tdA(f.why.join(' · ')||(f.g==='자료 없음'?'DART 공시도, 직접 넣은 자료도 없습니다':''))+'">'+(f.g==='자료 없음'?'<span style="font-size:12px">자료 없음</span>':('<b>'+f.g+'</b>'+(f.lab||f.cr?('<div style="font-size:11px;color:'+(f.old?'#b45309':'#9ca3af')+'">'+(f.old?'갱신 필요':esc(f.lab||f.cr))+'</div>'):'')))+'</td>'
        +'<td style="'+TD+';text-align:center">'+_tdChip(r.st)+'</td>'
        +'<td style="'+TD+';text-align:center;font-size:12px;color:'+(r.chg>0?'#b91c1c;font-weight:700':(r.chg<0?'#15803d;font-weight:700':'#9ca3af'))+'" title="'+(r.prev?('한 달 전 '+r.prev+' → 지금 '+r.st):'한 달 전에는 거래가 없었습니다')+'">'+(!r.prev?'신규':(r.prev===r.st?'그대로':(r.chg>0?'▲ ':(r.chg<0?'▼ ':''))+r.prev+'에서'))+'</td>'
        +'<td style="'+TD+';font-weight:700;color:#14305c">'+esc(r.name)+window._cliClosedChip(r.name, r.vbiz)+' <span style="font-size:11px;font-weight:400;color:#6b7280">'+esc(r.rgn)+'</span></td>'
        +'<td style="'+TD+';font-size:12px;color:'+(r.bad.length?'#b91c1c':(r.good.length?'#15803d':'#9ca3af'))+'" title="'+_tdA(sig.join(' · '))+'">'+(sig.length?esc(sig.slice(0,2).join(' · '))+(sig.length>2?(' 외 '+(sig.length-2)):''):'특이 신호 없음')+'</td>'
        +'<td style="'+TD+';text-align:right;white-space:nowrap">'+_tdF(r.s3)+'</td><td style="'+TD+';text-align:right;white-space:nowrap">'+_tdPct(r.s3,r.y3)+'</td>'
        +'<td style="'+TD+';text-align:right;white-space:nowrap;font-weight:700'+(r.bal>0?'':';color:#9ca3af')+'">'+_tdF(r.bal)+'</td>'
        +'<td style="'+TD+';text-align:right;white-space:nowrap;color:'+(r.over>0?'#dc2626':'#9ca3af')+'">'+(r.over>0?(r.over+'일'):'-')+'</td>'
        +'<td style="'+TD+';white-space:nowrap;text-align:center;color:#6b7280">'+esc(r.lastDep||'-')+'</td><td style="'+TD+';white-space:nowrap;text-align:center;color:#374151">'+esc(r.who||'')+'</td>'
        +'<td style="'+TD+';text-align:center;color:#6b7280">'+(r.news.length?('소식 '+r.news.length):'')+'</td></tr>';
      return h+(_td.open===r.key?_tdDetail(r):'');
    }).join('');
    var TDCSS=_tdCss();
    var H=function(k,lb){ var on=_td.sk===k; return '<th class="td-s" onclick="tdSort(\''+k+'\')" title="누르면 정렬" style="'+TH+(on?';color:#1B3A6B;font-weight:700':'')+'">'+lb+(on?(_td.sd<0?' ↓':' ↑'):'')+'</th>'; };
    var VW='<div style="display:flex;gap:4px"><button type="button" style="'+B(_td.view!=='news')+'" onclick="tdSet(\'view\',\'list\')">거래처</button><button type="button" style="'+B(_td.view==='news')+'" onclick="tdSet(\'view\',\'news\')">소식</button></div>';
    var fit=function(){ try{ var t=pg.querySelector('.td-tb'); if(t) pg.style.setProperty('--tdh', t.offsetHeight+'px'); }catch(_e){} };
    if(_td.view==='news'){ pg.innerHTML=TDCSS+_tdFeedHtml(all, me, B, TH, TD, VW); fit(); return; }
    pg.innerHTML=TDCSS
      +'<div class="td-tb"><span class="td-lb">업체동향</span>'+VW+'<span class="td-dv"></span>'
        +'<input type="text" class="q-flat" id="tdQ" value="'+_tdA(_td.q)+'" placeholder="거래처명/담당자 검색…" oninput="tdSet(\'q\',this.value)" autocomplete="off">'
        +'<span class="td-dv"></span>'
        +'<div style="display:flex;gap:4px">'+['all','서울','화성'].map(function(g){ return '<button type="button" style="'+B(_td.rgn===g)+'" onclick="tdSet(\'rgn\',\''+g+'\')">'+(g==='all'?'전체':g)+'</button>'; }).join('')+'</div>'
        +'<span class="td-dv"></span>'
        +'<div style="display:flex;gap:4px">'+[['all','전체 '+base.length],['위험','위험 '+cnt['위험']],['주의','주의 '+cnt['주의']],['성장','성장 '+cnt['성장']],['안정','안정 '+cnt['안정']],['worse','나빠진 곳 '+nWorse]].map(function(o){ return '<button type="button" style="'+B(_td.f===o[0])+'" onclick="tdSet(\'f\',\''+o[0]+'\')">'+o[1]+'</button>'; }).join('')+'</div>'
        +'<span class="td-dv"></span>'
        +'<select id="tdFh" class="q-flat" onchange="tdSet(\'fh\',this.value)"><option value="">회계 건강성 전체</option>'+Object.keys(_TD_FG).map(function(g){ return '<option value="'+g+'"'+(_td.fh===g?' selected':'')+'>'+g+' '+(fcn[g]||0)+'</option>'; }).join('')+'<option value="old"'+(_td.fh==='old'?' selected':'')+'>갱신 필요 '+fOld+'</option></select><span class="td-dv"></span>'
        +'<button type="button" style="'+B(_td.mine)+'" onclick="tdSet(\'mine\','+(!_td.mine)+')">내 담당만</button>'
        +'<span style="flex:1"></span><span style="font-size:11px;color:#9ca3af;white-space:nowrap" title="최근 3개월(90일)을 작년 같은 기간과 비교합니다">기준일 '+_tdAgo(0)+'</span></div>'
      +'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">'+K('재무 위험', (fcn['위험']||0)+'곳')+K('재무 주의', (fcn['주의']||0)+'곳')+K('최근 3개월 매출', _tdEok(sum.s3), '작년 대비 '+_tdPct(sum.s3,sum.y3))+K('최근 3개월 입금', _tdEok(sum.d3))+K('미수 잔액', _tdEok(sum.bal))+K('기일 지난 금액', '<span style="color:#dc2626">'+_tdEok(sum.od)+'</span>')+K('위험', cnt['위험']+'곳')+K('주의', cnt['주의']+'곳')+K('성장', cnt['성장']+'곳')+'</div>'
      +(_td.newsErr?'<div style="font-size:12px;color:#b45309;margin-bottom:8px">'+esc(_td.newsErr)+' — 거래 흐름만으로 판정했습니다.</div>':'')
      +(_td.news===null?'<div id="tdNewsWait" style="font-size:12px;color:#9ca3af;margin-bottom:8px">업체 소식을 불러오는 중 — 들어오면 판정을 다시 계산합니다.</div>':'')
      +(rows.length?('<div class="td-wrap"><table class="td-tbl">'
        +'<colgroup><col style="width:96px"><col style="width:72px"><col style="width:88px"><col><col style="width:270px"><col style="width:120px"><col style="width:80px"><col style="width:110px"><col style="width:82px"><col style="width:98px"><col style="width:76px"><col style="width:66px"></colgroup>'
        +'<thead><tr>'+H('fin','회계 건강성')+'<th style="'+TH+'">상태</th><th style="'+TH+'">한 달 전</th>'+H('name','거래처')+'<th style="'+TH+'">신호</th>'+H('s3','최근 3개월 매출')+H('yoy','작년 대비')+H('bal','미수')+H('over','기일 경과')+H('dep','마지막 입금')+H('who','담당')+H('news','소식')+'</tr></thead>'
        +'<tbody>'+body+'</tbody></table>'+_pagerHtml(rows.length, _tdPer, _td.page, 'tdPageGo', 'tdPageDelta', '거래처')+'</div>')
        :'<div class="td-wrap"><div style="padding:48px;text-align:center;color:#b6bec9;font-size:13px">'+(_td.mine?'내 담당 업체 중 해당하는 곳이 없습니다.':'해당하는 거래처가 없습니다.')+'</div></div>')
      +'<div style="font-size:11.5px;color:#6b7280;margin-top:8px;line-height:1.7">'+_tdFinMeta()+'<b>회계 건강성</b>: 자본잠식 · 부채비율 200% 이상 · 유동비율 100% 미만 · 영업손실 · 매출 30% 이상 감소 · 감사의견 · 신용등급으로 셈하고, 위험·주의는 상태 판정에도 넣습니다.<br>판정 기준 — <b>위험·주의</b>: 결제기일 경과 · 60일 넘게 입금 없음 · 미수 증가 · 매출 급감(작년 또는 직전 3개월의 절반 이하) · 어음 결제 전환 · 나쁜 소식. <b>성장</b>: 주의 신호 없이 매출 30% 이상 증가 또는 좋은 소식. 최근 18개월 안에 거래가 있거나 미수가 남은 거래처만 보입니다. <b>한 달 전</b>은 30일 전 자료만으로 같은 기준을 다시 셈한 상태입니다. 줄을 누르면 12개월 흐름 · 6개월 상태 · 소식이 열립니다.</div>';
    fit();
  };
  function _tdFinMeta(){ var m=_td.news&&_td.news._fin; if(_td.news===null) return ''; if(!m||!m.at) return '<span style="color:#b45309">DART 재무 자료를 아직 받지 않았습니다.</span><br>';
    var late=Date.now()-m.at>14*86400000; return '<span style="color:'+(late?'#b45309':'#6b7280')+'">DART 재무 자료 '+dk(new Date(m.at))+' 확인 · 거래처 '+_tdF(m.n)+'곳 중 공시 있는 곳 '+_tdF(m.hit)+'곳'+(late?' — 2주 넘게 새로 받지 못했습니다.':' · 매주 월요일 새로 받습니다.')+'</span><br>'; }
  // r346: 소식 모아보기 — 거래처를 하나씩 열지 않고 최근 소식을 날짜순으로
  function _tdFeedHtml(all, me, B, TH, TD, VW){
    var ow={}; all.forEach(function(r){ var k=_tdNorm(r.name); if(!ow[k]||r.who) ow[k]={ who:r.who||'' }; });
    var ql=_tdNorm(_td.q), base=_tdNewsIdx().all.filter(function(n){ var o=ow[_tdNorm(n.vn)]; return (!_td.mine||(o&&o.who===me)) && (!ql||_tdNorm(n.vn).indexOf(ql)>=0||_tdNorm(n.text).indexOf(ql)>=0); });
    var c={ bad:0, warn:0, good:0, info:0 }; base.forEach(function(n){ c[_TD_TN[n.tone]?n.tone:'info']++; });
    var rows=base.filter(function(n){ return _td.nf==='all'||(_TD_TN[n.tone]?n.tone:'info')===_td.nf; });
    var per=_fxArPageSize, pgs=Math.max(1, Math.ceil(rows.length/per)); if(_td.page>pgs) _td.page=pgs; if(!(_td.page>=1)) _td.page=1;
    var T=TD.replace('white-space:nowrap;','');
    return '<div class="td-tb"><span class="td-lb">업체동향</span>'+VW+'<span class="td-dv"></span><input type="text" class="q-flat" id="tdQ" value="'+_tdA(_td.q)+'" placeholder="거래처명/내용 검색…" oninput="tdSet(\'q\',this.value)" autocomplete="off"><span class="td-dv"></span>'
      +'<div style="display:flex;gap:4px">'+[['all','전체 '+base.length]].concat(Object.keys(_TD_TN).map(function(t){ return [t,_TD_TN[t][0]+' '+c[t]]; })).map(function(o){ return '<button type="button" style="'+B(_td.nf===o[0])+'" onclick="tdSet(\'nf\',\''+o[0]+'\')">'+o[1]+'</button>'; }).join('')+'</div><span class="td-dv"></span>'
      +'<button type="button" style="'+B(_td.mine)+'" onclick="tdSet(\'mine\','+(!_td.mine)+')">내 담당만</button><span style="flex:1"></span><button type="button" style="'+B(false)+'" onclick="tdImpOpen()">소식 한꺼번에 넣기</button></div>'
      +(_td.newsErr?'<div style="font-size:12px;color:#b45309;margin-bottom:8px">'+esc(_td.newsErr)+'</div>':'')
      +'<div class="td-wrap" style="margin-top:-14px;border-top:none">'+(rows.length?('<table class="td-tbl" style="min-width:900px"><colgroup><col style="width:104px"><col style="width:96px"><col style="width:220px"><col><col style="width:88px"><col style="width:88px"><col style="width:48px"></colgroup><thead><tr>'+['날짜','구분','거래처','내용','담당','적은 사람',''].map(function(t){ return '<th style="'+TH+'">'+t+'</th>'; }).join('')+'</tr></thead><tbody>'
        +rows.slice((_td.page-1)*per, _td.page*per).map(function(n){ var t=_TD_TN[n.tone]||_TD_TN.info, o=ow[_tdNorm(n.vn)];
          return '<tr class="td-row"><td style="'+TD+';text-align:center;color:#6b7280">'+(n.at?dk(new Date(n.at)):esc(n.ym||''))+'</td><td style="'+TD+';text-align:center;font-weight:700;color:'+t[1]+'">'+t[0]+'</td><td style="'+TD+';font-weight:700;color:#14305c">'+(o?('<a href="javascript:;" onclick="tdGoClient(\''+_tdA(n.k)+'\')" style="color:#14305c">'+esc(n.vn)+'</a>'):(esc(n.vn)+' <span style="font-size:11px;font-weight:400;color:#9ca3af" title="최근 거래·미수가 없거나 미수현황에서 제외한 업체">목록 밖</span>'))+'</td><td style="'+T+';line-height:1.55">'+esc(n.text||'')+_tdSrc(n)+'</td><td style="'+TD+';text-align:center">'+esc((o&&o.who)||'')+'</td><td style="'+TD+';text-align:center;color:#6b7280">'+esc(n.by||'')+'</td><td style="'+TD+';text-align:center"><a href="javascript:;" onclick="tdNewsDel(\''+_tdA(n.k)+'\',\''+_tdA(n.id)+'\')" style="color:#9ca3af;text-decoration:none" title="지우기">✕</a></td></tr>'; }).join('')
        +'</tbody></table>'+_pagerHtml(rows.length, per, _td.page, 'tdPageGo', 'tdPageDelta', '소식'))
        :'<div style="padding:48px;text-align:center;color:#9ca3af;font-size:13px">'+(_td.news===null?'업체 소식을 불러오는 중…':(_tdNewsIdx().all.length?'해당하는 소식이 없습니다.':'아직 적힌 소식이 없습니다. 오른쪽 위 [소식 한꺼번에 넣기]로 매월 수집한 소식을 넣어 주세요.'))+'</div>')+'</div>';
  }
  // 일정(메모장) 맨 위 — 내 담당 업체동향 카드
  window.tdOpenMine=function(){ _td.view='list'; _td.sk=''; _td.fh=''; _td.mine=true; _td.f='all'; _td.rgn='all'; _td.q=''; _td.open=''; switchPage('trend', true); };
  function _tdBanner(){
    var me=_coMe(); if(!me) return ''; var mine=[]; try{ mine=_coMine(me); }catch(_e){} if(!mine.length) return '';
    if(!_fxLoaded) return '';
    if(!_td.news){ _tdLoadNews().then(function(){ try{ if(document.getElementById('pageMemo') && document.getElementById('pageMemo').classList.contains('active')) renderMemoPage(true); }catch(_e){} }); }
    var rs=_tdAll().filter(function(r){ return r.who===me; }); if(!rs.length) return '';
    var c={'위험':0,'주의':0,'성장':0}, od=0; rs.forEach(function(r){ if(c[r.st]!==undefined) c[r.st]++; od+=r.od; });
    var top=rs.filter(function(r){ return r.st==='위험'||r.st==='주의'; }).sort(function(a,b){ return b.score-a.score || b.od-a.od; }).slice(0,2).map(function(r){ return esc(r.name)+' — '+esc(r.bad[0]||''); });
    var warn=c['위험']+c['주의'];
    return '<div class="mm-smc co" onclick="tdOpenMine()" style="'+(c['위험']?'border-color:#fecaca;background:#fef2f2;color:#b91c1c':(warn?'border-color:#fde68a;background:#fffbeb;color:#b45309':''))+'"><b>내 담당 업체동향</b><span>'
      +(warn?('위험 '+c['위험']+' · 주의 '+c['주의']+(od>0?(' · 기일 지난 미수 <span class="co-amt">'+_tdF(od)+'원</span>'):'')):'살펴볼 곳 없음')+(c['성장']?(' · 성장 '+c['성장']):'')
      +(function(){ var w=rs.filter(function(r){ return r.chg>0; }).length; return w?(' · 한 달 새 나빠진 곳 '+w):''; })()
      +(top.length?(' <span style="font-weight:400">· '+top.join(' / ')+'</span>'):'')+'</span><a>자세히 →</a></div>';
  }
