// r360 테스트 — CDC·NITTA MOORE·CONVUM 제품 요약. 사용: node test_r360.js <index.html> [스크린샷 폴더]
// maker_checked.tsv = 메이커 · 품번 · 제조사 카탈로그의 구분(장 제목). 이름 종류가 구분과 어긋나면 실패한다.
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path'), os=require('os');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e).slice(0,900))); };
const KEY=[[/2차전지/,/BATTERY/],[/튜브 릴/,/Spatter/],[/스피드 컨트롤러/,/SPEED|Speed Controller/],[/스테인리스.*(피팅|커플러)|퀵실 \(스테인리스/,/STAINLESS|COUPLER|stainless|CSE/],[/케미피트/,/Chemifit/],[/황동 원터치/,/BRASS ONE|Brass body/],[/소형 원터치/,/Mini/],[/원터치 피팅|튜브 연결관|튜브 마개/,/ONE-TOUCH|PushOne|Chemifit C1/],[/투터치/,/TWO-TOUCH/],[/퀵실/,/QuickSeal/],[/커플러/,/COUPLER|Coupler/],[/핸드 밸브/,/HAND/],[/볼 밸브/,/BALL|Ball/],[/체크 밸브/,/CHECK/],[/스톱/,/STOP/],[/소음기/,/SILENCER|サイレンサ/],[/에어건/,/AIR GUN/],[/쿨런트/,/OIL/],[/튜브 커터/,/TUBE|Cutter/],[/튜브/,/TUBE|Tubing|Cutter/],[/이젝터용 압력|압력 센서|미차압/,/圧力センサ/],[/이젝터/,/エジェクタ/],[/비접촉/,/非接触/],[/2단 주름/,/2段じゃばら/],[/3단 주름/,/3段/],[/링 진공/,/リング/],[/스펀지/,/独泡/],[/필름용/,/フィルム/],[/장원형/,/長円/],[/원통물/,/円筒/],[/회전형/,/首振/],[/회전 방지/,/回り止め/],[/평형 진공|평형\)/,/平形|油溝|高耐久/],[/박형/,/薄形/],[/진공 패드/,/パッド/],[/진공 필터/,/フィルタ/],[/핸드/,/ハンド/],[/펌프/,/ポンプ/]];
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'r360-')),'h.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await (await br.newContext({timezoneId:'Asia/Seoul'})).newPage(); pg.setDefaultTimeout(5000); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(1500);
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), one=(m,p)=>T(`_qsmOf({spec:${JSON.stringify(p)}},{cls:'${m}'})`);
  const L=fs.readFileSync(path.join(__dirname,'maker_checked.tsv'),'utf8').trim().split('\n').map(l=>l.split('\t'));
  const got=await T(`(${JSON.stringify(L)}).map(function(x){ var d=_qsmOf({spec:x[1]},{cls:x[0]}); return d&&d.name; })`);
  ok(!got.filter(x=>!x).length,'카탈로그 품번 '+L.length+'개 모두 요약이 있다',L.filter((x,i)=>!got[i]));
  let n=0; const bad=[]; L.forEach((x,i)=>{ const k=got[i]&&KEY.find(k=>k[0].test(got[i])); if(!k) return; n++; if(!k[1].test(x[2])) bad.push([x[1],got[i],x[2]]); }); ok(!bad.length&&n>L.length*0.9,'제품 종류가 카탈로그 구분과 같다 ('+n+'개 대조)',bad);
  const pa=[await one('CDC','PA 0640'),await one('CDC','PA 06-01'),await one('CDC','PH 20'),await one('CDC','PH 06-01')].map(x=>x.name); ok(/나일론 튜브/.test(pa[0])&&/분기/.test(pa[1])&&/커플러/.test(pa[2])&&/밴조/.test(pa[3]),'같은 글자라도 크기로 구분 (PA·PH)',pa);
  const mk=[await one('CONVUM','PCG-20'),await one('CDC','PC0601'),await one('NITTA','PL-4-6×4'),await one('CDC','PL0601')].map(x=>x.name); ok(/주름/.test(mk[0])&&/직선/.test(mk[1])&&/클린 튜브/.test(mk[2])&&/엘보/.test(mk[3]),'같은 코드라도 메이커별로 다르게',mk);
  ok((await one('CONVUM','BMC22S10HS')).name===(await one('CONVUM','MC22S10HS')).name,'국내 CONVUM 품번의 앞 B');
  ok((await T(`[['CDC','XX 01'],['CDC','MEVU 04'],['NITTA','NMP-1'],['CONVUM','VBB-1'],['CDC','PCX 01'],['','PC 0601']].filter(function(x){return _qsmOf({spec:x[1]},{cls:x[0]});}).length`))===0,'확인 안 된 품번·모르는 메이커는 비워 둔다');
  if(shots){ await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; saveAll=function(){}; _nyLoadAssets=async function(){return {};}; _qPriceIdx={}; _qSmcSet={}; _qRows=[]; _qQuoteNo='가나다정밀(주)-20261229-01'; _qCart=[['CDQ2B32-20DZ','SMC'],['PC 0601','CDC'],['NSC 06-01','CDC'],['U2-4-6×4','NITTA MOORE'],['EL6-PT1/8','NITTA MOORE'],['PFG-20A','CONVUM'],['CV-15HS','CONVUM']].map(function(x){return {vid:'v1',vname:'가나다정밀(주)',spec:x[0],mk:x[1],name:'',qty:2,e:1000,buy:600,sell:700,disc:'',eta:''};}); 1`); const h=await T(`_qBuildQuoteHtml()`); ok((h.match(/class="ds"/g)||[]).length===7,'네 메이커가 섞인 견적서'); const p2=await br.newPage({viewport:{width:900,height:1000}}); await p2.setContent(h); await p2.screenshot({path:path.join(shots,'r360_html.png')}); }
  ok(!errs.length,'오류 없음',errs); console.log(pass+'/'+(pass+fail)); await br.close(); process.exit(fail?1:0);
})();
