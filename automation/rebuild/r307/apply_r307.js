// r307 적용기 — 메이커(브랜드)와 매입처를 구분한다.
//  · 가격표 업로드: '매입처'(구매처·공급사) 열과 '품명'(품목) 열을 읽는다. 매입처 열이 '매입가' 로 잘못 읽히지 않게 한다. 내보내기에도 포함.
//  · 견적 작성 표: 브랜드 칩 아래에 매입처를 작은 글씨로 보여 준다(화면 전용). 인쇄·PDF·메일 견적서에는 원래 메이커·매입처 칸이 없다 — 그대로.
//  · 가격표 조회: 규격 옆에 매입처 표시.  r304·r306 필요. 마커는 건드리지 않는다.
var fs=require('fs');
function r307Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R307 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var SRCFN="  // ─── r307: 매입처(화면 전용) ───\n"
    +"  function _qSrcOf(c, key){\n"
    +"    try{ var r=(_qRows||[]).find(function(x){ return x && x.info && x.info.src && _qRowKey(x.spec)===key; }); if(r) return String(r.info.src).trim();\n"
    +"      var p=(typeof _qPriceIdx!=='undefined' && _qPriceIdx)?_qPriceIdx[_qNorm(c.spec)]:null; return p?String(p.src||'').trim():''; }catch(_e){ return ''; }\n"
    +"  }\n"
    +"  function _qSrcLine(c, key, mk){\n"
    +"    var sv=_qSrcOf(c, key); if(!sv || sv===mk) return '';\n"
    +"    return '<div class=\"q-src\" title=\"매입처: '+esc(sv)+' — 이 화면에서만 보입니다. 견적서(인쇄·PDF·메일)에는 나오지 않습니다.\" style=\"font-size:10px;color:#6b7280;max-width:58px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:1px auto 0;line-height:1.25\">'+esc(sv)+'</div>';\n"
    +"  }\n";
  var OPS=[
    ["    var cBuy=col(['매입가','매입단가','매입원가','매입']);\n",
     "    var cBuy=col(['매입가','매입단가','매입원가','매입']);\n"
    +"    var cSrc=-1, cNm=-1; for(var _hi=0;_hi<hdr.length;_hi++){ var _hn0=hdr[_hi].replace(/\\s/g,''); if(cSrc<0 && /^(매입처|구매처|구입처|공급사|공급처)$/.test(_hn0)) cSrc=_hi; if(cNm<0 && /^(품명|품목|품목명)$/.test(_hn0)) cNm=_hi; }   // r307\n"
    +"    if(cBuy>=0 && cBuy===cSrc){ cBuy=-1; for(var _bi=0;_bi<hdr.length;_bi++){ if(_bi!==cSrc && /매입가|매입단가|매입원가/.test(hdr[_bi])){ cBuy=_bi; break; } } }   // r307: '매입처' 열을 매입가로 읽지 않는다\n", 1, "PARSE1"],
    ["[cMk,cSp,cE,cBuy,cU,cQ,cS,cCode,cBox,cGrade,cCat].forEach(", "[cMk,cSp,cE,cBuy,cU,cQ,cS,cCode,cBox,cGrade,cCat,cSrc,cNm].forEach(", 1, "PARSE2"],
    ["if(bp>0) o.buy=bp;\n", "if(bp>0) o.buy=bp;\n      var _sc=(cSrc>=0&&row[cSrc]!=null)?String(row[cSrc]).trim():''; if(_sc) o.src=_sc; var _pn=(cNm>=0&&row[cNm]!=null)?String(row[cNm]).trim():''; if(_pn) o.name=_pn;   // r307\n", 1, "PARSE3"],
    ["var has={unit:false,qr:false,st:false,code:false,box:false,grade:false,cat:false,buy:false};", "var has={unit:false,qr:false,st:false,code:false,box:false,grade:false,cat:false,buy:false,src:false,name:false};", 1, "EXP1"],
    ["    if(has.buy){ numIdx[fields.length]=1; hdr.push('매입가'); fields.push('buy'); colw.push({wch:14}); }\n", "    if(has.name){ hdr.push('품명'); fields.push('name'); colw.push({wch:22}); }\n    if(has.buy){ numIdx[fields.length]=1; hdr.push('매입가'); fields.push('buy'); colw.push({wch:14}); }\n    if(has.src){ hdr.push('매입처'); fields.push('src'); colw.push({wch:14}); }\n", 1, "EXP2"],
    ["var meta={ spec:r.spec, name:r.name||'', maker:mkName,", "var meta={ spec:r.spec, name:r.name||'', maker:mkName, src:(r.src||''),", 1, "IDX"],
    ["info:(p.maker?{maker:p.maker}:null)", "info:(p.maker?(p.src?{maker:p.maker, src:p.src}:{maker:p.maker}):null)", 1, "PROW"],
    ["  function _qBrandChip(c, rest){", SRCFN+"  function _qBrandChip(c, rest){", 1, "SRCFN"],
    ["      return chip+(/qShowInfoSpec/.test(rest)?rest:'');", "      return chip+(/qShowInfoSpec/.test(rest)?rest:'')+_qSrcLine(c, key, o.name);", 1, "CHIP"],
    ["+td('<span title=\"'+esc(r.spec)+'\">'+esc(r.spec)+'</span>')", "+td('<span title=\"'+esc(r.spec)+'\">'+esc(r.spec)+'</span>'+(r.src?(' <span title=\"매입처\" style=\"margin-left:6px;font-size:11px;color:#6b7280;border:1px solid #d9dee6;padding:0 5px\">매입 '+esc(r.src)+'</span>'):''))", 1, "PRICEROW"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r307Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r307Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
