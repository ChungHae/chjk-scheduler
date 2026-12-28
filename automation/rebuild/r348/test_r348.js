// r348 테스트 — 업체 이력 (가짜 저장소). 사용: node test_r348.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r348.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await (await br.newContext({timezoneId:'Asia/Seoul',viewport:{width:1600,height:900}})).newPage(); pg.setDefaultTimeout(4000); const errs=[]; let ans=true; pg.on('pageerror',e=>errs.push(String(e))); pg.on('dialog',d=>ans?d.accept():d.dismiss());
  await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), W=ms=>pg.waitForTimeout(ms), txt=s=>pg.innerText(s), shot=async n=>{ if(shots) await pg.screenshot({path:path.join(shots,n+'.png')}); };
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성'},{id:'m2',name:'이영희'}]; _fbDbUrl='https://x.test'; saveAll=function(){}; debouncedFbSave=function(){}; doFbSave=function(){}; _qFlushLedgerFromCart=_smcCollectFromCart=async function(){}; _pendTouchFromCart=_qLogDoneMemo=_coAfterQuote=function(){}; _priceSyncMap=null; localStorage.removeItem('qh_queue'); _dso.data={orders:{}};
    showConfirmModal=function(t,m,f){ f(); }; window.__MSG=[]; showInfoModal=function(t,m){ __MSG.push(t+' '+m); };
    window.__db={qs:{}}; window.__bad=null; window.__calls=[];
    _fbFetch=async function(u,o){ o=o||{}; var m=o.method||'GET'; __calls.push(m+' '+u); if(__bad&&__bad.test(m+' '+u)) return {ok:false,status:401}; var i=u.indexOf('_qsaved/'); if(i<0){ var S=/sched_quote_saved/.test(u)?JSON.parse(JSON.stringify(quoteSaved)):null; return {ok:true,json:async()=>S}; }
      var k=u.slice(i+8).replace('.json','').split('/'), last=k.pop(), n=__db.qs; k.forEach(function(x){ n=n[x]||(n[x]={}); }); if(m==='PUT') n[last]=JSON.parse(o.body); else if(m==='PATCH') n[last]=Object.assign(n[last]||{},JSON.parse(o.body)); else if(m==='DELETE') delete n[last]; var v=n[last]===undefined?null:JSON.parse(JSON.stringify(n[last])); return {ok:true,status:200,json:async()=>v}; };
    var DAY=864e5, now=Date.now(); quoteVendors=[{id:'v1',name:'가나다정밀(주)'},{id:'v2',name:'라마상사'}];
    window.L=function(s,q,e,b,p,x){ return Object.assign({vid:'v1',vname:'가나다정밀(주)',spec:s,name:'품목',qty:q,e:e,buy:b,sell:p,disc:'',eta:'',brand:'기타'},x||{}); };
    var q=function(id,v,t,o){ return Object.assign({id:id,title:v+'-'+t+'-01',vname:v,vid:'v1',count:2,total:150000,nego:null,note:'',savedBy:'이영희',savedAt:now-9*DAY,upd:now-9*DAY},o); };
    quoteSaved=[ q('q1','가나다정밀(주)','20261220',{mail:[{at:now-4*DAY,to:'hong@example.com',by:'이영희',files:['견적서.pdf']}],upd:now-4*DAY,note:'실린더 교체'}), q('q2','가나다정밀(주)','20261210',{mail:[{at:now-8*DAY,to:'a@example.com',by:'이영희'}],dsOrders:[{at:now-7*DAY,no:'CN-202612-0001',by:'김재성',n:2}]}), q('q3','라마상사','20261201',{}), q('q4','가나다정밀(주)','20261101',{savedAt:now-40*DAY,upd:now-40*DAY}) ];
    ['q1','q2','q3','q4'].forEach(function(i){ __db.qs[i]=[L('AAA-1',10,10000,6500,7000),L('BBB-2',10,10000,6500,8000)]; }); 1`);
  await T(`switchPage('estimate',true); 1`); await W(300);
  // 셈
  ok(JSON.stringify(await T(`(function(){ var s=_qhSum([L('a',10,10000,6500,7000),L('b',10,10000,6500,8000),L('c',1,100,50,60,{disc:'단종'})],10000); return [s.total,_qhPct(s.mg),_qhPct(_qhSum([L('a',2,1000,650,1000)],null).dc)]; })()`))==='[140000,"7.1%","35.0%"]','DC율·마진율: NEGO 반영, 단종 줄 판매가 제외');
  const cmp=await T(`(async function(){ _qCart=JSON.parse(JSON.stringify(__db.qs.q1)); _qNego=5000; _qCurId='v1'; renderQCart(); var t=document.getElementById('qCart').innerText.replace(/\\s+/g,' '); var s=_qhSum(_qCart,_qNego); return [t.indexOf((s.mg*100).toFixed(1)+'%')>=0||t.indexOf((s.mg*100).toFixed(1)+' %')>=0||t.indexOf((s.mg*100).toFixed(1))>=0, s.mg]; })()`); ok(cmp[0],'마진율이 견적 화면 합계와 같다',cmp);
  // 메일 기록 보호
  ok(await T(`(function(){ var a={id:'z',upd:1,mail:[{at:5,to:'a'}]}, b={id:'z',upd:1}; _qsPend={}; var m=_qsMerge([a],[b],{})[0], n=_qsMerge([b],[a],{})[0], u=_qsMerge([{id:'z',upd:3,mail:[{at:5,to:'a'},{at:7,to:'b'}]}],[{id:'z',upd:2,mail:[{at:5,to:'a'},{at:6,to:'c'}],dsOrders:[{at:1,no:'n'}]}],{})[0]; return m.mail.length===1&&n.mail.length===1&&u.mail.map(function(x){return x.to;}).join('')==='acb'&&u.dsOrders.length===1&&!b.mail; })()`),'합칠 때 메일·발주 기록이 빠지지 않고 겹치지도 않는다');
  ok(await T(`(function(){ _qLoadedId='q3'; _qsPend={}; var q=quoteSaved.find(function(x){return x.id==='q3';}), u=q.upd; _qMailLog(q.title,'x@example.com',[]); var r=q.mail.length===1&&!!_qsPend.q3&&q.upd>u; delete q.mail; q.upd=u; _qsPend={}; return r; })()`),'메일을 보내면 발송 기록을 올릴 자료로 표시');
  // 견적 저장 → 변경 기록
  const save=()=>T(`(async function(){ await _qPersistQuote(); await _qhFlush(); return Object.values((__db.qs._hev||{}).q1||{}); })()`);
  await T(`_qLoadedId='q1'; _qQuoteNo='가나다정밀(주)-20261220-01'; _qNego=null; _qCart=JSON.parse(JSON.stringify(__db.qs.q1)); 1`);
  let ev=await save(); ok(ev.length===0,'내용이 같으면 기록하지 않는다',ev);
  await T(`_qCart[1].sell=7000; _qCart.push(L('CCC-3',1,100,65,70)); 1`); ev=await save();
  ok(ev.length===1&&ev[0].by==='김재성'&&ev[0].pmg===0.133&&ev[0].mg===0.071&&ev[0].ch.length===2&&ev[0].ch[0].f==='sell'&&ev[0].ch[0].a===8000&&ev[0].ch[1].f==='add','누가·마진율 전후·바뀐 품목이 남는다',ev);
  ok(await T(`__db.qs._hst.q1.upBy==='김재성' && __db.qs.q1.length===3`),'마지막 수정자 저장, 견적 품목은 그대로 저장');
  await T(`__bad=/PUT .*_hev/; _qCart[0].sell=7100; 1`); ev=await save(); ok(ev.length===1&&await T(`_qhQ().length===2&&__db.qs.q1[0].sell===7100`),'이력 저장이 실패해도 견적은 저장되고 기록은 이 PC 에 보관');
  await T(`__bad=null; 1`); ev=await T(`_qhFlush().then(function(){ return [_qhQ().length, Object.keys(__db.qs._hev.q1).length]; })`); ok(ev[0]===0&&ev[1]===2,'다음에 다시 보낸다',ev);
  // 화면
  await T(`_qLoadedId=null; _qQuoteNo='작성중-01'; _qCart=[L('DRAFT',1,100,65,70)]; _qCurId='v1'; renderQCart(); 1`); const draft=await T(`JSON.stringify(_qCart)`);
  await pg.click('#qHistBtn'); await W(700);
  ok(await pg.evaluate(()=>document.getElementById('qSubQuote').style.display==='none'&&document.getElementById('qSubTabHist').classList.contains('active')),'작성 화면과 다른 탭으로 열린다');
  let t=await txt('#qSubHist'); ok(/보기 전용/.test(t)&&/작성중-01/.test(t)&&/견적 3건/.test(t)&&!/라마상사/.test(t.split('견적일')[1]),'그 업체 견적만 · 작성 중 견적 안내');
  ok(/답변 대기\s*4일째/.test(t)&&/발주 완료/.test(t)&&/기록 없음/.test(t)&&/진행 중 2건/.test(t.replace(/\s+/g,' ')),'진행 상태가 메일·발주에서 자동으로 나온다',t.slice(0,900));
  ok(/최근 견적 DC율 35.0% · 마진율/.test(t.replace(/\s+/g,' ')),'업체 요약 줄');
  await pg.click('tr[data-q="q1"]'); await W(400); t=await txt('#qhDt'); ok(/13\.3% → 7\.1%/.test(t)&&/8,000 → 7,000/.test(t)&&/메일 발송 → hong@example.com/.test(t)&&/견적서.pdf/.test(t),'진행 기록: 가격 변경·메일 발송',t);
  ok(await pg.evaluate(()=>document.querySelectorAll('#qhItems input').length===0),'품목 가격은 고칠 수 없는 표');
  await pg.click('#qhForm >> text=수주'); await pg.fill('#qhForm textarea','추가 할인은 <b>확인</b> 후'); await pg.fill('#qhForm input[placeholder^="예: 회신"]','납기 확인'); await pg.selectOption('#qhForm select[aria-label="할 일 담당"]','이영희'); await pg.click('#qhSave'); await W(400);
  ok(await T(`(function(){ var h=__db.qs._hst.q1; return h.st==='수주'&&h.next==='납기 확인'&&h.nextWho==='이영희'&&h.noteBy==='김재성'&&h.upBy==='김재성'; })()`),'상태·할 일·인계 메모 저장'); t=await txt('#qhBody'); ok(/수주/.test(t)&&/납기 확인 이영희/.test(t)&&/진행 상태 → 수주/.test(t)&&/<b>확인<\/b>/.test(t),'목록·기록에 바로 보임'); await shot('r348_hist');
  await T(`Object.assign(__db.qs._hst.q1,{note:'남이 고침',noteBy:'이영희'}); 1`); await pg.fill('#qhForm textarea','내 메모'); await pg.click('#qhSave'); await W(300);
  ok(await T(`__db.qs._hst.q1.note==='남이 고침' && /먼저 고쳤습니다/.test(__MSG.slice(-1)[0])`)&&await pg.inputValue('#qhForm textarea')==='내 메모','다른 사람이 먼저 고쳤으면 덮지 않고 알린다'); await pg.click('#qhSave'); await W(300); ok(await T(`__db.qs._hst.q1.note==='내 메모'`),'확인 뒤 다시 저장하면 저장');
  await pg.fill('#qhForm textarea','버릴까'); ans=false; await pg.click('tr[data-q="q2"]'); await W(200); ok(await T(`_qh.open==='q1'`)&&await pg.inputValue('#qhForm textarea')==='버릴까','저장 안 한 메모는 묻고 지킨다'); ans=true; await pg.click('tr[data-q="q4"]'); await W(300);
  await pg.selectOption('#qhLk',{index:0}); await pg.fill('#qhLt','카톡으로 PDF 전달'); await pg.click('text=기록 추가'); await W(300); t=await txt('#qhBody'); ok(/카톡으로 PDF 전달/.test(t)&&/답변 대기\s*오늘/.test(t),'전산 밖에서 보낸 견적도 남기면 답변 대기');
  ok(await T(`JSON.stringify(_qCart)`)===draft&&await T(`_qQuoteNo==='작성중-01'&&quoteSaved.length===4`),'여기까지 작성 중 견적은 그대로');
  // 상태 규칙
  ok(JSON.stringify(await T(`(function(){ var f=function(h,m,p){ _qh.hst.t=h; return _qhState({id:'t',mail:m?[{at:m}]:[],dsOrders:p?[{at:p}]:[]}).st; }; return [f({},0,0),f({upAt:1},0,0),f({},5,0),f({},5,3),f({st:'수주',stAt:4},5,0),f({st:'수주',stAt:4},0,5),f({st:'종료',stAt:4},3,2),f({st:'종료',stAt:4},5,0),f({st:'답변 대기',stAt:6},5,3)]; })()`))===JSON.stringify(['','작성 중','답변 대기','발주 완료','수주','발주 완료','종료','답변 대기','답변 대기']),'진행 상태 규칙');
  // 업체 메모 · 필터 · 전체
  await T(`showPromptModal=function(a,b,c,f){ f('판매 DC 30% 약속'); }; qhVmEdit(); 1`); await W(200); ok(/판매 DC 30% 약속/.test(await txt('#qhSum')),'업체 메모');
  await pg.fill('#qhVn',''); await W(500); ok(/견적 4건/.test(await txt('#qhCnt')),'비우면 전체 업체'); await pg.selectOption('#qhSt','수주'); ok(/견적 1건/.test(await txt('#qhCnt')),'상태로 거르기');
  await pg.selectOption('#qhSt',''); await T(`_authUser.role='viewer'; 1`); await pg.click('tr[data-q="q1"]'); await W(300); ok(await pg.evaluate(()=>!document.querySelector('#qhForm button')&&!document.querySelector('#qhDt .qh-h button')),'조회 전용 계정에는 고치는 단추가 없다'); await T(`_authUser.role='admin'; _qh.open=''; 1`);
  await T(`__bad=/_hst/; qhReload(); 1`); await W(300); ok(/읽지 못했습니다/.test(await txt('#qhBody')),'읽기 실패를 알린다'); await T(`__bad=null; qhReload(); 1`); await W(300);
  await pg.click('tr[data-q="q2"]'); await W(300); await pg.click('text=이 견적을 작성 화면에서 열기'); await W(500); ok(await pg.evaluate(()=>document.getElementById('qSubQuote').style.display===''&&document.getElementById('qSubHist').style.display==='none')&&await T(`_qLoadedId==='q2'`),'단추를 눌러야만 작성 화면으로 연다'); await shot('r348_compose');
  await pg.setViewportSize({width:800,height:900}); await T(`qSetSubTab('hist'); 1`); await W(400); ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'좁은 화면에서 페이지가 가로로 넘치지 않는다'); await shot('r348_800');
  ok(!errs.length,'스크립트 오류 없음',errs);
  await br.close(); fs.unlinkSync(tmp); console.log(`\n${pass} pass / ${fail} fail`); process.exit(fail?1:0);
})().catch(e=>{ console.error(e); process.exit(2); });
