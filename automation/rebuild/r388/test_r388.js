const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
(async()=>{ const f=path.resolve(process.argv[2]); const src=fs.readFileSync(f,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){'); const tmp=path.join(path.dirname(f),'_h_388.html'); fs.writeFileSync(tmp,src);
 const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
 const store={}; let puts=[];
 await pg.route(/^https?:\/\//,async r=>{ const u=r.request().url(); const m=u.match(/_etaTxt\/([^.?]+)\.json/); if(m){ if(r.request().method()==='PUT'){ store[m[1]]=r.request().postData(); puts.push(m[1]); return r.fulfill({status:200,contentType:'application/json',body:store[m[1]]}); } return r.fulfill({status:200,contentType:'application/json',body:store[m[1]]||'null'}); } return r.abort(); });
 await pg.goto('file://'+tmp); await pg.waitForTimeout(1300); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
 const T=c=>pg.evaluate(c2=>window.__T(c2),c);
 await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _fbDbUrl='https://x.test'; quoteVendors=[{id:'v1',name:'테스트상사'}]; switchPage('estimate'); 1`); await pg.waitForTimeout(300); await T(`_qSelectVendorNow('v1', true)`); await pg.waitForTimeout(400);
 const b=await pg.evaluate(()=>{ const a=document.getElementById('qEtaCfgBtn'), p=document.getElementById('qAddBtn'); return [!!a, a&&a.nextElementSibling===p, a&&a.offsetWidth]; }); console.log('btn',JSON.stringify(b));
 await pg.click('#qEtaCfgBtn'); await pg.waitForTimeout(500);
 console.log('modal', await pg.evaluate(()=>{ const o=document.getElementById('etaCfgOverlay'); return o&&getComputedStyle(o).display; }));
 
 await pg.fill('#etaCfg_ok','2~3일 (재고 있음)'); await pg.fill('#etaCfg_short','3주 내외'); await pg.evaluate(()=>qEtaCfgSave()); await pg.waitForTimeout(500);
 console.log('saved', JSON.stringify(store), await T(`JSON.stringify([_SETA_TXT, _SETA_OWN])`));
 // 다른 아이디
 await T(`_authUser={id:'lee',name:'이',role:'user'}; _etaLoadMine(); 1`); await pg.waitForTimeout(300); console.log('other', await T(`JSON.stringify([_SETA_TXT, _SETA_OWN])`));
 await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _etaLoadMine(); 1`); await pg.waitForTimeout(300); console.log('back', await T(`JSON.stringify(_SETA_TXT)`));
 // 자동 문구 반영: 정품번 여유 결과
 console.log('val', await T(`(function(){ var c={spec:'SY3120-5LZD-M5',mk:'SMC',qty:3}; _qCart.push(c); _setaRes[_setaKey(c)]={check:'정품번',stock:'여유',at:Date.now(),pn:'SY3120-5LZD-M5',qty:3}; return _setaVal(c,_setaRes[_setaKey(c)]); })()`));
 console.log(errs.join(' / ').slice(0,300)); await br.close(); fs.unlinkSync(tmp); })();
