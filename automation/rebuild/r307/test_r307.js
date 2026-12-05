// r307 테스트 — 메이커/매입처 구분 (가격표 업로드 열, 견적 작성 표 표시, 견적서 출력에는 없음)
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
const XL='/home/claude/xl/node_modules/xlsx-js-style/dist/xlsx.bundle.js', SHEET='/mnt/user-data/uploads/price_yokota/YOKOTA_가격표_20261205.xlsx';
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r307.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1700,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  if(fs.existsSync(XL) && fs.existsSync(SHEET)){
    await pg.addScriptTag({path:XL}); await pg.evaluate(()=>{ window._xlsxStyleReady=true; });
    const b64=fs.readFileSync(SHEET).toString('base64');
    const res=await pg.evaluate(async b64=>{ const bin=atob(b64); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); window.__f=new File([u],'y.xlsx'); return JSON.stringify(await window.__T('_priceParse(window.__f,"")')); }, b64);
    const by=JSON.parse(res), mk=Object.keys(by);
    ok(mk.length===1 && mk[0]==='YOKOTA' && by.YOKOTA.length===6, '업로드: 메이커 YOKOTA 6행');
    const r0=by.YOKOTA[0];
    ok(r0.src==='청호산업' && r0.name==='SYSTEM WRENCHES', '매입처·품명 열을 따로 읽음: '+r0.src+' / '+r0.name);
    ok(r0.ega===5096000 && r0.buy===5096000, "'매입처' 열이 있어도 매입가는 매입가 열에서 읽음");
    ok(!(r0.extra && (r0.extra['매입처']||r0.extra['품명'])), '매입처·품명이 기타 칸으로 새지 않음');
    // 기존 양식(매입처 열 없음)도 그대로
    const old=await pg.evaluate(async ()=>{ const ws=XLSX.utils.aoa_to_sheet([['메이커','규격','대리점가(E가)','매입가','단위'],['NITTA','AB-1',100,57,'EA']]); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'s'); const u=XLSX.write(wb,{type:'array',bookType:'xlsx'}); window.__f2=new File([u],'o.xlsx'); return JSON.stringify(await window.__T('_priceParse(window.__f2,"")')); });
    const o=JSON.parse(old).NITTA[0]; ok(o.ega===100 && o.buy===57 && !o.src, '기존 양식 업로드는 그대로');
  } else console.log('  (xlsx 라이브러리/시트 없음 — 업로드 파싱 시험 건너뜀)');
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; _qLeaveGuard=function(){return false;}; switchPage('estimate'); quoteVendors=[{id:'v1',name:'대국산기'}]; _qCurId='v1'; 1`);
  await pg.waitForTimeout(300);
  await T(`priceMakers=[{id:'p1',name:'YOKOTA',count:1},{id:'p2',name:'SMC',count:1}]; _priceBlobCache['p1']=[{spec:'TKa-60',name:'SYSTEM WRENCHES',ega:5096000,buy:5096000,src:'청호산업'}]; _priceBlobCache['p2']=[{spec:'SY5120-5LZD-01',ega:38810,extra:{'1DR3확판(개당)':20000}}]; _fbDbUrl='x'; 1`);
  await T(`_qBuildPriceIdx().then(function(){ window.__built=1; }); 1`); await pg.waitForTimeout(300);
  ok(await T(`_qPriceIdx[_qNorm('TKa-60')].maker+'|'+_qPriceIdx[_qNorm('TKa-60')].src`)==='YOKOTA|청호산업', '색인: 메이커 YOKOTA · 매입처 청호산업');
  await T(`_qRows=[{spec:'ZZ-1',name:'원장품',info:{maker:'FESTO',src:'한국상사'}}]; _qCart=[{vid:'v1',vname:'대국산기',spec:'TKa-60',name:'SYSTEM WRENCHES',qty:1,e:5096000,buy:5096000,sell:6000000},{vid:'v1',vname:'대국산기',spec:'SY5120-5LZD-01',name:'밸브',qty:1,e:38810,sell:30000},{vid:'v1',vname:'대국산기',spec:'ZZ-1',name:'원장품',qty:1,sell:100}]; renderQCart(); 1`); await pg.waitForTimeout(300);
  const g=await pg.evaluate(()=>[...document.querySelectorAll('#qCart table.qcart-tbl tbody tr')].slice(0,3).map(tr=>{ const b=tr.querySelector('.q-bd'), s=tr.querySelector('.q-src'); const td=b.closest('td'); const R=e=>e.getBoundingClientRect(); return {bd:b.textContent, src:s?s.textContent:'', inside:!s||(R(s).left>=R(td).left-0.5&&R(s).right<=R(td).right+0.5)}; }));
  ok(g[0].bd==='YOKOTA' && g[0].src==='청호산업', '견적 작성 표: 브랜드 YOKOTA + 매입처 청호산업');
  ok(g[1].bd==='SMC' && g[1].src==='', '매입처가 없는 품번은 브랜드만');
  ok(g[2].bd==='FESTO' && g[2].src==='한국상사', '원장 추가정보의 구매처도 매입처로 표시');
  ok(g.every(x=>x.inside), '매입처 글씨가 칸 안에 있음');
  // 자동완성으로 가격표 행을 고르면 품목·매입처 정보가 따라온다
  ok(await T(`(function(){ var v=_qResolveMatches(_qNorm('tka60'), _qNormH('tka60'))[0]; return v.r.name+'|'+v.r.info.maker+'|'+v.r.info.src; })()`)==='SYSTEM WRENCHES|YOKOTA|청호산업', '가격표 행: 품목·메이커·매입처 정보 포함');
  // 견적서 출력물에는 매입처가 없다
  let html=''; await T(`window.__ph=''; _qPrintDoc=function(h){ window.__ph=h; }; _qPersistQuote=async function(){}; _qQuoteNo='T-1'; 1`);
  try{ await T(`qExportPdf(true); 1`); await pg.waitForTimeout(1200); html=await T(`window.__ph`); }catch(e){}
  ok(html.length>500 && /TKa-60/.test(html), '견적서 출력물 생성됨('+html.length+'자)');
  ok(!/청호산업/.test(html) && !/한국상사/.test(html), '견적서 출력물에 매입처 없음');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  await pg.screenshot({path:path.join(path.dirname(file),'s.png'), clip:{x:0,y:150,width:900,height:330}});
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
