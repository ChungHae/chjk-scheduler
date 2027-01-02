// r397 테스트 — NITTA MOORE·TPC 조회. 사용: node test_r397.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), SH=process.argv[3]; let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r397.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(), pg=await br.newPage({viewport:{width:1600,height:700},deviceScaleFactor:SH?2:1}), errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//,r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(x=>window.__T(x),c), txt=()=>pg.evaluate(()=>document.getElementById('pageMkr').innerText), go=async q=>{ await pg.fill('#mkQ',q); await pg.press('#mkQ','Enter'); await pg.waitForTimeout(200); };
  await T(`_authUser={id:'k',name:'김재성',role:'admin'}; saveAll=function(){}; priceMakers=[{id:'n',name:'NITTA MOORE'},{id:'s',name:'SMC'}];
    window.__B={n:[{spec:'U2-4-8×5',ega:570,unit:'M',box:100},{spec:'U2-4-8×5 BK',ega:600},{spec:'TA-4-10×8',ega:5000},{spec:'EC8-PT1/4',ega:1140,qr:'1~9'},{spec:'EC8-PT1/4',ega:1000,qr:'10~'},{spec:'EFC8-PT1/4',ega:900,st:'차단품'}].concat(Array.from({length:120},function(_,i){ return {spec:'AUC'+i+'-Q',ega:1}; })), s:[{spec:'U2-4-8SMC',ega:1}], t:[{spec:'DV3120-5G',ega:30000,buy:15000}]};
    _priceBlobGet=async function(id){ return __B[id]||null; }; switchPage('order'); 1`);
  await pg.click('#orderSubNav [data-page="nitta"]'); ok(await pg.evaluate(()=>document.getElementById('pageMkr').offsetParent!==null&&document.querySelector('#orderSubNav [data-page="nitta"]').classList.contains('active')),'NITTA 탭 열림');
  ok(/이 PC 준비/.test(await txt())&&/닛다 설정/.test(await txt()),'견적 없이 보안접속 버튼'); ok(/재고는 닛다 사이트와 아직 연결되지 않아/.test(await txt()),'재고 안내');
  await go('u2-4-8x5'); let t=await txt(); ok(/U2-4-8×5\s+우레탄 튜브\s+외경 8mm × 내경 5mm\s+1,001\s+570\s+M[\s\S]*BK\s+우레탄 튜브\s+외경 8mm/.test(t),'x로 쳐도 찾고 대리점가 역산·매입가·규격 '+(process.env.V?JSON.stringify(t.slice(-420)):'')); ok(!/SMC/.test(t.replace(/SMC \(/g,'')),'다른 메이커는 섞이지 않음'); if(SH){ await go('U2-4-8x5, EC8-PT1/4, EFC8, U2-4-12x8'); await pg.screenshot({path:path.join(SH,'r397_nitta.png')}); }
  await go('EC8-PT1/4, TA-4-10x8, EFC8'); t=await txt(); ok(/튜브 φ8 · 나사 R1\/4/.test(t)&&/1~9/.test(t)&&/10~/.test(t),'피팅 규격·수량범위 줄'); ok(/5,000\s+5,000/.test(t),'TA 는 가격 확인과 같은 예외'); ok(/나사 Rc1\/4/.test(t)&&/차단품/.test(t)&&!/\b900\b/.test(t),'차단품은 가격 숨김, 암나사 Rc');
  await go('AUC'); ok(/120줄 중 100줄만/.test(await txt()),'많으면 잘렸다고 알림'); await go('U2-4-12x8'); t=await txt(); ok(/외경 12mm × 내경 8mm/.test(t)&&/가격표에 없는 품번/.test(t),'가격표에 없어도 규격은 표시');
  await T(`__B.n=null; 1`); await go('EC8'); ok(/불러오지 못했습니다/.test(await txt())&&!/없는 품번\s*$/.test(await txt()),'못 읽은 것과 없는 것 구분');
  await pg.click('#orderSubNav [data-page="tpc"]'); t=await txt(); ok(!/보안접속/.test(t)&&/TPC 가격표/.test(t),'TPC 탭은 보안접속 없음'); await go('DV3120'); ok(/등록된 TPC 가격표가 없습니다/.test(await txt()),'TPC 가격표가 없을 때 안내');
  await T(`priceMakers.push({id:'t',name:'TPC'}); 1`); await go('dv3120'); ok(/DV3120-5G\s+5포트 솔레노이드 밸브\(파일럿형\)\s+30,000\s+15,000/.test(await txt()),'TPC 조회');
  const P='/mnt/project-files/knowledge/parts/nitta_moore_catalog_parts.tsv'; if(fs.existsSync(P)){ const L=fs.readFileSync(P,'utf8').split('\n').slice(1).map(x=>x.split('\t')[0]).filter(Boolean); const r=await T(`(function(P){ var a=0,z=0,by={}; P.forEach(function(p){ var o=_mkSpecTxt('nt',p); if(o){ a++; if(o.size){ z++; if(!by[o.name]) by[o.name]=p+' → '+o.size; } } }); return [a,z,by]; })(${JSON.stringify(L)})`); console.log('   카탈로그',L.length,'이름',r[0],'규격',r[1]); if(process.env.V) console.log(r[2]); ok(r[0]>L.length*.95&&r[1]>L.length*.8,'카탈로그 대부분 설명'); }
  await T(`switchPage('cdc'); 1`); ok(await pg.evaluate(()=>document.getElementById('pageCdc').offsetParent!==null&&document.getElementById('pageMkr').offsetParent===null),'CDC 화면 그대로');
  await pg.setViewportSize({width:390,height:800}); await T(`switchPage('nitta'); 1`); await pg.waitForTimeout(200); ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=391),'휴대폰 너비 넘침 없음');
  ok(!errs.length,'페이지 오류 없음 '+errs.join('|')); console.log(`\n[r397] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
