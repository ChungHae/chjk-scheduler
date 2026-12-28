// r346 테스트 — 매입처 카드의 전화·메일 링크를 눌러도 요약 팝업. 사용: node test_r345.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r346.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch();
  for(const W of [1600,390]){
  const pg=await br.newPage({viewport:{width:W,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  await pg.evaluate(()=>window.__T(`_authUser={id:'kjs',name:'김재성',role:'admin'};
    purchaseVendors.length=0; purchaseVendors.push({id:'pvA',brand:'SMC',region:'서울',distributor:'대성산업',email:'ds@x.kr',fax:'02-111-2222',address:'서울 구로구',homepage:'www.ds.kr',keywords:'공압 밸브',memo:'월말 마감',contacts:[{role:'과장',name:'전승철',phone:'010-1234-5678',email:'jsc@x.kr'}]},{id:'pvB',brand:'SMC',region:'화성',distributor:'빈업체'});
    pvInq.length=0; pvInq.push({id:'q1',no:'IQ-1',at:Date.now()-86400000,brand:'SMC',vendors:['대성산업'],items:[{spec:'V111-5LZ',qty:10}],status:'wait'},{id:'q2',no:'IQ-2',at:Date.now(),brand:'SMC',vendors:['대성산업'],items:[{spec:'A',qty:1},{spec:'B',qty:2},{spec:'C',qty:1},{spec:'D',qty:1}],status:'reply'},{id:'q3',no:'IQ-3',at:Date.now(),brand:'SMC',vendors:['다른곳'],items:[],status:'wait'});
    switchPage('purchase'); 1`));
  await pg.waitForTimeout(400);
  let mailOpened=false; await pg.exposeFunction('__mail',()=>{ mailOpened=true; });
  await pg.evaluate(()=>window.__T(`var _o=pvInqOpen; pvInqOpen=function(o){ window.__mail(); }; window.pvInqOpen=pvInqOpen; 1`));
  await pg.locator('.pv-card').first().click({position:{x:20,y:30}});
  await pg.waitForTimeout(300); await pg.evaluate(()=>{ window.__keep=1; }); await pg.waitForTimeout(300);
  const vis=await pg.evaluate(()=>{ const o=document.getElementById('pvInfoOverlay'); return o&&getComputedStyle(o).display; });
  ok(vis==='flex',W+': 카드 클릭 → 요약 팝업 열림 (메일 창 아님) '+vis);
  ok(!mailOpened,W+': 바로 메일 창이 뜨지 않음');
  const t=await pg.evaluate(()=>document.querySelector('#pvInfoOverlay .pvf').innerText);
  ok(/SMC/.test(t)&&/대성산업/.test(t)&&/전승철/.test(t)&&/010-1234-5678/.test(t)&&/02-111-2222/.test(t)&&/서울 구로구/.test(t)&&/공압 밸브/.test(t)&&/월말 마감/.test(t),W+': 담당자·FAX·주소·취급 품목·메모 표시');
  ok(/품번 문의 이력\s*2건/.test(t)&&/IQ-1/.test(t)&&/IQ-2/.test(t)&&!/IQ-3/.test(t)&&/외 1/.test(t)&&/회신 받음/.test(t),W+': 이 업체 문의 이력만 (2건)');
  ok(await pg.evaluate(()=>getComputedStyle(document.querySelector('#pvInfoOverlay .pvf')).borderRadius)==='0px',W+': 각진 모서리');
  const ow=await pg.evaluate(()=>{ const b=document.querySelector('#pvInfoOverlay .pvf'); return b.scrollWidth<=b.clientWidth+1; });
  ok(ow,W+': 가로로 넘치지 않음');
  await pg.locator('#pvInfoOverlay .pvf-ft .btn', {hasText:'문의 메일 쓰기'}).click(); await pg.waitForTimeout(200);
  ok(mailOpened && await pg.evaluate(()=>document.getElementById('pvInfoOverlay').style.display)==='none',W+': [문의 메일 쓰기] → 팝업 닫고 메일 창');
  // r346: 전화·메일 링크
  await pg.evaluate(()=>{ document.getElementById('pvInfoOverlay').style.display='none'; window.__nav=0; window.addEventListener('beforeunload',()=>{window.__nav++;}); });
  for(const sel of ['a[href^="tel:"]','a[href^="mailto:"]']){
    const a=pg.locator('.pv-card').first().locator(sel).first(); const n=await a.count();
    if(!n){ ok(false,W+': 카드에 '+sel+' 없음'); continue; }
    const prevented=await a.evaluate(el=>{ const ev=new MouseEvent('click',{bubbles:true,cancelable:true}); el.dispatchEvent(ev); return ev.defaultPrevented; });
    const vis2=await pg.evaluate(()=>getComputedStyle(document.getElementById('pvInfoOverlay')).display);
    ok(prevented&&vis2==='flex',W+': 카드의 '+sel.slice(9,-2)+' 링크 → 이동 안 하고 요약 팝업');
    await pg.evaluate(()=>{ document.getElementById('pvInfoOverlay').style.display='none'; });
  }
  await pg.locator('.pv-card').nth(1).click({position:{x:20,y:20}}); await pg.waitForTimeout(200);
  const t2=await pg.evaluate(()=>document.querySelector('#pvInfoOverlay .pvf').innerText);
  ok(/기록된 정보가 없습니다/.test(t2)&&/아직 보낸 품번 문의가 없습니다/.test(t2),W+': 정보 없는 업체 안내');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
  ok(await pg.evaluate(()=>document.getElementById('pvInfoOverlay').style.display)==='none',W+': Esc 로 닫힘');
  await pg.locator('.pv-card').first().locator('button[title="수정"]').click(); await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>document.getElementById('pvInfoOverlay').style.display)==='none',W+': 카드의 수정 버튼은 그대로 (팝업 안 뜸)');
  ok(!errs.length,W+': 페이지 오류 없음 '+errs.slice(0,2).join(' | '));
  if(W===1600){ await pg.keyboard.press('Escape'); await pg.evaluate(()=>{ document.querySelectorAll('.modal-overlay,.modal').forEach(m=>m.style.display='none'); pvInfoOpen('pvA'); }); await pg.waitForTimeout(200); await pg.screenshot({path:'/home/user/shot/r346.png'}); }
  await pg.close(); }
  console.log(`\n[r346] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
