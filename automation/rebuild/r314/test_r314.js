// r314 테스트 — 견적 작성 표에 브랜드·매입처 표시가 없다(12-05 이전 모습)
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r314.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1700,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; _guardW=function(){return true;}; _qLeaveGuard=function(){return false;}; switchPage('estimate'); quoteVendors=[{id:'v1',name:'대국산기'}]; _qCurId='v1'; 1`);
  await pg.waitForTimeout(300);
  await T(`_qPriceIdx={}; _qPriceIdx[_qNorm('TKa-60')]={spec:'TKa-60',maker:'YOKOTA',src:'청호산업',e:5096000,buy:5096000}; _qPriceIdx[_qNorm('SY5120-5LZD-01')]={spec:'SY5120-5LZD-01',maker:'SMC',e:38810,isSMC:true,hasSmcPrice:true}; _qAllIdx={}; _qAllReady=true;
    _qRows=[{spec:'ZZ-1',name:'원장품',info:{maker:'FESTO',src:'한국상사',link:'https://x.test'}}];
    _qCart=[{vid:'v1',vname:'대국산기',spec:'TKa-60',name:'SYSTEM WRENCHES',qty:1,e:5096000,buy:5096000,sell:6000000},{vid:'v1',vname:'대국산기',spec:'SY5120-5LZD-01',name:'밸브',qty:1,sell:100},{vid:'v1',vname:'대국산기',spec:'ZZ-1',name:'원장품',qty:1,sell:100},{vid:'v1',vname:'대국산기',spec:'NB-1',name:'직접입력했던 줄',qty:1,sell:100,mk:'PISCO'},{vid:'v1',vname:'대국산기',spec:'',name:'',qty:1}]; renderQCart(); 1`); await pg.waitForTimeout(300);
  const g=await pg.evaluate(()=>{ const t=document.querySelector('#qCart table.qcart-tbl'); const trs=[...t.querySelectorAll('tbody tr')]; return {bd:t.querySelectorAll('.q-bd').length, src:t.querySelectorAll('.q-src').length, add:t.querySelectorAll('.q-bd-add').length, w:Math.round(trs[0].children[1].getBoundingClientRect().width), cells:trs.slice(0,5).map(tr=>tr.children[1].textContent.trim()), info:trs.map(tr=>!!tr.querySelector('button[onclick^="qShowInfoSpec"]')), txt:t.innerText}; });
  ok(g.bd===0 && g.src===0 && g.add===0, '브랜드 칩 · 매입처 글씨 · ＋브랜드 버튼이 표에 없음');
  ok(!/YOKOTA|청호산업|FESTO|한국상사|PISCO|SMC/.test(g.cells.join(' ')), 'ℹ️ 칸에 브랜드·매입처 글자가 없음: '+JSON.stringify(g.cells));
  ok(g.w<=30, 'ℹ️ 칸 폭이 예전(26px)으로 돌아옴: '+g.w+'px');
  ok(g.info[2]===true && g.info[0]===false, '원장 추가정보가 있는 줄의 ℹ️ 버튼은 그대로(누르면 브랜드·구매처 창)');
  await pg.click('#qCart table.qcart-tbl tbody tr:nth-child(3) button[onclick^="qShowInfoSpec"]'); await pg.waitForTimeout(200);
  ok(/FESTO/.test(await pg.evaluate(()=>document.body.innerText)), 'ℹ️ 를 누르면 추가정보 창에서 브랜드를 볼 수 있음(12-05 이전과 같음)');
  ok(await pg.evaluate(()=>document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[0].querySelectorAll('input.qc-in').length)===10, '입력 칸 수 그대로');
  ok(await T(`_qCart[3].mk`)==='PISCO', '줄에 저장돼 있던 직접 입력 값은 지우지 않음(표시만 끔)');
  ok(await T(`_qResolveMatches(_qNorm('tka 60'), _qNormH('tka 60')).map(function(v){return v.r.spec;}).join(',')`)==='TKa-60', '규격 검색 보정(띄어쓰기)은 그대로');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  await pg.evaluate(()=>{ ['infoOverlay'].forEach(i=>{ const o=document.getElementById(i); if(o) o.style.display='none'; }); document.querySelectorAll('[id$="Overlay"]').forEach(o=>{ if(getComputedStyle(o).position==='fixed') o.style.display='none'; }); });
  await pg.screenshot({path:path.join(path.dirname(file),'s314.png'), clip:{x:0,y:150,width:1000,height:330}});
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
