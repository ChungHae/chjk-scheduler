// r304 적용기 — 견적 작성 표: 줄마다 브랜드(메이커)를 보여 준다 (ℹ️ 칸에 작은 칩). 브랜드 = 원장 추가정보의 메이커 → 가격표 메이커명 → SMC 판정.
//  마커는 건드리지 않는다.
var fs=require('fs');
function r304Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R304 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var MOD="  // ─── r304: 견적 작성 표의 브랜드 칩 ───\n"
    +"  var _qBdWarm=false;\n"
    +"  function _qBrandChip(c, rest){\n"
    +"    try{\n"
    +"      if(!c || !String(c.spec||'').trim()) return rest;\n"
    +"      var mk='', key=_qRowKey(c.spec);\n"
    +"      var r=(_qRows||[]).find(function(x){ return x && x.info && x.info.maker && _qRowKey(x.spec)===key; }); if(r) mk=String(r.info.maker).trim();\n"
    +"      var o=_qhMakerOf(mk?{spec:c.spec, info:{maker:mk}}:c);\n"
    +"      if(!o.name){ if(!_qPriceIdx && !_qBdWarm && typeof _qBuildPriceIdx==='function' && _fbDbUrl){ _qBdWarm=true; _qBuildPriceIdx().then(function(){ try{ renderQCart(); }catch(_e){} }).catch(function(){}); } return rest; }\n"
    +"      var bg={SMC:'#1B3A6B',CONVUM:'#c0392b',NITTA:'#d97706',CDC:'#6d28d9'}[o.cls]||'#64748b';\n"
    +"      var chip='<span class=\"q-bd\" title=\"브랜드: '+esc(o.name)+'\" style=\"display:inline-block;max-width:92px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle;padding:1px 6px;border-radius:4px;font-size:10.5px;font-weight:700;color:#fff;background:'+bg+';white-space:nowrap\">'+esc(o.name)+'</span>';\n"
    +"      return chip+(/qShowInfoSpec/.test(rest)?rest:'');\n"
    +"    }catch(_e){ return rest; }\n"
    +"  }\n";
  var OPS=[
    ["'<span style=\"color:#d5dbe3\">·</span>';", "'<span style=\"color:#d5dbe3\">·</span>';\n      cInfo=_qBrandChip(c, cInfo);   // r304 브랜드", 1, "CELL"],
    ["  function _qhMakerOf(c){", MOD+"  function _qhMakerOf(c){", 1, "MOD"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r304Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r304Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
