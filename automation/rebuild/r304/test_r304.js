// r304 테스트 — 견적 작성 표의 브랜드 칩
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]||'/home/claude/d304/index.html');
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r304.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1700,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; _qLeaveGuard=function(){return false;}; switchPage('estimate'); quoteVendors=[{id:'v1',name:'대국산기'}]; _qCurId='v1';
    _qPriceIdx={}; _qPriceIdx[_qNorm('TKa-60')]={spec:'TKa-60',maker:'청호산업',e:5096000,buy:5096000}; _qPriceIdx[_qNorm('SY5120-5LZD-01')]={spec:'SY5120-5LZD-01',maker:'SMC',e:38810,isSMC:true,hasSmcPrice:true};
    _qRows=[{spec:'ZZ-1',name:'원장품',info:{maker:'FESTO',link:'https://x.test'}}];
    _qCart=[{vid:'v1',vname:'대국산기',spec:'TKa-60',name:'SYSTEM WRENCHES',qty:1,e:5096000,buy:5096000,sell:null},{vid:'v1',vname:'대국산기',spec:'SY5120-5LZD-01',name:'밸브',qty:1,e:38810},{vid:'v1',vname:'대국산기',spec:'ZZ-1',name:'원장품',qty:1},{vid:'v1',vname:'대국산기',spec:'NOBRAND-9',name:'모름',qty:1},{vid:'v1',vname:'대국산기',spec:'',name:'',qty:1}]; renderQCart(); 'ok'`); await pg.waitForTimeout(300);
  const row=i=>pg.evaluate(i=>{ const tr=document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[i]; const b=tr.querySelector('.q-bd'); return {bd:b?b.textContent:'', bg:b?b.style.background:'', info:!!tr.querySelector('button[onclick^="qShowInfoSpec"]')}; }, i);
  let r=await row(0); ok(r.bd==='청호산업', '가격표에서 온 품번 → 가격표 메이커명: '+r.bd);
  r=await row(1); ok(r.bd==='SMC' && /27, 58, 107/.test(r.bg), 'SMC 품번 → SMC(남색)');
  r=await row(2); ok(r.bd==='FESTO' && r.info, '원장 추가정보의 메이커가 우선, ℹ️ 버튼도 그대로');
  r=await row(3); ok(r.bd==='' , '브랜드를 모르는 품번은 칩 없음');
  r=await row(4); ok(r.bd==='' , '빈 줄은 칩 없음');
  ok(await pg.evaluate(()=>document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[0].querySelectorAll('input.qc-in').length)===10, '입력 칸 수 그대로(격자 이동·복사 영향 없음)');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
