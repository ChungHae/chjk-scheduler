// r352 테스트 — 발주처 나누기 + CDC 바로 발주. 가짜 서버. 사용: node test_r352.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), SH=process.argv[3]; let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r352.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:1000}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  let calls=[], mode='ok', dlg=[]; pg.on('dialog',d=>{ dlg.push(d.message()); d.accept(); });
  const IT={'PLJ 06N':{name:'PLJ 06N',code:'C1',price:1005,stock:19409,box:100},'STB 02':{name:'STB 02',code:'C2',price:480,stock:50,box:100},'PLJ 1/8C':{name:'PLJ 1/8C',code:'C4',price:1731,stock:0,box:100}};
  await pg.route(/^https?:\/\//, r=>{ const u=r.request().url(); if(!u.startsWith('https://w.test/')) return r.abort();
    const p=u.slice(14), b=JSON.parse(r.request().postData()||'{}'); calls.push({p,b}); const J=(o,s)=>r.fulfill({status:s||200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(o)});
    if(p==='/cdc/items') return J({ok:true,items:b.pns.map(x=>IT[x]?Object.assign({pn:x,found:true},IT[x]):{pn:x,found:false})});
    if(p==='/cdc/item') return J({ok:true,items:[IT['PLJ 1/8C']]});
    if(p==='/cdc/order'){ if(mode==='fail') return J({ok:false,error:'CDC 단가가 없는 품목입니다'},502); if(mode==='unknown') return J({ok:false,unknown:true,error:'확인하지 못했습니다'}); if(mode==='old') return J({ok:false,error:'not found'},404); if(mode==='cut') return r.abort();
      return J({ok:true,orderNo:'CA-20261228-300',sum:b.items.reduce((a,x)=>a+x.qty*1005,0),verified:true,warn:''}); }
    return J({ok:false,error:'nf'},404); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), txt=()=>pg.evaluate(()=>document.getElementById('pageOrder').innerText), dis=s=>pg.evaluate(q=>{const e=document.querySelector(q);return e?e.disabled:null},s);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'화성'}]; saveAll=function(){}; _cdcCfg={id:'ch',pw:'pw',url:'https://w.test',key:'K'}; window.__dc=[];
    _qPriceIdx={}; [['PLJ 06N','CDC'],['STB 02','CDC 씨디씨'],['PLJ 1/8 C','CDC'],['SY5120','SMC'],['UB0640','NITTA MOORE 닛다무어']].forEach(function(x){ _qPriceIdx[_qNorm(x[0])]={spec:x[0],maker:x[1]}; });
    _dsCall=async function(p,b){ window.__dc.push({p:p,b:JSON.parse(JSON.stringify(b))}); if(p==='/lookup') return {ok:true,ver:4,items:b.items.map(function(i){ return {pn:i.pn,found:true,code:'SMC-'+i.pn,price:38810,stock:{}}; })}; return {ok:true,ver:4,tmp:0,orderNo:'CN-1'}; };
    _qsBlobGet=async function(){ return [{spec:'SY5120',qty:2,e:38810,buy:25000,sell:30000},{spec:'plj06n',qty:7,e:1500,buy:1100,sell:1300},{spec:'STB 02',qty:100,buy:450,sell:600},{spec:'PLJ 1/8 C',qty:3,buy:1700,sell:2000},{spec:'UB0640',qty:1,buy:100,sell:120},{spec:'ZZZ',mk:'CDC',qty:1}]; };
    quoteSaved=[{id:'q1',title:'Q-1',vname:'대국산기',count:6,total:1,savedBy:'김재성',savedAt:Date.now()}]; switchPage('order'); 1`);
  const load=async()=>{ calls=[]; dlg=[]; await T(`_poNew(); 1`); await T(`poLoadQuote('q1')`); await pg.waitForTimeout(700); };
  await load();
  ok(await T(`_ds.lines.map(function(l){return l.v}).join()`)==='ds,cdc,cdc,cdc,nt,cdc','메이커로 발주처 나눔 (직접 입력한 브랜드 포함)');
  ok(await T(`window.__dc[0].b.items.map(function(x){return x.pn}).join()`)==='SY5120','대성에는 대성 품목만 조회');
  let t=await txt(); ok(/대성 코드/.test(t)&&/SY5120/.test(t)&&!/plj06n/.test(t)&&/발주 1품목/.test(t),'대성 탭: 대성 품목만, 합계 1품목');
  ok(calls[0].b.pns[0]==='PLJ 06N','CDC에는 가격표의 정식 품번으로 조회');
  await T(`poTab('cdc')`); t=await txt();
  ok(/1,005/.test(t)&&/19,409/.test(t)&&/재고 부족/.test(t)&&/박스 단위 아님/.test(t),'CDC 탭: 단가·재고·박스, 재고 부족·박스 단위 표시');
  ok(/CDC에 없음/.test(t)&&/비슷한 품번/.test(t),'CDC에 없는 품번 + 비슷한 품번');
  ok(/발주 2품목/.test(t)&&/55,035/.test(t),'찾은 품목만 합계 55,035');
  if(SH) await pg.screenshot({path:path.join(SH,'r352_cdc.png')});
  await T(`poCdcPick(3,0)`); t=await txt(); ok(/발주 3품목/.test(t),'비슷한 품번 고르면 발주에 포함');
  await T(`poCdcDirect(1)`); ok(await pg.evaluate(()=>/팔탄면/.test(document.getElementById('cdcoAddr').value)),'화성 직원이 직송을 누르면 화성 주소');
  await T(`poCdcDirect(0)`); await pg.fill('#cdcoRemk','오전 출고'); await pg.evaluate(()=>document.activeElement.blur());
  await pg.click('#cdcoGo'); await pg.waitForTimeout(500);
  let o=calls.filter(c=>c.p==='/cdc/order'); ok(o.length===1&&o[0].b.items.length===3&&o[0].b.items[0].pn==='PLJ 06N'&&o[0].b.items[0].code==='C1'&&o[0].b.items[0].qty===7&&o[0].b.direct===null&&o[0].b.remk==='오전 출고','발주 내용 전달');
  ok(dlg.length===1&&/PLJ 06N × 7/.test(dlg[0])&&/재고보다 많은/.test(dlg[0]),'확인창에 품목과 재고 부족');
  t=await txt(); ok(/CA-20261228-300/.test(t)&&/발주 완료/.test(t)&&/CDC 발주 1/.test(t)&&await dis('#cdcoGo'),'완료 뒤 주문번호·목록 배지, 단추 잠김');
  await T(`poCdcSubmit()`); ok(calls.filter(c=>c.p==='/cdc/order').length===1,'다시 불러도 두 번 발주 안 됨');
  await T(`poMove(1,'ds')`); ok(await T(`_ds.lines[1].v`)==='cdc','발주한 품목은 다른 발주처로 못 옮김'); await pg.evaluate(()=>document.querySelectorAll('[id*=nfoModal]').forEach(e=>e.style.display='none'));
  await T(`poTab('ds')`); await T(`window.__dc=[]; dsSubmit()`); await pg.waitForTimeout(300);
  ok(await T(`window.__dc[0].b.items.map(function(x){return x.pn}).join()`)==='SY5120','같은 견적에서 대성 발주는 따로, 대성 품목만');
  ok(await T(`quoteSaved[0].dsOrders.map(function(x){return (x.v||'ds')+x.no}).join()`)==='cdcCA-20261228-300,dsCN-1','견적에 발주처별 기록');
  t=await txt(); ok(/대성 발주 1/.test(t)&&/CDC 발주 1/.test(t),'목록에 대성·CDC 배지');
  await load(); await T(`poTab('cdc')`); await T(`poCdcSubmit()`); await pg.waitForTimeout(300); ok(/이미 CDC에 1번/.test(dlg.join()),'이미 발주한 견적이면 확인창에 경고');
  for(const m of ['unknown','cut']){ mode=m; await load(); await T(`poTab('cdc')`); await T(`poCdcSubmit()`); await pg.waitForTimeout(300); t=await txt(); ok(/확인하지 못했습니다/.test(t)&&await dis('#cdcoGo')&&await T(`_ds.cdc.unsure`),m+': 들어갔는지 모르면 단추 잠금'); }
  await T(`_cdc.must={ok:true}; poCdcUnlock()`); ok(!(await dis('#cdcoGo')),'주문이 없는 것을 확인하면 다시 발주 가능');
  for(const m of ['fail','old']){ mode=m; await load(); await T(`poTab('cdc')`); await T(`poCdcSubmit()`); await pg.waitForTimeout(300); t=await txt(); ok(/들어가지 않았습니다/.test(t)&&!(await dis('#cdcoGo')),m+': 확실한 실패는 다시 발주 가능'); }
  mode='ok'; await load(); await T(`poMove(0,'cdc')`); await pg.waitForTimeout(400); ok(await T(`_ds.lines[0].v+_ds.lines[0].st`)==='cdcnone','발주처를 옮기면 그쪽에서 다시 조회');
  await T(`poTab('nt')`); t=await txt(); ok(/UB0640/.test(t)&&/아직 없습니다/.test(t)&&!(await pg.$('#dsGo'))&&!(await pg.$('#cdcoGo')),'닛다 탭: 품목만, 발주 단추 없음');
  for(const w of [1600,390]){ await pg.setViewportSize({width:w,height:900}); await T(`poTab('cdc')`); ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),w+': 옆으로 넘치지 않음'); if(SH&&w===390) await pg.screenshot({path:path.join(SH,'r352_390.png')}); }
  ok(!errs.length,'페이지 오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n[r352] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
