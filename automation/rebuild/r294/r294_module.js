  // ─── r294: 거래처 동향 — 거래 흐름(매출·입금·미수)과 업체 소식으로 '어려워지는지 / 잘되는지' 를 미리 본다 ───
  var _td={ f:'all', q:'', rgn:'all', mine:false, open:'', news:null, newsErr:'', loading:false, cache:null, stamp:'' };
  var _TD_ST={ '위험':{c:'#dc2626',b:'#fef2f2'}, '주의':{c:'#d97706',b:'#fffbeb'}, '성장':{c:'#15803d',b:'#f0fdf4'}, '안정':{c:'#475569',b:'#f1f5f9'} };
  function _tdA(s){ return esc(String(s==null?'':s)).replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function _tdF(n){ return Math.round(Number(n)||0).toLocaleString('ko-KR'); }
  function _tdEok(n){ n=Number(n)||0; var a=Math.abs(n); if(a>=100000000) return (n/100000000).toFixed(2)+'억'; if(a>=10000) return Math.round(n/10000).toLocaleString('ko-KR')+'만'; return _tdF(n); }
  function _tdAgo(days){ var d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()-days); return dk(d); }
  function _tdKey(name){ var s=String(name||'').replace(/\s+/g,'').toLowerCase(), h=5381; for(var i=0;i<s.length;i++){ h=((h<<5)+h+s.charCodeAt(i))>>>0; } return 'v'+h.toString(36); }
  function _tdSup(e){ var s=Number(e.supply); if(!isNaN(s) && s!==0) return s; return Math.round((Number(e.total)||0)/1.1); }
  function _tdNewsOf(name){ var n=_td.news&&_td.news[_tdKey(name)]; var a=(n&&n.items)?(Array.isArray(n.items)?n.items:Object.keys(n.items).map(function(k){ return n.items[k]; })):[]; return a.filter(Boolean).sort(function(x,y){ return (y.at||0)-(x.at||0); }); }
  function _tdOne(x){
    var L=x.L||{invs:[],deps:[],adjs:[]}, t0=_tdAgo(0), a90=_tdAgo(90), a180=_tdAgo(180), y0=_tdAgo(365), y90=_tdAgo(455), a360=_tdAgo(360);
    var s3=0,p3=0,y3=0,d3=0,nNow=0,dNow=0,nPrev=0,dPrev=0;
    L.invs.forEach(function(e){ var d=e.date, v=_tdSup(e); if(d>a90&&d<=t0) s3+=v; else if(d>a180&&d<=a90) p3+=v; if(d>y90&&d<=y0) y3+=v; });
    L.deps.forEach(function(e){ var d=e.date, v=Number(e.amount)||0; if(d>a90&&d<=t0) d3+=v; if(d>a180&&d<=t0){ dNow+=v; if(e.kind==='note') nNow+=v; } else if(d>a360&&d<=a180){ dPrev+=v; if(e.kind==='note') nPrev+=v; } });
    var balAt=function(dt){ var b=0; if(L.opening && (!L.openDate || L.openDate<=dt)) b+=L.opening; L.invs.forEach(function(e){ if(e.date<=dt) b+=Number(e.total)||0; }); (L.adjs||[]).forEach(function(a){ if(a.date<=dt) b+=Number(a.amount)||0; }); L.deps.forEach(function(e){ if(e.date<=dt) b-=Number(e.amount)||0; }); return b; };
    var bal=x.bal, bal90=balAt(a90), over=x.over||0, od=(x.aging?(x.aging[1]+x.aging[2]+x.aging[3]+x.aging[4]):0);
    var score=0, bad=[], good=[];
    if(over>90){ score+=3; bad.push('결제기일 '+over+'일 경과'); } else if(over>30){ score+=2; bad.push('결제기일 '+over+'일 경과'); } else if(over>0){ score+=1; bad.push('결제기일 '+over+'일 경과'); }
    if(over>0 && bal>0 && (!x.lastDep || x.lastDep<_tdAgo(60))){ score+=2; bad.push(x.lastDep?'60일 넘게 입금 없음':'입금 이력 없음'); }
    if(over>0 && bal>bal90*1.3 && bal-bal90>=1000000){ score+=1; bad.push('미수가 3개월 전보다 '+_tdEok(bal-bal90)+' 늘어남'); }
    if(y3>=3000000 && s3<y3*0.5){ score+=1; bad.push('매출이 작년 같은 기간의 '+Math.round(s3/y3*100)+'%'); }
    else if(p3>=3000000 && s3<p3*0.5){ score+=1; bad.push('매출이 직전 3개월의 '+Math.round(s3/p3*100)+'%'); }
    if(dNow>0 && nNow/dNow>=0.5 && (dPrev<=0 || nPrev/dPrev<0.2)){ score+=1; bad.push('최근 결제가 어음 위주로 바뀜'); }
    if(s3>=3000000 && y3>0 && s3>=y3*1.3) good.push('매출이 작년 같은 기간보다 '+Math.round((s3/y3-1)*100)+'% 증가');
    else if(s3>=3000000 && y3<=0 && p3>0 && s3>=p3*1.3) good.push('매출이 직전 3개월보다 '+Math.round((s3/p3-1)*100)+'% 증가');
    var news=_tdNewsOf(x.name), recent=news.filter(function(n){ return (n.at||0) > Date.now()-120*86400000; });
    recent.forEach(function(n){ if(n.tone==='bad'){ score+=2; bad.push('소식: '+String(n.text||'').slice(0,40)); } else if(n.tone==='warn'){ score+=1; bad.push('소식: '+String(n.text||'').slice(0,40)); } else if(n.tone==='good'){ good.push('소식: '+String(n.text||'').slice(0,40)); } });
    var st = score>=4?'위험':(score>=2?'주의':((good.length&&!score)?'성장':'안정'));
    return { key:x.key, rgn:x.rgn, name:x.name, vbiz:x.vbiz, st:st, score:score, bad:bad, good:good, s3:s3, p3:p3, y3:y3, d3:d3, bal:bal, bal90:bal90, over:over, od:od, lastDep:x.lastDep||'', lastInv:x.lastInv||'', term:x.term||'', news:news, L:L };
  }
  function _tdOwners(){   // 원장 줄 → 담당자 (담당 업체 r225 의 이름을 사업자번호로 이어 준다)
    var mp={}, by={}; try{ mp=_coMap(); }catch(_e){}
    Object.keys(mp).forEach(function(vn){ by['N:'+String(vn).replace(/\s+/g,'')]=mp[vn].who; ['서울','화성'].forEach(function(b){ try{ var vb=_fxClientVbiz(vn,b); if(vb) by[vb]=mp[vn].who; }catch(_e){} }); });
    return function(r){ return by[r.vbiz] || by['N:'+String(r.name).replace(/\s+/g,'')] || ''; };
  }
  function _tdAll(){
    var stamp=''; try{ stamp=_fxDataStamp()+'|'+JSON.stringify(_td.news||{}).length+'|'+_tdAgo(0); }catch(_e){ stamp=String(Date.now()); }
    if(_td.cache && _td.stamp===stamp) return _td.cache;
    var out=[], lim=_tdAgo(550), own=_tdOwners();
    ['서울','화성'].forEach(function(rg){ var Ls=[]; try{ Ls=_fxLedgers(rg)||[]; }catch(_e){} Ls.forEach(function(x){ if(!(x.bal>0) && !(x.lastInv && x.lastInv>=lim)) return; var r=_tdOne(x); r.who=own(r); out.push(r); }); });
    _td.cache=out; _td.stamp=stamp; return out;
  }
  async function _tdLoadNews(force){
    if(_td.news && !force) return; if(!_fbDbUrl){ _td.news={}; return; }
    try{ var r=await _fbFetch(_fbDbUrl+'/'+_FB_PATH+'_trend.json'); _td.news=(r&&r.ok)?((await r.json())||{}):{}; _td.newsErr=(r&&r.ok)?'':'소식 자료를 읽지 못했습니다'; }catch(e){ _td.news=_td.news||{}; _td.newsErr='소식 자료를 읽지 못했습니다'; }
    _td.cache=null;
  }
  window.tdSet=function(k,v){ _td[k]=v; if(k!=='q') _td.open=''; renderTrendPage(); if(k==='q'){ var el=document.getElementById('tdQ'); if(el){ el.focus(); try{ el.setSelectionRange(el.value.length, el.value.length); }catch(_e){} } } };
  window.tdOpen=function(key){ _td.open=(_td.open===key)?'':key; renderTrendPage(); };
  window.tdNewsAdd=async function(key){
    if(typeof _guardW==='function' && !_guardW()) return;
    var r=_tdAll().find(function(x){ return x.key===key; }); if(!r) return;
    var tx=(document.getElementById('tdNewsText')||{}).value||'', tone=(document.getElementById('tdNewsTone')||{}).value||'info', src=(document.getElementById('tdNewsSrc')||{}).value||'';
    tx=String(tx).trim(); if(!tx){ showInfoModal('업체 소식','내용을 적어 주세요.'); return; }
    if(!_fbDbUrl){ showInfoModal('동기화 필요','팀 동기화 연결 후 저장할 수 있습니다.'); return; }
    var k=_tdKey(r.name), id='n'+Date.now().toString(36), it={ id:id, at:Date.now(), ym:_tdAgo(0).slice(0,7), tone:tone, text:tx.slice(0,400), src:String(src).trim().slice(0,300), by:(_authUser&&_authUser.name)||'' };
    try{ await _fbPutOk(_fbDbUrl+'/'+_FB_PATH+'_trend/'+k+'/name.json', r.name, '업체 소식'); await _fbPutOk(_fbDbUrl+'/'+_FB_PATH+'_trend/'+k+'/items/'+id+'.json', it, '업체 소식'); }
    catch(e){ showInfoModal('업체 소식 저장 실패', (e&&e.message)||String(e)); return; }
    _td.news=_td.news||{}; var n=_td.news[k]||(_td.news[k]={name:r.name, items:{}}); if(Array.isArray(n.items)){ var o={}; n.items.forEach(function(z){ if(z&&z.id) o[z.id]=z; }); n.items=o; } n.items=n.items||{}; n.items[id]=it; _td.cache=null; renderTrendPage();
  };
  window.tdNewsDel=async function(key, id){
    if(typeof _guardW==='function' && !_guardW()) return;
    var r=_tdAll().find(function(x){ return x.key===key; }); if(!r) return; if(!confirm('이 소식을 지울까요?')) return;
    var k=_tdKey(r.name);
    try{ var q=await _fbFetch(_fbDbUrl+'/'+_FB_PATH+'_trend/'+k+'/items/'+id+'.json', {method:'DELETE'}); if(!q||!q.ok) throw new Error('삭제 실패'); }catch(e){ showInfoModal('업체 소식', (e&&e.message)||String(e)); return; }
    var n=_td.news&&_td.news[k]; if(n&&n.items&&!Array.isArray(n.items)) delete n.items[id]; _td.cache=null; renderTrendPage();
  };
  function _tdChip(st){ var c=_TD_ST[st]||_TD_ST['안정']; return '<span style="display:inline-block;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:700;color:'+c.c+';background:'+c.b+'">'+st+'</span>'; }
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
  function _tdDetail(r){
    var I='box-sizing:border-box;padding:6px 8px;border:1.5px solid #d6e0ec;border-radius:7px;font-size:12.5px;font-family:inherit';
    var tn={bad:['나쁜 소식','#dc2626'], warn:['주의','#d97706'], good:['좋은 소식','#15803d'], info:['참고','#475569']};
    var nl=r.news.map(function(n){ var t=tn[n.tone]||tn.info; return '<div style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-top:1px solid #eef2f7;font-size:12.5px"><span style="flex:0 0 auto;color:'+t[1]+';font-weight:700">'+t[0]+'</span><span style="flex:1">'+esc(n.text||'')+(n.src?(' <a href="'+_tdA(/^https?:\/\//.test(n.src)?n.src:'#')+'" target="_blank" rel="noopener" style="color:#1B3A6B">출처</a>'):'')+' <span style="color:#9ca3af;font-size:11px">'+esc(n.ym||'')+' · '+esc(n.by||'')+'</span></span><a href="javascript:;" onclick="tdNewsDel(\''+_tdA(r.key)+'\',\''+_tdA(n.id)+'\')" style="color:#9ca3af;text-decoration:none">✕</a></div>'; }).join('');
    return '<tr><td colspan="10" style="padding:12px 16px 16px;background:#fafcff;border-top:1px solid #e5eaf1"><div style="display:flex;gap:24px;flex-wrap:wrap">'
      +'<div style="flex:1 1 380px;min-width:300px"><div style="font-size:12.5px;font-weight:700;color:#14305c;margin-bottom:6px">최근 12개월 매출·입금</div>'+_tdBars(r.L)
      +'<div style="margin-top:10px;font-size:12.5px;color:#374151;line-height:1.7">'+(r.bad.length?('<b style="color:#dc2626">주의 신호</b><br>· '+r.bad.map(esc).join('<br>· ')+'<br>'):'')+(r.good.length?('<b style="color:#15803d">좋은 신호</b><br>· '+r.good.map(esc).join('<br>· ')+'<br>'):'')+(!r.bad.length&&!r.good.length?'특이 신호 없음<br>':'')
      +'<span style="color:#6b7280">결제조건 '+esc(r.term||'기본(익익월말)')+' · 3개월 전 미수 '+_tdF(r.bal90)+' → 지금 '+_tdF(r.bal)+' · 마지막 계산서 '+esc(r.lastInv||'-')+'</span></div></div>'
      +'<div style="flex:1 1 320px;min-width:280px"><div style="font-size:12.5px;font-weight:700;color:#14305c;margin-bottom:4px">업체 소식 <span style="font-weight:400;color:#6b7280">— 기사·공시·현장에서 들은 내용</span></div>'+(nl||'<div style="font-size:12.5px;color:#9ca3af;padding:6px 0">아직 적힌 소식이 없습니다.</div>')
      +'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><select id="tdNewsTone" style="'+I+'"><option value="info">참고</option><option value="good">좋은 소식</option><option value="warn">주의</option><option value="bad">나쁜 소식</option></select><input id="tdNewsText" placeholder="예: 3분기 영업적자 전환, 신규 라인 증설 발표" style="'+I+';flex:1 1 200px"><input id="tdNewsSrc" placeholder="출처 주소(선택)" style="'+I+';flex:1 1 140px"><button class="btn btn-primary" onclick="tdNewsAdd(\''+_tdA(r.key)+'\')">추가</button></div>'
      +'<div style="font-size:11px;color:#9ca3af;margin-top:5px">\'나쁜 소식\'·\'주의\'는 4개월 동안 상태 판정에 반영됩니다.</div></div></div></td></tr>';
  }
  window.renderTrendPage=function(){
    var pg=document.getElementById('pageTrend'); if(!pg) return;
    if(!_fxLoaded || !_td.news){
      pg.innerHTML='<div style="padding:40px;text-align:center;color:#9ca3af">거래 자료를 불러오는 중…</div>';
      if(!_td.loading){ _td.loading=true; Promise.all([_fxEnsureData(), _tdLoadNews()]).then(function(){ _td.loading=false; renderTrendPage(); }, function(){ _td.loading=false; pg.innerHTML='<div style="padding:40px;text-align:center;color:#dc2626">거래 자료를 불러오지 못했습니다. 동기화 연결을 확인해 주세요.</div>'; }); }
      return;
    }
    var all=_tdAll(), me=_coMe();
    var base=all.filter(function(r){ return (_td.rgn==='all'||r.rgn===_td.rgn) && (!_td.mine || r.who===me); });
    var cnt={'위험':0,'주의':0,'성장':0,'안정':0}, sum={s3:0,y3:0,d3:0,bal:0,od:0};
    base.forEach(function(r){ cnt[r.st]++; sum.s3+=r.s3; sum.y3+=r.y3; sum.d3+=r.d3; if(r.bal>0) sum.bal+=r.bal; sum.od+=r.od; });
    var ql=String(_td.q||'').toLowerCase().replace(/\s+/g,'');
    var rows=base.filter(function(r){ return (_td.f==='all'||r.st===_td.f) && (!ql || String(r.name).toLowerCase().replace(/\s+/g,'').indexOf(ql)>=0 || String(r.who).indexOf(_td.q)>=0); });
    var ord={'위험':0,'주의':1,'성장':2,'안정':3};
    rows.sort(function(a,b){ return (ord[a.st]-ord[b.st]) || (b.score-a.score) || (b.od-a.od) || (b.s3-a.s3); });
    var I='box-sizing:border-box;padding:7px 9px;border:1.5px solid #d6e0ec;border-radius:8px;font-size:12.5px;font-family:inherit';
    var B=function(on){ return 'padding:5px 12px;border-radius:999px;border:1.5px solid '+(on?'#1B3A6B':'#d6e0ec')+';background:'+(on?'#1B3A6B':'#fff')+';color:'+(on?'#fff':'#374151')+';font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit'; };
    var K=function(lb, v, sub){ return '<div style="flex:1 1 150px;background:#fff;border:1px solid #e5eaf1;border-radius:12px;padding:11px 14px"><div style="font-size:11.5px;color:#6b7280">'+lb+'</div><div style="font-size:18px;font-weight:800;color:#14305c;margin-top:2px">'+v+'</div>'+(sub?'<div style="font-size:11.5px;margin-top:1px">'+sub+'</div>':'')+'</div>'; };
    var TH='padding:8px 8px;text-align:left;white-space:nowrap', TD='padding:8px 8px;vertical-align:top';
    var body=rows.slice(0,300).map(function(r){
      var sig=r.bad.concat(r.good.map(function(g){ return '↑ '+g; }));
      var h='<tr onclick="tdOpen(\''+_tdA(r.key)+'\')" style="border-top:1px solid #eef2f7;cursor:pointer'+(_td.open===r.key?';background:#f5f8ff':'')+'">'
        +'<td style="'+TD+'">'+_tdChip(r.st)+'</td>'
        +'<td style="'+TD+';font-weight:700;color:#14305c">'+esc(r.name)+' <span style="font-size:11px;font-weight:400;color:#6b7280">'+esc(r.rgn)+'</span></td>'
        +'<td style="'+TD+';font-size:12px;color:'+(r.bad.length?'#b91c1c':(r.good.length?'#15803d':'#9ca3af'))+';max-width:340px">'+(sig.length?esc(sig.slice(0,2).join(' · '))+(sig.length>2?(' 외 '+(sig.length-2)):''):'특이 신호 없음')+'</td>'
        +'<td style="'+TD+';text-align:right;white-space:nowrap">'+_tdF(r.s3)+'</td><td style="'+TD+';text-align:right;white-space:nowrap">'+_tdPct(r.s3,r.y3)+'</td>'
        +'<td style="'+TD+';text-align:right;white-space:nowrap;font-weight:700'+(r.bal>0?'':';color:#9ca3af')+'">'+_tdF(r.bal)+'</td>'
        +'<td style="'+TD+';text-align:right;white-space:nowrap;color:'+(r.over>0?'#dc2626':'#9ca3af')+'">'+(r.over>0?(r.over+'일'):'-')+'</td>'
        +'<td style="'+TD+';white-space:nowrap;color:#374151">'+esc(r.lastDep||'-')+'</td><td style="'+TD+';white-space:nowrap;color:#374151">'+esc(r.who||'')+'</td>'
        +'<td style="'+TD+';text-align:center;color:#6b7280">'+(r.news.length?('소식 '+r.news.length):'')+'</td></tr>';
      return h+(_td.open===r.key?_tdDetail(r):'');
    }).join('');
    pg.innerHTML='<div style="max-width:1320px;margin:0 auto;padding:4px 2px">'
      +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><div style="font-size:18px;font-weight:800;color:#14305c">거래처 동향</div><span style="font-size:12px;color:#6b7280">기준일 '+_tdAgo(0)+' · 최근 3개월(90일)을 작년 같은 기간과 비교</span><span style="flex:1"></span>'
        +['all','서울','화성'].map(function(g){ return '<button style="'+B(_td.rgn===g)+'" onclick="tdSet(\'rgn\',\''+g+'\')">'+(g==='all'?'전체 지점':g)+'</button>'; }).join('')
        +'<button style="'+B(_td.mine)+'" onclick="tdSet(\'mine\','+(!_td.mine)+')">내 담당만</button></div>'
      +'<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">'+K('최근 3개월 매출(공급가)', _tdEok(sum.s3), '작년 같은 기간 대비 '+_tdPct(sum.s3,sum.y3))+K('최근 3개월 입금', _tdEok(sum.d3))+K('미수 잔액', _tdEok(sum.bal))+K('결제기일 지난 금액', '<span style="color:#dc2626">'+_tdEok(sum.od)+'</span>')+K('살펴볼 거래처', '<span style="color:#dc2626">위험 '+cnt['위험']+'</span> <span style="color:#d97706;font-size:15px">· 주의 '+cnt['주의']+'</span>', '<span style="color:#15803d">성장 '+cnt['성장']+'곳</span>')+'</div>'
      +(_td.newsErr?'<div style="font-size:12px;color:#b45309;margin-bottom:8px">'+esc(_td.newsErr)+' — 거래 흐름만으로 판정했습니다.</div>':'')
      +'<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:10px">'
        +[['all','전체 '+base.length],['위험','위험 '+cnt['위험']],['주의','주의 '+cnt['주의']],['성장','성장 '+cnt['성장']],['안정','안정 '+cnt['안정']]].map(function(o){ return '<button style="'+B(_td.f===o[0])+'" onclick="tdSet(\'f\',\''+o[0]+'\')">'+o[1]+'</button>'; }).join('')
        +'<input id="tdQ" value="'+_tdA(_td.q)+'" placeholder="업체명·담당자 검색" oninput="tdSet(\'q\',this.value)" style="'+I+';width:200px;margin-left:6px"></div>'
      +'<div style="background:#fff;border:1px solid #e5eaf1;border-radius:12px;overflow:auto">'+(rows.length?('<table style="width:100%;border-collapse:collapse;font-size:12.5px;min-width:980px"><thead><tr style="background:#f6f8fb;color:#14305c;font-size:11.5px"><th style="'+TH+'">상태</th><th style="'+TH+'">거래처</th><th style="'+TH+'">신호</th><th style="'+TH+';text-align:right">최근 3개월 매출</th><th style="'+TH+';text-align:right">작년 대비</th><th style="'+TH+';text-align:right">미수</th><th style="'+TH+';text-align:right">기일 경과</th><th style="'+TH+'">마지막 입금</th><th style="'+TH+'">담당</th><th style="'+TH+'"></th></tr></thead><tbody>'+body+'</tbody></table>'):'<div style="padding:34px;text-align:center;color:#9ca3af;font-size:13px">'+(_td.mine?'내 담당 업체 중 해당하는 곳이 없습니다.':'해당하는 거래처가 없습니다.')+'</div>')+'</div>'
      +(rows.length>300?'<div style="font-size:11.5px;color:#6b7280;margin-top:6px">앞에서부터 300곳만 표시 — 검색으로 좁혀 주세요.</div>':'')
      +'<div style="font-size:11.5px;color:#6b7280;margin-top:8px;line-height:1.7">판정 기준 — <b>위험·주의</b>: 결제기일 경과 · 60일 넘게 입금 없음 · 미수 증가 · 매출 급감(작년 또는 직전 3개월의 절반 이하) · 어음 결제 전환 · 나쁜 소식. <b>성장</b>: 주의 신호 없이 매출 30% 이상 증가 또는 좋은 소식. 최근 18개월 안에 거래가 있거나 미수가 남은 거래처만 보입니다. 줄을 누르면 12개월 흐름과 소식이 열립니다.</div></div>';
  };
  // 일정(메모장) 맨 위 — 내 담당 업체 동향 카드
  window.tdOpenMine=function(){ _td.mine=true; _td.f='all'; _td.rgn='all'; _td.q=''; _td.open=''; switchPage('trend', true); };
  function _tdBanner(){
    var me=_coMe(); if(!me) return ''; var mine=[]; try{ mine=_coMine(me); }catch(_e){} if(!mine.length) return '';
    if(!_fxLoaded) return '';
    if(!_td.news){ _tdLoadNews().then(function(){ try{ if(document.getElementById('pageMemo') && document.getElementById('pageMemo').classList.contains('active')) renderMemoPage(true); }catch(_e){} }); }
    var rs=_tdAll().filter(function(r){ return r.who===me; }); if(!rs.length) return '';
    var c={'위험':0,'주의':0,'성장':0}, od=0; rs.forEach(function(r){ if(c[r.st]!==undefined) c[r.st]++; od+=r.od; });
    var top=rs.filter(function(r){ return r.st==='위험'||r.st==='주의'; }).sort(function(a,b){ return b.score-a.score || b.od-a.od; }).slice(0,2).map(function(r){ return esc(r.name)+' — '+esc(r.bad[0]||''); });
    var warn=c['위험']+c['주의'];
    return '<div class="mm-smc co" onclick="tdOpenMine()" style="'+(c['위험']?'border-color:#fecaca;background:#fef2f2;color:#b91c1c':(warn?'border-color:#fde68a;background:#fffbeb;color:#b45309':''))+'"><b>내 담당 업체 동향</b><span>'
      +(warn?('위험 '+c['위험']+' · 주의 '+c['주의']+(od>0?(' · 기일 지난 미수 <span class="co-amt">'+_tdF(od)+'원</span>'):'')):'살펴볼 곳 없음')+(c['성장']?(' · 성장 '+c['성장']):'')
      +(top.length?(' <span style="font-weight:400">· '+top.join(' / ')+'</span>'):'')+'</span><a>자세히 →</a></div>';
  }
