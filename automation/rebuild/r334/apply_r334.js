// r334 적용기 — 폐업 업체 표시 (사용자 12-23): 업체는 그대로 두고 '폐업' 기록·모양을 보여 준다
//  · 업체정보 편집: '폐업일' 칸(비우면 영업 중). clientInfo[key].closed = 'YYYY-MM-DD'
//  · 업체정보 목록: 이름 흐리게 + 취소선 + [폐업 날짜] 표시. 목록 위 [폐업 N] 버튼으로 폐업 업체만 보기/숨기기
//  · 견적 거래처 고르기 · 미수현황 · 업체동향: 이름 옆 [폐업] 표시
var fs=require('fs');
function rep(s,a,b,name,all){ var n=s.split(a).length-1; if(all? n<1 : n!==1) throw new Error('R334 FAIL '+name+' '+n); return all? s.split(a).join(b) : s.replace(a,b); }
var HELPER=[
'  // ─── r334: 폐업 업체 표시 ───',
'  var _cliClosedCache=null, _cliClosedAt=0;',
'  function _cliClosedMaps(){',
'    var now=Date.now(); if(_cliClosedCache && now-_cliClosedAt<1500) return _cliClosedCache;',
'    var byName={}, byBiz={};',
'    try{ (allClients()||[]).forEach(function(c){ if(!c||!c[0]) return; var inf=clientInfo[_cliKey(c)]||clientInfo[c[0]]||{}; var d=String(inf.closed||\'\').trim(); if(!d) return;',
'      byName[String(c[0]).trim()]=d; var bd=String(c[1]||\'\').replace(/\\D/g,\'\'); if(bd.length===10) byBiz[bd]=d; }); }catch(_e){}',
'    _cliClosedCache={byName:byName, byBiz:byBiz}; _cliClosedAt=now; return _cliClosedCache;',
'  }',
'  window._cliClosedBump=function(){ _cliClosedCache=null; };',
'  window._cliClosedOf=function(name, biz){ var m=_cliClosedMaps(); var bd=String(biz||\'\').replace(/\\D/g,\'\'); return (bd.length===10 && m.byBiz[bd]) || m.byName[String(name||\'\').trim()] || \'\'; };',
'  window._cliClosedChip=function(name, biz, withDate){ var d=window._cliClosedOf(name, biz); if(!d) return \'\'; return \' <span class="cli-closed" title="\'+esc(d)+\' 폐업">폐업\'+(withDate?(\' \'+esc(d)):\'\')+\'</span>\'; };',
'  var _clxClosedOnly=false;',
'  window.clxClosedToggle=function(){ _clxClosedOnly=!_clxClosedOnly; _clxPage=1; _clxRender(); };',
'  (function(){ if(document.getElementById(\'cliClosedCss\')) return; var st=document.createElement(\'style\'); st.id=\'cliClosedCss\';',
'    st.textContent=\'.cli-closed{ display:inline-block; font-size:10.5px; font-weight:700; color:#6b7280; border:1px solid #9ca3af; background:#f3f4f6; padding:0 5px; margin-left:4px; border-radius:0; white-space:nowrap; vertical-align:1px; text-decoration:none; }\'',
'      +\' tr.clx-closed td{ color:#9ca3af !important; } tr.clx-closed td .clx-nm{ text-decoration:line-through; }\';',
'    document.head.appendChild(st); })();',
''].join('\n');
var A_HELPER="  // ─── r326: 업체 중복 정리";
function r334Apply(s){
  if(s.indexOf('window._cliClosedOf=')>=0) return s;
  s=rep(s, A_HELPER, HELPER+A_HELPER, 'HELPER');
  // 편집: 업태·종목 옆 빈 칸 → 폐업일
  s=rep(s, "_clxFld('uptae','업태',inf.uptae,1) + _clxFld('jongmok','종목',inf.jongmok,1) + '<div></div>'",
    "_clxFld('uptae','업태',inf.uptae,1) + _clxFld('jongmok','종목',inf.jongmok,1)"
    +" + '<div style=\"grid-column:span 1;display:flex;flex-direction:column;gap:3px;min-width:0\"><span style=\"font-size:11px;font-weight:700;color:#5b7ba6\">폐업일 <span style=\"font-weight:400;color:#9ca3af\">(폐업한 업체만 · 비우면 영업 중)</span></span>'"
    +" + '<input type=\"date\" class=\"clx-f\" data-k=\"closed\" value=\"'+esc(inf.closed||'')+'\" style=\"width:100%;height:30px;box-sizing:border-box;padding:0 8px;border:1px solid '+(inf.closed?'#9ca3af':'#c8d2de')+';border-radius:0;font-size:12.5px;color:#374151;font-family:inherit;outline:none;background:'+(inf.closed?'#f3f4f6':'#fff')+'\"></div>'", 'FORM');
  // 저장
  s=rep(s, "                       memo:get('memo'), contacts:contacts };",
    "                       memo:get('memo'), contacts:contacts, closed:get('closed') };   // r334 폐업일\n    try{ window._cliClosedBump(); }catch(_e){}", 'SAVE');
  // 목록: 폐업만 보기 필터 + 버튼
  s=rep(s, "    var _brb=document.getElementById('clxBrBtns'); if(_brb) _brb.innerHTML=_clxBrBtnsHtml();",
    "    var _brb=document.getElementById('clxBrBtns'); if(_brb) _brb.innerHTML=_clxBrBtnsHtml();\n"
    +"    // r334: 폐업 업체 수 · 폐업만 보기\n"
    +"    var _nClosed=all.filter(function(c){ return !!window._cliClosedOf(c[0], c[1]); }).length;\n"
    +"    if(_brb && _nClosed) _brb.innerHTML += '<button type=\"button\" class=\"btn\" onclick=\"clxClosedToggle()\" style=\"font-size:11.5px;padding:3px 11px;margin-left:6px;border:1px solid #6b7280;border-radius:0;background:'+(_clxClosedOnly?'#6b7280':'#fff')+';color:'+(_clxClosedOnly?'#fff':'#6b7280')+'\">폐업 '+_nClosed+'</button>';\n"
    +"    if(_clxClosedOnly) all=all.filter(function(c){ return !!window._cliClosedOf(c[0], c[1]) || (_clxExp!==null && _clxExp!=='' && _cliKey(c)===_clxExp); });", 'FILTER');
  // 목록 줄 모양
  s=rep(s, "          var tr='<tr data-nm=\"'+esc(nm)+'\" data-key=\"'+esc(_key)+'\" onclick=",
    "          var _cd=String(inf.closed||'').trim();   // r334\n"
    +"          var tr='<tr'+(_cd?' class=\"clx-closed\"':'')+' data-nm=\"'+esc(nm)+'\" data-key=\"'+esc(_key)+'\" onclick=", 'ROW');
  s=rep(s, "            + '<td style=\"'+TD+';font-weight:700;color:#14305c\" title=\"'+esc(nm)+'\">'+esc(nm)",
    "            + '<td style=\"'+TD+';font-weight:700;color:#14305c\" title=\"'+esc(nm)+(_cd?(' · '+esc(_cd)+' 폐업'):'')+'\"><span class=\"clx-nm\">'+esc(nm)+'</span>'+(_cd?(' <span class=\"cli-closed\">폐업 '+esc(_cd)+'</span>'):'')", 'NAME');
  // 견적 거래처 고르기
  s=rep(s, "<span style=\"font-size:13px;color:#1a1a1a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\">'+esc(v.name)+'</span>",
    "<span style=\"font-size:13px;color:#1a1a1a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\">'+esc(v.name)+'</span>'+window._cliClosedChip(v.name)+'", 'QV', true);
  s=rep(s, "<span style=\"font-size:13px;color:#1a1a1a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\">'+esc(c.name)+'</span>",
    "<span style=\"font-size:13px;color:#1a1a1a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\">'+esc(c.name)+'</span>'+window._cliClosedChip(c.name, c.bz)+'", 'QE');
  // 미수현황
  s=rep(s, "_fxBizBadge(x.rgn):'')+esc(x.name)+(x.vbiz?",
    "_fxBizBadge(x.rgn):'')+esc(x.name)+window._cliClosedChip(x.name, x.vbiz)+(x.vbiz?", 'FX');
  // 업체동향
  s=rep(s, "        +'<td style=\"'+TD+';font-weight:700;color:#14305c\">'+esc(r.name)+' <span style=\"font-size:11px;font-weight:400;color:#6b7280\">'+esc(r.rgn)+'</span></td>'",
    "        +'<td style=\"'+TD+';font-weight:700;color:#14305c\">'+esc(r.name)+window._cliClosedChip(r.name, r.vbiz)+' <span style=\"font-size:11px;font-weight:400;color:#6b7280\">'+esc(r.rgn)+'</span></td>'", 'TD');
  return s;
}
if(typeof module!=='undefined') module.exports=r334Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r334Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
