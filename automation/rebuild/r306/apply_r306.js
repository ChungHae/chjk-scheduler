// r306 적용기 — (1) r304 브랜드 칩이 26px 칸을 넘쳐 '일회성' 체크칸을 덮던 문제. 칸을 62px 로 넓히고 칩은 칸 안에서만(넘치면 …).
//  (2) 가격표 조회: 고른 메이커에 없으면 다른 메이커 가격표에 있는지 알려 주고 한 번에 넘어간다. (3) 견적 규격 검색 띄어쓰기 보정(r305 에 있으면 건너뜀).
//  r304 필요. 마커는 건드리지 않는다.
var fs=require('fs');
function r306Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R306 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var MOD="  // ─── r306: 가격표 조회 — 다른 메이커 가격표에 있는 규격 안내 ───\n"
    +"  var _priceOtherWarm=false;\n"
    +"  function _priceOtherHint(q, cur){\n"
    +"    try{\n"
    +"      if(!q) return '';\n"
    +"      if(!_qPriceIdx){ if(!_priceOtherWarm && _fbDbUrl){ _priceOtherWarm=true; _qBuildPriceIdx().then(function(){ _priceOtherWarm=false; try{ priceRenderResult(); }catch(_e){} }).catch(function(){ _priceOtherWarm=false; }); } return '<div style=\"margin-top:8px;font-size:12px;color:#9ca3af\">다른 메이커 가격표도 찾는 중…</div>'; }\n"
    +"      var cnt={}, ex={}; Object.keys(_qPriceIdx).forEach(function(k){ if(k.indexOf(q)<0) return; var p=_qPriceIdx[k], mk=p&&p.maker; if(!mk || mk===cur) return; cnt[mk]=(cnt[mk]||0)+1; if(!ex[mk]) ex[mk]=p.spec; });\n"
    +"      var ms=Object.keys(cnt); if(!ms.length) return '';\n"
    +"      return '<div style=\"margin-top:10px;font-size:13px;color:#374151\">다른 메이커 가격표에 있습니다 — '+ms.map(function(mk){ var m=(priceMakers||[]).find(function(x){ return x.name===mk; }); if(!m) return ''; return '<button type=\"button\" onclick=\"priceJumpMaker(\\''+m.id+'\\')\" style=\"margin:0 4px;border:1px solid #1B3A6B;background:#eef4fb;color:#1B3A6B;font-weight:700;font-size:12.5px;padding:3px 10px;cursor:pointer\">'+esc(mk)+' '+cnt[mk]+'건'+(cnt[mk]===1?(' ('+esc(ex[mk])+')'):'')+' 보기</button>'; }).join('')+'</div>';\n"
    +"    }catch(_e){ return ''; }\n"
    +"  }\n"
    +"  window.priceJumpMaker=function(id){\n"
    +"    _priceMakerId=id||null; _pricePage=0; try{ var sel=document.getElementById('priceMakerSel'); if(sel) sel.value=id; }catch(_e){}\n"
    +"    priceEnsureData();   // 검색어는 그대로 두고 메이커만 바꾼다\n"
    +"  };\n";
  var OPS=[
    ['<col class="qm-h" style="width:46px"><col class="qm-h" style="width:26px">', '<col class="qm-h" style="width:46px"><col class="qm-h" style="width:62px">', 1, "COL"],
    ['min-width:${1100+_nameW+_etaW+90*_nC}px', 'min-width:${1136+_nameW+_etaW+90*_nC}px', 1, "MINW"],
    ['<td class="qm-h" style="padding:6px 2px;text-align:center">${cInfo}</td>', '<td class="qm-h" style="padding:6px 2px;text-align:center;overflow:hidden;white-space:nowrap">${cInfo}</td>', 1, "TD"],
    ['display:inline-block;max-width:92px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle;padding:1px 6px;', 'display:inline-block;max-width:56px;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;vertical-align:middle;padding:1px 4px;', 1, "CHIP"],
    ["  window.priceSearch=function(){ _pricePage=0; priceRenderResult(); };", MOD+"  window.priceSearch=function(){ _pricePage=0; priceRenderResult(); };", 1, "PMOD"],
    ["font-size:13px;border:1px solid #eef2f7\">일치하는 규격이 없습니다.</td></tr>'; }", "font-size:13px;border:1px solid #eef2f7\">일치하는 규격이 없습니다.'+_priceOtherHint(q, _curMk)+'</td></tr>'; }", 1, "PHINT"]
  ];
  var QS_OLD="    if(qh) view = view.filter(function(vw){ return _qNormH(vw.r && vw.r.spec).indexOf(qh) >= 0; });";
  var QS_NEW="    if(qh){ var _vf = view.filter(function(vw){ return _qNormH(vw.r && vw.r.spec).indexOf(qh) >= 0; }); if(_vf.length) view=_vf; }   // r305: 하나도 안 맞으면 느슨한 결과";
  if(s.indexOf(QS_NEW)<0) OPS.push([QS_OLD, QS_NEW, 1, "QSEARCH"]);
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r306Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r306Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
