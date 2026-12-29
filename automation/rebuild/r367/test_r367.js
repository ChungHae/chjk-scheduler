// r367 테스트 — 품번 정리. 사용: node test_r367.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){'), tmp=path.join(path.dirname(file),'_h_r367.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(), pg=await (await br.newContext({timezoneId:'Asia/Seoul',viewport:{width:1500,height:800},deviceScaleFactor:shots?2:1})).newPage(); pg.setDefaultTimeout(5000); const errs=[], put=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>{ if(/x\.test/.test(r.request().url())&&r.request().method()!=='GET') put.push(r.request().url()); r.abort(); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), txt=()=>pg.innerText('#apBody'), W=ms=>pg.waitForTimeout(ms);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _fbDbUrl='https://x.test'; window.__MSG=[]; showInfoModal=function(t,m){ __MSG.push(t+' '+m); }; window.__F=[]; _apFetch=function(f){ __F.push(_ap.orig); };
    priceMakers=[{id:'s',name:'SMC',count:8},{id:'c',name:'CDC',count:1},{id:'n',name:'NITTA MOORE',count:2}];
    _priceBlobCache={s:[{spec:'ISE30A-01-N-L',ega:1,st:'차단품'},{spec:'VHS30-03',ega:1},{spec:'WR110-01-X215',ega:5,qr:'1~100',st:'LOT 관리품'},{spec:'WR110-01-X215',ega:4,qr:'101~2,000',st:'LOT 관리품'},{spec:'AS2201F-G01-06A',ega:1},{spec:'AS2201FG-01-06A',ega:2}],c:[{spec:'PC 0601',ega:1}],n:[{spec:'010-8-8',ega:1},{spec:'010-8-8',ega:2}]};
    quoteVendors=[{id:'v1',name:'가'},{id:'v2',name:'나'}]; _qBlobCache={v1:[{spec:'ISE30A-01-N-L',name:'SENSOR'},{spec:'AW20-02BG-A',name:'FRL'},{spec:'HG-SR102',name:'서보모터'},{spec:'HVU 0606',name:'밸브'},{spec:'VHS30-03',name:'<img src=x onerror=alert(1)>'}],v2:[{spec:'ISE30A-01-N-L',name:'SENSOR'},{spec:'HVU06-06',name:'밸브'},{spec:'MR-J4',name:'M',info:{maker:'미쓰비시'}}]};
    _qAllReady=false; _qAllIdx=null; altSugg={}; switchPage('estimate',true); 1`); await W(500); await T(`qSetSubTab('alt'); 1`);
  await pg.click('#qSubAlt >> text=품번 정리'); await W(500); let t=await txt();
  ok(/ISE30A-01-N-L/.test(t)&&/디지털 압력 스위치/.test(t)&&!/VHS30-03/.test(t)&&/차단품 1/.test(t),'차단품만, 종류와 함께',t); ok(/정식 자료|테스트 사이트 자료/.test(t),'어느 자료인지 표시');
  ok((await pg.locator('#ptTbl tbody tr').first().locator('td').nth(2).innerText())==='2','거래처 수');
  if(shots) await pg.screenshot({path:path.join(shots,'r367.png')});
  await pg.click('#apBody >> text=메이커 빈칸'); t=await txt(); const row=async p=>pg.locator('#ptTbl tbody tr',{hasText:p}).first().innerText(); ok(/SMC/.test(await row('AW20-02BG-A'))&&/확인 필요/.test(await row('HG-SR102')),'짐작 메이커와 모르는 것',t); ok(!/MR-J4|VHS30-03/.test(t),'메이커가 있거나 가격표에 있으면 빠짐',t);
  await pg.click('#apBody >> text=표기 확인'); t=await txt(); ok(/HVU 0606  \/  HVU06-06/.test(t.replace(/\u00a0/g,' '))||/HVU 0606\s+\/\s+HVU06-06/.test(t),'원장 표기',t); ok(/AS2201F-G01-06A\s+\/\s+AS2201FG-01-06A[\s\S]*가격이 다름/.test(t)&&/010-8-8/.test(t),'가격 다른 중복',t); ok(!/WR110/.test(t),'수량 구간은 중복이 아니다',t);
  await pg.click('#apBody >> text=/^제품 종류 \\d/'); await pg.click('#ptTbl >> text=디지털 압력 스위치'); ok(/ISE30A/.test(await pg.innerText('#ptTbl')),'종류에서 품번으로');
  await pg.fill('#ptQ','zzz'); ok(/해당하는 품번이 없습니다/.test(await pg.innerText('#ptTbl')),'찾기'); await pg.fill('#ptQ','');
  await T(`window.__X=[]; _ensureXlsxLib=async function(){ window.XLSX={utils:{book_new:function(){return [];},aoa_to_sheet:function(a){return a;},book_append_sheet:function(w,s,n){w.push([n,s.length]);}},writeFile:function(w,f){__X=[w,f];}}; }; ptXlsx()`); const X=await T(`__X`); ok(X[0].length===5&&X[0][0][1]===2&&/^품번 정리/.test(X[1])&&(await T(`_pt.v`))==='one','엑셀',X);
  await pg.click('#ptTbl >> text=대체품 찾기'); await W(200); ok((await T(`_ap.orig`))==='ISE30A-01-N-L'&&(await T(`_pt.on`))===false&&(await T(`__F.length`))===1,'대체품 찾기로 이어짐');
  await pg.click('#qSubAlt >> text=품번 정리'); await pg.click('#apBody >> text=닫기'); ok(!/차단품 1/.test(await txt()),'닫기');
  ok(!put.length,'자료를 쓰지 않는다',put); ok(!errs.length,'화면 오류 없음',errs); console.log(pass+'/'+(pass+fail)); await br.close(); fs.unlinkSync(tmp); process.exit(fail?1:0); })();
