// r372 테스트 — 대성: 하위 카테고리 '발주 현황' + [대성 설정](관리자만). 사용: node test_r372.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), SH=process.argv[3]; let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r372.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[];
  for(const W of [1600,390]){
    const pg=await br.newPage({viewport:{width:W,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
    await pg.route(/^https?:\/\//, r=>r.abort());
    await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
    const T=c=>pg.evaluate(c2=>window.__T(c2),c);
    await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _dsoLoad=async function(){ _dso.data={upd:Date.now(),orders:{}}; }; _dsoSync=function(){}; switchPage('dsstatus'); 1`); await pg.waitForTimeout(400);
    const sub=await pg.evaluate(()=>[...document.querySelectorAll('#pageDsStatus .cdc-subnav .sub-tab')].map(b=>(b.classList.contains('active')?'*':'')+b.textContent.trim()).join(','));
    ok(sub==='*발주 현황',W+': 하위 카테고리 줄 '+sub);
    const same=await pg.evaluate(()=>{ const a=getComputedStyle(document.querySelector('#pageDsStatus .cdc-subnav .sub-tab')); return a.fontSize+' '+a.padding; });
    ok(same==='12px 4px 11px',W+': CDC 하위 카테고리와 같은 글자·여백 '+same);
    ok(await pg.evaluate(()=>[...document.querySelectorAll('#pageDsStatus button')].some(b=>b.textContent.trim()==='대성 설정')),W+': 관리자에게 [대성 설정]');
    const ov=await pg.evaluate(()=>{ const n=document.querySelector('#pageDsStatus .cdc-subnav').getBoundingClientRect(), t=document.querySelector('#pageDsStatus .po-toolbar').getBoundingClientRect(); return t.top>=n.bottom-1; });
    ok(ov,W+': 툴바가 하위 카테고리 줄을 덮지 않음');
    ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),W+': 옆으로 넘치지 않음');
    if(SH) await pg.screenshot({path:path.join(SH,'r372_'+W+'.png')});
    await T(`_authUser={id:'x',name:'직원',role:'staff'}; renderDsStatusPage(); 1`); await pg.waitForTimeout(300);
    ok(!(await pg.evaluate(()=>[...document.querySelectorAll('#pageDsStatus button')].some(b=>b.textContent.trim()==='대성 설정'))),W+': 직원에게는 [대성 설정] 없음');
    await pg.close();
  }
  ok(errs.length===0,'페이지 오류 없음 '+errs.join(' / '));
  await br.close(); fs.unlinkSync(tmp);
  console.log(`\n[r372] ${pass}/${pass+fail}`); process.exit(fail?1:0);
})();
