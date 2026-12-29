// r353 적용기 — (사용자 12-29) CDC 주문 목록에 '확정된 주문'도 보이게.
// CDC는 주문이 확정되면 /order/getItemOrderListSimple 에서 빼고 '제품 주문 확정 현황'으로 옮긴다.
// 서버 v10 의 /cdc/confirmed 를 함께 불러, 미확정(저장만) 주문 + 확정 주문(품목 줄까지)을 한 표에 보여 준다.
// 옛 서버(v9 이하)면 확정 주문은 건너뛰고 안내만 한다. 사용: node apply_r353.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const n=s.split(a).length-1; if(n!==1) throw new Error(label+': '+n+'곳'); s=s.replace(a,b); };

// 1) 불러오기: orders 탭이면 /orders + /confirmed 를 함께
rep("    try{ _cdc.data[t]=await _cdcCall('/'+t, body); _cdcMsg('<span style=\"color:#9ca3af\">'+_cdcAt(Date.now())+' 받음</span>'); }",
"    try{\n      if(t==='orders'){\n        var pair=await Promise.all([_cdcCall('/orders', body), _cdcCall('/confirmed', body).catch(function(e){ return {err:String(e&&e.message||e)}; })]);\n        _cdc.data[t]={orders:pair[0].orders||[], confirmed:pair[1].orders||[], cErr:pair[1].err||''};\n      } else _cdc.data[t]=await _cdcCall('/'+t, body);\n      _cdcMsg('<span style=\"color:#9ca3af\">'+_cdcAt(Date.now())+' 받음</span>'+(t==='orders'&&_cdc.data[t].cErr?' <span style=\"color:#b45309\">· 확정된 주문은 못 읽었습니다 (서버 코드를 새로 붙여넣어야 합니다)</span>':''));\n    }",
'load');

// 2) 표: 한 줄 = 품목 (미확정 주문은 품목을 모르니 한 줄)
const oldStart="      b.innerHTML=_cdcTable(['주문일','순번','주문번호','품목 수','확정','출고','출고일','비고'], (d.orders||[]).map(function(o){";
const i=s.indexOf(oldStart); if(i<0||s.indexOf(oldStart,i+1)>=0) throw new Error('orders table');
const j=s.indexOf('\n',i); const oldLine=s.slice(i,j);
const neu="      var oRows=[];\n"+
"      (d.orders||[]).filter(function(o){ return o.confirm!=='Y'; }).forEach(function(o){ oRows.push('<tr><td class=\"c\">'+esc(o.date)+'</td><td class=\"c\"><span class=\"cdc-dim\">미확정</span></td><td class=\"c\">'+esc(o.orderNo||('순번 '+(o.seq||'')))+'</td><td colspan=\"4\" class=\"cdc-dim\">품목 '+_cdcN(o.n)+'개 · CDC에서 아직 확정 전</td><td class=\"c\">'+esc(o.chulDate||'')+'</td><td>'+esc(o.memo||'')+'</td></tr>'); });\n"+
"      (d.confirmed||[]).forEach(function(o){ (o.items||[]).forEach(function(x,k){ oRows.push('<tr'+(k===0?'':' class=\"cdc-cont\"')+'><td class=\"c\">'+(k===0?esc(o.date):'')+'</td><td class=\"c\">'+(k===0?'<span class=\"cdc-ok\">확정</span>':'')+'</td><td>'+esc(x.pn)+'</td><td class=\"r\">'+_cdcN(x.qty)+'</td><td class=\"r\">'+_cdcN(x.price)+'</td><td class=\"r\">'+_cdcN(x.amt)+'</td><td class=\"c\">'+esc(x.code)+'</td><td class=\"c\">'+(k===0?esc(o.arrive||''):'')+'</td><td>'+esc([x.memo, (k===0&&o.direct==='Y')?'직송':''].filter(Boolean).join(' · '))+'</td></tr>'); }); });\n"+
"      b.innerHTML=_cdcTable(['주문·확정일','상태','품번 / 주문','수량','단가','금액','CDC 품목코드','도착예정·출고일','비고'], oRows);";
s=s.slice(0,i)+neu+s.slice(j);

// 3) 같은 주문의 둘째 품목부터: 위 줄과 이어 보이게
rep("#pageCdc .cdc-ok{ color:#15803d; font-weight:700; }", "#pageCdc .cdc-ok{ color:#15803d; font-weight:700; } #pageCdc tr.cdc-cont td{ border-top-color:#f3f4f6; }", "css");

// 4) 안내 문구
s=s.replace("웹발주로 넣은 주문과 확정·출고 여부", "웹발주로 넣은 주문 — 확정 전 주문과 확정된 주문(품목까지)");
fs.writeFileSync(OUT,s); console.log('ok');
