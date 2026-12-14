// r316 적용기 — 견적 작성 표 (사용자 12-14)
//  ① E가를 고치면 DC율·마진율은 그대로 두고 구매가·판매가를 다시 계산한다 (전에는 구매가·판매가가 그대로라 DC율·마진율이 바뀌었다).
//     구매가 = 새 E가 × (1-DC율), 판매가 = 구매가 ÷ (1-마진율), 둘 다 10원 올림(기존 _qCalcBuy/_qCalcSell). DC율·마진율은 화면에 보이는 0.1% 단위 값으로 고정.
//     구매가가 없던 줄·E가가 없던 줄·가격표 확판가 고정(c.pl) 줄은 예전처럼 E가만 바뀐다.
//  ② DC율 40% 초과 · 마진율 5% 이하(마이너스 포함) 줄은 노란 형광 + 빨간 굵은 글씨로 표시, 품번 칸도 노란 바탕·왼쪽 빨간 줄.
//     표 위에 "DC율 40% 초과 N줄 · 마진율 5% 이하 N줄" 안내.  화면 표시만 — PDF·인쇄·엑셀 견적서는 그대로.
//  마커는 건드리지 않는다.
var fs=require('fs');
function r316Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R316 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["    c[field]=num;   // E가·구매가는 그대로 반영. DC율·마진율·금액은 표시할 때 자동 역산.",
     "    if(field==='e' && num!=null && num>0 && !c.pl){   // r316: E가를 고치면 DC율·마진율은 그대로, 구매가·판매가를 다시 계산\n"
    +"      var _oe=Number(c.e), _ob=(c.buy!=null&&c.buy!=='')?Number(c.buy):null;\n"
    +"      var _os=(c.sell!=null&&c.sell!==''&&!(c.disc!=null&&String(c.disc).trim()!==''))?Number(c.sell):null;\n"
    +"      if(_oe>0 && _ob!=null && !isNaN(_ob) && num!==_oe){\n"
    +"        var _dc=Math.round((1-_ob/_oe)*1000)/1000;                                  // 화면에 보이는 DC율(0.1%)\n"
    +"        var _mg=(_os!=null && _os>0 && !isNaN(_os)) ? Math.round((1-_ob/_os)*1000)/1000 : null;   // 화면에 보이는 마진율\n"
    +"        c.e=num; c.buy=_qCalcBuy(num, _dc);\n"
    +"        if(_mg!=null && _mg<1) c.sell=_qCalcSell(c.buy, _mg);\n"
    +"        _qCartSave(); renderQCart(); if(!_qgSuspend){ try{ _qCartAskSpread(i); }catch(_e){} }\n"
    +"        return;\n"
    +"      }\n"
    +"    }\n"
    +"    c[field]=num;   // E가·구매가는 그대로 반영. DC율·마진율·금액은 표시할 때 자동 역산.", 1, "EFIELD"],
    ["      /* r314: 브랜드 표시 끔 (되살리려면 → cInfo=_qBrandChip(c, cInfo, i);) */",
     "      /* r314: 브랜드 표시 끔 (되살리려면 → cInfo=_qBrandChip(c, cInfo, i);) */\n"
    +"      var _hasBuy=(c.buy!=null&&c.buy!=='');   // r316 경고: DC율 40% 초과 · 마진율 5% 이하\n"
    +"      var _wDc=(function(){ if(!_hasBuy) return false; var d=_qDcOf(c.e,c.buy); return d!=null && !isNaN(d) && Math.round(d*1000)>400; })();\n"
    +"      var _wMg=(function(){ if(!_hasBuy||!hasSell) return false; var m=_qMarginOf(c.buy,c.sell); return m!=null && !isNaN(m) && Math.round(m*1000)<=50; })();\n"
    +"      if(_wDc) _wN.dc++; if(_wMg) _wN.mg++;\n"
    +"      var _wSt=';background:#fde047;color:#b91c1c;font-weight:800';", 1, "WFLAG"],
    ["      var cSmall='<input class=\"qc-in\" value=\"'+(c.small",
     "      if(_wDc) cDc=cDc.replace('<input ','<input title=\"DC율 40% 초과 — 확인 필요\" ').slice(0,-2)+_wSt+'\">';   // r316\n"
    +"      if(_wDc||_wMg) cSpec=cSpec.replace('style=\"'+_iC+'\"','style=\"'+_iC+';color:#b91c1c;font-weight:800\"');\n"
    +"      var cSmall='<input class=\"qc-in\" value=\"'+(c.small", 1, "WDC"],
    ["      var cSell=_hasDisc",
     "      if(_wMg) cMg=cMg.replace('<input ','<input title=\"마진율 5% 이하 — 확인 필요\" ').slice(0,-2)+_wSt+'\">';   // r316\n"
    +"      var cSell=_hasDisc", 1, "WMG"],
    ['<td class="qm-spec" title="${esc(c.spec)}" style="padding:8px 10px;text-align:center;font-weight:700;color:#1a1a1a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${cSpec}</td>',
     '<td class="qm-spec" title="${esc(c.spec)}${_wDc?\' · DC율 40% 초과\':\'\'}${_wMg?\' · 마진율 5% 이하\':\'\'}" style="padding:8px 10px;text-align:center;font-weight:700;color:#1a1a1a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis${(_wDc||_wMg)?\';background:#fef08a;box-shadow:inset 4px 0 0 #dc2626\':\'\'}">${cSpec}</td>', 1, "SPECTD"],
    ["    var totalSell=0, totalBuy=0;\n    var rows=_qCart.map(",
     "    var totalSell=0, totalBuy=0;\n    var _wN={dc:0,mg:0};   // r316 경고 줄 수\n    var rows=_qCart.map(", 1, "WN"],
    ["    el.innerHTML=`<div style=\"margin-top:12px\">\n      <div class=\"qcart-wrap\"",
     "    var _wBar=(_wN.dc||_wN.mg)?('<div class=\"qc-warnbar\" style=\"margin-top:10px;padding:7px 12px;background:#fefce8;border:1px solid #fde047;border-left:4px solid #dc2626;border-radius:6px;font-size:12.5px;color:#7c2d12\">⚠ 확인 필요 — '+[_wN.dc?('<b style=\"color:#b91c1c\">DC율 40% 초과 '+_wN.dc+'줄</b>'):'', _wN.mg?('<b style=\"color:#b91c1c\">마진율 5% 이하 '+_wN.mg+'줄</b>'):''].filter(Boolean).join(' · ')+' <span style=\"color:#a16207\">(노란색으로 표시한 품번)</span></div>'):'';   // r316\n"
    +"    el.innerHTML=`${_wBar}<div style=\"margin-top:12px\">\n      <div class=\"qcart-wrap\"", 1, "BAR"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r316Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r316Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
