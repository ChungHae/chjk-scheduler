// r303 테스트 — 견적 메일: 참조(CC) 주소 업체별 저장·자동 채움
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]||'/home/claude/d303/index.html');
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r303.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1500,height:950}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`window.__sent=[]; window.fetch=async function(u,o){ __sent.push(JSON.parse(o.body)); return {ok:true,status:200,json:async()=>({ok:true})}; };
    _authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; _qLeaveGuard=function(){return false;}; _fbDbUrl='https://x.test';
    _mailLoadCfg=async function(){ return {url:'https://w.test',key:'k',cc:'chjk@chjk.co.kr'}; }; _qPersistQuote=async function(){}; _qMakePdfBlob=async function(){ return new Blob(['x']); }; _clxPersist=function(){ window.__persist=(window.__persist||0)+1; }; _qAfterOut=function(){}; _qMailLog=function(){};
    clientList=[['대국산기','123-45-67890','서울',''],['다른업체','222-22-22222','서울','']]; clientInfo={'대국산기|서울':{contacts:[{name:'홍길동',email:'hong@dk.co.kr'}]}};
    switchPage('estimate'); quoteVendors=[{id:'v1',name:'대국산기'},{id:'v2',name:'다른업체'}]; _qCurId='v1'; _qCart=[{vid:'v1',vname:'대국산기',spec:'A-1',name:'품',qty:1,e:1000,buy:800,sell:900}]; renderQCart(); 'ok'`); await pg.waitForTimeout(300);
  const open=async()=>{ await pg.evaluate(()=>{ document.querySelectorAll('#infoOverlay,#mailSendOverlay').forEach(e=>e.style.display='none'); }); await T(`qOpenMailSend()`); await pg.waitForTimeout(400); };
  await open();
  ok(await pg.inputValue('#mlCc')==='chjk@chjk.co.kr' && /저장된 참조 주소가 없습니다/.test(await pg.innerText('#mlCcBook')), '처음: 기본 참조만, 저장된 참조 없음 안내');
  await pg.fill('#mlTo','hong@dk.co.kr'); await pg.fill('#mlCc','chjk@chjk.co.kr, kim@dk.co.kr, lee@dk.co.kr');
  await T(`qMailSendNow()`); await pg.waitForTimeout(600);
  ok(await T('__sent.length')===1 && await T('__sent[0].cc')==='chjk@chjk.co.kr, kim@dk.co.kr, lee@dk.co.kr', '메일은 적은 참조 그대로 발송');
  ok(JSON.stringify(await T(`clientInfo['대국산기|서울'].ccMails`))==='["kim@dk.co.kr","lee@dk.co.kr"]', '보내면 기본 참조를 뺀 새 참조 2건이 업체에 저장');
  await open();
  ok(await pg.inputValue('#mlCc')==='chjk@chjk.co.kr, kim@dk.co.kr, lee@dk.co.kr', '다음에 열면 참조에 자동으로 채워짐');
  ok(await pg.evaluate(()=>document.querySelectorAll('#mlCcBook .ml-chip.on').length)===2, '저장된 참조가 칩으로 표시(선택됨)');
  await pg.click('#mlCcBook .ml-chip >> nth=0'); await pg.waitForTimeout(150);
  ok(await pg.inputValue('#mlCc')==='chjk@chjk.co.kr, lee@dk.co.kr', '칩을 누르면 이번 메일에서만 뺌');
  ok((await T(`clientInfo['대국산기|서울'].ccMails.length`))===2, '빼도 저장은 그대로');
  await pg.click('#mlCcBook .ml-chip >> nth=1 >> a'); await pg.waitForTimeout(150);
  ok(JSON.stringify(await T(`clientInfo['대국산기|서울'].ccMails`))==='["kim@dk.co.kr"]' && await pg.inputValue('#mlCc')==='chjk@chjk.co.kr', '✕ 를 누르면 저장에서 지움');
  await pg.fill('#mlCc','chjk@chjk.co.kr, park@dk.co.kr'); await pg.click('#mlCcBook button'); await pg.waitForTimeout(150);
  ok(JSON.stringify(await T(`clientInfo['대국산기|서울'].ccMails`))==='["kim@dk.co.kr","park@dk.co.kr"]' && /1건/.test(await pg.innerText('#mlStatus')), '[+ 참조 저장] 으로 보내지 않고도 저장');
  await pg.fill('#mlCc','이상한주소'); await pg.click('#mlCcBook button'); await pg.waitForTimeout(100);
  ok(/형식이 이상/.test(await pg.innerText('#mlStatus')) && (await T(`clientInfo['대국산기|서울'].ccMails.length`))===2, '형식이 틀린 주소는 저장하지 않음');
  // 자동 저장 끄기
  await open(); await pg.fill('#mlTo','hong@dk.co.kr'); await pg.fill('#mlCc','chjk@chjk.co.kr, once@dk.co.kr'); await pg.uncheck('#mlRemember'); await T(`qMailSendNow()`); await pg.waitForTimeout(600);
  ok((await T(`clientInfo['대국산기|서울'].ccMails.indexOf('once@dk.co.kr')`))===-1, '[보낼 때 새 주소 자동 저장] 을 끄면 참조도 저장 안 함');
  // 다른 업체에는 안 섞임
  await T(`_qCurId='v2'; _qCart=[{vid:'v2',vname:'다른업체',spec:'B-1',name:'품',qty:1,e:1000,buy:800,sell:900}]; renderQCart(); 'ok'`); await open();
  ok(await pg.inputValue('#mlCc')==='chjk@chjk.co.kr', '다른 업체 메일에는 섞이지 않음');
  ok(/ccMails:_keepCc/.test(src), '업체 정보를 고쳐 저장해도 참조 주소 유지(코드 확인)');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
