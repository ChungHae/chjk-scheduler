// r324 적용기 — 원장 저장을 '서버 최신본 + 내가 바꾼 줄만' 으로 합쳐 쓴다 (사용자 12-22: 견적에서 원장 수정·삭제·추가가 저장 안 됨)
//  예전: 화면에 들고 있던 원장 사본(세션 캐시·열어 둔 시점 그대로)을 통째로 PUT.
//   → 다른 창·다른 직원·관리 작업이 그 사이 고친/지운/추가한 줄을 견적 저장·원장 관리 저장이 옛 내용으로 되돌렸다.
//   → 견적 엑셀 업로드는 _qCurId 만 바꾸고 그 업체 원장을 읽지 않아, 견적 저장 때 엉뚱한(이전 업체) 사본이 섞여 들어갈 수 있었다.
//  지금: 저장 직전에 서버 최신본을 캐시 없이 읽고, 열 때 찍어 둔 기준과 비교해 바뀐 줄·지운 줄·새 줄만 반영해 PUT.
//   원장 관리 창도 열 때 서버 최신본을 읽는다. 마커는 건드리지 않는다.
var fs=require('fs');
function r324Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R324 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var HELP=[
    "  // ─── r324: 원장 저장 = 서버 최신본 + 내가 바꾼 줄만 ───",
    "  var _qBase={};   // 견적 화면 _qRows 의 기준(불러온 시점) — _rid → 줄",
    "  async function _qBlobGetFresh(id){ if(!_fbDbUrl) throw new Error('동기화 연결 필요'); var r=await _fbFetch(`${_fbDbUrl}/${_FB_PATH}_quote/${id}.json`); if(!r||!r.ok) throw new Error('원장 최신본 읽기 실패 (HTTP '+(r?r.status:'네트워크')+')'); var d=await r.json(); var a=(d==null)?[]:(Array.isArray(d)?d:(typeof d==='object'?Object.keys(d).map(function(k){ return d[k]; }):[])); a=a.filter(function(x){ return x!=null; }); try{ _qBlobCache[id]=JSON.parse(JSON.stringify(a)); }catch(e){} return a; }",
    "  function _qRowSig(r){ var o={}; Object.keys(r||{}).sort().forEach(function(k){ if(k!=='_rid') o[k]=r[k]; }); return JSON.stringify(o); }",
    "  function _qBaseOf(rows){ var m={}; (rows||[]).forEach(function(r){ if(r){ if(!r._rid) r._rid='q'+(_qRidSeq++); m[r._rid]=JSON.parse(JSON.stringify(r)); } }); return m; }",
    "  async function _qLedgerSaveMerged(vid, base, cur){",
    "    if(_isViewer()) return (cur||[]).map(function(r){ var o=Object.assign({},r); delete o._rid; return o; });",
    "    var fresh=await _qBlobGetFresh(vid);",
    "    var del={}, mod=[], add=[], seen={};",
    "    (cur||[]).forEach(function(c){ if(!c) return; var b=(c._rid&&base)?base[c._rid]:null; if(c._rid) seen[c._rid]=1; if(!b){ add.push(c); return; } if(_qRowSig(b)!==_qRowSig(c)) mod.push({k:_qNorm(b.spec), r:c}); });",
    "    Object.keys(base||{}).forEach(function(rid){ if(!seen[rid]){ var k=_qNorm(base[rid]&&base[rid].spec); if(k) del[k]=1; } });",
    "    var out=fresh.filter(function(r){ return !(r && del[_qNorm(r.spec)]); });",
    "    function cl(r){ var o=Object.assign({},r); delete o._rid; return o; }",
    "    function idx(k){ for(var i=0;i<out.length;i++){ if(out[i] && _qNorm(out[i].spec)===k) return i; } return -1; }",
    "    function put(k, r){ var i=idx(k); if(i>=0) out[i]=cl(r); else out.push(cl(r)); }",
    "    mod.forEach(function(m){ var nk=_qNorm(m.r.spec); if(!nk) return; var b=base[m.r._rid]||{}; var i=idx(m.k); var tgt=(i>=0)?Object.assign({},out[i]):cl(b);",
    "      var ks={}; Object.keys(b).concat(Object.keys(m.r)).forEach(function(k){ if(k!=='_rid') ks[k]=1; });",
    "      Object.keys(ks).forEach(function(k){ if(JSON.stringify(b[k])!==JSON.stringify(m.r[k])){ if(m.r[k]===undefined) delete tgt[k]; else tgt[k]=JSON.parse(JSON.stringify(m.r[k])); } });   // 내가 바꾼 칸만",
    "      if(i>=0) out.splice(i,1); var j=idx(nk); if(j>=0) out[j]=tgt; else if(i>=0) out.splice(i,0,tgt); else out.push(tgt); });",
    "    add.forEach(function(c){ var k=_qNorm(c.spec); if(k) put(k, c); });",
    "    out=out.filter(function(r){ return r && String(r.spec||'').trim()!==''; });",
    "    var pos={}; (cur||[]).forEach(function(c,i){ var k=c&&_qNorm(c.spec); if(k && !(k in pos)) pos[k]=i; });   // 내 화면 순서를 지키고, 남이 새로 넣은 줄은 뒤에",
    "    out=out.map(function(r,i){ return {r:r,i:i}; }).sort(function(a,b){ var pa=pos[_qNorm(a.r.spec)], pb=pos[_qNorm(b.r.spec)]; if(pa!=null&&pb!=null) return pa-pb; if(pa!=null) return -1; if(pb!=null) return 1; return a.i-b.i; }).map(function(x){ return x.r; });",
    "    await _qBlobPut(vid, out);",
    "    return JSON.parse(JSON.stringify(out));",
    "  }",
    "  function _qAdoptRows(vid, out){ if(_qCurId!==vid) return; _qRows=JSON.parse(JSON.stringify(out||[])); try{ _applyPriceSyncToRows(_qRows); }catch(e){} _qBase=_qBaseOf(_qRows); }",
    ""].join("\n");
  var OPS=[
    ["  async function _qBlobDel(id){", HELP+"  async function _qBlobDel(id){", 1, "HELP"],
    ["    _qCurId=id; _qRows=[];\n", "    _qCurId=id; _qRows=[]; _qBase={};\n", 1, "SELRESET"],
    ["      if(_qCurId===id){ _qCurId=''; _qRows=[];", "      if(_qCurId===id){ _qCurId=''; _qRows=[]; _qBase={};", 1, "DELRESET"],
    ["      _qCurId=''; _qRows=[];\n", "      _qCurId=''; _qRows=[]; _qBase={};\n", 1, "CLRRESET"],
    // 견적 화면: 거래처 고를 때 기준 찍기
    ["    var rows=await _qBlobGet(id); _qRows=Array.isArray(rows)?rows:[];\n    try{ await _ensurePriceSyncMap(); _applyPriceSyncToRows(_qRows); }catch(_e){}\n",
     "    var rows=await _qBlobGet(id); _qRows=Array.isArray(rows)?rows:[];\n    try{ await _ensurePriceSyncMap(); _applyPriceSyncToRows(_qRows); }catch(_e){}\n    _qBase=_qBaseOf(_qRows);   // r324\n", 1, "SELBASE"],
    // 견적 화면 규격 수정·삭제 (_qSaveRows)
    ["    var clean=_qRows.map(function(r){ var o=Object.assign({},r); delete o._rid; return o; });\n    var idx=quoteVendors.find(function(v){ return v.id===_qCurId; }); if(idx) idx.count=clean.length;\n    return _qBlobPut(_qCurId, clean).then(function(){ saveAll(); });",
     "    var _vid=_qCurId;   // r324: 서버 최신본에 바뀐 줄만 합쳐 저장\n    return _qLedgerSaveMerged(_vid, _qBase, _qRows).then(function(out){ _qAdoptRows(_vid, out); var idx=quoteVendors.find(function(v){ return v.id===_vid; }); if(idx) idx.count=out.length; saveAll(); });", 1, "SAVEROWS"],
    // 규격 추가/수정 팝업 (qsSave) · 규격 추가 (qaSave)
    ["_qBlobPut(_qCurId,_qRows).then(function(){", "_qLedgerSaveMerged(_qCurId,_qBase,_qRows).then(function(_o){ _qAdoptRows(_qCurId,_o);", 1, "QS"],
    ["_qBlobPut(_qCurId, _qRows).then(function(){", "_qLedgerSaveMerged(_qCurId, _qBase, _qRows).then(function(_o){ _qAdoptRows(_qCurId,_o);", 1, "QA"],
    // 견적 저장 때 원장 반영
    ["    if(!changed) return;\n    try{\n      await _qBlobPut(_qCurId, _qRows);\n      var v=quoteVendors.find(function(x){ return x.id===_qCurId; });\n      if(v){ v.count=_qRows.length; saveAll(); }",
     "    if(!changed) return;\n    try{\n      var _fv=_qCurId, _fo=await _qLedgerSaveMerged(_fv, _qBase, _qRows); _qAdoptRows(_fv, _fo);   // r324\n      var v=quoteVendors.find(function(x){ return x.id===_fv; });\n      if(v){ v.count=_fo.length; saveAll(); }", 1, "FLUSH"],
    // 견적 엑셀 업로드: 그 업체 원장을 실제로 읽어 둔다
    ["        _qCurId=vid; renderQCart();",
     "        _qCurId=vid; _qRows=[]; _qBase={};   // r324: 이전 업체 원장 사본이 남지 않게 그 업체 원장을 읽어 둔다\n        if(vid){ try{ var _ur=await _qBlobGet(vid); _qRows=Array.isArray(_ur)?_ur:[]; try{ await _ensurePriceSyncMap(); _applyPriceSyncToRows(_qRows); }catch(_e){} _qBase=_qBaseOf(_qRows); }catch(_e){} }\n        renderQCart();", 1, "QUUP"],
    // 원장 엑셀 업로드 · 거래명세표 품목 등록: 최신본에서 합치기
    ["      var existing=[]; if(ex){ try{ var eb=await _qBlobGet(id); if(Array.isArray(eb)) existing=eb; }catch(e){} }",
     "      var existing=[]; if(ex){ var eb=await _qBlobGetFresh(id); if(Array.isArray(eb)) existing=eb; }   // r324: 최신본 (읽기 실패면 저장하지 않는다)", 1, "XUP"],
    ["      if(_qCurId===id){ _qRows=merged; }", "      if(_qCurId===id){ _qRows=merged; _qBase=_qBaseOf(_qRows); }", 1, "XUPBASE"],
    ["    var rows = (await _qBlobGet(vid)) || [];", "    var rows = await _qBlobGetFresh(vid);   // r324: 최신본", 1, "AS"],
    // 원장 관리: 열 때 최신본 · 기준 찍기 · 저장은 합치기
    ["  var _lmVid='', _lmRows=[], _lmSel={}, _lmTimer=null, _lmBusy=false;", "  var _lmVid='', _lmRows=[], _lmSel={}, _lmTimer=null, _lmBusy=false, _lmBase={};", 1, "LMVAR"],
    ["    try{ rows=await _qBlobGet(vid); }catch(e){}\n    _lmRows=Array.isArray(rows)?JSON.parse(JSON.stringify(rows)):[];\n    try{ await _ensurePriceSyncMap(); _applyPriceSyncToRows(_lmRows); }catch(_e){}",
     "    try{ rows=await _qBlobGetFresh(vid); }catch(e){ try{ rows=await _qBlobGet(vid); }catch(_e){} }   // r324: 서버 최신본\n    _lmRows=Array.isArray(rows)?JSON.parse(JSON.stringify(rows)):[];\n    try{ await _ensurePriceSyncMap(); _applyPriceSyncToRows(_lmRows); }catch(_e){}\n    _lmBase=_qBaseOf(_lmRows);", 1, "LMOPEN"],
    ["    var clean=_lmRows.filter(function(r){ return String(r.spec||'').trim()!==''; })\n                     .map(function(r){ var o=Object.assign({},r); delete o._rid; return o; });\n    _qBlobPut(_lmVid, clean).then(function(){",
     "    _qLedgerSaveMerged(_lmVid, _lmBase, _lmRows).then(function(clean){   // r324: 최신본 + 바뀐 줄만\n      _lmRows=JSON.parse(JSON.stringify(clean)); try{ _applyPriceSyncToRows(_lmRows); }catch(_e){} _lmBase=_qBaseOf(_lmRows); _lmSel={}; _lmNew=[];", 1, "LMSAVE"],
    ["        try{ _applyPriceSyncToRows(_qRows); }catch(e){}\n        try{ renderQResults(); }catch(e){}\n      }\n      _lmBusy=false;",
     "        try{ _applyPriceSyncToRows(_qRows); }catch(e){}\n        _qBase=_qBaseOf(_qRows);   // r324\n        try{ renderQResults(); }catch(e){}\n      }\n      _lmBusy=false;", 1, "LMQ"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r324Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r324Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
