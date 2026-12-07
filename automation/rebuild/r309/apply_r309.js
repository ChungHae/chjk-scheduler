// r309 적용기 — 견적 작성 표에서 브랜드(메이커)를 직접 입력한다.
//  · ℹ️ 칸의 브랜드 칩(또는 '＋브랜드')을 누르면 입력창. 줄에 c.mk 로 저장(견적과 함께 저장됨). 비우면 자동(원장·가격표)으로 돌아간다.
//  · 우선순위: 직접 입력 → 원장 추가정보의 메이커 → 가격표 메이커 → SMC 판정.
//  · 견적을 저장하면 그 거래처 원장의 추가정보(브랜드)에도 남는다. 규격을 바꾸면 직접 입력한 브랜드는 지운다.
//  · 발행 견적서(인쇄·PDF·메일)에는 여전히 브랜드 칸이 없다.  r304·r306·r307 필요. 마커는 건드리지 않는다.
var fs=require('fs');
function r309Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R309 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var MOD="  // ─── r309: 브랜드 직접 입력 ───\n"
    +"  function _qBdAdd(i){ return '<span class=\"q-bd-add\" onclick=\"qCartBrand('+i+')\" title=\"브랜드(메이커) 입력\" style=\"cursor:pointer;display:inline-block;color:#8a94a6;font-size:10px;border:1px dashed #c3ccd9;border-radius:4px;padding:0 3px;white-space:nowrap;line-height:1.5\">＋브랜드</span>'; }\n"
    +"  function _qBdNameOf(c){\n"
    +"    try{ if(!c || !String(c.spec||'').trim()) return '';\n"
    +"      var mk=String(c.mk||'').trim(), key=_qRowKey(c.spec);\n"
    +"      if(!mk){ var r=(_qRows||[]).find(function(x){ return x && x.info && x.info.maker && _qRowKey(x.spec)===key; }); if(r) mk=String(r.info.maker).trim(); }\n"
    +"      return _qhMakerOf(mk?{spec:c.spec, info:{maker:mk}}:c).name||''; }catch(_e){ return ''; }\n"
    +"  }\n"
    +"  window.qCartBrand=function(i){\n"
    +"    var c=_qCart[i]; if(!c || !String(c.spec||'').trim()) return; if(typeof _guardW==='function' && !_guardW()) return;\n"
    +"    var cur=_qBdNameOf(c);\n"
    +"    showPromptModal('브랜드 입력', '<b>'+esc(c.spec)+'</b> 의 브랜드(메이커)를 적으세요.<br><span style=\"font-size:12px;color:#6b7280\">비우고 저장하면 자동(원장·가격표)으로 돌아갑니다. 견적을 저장하면 이 거래처 원장에도 남습니다.</span>', cur, function(v){\n"
    +"      v=String(v||'').trim(); var c2=_qCart[i]; if(!c2) return;\n"
    +"      if(v) c2.mk=v; else delete c2.mk;\n"
    +"      _qCartSave(); renderQCart();\n"
    +"      if(!v) return;\n"
    +"      var rest=[]; _qCart.forEach(function(x, j){ if(j!==i && x && String(x.spec||'').trim() && !_qBdNameOf(x)) rest.push(j); });\n"
    +"      if(rest.length){ showConfirmModal('브랜드 입력', '브랜드가 비어 있는 다른 <b>'+rest.length+'줄</b>에도 <b>'+esc(v)+'</b> 를 넣을까요?', function(){ rest.forEach(function(j){ if(_qCart[j]) _qCart[j].mk=v; }); _qCartSave(); renderQCart(); }, '모두 넣기', '#1B3A6B'); }\n"
    +"    }, '저장');\n"
    +"  };\n";
  var OPS=[
    ["      cInfo=_qBrandChip(c, cInfo);   // r304 브랜드", "      cInfo=_qBrandChip(c, cInfo, i);   // r304 브랜드 · r309 직접 입력", 1, "CALL"],
    ["  function _qBrandChip(c, rest){", MOD+"  function _qBrandChip(c, rest, i){", 1, "SIG"],
    ["      var mk='', key=_qRowKey(c.spec);\n      var r=(_qRows||[]).find(", "      var mk=String(c.mk||'').trim(), key=_qRowKey(c.spec);   // r309 직접 입력이 먼저\n      var r=mk?null:(_qRows||[]).find(", 1, "PRIO"],
    ["_qBuildPriceIdx().then(function(){ try{ renderQCart(); }catch(_e){} }).catch(function(){}); } return rest; }", "_qBuildPriceIdx().then(function(){ try{ renderQCart(); }catch(_e){} }).catch(function(){}); } return (i==null)?rest:((/qShowInfoSpec/.test(rest)?rest:'')+_qBdAdd(i)+_qSrcLine(c, key, '')); }", 1, "EMPTY"],
    ["var chip='<span class=\"q-bd\" title=\"브랜드: '+esc(o.name)+'\" style=\"display:inline-block;max-width:56px;", "var chip='<span class=\"q-bd\"'+((i==null)?'':(' onclick=\"qCartBrand('+i+')\"'))+' title=\"브랜드: '+esc(o.name)+((i==null)?'':' — 누르면 바꿉니다')+'\" style=\"cursor:pointer;display:inline-block;max-width:56px;", 1, "CHIP"],
    ["    var mk=String((c&&c.info&&c.info.maker)||'').trim();\n    var key=_qNorm(c&&c.spec);", "    var mk=String((c&&(c.mk||(c.info&&c.info.maker)))||'').trim();   // r309\n    var key=_qNorm(c&&c.spec);", 1, "MAKEROF"],
    ["    var act='';\n    try{ act=_qCartOnSpecChanged(i); }catch(_e){}", "    var act='';\n    try{ if(_qCart[i]) delete _qCart[i].mk; }catch(_e){}   // r309: 규격이 바뀌면 직접 입력한 브랜드는 지운다\n    try{ act=_qCartOnSpecChanged(i); }catch(_e){}", 1, "SPECCHG"],
    ["    var r=vw.r;\n    c.spec=r.spec; c.name=r.name||'';", "    var r=vw.r;\n    if(_qNorm(c.spec)!==_qNorm(r.spec)) delete c.mk;   // r309\n    c.spec=r.spec; c.name=r.name||'';", 1, "PICK"]
  ];
  var FL_ADD="      if(c.mk && String(c.mk).trim()){ row.info=row.info||{}; row.info.maker=String(c.mk).trim(); }   // r309: 직접 입력한 브랜드를 원장에도\n";
  var FL_A="      row.eta =c.eta||'';\n", FL_B="      if(!c.altOf) row.eta =c.eta||'';   // r262: '변경 제안 · 사유' 는 원장 납기에 남기지 않음\n";   // 테스트 바탕(r262)은 줄이 다르다
  if(s.indexOf(FL_B)>=0) OPS.push([FL_B, FL_B+FL_ADD, 1, "FLUSH"]); else OPS.push([FL_A, FL_A+FL_ADD, 1, "FLUSH"]);
  for(var k=0;k<OPS.length;k++){ var o=OPS[k]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r309Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r309Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
