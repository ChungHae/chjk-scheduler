  // ─── r367: 품번 정리 — 원장·가격표 품번을 읽어 차단품·메이커 빈칸·표기 확인·종류별로 보여 준다. 자료는 고치지 않는다 ───
  var _pt={v:'blk',q:'',kind:'',on:false,D:null,busy:false,err:''};
  async function _ptBuild(){
    await _qEnsureAllIdx(); var mks=(priceMakers||[]), bl=await _qConc(mks.map(function(m){ return m.id; }), _priceBlobGet, 6), P={}, sp=[], fail=[], O=[];
    mks.forEach(function(m,i){ var g={}; if(!Array.isArray(bl[i])){ if(m.count) fail.push(m.name); return; }
      bl[i].forEach(function(r){ var k=_qNorm(r&&r.spec); if(!k) return; var p=P[k]=P[k]||{mk:m.name,s:String(r.spec).trim(),st:''}; if(r.st==='차단품') p.st='차단품'; else if(r.st&&!p.st) p.st=r.st;
        var q=k+'|'+(r.qr||''); (g[q]=g[q]||[]).push(r); });   // 수량 구간(qr)이 다르면 중복이 아니다
      Object.keys(g).forEach(function(q){ var a=g[q]; if(a.length<2) return; var e=a.filter(function(r,j){ return a.findIndex(function(x){ return Number(x.ega)===Number(r.ega); })===j; }).length>1;
        sp.push({k:_qNorm(a[0].spec), s:a.map(function(r){ return String(r.spec).trim(); }).filter(function(x,j,z){ return z.indexOf(x)===j; }).join('  /  '), w:m.name+' 가격표', d:e?'가격이 다름':'가격은 같음', n:a.length}); }); });
    Object.keys(_qAllIdx||{}).forEach(function(k){ var a=_qAllIdx[k], p=P[k], v={}, sv={}, mv={}; a.forEach(function(x){ v[x.vid]=1; sv[String(x.r.spec).trim()]=1; var m=String((x.r.info&&x.r.info.maker)||'').trim(); if(m) mv[m]=1; });
      var s=String(a[0].r.spec).trim(), n=((a.find(function(x){ return x.r.name; })||{r:{}}).r.name)||'', m=Object.keys(mv).join('+'), o={k:k,s:s,n:String(n),v:Object.keys(v).length,mk:m||(p?p.mk:''),st:p?p.st:'',g:''}, c=_qhMakerOf({spec:s,info:{maker:o.mk}}), d=_qsmOf({spec:s},c);
      if(!o.mk){ var h=[]; [['SMC','SMC'],['CDC','CDC'],['NITTA','NITTA MOORE'],['CONVUM','CONVUM']].forEach(function(z){ if(z[0]!=='SMC'&&!_QSM_M[z[0]]) return; var y=_qsmOf({spec:s},{cls:z[0]}); if(y) h.push([z[1],y]); }); o.g=h.map(function(z){ return z[0]; }).join(' 또는 '); d=h.length===1?h[0][1]:null; }
      o.kind=d?d.name.replace(/^(클린 사양|2차전지 대응|동계·불소계 불가 사양) /,'').replace(/ ?\(.*$/,''):''; O.push(o);
      var ss=Object.keys(sv); if(ss.length>1) sp.push({k:k,s:ss.join('  /  '),w:'거래처 원장',d:'띄어쓰기·기호가 다름',n:ss.length}); });
    O.sort(function(a,b){ return b.v-a.v||(a.s<b.s?-1:1); }); return {O:O,sp:sp,np:Object.keys(P).length,fail:fail,at:Date.now()};
  }
  function _ptKinds(D){ var g={}; D.O.forEach(function(o){ var k=o.kind||'(종류 확인 필요)', x=g[k]=g[k]||{k:k,n:0,b:0,m:{}}; x.n++; if(o.st==='차단품') x.b++; if(o.mk) x.m[o.mk.toUpperCase()]=1; }); return Object.keys(g).map(function(k){ return g[k]; }).sort(function(a,b){ return b.n-a.n; }); }
  function _ptList(){ var D=_pt.D, q=_qNorm(_pt.q), f=function(o){ return !q||_qNorm(o.s).indexOf(q)>=0||_qNorm(o.n||'').indexOf(q)>=0||_qNorm(o.kind||'').indexOf(q)>=0; };
    if(_pt.v==='sp') return D.sp.filter(f); if(_pt.v==='kind') return _ptKinds(D).filter(function(x){ return !q||_qNorm(x.k).indexOf(q)>=0; });
    return D.O.filter(function(o){ return (_pt.v==='blk'?o.st==='차단품':_pt.v==='mk'?!o.mk:(o.kind||'(종류 확인 필요)')===_pt.kind)&&f(o); }); }
  var _PT_H={blk:['품번','제품 종류','원장 거래처 수','가격표 상태'],mk:['품번','원장 품목명','짐작되는 메이커','제품 종류','원장 거래처 수'],sp:['함께 확인할 표기','자료','다른 점'],kind:['제품 종류','원장 품번 수','차단품','메이커'],one:['품번','원장 품목명','메이커','원장 거래처 수','가격표 상태']};
  function _ptCells(x){ return _pt.v==='blk'?[x.s,x.kind||'확인 필요',x.v,x.st]:_pt.v==='mk'?[x.s,x.n,x.g||'확인 필요',x.kind||'확인 필요',x.v]:_pt.v==='sp'?[x.s,x.w,x.d]:_pt.v==='kind'?[x.k,x.n,x.b,Object.keys(x.m).slice(0,6).join(', ')]:[x.s,x.n,x.mk||'(빈칸)',x.v,x.st]; }
  function _ptPaint(){
    var box=document.getElementById('apBody'); if(!box||!_pt.on) return; var D=_pt.D;
    if(!D){ box.innerHTML='<div class="ap-bn'+(_pt.err?' e':'')+'">'+esc(_pt.err||'원장과 가격표의 품번을 읽는 중…')+(_pt.err?' <button class="btn" style="padding:2px 9px;font-size:12px" onclick="ptOpen(true)">다시 읽기</button>':'')+'</div>'; return; }
    var c={blk:D.O.filter(function(o){ return o.st==='차단품'; }).length,mk:D.O.filter(function(o){ return !o.mk; }).length,sp:D.sp.length,kind:_ptKinds(D).filter(function(x){ return x.k.charAt(0)!=='('; }).length};
    var note={blk:'가격표에 차단품으로 적힌 품번 중 거래처 원장에 있는 것입니다. 거래처가 많은 순서입니다.',mk:'원장에 메이커가 없고 가격표에도 없는 품번입니다. 짐작은 품번 모양으로 본 것이라 확인이 필요합니다.',sp:'기호나 띄어쓰기만 다르거나, 같은 품번이 두 번 들어 있는 것입니다. 서로 다른 제품일 수도 있습니다.',kind:'품번으로 나눈 제품 종류입니다. 종류를 누르면 품번이 나옵니다.',one:'"'+_pt.kind+'" 품번입니다.'}[_pt.v];
    var R=_ptList(), M=300, tab=function(v,t){ var on=_pt.v===v||(v==='kind'&&_pt.v==='one'); return '<button class="btn" aria-pressed="'+on+'" style="border-radius:0;'+(on?'background:#1B3A6B;color:#fff':'')+'" onclick="ptView(\''+v+'\')">'+t+' '+c[v].toLocaleString()+'</button>'; };
    box.innerHTML='<div class="ap-bn">거래처 원장 품번 <b>'+D.O.length.toLocaleString()+'</b>개 · 가격표 품번 <b>'+D.np.toLocaleString()+'</b>개 · '+(_IS_STAGE?'<b>테스트 사이트 자료</b>':'정식 자료')+' · 보기만 하며 자료는 바뀌지 않습니다.'+(D.fail.length?' <b style="color:#b45309">'+esc(D.fail.join(', '))+' 가격표를 읽지 못해 빠졌습니다.</b>':'')+' <button class="btn" style="padding:2px 9px;font-size:12px" onclick="ptOpen(true)">다시 읽기</button> <button class="btn" style="padding:2px 9px;font-size:12px" onclick="ptClose()">닫기</button></div>'
      +'<div class="po-sec"><div class="po-sh">'+tab('blk','차단품')+tab('mk','메이커 빈칸')+tab('sp','표기 확인')+tab('kind','제품 종류')+'<input id="ptQ" class="po-flat" style="width:200px;border-bottom:1px solid #d3dce6" placeholder="품번·종류 찾기" aria-label="품번·종류 찾기" value="'+_qa(_pt.q)+'" oninput="ptFind(this.value)"><span style="flex:1"></span><button class="btn" onclick="ptXlsx()">엑셀 받기</button></div><div class="po-sh"><span class="po-note">'+esc(note)+'</span></div><div class="po-tw"><table class="po-tbl" id="ptTbl"></table></div><div class="po-sh"><span class="po-note" id="ptMore"></span></div></div>';
    _ptRows(R,M);
  }
  function _ptRows(R,M){
    var t=document.getElementById('ptTbl'); if(!t) return; R=R||_ptList(); M=M||300; var act=_pt.v==='blk'||_pt.v==='one', J=function(s){ return _qa(JSON.stringify(s)); };
    t.innerHTML='<thead><tr>'+_PT_H[_pt.v].map(function(h){ return '<th>'+h+'</th>'; }).join('')+(act?'<th style="width:110px">대체품</th>':'')+'</tr></thead><tbody>'+(R.slice(0,M).map(function(x){ return '<tr>'+_ptCells(x).map(function(v,i){ var num=typeof v==='number'; return '<td class="'+(num?'c':'')+'">'+(i===0&&_pt.v==='kind'?'<a href="#" style="color:#1B3A6B;font-weight:700" onclick="ptKind('+J(x.k)+');return false">'+esc(v)+'</a>':(i===0?'<b style="color:#14305c">'+esc(v)+'</b>':esc(num?v.toLocaleString():v)))+'</td>'; }).join('')+(act?'<td class="c">'+(/SMC/i.test(x.mk)?'<button class="btn" style="padding:2px 9px;font-size:12px" onclick="ptAlt('+J(x.s)+')">대체품 찾기</button>':'')+'</td>':'')+'</tr>'; }).join('')||'<tr><td class="po-emp" colspan="6">해당하는 품번이 없습니다.</td></tr>')+'</tbody>';
    document.getElementById('ptMore').textContent=R.length>M?(R.length.toLocaleString()+'개 중 '+M+'개만 보입니다. 찾기를 쓰거나 엑셀로 받으면 모두 볼 수 있습니다.'):(R.length.toLocaleString()+'개');
  }
  window.ptOpen=async function(re){ _pt.on=true; if(re) _pt.D=null; _pt.err=''; _ptPaint(); if(_pt.D||_pt.busy) return; _pt.busy=true; try{ _pt.D=await _ptBuild(); }catch(e){ _pt.err='품번을 읽지 못했습니다. '+(e&&e.message||e); } _pt.busy=false; _ptPaint(); };
  window.ptView=function(v){ _pt.v=v; _pt.q=''; _ptPaint(); }; window.ptKind=function(k){ _pt.v='one'; _pt.kind=k; _pt.q=''; _ptPaint(); }; window.ptFind=function(q){ _pt.q=q; _ptRows(); };
  window.ptClose=function(){ _pt.on=false; _apPaint(); };
  window.ptAlt=function(s){ _pt.on=false; _apOpen(s,1,null); };
  window.ptXlsx=async function(){ if(!_pt.D) return; var v=_pt.v,q=_pt.q; try{ await _ensureXlsxLib(); var wb=XLSX.utils.book_new(); _pt.q='';
      [['blk','차단품'],['mk','메이커 빈칸'],['sp','표기 확인'],['kind','제품 종류']].concat(v==='one'?[['one','선택한 종류']]:[]).forEach(function(z){ _pt.v=z[0]; XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([_PT_H[z[0]]].concat(_ptList().map(_ptCells))), z[1]); });
      var f='품번 정리'+(_IS_STAGE?'(테스트 자료)':'')+'_'+_qTodayYmd()+'.xlsx'; XLSX.writeFile(wb,f); }catch(e){ showInfoModal('엑셀 받기','엑셀을 만들지 못했습니다. '+(e&&e.message||e)); } finally{ _pt.v=v; _pt.q=q; } };
