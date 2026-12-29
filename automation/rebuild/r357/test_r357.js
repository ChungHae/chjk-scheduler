// r357 테스트 — 발주 결과를 모를 때 주문 목록은 항상 새로 받은 것만. 가짜 서버·저장소. 사용: node test_r357.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r357.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(), pg=await br.newPage({viewport:{width:1600,height:900}}), errs=[], dlg=[]; pg.on('pageerror',e=>errs.push(String(e))); pg.on('dialog',d=>{ dlg.push(d.message()); d.accept(); });
  await pg.route(/^https?:\/\//,r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(x=>window.__T(x),c), body=()=>pg.evaluate(()=>document.getElementById('cdcBody').innerText), w=ms=>pg.waitForTimeout(ms);
  await T(`_authUser={id:'k',name:'김재성',role:'admin'}; saveAll=function(){}; window.__calls=[]; window.__mode='ok'; window.__delay=300; window.__infos=[]; showInfoModal=function(a,b){ __infos.push(b); };
    window.__day=function(n){ return _cdcKst(n).replace(/-/g,'/'); };
    window.__db={orders:{at:Date.now(),from:__day(-90),to:__day(0),orders:[],confirmed:[{date:__day(-60),items:[{pn:'OLD60',qty:1}]},{date:__day(-3),items:[{pn:'STALE3',qty:1}]}]}};
    _cdcSGet=async function(t){ return __db[t]?JSON.parse(JSON.stringify(__db[t])):null; }; _cdcSPut=async function(t,v){ __db[t]=JSON.parse(JSON.stringify(v)); };
    _cdcCall=async function(p,b){ __calls.push(p); var md=__mode; await new Promise(function(r){ setTimeout(r,__delay); }); if(md==='fail'||(md==='cfail'&&p==='/confirmed')) throw new Error('CDC 응답 없음');
      if(p==='/orders') return {orders:[{date:__day(0),orderNo:'CA-NEW',n:1,seq:1}]}; if(p==='/confirmed') return {orders:[{date:__day(-3),items:[{pn:'STALE3',qty:1}]}]}; return {rows:[]}; };
    quoteSaved=[]; switchPage('order'); _poNew(); _ds.vt='cdc'; _poC().unsure=true; _cdc.must=null; 1`);
  await T(`poCdcUnlock()`); ok(!dlg.length&&await T(`_poC().unsure`)&&/먼저/.test(await T(`__infos.join()`)),'목록을 새로 받기 전에는 잠금을 풀지 않음');
  await T(`poCdcSee(); 1`); await w(120);
  ok(/새로 받는 중/.test(await body())&&!/STALE3/.test(await body()),'받는 동안 저장본을 보여 주지 않음');
  await w(700); ok(/CA-NEW/.test(await body())&&/STALE3/.test(await body()),'방금 만든 저장본이 있어도 새로 받아 보여 줌'); ok(await T(`_cdc.must.ok`),'새로 받음으로 인정');
  ok(await T(`__db.orders.confirmed.some(function(o){return o.items[0].pn==='OLD60'})`),'쌓아 둔 옛 자료는 그대로');
  await T(`switchPage('order'); poCdcUnlock(); 1`); ok(dlg.length===1&&!(await T(`_poC().unsure`)),'새로 받은 뒤에는 확인창을 거쳐 풀림');
  // 실패
  await T(`_poC().unsure=true; __mode='fail'; poCdcSee(); 1`); await w(700);
  ok(/받지 못했습니다/.test(await body())&&!/CA-NEW/.test(await body()),'실패하면 저장본 대신 받지 못했다고 알림'); ok(!(await T(`_cdc.must.ok`)),'실패는 확인으로 치지 않음');
  await T(`__mode='cfail'; cdcMustRetry(); 1`); await w(700); ok(/확정된 주문을 읽지 못/.test(await body())&&!(await T(`_cdc.must.ok`)),'확정 주문만 못 읽어도 실패');
  ok(await T(`__db.orders.confirmed.length===2`),'확정 주문을 못 읽어도 쌓아 둔 것은 지우지 않음');
  await T(`__mode='ok'; cdcMustRetry(); 1`); await w(700); ok(/CA-NEW/.test(await body()),'다시 받기로 복구');
  // 다른 조회가 도는 중
  await T(`__delay=500; cdcTab('purchases'); cdcLoad(); __calls=[]; poCdcSee(); 1`); await w(250); ok(/새로 받는 중/.test(await body()),'다른 조회 중에 눌러도 저장본 안 보임');
  await w(1300); ok((await T(`__calls.join()`))==='/orders,/confirmed'&&/CA-NEW/.test(await body()),'앞 조회가 끝난 뒤 새로 받음');
  // 받는 중 다시 누름 / 탭 이동 뒤 복귀
  await T(`poCdcSee(); 1`); await w(100); await T(`switchPage('order'); poCdcSee(); 1`); await w(1700); ok(await T(`_cdc.must.ok`)&&/CA-NEW/.test(await body()),'받는 중에 다시 눌러도 끝까지 받음');
  await T(`cdcTab('taxbills'); 1`); await w(700); await T(`_cdc.busy=true; poCdcSee(); cdcTab('taxbills'); _cdc.busy=false; 1`); await w(500); await T(`cdcTab('orders'); 1`); await w(900); ok(await T(`_cdc.must.ok`)&&/CA-NEW/.test(await body()),'탭을 떠났다 돌아와도 새로 받음');
  ok(!errs.length,'페이지 오류 없음 '+errs.join('|')); console.log(`\n[r357] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
