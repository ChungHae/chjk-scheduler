// r324 테스트 — 원장 저장이 서버 최신본에 '바뀐 줄만' 합쳐지는지 (가짜 Firebase)
// 사용: node test_r324.js <html>
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const fs=require('fs');
const FILE=process.argv[2];
(async()=>{
 const src=fs.readFileSync(FILE,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
 fs.writeFileSync('/tmp/r324h.html',src);
 const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1500,height:950}});
 const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
 let ledger=[];
 await pg.route('**/*', async r=>{ const u=r.request().url(); if(u.startsWith('file://')) return r.continue();
   if(u.startsWith('https://fb.test/')){ const m=r.request().method();
     if(/_quote\/v1\.json/.test(u)){ if(m==='PUT'){ ledger=JSON.parse(r.request().postData()); return r.fulfill({status:200,contentType:'application/json',body:r.request().postData()}); } return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(ledger)}); }
     return r.fulfill({status:200,contentType:'application/json',body:'null'}); }
   return r.abort(); });
 await pg.goto('file:///tmp/r324h.html'); await pg.waitForTimeout(2500);
 await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
 const T=c=>pg.evaluate(c2=>window.__T(c2),c);
 await T(`_authUser={id:'kjs',name:'김재성',role:'master'}; _fbDbUrl='https://fb.test'; _fbFetch=function(u,o){ return fetch(u,o); }; saveAll=function(){}; showInfoModal=function(t,m){ window.__modal=(t||'')+' / '+(m||''); }; quoteVendors=[{id:'v1',name:'가나상사',count:3}];`);
 await pg.click('.page-tab[data-page="estimate"]'); await pg.waitForTimeout(400);
 const base=()=>[{spec:'AAA-1',name:'품목1',e:1000,buy:700,sell:800},{spec:'BBB-2',name:'품목2',e:2000,buy:1400,sell:1600},{spec:'CCC-3',name:'품목3',e:3000,buy:2100,sell:2400}];
 let pass=0, fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('✓',m);} else {fail++;console.log('✗',m,'\n   ledger=',JSON.stringify(ledger));} };
 const L=k=>ledger.find(r=>r.spec===k);
 const closeSave=async()=>{ await pg.click('#qLedgerOverlay button:has-text("닫기")'); await pg.waitForTimeout(300); await pg.evaluate(()=>{ const o=document.getElementById('qlmExitOv'); if(o&&o.style.display==='flex') [...o.querySelectorAll('button')].find(x=>x.textContent.trim()==='저장').click(); }); await pg.waitForTimeout(700); };
 const openLm=async()=>{ await T(`qOpenLedger()`); await T(`qLedgerOpenVendor('v1')`); await pg.waitForTimeout(500); };

 // 1) 원장 관리: 칸 수정 → 닫기 → 저장
 ledger=base(); await openLm();
 await pg.locator('#qlmTable tbody tr[data-i="0"] input.qlm-in').nth(1).click(); await pg.keyboard.type('X');
 await closeSave(); ok(L('AAA-1')&&/X$/.test(L('AAA-1').name) && ledger.length===3, '원장 관리 수정 저장');
 // 2) 원장 관리: 열어 둔 사이 다른 사람이 BBB 를 고치고 DDD 를 추가 → 내가 AAA 를 고쳐 저장해도 남의 변경 유지
 ledger=base(); await openLm();
 ledger[1].e=2222; ledger.push({spec:'DDD-4',name:'남이추가',e:4000});
 await pg.locator('#qlmTable tbody tr[data-i="0"] input.qlm-in').nth(1).click(); await pg.keyboard.type('Y');
 await closeSave(); ok(/Y$/.test(L('AAA-1').name) && L('BBB-2').e===2222 && !!L('DDD-4'), '원장 관리 저장이 남의 변경을 되돌리지 않음');
 // 2b) 같은 줄의 다른 칸: 다른 사람이 AAA 비고를 고친 뒤 내가 AAA 판매가를 고쳐 저장 → 둘 다 유지
 ledger=base(); await openLm();
 ledger[0].memo='남의비고';
 await T(`(function(){ var i=_lmRows.findIndex(function(r){return r.spec==='AAA-1';}); _lmRows[i].sell=999; _lmSave(); })()`);
 await closeSave(); ok(L('AAA-1').sell===999 && L('AAA-1').memo==='남의비고', '같은 줄 다른 칸 변경도 유지 (칸 단위 합치기)');
 // 3) 원장 관리: 줄 추가 · 선택 삭제
 ledger=base(); await openLm(); await T(`qLedgerAddRow()`); await pg.waitForTimeout(200);
 await pg.keyboard.type('NEW-9'); await pg.keyboard.press('Tab'); await pg.keyboard.type('새품목'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
 await closeSave(); ok(!!L('NEW-9') && ledger.length===4, '원장 관리 줄 추가 저장');
 await openLm(); const di=await T(`_lmRows.findIndex(function(r){return r.spec==='BBB-2';})`);
 await T(`_lmSel={}; _lmSel[${di}]=1; qLedgerDelSel()`); await pg.waitForTimeout(200);
 await pg.evaluate(()=>{ const b=[...document.querySelectorAll('#confirmOverlay button')].find(x=>/삭제/.test(x.textContent)); if(b) b.click(); }); await pg.waitForTimeout(300);
 await closeSave(); ok(!L('BBB-2') && !!L('NEW-9') && ledger.length===3, '원장 관리 선택 삭제 저장');
 // 4) 견적 화면: 거래처 선택(캐시) → 다른 사람이 CCC 수정 → 견적 화면 규격 수정 저장(_qSaveRows) → CCC 유지
 ledger=base(); await T(`_qBlobCache={}`); await T(`selectQVendor('v1')`); await pg.waitForTimeout(600);
 ledger[2].e=3333;
 await T(`(function(){ var r=_qRows.find(function(x){return x.spec==='AAA-1';}); r.e=1111; return _qSaveRows(); })()`); await pg.waitForTimeout(400);
 ok(L('AAA-1').e===1111 && L('CCC-3').e===3333, '견적 화면 규격 수정 저장이 남의 변경 유지');
 // 5) 견적 화면 규격 삭제 (qDelRow 경로 = _qSaveRows)
 await T(`(function(){ var i=_qRows.findIndex(function(x){return x.spec==='BBB-2';}); _qRows.splice(i,1); return _qSaveRows(); })()`); await pg.waitForTimeout(400);
 ok(!L('BBB-2') && L('CCC-3').e===3333 && ledger.length===2, '견적 화면 규격 삭제 저장');
 // 6) 견적 저장 → 원장 반영: 장바구니 AAA 판매가 변경, 다른 사람이 지운 CCC 는 되살리지 않음
 ledger=base(); await T(`_qBlobCache={}`); await T(`selectQVendor('v1')`); await pg.waitForTimeout(600);
 ledger=ledger.filter(r=>r.spec!=='CCC-3'); ledger[1].e=2929;
 await T(`_qCart=[{vid:'v1',spec:'AAA-1',name:'품목1',e:1000,buy:700,sell:950,qty:1}]; _qFlushLedgerFromCart()`); await pg.waitForTimeout(500);
 ok(L('AAA-1').sell===950 && L('BBB-2').e===2929 && !L('CCC-3'), '견적 저장 원장 반영 (남의 수정·삭제 유지)');
 // 7) 견적 저장: 원장에 없는 새 규격은 추가
 await T(`_qCart=[{vid:'v1',spec:'ZZZ-0',name:'신규',e:500,buy:300,sell:400,qty:1}]; _qFlushLedgerFromCart()`); await pg.waitForTimeout(500);
 ok(!!L('ZZZ-0') && L('ZZZ-0').sell===400 && L('BBB-2').e===2929, '견적 저장 새 규격 원장 추가');
 // 8) 원장 관리 저장 후 견적 화면 _qRows 도 최신
 ok(await T(`_qRows.some(function(r){return r.spec==='ZZZ-0';})`), '견적 화면 원장 목록도 갱신');
 // 9) 읽기 실패면 덮어쓰지 않고 오류 표시
 await T(`window.__modal=''; window.__f=_fbFetch; _fbFetch=function(u,o){ if(!o||!o.method) return Promise.resolve({ok:false,status:503}); return window.__f(u,o); }`);
 const before=JSON.stringify(ledger);
 await T(`_qCart=[{vid:'v1',spec:'AAA-1',name:'품목1',e:1000,buy:700,sell:777,qty:1}]; _qFlushLedgerFromCart()`); await pg.waitForTimeout(400);
 ok(JSON.stringify(ledger)===before && /원장 저장 실패/.test(await T('window.__modal')), '최신본 읽기 실패 시 덮어쓰지 않고 알림');
 await T(`_fbFetch=window.__f`);
 // 10) 견적 엑셀 업로드가 그 업체 원장을 읽어 둔다 (코드 확인)
 ok(src.includes("_qCurId=vid; _qRows=[]; _qBase={};") && src.includes("var _ur=await _qBlobGet(vid)"), '견적 업로드 시 그 업체 원장 로드');
 ok(errs.length===0, '페이지 오류 없음 '+JSON.stringify(errs));
 console.log(`\n${pass} pass / ${fail} fail`); await b.close(); process.exit(fail?1:0);
})();
