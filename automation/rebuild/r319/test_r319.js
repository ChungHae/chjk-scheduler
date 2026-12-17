// r319 테스트 (r318 + 품번 표시 없음 + SMC 실마진) (r317 + 소물류 DC 숫자만 굵게) — r316 + 마진 5% 이하 경고는 마진율 칸에만(품번 칸 표시 없음)
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]);
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r319.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[]; const pg=await br.newPage({viewport:{width:1700,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'}]; myMemberId='m1'; _guardW=function(){return true;}; _qLeaveGuard=function(){return false;}; switchPage('estimate'); quoteVendors=[{id:'v1',name:'대국산기'}]; _qCurId='v1'; _priceSyncMap=null; 1`);
  await pg.waitForTimeout(300);
  const load=`_qRows=[]; _qCart=[
    {vid:'v1',vname:'대국산기',spec:'AA-1',name:'정상',qty:1,e:10000,buy:7000,sell:8750},
    {vid:'v1',vname:'대국산기',spec:'BB-2',name:'DC큼',qty:1,e:10000,buy:5500,sell:7000},
    {vid:'v1',vname:'대국산기',spec:'CC-3',name:'마진작음',qty:1,e:10000,buy:7000,sell:7300},
    {vid:'v1',vname:'대국산기',spec:'DD-4',name:'마이너스',qty:1,e:10000,buy:7000,sell:6800},
    {vid:'v1',vname:'대국산기',spec:'EE-5',name:'구매가없음',qty:1,e:10000},
    {vid:'v1',vname:'대국산기',spec:'FF-6',name:'경계',qty:1,e:10000,buy:6000,sell:6320},
    {vid:'v1',vname:'대국산기',spec:'',name:'',qty:1},
    {vid:'v1',vname:'대국산기',spec:'TU1208B-20',name:'소물',qty:1,e:51920,small:28560,buy:20770}]; renderQCart(); 1`;
  await T(load); await pg.waitForTimeout(200);
  // ① E가 수정
  await T(`qCartField(0,'e','20,000'); 1`);
  let r=await T(`JSON.stringify(_qCart[0])`); r=JSON.parse(r);
  ok(r.e===20000 && r.buy===14000 && r.sell===17500, 'E가 10,000→20,000: 구매가 7,000→14,000 · 판매가 8,750→17,500 (DC 30%·마진 20% 유지) '+JSON.stringify([r.e,r.buy,r.sell]));
  const dcTxt=await pg.evaluate(()=>{ const tr=document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[0]; return [...tr.querySelectorAll('input.qc-in')].map(x=>x.value); });
  ok(dcTxt.includes('30.0%') && dcTxt.includes('20.0%'), '화면 DC율 30.0% · 마진율 20.0% 그대로: '+JSON.stringify(dcTxt));
  await T(`qCartField(0,'e','12345'); 1`); r=JSON.parse(await T(`JSON.stringify(_qCart[0])`));
  ok(r.buy===8650 && r.sell===10820, '끝자리 E가 12,345: 구매가 10원 올림 8,650 · 판매가 10,820 '+JSON.stringify([r.buy,r.sell]));
  await T(`qCartField(4,'e','30000'); 1`); r=JSON.parse(await T(`JSON.stringify(_qCart[4])`));
  ok(r.e===30000 && r.buy==null && r.sell==null, '구매가 없던 줄은 E가만 바뀜');
  await T(`_qCart[0].pl=true; _qCart[0].e=10000; _qCart[0].buy=7000; _qCart[0].sell=8750; qCartField(0,'e','20000'); 1`); r=JSON.parse(await T(`JSON.stringify(_qCart[0])`));
  ok(r.buy===7000 && r.sell===8750, '가격표 확판가 고정 줄은 구매가·판매가를 건드리지 않음');
  await T(`delete _qCart[0].pl; _qCart[0].e=10000; _qCart[0].buy=7000; _qCart[0].sell=null; _qCart[0].disc='단종'; qCartField(0,'e','20000'); 1`); r=JSON.parse(await T(`JSON.stringify(_qCart[0])`));
  ok(r.buy===14000 && r.sell==null && r.disc==='단종', '단종 줄: 구매가만 다시 계산, 판매가 칸(단종 글자) 그대로');
  // 구매가·DC 직접 수정 경로는 예전 그대로
  await T(load); await T(`qCartField(0,'buy','8000'); 1`); r=JSON.parse(await T(`JSON.stringify(_qCart[0])`));
  ok(r.e===10000 && r.buy===8000 && r.sell===8750, '구매가 직접 수정은 예전 그대로(E가·판매가 유지)');
  await T(`qCartField(0,'dc','40'); 1`); r=JSON.parse(await T(`JSON.stringify(_qCart[0])`));
  ok(r.buy===6000, 'DC율 수정 → 구매가 계산 예전 그대로');
  // ② 경고
  await T(load); await pg.waitForTimeout(150);
  const w=await pg.evaluate(()=>{ const trs=[...document.querySelectorAll('#qCart table.qcart-tbl tbody tr')]; return trs.map(tr=>{ const sp=tr.querySelector('td.qm-spec'); const ins=[...tr.querySelectorAll('input.qc-in')]; return {spec:/fef08a/.test(sp.getAttribute('style')||''), hi:ins.filter(x=>/fde047/.test(x.getAttribute('style')||'')).map(x=>x.value)}; }); });
  ok(!w[0].spec && w[0].hi.length===0, '정상 줄(DC 30%·마진 20%)은 표시 없음');
  ok(!w[1].spec && w[1].hi.join()==='45.0%', 'DC 45% 줄: DC율 칸에만 형광, 품번 표시 없음 '+JSON.stringify(w[1]));
  ok(!w[2].spec && w[2].hi.join()==='4.1%', '마진 4.1% 줄: 마진율 칸에만 형광, 품번은 그대로 '+JSON.stringify(w[2]));
  ok(!w[3].spec && w[3].hi.join()==='-2.9%', '마진 마이너스 줄: 마진율 칸에만 표시 '+JSON.stringify(w[3]));
  ok(!w[4].spec && w[4].hi.length===0, '구매가 없는 줄은 표시 없음(DC 100% 로 오인하지 않음)');
  ok(!w[5].spec, 'DC 40.0% 딱 맞는 줄은 표시 없음(40% 초과만), 마진 5.1% 도 표시 없음 '+JSON.stringify(w[5]));
  await T(`_qCart[5].sell=6316; renderQCart(); 1`);
  ok(await pg.evaluate(()=>{ const tr=document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[5]; return !/fef08a/.test(tr.querySelector('td.qm-spec').getAttribute('style'))&&[...tr.querySelectorAll('input.qc-in')].some(x=>/fde047/.test(x.getAttribute('style')||'')&&x.value==='5.0%'); }), '마진 5.0% 는 마진율 칸에만 표시');
  const bar=await pg.evaluate(()=>{ const b=document.querySelector('#qCart .qc-warnbar'); return b?b.innerText:''; });
  ok(/DC율 40% 초과 1줄/.test(bar) && /마진율 5% 이하 3줄/.test(bar), '표 위 안내: '+bar);
  await T(`_qCart=[{vid:'v1',vname:'대국산기',spec:'AA-1',name:'정상',qty:1,e:10000,buy:7000,sell:8750}]; renderQCart(); 1`);
  ok(await pg.evaluate(()=>!document.querySelector('#qCart .qc-warnbar')), '경고 줄이 없으면 안내도 없음');
  await T(load); await T(`qCartField(1,'sell','9000'); qCartField(1,'dc','30'); 1`);
  ok(await pg.evaluate(()=>![...document.querySelectorAll('#qCart table.qcart-tbl tbody tr')[1].querySelectorAll('input.qc-in')].some(x=>/fde047/.test(x.getAttribute('style')||''))), 'DC율을 30% 로 고치면 형광이 바로 사라짐');
  await T(load); await pg.waitForTimeout(150);
  const sm=await pg.evaluate(()=>{ const tr=[...document.querySelectorAll('#qCart table.qcart-tbl tbody tr')].find(t=>/TU1208B-20/.test(t.querySelector('td.qm-spec').title)); const ins=[...tr.querySelectorAll('input.qc-in')]; const dc=ins.find(x=>x.value==='60.0%'); return {spec:/fef08a/.test(tr.querySelector('td.qm-spec').getAttribute('style')), hl:ins.some(x=>/fde047/.test(x.getAttribute('style')||'')), bold:dc?getComputedStyle(dc).fontWeight:null, bar:(document.querySelector('#qCart .qc-warnbar')||{}).innerText||''}; });
  ok(!sm.spec && !sm.hl && Number(sm.bold)>=700, '소물류 DC 60%: 형광·품번 표시 없이 숫자만 굵게 '+JSON.stringify(sm));
  ok(/DC율 40% 초과 1줄/.test(sm.bar), '소물류 줄은 안내 줄 수에 안 들어감: '+sm.bar);
  // SMC 실마진
  await T(`_qSmcSet={}; _qSmcSet[_qNorm('SY3120-5')]=1; _qCart=[
    {vid:'v1',vname:'진영이엔지',spec:'SY3120-5',name:'밸브',qty:2,e:10000},
    {vid:'v1',vname:'진영이엔지',spec:'AA-1',name:'일반',qty:1,e:10000,buy:7000,sell:8750},
    {vid:'v1',vname:'진영이엔지',spec:'',name:'',qty:1}]; renderQCart(); 1`);
  await T(`qCartField(0,'dc','30'); qCartField(0,'margin','0'); 1`); await pg.waitForTimeout(200);
  let c0=JSON.parse(await T(`JSON.stringify(_qCart[0])`));
  ok(c0.buy===7000 && c0.sell===7000, 'SMC 줄 30%·0% 입력은 지금처럼: 구매가 7,000 · 판매가 7,000 '+JSON.stringify([c0.buy,c0.sell]));
  const modal=await pg.evaluate(()=>document.body.innerText);
  ok(/SMC 실마진 표시/.test(modal) && /6,500/.test(modal), '30%·0% 입력 시 안내창(매입 6,500원)');
  await pg.evaluate(()=>{ document.querySelectorAll('[id$="Overlay"]').forEach(o=>{ if(getComputedStyle(o).position==='fixed') o.style.display='none'; }); });
  const rm=await pg.evaluate(()=>{ const trs=document.querySelectorAll('#qCart table.qcart-tbl tbody tr'); const t=x=>x.innerText; return {r0:t(trs[0]), r1:t(trs[1]), hl0:[...trs[0].querySelectorAll('input.qc-in')].some(x=>/fde047/.test(x.getAttribute('style')||'')), foot:(document.querySelector('#qCart .qc-realmg')||{}).innerText||'', bar:(document.querySelector('#qCart .qc-realbar')||{}).innerText||''}; });
  ok(/실 7\.1%/.test(rm.r0) && !/실 /.test(rm.r1), 'SMC 줄 마진율 칸 아래 "실 7.1%", 일반 줄은 없음 '+JSON.stringify([rm.r0,rm.r1]));
  ok(!rm.hl0, 'SMC 0% 줄은 실마진 7.1% 라 마진 경고 없음');
  ok(/2,750/.test(rm.foot) && /12\.1/.test(rm.foot), '합계: 실 마진금액 2,750(SMC 500×2 + 일반 1,750) · 12.1% '+rm.foot.replace(/\n/g,' '));
  ok(/SMC 1줄/.test(rm.bar), '표 위 파란 안내 '+rm.bar);
  await T(`qCartField(0,'dc','30'); qCartField(0,'margin','0'); 1`); await pg.waitForTimeout(150);
  ok(!/SMC 실마진 표시/.test(await pg.evaluate(()=>[...document.querySelectorAll('[id$="Overlay"]')].filter(o=>o.style.display!=='none'&&getComputedStyle(o).display!=='none').map(o=>o.innerText).join(' '))), '안내창은 한 번만');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  await T(load); await pg.waitForTimeout(150);
  await pg.screenshot({path:path.join(path.dirname(file),'s319.png'), clip:{x:0,y:120,width:1700,height:420}});
  fs.unlinkSync(tmp);
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
