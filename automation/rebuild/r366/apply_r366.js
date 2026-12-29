// r366 적용기 — 제품 요약 빈 품번 채우기 · 부속품 이름 바로잡기 · 메일 창에서 직접 입력 (r360 위에). 사용: node apply_r366.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(!s.includes('var _QSM_M=')) throw new Error('r360 먼저');
if(s.includes('r366: 부속품')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
const F=require('./first_rules'),M=require('./more_rules'),C=require('./cdc_rules'),N=require('./nitta_rules'),U=require('./uses'),q=x=>"'"+x+"'";
const L=a=>a.map(r=>'    ['+r[0]+','+q(r[1])+','+q(r[2])+']').join(',\n');
rep('/^AP100/,','/^AP100(?!\\d)/,');
// SMC: 부속품 규칙은 맨 앞, 새 시리즈는 맨 뒤
rep('  var _QSM_R=[\n','  // r366: 부속품은 본체보다 먼저 본다\n  var _QSM_R=[\n'+L(F.SMC)+',\n');
{ const a=s.indexOf('  var _QSM_R=['), e=s.indexOf('  var _QSM_U={',a); const k=s.lastIndexOf(']',s.lastIndexOf('];',e)-1); const end=s.lastIndexOf('];',e); if(end<a||k<a) throw new Error('smc end'); s=s.slice(0,end).replace(/[\s,]+$/,'')+',\n'+L(M.SMC.concat(F.SMC_LAST))+'\n  '+s.slice(end); }
// CDC · NITTA 는 기존 표에 앞뒤로, TPC 는 새로
rep(`  Object.assign(_QSM_U,{coil:`,`  // r366
  _QSM_M.CDC=[\n${L(C.FIRST)}\n  ].concat(_QSM_M.CDC,[\n${L(C.LAST)}\n  ]);
  _QSM_M.NITTA=_QSM_M.NITTA.concat([\n${L(N.LAST)}\n  ]);
  _QSM_M.TPC=[\n${L(M.TPC)}\n  ];
  Object.assign(_QSM_U,{${Object.keys(U).map(k=>k+':'+q(U[k])).join(',')}});
  Object.assign(_QSM_U,{coil:`);
rep(`    if(mk && _QSM_M[mk.cls]) return _qsmMk(s, mk.cls);`,`    if(mk && mk.name!==undefined && typeof optDict!=='undefined' && optDict && optDict.sum){ var o=optDict.sum[_qsmKey(s)]; if(o) return {name:String(o), use:''}; }   // r366 직접 적은 설명 (그 품번에만)
    var cls=mk ? (mk.cls||(/TPC|티피씨/i.test(mk.name||'')?'TPC':'')) : '';
    if(_QSM_M[cls]) return _qsmMk(s, cls);`);
rep(`  // 품번 → {name, use} · 확인되지 않은`,`  function _qsmKey(s){ return String(s||'').toLowerCase().replace(/\\s/g,'').replace(/[.#$\\/\\[\\]]/g,function(c){ return '%'+c.charCodeAt(0).toString(16); }); }   // 저장 열쇠에 못 쓰는 글자 바꿈
  // 품번 → {name, use} · 확인되지 않은`);
{ const a=s.indexOf("    var a=(_qCart||[]).filter(function(c){ return c && String(c.spec||'').trim(); }), miss="), e=s.indexOf('  };\n',a); if(a<0||e<0) throw new Error('miss'); s=s.slice(0,a)+`    var a=(_qCart||[]).filter(function(c){ return c && String(c.spec||'').trim(); }), seen={}, miss=[], n=0;
    a.forEach(function(c){ if(_qsmOf(c, _qhMakerOf(c))) return; n++; var p=String(c.spec).trim(), k=_qsmKey(p); if(!seen[k]){ seen[k]=1; miss.push([p,(_qhMakerOf(c)||{}).name||'']); } });
    var h='제품 요약 '+(a.length-n)+'/'+a.length+'품목';
    if(miss.length){
      var ro=_isViewer(), td='border-bottom:1px solid #e4e9f0;padding:0 8px;height:30px;', th='height:28px;padding:0 8px;background:#fafafa;color:#888;font-weight:500;text-align:left;border-bottom:1px solid #d3dce6;';
      h+=' · 아래 품번은 설명 없이 나갑니다.'+(ro?'':' 어떤 제품인지 적고 저장하면 이 견적과 다음 견적에 나옵니다.')
        +'<div style="max-height:190px;overflow:auto;margin-top:6px;border-top:1px solid #d3dce6;border-bottom:1px solid #d3dce6"><table style="width:100%;border-collapse:collapse;font-size:12px;color:#1f2937"><tr><th style="'+th+'width:38%">품번</th><th style="'+th+'width:18%;border-left:1px solid #e4e9f0">메이커</th><th style="'+th+'border-left:1px solid #e4e9f0">설명</th></tr>'
        +miss.map(function(m){ return '<tr><td style="'+td+'word-break:break-all">'+esc(m[0])+'</td><td style="'+td+'border-left:1px solid #e4e9f0">'+esc(m[1]||'-')+'</td><td style="'+td+'padding:0;border-left:1px solid #e4e9f0">'+(ro?'':'<input class="qsm-in" data-pn="'+esc(m[0])+'" maxlength="60" placeholder="예: 에어 실린더" onkeydown="if(event.key===\\'Enter\\'&&!event.isComposing){event.preventDefault();qsmSumSave();}" style="width:100%;height:30px;border:0;border-radius:0;background:transparent;padding:0 8px;font:inherit;box-sizing:border-box">')+'</td></tr>'; }).join('')
        +'</table></div>'+(ro?'':'<div style="text-align:right;margin-top:6px"><button class="btn" style="border-radius:0;padding:4px 12px" onclick="qsmSumSave()">설명 저장</button></div>');
    }
    el.innerHTML=h;
  };
  window.qsmSumSave=function(){
    if(!_guardW()) return; var d=_qOptD(), n=0; if(!d.sum) d.sum={};
    document.querySelectorAll('#mlHtmlMiss .qsm-in').forEach(function(i){ var v=String(i.value||'').trim(); if(v){ d.sum[_qsmKey(i.dataset.pn)]=v; n++; } });
    if(!n){ _mtToast('적은 설명이 없습니다'); return; }
    saveAll(); _mtToast('설명 '+n+'건을 저장했습니다'); qsmMissShow();
`+s.slice(e); }
fs.writeFileSync(OUT,s); console.log('ok', s.length);
