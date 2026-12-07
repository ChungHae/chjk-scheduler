// r309 테스트 — 견적 작성 표에서 브랜드 직접 입력
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r309.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1700,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  const promptOk=async(v)=>{ await pg.waitForTimeout(150); await pg.evaluate(v=>{ const ov=document.getElementById('promptOverlay'); const i=ov.querySelector('input,textarea'); i.value=v; document.getElementById('promptOk').click(); }, v); await pg.waitForTimeout(200); };
  const confirmBtn=async(last)=>{ await pg.waitForTimeout(150); await pg.evaluate(last=>{ const ov=document.getElementById('confirmOverlay'); const bs=[...ov.querySelectorAll('button')]; (last?bs[bs.length-1]:bs[bs.length-2]).click(); }, last); await pg.waitForTimeout(200); };
  const row=i=>pg.evaluate(i=>{ const tr=document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[i]; const b=tr.querySelector('.q-bd'), a=tr.querySelector('.q-bd-add'), td=(b||a||tr.children[1]).closest('td'); const R=e=>e.getBoundingClientRect(); const el=b||a; return {bd:b?b.textContent:'', add:!!a, info:!!tr.querySelector('button[onclick^="qShowInfoSpec"]'), inside:!el||(R(el).left>=R(td).left-0.5&&R(el).right<=R(td).right+0.5)}; }, i);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; _guardW=function(){return true;}; _qLeaveGuard=function(){return false;}; switchPage('estimate'); quoteVendors=[{id:'v1',name:'대국산기'}]; _qCurId='v1'; 1`);
  await pg.waitForTimeout(300);
  await T(`_qPriceIdx={}; _qPriceIdx[_qNorm('TKa-60')]={spec:'TKa-60',maker:'YOKOTA',src:'청호산업',e:5096000,buy:5096000}; _qAllIdx={}; _qAllReady=true;
    _qRows=[{spec:'ZZ-1',name:'원장품',info:{maker:'FESTO',link:'https://x.test'}}];
    _qCart=[{vid:'v1',vname:'대국산기',spec:'NB-1',name:'모름1',qty:1,buy:100,sell:120},{vid:'v1',vname:'대국산기',spec:'NB-2',name:'모름2',qty:1,buy:100,sell:120},{vid:'v1',vname:'대국산기',spec:'TKa-60',name:'SYSTEM WRENCHES',qty:1,e:5096000,buy:5096000,sell:6000000},{vid:'v1',vname:'대국산기',spec:'ZZ-1',name:'원장품',qty:1,sell:100},{vid:'v1',vname:'대국산기',spec:'',name:'',qty:1}]; renderQCart(); 1`); await pg.waitForTimeout(300);
  let r=await row(0); ok(r.bd==='' && r.add && r.inside, '브랜드를 모르는 줄: [＋브랜드] 가 칸 안에 보임');
  r=await row(4); ok(!r.add && r.bd==='', '빈 줄에는 없음');
  await pg.click('#qCart table.qcart-tbl tbody tr:nth-child(1) .q-bd-add'); await promptOk('PISCO');
  ok(await T(`_qCart[0].mk`)==='PISCO', '입력하면 줄에 저장(c.mk)');
  ok(/브랜드가 비어 있는 다른/.test(await pg.evaluate(()=>{ const o=document.getElementById('confirmOverlay'); return o&&getComputedStyle(o).display!=='none'?o.innerText:''; })), '브랜드가 빈 다른 줄에도 넣을지 묻는다');
  await confirmBtn(true);
  r=await row(0); const r1=await row(1); ok(r.bd==='PISCO' && r1.bd==='PISCO', '[모두 넣기] → 빈 줄(NB-2)에도 PISCO');
  r=await row(2); ok(r.bd==='YOKOTA', '가격표 브랜드가 있는 줄은 그대로(YOKOTA)');
  r=await row(3); ok(r.bd==='FESTO' && r.info, '원장 브랜드가 있는 줄도 그대로(FESTO) · ℹ️ 유지');
  // 자동 브랜드를 직접 바꾸기 / 되돌리기
  await pg.click('#qCart table.qcart-tbl tbody tr:nth-child(3) .q-bd');
  ok(await pg.evaluate(()=>document.querySelector('#promptOverlay input, #promptOverlay textarea').value)==='YOKOTA', '칩을 누르면 현재 브랜드가 채워진 입력창');
  await promptOk('URYU'); r=await row(2); ok(r.bd==='URYU' && r.inside, '자동 브랜드를 직접 입력으로 덮어씀');
  await pg.click('#qCart table.qcart-tbl tbody tr:nth-child(3) .q-bd'); await promptOk('');
  r=await row(2); ok(r.bd==='YOKOTA' && await T(`_qCart[2].mk===undefined`), '비우고 저장하면 자동으로 복귀');
  // 저장 시 원장에 남는다
  await T(`_fbDbUrl='x'; _qBlobPut=async function(){}; saveAll=function(){}; _qFlushLedgerFromCart().then(function(){ window.__fl=1; }); 1`); await pg.waitForTimeout(300);
  ok(await T(`(function(){ var a=_qRows.find(function(x){return x.spec==='NB-1';}); return a&&a.info&&a.info.maker; })()`)==='PISCO', '견적 저장 시 원장 추가정보(브랜드)에도 기록');
  ok(await T(`_qRows.find(function(x){return x.spec==='ZZ-1';}).info.maker`)==='FESTO' && await T(`_qRows.find(function(x){return x.spec==='ZZ-1';}).info.link`)==='https://x.test', '직접 입력하지 않은 줄의 원장 정보는 건드리지 않음');
  // 규격이 바뀌면 직접 입력 브랜드 삭제
  await T(`_qCart[1].mk='PISCO'; renderQCart(); 1`); await pg.waitForTimeout(100);
  await pg.evaluate(()=>{ const el=document.querySelectorAll('[data-mf="spec"]')[1]; el.focus(); el.value='OTHER-9'; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }); await pg.waitForTimeout(300);
  await pg.evaluate(()=>{ const o=document.getElementById('infoOverlay'); if(o) o.style.display='none'; });
  ok(await T(`_qCart[1].mk===undefined`), '규격을 바꾸면 직접 입력한 브랜드는 지워짐');
  // 출력물에는 브랜드 없음(기존과 동일)
  await T(`window.__ph=''; _qPrintDoc=function(h){ window.__ph=h; }; _qPersistQuote=async function(){}; _qQuoteNo='T-1'; qExportPdf(true); 1`); await pg.waitForTimeout(1200);
  const html=await T(`window.__ph`); ok(html.length>500 && !/PISCO/.test(html), '발행 견적서에는 브랜드가 나오지 않음(기존과 동일)');
  ok(await pg.evaluate(()=>document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[0].querySelectorAll('input.qc-in').length)===10, '입력 칸 수 그대로');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  await pg.screenshot({path:path.join(path.dirname(file),'s.png'), clip:{x:0,y:150,width:900,height:330}});
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
