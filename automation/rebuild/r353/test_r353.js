// r353 테스트 — CDC 주문 목록에 확정된 주문(품목 줄)도. 가짜 서버. 사용: NODE_PATH=…xlsx node test_r353.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r353.html'); fs.writeFileSync(tmp,src);
  let xl=''; try{ xl=fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8'); }catch(e){}
  const br=await chromium.launch(); const calls=[]; let oldServer=false;
  const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, async r=>{ const u=r.request().url();
    if(/xlsx/.test(u)&&xl) return r.fulfill({body:xl,contentType:'text/javascript'});
    if(u.startsWith('https://w.test/cdc/')){ const p=u.slice(19); const b=JSON.parse(r.request().postData()||'{}'); calls.push({p,b});
      const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
      if(p==='orders') return J({ok:true,orders:[{date:'2026/12/23',seq:'79',orderNo:'',confirm:'N',chul:'',n:2}]});
      if(p==='confirmed'){ if(oldServer) return r.fulfill({status:404,contentType:'application/json',body:'{"ok":false,"error":"not found"}'});
        return J({ok:true,ver:10,orders:[{no:1,date:'2026/12/28',arrive:'2026/12/29',direct:'',items:[{code:'C34017804',pn:'MF 3/8-1/4-4',qty:10,price:5060,amt:50600,memo:''},{code:'C0902000R2200',pn:'STB 02',qty:100,price:480,amt:48000,memo:'급'}],sum:98600},{no:2,date:'2026/12/17',arrive:'2026/12/18',direct:'Y',items:[{code:'C0185',pn:'PG 1006N',qty:10,price:1005,amt:10050,memo:''}],sum:10050}]}); }
      return r.fulfill({status:404,contentType:'application/json',body:'{"ok":false,"error":"not found"}'}); }
    return r.abort(); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  await pg.evaluate(()=>window.__T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _cdcCfg={id:'chid',pw:'pw',url:'https://w.test',key:'K'}; switchPage('cdc'); 1`));
  await pg.waitForTimeout(300);
  await pg.evaluate(()=>cdcTab('orders')); await pg.waitForTimeout(600);
  ok(calls.some(c=>c.p==='orders')&&calls.some(c=>c.p==='confirmed'),'주문 목록 → /orders + /confirmed 함께 조회');
  const cf=calls.find(c=>c.p==='confirmed'); ok(cf&&/^\d{4}-\d{2}-\d{2}$/.test(cf.b.from)&&cf.b.to,'확정 조회에 기간');
  const head=await pg.evaluate(()=>[...document.querySelectorAll('#cdcTbl thead th')].map(t=>t.textContent.trim()));
  ok(head.join('|')==='주문·확정일|상태|품번 / 주문|수량|단가|금액|CDC 품목코드|도착예정·출고일|비고','칸 '+head.join(' · '));
  const rows=await pg.evaluate(()=>[...document.querySelectorAll('#cdcTbl tbody tr')].map(r=>[...r.cells].map(c=>c.textContent.trim())));
  ok(rows.length===4,'줄 4개 = 미확정 1 + 확정 품목 3 ('+rows.length+')');
  ok(rows[0][1]==='미확정'&&/품목 2개/.test(rows[0].join(' ')),'미확정 주문 한 줄 '+rows[0].join('|'));
  ok(rows[1][0]==='2026/12/28'&&rows[1][1]==='확정'&&rows[1][2]==='MF 3/8-1/4-4'&&rows[1][3]==='10'&&rows[1][5]==='50,600'&&rows[1][7]==='2026/12/29','확정 주문 첫 품목 '+rows[1].join('|'));
  ok(rows[2][0]===''&&rows[2][1]===''&&rows[2][2]==='STB 02'&&rows[2][3]==='100'&&rows[2][8]==='급','같은 주문 둘째 품목은 날짜·상태 비움 '+rows[2].join('|'));
  ok(await pg.evaluate(()=>document.querySelectorAll('#cdcTbl tbody tr.cdc-cont').length===1),'둘째 품목 줄 표시(cdc-cont)');
  ok(/직송/.test(rows[3][8]),'직송 주문 비고에 직송');
  ok(!/못 읽었습니다/.test(await pg.evaluate(()=>document.getElementById('cdcMsg').textContent)),'새 서버면 경고 없음');
  if(xl){ await pg.evaluate(()=>{ XLSX.writeFile=function(wb,n){ window.__xn=n; window.__wb=wb; }; cdcExcel(); });
    const ex=await pg.evaluate(()=>({n:window.__xn, a:XLSX.utils.sheet_to_json(window.__wb.Sheets.CDC,{header:1})}));
    ok(/^CDC_주문목록_\d{8}\.xlsx$/.test(ex.n)&&ex.a.length===5&&ex.a[2][3]===10,'엑셀 받기 '+ex.n+' '+ex.a.length+'줄'); }
  // 옛 서버(v9): 확정은 건너뛰고 안내
  oldServer=true; calls.length=0; await pg.evaluate(()=>window.__T("_cdc.data={}; 1")); await pg.evaluate(()=>cdcLoad()); await pg.waitForTimeout(600);
  const r2=await pg.evaluate(()=>document.querySelectorAll('#cdcTbl tbody tr').length);
  ok(r2===1&&/확정된 주문은 못 읽었습니다/.test(await pg.evaluate(()=>document.getElementById('cdcMsg').textContent)),'옛 서버: 미확정만 + 붙여넣기 안내');
  ok(!calls.some(c=>/^order$/.test(c.p)),'발주(저장) 요청 없음');
  ok(errs.length===0,'페이지 오류 없음 '+errs.join(' / '));
  await br.close(); fs.unlinkSync(tmp);
  console.log(`\n[r353] ${pass}/${pass+fail}`); process.exit(fail?1:0);
})();
