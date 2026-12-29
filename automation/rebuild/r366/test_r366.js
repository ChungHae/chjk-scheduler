// r366 테스트 — 빈 품번 채우기 · 부속품 이름 · 메일 창 직접 입력. 사용: node test_r366.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path'), os=require('os');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e).slice(0,900))); };
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'r366-')),'h.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await (await br.newContext({timezoneId:'Asia/Seoul',viewport:{width:1000,height:700},deviceScaleFactor:2})).newPage(); pg.setDefaultTimeout(5000); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; window._sv=0; saveAll=function(){ window._sv++; }; _qPriceIdx={}; _qSmcSet={}; _qRows=[]; optDict={series:{},tok:{}}; 1`);
  const names=async(mk,L)=>T(`(${JSON.stringify(L)}).map(function(p){ var d=_qsmOf({spec:p},${JSON.stringify(mk)}); return d?d.name:''; })`);
  const chk=async(m,mk,L)=>{ const g=await names(mk,L.map(x=>x[0])); const bad=L.map((x,i)=>[x[0],g[i],String(x[1])]).filter((x,i)=>!(L[i][1]===''?x[1]==='':L[i][1].test(x[1]))); ok(!bad.length,m+' ('+L.length+')',bad); };
  await chk('SMC 부속품은 본체 이름으로 나오지 않는다',{cls:'SMC'},[['SY100-30-4A-6',/밸브용 부속품/],['SY3000-26-9A',/밸브용 부속품/],['AF30P-060S',/교체 부품/],['CDQ2B32-PS',/패킹/],['CQ-L032',/실린더용 부속품/],['MXS-AS8',/테이블용 부속품/],['AFF-EL4B',/엘리먼트/],['KT-VBA10A-1',/증압 밸브용/]]);
  await chk('SMC 본체 이름은 그대로',{cls:'SMC'},[['SY5120-5LZD-01',/^5포트 솔레노이드/],['VQ2100-51',/^5포트 솔레노이드/],['VQC4100-51',/^5포트/],['AF30-03',/^에어 필터$/],['CDQ2B32-20DZ',/^박형 실린더/],['MXS8-20',/테이블$/],['VBA10A-02',/^증압 밸브$/],['AP100-02',/압력 조정/]]);
  await chk('TPC',{cls:'',name:'TPC'},[['PU2-02',/./],['TPU0640',/우레탄 튜브/],['ZZZ1','']].slice(1));
  await chk('NITTA 유압',{cls:'NITTA'},[['SE06-06',/호스용 피팅/],['010-04-04',/어댑터/],['LB70-04',/수지 호스/],['VHN4-4F',/커플러/]]);
  await chk('CDC 같은 글자 구분',{cls:'CDC'},[['CA 0050',/에어건/],['CA 1/2',/캠록/],['CC 4x2-01',/투터치/],['HPF 04',/POM/],['HPF 20',/에어 커플러/],['SPC 04-01',/스톱/],['S-PC 0401',/스테인리스/],['MEVU 04',/급속 배기/],['SCPW 06',''],['XX 01','']]);
  // CDC 공식 사이트의 모델명 전부
  const site=fs.readFileSync(path.join(__dirname,'cdc_site.tsv'),'utf8').trim().split('\n').map(l=>l.split('\t')), K=[[/POM-(메트릭|인치|라지|스틸)/,/POM/],[/신형 M 원터치|원터치 피팅\(표준형\)/,/원터치 피팅|튜브 마개/],[/철 닛블/,/철 니플/],[/브라스 닛블/,/황동 니플/],[/서스 닛블|SUS 304 유압/,/스테인리스.*니플/],[/볼밸브/,/볼 밸브/],[/쇽업/,/쇼크/],[/압력게이지/,/압력 게이지/],[/호스밴드/,/밴드/],[/스피드 컨트롤러/,/스피드 컨트롤러/],[/분배구/,/분배구/],[/PPSU/,/PPSU/],[/구리스/,/그리스/]];
  const S=[]; site.forEach(x=>{ const k=K.find(k=>k[0].test(x[2])), code=x[1].split(/[ /(]/)[0].split('-')[0].replace(/\d.*$/,''); if(k) (x[4]||'').split('|').forEach(m=>{ if(m&&!/Search|^(PT|[RG]) \d/.test(m)&&m.replace(/[ -]/g,'').startsWith(code)) S.push([m,k[1]]); }); }); await chk('CDC 공식 사이트 모델과 제품 분류가 같다',{cls:'CDC'},S);
  // 직접 입력
  await T(`window.L=function(s,m){ return {vid:'v1',vname:'가나다정밀(주)',spec:s,mk:m,name:'',qty:2,e:1000,buy:600,sell:700,disc:'',eta:''}; }; _qCart=[L('SY5120-5LZD-01','SMC'),L('XX-01/A.2','CDC'),L('ABC-100','기타'),L('ABC-100','기타')]; var d=document.createElement('div'); d.id='bx'; d.style.cssText='position:fixed;z-index:99999;left:0;top:0;width:680px;background:#fff;padding:16px'; d.innerHTML='<input type="checkbox" id="mlAttHtml" checked><div id="mlHtmlMiss" style="font-size:12px;color:#6b7280;line-height:1.5"></div>'; document.body.appendChild(d); qsmMissShow()`);
  ok(await pg.locator('.qsm-in').count()===2&&/1\/4품목/.test(await pg.textContent('#mlHtmlMiss')),'요약 없는 품번만, 같은 품번은 한 줄');
  if(shots) await pg.locator('#bx').screenshot({path:path.join(shots,'r366_input.png')});
  await pg.locator('.qsm-in').first().fill('황동 이음쇠 <b>'); await pg.getByText('설명 저장').click();
  const sum=await T(`JSON.stringify(optDict.sum)`); ok(await T('window._sv')===1&&!Object.keys(JSON.parse(sum)).some(k=>/[.#$\/\[\]]/.test(k)),'저장되고 저장 열쇠가 안전하다',sum);
  ok(await pg.locator('.qsm-in').count()===1&&/&lt;b&gt;/.test(await T(`_qsmHtml(_qCart[1],_qhMakerOf(_qCart[1]))`)),'적은 설명이 견적서에 나오고 코드로 읽히지 않는다');
  ok((await names({cls:'CDC',name:'CDC'},['XX-01/A.3','XX-01']))+''===',','다른 품번에는 번지지 않는다');
  await T(`_authUser.role='viewer'; qsmMissShow()`); ok(await pg.locator('.qsm-in').count()===0,'조회 전용 계정에는 입력칸이 없다'); await T(`qsmSumSave()`); ok(await T('window._sv')===1,'조회 전용 계정은 저장되지 않는다');
  ok(!errs.length,'오류 없음',errs); console.log(pass+'/'+(pass+fail)); await br.close(); process.exit(fail?1:0);
})();
