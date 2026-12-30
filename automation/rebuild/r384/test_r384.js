// r384 테스트 — 구품번 → 신품번 안내 (가짜 자료). 사용: node test_r384.js <index.html> [출력 폴더] [라이브러리 node_modules: pdfmake·xlsx-js-style·pretendard]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), out=process.argv[3], lib=process.argv[4]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r384.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await (await br.newContext({viewport:{width:1600,height:900}})).newPage(); pg.setDefaultTimeout(4000);
  const errs=[]; pg.on('pageerror',e=>errs.push(String(e))); await pg.route(/^https?:\/\//,r=>r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), W=ms=>pg.waitForTimeout(ms), R=async()=>JSON.parse(await T(`JSON.stringify(_qCart)`));
  await T(`_authUser={id:'시험',name:'시험',role:'admin'}; _fbDbUrl='https://x.test'; saveAll=debouncedFbSave=doFbSave=function(){}; window.__MSG=[]; showInfoModal=function(t,m){ __MSG.push(t+' '+m); };
    quoteVendors=[{id:'v1',name:'가나다정밀(주)'}]; _qAllReady=true; _qAllIdx={}; _qPriceIdx={};
    window.RW_=function(s,x){ return Object.assign({vid:'v1',vname:'가나다정밀(주)',spec:s,name:'',qty:2,e:null,buy:null,sell:null,disc:'',eta:''},x||{}); };
    switchPage('estimate',true); _qCurId='v1'; _qRows=[{spec:'PSE300A-LDC',name:'압력센서',e:84000,buy:58800,sell:70000,eta:'3~5일'},{spec:'OLD-9',name:'',disc:'NEW-9'}]; _qCart=[RW_('PSE300-LDC'),RW_('KQ2T06-00A',{e:2220,buy:890,sell:1200}),RW_('')]; renderQCart(); 1`); await W(300);
  const N=i=>pg.locator(`#qCart input[data-npn="${i}"]`);
  ok(await N(0).count()===1&&await N(1).count()===0&&await N(2).count()===0,'가격을 못 찾은 줄에만 신품번 칸');
  if(out) await pg.screenshot({path:path.join(out,'r384_before.png')});
  await N(0).click(); ok(await N(0).evaluate(e=>document.activeElement===e),'누르면 커서가 그 칸에 있다');
  await pg.keyboard.type('PSE300A-LDC'); await pg.keyboard.press('Enter'); await W(200); let q=await R();
  ok(q[0].spec==='PSE300A-LDC'&&q[0].oldpn==='PSE300-LDC'&&q[0].e===84000&&q[0].sell===70000&&q[0].qty===2,'규격은 신품번, 구품번 보관, 신품번 가격이 채워짐',q[0]);
  ok(await N(0).inputValue()==='PSE300-LDC','화면에 구품번 표시'); if(out) await pg.screenshot({path:path.join(out,'r384_after.png')});
  await T(`qUndo();1`); q=await R(); ok(q[0].spec==='PSE300-LDC'&&!q[0].oldpn&&q[0].e==null,'실행 취소',q[0]);
  // 직접 적은 값은 지우지 않는다 (신품번이 가격표에 없을 때)
  await T(`_qCart=[RW_('PSE310-B',{e:69220,buy:48460,sell:55000,name:'센서',eta:'2주'}),RW_('OLD-9',{disc:'NEW-9'}),RW_('ZZZ-1')]; __MSG=[]; renderQCart(); 1`);
  ok(await N(0).count()===0&&await N(1).count()===1,'단종/변경 줄에도 칸이 보인다');
  await pg.locator('#qCart tbody tr').nth(0).locator('td').first().click({button:'right'}); await pg.click('text=신품번 안내 적기'); await pg.keyboard.type('PSE310A-B'); await pg.keyboard.press('Tab'); await W(200); q=await R();
  ok(q[0].spec==='PSE310A-B'&&q[0].oldpn==='PSE310-B'&&q[0].sell===55000&&q[0].e===69220&&q[0].name==='센서'&&/신품번 가격 확인/.test(await T(`__MSG.join()`)),'우클릭으로 적기, 적힌 가격 유지하고 확인 안내',[q[0],await T(`__MSG.join()`)]);
  await N(1).fill('NEW-9'); await N(1).press('Enter'); await W(100); q=await R(); ok(q[1].spec==='NEW-9'&&!q[1].disc&&q[1].oldpn==='OLD-9','단종/변경 줄을 신품번 줄로 바꾼다',q[1]);
  await N(2).fill('zzz-1'); await N(2).press('Enter'); await W(100); ok(!(await R())[2].oldpn,'같은 품번은 무시');
  await N(1).fill(''); await N(1).press('Enter'); await W(100); q=await R(); ok(!q[1].oldpn&&q[1].spec==='NEW-9','구품번을 비우면 안내만 빠진다',q[1]);
  const sp=pg.locator('#qCart input[data-mf="spec"]').nth(0); await sp.fill('QQQ-7'); await sp.press('Tab'); await W(200); q=await R(); ok(!q[0].oldpn&&q[0].spec==='QQQ-7','규격을 다른 품번으로 바꾸면 옛 안내가 남지 않는다',q[0]);
  await T(`__MSG=[]; renderQCart(); 1`); const s2=pg.locator('#qCart input[data-mf="spec"]').nth(2); await s2.fill('NOPE-55'); await s2.press('Tab'); await W(200); ok(await N(2).count()===1,'새로 적은 없는 품번에도 칸이 생긴다');
  // 출력
  await T(`_qQuoteNo='가나다-20261230-01'; _qCart=[RW_('PSE300A-LDC',{oldpn:'PSE300-LDC',name:'압력센서',e:84000,buy:58800,sell:70000}),RW_('VQZ2151B-5YZ1-02-LONG-X240',{oldpn:'VQZ2151-5YZ1-02-LONG-X240-OLD',name:'밸브',sell:1000}),RW_('KQ2T06-00A',{sell:1200})]; renderQCart(); _nyLoadAssets=async function(){return {};}; 1`);
  const html=await pg.evaluate(()=>window.__T(`_qBuildQuoteHtml()`)).then(x=>typeof x==='string'?x:JSON.stringify(x)); ok((html.match(/구품번 /g)||[]).length===2&&html.includes('구품번 PSE300-LDC → 신품번'),'HTML 견적서에 안내');
  const pr=await pg.evaluate(async()=>{ let h=''; window.__T(`_qPrintDoc=function(x){ window.__PR=x; }`); await qExportPdf(true); return window.__PR||h; }); ok((pr.match(/구품번 /g)||[]).length===2,'인쇄 견적서에 안내'); if(out) fs.writeFileSync(path.join(out,'print.html'),'<meta charset=utf-8>'+pr);
  const dd=await T(`JSON.stringify(_qBuildPdfDoc({}))`); ok((dd.match(/구품번 /g)||[]).length===2,'받는 PDF 에 안내');
  if(lib){ await pg.addScriptTag({path:path.join(lib,'xlsx-js-style/dist/xlsx.bundle.js')}); const x=await T(`(function(){ var w=_qBuildQuoteSheetWb(), s=w.Sheets[w.SheetNames[0]]; return JSON.stringify(Object.keys(s).filter(function(k){return s[k]&&/구품번/.test(String(s[k].v||''));}).map(function(k){return [s[k].v,s[k].s.alignment.wrapText];})); })()`); ok(JSON.parse(x).length===2&&JSON.parse(x)[0][0]==='PSE300A-LDC\n(구품번 PSE300-LDC → 신품번)'&&JSON.parse(x)[0][1]===true,'고객용 엑셀에 안내',x);
    await pg.addScriptTag({path:path.join(lib,'pdfmake/build/pdfmake.min.js')}); const f=n=>fs.readFileSync(path.join(lib,'pretendard/dist/public/static/Pretendard-'+n+'.otf')).toString('base64');
    const b=await pg.evaluate(async([r,b])=>{ pdfMake.vfs={'r.otf':r,'b.otf':b}; pdfMake.fonts={P:{normal:'r.otf',bold:'b.otf',italics:'r.otf',bolditalics:'b.otf'}}; const d=window.__T(`_qBuildPdfDoc({font:'P'})`); return await new Promise(z=>pdfMake.createPdf(d.docDef||d).getBase64(z)); },[f('Regular'),f('Bold')]); fs.writeFileSync(path.join(out,'quote.pdf'),Buffer.from(b,'base64')); }
  ok(errs.length===0,'스크립트 오류 없음',errs); await br.close(); fs.unlinkSync(tmp); console.log(pass+'/'+(pass+fail)); process.exit(fail?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
