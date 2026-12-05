// r306 테스트 — 브랜드 칩이 칸 안에 들어가고 옆 칸(일회성 체크)을 덮지 않는다
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r306.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1700,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  await pg.evaluate(()=>window.__T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; _qLeaveGuard=function(){return false;}; switchPage('estimate'); quoteVendors=[{id:'v1',name:'대국산기'}]; _qCurId='v1';
    _qPriceIdx={}; _qPriceIdx[_qNorm('TKa-60')]={spec:'TKa-60',maker:'청호산업',e:5096000,buy:5096000}; _qPriceIdx[_qNorm('AB-1')]={spec:'AB-1',maker:'NITTA MOORE 닛다무어',e:10,buy:5}; _qPriceIdx[_qNorm('SY5120-5LZD-01')]={spec:'SY5120-5LZD-01',maker:'SMC',e:38810,isSMC:true,hasSmcPrice:true};
    _qRows=[]; _qCart=[{vid:'v1',vname:'대국산기',spec:'TKa-60',name:'SYSTEM WRENCHES',qty:1,e:5096000,buy:5096000},{vid:'v1',vname:'대국산기',spec:'AB-1',name:'x',qty:1},{vid:'v1',vname:'대국산기',spec:'SY5120-5LZD-01',name:'밸브',qty:1},{vid:'v1',vname:'대국산기',spec:'',name:'',qty:1}]; renderQCart(); 'ok'`)); await pg.waitForTimeout(300);
  const g=await pg.evaluate(()=>[...document.querySelectorAll('#qCart table.qcart-tbl tbody tr')].slice(0,3).map(tr=>{ const b=tr.querySelector('.q-bd'); const td=b.closest('td'); const nx=td.nextElementSibling; const cb=nx.querySelector('input'); const R=e=>e.getBoundingClientRect(); return {t:b.textContent, bl:R(b).left, br:R(b).right, tl:R(td).left, tr:R(td).right, cl:cb?R(cb).left:R(nx).left, full:b.scrollWidth<=b.clientWidth}; }));
  ok(g.every(x=>x.bl>=x.tl-0.5 && x.br<=x.tr+0.5), '칩이 자기 칸 안에 있음 '+JSON.stringify(g.map(x=>[Math.round(x.br-x.bl),Math.round(x.tr-x.tl)])));
  ok(g.every(x=>x.br<=x.cl), '칩이 일회성 체크칸을 덮지 않음');
  ok(g[0].full && g[0].t==='청호산업', '"청호산업" 은 잘리지 않고 다 보임');
  ok(!g[1].full, '긴 브랜드명은 … 으로 줄임(전체 이름은 마우스 올리면)');
  ok(await pg.evaluate(()=>document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[0].querySelectorAll('input.qc-in').length)===10, '입력 칸 수 그대로');
  // 가격표 조회: 다른 메이커 안내
  await pg.evaluate(()=>window.__T(`priceMakers=[{id:'p1',name:'SMC',count:1},{id:'p2',name:'청호산업',count:1}]; _priceBlobCache['p1']=[{spec:'SY5120-5LZD-01',ega:38810}]; _priceBlobCache['p2']=[{spec:'TKa-60',ega:5096000,buy:5096000}]; _fbDbUrl='x'; _priceMakerId='p1'; _priceLoadedId=null; switchPage('estimate'); qSetSubTab('price'); renderPricePage(); 1`)); await pg.waitForTimeout(400);
  await pg.evaluate(()=>{ window.__T("_qPriceIdx={}; _qPriceIdx[_qNorm('TKa-60')]={spec:'TKa-60',maker:'청호산업',e:5096000,buy:5096000}; 1"); const i=document.getElementById('priceSpec'); i.value='tka 60'; window.__T('priceSearch()'); }); await pg.waitForTimeout(200);
  let pt=await pg.evaluate(()=>document.getElementById('priceResult').innerText);
  ok(/일치하는 규격이 없습니다/.test(pt) && /청호산업 1건 \(TKa-60\) 보기/.test(pt), 'SMC 를 고른 채 "tka 60" → 청호산업 가격표에 있다고 안내');
  await pg.evaluate(()=>document.querySelector('#priceResult button[onclick^="priceJumpMaker"]').click()); await pg.waitForTimeout(400);
  pt=await pg.evaluate(()=>document.getElementById('priceResult').innerText);
  ok(/TKa-60/.test(pt) && /5,096,000/.test(pt) && await pg.evaluate(()=>document.getElementById('priceSpec').value)==='tka 60' && await pg.evaluate(()=>document.getElementById('priceMakerSel').value)==='p2', '누르면 그 메이커로 넘어가 결과 표시(검색어 유지, 대소문자·띄어쓰기 무관)');
  await pg.evaluate(()=>window.__T(`_qAllIdx={}; _qAllReady=true; _qRows=[]; 1`));
  ok(await pg.evaluate(()=>window.__T(`_qResolveMatches(_qNorm('tka 60'), _qNormH('tka 60')).map(function(v){return v.r.spec;}).join(',')`))==='TKa-60', '견적 규격칸: "tka 60" → TKa-60');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  await pg.screenshot({path:path.join(path.dirname(file),'s.png'), clip:{x:0,y:150,width:900,height:330}});
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
