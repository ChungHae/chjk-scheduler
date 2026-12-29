// r358 테스트 — HTML 견적서 품번별 제품 요약. 사용: node test_r358.js <index.html> [스크린샷 폴더]
// smc_checked.tsv = SMC WEB Catalog 품번 확인 화면이 돌려준 공식 제품명 (12-29). 이름 분류가 어긋나면 실패한다.
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path'), os=require('os');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e).slice(0,900))); };
const KEY=[[/솔레노이드|파일럿 밸브/,/Solenoid|Valves? Assembly|Plug-in/i],[/매니폴드/,/Manifold/i],[/에어 척/,/Gripper/i],[/그립퍼/,/Gripper/i],[/실린더/,/Cylinder/i],[/튜브/,/Tubing|Bing|Tube/i],[/피팅/,/Fitting/i],[/커플러/,/Coupler/i],[/스피드 컨트롤러/,/Speed Controller/i],[/압력계|차압계/,/Pressure Gauge/i],[/압력 스위치/,/Pressure Switch/i],[/압력 센서/,/Pressure Sensor/i],[/플로 스위치/,/Flow Switch/i],[/이젝터/,/Ejector/i],[/진공 유니트/,/Vacuum Module/i],[/진공 패드/,/Vacuum Pad/i],[/레귤레이터/,/Regulator/i],[/미스트 세퍼레이터/,/Mist Separator/i],[/소음기/,/Silencer/i],[/체크 밸브/,/Check Valve/i],[/급속 배기/,/Quick Exhaust/i],[/쇼크/,/Shock/i],[/플로팅/,/Floating/i],[/오토 스위치/,/Auto Switch/i],[/로터리 테이블/,/Rotary Table/i],[/로터리 액추에이터/,/Rotary Actuator/i],[/슬라이드 테이블/,/Slide Table/i],[/전동/,/Electric|Servo|Controller/i],[/드라이어/,/Dryer/i],[/필터/,/Filter/i],[/서모/,/Thermo/i],[/이오나이저/,/Ionizer/i],[/핑거 밸브/,/Finger/i],[/핸드 밸브/,/Hand Valve/i],[/잔압/,/Residual/i],[/증압/,/Booster/i],[/메커니컬/,/Mechanical/i]];
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'r358-')),'h.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await (await br.newContext({timezoneId:'Asia/Seoul',viewport:{width:1400,height:900}})).newPage(); pg.setDefaultTimeout(5000); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  const L=fs.readFileSync(path.join(__dirname,'smc_checked.tsv'),'utf8').trim().split('\n').map(l=>l.split('\t'));
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; saveAll=function(){}; _nyLoadAssets=async function(){return {};}; _qPriceIdx={}; _qSmcSet={}; _qRows=[]; window.L=function(s,m,n,x){ return Object.assign({vid:'v1',vname:'가나다정밀(주)',spec:s,name:n||'',qty:2,e:1000,buy:600,sell:700,disc:'',eta:'',mk:m},x||{}); }; 1`);
  const got=await T(`(${JSON.stringify(L.map(x=>x[0]))}).map(function(p){ var d=_qsmOf({spec:p},{cls:'SMC'}); return d&&[d.name,d.use]; })`);
  const miss=L.filter((x,i)=>!got[i]).map(x=>x[0]); ok(!miss.length,'SMC 공식 조회가 되는 '+L.length+'개 품번 모두 요약이 있다',miss);
  const bad=[]; let chk=0; L.forEach((x,i)=>{ if(!got[i]) return; const k=KEY.find(k=>k[0].test(got[i][0])); if(!k) return; chk++; if(!k[1].test(x[1])) bad.push([x[0],got[i][0],x[1]]); }); ok(!bad.length&&chk>380,'제품 종류가 공식 이름과 같다 ('+chk+'개 대조)',bad);
  ok(await T(`_qsmOf({spec:'MEVU04'},{cls:'CDC'})===null&&_qsmOf({spec:'AS1201F-M5-06A'},{cls:''})===null&&_qsmOf({spec:'QQ999-1'},{cls:'SMC'})===null&&_qsmOf({spec:'EX9-BT16'},{cls:'SMC'})===null`),'메이커를 모르거나 확인 안 된 품번은 비워 둔다');
  ok(await T(`_qsmOf({spec:'25A-IRV20-C08GN'},{cls:'SMC'}).name==='2차전지 대응 진공 레귤레이터'&&/주문제작/.test(_qsmOf({spec:'CDQ2B32-20DZ-X2839'},{cls:'SMC'}).name)&&_qsmOf({spec:'CDQ2B32-20DZ-X2839'},{cls:'SMC'}).use===''`),'25A 앞 사양 · 주문제작은 이름만');
  // HTML 견적서
  await T(`_qQuoteNo='가나다정밀(주)-20261229-01'; _qCart=[L('SY5120-5LZD-01','SMC','솔레노이드밸브'),L('CDQ2B32-20DZ','SMC','박형 실린더'),L('KQ2H06-01AS','SMC'),L('AW30-03BG-A','SMC'),L('25A-PF2M721-02-DW-M','SMC'),L('MEVU04','CDC','피팅')]; 1`);
  let h=await T(`_qBuildQuoteHtml()`);
  ok((h.match(/class="ds"/g)||[]).length===5&&/5포트 솔레노이드 밸브<\/b> · 전기 신호로/.test(h),'품번마다 한 줄 요약, 모르는 것은 없음');
  ok(/박형 실린더<\/div><div class="ds">좁은 공간/.test(h),'품명과 같은 이름은 두 번 쓰지 않는다');
  ok(!/ko-jp\/detail/.test(h)&&(h.match(/s3s\/en-jp\/detail\/\?partNumber=/g)||[]).length===5,'SMC 링크는 열리는 주소 하나씩');
  if(!/<script>|on\w+=/.test(await T(`_qsmHtml({spec:'SY5120-5LZ-01',name:'<script>'},{cls:'SMC'})`))) ok(true,'요약에 코드가 섞이지 않는다'); else ok(false,'요약에 코드가 섞이지 않는다');
  if(await T(`typeof _qOptParse==='function'`)){ await T(`optDict={series:{'PC6':'원터치 피팅 (팀 입력)'},tok:{}}; 1`); ok(await T(`_qsmOf({spec:'PC6-01'},{cls:'CDC'}).name==='원터치 피팅 (팀 입력)'`),'팀이 적은 시리즈 이름을 쓴다'); await T(`optDict={series:{},tok:{}}; 1`); }
  // 품목이 많은 견적
  await T(`_qCart=(${JSON.stringify(L.map(x=>x[0]))}).map(function(p){ return L(p,'SMC'); }); 1`); const t0=Date.now(); h=await T(`_qBuildQuoteHtml()`); ok((h.match(/class="ds"/g)||[]).length===L.length,L.length+'품목 견적도 빠짐없이 ('+(Date.now()-t0)+'ms, '+Math.round(h.length/1024)+'KB)');
  // 메일 창 안내
  await T(`_qCart=[L('SY5120-5LZD-01','SMC'),L('MEVU04','CDC')]; var d=document.createElement('div'); d.innerHTML='<input type="checkbox" id="mlAttHtml" checked><div id="mlHtmlMiss"></div>'; document.body.appendChild(d); qsmMissShow()`);
  ok(/1\/2품목 · 요약 없이 나가는 품번: MEVU04/.test(await pg.evaluate(()=>document.getElementById('mlHtmlMiss').textContent)),'메일 창에서 요약 없는 품번을 알려 준다');
  if(shots){ await T(`_qCart=[L('SY5120-5LZD-01','SMC','솔레노이드밸브'),L('CDQ2B32-20DZ','SMC','박형 실린더'),L('KQ2H06-01AS','SMC','피팅'),L('AW30-03BG-A','SMC','필터레귤레이터'),L('25A-PF2M721-02-DW-M','SMC'),L('PC6-01','CDC','피팅')]; 1`); const o=await T(`_qBuildQuoteHtml()`); const p2=await br.newPage({viewport:{width:900,height:900}}); await p2.setContent(o); await p2.screenshot({path:path.join(shots,'r358_html.png')}); await p2.setViewportSize({width:390,height:800}); await p2.screenshot({path:path.join(shots,'r358_html_m.png')}); }
  ok(!errs.length,'오류 없음',errs); console.log(pass+'/'+(pass+fail)); await br.close(); process.exit(fail?1:0);
})();
