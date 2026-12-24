// r340 테스트 — 대성 발주현황 한 줄 한 품목 표 (발주일·온라인주문번호·대성코드·…·진행자·비고), 1품목도 세부 받기. 사용: node test_r339.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r340.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e))); pg.on('dialog',d=>d.accept());
  await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; window.__calls=[]; window.__store=null; window.__patches=[];
    var _today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
    window.__orders=[];
    for(var i=0;i<20;i++){ window.__orders.push({no:'CN-202612-'+(1000+i),seq:1,date:_today,deliDate:_today,status:i===3?'반려':'승인',n:i<18?3:1,by:'양지은',updt:'u1',first:{name:'FIRST-'+i,qty:2,price:1000}}); }
    _dsConn=async function(){ return {url:'https://w.test',key:'k',cred:{}}; };
    _dsPost=async function(c,p,b){ window.__calls.push({p:p,b:JSON.parse(JSON.stringify(b))});
      if(p==='/orders') return {ok:true,ver:5,orders:window.__orders};
      if(p==='/orderDetails') return {ok:true,ver:5,details:b.orders.map(function(o){ return {no:o.no,seq:o.seq,ok:true,remk:'충해전기 Q-'+o.no.slice(-4)+' / 업체',deliPlace:'서울',items:[{code:'SMC1',name:'SY3120-5LZE-M5',qty:2,price:24090,list:37050},{code:'SMC2',name:'V111-5LZ',qty:10,price:15600,list:24000},{code:'SMC3',name:'CDQ2B32-20DZ',qty:1,price:50000,list:0}]}; })};
    };
    _fbFetch=async function(u,o){ if(o&&o.method==='PATCH'){ window.__patches.push(JSON.parse(o.body)); return {ok:true,json:async function(){return {};}}; } return {ok:true,json:async function(){ return window.__store; }}; };
    showInfoModal=function(t,m){ window.__info=t+'|'+m; }; 1`);
  // 소카테고리
  await pg.click('#tabOrder'); await pg.waitForTimeout(200);
  const subs=await pg.evaluate(()=>[...document.querySelectorAll('#orderSubNav .sub-tab')].map(t=>t.textContent.trim()).join(','));
  ok(subs==='대성 발주,대성 발주현황','발주 소카테고리: 대성 발주 · 대성 발주현황 ('+subs+')');
  await pg.click('#orderSubNav .sub-tab[data-page="dsstatus"]'); await pg.waitForTimeout(800);
  ok(await pg.evaluate(()=>document.getElementById('pageDsStatus').classList.contains('active')&&document.getElementById('tabOrder').classList.contains('active')),'대성 발주현황 화면 열림 (발주 활성)');
  let c=JSON.parse(await T('JSON.stringify(window.__calls)'));
  ok(c.length>=1&&c[0].p==='/orders','처음 열면 자동으로 받기 (저장 자료 없음)');
  const det=c.filter(x=>x.p==='/orderDetails');
  ok(det.length===2&&det[0].b.orders.length===15&&det[1].b.orders.length===5,'1품목 주문도 세부내역(대성코드) 받기, 15건씩 ('+det.map(x=>x.b.orders.length).join('+')+')');
  const P=JSON.parse(await T('JSON.stringify(window.__patches)'));
  ok(P.length===1&&P[0].upd&&P[0]['orders/CN-202612-1000'].items.length===3&&P[0]['orders/CN-202612-1019'].items[0].code==='SMC1','받은 자료 저장 (세부 3줄 · 1품목도 대성코드)');
  const heads=await pg.evaluate(()=>[...document.querySelectorAll('#pageDsStatus thead th')].map(t=>t.textContent).join(','));
  ok(heads==='발주일,온라인주문번호,대성코드,규격,수량,매입가,금액,대리점가,납품요청일,진행자,비고','칸 순서 ('+heads+')');
  let v=await pg.evaluate(()=>({h:document.querySelectorAll('#dsoBody tr.dso-h').length, r:document.querySelectorAll('#dsoBody tr').length, f:document.querySelectorAll('#dsoBody tr.dso-first').length, t:document.getElementById('pageDsStatus').innerText, msg:document.getElementById('dsoMsg').innerText,
    row:[...[...document.querySelectorAll('#dsoBody tr')].find(tr=>/CN-202612-1000/.test(tr.textContent)).children].map(td=>td.textContent)}));
  ok(v.h===0&&v.r===60&&v.f>=20,'머리줄 없이 한 줄 한 품목 (60줄/쪽, '+v.r+')');
  ok(v.row[1]==='CN-202612-1000'&&v.row[2]==='SMC1'&&v.row[3]==='SY3120-5LZE-M5'&&v.row[9]==='양지은'&&/충해전기 Q-1000/.test(v.row[10]),'한 줄: 온라인주문번호 · 대성코드 · 규격 · 진행자 · 비고 '+v.row.join('|'));
  { const bt=await pg.evaluate(()=>document.getElementById('dsoBody').innerText); ok(!/\d품목/.test(bt)&&!/승인/.test(bt),'승인 · N품목 표기 없음'); }
  ok(/SY3120-5LZE-M5/.test(v.t)&&/24,090/.test(v.t)&&/충해전기 Q-1000/.test(v.t),'규격 · 매입가 · 요청사항 보임');
  ok(/마지막 받음/.test(v.msg),'마지막 받은 시각');
  await pg.fill('#dsoQ','cdq2b32'); await pg.waitForTimeout(150);
  v=await pg.evaluate(()=>({r:document.querySelectorAll('#dsoBody tr').length}));
  ok(v.r===20,'규격 검색: 맞는 품목 줄만 ('+v.r+')');
  await pg.fill('#dsoQ','CN-202612-1005'); await pg.waitForTimeout(150);
  v=await pg.evaluate(()=>({r:document.querySelectorAll('#dsoBody tr').length}));
  ok(v.r===3,'주문번호 검색: 그 주문 전체 3줄');
  await pg.fill('#dsoQ',''); await pg.selectOption('#dsoSt','반려'); await pg.waitForTimeout(150);
  ok(await pg.evaluate(()=>document.querySelectorAll('#dsoBody tr.dso-first').length)===1,'상태: 반려만');
  await pg.selectOption('#dsoSt','all');
  // 다시 받기: 바뀐 것만 세부내역
  await T(`window.__calls=[]; window.__patches=[]; window.__orders[0].seq=2; window.__orders[0].updt='u2'; 1`);
  await pg.click('#dsoSyncBtn'); await pg.waitForTimeout(500);
  c=JSON.parse(await T('JSON.stringify(window.__calls)'));
  const d2=c.filter(x=>x.p==='/orderDetails');
  ok(d2.length===1&&d2[0].b.orders.length===1&&d2[0].b.orders[0].no==='CN-202612-1000','새로 받기: 바뀐 주문 1건만 세부내역 다시');
  ok(/주문 20건/.test(await T('window.__info')),'완료 안내');
  // 저장 자료가 있고 최근이면 자동 받기 안 함
  await T(`window.__store={upd:Date.now(),orders:{'CN-1':{no:'CN-1',seq:1,date:'2026-12-20',status:'승인',n:1,items:[{code:'A',name:'X-1',qty:1,price:100}]}}}; _dso.data=null; _dso.from=''; _dso.to=''; window.__calls=[]; 1`);
  await pg.click('#orderSubNav .sub-tab[data-page="order"]'); await pg.waitForTimeout(150); await pg.click('#orderSubNav .sub-tab[data-page="dsstatus"]'); await pg.waitForTimeout(500);
  ok(JSON.parse(await T('JSON.stringify(window.__calls)')).length===0&&await pg.evaluate(()=>/X-1/.test(document.getElementById('dsoBody').innerText)),'최근에 받았으면 저장 자료만 바로 보여 줌');
  // 옛 서버
  await T(`_dsPost=async function(){ return {ok:true}; }; window.__info=''; 1`); await pg.click('#dsoSyncBtn'); await pg.waitForTimeout(300);
  ok(/옛 버전/.test(await pg.evaluate(()=>document.getElementById('dsoMsg').innerText)),'옛 서버면 갱신 안내');
  // 디자인
  const st=await pg.evaluate(()=>{ const tb=document.querySelector('#pageDsStatus .po-toolbar'), tw=document.querySelector('#pageDsStatus .po-tw'); const a=getComputedStyle(tb); return {pos:a.position, bg:a.backgroundColor, w:Math.round(tw.getBoundingClientRect().width), vw:document.querySelector('.main').clientWidth, th:getComputedStyle(document.querySelector('#pageDsStatus thead th')).backgroundColor}; });
  ok(st.pos==='sticky'&&st.bg==='rgb(255, 255, 255)','윗줄: 흰색 고정 (견적·발주와 같음)');
  ok(st.th==='rgb(250, 250, 250)','표 머리줄 #fafafa');
  ok(Math.abs(st.w-st.vw)<=2,'가로 전체 ('+st.w+'/'+st.vw+')');
  await pg.setViewportSize({width:390,height:800}); await pg.waitForTimeout(200);
  const sw=await pg.evaluate(()=>{ const W=document.documentElement.clientWidth; return document.documentElement.scrollWidth+' '+[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>W+1 && e.offsetParent && !e.closest('.po-tw')).slice(0,5).map(e=>e.tagName+'#'+e.id+'.'+String(e.className).slice(0,25)).join(' | '); });
  ok(parseInt(sw)<=392,'390px 가로 넘침 없음 '+sw);
  ok(!errs.length,'페이지 오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n[r340] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
