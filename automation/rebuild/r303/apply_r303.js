// r303 적용기 — 견적 메일 보내기: 참조(CC) 주소를 업체별로 저장하고 다음부터 자동으로 채운다. 마커는 건드리지 않는다.
var fs=require('fs'), path=require('path');
var MOD=fs.readFileSync(path.join(__dirname,'r303_module.js'),'utf8');
function r303Apply(s){
  function rep(str, old, nw, exp, label){ var n=str.split(old).length-1; if(n!==exp) throw new Error('R303 FAIL '+label+' count '+n+' (expect '+exp+')'); return str.split(old).join(nw); }
  var OPS=[
    ["<input id=\"mlCc\" value=\"'+esc(cfg.cc||'')+'\" style=\"'+_MLI+'\"><div id=\"mlDocs\" class=\"ml-docs\"></div></div>'   // r264",
     "<input id=\"mlCc\" value=\"'+esc(_mlCcInit(cfg.cc, d.vname))+'\" oninput=\"_mlCcRenderSoon()\" style=\"'+_MLI+'\"><div id=\"mlCcBook\"></div><div id=\"mlDocs\" class=\"ml-docs\"></div></div>'   // r264 · r303 저장된 참조", 1, "INPUT"],
    ["    window.__mlRemember=true; try{ _mlBookRender(); }catch(_e){}   // r250", "    window.__mlRemember=true; try{ _mlBookRender(); }catch(_e){}   // r250\n    window._mlCfgCc=cfg.cc||''; try{ _mlCcRender(); }catch(_e){}   // r303", 1, "OPEN"],
    ["if(!_rmcb || _rmcb.checked) _remembered=_mailRemember(d.vname, d.mgr, to); }catch(_e){}   // r245 · r250: 체크 시만",
     "if(!_rmcb || _rmcb.checked){ _remembered=_mailRemember(d.vname, d.mgr, to); _remembered+=_mailCcRemember(d.vname, cc, cfg.cc); } }catch(_e){}   // r245 · r250: 체크 시만 · r303 참조도", 1, "SEND"],
    ["    clientInfo[_ciKey(nm,_br)] = { zip:get('zip'),", "    var _keepCc=(clientInfo[_ciKey(nm,_br)]||{}).ccMails;   // r303: 업체 정보를 고쳐도 저장된 참조 주소는 남긴다\n    clientInfo[_ciKey(nm,_br)] = { ccMails:_keepCc, zip:get('zip'),", 1, "KEEP"],
    ["  // ─── r250: 업체별 메일 주소록 ───", MOD+"  window._mlCcRenderSoon=function(){ clearTimeout(window.__mlCcT); window.__mlCcT=setTimeout(function(){ try{ _mlCcRender(); }catch(_e){} }, 200); };\n  // ─── r250: 업체별 메일 주소록 ───", 1, "MOD"]
  ];
  for(var i=0;i<OPS.length;i++){ var o=OPS[i]; s=rep(s, o[0], o[1], o[2], o[3]); }
  return s;
}
if(typeof module!=='undefined') module.exports=r303Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r303Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
