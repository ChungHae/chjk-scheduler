// r295 적용기 — 견적 표 편집: ① 이미 선택된 칸을 한 번 더 누르면 전체 선택이 아니라 누른 자리에 커서(일부 글자만 고치기)
//  ③ 규격·품목의 큰따옴표(1/2\" 등)가 입력칸에서 잘리던 문제(esc)  ② 여러 칸 붙여넣기 도중에는 '같은 규격 가격 적용' 확인창·'구매가 없음' 안내창을 띄우지 않는다. r277 이 먼저 들어가 있어야 한다.
var fs=require('fs');
function r295Apply(s, isTest, marker){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R295 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  if(s.indexOf('_qgTileClip')<0) throw new Error('R295 FAIL — r277 먼저 적용');
  var CLK="    if(document.activeElement===el && el.dataset.xed!=='1' && el.dataset.xtyping!=='1' && !el.readOnly){ try{ el.select(); }catch(_e){} }";
  var OPS=[
    [CLK, "    if(document.activeElement===el && el.dataset.xed!=='1' && el.dataset.xtyping!=='1' && !el.readOnly){\n"
        +"      if(window._qcDownFocus===el && !(e.shiftKey||e.ctrlKey||e.metaKey)){ el.dataset.xed='1'; }   // r295: 이미 선택돼 있던 칸을 다시 누름 → 편집 모드(누른 자리에 커서)\n"
        +"      else { try{ el.select(); }catch(_e){} }\n"
        +"    }\n  });\n"
        +"  document.addEventListener('mousedown', function(e){ window._qcDownFocus=(e.button===0)?document.activeElement:null; }, true);   // r295: 누르기 직전에 포커스가 있던 칸\n"
        +"  (function(){", 1, "CLICK"],
    ["_qCartSave(); renderQCart(); try{ _qCartAskSpread(i); }catch(_e){}   // r194", "_qCartSave(); renderQCart(); if(!_qgSuspend){ try{ _qCartAskSpread(i); }catch(_e){} }   // r194 · r295: 붙여넣기 중에는 묻지 않음", 2, "SPREAD"],
    ["if(field==='buy'||field==='e'){ try{ _qCartAskSpread(i); }catch(_e){} }   // r194", "if((field==='buy'||field==='e') && !_qgSuspend){ try{ _qCartAskSpread(i); }catch(_e){} }   // r194 · r295", 1, "SPREAD2"],
    ["showInfoModal('DC율','E가가 있어야 DC율로 구매가를 계산할 수 있습니다.');", "if(!_qgSuspend) showInfoModal('DC율','E가가 있어야 DC율로 구매가를 계산할 수 있습니다.');", 2, "M1"],
    ["showInfoModal('마진율','구매가가 있어야 마진율로 판매가를 계산할 수 있습니다.');", "if(!_qgSuspend) showInfoModal('마진율','구매가가 있어야 마진율로 판매가를 계산할 수 있습니다.');", 2, "M2"],
    ["showInfoModal('마진율','마진율은 100% 미만이어야 합니다.');", "if(!_qgSuspend) showInfoModal('마진율','마진율은 100% 미만이어야 합니다.');", 2, "M3"],
    // ③ 규격·품목에 큰따옴표(인치 표시 1/2" 등)가 있으면 입력칸 value="…" 가 거기서 끊겨 글자가 잘리던 문제 — esc 가 " 도 바꾸게 한다
    ["    return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');", "    return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');   // r295: 큰따옴표", 1, "ESC"]
  ];
  if(isTest) OPS.push([marker[0], marker[1], 1, "MARKER"]);
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r295Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3], isTest=process.argv[4]==='test';
  fs.writeFileSync(out, r295Apply(fs.readFileSync(src,'utf8'), isTest, ['<!-- test build r294 2026-11-30 -->','<!-- test build r295 2026-12-03 -->'])); console.log('ok →', out); }
