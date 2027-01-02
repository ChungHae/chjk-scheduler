// r393 적용기 — 정식(live)에 대체 제안 한 벌: r262 변경 제안 + r361 대체 제안 + 제품 종류 규칙(r358·r360·r366 의 _QSM 부분만) + r367 품번 정리.
// HTML 견적서 요약(r358 화면)·LOT(r383)·신품번(r384)은 넣지 않는다. 사용: node apply_r393.js <live.html> <test.html(규칙 원본)> <out.html>
const fs=require('fs'),path=require('path'),cp=require('child_process'),os=require('os'); const [IN,TEST,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8'); const t=fs.readFileSync(TEST,'utf8');
if(s.includes('─── r361:')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b,n){ n=n||1; const c=s.split(a).length-1; if(c!==n) throw new Error('anchor x'+c+': '+a.slice(0,90)); s=s.split(a).join(b); }
// r262 (지금 코드에 맞춘 것)
if(!s.includes('─── r262:')){
  rep("  let pvInq = load('sched_pv_inq') ?? [];", "  let optDict = load('sched_opt_dict') ?? {series:{},tok:{}};   // r262\n  let altSugg = load('sched_alt_sugg') ?? {};   // r262 변경 제안 이력\n  let pvInq = load('sched_pv_inq') ?? [];");
  rep("    save('sched_pv_inq', pvInq);   // r255", "    save('sched_pv_inq', pvInq);   // r255\n    save('sched_opt_dict', optDict); save('sched_alt_sugg', altSugg);   // r262");
  rep("sched_pv_inq: pvInq,", "sched_pv_inq: pvInq, sched_opt_dict: optDict, sched_alt_sugg: altSugg,", 2);
  rep("    pvInq            = load('sched_pv_inq') ?? [];   // r255", "    pvInq            = load('sched_pv_inq') ?? [];   // r255\n    optDict          = load('sched_opt_dict') ?? {series:{},tok:{}}; altSugg = load('sched_alt_sugg') ?? {};   // r262");
  rep("'sched_client_pend','sched_pv_inq',", "'sched_client_pend','sched_pv_inq','sched_opt_dict','sched_alt_sugg',", 2);
  rep('data-mf="spec" autocomplete="off" placeholder="', 'data-mf="spec" \'+_qSpecAttrs(c,i)+\' autocomplete="off" placeholder="');
  rep("      if(c.disc!=null&&String(c.disc).trim()!=='') row.disc=c.disc; else delete row.disc;", "      if(!c.altOff){ if(c.disc!=null&&String(c.disc).trim()!=='') row.disc=c.disc; else delete row.disc; }");
  rep("      if(!_setaAuto(c)) row.eta =c.eta||'';", "      if(!c.altOf && !_setaAuto(c)) row.eta =c.eta||'';   // r262: '변경 제안 · 사유' 는 원장 납기에 남기지 않음");
  rep("  function _mailAcctOf(branch){ return (branch==='화성')?'hs':'seoul'; }   // r238", fs.readFileSync(path.join(__dirname,'../r262/r262_module.js'),'utf8')+"  function _mailAcctOf(branch){ return (branch==='화성')?'hs':'seoul'; }   // r238");
}
// 제품 종류 규칙
if(!s.includes('  var _QSM_R=[')){ const a=t.indexOf('  var _QSM_R=['), e=t.indexOf('  function _qsmHtml(',a); if(a<0||e<0) throw new Error('rules'); rep('  async function _qBuildQuoteHtml(){', '  // r393: 품번 → 제품 종류 (품번 정리에서 쓴다. HTML 견적서 요약 r358 을 정식에 올릴 때는 이 묶음을 그쪽 것으로 바꿀 것)\n'+t.slice(a,e)+'  // r393 끝\n  async function _qBuildQuoteHtml(){'); }
// r361 (재고 띠는 r390 이후 모양에 맞춤)
rep(`  window.qCartSpecChanged = function(i, el){`, fs.readFileSync(path.join(__dirname,'../r361/module_r361.js'),'utf8')+`  window.qCartSpecChanged = function(i, el){`);
rep(`  <button id="qSubTabHist" class="file-grp-tab"`,`  <button id="qSubTabAlt" class="file-grp-tab" onclick="qSetSubTab('alt')">대체 제안</button><!-- r361 -->\n  <button id="qSubTabHist" class="file-grp-tab"`);
rep(`    <div id="qSubHist" style="display:none"></div><!-- r348 -->`,`    <div id="qSubAlt" style="display:none"></div><!-- r361 -->\n    <div id="qSubHist" style="display:none"></div><!-- r348 -->`);
rep(`var tabs={quote:'qSubQuote',hist:'qSubHist',`,`var tabs={quote:'qSubQuote',alt:'qSubAlt',hist:'qSubHist',`);
rep(`btns={quote:'qSubTabQuote',hist:'qSubTabHist',`,`btns={quote:'qSubTabQuote',alt:'qSubTabAlt',hist:'qSubTabHist',`);
rep(`if(which==='hist') renderHistPage(); };`,`if(which==='hist') renderHistPage(); if(which==='alt') renderAltPage(); };`);
rep(`    if(c.altOff) h+=it('qAltCancel('+i+')'`,`    if(!c.altOf && _apOkPn(_apPn(c.spec))) h+=it('qAltFind('+i+')','대체품 찾기','한국SMC 재고 품번과 사양 비교');   // r361\n    if(c.altOff) h+=it('qAltCancel('+i+')'`);
if(s.includes('function _lotChip(')) rep(`    if(!c.altOf && _apOkPn(_apPn(c.spec))) h+=it('qAltFind('+i+')'`,`    if(!c.altOf) h+=it('lotEdit('+i+')',_lotOf(c)?'LOT품 구간 가격':'LOT품으로 등록','수량 구간마다 다른 가격');   // r383\n    if(!c.altOf && _apOkPn(_apPn(c.spec))) h+=it('qAltFind('+i+')'`);
rep(` (정식: 대체품 찾기 없음 — alt 는 쓰지 않음)`,``);
rep(`        if(sh.length) p.push('SMC 재고가 모자란 품번: '`,`        if(alt.length) p.push('대체품 찾기: '+alt.slice(0,5).map(function(c){ return '<a href="#" onclick="qAltFind('+_qCart.indexOf(c)+');return false" style="color:#1B3A6B;font-weight:700">'+esc(c.spec)+'</a>'; }).join(', ')+(alt.length>5?' 외 '+(alt.length-5)+'줄 (규격 우클릭)':''));   // r361\n        if(sh.length) p.push('SMC 재고가 모자란 품번: '`);
const d=fs.mkdtempSync(path.join(os.tmpdir(),'r393')), B=path.join(d,'b.html'); fs.writeFileSync(B,s);
cp.execFileSync('node',[path.join(__dirname,'../r367/apply_r367.js'),B,OUT],{stdio:['ignore','ignore','pipe']}); console.log('ok', fs.readFileSync(OUT,'utf8').length);
