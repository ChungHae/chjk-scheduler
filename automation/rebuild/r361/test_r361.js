// r361 테스트 — 대체 제안 (서버는 2026-12-29 실제 SMC 응답 smc_sample.json 으로 대신함). 사용: node test_r361.js <index.html> [스크린샷 폴더] [pdfmake·Pretendard 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), shots=process.argv[3], cdn=process.argv[4]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e))); };
const L=JSON.parse(fs.readFileSync(path.join(__dirname,'smc_sample.json'),'utf8')); const SP=L.spec, ST={}; L.alt.items.forEach(x=>ST[x.pn]=x);
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){'); const tmp=path.join(path.dirname(file),'_h_r361.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await (await br.newContext({timezoneId:'Asia/Seoul',viewport:{width:1600,height:1000},acceptDownloads:true})).newPage(); pg.setDefaultTimeout(5000); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  const calls=[]; let mode='';
  await pg.route(/^https?:\/\//, async r=>{ const u=r.request().url(), H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};
    if(cdn){ const f=(u.match(/(pdfmake\.min\.js|Pretendard-(?:Regular|Bold)\.otf)$/)||[])[1]; if(f) return r.fulfill({headers:H,path:path.join(cdn,f)}); }
    if(!/w\.test\//.test(u)) return r.abort(); if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:H});
    const b=JSON.parse(r.request().postData()), p=new URL(u).pathname; calls.push([p,b]);
    if(mode==='old') return r.fulfill({status:404,headers:H,json:{ok:false,error:'not found'}});
    if(p==='/smc/alt'){ const c=b.find?L.alt.items.filter(x=>x.cand).map(x=>x.pn):[]; const a=[...new Set([b.pn,...b.add,...c])]; return r.fulfill({headers:H,json:{ok:true,found:c.length,items:a.map(q=>Object.assign({},ST[q]||{pn:q,stock:'없음',check:'생성불가/공급불가 품번'},{qty:b.qty,cand:c.includes(q)}, (mode==='low'&&q==='VXZ252JA')?{stock:'부족'}:{}))}}); }
    if(p==='/smc/spec') return r.fulfill({headers:H,json:{ok:true,spec:Object.fromEntries(b.pns.map(q=>[q,SP[q]||[]]))}});
    if(p==='/send') return r.fulfill({headers:H,json:{ok:true}}); r.abort(); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), W=ms=>pg.waitForTimeout(ms), txt=()=>pg.innerText('#qSubAlt');
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; _fbDbUrl='https://x.test'; window.__S=0; saveAll=function(){__S++;}; debouncedFbSave=function(){}; doFbSave=function(){}; window.__MSG=[]; showInfoModal=function(t,m){ __MSG.push(t+' '+m); }; window.__CF=0; showConfirmModal=function(t,m,f){ __CF++; __MSG.push(m); if(window.__YES) f(); };
    _mailLoadCfg=async function(){ return {url:'https://w.test/',key:'K',cc:''}; }; quoteVendors=[{id:'v1',name:'가나다정밀(주)'}]; _qCurId='v1'; _qAllReady=true; _qAllIdx={}; altSugg={};
    _qPriceIdx={}; _qSmcSet={}; ['VXZ242GA','VXZ252JA','KQ2T06-00A'].forEach(function(p){ var k=_qNorm(p); _qSmcSet[k]=1; _qPriceIdx[k]={spec:p,maker:'SMC',isSMC:true,e:1000,buy:600}; });
    window.RW_=function(s,q,x){ return Object.assign({vid:'v1',vname:'가나다정밀(주)',spec:s,name:'품목',qty:q||1,e:1000,buy:600,sell:800,disc:'',eta:''},x||{}); };
    switchPage('estimate',true); 1`); await W(300); await T(`_qCurId='v1'; _qRows=[]; _qCart=[RW_('KQ2T06-00A',5),RW_('VXZ242GA',10),RW_('KQ2T06-00A',2)]; renderQCart(); 1`);
  // 우클릭 → 대체품 찾기
  await pg.locator('#qCart tbody tr').nth(1).locator('input[data-mf="spec"]').click({button:'right'}); await pg.click('#qSpecMenu >> text=대체품 찾기'); await W(900);
  let t=await txt(); ok(calls[0][1].pn==='VXZ242GA'&&calls[0][1].qty===10&&calls[0][1].find===true,'견적 줄의 품번과 수량이 넘어간다',calls[0]); ok(calls.filter(c=>c[0]==='/smc/spec').every(c=>c[1].pns.length<=8),'사양은 8개씩 나눠 받는다');
  const row=p=>pg.locator('#qSubAlt tbody tr').filter({has:pg.locator('b',{hasText:new RegExp('^'+p+'$')})}).first(), order=await pg.$$eval('#apBody table:not(.ap-cmp) tbody td:nth-child(2) b',a=>a.map(x=>x.textContent)); console.log('   순서',order.join(' '));
  ok(order.includes('VXZ252JA')&&!order.includes('VXZ242GF'),'재고 여유인 후보만 먼저',order); ok(order.indexOf('VXZ252JA')<order.indexOf('VXZ242FA'),'재질이 다른 후보는 뒤로');
  let d=await row('VXZ252JA').innerText(); ok(/구경 1\/2 → 3\/4/.test(d)&&/15A → 20A/.test(d)&&!/재질/.test(d)&&!/나사/.test(d),'원품과 다른 점',d); ok(/재질 SUS → C37/.test((await row('VXZ242FA').innerText())),'재질 차이 표시',await row('VXZ242FA').innerText());
  await pg.click('text=재고 부족·없음도 보기'); ok((await row('VXZ242GF').innerText()).includes('부족'),'부족도 보기'); await pg.click('text=재고 부족·없음도 보기');
  // 고르기
  for(const p of ['VXZ252JF','VXZ252JA','VXZ252JG']) await row(p).locator('input[type=checkbox]').click(); await pg.locator('.ap-cmp th',{hasText:'VXZ252JA'}).locator('input').click();
  await pg.fill('[aria-label="VXZ242GA 소비전력"]','7 W'); await pg.fill('[aria-label="VXZ252JA 소비전력"]','10.5 W'); await pg.fill('[aria-label="VXZ252JF 소비전력"]','7 W');
  await pg.fill('[aria-label="확인할 점"]','높이가 11mm 커지므로 설치 공간을 확인해 주세요.\n소비전력이 7W에서 10.5W로 늘어납니다.'); await pg.fill('[aria-label="추가 부품"]','SUS 레듀싱 부싱 R3/4×Rc1/2, 20개'); await pg.fill('[aria-label="VXZ252JA 예: 배선 그대로"]','배선 그대로, 배관만 부싱 추가');
  const img='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC'; await pg.locator('.ap-img input').nth(1).setInputFiles({name:'a.png',mimeType:'image/png',buffer:Buffer.from(img.split(',')[1],'base64')}); await W(300);
  await pg.locator('.ap-cmp tr',{hasText:'관접속나사'}).locator('.ap-x').click();
  let D=await T(`JSON.stringify(_apDoc())`); D=JSON.parse(D); const R=k=>D.rows.find(r=>r.k.indexOf(k)===0);
  ok(D.cols.join()==='VXZ242GA,VXZ252JA,VXZ252JF,VXZ252JG','추천품이 원품 바로 옆',D.cols); ok(D.rows[0].k==='예상 납기'&&D.rows[0].v.join()==='2~4주 예상,물류재고有,물류재고有,물류재고有','납기가 맨 위',D.rows[0]); ok(!!R('외형')&&R('소비전력').d.join()==='false,true,false,false'&&!R('질량'),'적은 항목만 나간다',R('소비전력')); ok(!R('관접속나사')&&!!R('몸체재질')&&(await txt()).includes('관접속나사'),'뺀 항목은 고객 자료에 없음'); ok(D.parts[0].spec==='SUS 레듀싱 부싱 R3/4×Rc1/2'&&D.parts[0].qty===20,'추가 부품 읽기',D.parts);
  if(shots){ await pg.screenshot({path:path.join(shots,'r361_alt.png'),fullPage:true}); }
  if(cdn){ const b=Buffer.from(await T(`_apPdf().then(_blobToB64)`),'base64'); ok(b.length>20000&&b.slice(0,4).toString()==='%PDF','비교표 PDF',b.length); if(shots) fs.writeFileSync(path.join(shots,'r361.pdf'),b); }
  // 메일
  await T(`_mailClientEmails=function(){ return ['buyer@example.com']; }; _mailRemember=function(){ return 0; }; 1`); await pg.click('text=고객에게 보내기'); await W(200);
  if(shots) await pg.screenshot({path:path.join(shots,'r361_mail.png')}); if(!cdn) await pg.uncheck('#apmPdf'); const bt=await pg.inputValue('#apmBody'), tb=await pg.innerText('#apmTbl');
  ok(/가나다정밀\(주\) 담당자님/.test(bt)&&/추천 품번: VXZ252JA/.test(bt)&&/예상 납기: 물류재고有/.test(bt),'메일 본문',bt); ok(!/단가|금액|원\)|800|판매가/.test(bt+tb),'고객 자료에 가격 없음');
  await pg.fill('#apmTo','이상한주소'); await pg.click('#apmBtn'); ok(!calls.some(c=>c[0]==='/send'),'주소 형식 확인'); await pg.fill('#apmTo','buyer@example.com'); await pg.click('#apmBtn'); await W(cdn?2500:500);
  const s=(calls.find(c=>c[0]==='/send')||[])[1]||{}; ok(/VXZ242GA 대체품 제안/.test(s.subject)&&/<table/.test(s.html)&&(!cdn||s.attachments[0].name==='대체품 비교 VXZ242GA.pdf'),'견적서와 별도로 발송',[s.subject,(s.attachments||[]).map(a=>a.name)]);
  const sv=()=>T(`(altSugg[_qNorm('VXZ242GA')]||[]).slice(-1)[0]`); let h=await sv(); ok(h&&h.prop.sent.length===1&&h.prop.rec==='VXZ252JA'&&!h.prop.img&&!JSON.stringify(h).includes('data:'),'보낸 기록과 함께 저장(그림 제외)');
  // 견적에 넣기
  await pg.click('#qSubAlt >> text=견적에 넣기'); await W(200); let C=await T(`_qCart.map(function(c){ return [c.spec,c.qty,!!c.altOff,c.altOf||'',c.eta,c.disc]; })`);
  ok(C.length===5&&C[1][2]&&C[2][0]==='VXZ252JA'&&C[2][1]===10&&/납기 물류재고有 · 대안: VXZ252JF, VXZ252JG/.test(C[2][4])&&C[3][0].startsWith('SUS')&&C[3][1]===20,'견적: 원품 제외, 대체품과 부품 줄',C);
  await T(`qSetSubTab('alt')`); await pg.click('#qSubAlt >> text=견적에 넣기'); await W(200); ok((await T(`_qCart.length`))===5,'다시 넣으면 바뀌고 늘지 않는다'); await T(`qAltCancel(1)`); C=await T(`_qCart.map(function(c){return c.spec+(c.altOff?'x':'')+c.disc;}).join()`); ok(C==='KQ2T06-00A,VXZ242GA,KQ2T06-00A','변경 제안 취소로 되돌리기',C);
  // 저장된 제안 다시 쓰기: 재고 새로 조회, 추천품 재고가 줄면 확인
  await T(`_ap=_apNew('',1); _apMem={}; qSetSubTab('alt')`); mode='low'; let n=calls.length; await pg.selectOption('#qSubAlt select','VXZ242GA'); await W(600); ok(calls.length>n&&/저장한 제안을 불러왔고 재고는 새로/.test(await txt())&&(await T(`_ap.rec+_ap.man[0].v['VXZ242GA']+_apStk('VXZ252JA')`))==='VXZ252JA7 W부족','저장된 제안은 재고만 새로',await T(`_ap.rec+_apStk('VXZ252JA')`));
  await pg.click('#qSubAlt >> text=비교표 PDF'); ok((await T(`__CF`))===1,'추천품 재고가 부족하면 물어본다'); mode='';
  // 없는 품번 · 목록에 없는 품번 추가 · 옛 서버 · 조회 전용
  await pg.fill('#apPn','ZZZ99999'); await pg.press('#apPn','Enter'); await W(500); ok(/정품번으로 확인되지 않았습니다/.test(await txt()),'없는 품번 경고'); await pg.locator('#apBody tbody input[type=checkbox]').first().click(); await T(`__MSG=[]; apMail()`); ok(/사양을 확인하지 못한/.test((await T(`__MSG`))[0]||''),'확인 안 된 원품은 내보내지 않는다',await T(`__MSG`));
  await pg.fill('#apPn','VXZ242GA'); await pg.press('#apPn','Enter'); await W(400); ok((await T(`_ap.rec`))==='VXZ252JA','다른 품번을 보고 와도 작성하던 내용 유지'); n=calls.length; await pg.fill('#apAddPn','vxz999xx'); await pg.press('#apAddPn','Enter'); await W(400); ok(calls[n][1].find===false&&calls[n][1].add.includes('VXZ999XX')&&/VXZ999XX/.test(await txt()),'품번 추가',calls[n]);
  mode='old'; await pg.click('text=대체품 찾기 >> visible=true'); await W(300); ok(/v13/.test(await txt()),'옛 서버 안내',(await txt()).slice(0,200)); mode='';
  await T(`_authUser.role='viewer'; __MSG=[]; apToQuote(); apMail(); 1`); ok((await T(`__MSG.length`))===2&&(await T(`_qCart.length`))===3,'조회 전용은 넣기·보내기 막힘');
  ok(errs.length===0,'화면 오류 없음',errs); console.log(pass+'/'+(pass+fail)); await br.close(); fs.unlinkSync(tmp); process.exit(fail?1:0);
})().catch(e=>{ console.error(e); process.exit(2); });
