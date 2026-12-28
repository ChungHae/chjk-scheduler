// r348 적용기 — (사용자 12-28) 견적 > [업체 이력]: 메일 발송·가격 변경·진행 상태·인계 메모를 한 화면에서 본다.
//   "기존에 견적서 작성과는 헷갈리지 않게" → 작성 화면과 다른 하위 탭, 보기 전용.
//   함께 고침: 메일 발송 기록이 다른 PC 자료와 합쳐질 때 빠질 수 있던 문제(_qMailLog · _qsMerge).
//   사용: node apply_r348.js <in.html> <out.html>
const fs=require('fs'), path=require('path'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
if(s.includes('r348: 업체 이력')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('R348 anchor x'+n+': '+a.slice(0,90)); s=s.replace(a,()=>b); }
// 하위 탭 · 자리 · 단추
rep(`  <button id="qSubTabPrice" class="file-grp-tab"`,`  <button id="qSubTabHist" class="file-grp-tab" onclick="qSetSubTab('hist')">업체 이력</button><!-- r348 -->\n  <button id="qSubTabPrice" class="file-grp-tab"`);
rep(`    <div id="qSubPrice" style="display:none"></div>`,`    <div id="qSubHist" style="display:none"></div><!-- r348 -->\n    <div id="qSubPrice" style="display:none"></div>`);
rep(`      <button class="qic" id="qSaveBtn"`,`      <button class="qic" id="qHistBtn" onclick="qhOpen()" data-tip="업체 이력 (지난 견적·메일·진행 상태)" aria-label="업체 이력" style="border-color:#1B3A6B;color:#1B3A6B"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/></svg></button><!-- r348 -->\n      <button class="qic" id="qSaveBtn"`);
rep(`var tabs={quote:'qSubQuote',price:'qSubPrice',smc:'qSubSmc'}, btns={quote:'qSubTabQuote',price:'qSubTabPrice',smc:'qSubTabSmc'};`,`var tabs={quote:'qSubQuote',hist:'qSubHist',price:'qSubPrice',smc:'qSubSmc'}, btns={quote:'qSubTabQuote',hist:'qSubTabHist',price:'qSubTabPrice',smc:'qSubTabSmc'};`);
rep(`if(which==='price' && typeof renderPricePage==='function') renderPricePage(); };`,`if(which==='price' && typeof renderPricePage==='function') renderPricePage(); if(which==='hist') renderHistPage(); };`);
// 이력에서 연 견적은 작성 화면에서 보이게
rep(`var ov=document.getElementById('qLoadOverlay'); if(ov) ov.style.display='none';\n        var _vid=`,`var ov=document.getElementById('qLoadOverlay'); if(ov) ov.style.display='none';\n        try{ qSetSubTab('quote'); }catch(_e){}   // r348\n        var _vid=`);
// 저장: 덮어쓰기 직전 가격을 읽어 무엇이 바뀌었는지 남긴다
rep(`    await _qsBlobPut(_qLoadedId, items);\n`,`    var _qhPrev=await _qhBefore(_qLoadedId);   // r348\n    await _qsBlobPut(_qLoadedId, items);\n`);
rep(`    try{ _qLogDoneMemo(_qQuoteNo, vn, _qCart.length, supply, who); }catch(_e){}`,`    try{ _qhAfterSave(_qLoadedId, _qhPrev, items, _qNego, who); }catch(_e){}   // r348\n    try{ _qLogDoneMemo(_qQuoteNo, vn, _qCart.length, supply, who); }catch(_e){}`);
// 메일 발송 기록 보호: 대성 발주 기록(r267)과 같은 방식 + 합칠 때 양쪽 기록을 모두 남긴다
rep(`    q.mail=(q.mail||[]).concat([{at:Date.now(), to:to, by:who, files:files||[]}]);\n    saveAll();\n`,`    q.mail=(q.mail||[]).concat([{at:Date.now(), to:to, by:who, files:files||[]}]);\n    q.upd=Date.now(); _qsPend[q.id]=Date.now();   // r348: 서버 병합(r250) 때 이 기록이 이기도록\n    saveAll(); _qsScheduleVerify();\n`);
rep(`  function _qsMerge(mine, srv, serverDel){`,`  function _qsKeepLogs(w, o){   // r348: 메일 발송·대성 발주 기록은 늘기만 한다 — 합칠 때 진 쪽에만 있는 기록도 남긴다
    if(!w || !o || w===o) return w; var r=w;
    ['mail','dsOrders'].forEach(function(k){ var K=function(x){ return (x&&x.at)+'|'+((x&&(x.to||x.no))||''); }, a=Array.isArray(w[k])?w[k]:[], have={}; a.forEach(function(x){ have[K(x)]=1; });
      var add=(Array.isArray(o[k])?o[k]:[]).filter(function(x){ return x && !have[K(x)]; }); if(!add.length) return;
      if(r===w) r=Object.assign({}, w); r[k]=a.concat(add).sort(function(x,y){ return (x.at||0)-(y.at||0); }); });
    return r;
  }
  function _qsMerge(mine, srv, serverDel){`);
rep(`out.push((mi && (_qsPend[x.id] || _qsU(mi) > _qsU(x))) ? mi : x);`,`out.push((mi && (_qsPend[x.id] || _qsU(mi) > _qsU(x))) ? _qsKeepLogs(mi, x) : _qsKeepLogs(x, mi));   // r348`);
// 모듈 — 발주 화면 디자인(poCss)보다 뒤에 둔다
const at='  window.qExportHitpan = function(){'; rep(at, fs.readFileSync(path.join(__dirname,'r348_module.js'),'utf8')+at);
fs.writeFileSync(OUT,s); console.log('ok');
