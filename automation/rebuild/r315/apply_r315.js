// r315 적용기 — 견적 줄마다 단위(EA 대신 M·롤·SET 등).
//  · 입력: 수량 칸에 "10M", "3 롤", "5set" 처럼 수량 뒤에 단위를 같이 적는다. 숫자만 적으면 단위는 그대로, "10EA" 로 적으면 기본(EA)으로 돌아간다.
//  · 표시: 수량 칸에 "10 M". 견적서 PDF/인쇄·엑셀 견적서는 EA 가 아닐 때만 수량 뒤에 단위를 붙이고(EA 는 지금처럼 숫자만), HTML 견적서·히트판 엑셀은 EA 자리에 그 단위.
//  · 견적을 저장하면 그 거래처 원장에도 단위가 남아, 다음에 같은 규격을 넣으면 단위가 따라온다.
//  마커는 건드리지 않는다.
var fs=require('fs');
function r315Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R315 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var MOD="  // ─── r315: 견적 줄 단위 ───\n"
    +"  function _qUnitOf(c){ var u=String((c&&c.unit)||'').trim(); return u?u:'EA'; }\n"
    +"  function _qUnitSfx(c){ var u=_qUnitOf(c); return (u.toUpperCase()==='EA')?'':(' '+u); }   // EA 는 붙이지 않는다\n"
    +"  function _qUnitNorm(u){ u=String(u||'').trim().replace(/^[\\s.,·/]+|[\\s.,·/]+$/g,''); if(!u) return ''; if(/^[a-z0-9]+$/i.test(u)) u=u.toUpperCase(); if(u==='EA'||u==='개') return ''; return u.slice(0,8); }\n"
    +"  function _qQtyParse(val){   // \"10M\" · \"1,000 m\" · \"3롤\" → { qty, unit(없으면 undefined = 그대로) }\n"
    +"    var t=String(val==null?'':val).trim(); var m=t.match(/^([\\d,.\\s]*)(.*)$/); var num=String(m?m[1]:'').replace(/[^\\d]/g,''); var rest=String(m?m[2]:'').trim();\n"
    +"    var o={ qty:Math.max(1, Math.round(Number(num)||1)) }; if(rest) o.unit=_qUnitNorm(rest); return o;\n"
    +"  }\n"
    +"  function _qUnitAll(){ var u=null, mixed=false; (_qCart||[]).forEach(function(c){ if(!c || !String(c.spec||'').trim()) return; var x=_qUnitOf(c); if(u==null) u=x; else if(u!==x) mixed=true; }); return mixed?'':(u||'EA'); }\n";
  var OPS=[
    ["  window.qCartQty = function(i,val){ if(!_qCart[i]) return; _qCart[i].qty=Math.max(1,Math.round(Number(String(val).replace(/[^\\d]/g,''))||1)); _qCartSave(); renderQCart(); };",
     MOD+"  window.qCartQty = function(i,val){ if(!_qCart[i]) return; var _p=_qQtyParse(val); _qCart[i].qty=_p.qty; if(_p.unit!==undefined){ if(_p.unit) _qCart[i].unit=_p.unit; else delete _qCart[i].unit; } _qCartSave(); renderQCart(); };   // r315 단위", 1, "QTY"],
    ["      var qtyDisp=_hasSpec?qty.toLocaleString():'';", "      var qtyDisp=_hasSpec?(qty.toLocaleString()+_qUnitSfx(c)):'';   // r315", 1, "DISP"],
    ['inputmode="numeric" class="qCartQtyInput qc-in" value="${qtyDisp}" oninput="_qNumInput(this)"', 'inputmode="text" class="qCartQtyInput qc-in" value="${esc(qtyDisp)}" title="단위가 EA 가 아니면 수량 뒤에 같이 적으세요 — 예) 10M · 3롤 · 5SET (10EA 로 적으면 기본으로)"', 1, "INPUT"],
    ['<td class="r">${_hasSpec?qty.toLocaleString():\'\'}</td>${_cxTd(\'qty\',c)}', '<td class="r">${_hasSpec?(qty.toLocaleString()+esc(_qUnitSfx(c))):\'\'}</td>${_cxTd(\'qty\',c)}', 1, "PDFHTML"],
    ["else if(col.k==='qty') put(rowIdx,k,_hasSpec?qty:'',S.tdN);", "else if(col.k==='qty') put(rowIdx,k,_hasSpec?(_qUnitSfx(c)?(qty.toLocaleString()+_qUnitSfx(c)):qty):'',S.tdN);", 1, "XLSX"],
    ["[_c(_hasSpec?qty.toLocaleString():'',{alignment:'right'})], _cxTdCells('qty',c),", "[_c(_hasSpec?(qty.toLocaleString()+_qUnitSfx(c)):'',{alignment:'right'})], _cxTdCells('qty',c),", 1, "PDFMAKE"],
    ["(_hasSpec?qty.toLocaleString()+' <small>EA</small>':'')", "(_hasSpec?qty.toLocaleString()+' <small>'+esc(_qUnitOf(c))+'</small>':'')", 1, "HTMLQ"],
    ["합계 수량 <b>'+qtySum.toLocaleString()+' EA</b> 기준입니다.", "합계 수량 <b>'+qtySum.toLocaleString()+(_qUnitAll()?(' '+esc(_qUnitAll())):'')+'</b> 기준입니다.", 1, "HTMLSUM"],
    ["(_hasSpec?qty:''), 'EA', sellCell, amt ]", "(_hasSpec?qty:''), _qUnitOf(c), sellCell, amt ]", 1, "HITPAN"],
    ["    c.pl  =r.pl?true:false;", "    c.pl  =r.pl?true:false;\n    if(r.unit && String(r.unit).trim() && String(r.unit).trim().toUpperCase()!=='EA') c.unit=String(r.unit).trim(); else delete c.unit;   // r315: 원장에 적힌 단위", 2, "FILL"]
  ];
  var FL_ADD="      if(c.unit && String(c.unit).trim()) row.unit=String(c.unit).trim(); else if(row.unit && String(row.unit).toUpperCase()!=='EA') delete row.unit;   // r315: 단위도 원장에\n";
  var FL_A="      row.eta =c.eta||'';\n", FL_B="      if(!c.altOf) row.eta =c.eta||'';   // r262: '변경 제안 · 사유' 는 원장 납기에 남기지 않음\n";
  if(s.indexOf(FL_B)>=0) OPS.push([FL_B, FL_B+FL_ADD, 1, "FLUSH"]); else OPS.push([FL_A, FL_A+FL_ADD, 1, "FLUSH"]);
  for(var k=0;k<OPS.length;k++){ var o=OPS[k]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r315Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r315Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
