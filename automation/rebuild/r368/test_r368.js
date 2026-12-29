// r368 테스트 — CDC 품번 설명·견적 불러와 발주. 사용: node test_r368.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), SH=process.argv[3]; let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r368.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(), pg=await br.newPage({viewport:{width:1600,height:900},deviceScaleFactor:2}), errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//,r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(x=>window.__T(x),c), S=p=>T(`(function(){ var d=document.createElement('div'); d.innerHTML=_cdcSpecHtml(${JSON.stringify(p)}).replace('<br>',' | '); return d.textContent; })()`);
  const E={ 'MPC 0601N-W':['나사 R1/8 | 흰색 · 니켈 도금 · 황동 (슬리브 나일론 PA66)$'], 'MPC 0601(RED)':['\\| 빨강 · 황동'], 'MPL 0801N':['튜브 φ8 · 나사 R1/8 \\| 검정\\(파란 슬리브\\) / 연회색 · 니켈 도금 · 황동 \\+ 나일론','⚠ 같은 품번에','-W가 붙은'],
    'PC 0601C(IV)':['소형 \\| 아이보리 · 황동 니켈 도금'], 'PU 0850(100M/TRANS BLUE)':['외경 8 × 내경 5mm · 100m 롤 \\| 투명 파랑 · 폴리우레탄$'], 'PU 0850':['폴리우레탄⚠ 품번에 색 코드'], 'PU 1612(100M/BLACK)':['외경 16 × 내경 12mm'], 'PA 0640(100M/NATURAL)':['내추럴\\(무색\\) · 나일론$'],
    'UC 0850-10(YELLOW)':['길이 표기 10 \\| 노랑 · 폴리우레탄$'], 'NSC 06G01':['튜브 φ6 · 나사 G1/8 \\| 검정 몸통·파란 슬리브 · 황동 \\+ PBT'], 'MSC 06G01':['연회색 / 검정','⚠'], 'PUC 06N(BK)':['튜브 φ6 \\| 검정 · 수지 몸통$'], 'PC 1/4-N1':['튜브 1/4" · 나사 NPT1/8'], 'PL45 06-01':['나사 R1/8'] };
  for(const p in E){ const g=await S(p); ok(E[p].every(x=>x.includes('|')&&!x.includes('\\|')?g.includes(x.replace(/\$$/,'')):new RegExp(x).test(g)),p+' → '+g); }
  ok(/튜브 φ6 ↔ φ4 \|/.test(await S('PG 0604')),'이경은 나사로 읽지 않음 '+await S('PG 0604')); ok(await S('ZZZ-1')==='','모르는 품번은 비움');
  const parts=fs.existsSync('/mnt/project-files/knowledge/parts/cdc_catalog_parts.tsv')?fs.readFileSync('/mnt/project-files/knowledge/parts/cdc_catalog_parts.tsv','utf8').split('\n').slice(1).map(x=>x.split('\t')[0]).filter(Boolean):[];
  if(parts.length){ const r=await T(`(function(P){ var a={n:0,sz:0,m:0,no:{}}; P.forEach(function(p){ var o=_cdcSpec(p); if(!o) return; a.n++; if(o.size.length) a.sz++; else { var k=p.replace(/[\\s\\d].*/,''); a.no[k]=(a.no[k]||0)+1; } if(o.mat) a.m++; }); return a; })(${JSON.stringify(parts)})`); console.log('    카탈로그',parts.length,'설명',r.n,'크기',r.sz,'재질',r.m,JSON.stringify(r.no)); ok(r.n>parts.length*0.95,'카탈로그 품번 대부분 설명'); }
  await T(`_authUser={id:'k',name:'김재성',role:'admin'}; saveAll=function(){}; _qPriceIdx={}; _dsCall=async function(p,b){ return {ok:true,ver:4,items:[]}; }; _cdcConn=async function(){ return {}; }; _cdcSGet=async function(){ return null; };
    _cdcCall=async function(p,b){ if(p==='/items') return {items:b.pns.map(function(x){ return x==='MPL 0801X'?{pn:x,found:false}:{pn:x,found:true,name:x,code:'C1',price:500,stock:90,box:10}; })}; return {items:[{name:'MPL 0801N',code:'C',price:1,stock:1,box:1},{name:'MPL 0801N-W',code:'C',price:1,stock:1,box:1}]}; };
    _qsBlobGet=async function(){ return [{spec:'SY1',qty:1,mk:'SMC'},{spec:'MPC 0601N-W',qty:10,mk:'CDC',buy:600,sell:900},{spec:'PU 0850(100M/BLUE)',qty:1,mk:'CDC'},{spec:'MPL 0801X',qty:1,mk:'CDC'}]; }; quoteSaved=[{id:'q1',title:'Q-1',vname:'A',savedAt:Date.now()}]; switchPage('cdc'); cdcTab('stock'); 1`);
  await pg.evaluate(()=>[...document.querySelectorAll('#pageCdc button')].find(b=>b.textContent.trim()==='견적 불러와 발주').click()); await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>{ const o=document.getElementById('pageOrder'); return !!o&&o.offsetParent!==null; }),'발주 화면으로 이동');
  await T(`poLoadQuote('q1')`); await pg.waitForTimeout(700); ok(await T(`_ds.vt`)==='cdc','CDC 탭으로 바로'); const tx=await pg.evaluate(()=>document.getElementById('pageOrder').innerText);
  ok(/흰색 · 니켈 도금/.test(tx)&&/외경 8 × 내경 5mm/.test(tx),'발주 표에 설명'); ok(/MPL 0801N-W \(흰색·니켈 도금\)/.test(tx),'비슷한 품번에 색상 표시'); if(SH) await pg.screenshot({path:path.join(SH,'r368_order.png')});
  await T(`_poNew(); 1`); await T(`poLoadQuote('q1')`); await pg.waitForTimeout(400); ok(await T(`_ds.vt`)==='ds','평소에는 첫 발주처부터');
  await T(`_cdc.items=[{name:'MPC 0601(RED)',code:'C',price:1,stock:1,box:1}]; switchPage('cdc'); cdcTab('stock'); 1`); ok(/빨강/.test(await pg.evaluate(()=>document.getElementById('cdcBody').innerText)),'가격·재고 표에도 설명');
  ok(await T(`(function(){ var a; window.XLSX={utils:{aoa_to_sheet:function(x){ a=x; return {}; },book_new:function(){ return {}; },book_append_sheet:function(){}},writeFile:function(){}}; cdcExcel(); return a[1][0]; })()`)==='MPC 0601(RED)','엑셀에는 품번만');
  ok(!errs.length,'페이지 오류 없음 '+errs.join('|')); console.log(`\n[r368] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
