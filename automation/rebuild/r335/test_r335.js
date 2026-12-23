// r335 테스트 — 날짜 모르는 폐업('Y') · 적색 글씨
const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
const FILE=process.argv[2]||'test/index.html';
(async()=>{
 const src=fs.readFileSync(FILE,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
 const tmp=path.dirname(FILE)+'/_h_r335.html'; fs.writeFileSync(tmp,src);
 const b=await chromium.launch(); const pg=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();
 const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+path.resolve(tmp)); await pg.waitForTimeout(2500);
 let pass=0, fail=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); c?pass++:fail++; };
 await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; __T(`_authUser={id:'chjk',name:'김재성',role:'admin'}; saveAll=function(){}; _clxPersist=function(){};
  clientList.length=0; clientList.push(_cliMake('가나상사','111-11-11111','서울','')); clientList.push(_cliMake('다라공업','222-22-22222','서울',''));`); });
 await pg.click('#tabClients'); await pg.waitForTimeout(300);
 const save=async(chk,date)=>pg.evaluate(async([chk,date])=>{ const k=[...document.querySelectorAll('#clxList tr[data-key]')].find(t=>/가나/.test(t.dataset.key)).dataset.key; clxToggle(k); await new Promise(r=>setTimeout(r,150)); const c=document.querySelector('#clxForm .clx-closed-on'), d=document.querySelector('#clxForm .clx-f[data-k="closed"]'); if(date!==null){ d.value=date; clxClosedDate(d); } if(chk!==null){ c.checked=chk; clxClosedChk(c); } clxSave(document.getElementById('clxForm').dataset.orig); await new Promise(r=>setTimeout(r,150)); clxCancel(); await new Promise(r=>setTimeout(r,100)); window._cliClosedBump(); return __T("clientInfo[_cliKey(clientList[0])].closed"); },[chk,date]);
 ok(await save(true,null)==='Y', '체크만 하면 날짜 없이 폐업(Y)');
 const row=await pg.evaluate(()=>{ const t=[...document.querySelectorAll('#clxList tr[data-key]')].find(t=>/가나/.test(t.dataset.key)); const td=t.querySelector('td'); return [t.className, td.innerText.replace(/\s+/g,' '), getComputedStyle(td).color, getComputedStyle(td).backgroundColor]; });
 ok(row[0]==='clx-closed' && row[1]==='가나상사 폐업' && row[2]==='rgb(153, 27, 27)' && row[3]==='rgb(243, 244, 246)', '목록: 흐린 바탕 + 진한 적색, 날짜 없이 [폐업] '+row.join(' | '));
 ok(await pg.evaluate(()=>window._cliClosedChip('가나상사'))===' <span class="cli-closed" title="폐업">폐업</span>', '다른 화면 [폐업] 표시');
 ok(await save(null,'2026-10-01')==='2026-10-01', '날짜 넣으면 날짜로 저장(체크 자동)');
 ok(await save(false,null)==='', '체크 풀면 영업 중으로');
 ok(errs.length===0, '페이지 오류 없음 '+errs.slice(0,2).join(' | '));
 console.log(pass+' pass / '+fail+' fail'); fs.unlinkSync(tmp); await b.close(); process.exit(fail?1:0);
})();
