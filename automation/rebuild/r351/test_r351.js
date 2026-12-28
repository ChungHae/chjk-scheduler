// r351 테스트 — 발주 > CDC (가격·재고 · 매입 내역 · 세금계산서 · 외상매입금 · 주문 목록). 가짜 서버. 사용: NODE_PATH=…xlsx node test_r351.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r351.html'); fs.writeFileSync(tmp,src);
  let xl=''; try{ xl=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8'); }catch(e){}
  const br=await chromium.launch(); const calls=[];
  for(const W of [1600,390]){
  const pg=await br.newPage({viewport:{width:W,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, async r=>{ const u=r.request().url();
    if(/xlsx/.test(u)&&xl) return r.fulfill({body:xl,contentType:'text/javascript'});
    if(u.startsWith('https://w.test/cdc/')){ const p=u.slice(19); const b=JSON.parse(r.request().postData()||'{}'); calls.push({p,b});
      const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
      if(p==='item') return J({ok:true,at:Date.now(),items:[{name:'PLJ 06N',code:'C013706000110',price:1005,stock:19409,box:100},{name:'PLJ 06C(BK)',code:'C01X',price:900,stock:0,box:100}]});
      if(p==='items') return J({ok:true,at:Date.now(),items:[{pn:'PLJ 1/8C',found:true,name:'PLJ 1/8C',code:'C0137530001J0',price:1731,stock:0,box:100},{pn:'없음',found:false}]});
      if(p==='purchases') return J({ok:true,rows:[{grp1:'ONE-TOUCH',grp2:'PWT',pn:'PWT 1002',taxDate:'2026/11/03',specDate:'2026/11/03',kind:'내수',qty:50,outQty:0,unit:'EA',price:2540,cur:'￦',amt:127000,vat:12700,memo:''},{grp1:'X',grp2:'MPL',pn:'MPL 1002',taxDate:'2026/11/10',specDate:'2026/11/10',kind:'내수',qty:10,unit:'EA',price:1000,amt:10000,vat:1000,memo:''}]});
      if(p==='taxbills') return J({ok:true,rows:[{date:'2026/11/30',desc:'MPL 1002 외 36건',amt:2173131,vat:217313,total:2390444,slip:'CA-1',nts:'N1'}]});
      if(p==='payable') return J({ok:true,groups:[{title:'전기이월',rows:[['선급금',0],['미지급금',2390444],['합계',2390444]]},{title:'미지급액',rows:[['합계',2390444]]}]});
      if(p==='orders') return J({ok:true,orders:[{date:'2026/12/28',seq:'217',orderNo:'',confirm:'N',chul:'',n:1}]});
      return r.fulfill({status:404,contentType:'application/json',body:'{"ok":false,"error":"not found"}'}); }
    return r.abort(); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  await pg.evaluate(()=>window.__T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _cdcCfg={id:'chid',pw:'pw',url:'https://w.test',key:'K'}; switchPage('cdc'); 1`));
  await pg.waitForTimeout(300);
  const tabs=await pg.evaluate(()=>[...document.querySelectorAll('#orderSubNav .sub-tab')].map(b=>b.textContent.trim()));
  ok(tabs.join(',')==='대성 발주,대성 발주현황,CDC',W+': 발주 소카테고리 '+tabs.join(' · '));
  ok(await pg.evaluate(()=>getComputedStyle(document.getElementById('pageCdc')).display!=='none'),W+': CDC 화면 열림');
  const seg=await pg.evaluate(()=>[...document.querySelectorAll('#pageCdc .cdc-seg button')].map(b=>b.textContent));
  ok(seg.join(',')==='가격·재고,매입 내역,세금계산서,외상매입금,주문 목록',W+': 안쪽 탭 '+seg.join(' · '));
  await pg.fill('#cdcQ','PLJ 06'); await pg.press('#cdcQ','Enter'); await pg.waitForTimeout(400);
  let rows=await pg.evaluate(()=>[...document.querySelectorAll('#cdcTbl tbody tr')].map(r=>[...r.cells].map(c=>c.textContent)));
  ok(rows.length===2&&rows[0][0]==='PLJ 06N'&&rows[0][1]==='C013706000110'&&rows[0][2]==='1,005'&&rows[0][3]==='19,409'&&rows[0][4]==='100'&&rows[0][5]==='재고 있음',W+': 품번 일부 → 단가·재고·박스 '+rows[0].join('|'));
  ok(rows[1][5]==='재고 없음' && await pg.evaluate(()=>getComputedStyle(document.querySelector('#cdcTbl tbody tr:nth-child(2) td.cdc-stk')).color)==='rgb(220, 38, 38)',W+': 재고 0 은 빨간 글씨');
  const c1=calls.filter(c=>c.p==='item').pop(); ok(c1&&c1.b.q==='PLJ 06'&&c1.b.cred.id==='chid',W+': 서버에 품번·CDC 아이디 전달');
  await pg.fill('#cdcQ','PLJ 1/8C, 없음'); await pg.click('#pageCdc .po-toolbar .btn-primary'); await pg.waitForTimeout(400);
  rows=await pg.evaluate(()=>[...document.querySelectorAll('#cdcTbl tbody tr')].map(r=>[...r.cells].map(c=>c.textContent)));
  ok(calls.filter(c=>c.p==='items').pop().b.pns.length===2 && rows[1][5]==='CDC에 없는 품번',W+': 쉼표로 여러 품번 (없는 품번 표시)');
  await pg.evaluate(()=>cdcTab('purchases')); await pg.waitForTimeout(500);
  rows=await pg.evaluate(()=>[...document.querySelectorAll('#cdcTbl tbody tr')].map(r=>[...r.cells].map(c=>c.textContent)));
  const ft=await pg.evaluate(()=>document.querySelector('#cdcTbl tfoot')&&document.querySelector('#cdcTbl tfoot').textContent);
  ok(rows.length===2&&rows[0][2]==='PWT 1002'&&rows[0][8]==='2,540'&&/137,000/.test(ft),W+': 매입 내역 자동으로 불러옴 + 합계');
  await pg.fill('#cdcPq','mpl'); await pg.waitForTimeout(100);
  ok(await pg.evaluate(()=>document.querySelectorAll('#cdcTbl tbody tr').length)===1,W+': 매입 내역 품번 검색');
  await pg.evaluate(()=>cdcRange('6m')); await pg.waitForTimeout(400);
  const pc=calls.filter(c=>c.p==='purchases').pop(); ok(await pg.evaluate(()=>document.querySelector('#pageCdc .cdc-rg.on').textContent)==='6개월' && pc.b.from<pc.b.to,W+': 기간 버튼 6개월 → 다시 조회 '+pc.b.from+'~'+pc.b.to);
  await pg.evaluate(()=>cdcTab('taxbills')); await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>document.querySelector('#cdcTbl tbody').textContent.includes('2,390,444')),W+': 세금계산서');
  await pg.evaluate(()=>cdcTab('payable')); await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>document.querySelector('#cdcTbl tbody').textContent.includes('미지급금')&&document.querySelectorAll('#cdcTbl tbody tr').length===4),W+': 외상매입금');
  ok(/^\d{4}-\d{2}$/.test(calls.filter(c=>c.p==='payable').pop().b.from),W+': 외상매입금은 월 단위로 조회');
  await pg.evaluate(()=>cdcTab('orders')); await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>document.querySelector('#cdcTbl tbody').textContent.includes('미확정')),W+': 주문 목록');
  if(xl){ await pg.evaluate(()=>{ XLSX.writeFile=function(wb,n){ window.__xn=n; window.__wb=wb; }; cdcTab('purchases'); }); await pg.waitForTimeout(300); await pg.evaluate(()=>{ cdcPq(''); cdcExcel(); });
    const ex=await pg.evaluate(()=>({n:window.__xn, a:XLSX.utils.sheet_to_json(window.__wb.Sheets.CDC,{header:1})}));
    ok(/^CDC_매입내역_\d{8}\.xlsx$/.test(ex.n)&&ex.a[0][2]==='품번'&&ex.a[1][6]===50,W+': 엑셀 받기 '+ex.n); }
  await pg.evaluate(()=>window.__T(`_fbFetch=async function(u,o){ return {ok:true, json:async function(){ return {id:'chid',pw:'pw'}; }}; }; 1`)); await pg.evaluate(()=>cdcOpenCfg()); await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>!!document.getElementById('cdcCfgId')&&document.getElementById('cdcCfgPw').type==='password'&&document.getElementById('cdcCfgPw').value===''&&document.getElementById('cdcCfgId').value==='chid'),W+': [CDC 설정] 창 (비밀번호는 비워서 보여 줌)');
  await pg.evaluate(()=>{ document.getElementById('cdcCfgOverlay').style.display='none'; window.__T(`_authUser={id:'x',name:'직원',role:'staff'}; 1`); cdcTab('stock'); });
  ok(await pg.evaluate(()=>!/CDC 설정/.test(document.querySelector('#pageCdc .po-toolbar').textContent)),W+': 관리자가 아니면 [CDC 설정] 안 보임');
  const ow=await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1); ok(ow,W+': 화면이 옆으로 넘치지 않음');
  ok(!errs.length,W+': 페이지 오류 없음 '+errs.slice(0,2).join(' | '));
  if(W===1600){ await pg.evaluate(()=>window.__T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _cdcCfg={id:'chid',pw:'pw',url:'https://w.test',key:'K'}; _cdc.msg=''; 1`)); await pg.evaluate(()=>cdcTab('stock')); await pg.fill('#cdcQ','PLJ 06'); await pg.press('#cdcQ','Enter'); await pg.waitForTimeout(400); await pg.screenshot({path:'/home/user/shot/r351_stock.png',clip:{x:0,y:0,width:1600,height:330}}); await pg.evaluate(()=>window.__T(`_cdc.data={}; cdcTab('purchases'); 1`)); await pg.waitForTimeout(500); await pg.screenshot({path:'/home/user/shot/r351_pur.png',clip:{x:0,y:0,width:1600,height:330}}); }
  await pg.close(); }
  console.log(`\n[r351] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
