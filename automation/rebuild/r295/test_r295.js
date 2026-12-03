// r295 테스트 — 견적 표: 다시 누르면 부분 수정 · 붙여넣기 중 확인창 없음 · DC/구매가/마진율 복사·붙여넣기
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]||'/home/claude/d295/index.html');
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r295.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const ctx=await br.newContext({viewport:{width:1700,height:900},permissions:['clipboard-read','clipboard-write']}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  const reset=async()=>{ await pg.evaluate(()=>{ document.querySelectorAll('#infoOverlay,#confirmOverlay').forEach(e=>e.style.display='none'); if(document.activeElement) document.activeElement.blur(); }); await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; _qLeaveGuard=function(){return false;}; switchPage('estimate'); quoteVendors=[{id:'v1',name:'대국산기'}]; _qCurId='v1'; _qCart=[]; for(var i=0;i<8;i++) _qCart.push({vid:'v1',vname:'대국산기',spec:'SY5120-5LZD-0'+i,name:'솔레노이드 밸브 '+i,qty:1,e:10000,buy:i<3?(6000+i*500):null,sell:i<3?(8000+i*500):null,eta:''}); _qgReset(); renderQCart(); 'ok'`); await pg.waitForTimeout(250); };
  const cell=(r,c)=>pg.locator('#qCart table.qcart-tbl tbody tr').nth(r).locator('input.qc-in').nth(c);
  const drag=async(r0,c0,r1,c1)=>{ const a=await cell(r0,c0).boundingBox(), b=await cell(r1,c1).boundingBox(); await pg.mouse.move(a.x+a.width/2,a.y+a.height/2); await pg.mouse.down(); await pg.mouse.move(a.x+a.width/2+3,a.y+a.height/2+3,{steps:2}); await pg.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6}); await pg.mouse.up(); await pg.waitForTimeout(120); };
  const st=()=>T(`_qCart.map(function(c){return (c.buy==null?'-':c.buy)+'/'+(c.sell==null?'-':c.sell);}).join(' ')`);
  const modal=()=>pg.evaluate(()=>['infoOverlay','confirmOverlay'].map(id=>{ const e=document.getElementById(id); return e&&getComputedStyle(e).display!=='none'?e.innerText.replace(/\s+/g,' ').slice(0,60):''; }).filter(Boolean).join(' || '));
  const dismiss=()=>pg.evaluate(()=>{ var t=[]; document.querySelectorAll('#infoOverlay,#confirmOverlay').forEach(e=>{ if(getComputedStyle(e).display!=='none'){ t.push(e.innerText.replace(/\s+/g,' ').slice(0,50)); e.style.display='none'; } }); return t.join('|'); });
  const selInfo=(r,c)=>cell(r,c).evaluate(el=>({s:el.selectionStart,e:el.selectionEnd,n:el.value.length,xed:el.dataset.xed||''}));
  await reset();
  // ① 한 번 누르면 전체 선택(엑셀식), 한 번 더 누르면 그 자리에 커서
  await cell(0,1).click(); await pg.waitForTimeout(80); let a=await selInfo(0,1);
  ok(a.s===0 && a.e===a.n, '규격 칸 첫 클릭 = 전체 선택 (바로 치면 덮어씀)');
  await cell(0,1).click(); await pg.waitForTimeout(80); a=await selInfo(0,1);
  ok(a.s===a.e && a.xed==='1', '같은 칸을 한 번 더 클릭 = 커서만 (전체 선택 풀림)');
  await pg.keyboard.press('End'); await pg.keyboard.press('Backspace'); await pg.keyboard.type('9'); await pg.keyboard.press('Tab'); await pg.waitForTimeout(250);
  ok(await T('_qCart[0].spec')==='SY5120-5LZD-09', '끝 글자만 고침: '+await T('_qCart[0].spec'));
  console.log('   (규격 수정 뒤 안내: '+(await dismiss())+')');
  await cell(1,0).click(); await cell(1,0).click(); await pg.keyboard.press('Home'); await pg.keyboard.type('SMC '); await pg.keyboard.press('Tab'); await pg.waitForTimeout(250);
  ok(await T('_qCart[1].name')==='SMC 솔레노이드 밸브 1', '품목 칸도 앞에 글자만 추가: '+await T('_qCart[1].name'));
  await dismiss();
  await cell(2,1).click(); await pg.keyboard.type('X'); await pg.keyboard.press('Tab'); await pg.waitForTimeout(250);
  ok(await T('_qCart[2].spec')==='X', '한 번만 누르고 치면 전처럼 전체 덮어쓰기');
  // ② DC율~마진율 블록 복사 → 붙여넣기
  await reset(); await drag(0,6,2,9); await pg.keyboard.press('Control+c'); await pg.waitForTimeout(200); await drag(3,6,5,9); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(500);
  ok((await st()).startsWith('6000/8000 6500/8500 7000/9000 6000/8000 6500/8500 7000/9000'), 'DC율·구매가·마진율 블록 3줄 복사 → 3줄 붙여넣기: 구매가·판매가 그대로');
  // ③ 마진율 한 칸 → 여러 칸(구매가 없는 줄 포함): 안내창 없이 있는 줄만
  await reset(); await T(`_qCart[3].buy=5000; _qCart[5].buy=5000; renderQCart(); 'ok'`); await pg.evaluate(()=>navigator.clipboard.writeText('25')); await drag(3,9,7,9); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(500);
  ok(await T('_qCart[3].sell')===6670 && await T('_qCart[5].sell')===6670 && await T('_qCart[4].sell')==null && (await modal())==='', '마진율 25% 를 5칸에: 구매가 있는 줄만 계산, 안내창 안 뜸');
  // ④ DC율 한 칸 → 여러 칸
  await reset(); await pg.evaluate(()=>navigator.clipboard.writeText('35')); await drag(3,6,7,6); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(500);
  ok(await T('_qCart.slice(3).every(function(c){return c.buy===6500;})') && (await modal())==='', 'DC율 35% 를 5칸에 → 구매가 6,500');
  // ⑤ 같은 규격 줄에 붙여넣어도 확인창 없음, 손으로 고치면 전처럼 물어봄
  await reset(); await T(`_qCart[4].spec=_qCart[3].spec; renderQCart(); 'ok'`); await pg.evaluate(()=>navigator.clipboard.writeText('5000\n5500')); await drag(3,8,4,8); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(800);
  ok(await T('_qCart[3].buy')===5000 && await T('_qCart[4].buy')===5500 && (await modal())==='', '붙여넣기 중에는 "같은 규격 가격 적용" 을 묻지 않음');
  await pg.waitForTimeout(600); await T(`qCartField(3,'buy','4000'); 'ok'`); await pg.waitForTimeout(700);
  ok(/같은 규격/.test(await modal()), '손으로 한 칸 고치면 전처럼 물어봄');
  // ⑥ 규격·품목의 특수문자
  await reset(); await dismiss();
  await T(`_qCart[0].spec='1/2" NPT x 3/8" <SUS> & \\'A\\''; _qCart[0].name='Nipple 2"'; renderQCart(); 'ok'`); await pg.waitForTimeout(200);
  ok(await cell(0,1).inputValue()==='1/2" NPT x 3/8" <SUS> & \'A\'' && await cell(0,0).inputValue()==='Nipple 2"', '규격·품목에 " < & \' 가 있어도 입력칸에 그대로: '+await cell(0,1).inputValue());
  await cell(0,2).click(); await pg.keyboard.type('5'); await pg.keyboard.press('Tab'); await pg.waitForTimeout(250); await dismiss();
  ok(await T('_qCart[0].spec')==='1/2" NPT x 3/8" <SUS> & \'A\'' && await T('_qCart[0].qty')===5, '다른 칸을 고쳐도 규격이 잘리지 않음');
  await cell(1,1).click(); await pg.keyboard.type('SS-8-T 1/2"'); await pg.keyboard.press('Tab'); await pg.waitForTimeout(300); await dismiss();
  ok(await T('_qCart[1].spec')==='SS-8-T 1/2"' && await cell(1,1).inputValue()==='SS-8-T 1/2"', '규격에 1/2" 를 쳐 넣어도 그대로 저장·표시');
  ok(await pg.evaluate(()=>document.querySelectorAll('#qCart table.qcart-tbl tbody tr').length)===8, '표 줄 수 그대로(깨진 태그 없음)');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
