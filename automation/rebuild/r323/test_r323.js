// r323 테스트 — 발주: 대성 코드 없는 품번을 임시품번으로 발주. 사용: node test_r323.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r323.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  pg.on('dialog', d=>d.accept());
  await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c);
  const setup=async(ver, tmpBack)=>T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; saveAll=function(){}; window.__calls=[]; quoteSaved=[{id:'qs1',title:'Q-1',vname:'JAMO',count:3,total:1000,savedBy:'김재성',savedAt:Date.now()}];
    _dsCall=async function(p,b){ window.__calls.push({p:p,b:JSON.parse(JSON.stringify(b))}); if(p==='/lookup') return {ok:true,ver:${ver},deliv:{deliType:'충해전기',deliCmpy:'구로정기배송',deliPlace:'서울 구로',deliTel:'010'},items:b.items.map(function(it){ return it.pn==='SY5120'?{pn:it.pn,found:true,code:'SMC1',price:38810,stock:{}}:{pn:it.pn,found:false,cands:[]}; })};
      if(p==='/order') return {ok:true,ver:${ver},tmp:${tmpBack},orderNo:'SO9'}; };
    switchPage('order'); _poNew(); _ds.qid='qs1'; _ds.qno='Q-1'; _ds.vname='JAMO'; _ds.deliDate='2026-12-23';
    _ds.lines=[{pn:'SY5120',qty:2,e:38810,st:'wait',on:true},{pn:'CDQ2B32-20DZ',qty:1,st:'wait',on:true},{pn:'ZZ-9',qty:3,st:'wait',on:true}]; 1`);
  // ① 서버 v4
  await setup(4,2); await T(`_dsLookup()`); await pg.waitForTimeout(200);
  let v=await pg.evaluate(()=>({txt:document.getElementById('pageOrder').innerText, chk:[...document.querySelectorAll('#pageOrder table.po-tbl tbody input[type=checkbox]')].map(c=>c.checked+'/'+c.disabled), go:document.getElementById('dsGo').disabled}));
  ok(/임시품번으로 발주/.test(v.txt), '대성에 없는 줄: "임시품번으로 발주" 표시');
  ok(v.chk.slice(-3).join()==='true/false,true/false,true/false', '코드 없는 줄도 체크 켜짐·바꿀 수 있음 '+v.chk.join());
  ok(/발주 3품목/.test(v.txt) && /임시품번 2 포함/.test(v.txt), '아래 합계 줄: 3품목(임시품번 2 포함)');
  await T(`dsSubmit()`); await pg.waitForTimeout(300);
  let o=await T(`JSON.stringify(window.__calls.filter(function(c){return c.p==='/order'})[0]||null)`); o=JSON.parse(o);
  ok(o && o.b.items.length===3 && o.b.items[1].tmp===true && o.b.items[1].code==='' && o.b.items[1].pn==='CDQ2B32-20DZ' && o.b.items[2].qty===3, '서버로 코드 줄 + 임시 줄(tmp, 품번, 수량) 같이 보냄');
  v=await pg.evaluate(()=>document.getElementById('dsMsg').innerText);
  ok(/주문번호 SO9/.test(v) && !/들어가지 않았습니다/.test(v), '완료 안내(경고 없음)');
  let lg=await T(`JSON.stringify(quoteSaved[0].dsOrders)`); ok(/CDQ2B32-20DZ\(임시\)×1/.test(lg), '발주 기록에 임시 품번 표시');
  // 체크 끄면 빠짐
  await setup(4,0); await T(`_dsLookup()`); await T(`dsToggle(1,false); dsToggle(2,false); 1`); await T(`dsSubmit()`); await pg.waitForTimeout(200);
  o=JSON.parse(await T(`JSON.stringify(window.__calls.filter(function(c){return c.p==='/order'})[0])`)); ok(o.b.items.length===1, '임시 줄 체크 끄면 안 보냄');
  // 임시 줄만
  await setup(4,2); await T(`_dsLookup()`); await T(`dsToggle(0,false); 1`); await pg.waitForTimeout(100);
  ok(await pg.evaluate(()=>!document.getElementById('dsGo').disabled), '코드 있는 줄이 없어도 발주 버튼 켜짐');
  await T(`dsSubmit()`); await pg.waitForTimeout(200);
  o=JSON.parse(await T(`JSON.stringify(window.__calls.filter(function(c){return c.p==='/order'})[0])`)); ok(o.b.items.length===2 && o.b.items.every(function(x){return x.tmp;}), '임시 줄만으로 발주');
  // ② 옛 서버(v3)
  await setup(0,0); await T(`_dsLookup()`); await pg.waitForTimeout(100);
  v=await pg.evaluate(()=>({txt:document.getElementById('pageOrder').innerText, chk:[...document.querySelectorAll('#pageOrder table.po-tbl tbody input[type=checkbox]')].map(c=>c.checked+'/'+c.disabled)}));
  ok(v.chk.slice(-2).join()==='false/true,false/true' && /서버 갱신\(v4\)/.test(v.txt), '옛 서버: 코드 없는 줄은 꺼지고 잠김 + 서버 갱신 안내');
  await T(`dsSubmit()`); await pg.waitForTimeout(200);
  o=JSON.parse(await T(`JSON.stringify(window.__calls.filter(function(c){return c.p==='/order'})[0])`)); ok(o.b.items.length===1 && !o.b.items[0].tmp, '옛 서버: 코드 줄만 보냄(예전과 같음)');
  // 서버가 임시 줄을 빼먹으면 경고
  await setup(4,0); await T(`_dsLookup()`); await T(`dsSubmit()`); await pg.waitForTimeout(200);
  ok(/들어가지 않았습니다/.test(await pg.evaluate(()=>document.getElementById('dsMsg').innerText)), '임시 줄 수가 안 맞으면 경고');
  ok(errs.length===0, '페이지 오류 없음 '+errs.slice(0,2).join('|'));
  await br.close(); try{ fs.unlinkSync(tmp); }catch(_e){} console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
})();
