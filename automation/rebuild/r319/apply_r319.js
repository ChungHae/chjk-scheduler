// r319 적용기 — SMC 실마진 (사용자 12-17 선택: "지금처럼 입력, 실마진만 보기")
//  SMC 는 대성산업에서 E가 기준 DC 35% 로 매입. 고객에게 DC 30%·마진 0% 처럼 견적해도 실제로는 차액이 남는다.
//  입력은 그대로 두고, SMC 줄(가격표 확판가 고정 줄 제외)에서 입력한 구매가가 E가×0.65(10원 올림)보다 비싸면
//   ① 마진율 칸 아래에 "실 7.1%"(대성 35% 기준 실제 마진)를 작게 표시
//   ② 그 줄의 마진 5% 이하 경고는 실마진 기준으로 판단(실마진이 5% 넘으면 경고 안 함)
//   ③ 오른쪽 합계 상자에 "실 마진금액 · 실 마진율 (SMC 대성 35% 기준)" 추가.
//   ④ 품번 칸 노란 표시는 이제 없음 — DC 40% 초과도 DC율 칸 형광만 (사용자 12-17)
//   ⑤ SMC 줄을 DC 30%·마진 0% 로 입력하면 '실마진으로 따로 표시합니다' 안내창(세션에 한 번) + 표 위 파란 안내 줄
//  견적서 PDF·인쇄·엑셀과 저장 값(구매가·원장)은 그대로.  r318 필요. 마커는 건드리지 않는다.
var fs=require('fs');
function r319Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R319 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["    var _wN={dc:0,mg:0};", "    var _wN={dc:0,mg:0};\n    var _rN={n:0,save:0};   // r319 SMC 실마진(대성 35%)", 1, "RN"],
    ["      if(_wDcSm) _wDc=false;\n",
     "      if(_wDcSm) _wDc=false;\n"
    +"      var _rb=null, _rm=null;   // r319: SMC 실제 매입가 = E가×0.65 (대성 DC 35%)\n"
    +"      try{ if(!c.pl && hasSell && _hasBuy && Number(c.e)>0 && _qhMakerOf(c).cls==='SMC'){ var _rb0=_qCalcBuy(c.e, 0.35); if(_rb0<Number(c.buy)){ _rb=_rb0; _rm=_qMarginOf(_rb, c.sell); } } }catch(_e){}\n"
    +"      if(_rb!=null){ _rN.n++; _rN.save+=(Number(c.buy)-_rb)*qty; if(_wMg && _rm!=null && Math.round(_rm*1000)>50) _wMg=false; }\n", 1, "RB"],
    ["      if(_wMg) cMg=cMg.replace(",
     "      if(_rb!=null) cMg+='<div title=\"SMC 대성 DC 35% 매입 기준 실제 마진 (매입 '+_qFmt(_rb)+'원)\" style=\"font-size:10.5px;line-height:1;padding:0 5px 3px;text-align:right;color:#1d4ed8;font-weight:700\">실 '+_lmPct(_rm)+'</div>';   // r319\n"
    +"      if(_wMg) cMg=cMg.replace(", 1, "CMG"],
    ["${(_qCartHasContent()&&_finalMargin!=null)?_finalMargin.toFixed(1):'-'}</span>%</span></div>",
     "${(_qCartHasContent()&&_finalMargin!=null)?_finalMargin.toFixed(1):'-'}</span>%</span></div>"
    +"${_rN.n?(function(){ var _rbT=totalBuy-_rN.save, _rp=_finalSupply-_rbT, _rpp=_finalSupply>0?(_rp/_finalSupply*100):null; return '<div class=\"qc-realmg\" title=\"SMC '+_rN.n+'줄을 대성 DC 35% 매입가로 계산\" style=\"border-top:1px dashed #c7d2fe;padding-top:6px;display:flex;flex-direction:column;gap:4px;color:#1d4ed8\"><div style=\"display:flex;justify-content:space-between;gap:14px\"><span>실 마진금액 <span style=\"font-size:11px;color:#6b7280\">(SMC 대성 35%)</span></span><span><b>'+_qFmt(_rp)+'</b>원</span></div><div style=\"display:flex;justify-content:space-between;gap:14px\"><span>실 마진율</span><span><b>'+(_rpp!=null?_rpp.toFixed(1):'-')+'</b>%</span></div></div>'; })():''}", 1, "FOOT"],
    ["      if(_wDc) cSpec=cSpec.replace('style=\"'+_iC+'\"','style=\"'+_iC+';color:#b91c1c;font-weight:800\"');\n", "", 1, "NOSPEC1"],
    ["${_wDc?';background:#fef08a;box-shadow:inset 4px 0 0 #dc2626':''}", "", 1, "NOSPEC2"],
    [" <span style=\"color:#a16207\">(노란색으로 표시한 칸)</span>", " <span style=\"color:#a16207\">(형광으로 표시한 칸)</span>", 1, "BARTXT"],
    ["    el.innerHTML=`${_wBar}", "    var _rBar=_rN.n?('<div class=\"qc-realbar\" style=\"margin-top:8px;padding:6px 12px;background:#eff6ff;border:1px solid #bfdbfe;border-left:4px solid #1d4ed8;border-radius:6px;font-size:12.5px;color:#1e3a8a\">SMC '+_rN.n+'줄 — 대성 DC 35% 매입 기준 <b>실 마진</b>을 마진율 칸 아래와 오른쪽 합계에 따로 표시합니다 (견적서에는 나오지 않음)</div>'):'';   // r319\n    el.innerHTML=`${_wBar}${_rBar}", 1, "RBAR"],
    ["        c.sell=_qCalcSell(c.buy, rate);             // 판매가 = 구매가 ÷ (1-마진), 10원 올림\n      }\n",
     "        c.sell=_qCalcSell(c.buy, rate);             // 판매가 = 구매가 ÷ (1-마진), 10원 올림\n      }\n"
    +"      try{ if(!_qgSuspend && !window._r319Told && !c.pl && Number(c.e)>0 && c.buy!=null && c.buy!=='' && c.sell!=null && c.sell!=='' && _qhMakerOf(c).cls==='SMC'){   // r319: SMC 30%·0% 입력 안내\n"
    +"        var _d0=Math.round(_qDcOf(c.e,c.buy)*1000), _m0=Math.round(_qMarginOf(c.buy,c.sell)*1000), _rb1=_qCalcBuy(c.e,0.35);\n"
    +"        if(_d0===300 && _m0===0){ window._r319Told=1; setTimeout(function(){ showInfoModal('SMC 실마진 표시', 'DC 30% · 마진 0% 로 견적합니다 (견적서 금액은 그대로).\\n\\n실제 매입은 대성 DC 35% (매입 '+_qFmt(_rb1)+'원) 라서, 실 마진 '+_lmPct(_qMarginOf(_rb1,c.sell))+' 를 마진율 칸 아래와 오른쪽 합계에 따로 표시합니다.\\n\\n(이 안내는 한 번만 나옵니다)'); }, 50); }\n"
    +"      } }catch(_e){}\n", 1, "TELL"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r319Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r319Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
