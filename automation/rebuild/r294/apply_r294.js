// r294 적용기 — 거래처 동향: 회계 > [거래처 동향] 탭 + 일정(메모장) '내 담당 업체 동향' 카드. r293 바탕.
var fs=require('fs'), path=require('path');
var MOD=fs.readFileSync(path.join(__dirname,'r294_module.js'),'utf8');
function r294Apply(s, isTest, marker){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R294 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var ANCH="  function _mailAcctOf(branch){ return (branch==='화성')?'hs':'seoul'; }   // r238";
  var OPS=[
    ['  <button class="sub-tab" data-page="fx">미수현황</button>', '  <button class="sub-tab" data-page="fx">미수현황</button>\n  <button class="sub-tab" data-page="trend">거래처 동향</button><!-- r294 -->', 1, "TAB"],
    ['  <div id="pageCardUse" class="page-section">', '  <div id="pageTrend" class="page-section"></div><!-- r294 거래처 동향 -->\n  <div id="pageCardUse" class="page-section">', 1, "PAGE"],
    ["var _ACCT=['fx','fxsum','fxfind','fxup','cardsales','carduse'];", "var _ACCT=['fx','fxsum','fxfind','fxup','cardsales','carduse','trend'];", 1, "ACCT"],
    ["const pageMap = { carduse:'pageCardUse', ", "const pageMap = { trend:'pageTrend', carduse:'pageCardUse', ", 1, "MAP"],
    ["    if (page === 'carduse'){ renderCardUsePage(); }   // r224", "    if (page === 'carduse'){ renderCardUsePage(); }   // r224\n    if (page === 'trend'){ try{ renderTrendPage(); }catch(_e){} }   // r294", 1, "SWITCH"],
    ["try{ _hb+=_coBanner(); }catch(_e){}   // r226", "try{ _hb+=_coBanner(); }catch(_e){}   // r226\n    try{ _hb+=_tdBanner(); }catch(_e){}   // r294 내 담당 업체 동향", 1, "BANNER"],
    [ANCH, MOD+ANCH, 1, "JS"]
  ];
  if(isTest) OPS.push([marker[0], marker[1], 1, "MARKER"]);
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r294Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3], isTest=process.argv[4]==='test';
  fs.writeFileSync(out, r294Apply(fs.readFileSync(src,'utf8'), isTest, ['<!-- test build r293 2026-11-27 -->','<!-- test build r294 2026-11-30 -->'])); console.log('ok →', out); }
