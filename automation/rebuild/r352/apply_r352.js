// r352 적용기 — 발주 화면: 품목을 발주처(대성·CDC·닛다)로 나누기 + CDC 바로 발주. 서버는 mail/worker.js v9 필요. r351 위에 적용.
const fs=require('fs'), path=require('path'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
if(s.includes('r352: 발주 — 품목을 발주처')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
if(!s.includes('r351: 발주 > CDC')) throw new Error('r351 이 먼저 있어야 합니다');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,90)); s=s.replace(a,()=>b); }
rep(`  // ─── r272: 휴대폰 견적 — 표 대신 카드`, fs.readFileSync(path.join(__dirname,'module_r352.js'),'utf8')+`  // ─── r272: 휴대폰 견적 — 표 대신 카드`);
// 대성 쪽 계산·조회·발주는 대성 줄만 본다
rep("_ds.lines.forEach(function(l){ var dc=_poDc(l); l.on=","_poVLines('ds').forEach(function(l){ var dc=_poDc(l); l.on=");
rep("window.poSelectAll=function(v){ if(!_ds) return; _ds.lines.forEach(","window.poSelectAll=function(v){ if(!_ds) return; _poVLines('ds').forEach(");
rep("var sum=0, sumDs=0, cnt=0, cntNo=0; d.lines.forEach(","var sum=0, sumDs=0, cnt=0, cntNo=0; _poVLines('ds').forEach(");
rep("    var rows=d.lines.map(function(l,k){\n      var st=l.st==='ok'?","    var vt=d.vt||'ds';   // r352 발주처 탭\n    var rows=d.lines.map(function(l,k){\n      if(_poVOf(l)!=='ds') return '';\n      var st=l.st==='ok'?");
rep(`        +'<td style="font-size:12px">'+st+'</td>'\n        +'<td class="c" style="padding:4px"><button class="btn po-del" onclick="dsDel('+k+')"`,`        +'<td style="font-size:12px">'+st+'</td><td class="po-inc">'+_poMoveSel(k)+'</td>'\n        +'<td class="c" style="padding:4px"><button class="btn po-del" onclick="dsDel('+k+')"`);
rep(`<th>대성 코드</th><th style="width:44px"></th></tr></thead><tbody>'+rows+'</tbody>`,`<th>대성 코드</th><th style="width:78px">발주처</th><th style="width:44px"></th></tr></thead><tbody>'+(rows||'<tr><td colspan="12" class="po-emp">대성 품목이 없습니다.</td></tr>')+'</tbody>`);
rep(`    var tools=d.lines.length?('<span class="po-div">`,`    var tools=d.lines.length?(_poVSeg()+'<span class="po-div">`);
rep(`pg.innerHTML='<div class="po-wrap">'+top+sec1+sec2+sec3+sec4+'</div>';`,`pg.innerHTML='<div class="po-wrap">'+top+sec1+((d.lines.length&&vt!=='ds')?_poOtherSecs(vt):sec2+(_poVLines('ds').length?sec3:''))+sec4+'</div>';`);
rep(`    if(!_ds||!_ds.lines.length) return; _ds.busy=true; _ds.msg='대성에서 품번 확인 중…'; renderOrderPage();`,`    var _DL=_poVLines('ds'), _d0=_ds; if(!_DL.length){ if(_ds) renderOrderPage(); return; } _ds.busy=true; _ds.msg='대성에서 품번 확인 중…'; renderOrderPage();`);
rep(`{items:_ds.lines.map(function(l){ return {pn:l.pn, qty:l.qty}; })});`,`{items:_DL.map(function(l){ return {pn:l.pn, qty:l.qty}; })}); if(_d0!==_ds) return;`);
rep(`(j.items||[]).forEach(function(it, k){ var l=_ds.lines[k]; if(!l) return;`,`(j.items||[]).forEach(function(it, k){ var l=_DL[k]; if(!l||_poVOf(l)!=='ds') return;`);
rep(`var nf=_ds.lines.filter(function(l){ return l.st==='none'; }).length;\n      _ds.msg=nf?`,`var nf=_DL.filter(function(l){ return l.st==='none'; }).length;\n      _ds.msg=nf?`);
rep(`    }catch(e){ var em=String(e&&e.message||e); _ds.msg=`,`    }catch(e){ if(_d0!==_ds) return; var em=String(e&&e.message||e); _ds.msg=`);
rep(`_ds.lines.forEach(function(l){ if(l.st==='wait') l.st='err'; }); }`,`_DL.forEach(function(l){ if(l.st==='wait') l.st='err'; }); }`);
rep(`var items=d.lines.filter(function(l){ return l.on&&l.st==='ok'; }).map(`,`var _DL=_poVLines('ds');   // r352\n    var items=_DL.filter(function(l){ return l.on&&l.st==='ok'; }).map(`);
rep(`var noc=d.tmpOk?d.lines.filter(`,`var noc=d.tmpOk?_DL.filter(`);
rep(`var sum=0; d.lines.forEach(function(l){ if(l.on&&l.st==='ok') sum+=`,`var sum=0; _DL.forEach(function(l){ if(l.on&&l.st==='ok') sum+=`);
rep(`_dsFmt(d.lines.reduce(function(a,l){ return a+((l.on&&l.st==='ok')?`,`_dsFmt(_DL.reduce(function(a,l){ return a+((l.on&&l.st==='ok')?`);
// 견적 불러오기: 메이커로 발주처 나누기
rep(`small:!!(c&&c.small)}; })\n      .filter(function(x){ return x.pn && !x.off; }).map(function(x){ return {pn:x.pn,`,`small:!!(c&&c.small), mk:String((c&&(c.mk||(c.info&&c.info.maker)))||'')}; })\n      .filter(function(x){ return x.pn && !x.off; }).map(function(x){ return {v:_poGuessV(x.pn,x.mk), pn:x.pn,`);
rep(`    if(_ds.busy) return;\n    _ds.busy=true; _ds.msg='견적 품목 불러오는 중…'; renderOrderPage();`,`    if(_ds.busy||_poC().busy) return;\n    _ds.busy=true; _ds.msg='견적 품목 불러오는 중…'; renderOrderPage();\n    if(!_qPriceIdx){ try{ await _qBuildPriceIdx(); }catch(_e){} }   // r352 메이커 판별용`);
rep(`이 견적에 품번이 있는 줄이 없습니다.</span>'; renderOrderPage(); return; }\n    _dsLookup();`,`이 견적에 품번이 있는 줄이 없습니다.</span>'; renderOrderPage(); return; }\n    _ds.vt=['ds','cdc','nt'].find(function(v){ return _poVLines(v).length; })||'ds';\n    _dsLookup(); if(_poVLines('cdc').length) _poCdcLookup();`);
rep(`window.poReset=function(){ var v=`,`window.poReset=function(){ if(_ds&&(_ds.busy||_poC().busy)) return; if(_ds&&_poC().unsure&&!confirm('CDC 주문이 들어갔는지 아직 확인하지 못했습니다. 그래도 새로 시작할까요?')) return; var v=`);
// 기록: 발주처 표시
rep(`function _dsLog(qid, no, items, sum, branch){`,`function _dsLog(qid, no, items, sum, branch, v){`);
rep(`concat([{at:Date.now(), no:no, by:who, branch:branch, n:items.length, sum:sum, items:items.map(function(x){ return x.pn+'×'+x.qty; })}]);`,`concat([Object.assign({at:Date.now(), no:no, by:who, branch:branch, n:items.length, sum:sum, items:items.map(function(x){ return x.pn+'×'+x.qty; })}, v?{v:v}:{})]);`);
rep(`      var ds=(x.dsOrders||[]).length;\n`,`      var _cn=(x.dsOrders||[]).filter(function(o){ return o.v==='cdc'; }).length, ds=(x.dsOrders||[]).length-_cn;   // r352\n`);
rep(`title="'+_poA((x.dsOrders||[]).map(function(o){ return _poYmd(o.at)`,`title="'+_poA((x.dsOrders||[]).filter(function(o){ return o.v!=='cdc'; }).map(function(o){ return _poYmd(o.at)`);
rep(`">대성 발주 '+ds+'</span>':'')+'</td>'`,`">대성 발주 '+ds+'</span>':'')+(_cn?' <span class="po-chip" style="color:#6d28d9;background:#f5f3ff;border:1px solid #ddd6fe" title="'+_poA((x.dsOrders||[]).filter(function(o){ return o.v==='cdc'; }).map(function(o){ return _poYmd(o.at)+' '+(o.no||'')+' '+(o.n||0)+'품목'; }).join('\\n'))+'">CDC 발주 '+_cn+'</span>':'')+'</td>'`);
rep(`<th style="width:12%">대성 발주</th>`,`<th style="width:12%">발주</th>`);
rep(`<div class="po-sh">최근 대성 발주</div>`,`<div class="po-sh">최근 발주</div>`);
rep(`<th style="width:96px">날짜</th><th>대성 주문번호</th>`,`<th style="width:96px">날짜</th><th style="width:70px">발주처</th><th>주문번호</th>`);
rep(`<th style="width:130px">대리점가 합계</th><th style="width:70px">배송</th>`,`<th style="width:130px">합계</th><th style="width:70px">배송</th>`);
rep(`'</td><td style="font-weight:700;color:#c2410c">'+esc(o.no||'')+'</td><td>'+esc(h.q.vname||'')`,`'</td><td class="c">'+_poVName(o.v)+'</td><td style="font-weight:700;color:'+(o.v==='cdc'?'#6d28d9':'#c2410c')+'">'+esc(o.no||'')+'</td><td>'+esc(h.q.vname||'')`);
rep(`h:'<b style="color:#c2410c">대성 발주</b> '+esc(o.no||'')`,`h:'<b style="color:'+(o.v==='cdc'?'#6d28d9':'#c2410c')+'">'+_poVName(o.v)+' 발주</b> '+esc(o.no||'')`);
rep(`<b style="font-size:13px;color:#c2410c">대성산업 발주</b> · WMIS · SMC · 저장하면 바로 접수</span>'`,`<b style="font-size:13px;color:#c2410c">대성산업 발주</b> · WMIS · SMC · <b style="font-size:13px;color:#6d28d9">CDC 발주</b> · 저장하면 바로 접수</span>'`);
rep(`onclick="dsOpenCfg()">대성 설정</button>':'')+'</div>';\n    var sec1=`,`onclick="dsOpenCfg()">대성 설정</button><button class="btn po-tbtn" onclick="cdcOpenCfg()">CDC 설정</button>':'')+'</div>';\n    var sec1=`);
// CDC 서버 호출: '확실히 안 들어감' 과 '모름' 을 구분
rep(`if(!j || (r.status===404 && j.error==='not found')) throw new Error('서버가 옛 버전입니다 — Cloudflare 의 메일 Worker(chjk-mail) 코드를 저장소 mail/worker.js(v7)로 바꿔 주세요');\n    if(!j.ok) throw new Error(j.error||('HTTP '+r.status));`,
`if((!j&&r.status===404) || (j&&r.status===404&&j.error==='not found')){ var e4=new Error('서버가 옛 버전입니다 — Cloudflare 의 메일 Worker(chjk-mail) 코드를 저장소 mail/worker.js(v9)로 바꿔 주세요'); e4.sure=true; throw e4; }\n    if(!j) throw new Error('서버 응답 이상 (HTTP '+r.status+')');\n    if(!j.ok){ var e5=new Error(j.error||('HTTP '+r.status)); e5.sure=!j.unknown; throw e5; }   // r352: sure = 주문이 들어가지 않은 것이 확실함`);
rep(`조회만 하고 주문은 넣지 않습니다.</div>'`,`주문은 [대성 발주] 화면에서 [CDC에 발주]를 누르고 확인해야만 들어갑니다.</div>'`);
fs.writeFileSync(OUT,s); console.log('ok');
