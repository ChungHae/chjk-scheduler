// r334 테스트 — 폐업 업체 표시
const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
const FILE=process.argv[2]||'test/index.html';
(async()=>{
 const src=fs.readFileSync(FILE,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
 const tmp=path.dirname(FILE)+'/_h_r334.html'; fs.writeFileSync(tmp,src);
 const b=await chromium.launch(); const pg=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();
 const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+path.resolve(tmp)); await pg.waitForTimeout(2500);
 let pass=0, fail=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); c?pass++:fail++; };
 await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; __T(`_authUser={id:'chjk',name:'김재성',role:'admin'}; saveAll=function(){}; _clxPersist=function(){};
  clientList.length=0; clientList.push(_cliMake('가나상사','111-11-11111','서울','')); clientList.push(_cliMake('다라공업','222-22-22222','서울',''));
  clientInfo[_cliKey(clientList[0])]={ceo:'홍길동'};`); });
 // 편집에서 폐업일 저장
 await pg.click('#tabClients'); await pg.waitForTimeout(300);
 const r1=await pg.evaluate(async()=>{ clxToggle(document.querySelector('#clxList tr[data-key]').dataset.key); await new Promise(r=>setTimeout(r,200)); const f=document.querySelector('#clxForm .clx-f[data-k="closed"]'); if(!f) return 'no field'; f.value='2026-11-30'; clxSave(document.getElementById('clxForm').dataset.orig); await new Promise(r=>setTimeout(r,200)); return __T("JSON.stringify(clientInfo[_cliKey(clientList[0])])"); });
 ok(/"closed":"2026-11-30"/.test(r1) && /홍길동/.test(r1), '편집에서 폐업일 저장 (다른 칸 유지) '+r1);
 const r2=await pg.evaluate(async()=>{ clxCancel(); await new Promise(r=>setTimeout(r,100)); const tr=[...document.querySelectorAll('#clxList tr[data-key]')]; return tr.map(t=>t.className+'|'+t.querySelector('td').innerText.replace(/\s+/g,' ')).join(' / '); });
 ok(/clx-closed\|가나상사 폐업 2026-11-30/.test(r2) && /\|다라공업/.test(r2) && !/clx-closed\|다라/.test(r2), '목록: 폐업 업체만 흐리게·폐업 날짜 '+r2);
 const r3=await pg.evaluate(async()=>{ const b=[...document.querySelectorAll('#clxBrBtns button')].find(x=>/폐업/.test(x.textContent)); if(!b) return 'nobtn'; b.click(); await new Promise(r=>setTimeout(r,100)); const n=document.querySelectorAll('#clxList tr[data-key]').length; clxClosedToggle(); return b.textContent+' '+n; });
 ok(r3==='폐업 1 1', '[폐업 1] 버튼으로 폐업 업체만 보기 '+r3);
 const r4=await pg.evaluate(()=>[window._cliClosedOf('가나상사'), window._cliClosedOf('아무이름','111-11-11111'), window._cliClosedOf('다라공업')].join(','));
 ok(r4==='2026-11-30,2026-11-30,', '이름·사업자번호로 폐업 찾기 '+r4);
 const r5=await pg.evaluate(async()=>{ document.querySelector('.page-tab[data-page="estimate"]').click(); await new Promise(r=>setTimeout(r,300)); const i=document.getElementById('qVendorSearch'); i.value='가나'; renderQVendorDropdown(); return document.getElementById('qVendorDropdown').innerText.replace(/\s+/g,' '); });
 ok(/가나상사 폐업/.test(r5), '견적 거래처 고르기에 폐업 표시 '+r5.slice(0,60));
 ok(errs.length===0, '페이지 오류 없음 '+errs.slice(0,2).join(' | '));
 console.log(pass+' pass / '+fail+' fail'); fs.unlinkSync(tmp); await b.close(); process.exit(fail?1:0);
})();
