// r294 테스트 — 업체동향(옛 이름 거래처 동향): 판정(위험·주의·성장·안정) · 회계 탭 · 일정 카드 · 소식
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]||'/home/claude/d294/index.html');
let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r294.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[];
  const pg=await br.newPage({viewport:{width:1500,height:950}}); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route('**/*', r=>r.request().url().startsWith('file://')?r.continue():r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  await T(`window.__db={}; _authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'서울'},{id:'m2',name:'김소준',group:'서울'}]; myMemberId='m1'; _qLeaveGuard=function(){return false;}; _fbDbUrl='https://x.test';
    _fbFetch=async function(u,o){ o=o||{}; var k=u.replace(/^.*_trend\\/?/,'').replace('.json',''); if(o.method==='PUT'){ var p=k.split('/'), n=__db; for(var i=0;i<p.length-1;i++){ n=n[p[i]]=n[p[i]]||{}; } n[p[p.length-1]]=JSON.parse(o.body); return {ok:true,status:200,json:async()=>({})}; } if(o.method==='DELETE'){ var p2=k.split('/'), n2=__db; for(var j=0;j<p2.length-1;j++){ n2=n2[p2[j]]||{}; } delete n2[p2[p2.length-1]]; return {ok:true,status:200}; } return {ok:true,status:200,json:async()=>(Object.keys(__db).length?JSON.parse(JSON.stringify(__db)):null)}; };
    _fxEnsureData=async function(){ _fxLoaded=true; };
    var D=function(n){ var d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()-n); return dk(d); };
    var inv=function(v,vb,n,amt){ return {id:'i'+Math.random(),biz:'서울',vendor:v,vbiz:vb,date:D(n),total:amt,supply:Math.round(amt/1.1)}; };
    var dep=function(v,vb,n,amt,kind){ return {id:'d'+Math.random(),biz:'서울',vendor:v,vbiz:vb,date:D(n),amount:amt,kind:kind||''}; };
    fxSalesInv=[]; fxDeposits=[]; fxAdjusts=[]; fxOpenings={}; fxTerms={}; fxExcluded=[];
    // A 위험사: 200일·150일 전 계산서 미입금 + 작년엔 많이 팔았음
    fxSalesInv.push(inv('위험산업','111-11-11111',200,5500000), inv('위험산업','111-11-11111',150,3300000), inv('위험산업','111-11-11111',400,11000000), inv('위험산업','111-11-11111',420,11000000));
    fxDeposits.push(dep('위험산업','111-11-11111',380,22000000));
    // B 성장사: 최근 3개월 매출이 작년의 2배, 모두 입금
    fxSalesInv.push(inv('성장테크','222-22-22222',20,11000000), inv('성장테크','222-22-22222',70,11000000), inv('성장테크','222-22-22222',400,11000000));
    fxDeposits.push(dep('성장테크','222-22-22222',5,11000000), dep('성장테크','222-22-22222',30,11000000), dep('성장테크','222-22-22222',350,11000000));
    // C 안정사: 꾸준, 미도래 잔액만
    fxSalesInv.push(inv('안정기계','333-33-33333',10,5500000), inv('안정기계','333-33-33333',380,5500000));
    fxDeposits.push(dep('안정기계','333-33-33333',330,5500000));
    // D 오래 전 거래만, 완납 → 목록에서 빠짐
    fxSalesInv.push(inv('옛날상사','444-44-44444',900,1100000)); fxDeposits.push(dep('옛날상사','444-44-44444',850,1100000));
    _fxLoaded=true; clientOwner={m:{'위험산업':{who:'김재성'},'성장테크':{who:'김재성'},'안정기계':{who:'김소준'}},a:{}}; _fxClientVbiz=function(n){ return ({'위험산업':'111-11-11111','성장테크':'222-22-22222','안정기계':'333-33-33333'})[n]||''; };
    switchPage('trend', true); 'ok'`); await pg.waitForTimeout(600);
  ok(await pg.evaluate(()=>!!document.querySelector('.sub-tab[data-page="trend"]') && getComputedStyle(document.getElementById('acctSubNav')).display!=='none' && document.querySelector('.sub-tab[data-page="trend"]').classList.contains('active')), '회계 아래 [업체동향] 탭');
  const st=JSON.parse(await T(`JSON.stringify(_tdAll().map(function(r){ return [r.name,r.st,r.score,r.who]; }))`));
  const by=Object.fromEntries(st.map(x=>[x[0],x]));
  ok(by['위험산업'] && by['위험산업'][1]==='위험', '기일 경과 + 입금 끊김 + 매출 급감 → 위험 (점수 '+(by['위험산업']||[])[2]+')');
  ok(by['성장테크'] && by['성장테크'][1]==='성장', '연체 없이 매출 2배 → 성장');
  ok(by['안정기계'] && by['안정기계'][1]==='안정', '미도래 잔액만 → 안정');
  ok(!by['옛날상사'], '18개월 넘게 거래 없고 완납이면 목록에서 제외');
  ok(by['위험산업'][3]==='김재성' && by['안정기계'][3]==='김소준', '담당자 연결(사업자번호)');
  const txt=await pg.innerText('#pageTrend');
  ok(/위험 1/.test(txt) && /성장 1/.test(txt) && /결제기일 \d+일 경과/.test(txt) && /입금 없음/.test(txt), '화면: 상태 칩·신호 문구');
  ok(await pg.evaluate(()=>document.querySelector('#pageTrend tbody tr td:nth-child(2)').innerText.indexOf('위험산업')>=0), '위험 거래처가 맨 위');
  await pg.click('#pageTrend tbody tr:first-child'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>!!document.querySelector('#pageTrend svg rect') && !!document.getElementById('tdNewsText')), '줄을 누르면 12개월 막대와 소식 입력');
  // 소식: 성장사에 나쁜 소식 → 주의
  await T(`tdOpen(_tdAll().find(function(r){return r.name==='성장테크';}).key); 'ok'`); await pg.waitForTimeout(150);
  await pg.fill('#tdNewsText','3분기 영업적자 전환 공시'); await pg.selectOption('#tdNewsTone','bad'); await pg.click('#pageTrend button.btn-primary'); await pg.waitForTimeout(300);
  ok(await T(`_tdAll().find(function(r){return r.name==='성장테크';}).st`)==='주의' && await T(`Object.keys(__db).length`)===1, '나쁜 소식 추가 → 저장되고 상태가 주의로');
  ok(/3분기 영업적자 전환 공시/.test(await pg.innerText('#pageTrend')), '소식이 화면에 표시');
  // 내 담당만
  await T(`tdSet('mine',true); 'ok'`); await pg.waitForTimeout(150);
  ok(!/안정기계/.test(await pg.innerText('#pageTrend tbody')) && /위험산업/.test(await pg.innerText('#pageTrend tbody')), '[내 담당만] → 내 담당 업체만');
  // 일정 카드
  await T(`switchPage('memo'); 'ok'`); await pg.waitForTimeout(500);
  const card=await pg.evaluate(()=>{ const e=[...document.querySelectorAll('.mm-smc.co')].find(x=>/동향/.test(x.textContent)); return e?e.innerText.replace(/\s+/g,' '):''; });
  ok(/내 담당 업체동향/.test(card) && /위험 1/.test(card) && /주의 1/.test(card) && /위험산업/.test(card), '일정 맨 위 카드: '+card.slice(0,90));
  await pg.evaluate(()=>{ [...document.querySelectorAll('.mm-smc.co')].find(x=>/동향/.test(x.textContent)).click(); }); await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>document.getElementById('pageTrend').classList.contains('active')) && await T('_td.mine')===true, '카드를 누르면 내 담당만 본 동향 화면으로');
  // 담당 업체가 없는 직원은 카드 없음
  await T(`_authUser={id:'x',name:'함현식',role:'user'}; members.push({id:'m3',name:'함현식',group:'서울'}); switchPage('memo'); 'ok'`); await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>![...document.querySelectorAll('.mm-smc.co')].some(x=>/동향/.test(x.textContent))), '담당 업체가 없으면 카드 없음');
  ok(errs.length===0, '오류 없음 '+errs.slice(0,2).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await br.close(); process.exit(fail?1:0);
})();
