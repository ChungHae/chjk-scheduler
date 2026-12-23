// r326 적용기 — 업체 '중복 정리' (사용자 12-23)
//  규칙(사용자): 같은 지점에서 이름이 같고(이름 끝 "(123-45-67890)" 는 떼고 비교) 사업자번호가 한쪽만 있거나 둘 다 없으면 하나로 합친다.
//               둘 다 사업자번호가 있으면(서로 다르면) 합치지 않는다. 업체명에 붙은 사업자번호는 뗀다.
//  합칠 때: 사업자번호·종사업장·상세정보(빈 칸 채우기)·담당자(합집합)를 한 줄로 모으고,
//           옛 이름을 쓰던 견적·매입매출(기존 이름변경 경로)과 일정·메모·회의·프로젝트 등의 값도 새 이름으로 바꾼다.
//  업체 등록/수정 때 이름 끝에 사업자번호를 붙여 넣으면 이름에서 떼고, 번호칸이 비어 있으면 그 번호를 쓴다.
var fs=require('fs');
function r326Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R326 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var FN=[
"  // ─── r326: 업체 중복 정리 — 같은 이름 · 사업자번호 한쪽만 있음(또는 둘 다 없음) → 하나로 ───",
"  var _CLX_BIZTAIL=/\\s*[\\(\\[]\\s*(\\d{3})\\s*-?\\s*(\\d{2})\\s*-?\\s*(\\d{5})\\s*[\\)\\]]\\s*$/;",
"  function _clxStripBiz(nm){ var s=String(nm==null?'':nm); var m=s.match(_CLX_BIZTAIL); if(!m) return {name:s.trim(), biz:''}; return {name:s.replace(_CLX_BIZTAIL,'').trim(), biz:m[1]+'-'+m[2]+'-'+m[3]}; }",
"  function _clxDupNameKey(nm){ return _clxStripBiz(nm).name.replace(/\\s+/g,' ').trim(); }",
"  function _clxBizD(b){ return String(b==null?'':b).replace(/\\D/g,''); }",
"  function _clxDupScan(){",
"    var all=allClients()||[], g={}, order=[];",
"    all.forEach(function(c){ var k=_clxDupNameKey(c[0])+'|'+_cliBr(c); if(!g[k]){ g[k]=[]; order.push(k); } g[k].push(c); });",
"    var merge=[], strip=[], skip=[];",
"    order.forEach(function(k){",
"      var rows=g[k]; var bizs={};",
"      rows.forEach(function(c){ var d=_clxBizD(c[1])||_clxBizD(_clxStripBiz(c[0]).biz); if(d) bizs[d]=1; });",
"      var nb=Object.keys(bizs);",
"      var tname=_clxDupNameKey(rows[0][0]); var plain=rows.filter(function(c){ return !_CLX_BIZTAIL.test(c[0]); })[0]; if(plain) tname=String(plain[0]).trim();",
"      if(rows.length>1){",
"        if(nb.length>1){ skip.push({rows:rows}); return; }",
"        var d=nb[0]||''; var biz=d? (d.slice(0,3)+'-'+d.slice(3,5)+'-'+d.slice(5)) : '';",
"        var sb=''; rows.forEach(function(c){ if(!sb && _cliSb(c)) sb=_cliSb(c); });",
"        merge.push({rows:rows, name:tname, biz:biz, br:_cliBr(rows[0]), sb:sb});",
"      } else if(_CLX_BIZTAIL.test(rows[0][0])){",
"        var st=_clxStripBiz(rows[0][0]);",
"        strip.push({rows:rows, name:st.name, biz:(rows[0][1]||st.biz), br:_cliBr(rows[0]), sb:_cliSb(rows[0])});",
"      }",
"    });",
"    return {merge:merge, strip:strip, skip:skip};",
"  }",
"  function _clxDupShow(){ if(!_isAdmin()) return false; var s=_clxDupScan(); return (s.merge.length+s.strip.length)>0; }",
"  var _clxDupOpen=false;",
"  window.clxDupToggle=function(){ _clxDupOpen=!_clxDupOpen; _clxRender(); };",
"  //  상세정보 합치기: 빈 칸만 채우고, 담당자는 중복 없이 모은다",
"  function _clxMergeInfo(list){",
"    var out={}; var cs=[], seen={};",
"    list.forEach(function(ci){ if(!ci||typeof ci!=='object') return;",
"      Object.keys(ci).forEach(function(f){ if(f==='contacts') return; var v=ci[f]; var empty=(v==null||v===''||(Array.isArray(v)&&!v.length)); if(empty) return; var cur=out[f]; if(cur==null||cur===''||(Array.isArray(cur)&&!cur.length)) out[f]=JSON.parse(JSON.stringify(v)); });",
"      (Array.isArray(ci.contacts)?ci.contacts:[]).forEach(function(c){ var k=JSON.stringify(c); if(!seen[k]){ seen[k]=1; cs.push(JSON.parse(k)); } });",
"    });",
"    out.contacts=cs; return out;",
"  }",
"  //  일정·메모·회의·프로젝트 등에 값으로 들어간 옛 업체명을 새 이름으로 (정확히 같은 값만)",
"  function _clxDeepRename(o, n){",
"    var cnt=0;",
"    function walk(x, depth){ if(!x || typeof x!=='object' || depth>8) return;",
"      if(Array.isArray(x)){ for(var i=0;i<x.length;i++){ if(x[i]===o){ x[i]=n; cnt++; } else walk(x[i], depth+1); } return; }",
"      Object.keys(x).forEach(function(k){ var v=x[k]; if(v===o){ x[k]=n; cnt++; } else if(v && typeof v==='object') walk(v, depth+1); }); }",
"    try{ [entries, personalSchedules, projectsList, memoLines, meetings, projMemos, teamTasks, assignments, smcQueue, weeklyIssues].forEach(function(st){ walk(st, 0); }); }catch(_e){}",
"    return cnt;",
"  }",
"  window.clxDupApply=function(){",
"    if(!_isAdmin()) return;",
"    var sc=_clxDupScan(); var jobs=sc.merge.concat(sc.strip);",
"    if(!jobs.length){ showInfoModal('업체 중복 정리','정리할 업체가 없습니다.'); return; }",
"    showConfirmModal('업체 중복 정리', '합치기 '+sc.merge.length+'건 · 이름에서 사업자번호 떼기 '+sc.strip.length+'건을 진행할까요?\\n\\n업체 상세정보와 담당자는 한 줄로 모으고, 일정·견적·매입매출에 적힌 옛 업체명도 새 이름으로 바꿉니다.', function(){",
"      try{ ensureClientList(); }catch(_e){}",
"      var renames=[], refCnt=0;",
"      jobs.forEach(function(j){",
"        var keys={}; j.rows.forEach(function(c){ keys[_cliKey(c)]=1; });",
"        var infos=[]; var withBiz=j.rows.filter(function(c){ return _clxBizD(c[1]); }); var ordered=withBiz.concat(j.rows.filter(function(c){ return !_clxBizD(c[1]); }));",
"        ordered.forEach(function(c){ var ik=_cliKey(c); if(clientInfo[ik]!==undefined) infos.push(clientInfo[ik]); else if(clientInfo[c[0]]!==undefined) infos.push(clientInfo[c[0]]); });",
"        var merged=_clxMergeInfo(infos);",
"        j.rows.forEach(function(c){ delete clientInfo[_cliKey(c)]; if(clientInfo[c[0]]!==undefined) delete clientInfo[c[0]]; });",
"        clientList=clientList.filter(function(c){ return !keys[_cliKey(c)]; });",
"        customClients=customClients.filter(function(c){ return !keys[_cliKey(c)]; });",
"        clientList.push(_cliMake(j.name, j.biz, j.br, j.sb));",
"        if(infos.length) clientInfo[_ciKey(j.name, j.br)]=merged;",
"        var olds={}; j.rows.forEach(function(c){ var on=String(c[0]).trim(); if(on!==j.name) olds[on]=1; });",
"        Object.keys(olds).forEach(function(on){ renames.push([on, j.name]); });",
"      });",
"      save('sched_clients_added', customClients);",
"      _clxPersist();",
"      renames.forEach(function(r){ refCnt+=_clxDeepRename(r[0], r[1]); try{ _qRenameClientEverywhere(r[0], r[1]); }catch(_e){} });",
"      try{ saveAll(); }catch(_e){}",
"      _clxDupOpen=false; _clxRender();",
"      var p=Promise.resolve(), fxN=0;",
"      renames.forEach(function(r){ p=p.then(function(){ return _fxRenameVendor(r[0], r[1]).then(function(c){ if(c && !c.ambiguous){ fxN+=(c.inv+c.dep+c.adj+c.alias+c.term+c.open+c.excl)||0; } }).catch(function(){}); }); });",
"      p.then(function(){ showInfoModal('업체 중복 정리', '합치기 '+sc.merge.length+'건 · 이름 정리 '+sc.strip.length+'건을 마쳤습니다.'+(renames.length?('\\n바꾼 옛 이름 '+renames.length+'개 — 일정·메모 등 '+refCnt+'곳'+(fxN?(', 매입매출 '+fxN+'건'):'')+'도 새 이름으로 바꿨습니다.'):'')); });",
"    }, '정리', '#1B3A6B');",
"  };",
"  function _clxDupPanelHtml(){",
"    var sc=_clxDupScan(); if(!(sc.merge.length+sc.strip.length)) return '';",
"    var TH='padding:8px 10px;background:#fafafa;color:#888;font-weight:500;font-size:11.5px;text-align:center;border-bottom:2px solid #d3dce6;white-space:nowrap';",
"    var TD='padding:7px 10px;border-bottom:1px solid #eef2f7;font-size:12px;vertical-align:middle';",
"    function row(kind, j){ return '<tr><td style=\"'+TD+';text-align:center;color:#6b7280;white-space:nowrap\">'+kind+'</td>'",
"      + '<td style=\"'+TD+'\">'+j.rows.map(function(c){ return esc(c[0])+(c[1]?' <span style=\"color:#9ca3af\">['+esc(c[1])+']</span>':''); }).join('<br>')+'</td>'",
"      + '<td style=\"'+TD+';font-weight:700;color:#14305c\">'+esc(j.name)+'</td>'",
"      + '<td style=\"'+TD+';text-align:center\">'+esc(j.br)+'</td>'",
"      + '<td style=\"'+TD+';text-align:center;color:#6b7280;white-space:nowrap\">'+esc(j.biz||'-')+'</td></tr>'; }",
"    var rows=sc.merge.map(function(j){ return row('합치기', j); }).join('') + sc.strip.map(function(j){ return row('이름 정리', j); }).join('');",
"    return '<div id=\"clxDupPanel\" style=\"background:#fff;border:1px solid #cdd8e6;border-left:3px solid #1B3A6B;margin-bottom:8px\">'",
"      + '<div style=\"padding:11px 16px;background:#f4f8fe;display:flex;align-items:center;gap:8px;flex-wrap:wrap\">'",
"      +   '<span style=\"font-size:13.5px;font-weight:700;color:#14305c\">업체 중복 정리 — 합치기 '+sc.merge.length+'건 · 이름 정리 '+sc.strip.length+'건</span>'",
"      +   '<span style=\"flex:1\"></span>'",
"      +   '<button type=\"button\" class=\"btn\" onclick=\"clxDupApply()\" style=\"font-size:12px;padding:4px 14px;border:1px solid #1B3A6B;background:#1B3A6B;color:#fff\">정리하기</button>'",
"      +   '<button type=\"button\" class=\"btn\" onclick=\"clxDupToggle()\" style=\"font-size:12px;padding:4px 14px;border:1px solid #c8d2de;background:#fff;color:#444\">닫기</button>'",
"      + '</div>'",
"      + '<div style=\"padding:8px 16px;font-size:11.5px;color:#8a94a6;line-height:1.7;border-bottom:1px solid #dbe6f3\">같은 지점에서 이름이 같고 사업자번호가 <b>한쪽만 있거나 둘 다 없는</b> 업체를 하나로 합칩니다. 둘 다 번호가 있으면 다른 업체로 보고 그대로 둡니다. 업체명 끝에 붙은 사업자번호는 뗍니다.'",
"      + (sc.skip.length?('<br>그대로 두는 것(둘 다 번호 있음): '+sc.skip.map(function(x){ return x.rows.map(function(c){ return esc(c[0]); }).join(' / '); }).join(', ')):'')+'</div>'",
"      + '<div style=\"max-height:360px;overflow:auto\"><table style=\"width:100%;border-collapse:collapse;table-layout:fixed\">'",
"      + '<colgroup><col style=\"width:80px\"><col><col style=\"width:24%\"><col style=\"width:64px\"><col style=\"width:120px\"></colgroup>'",
"      + '<thead><tr><th style=\"'+TH+'\">할 일</th><th style=\"'+TH+';text-align:left\">지금</th><th style=\"'+TH+';text-align:left\">정리 후 업체명</th><th style=\"'+TH+'\">지점</th><th style=\"'+TH+'\">사업자번호</th></tr></thead>'",
"      + '<tbody>'+rows+'</tbody></table></div></div>';",
"  }",
""].join("\n");
  s=rep(s, "  function _clxSbShow(){\n", FN+"  function _clxSbShow(){\n", 1, "FN");
  s=rep(s, '      <span id="clxSbWrap"></span>', '      <span id="clxSbWrap"></span><span id="clxDupWrap"></span>', 1, "WRAP");
  s=rep(s, "    if(_mw) _mw.innerHTML = _clxMigShow()",
    "    var _dw=document.getElementById('clxDupWrap');   // r326\n    if(_dw) _dw.innerHTML = _clxDupShow() ? ('<button type=\"button\" class=\"btn\" onclick=\"clxDupToggle()\" style=\"font-size:11.5px;padding:3px 11px;margin-left:6px;border:1px solid #1B3A6B;background:'+(_clxDupOpen?'#1B3A6B':'#fff')+';color:'+(_clxDupOpen?'#fff':'#1B3A6B')+'\">중복 정리 '+(function(){ var d=_clxDupScan(); return d.merge.length+d.strip.length; })()+'</button>') : '';\n    if(_mw) _mw.innerHTML = _clxMigShow()", 1, "BTN");
  s=rep(s, "    if(_clxSbOpen && _clxSbShow()) html += _clxSbPanelHtml();     // r163\n",
    "    if(_clxSbOpen && _clxSbShow()) html += _clxSbPanelHtml();     // r163\n    if(_clxDupOpen && _clxDupShow()) html += _clxDupPanelHtml();   // r326\n", 1, "PANEL");
  // 등록·수정 때 이름 끝 사업자번호 떼기
  s=rep(s, "      var nm=(document.getElementById('acNewName').value||'').trim();\n      var bz=(document.getElementById('acNewBiz').value||'').trim();\n",
    "      var nm=(document.getElementById('acNewName').value||'').trim();\n      var bz=(document.getElementById('acNewBiz').value||'').trim();\n      var _sbz=_clxStripBiz(nm); if(_sbz.biz){ nm=_sbz.name; if(!bz) bz=_sbz.biz; }   // r326: 이름 끝 사업자번호는 떼고 번호칸으로\n", 1, "ADD");
  s=rep(s, "    var nm=get('name');\n    if(!nm){ showInfoModal('업체 관리','업체명을 입력해주세요.'); return; }\n    var bz=_clxFmtBiz(get('bizNo'));\n",
    "    var nm=get('name');\n    if(!nm){ showInfoModal('업체 관리','업체명을 입력해주세요.'); return; }\n    var bz=_clxFmtBiz(get('bizNo'));\n    var _sbz=_clxStripBiz(nm); if(_sbz.biz){ nm=_sbz.name; if(!bz) bz=_sbz.biz; }   // r326: 이름 끝 사업자번호는 떼고 번호칸으로\n    if(!nm){ showInfoModal('업체 관리','업체명을 입력해주세요.'); return; }\n", 1, "CLXSAVE");
  // 회계 배정: 같은 지점에 같은 이름 업체가 사업자번호 없이 있으면, 새로 "이름 (번호)" 를 만들지 않고 그 업체에 번호를 채워 배정
  s=rep(s, "    var _sameNm=(allClients()||[]).some(function(c){ return c && c[0]===name; });\n    if(_sameNm && !vbiz){ fxPickVend(i, name); return; }\n",
    "    var _sameNm=(allClients()||[]).some(function(c){ return c && c[0]===name; });\n    if(_sameNm && !vbiz){ fxPickVend(i, name); return; }\n"
    +"    // r326: 같은 지점에 같은 이름이 사업자번호 없이 있으면 그 업체에 번호를 채워 배정한다 (\"이름 (번호)\" 중복 업체를 만들지 않는다)\n"
    +"    if(vbiz){ var _nbBr=((_fxUnList[i]&&_fxUnList[i].biz)||'서울'); var _nbRow=(allClients()||[]).filter(function(c){ return c && c[0]===name && _cliBr(c)===_cliBrNorm(_nbBr) && !String(c[1]||'').replace(/\\D/g,''); })[0];\n"
    +"      if(_nbRow){ showConfirmModal('업체 사업자번호 채우기 + 배정', '\"'+esc(name)+'\" 업체가 사업자번호 없이 등록되어 있습니다.\\n그 업체에 사업자번호 '+esc(vbiz)+' 을(를) 채우고 이 입금을 배정할까요?\\n(같은 이름의 업체를 새로 만들지 않습니다)', function(){\n"
    +"        try{ ensureClientList(); }catch(_e){} var _nbK=_cliKey(_nbRow); var _sb0=_fxVsbOf(_nbBr, name, vbiz);\n"
    +"        for(var _q=0;_q<clientList.length;_q++){ if(_cliKey(clientList[_q])===_nbK){ clientList[_q]=_cliMake(clientList[_q][0], vbiz, _cliBr(clientList[_q]), _cliSb(clientList[_q])||_sb0); } }\n"
    +"        for(var _q2=0;_q2<customClients.length;_q2++){ if(_cliKey(customClients[_q2])===_nbK){ customClients[_q2]=_cliMake(customClients[_q2][0], vbiz, _cliBr(customClients[_q2]), _cliSb(customClients[_q2])||_sb0); } }\n"
    +"        save('sched_clients_added', customClients); _saveClients(); fxPickVend(i, name);\n"
    +"      }, '채우고 배정', '#1B3A6B'); return; } }\n", 1, "FXPICK");
  return s;
}
if(typeof module!=='undefined') module.exports=r326Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r326Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
