// r326 테스트 — 업체 중복 정리 · 이름 끝 사업자번호 떼기 · 회계 배정 시 중복 업체 안 만들기
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const fs=require('fs');
const FILE=process.argv[2];
(async()=>{
 const src=fs.readFileSync(FILE,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
 fs.writeFileSync('/tmp/r326h.html',src);
 const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1500,height:950}});
 const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
 await pg.route('**/*', r=>{ const u=r.request().url(); if(u.startsWith('file://')) return r.continue(); return r.abort(); });
 await pg.goto('file:///tmp/r326h.html'); await pg.waitForTimeout(2500);
 await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
 const T=c=>pg.evaluate(c2=>window.__T(c2),c);
 let pass=0, fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('✓',m);} else {fail++;console.log('✗',m);} };
 await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; window.__modal=''; showInfoModal=function(t,m){ window.__modal=t+' / '+m; }; showConfirmModal=function(t,m,cb){ window.__conf=m; cb(); };
   clientList=[ _cliMake('서진테크','', '서울',''), _cliMake('서진테크 (305-27-69838)','305-27-69838','서울',''),
     _cliMake('R-FA','','서울',''), _cliMake('R-FA','','서울',''),
     _cliMake('엠스타그룹 에듀컴퍼니','','서울',''), _cliMake('엠스타그룹 에듀컴퍼니 (849-43-00440)','849-43-00440','서울','0001'),
     _cliMake('에프에이코리아(주) (119-81-21778)','119-81-21778','서울',''),
     _cliMake('태광 ENG','619-17-75958','서울',''), _cliMake('태광ENG','368-25-00632','서울',''),
     _cliMake('대성상사','113-18-69431','서울',''), _cliMake('서진테크','','화성','') ];
   customClients=[]; clientInfo={};
   clientInfo['서진테크 (305-27-69838)|서울']={addr:'서울시 A', contacts:[{name:'김',phone:'010-1'}]};
   clientInfo['서진테크|서울']={tel:'02-111', contacts:[{name:'박',phone:'010-2'}]};
   clientInfo['R-FA|서울']={contacts:[{name:'이'}]};
   entries['m1_2026-12-01']={projects:[{name:'p', vendor:'서진테크 (305-27-69838)'}]};
   memoLines=[{id:'x',vendor:'엠스타그룹 에듀컴퍼니 (849-43-00440)'}];
   quoteVendors=[{id:'v9',name:'서진테크 (305-27-69838)',count:1}];
   _fxRenameVendor=function(o,n){ window.__fxr=(window.__fxr||[]).concat([o+'→'+n]); return Promise.resolve({inv:1,dep:0,adj:0,alias:0,term:0,open:0,excl:0}); };`);
 const sc=JSON.parse(await T(`JSON.stringify(_clxDupScan())`));
 ok(sc.merge.length===3 && sc.strip.length===1 && sc.skip.length===0, '스캔: 합치기 3 · 이름정리 1 (태광 ENG/태광ENG 는 이름이 달라 대상 아님) '+sc.merge.length+'/'+sc.strip.length);
 ok(!sc.merge.some(j=>j.br==='화성'), '다른 지점(화성 서진테크)은 합치지 않음');
 await T(`showPage('clients')`).catch(()=>{}); await T(`_clxRender()`); await pg.waitForTimeout(300);
 ok(/중복 정리 4/.test(await pg.evaluate(()=>document.getElementById('clxDupWrap').textContent)), '업체 화면에 "중복 정리 4" 버튼');
 await T(`clxDupToggle()`); ok(await pg.evaluate(()=>!!document.getElementById('clxDupPanel')), '미리보기 패널 열림');
 await T(`clxDupApply()`); await pg.waitForTimeout(500);
 const cl=JSON.parse(await T(`JSON.stringify(clientList)`));
 const nm=cl.map(c=>c[0]+'|'+c[1]+'|'+c[2]+'|'+c[3]);
 ok(nm.filter(x=>x.startsWith('서진테크|')).length===2 && nm.includes('서진테크|305-27-69838|서울|') && nm.includes('서진테크||화성|'), '서진테크 서울 1줄(번호 채움) · 화성은 그대로');
 ok(nm.filter(x=>x.startsWith('R-FA|')).length===1, 'R-FA 한 줄');
 ok(nm.includes('엠스타그룹 에듀컴퍼니|849-43-00440|서울|0001'), '엠스타그룹 합치고 번호·종사업장 유지');
 ok(nm.includes('에프에이코리아(주)|119-81-21778|서울|') && !nm.some(x=>/\(\d{3}-\d{2}-\d{5}\)/.test(x.split('|')[0])), '이름 끝 사업자번호 모두 제거');
 ok(nm.includes('태광 ENG|619-17-75958|서울|') && nm.includes('태광ENG|368-25-00632|서울|'), '둘 다 번호 있는 업체는 그대로');
 const ci=JSON.parse(await T(`JSON.stringify(clientInfo['서진테크|서울'])`));
 ok(ci.addr==='서울시 A' && ci.tel==='02-111' && ci.contacts.length===2, '상세정보 빈칸 채우기 + 담당자 합치기');
 ok(await T(`clientInfo['R-FA|서울'] && clientInfo['R-FA|서울'].contacts.length===1`), 'R-FA 담당자 유지');
 ok(await T(`entries['m1_2026-12-01'].projects[0].vendor==='서진테크' && memoLines[0].vendor==='엠스타그룹 에듀컴퍼니'`), '일정·메모의 옛 이름 → 새 이름');
 ok(await T(`quoteVendors[0].name==='서진테크'`), '견적 거래처 이름도 변경');
 ok(/서진테크 \(305-27-69838\)→서진테크/.test(await T(`(window.__fxr||[]).join(',')`)), '매입매출 이름 변경 호출');
 ok(/합치기 3건/.test(await T('window.__modal')), '완료 안내');
 // 등록 시 이름 끝 번호 떼기 (업체 화면 저장)
 ok(src.includes("var _sbz=_clxStripBiz(nm); if(_sbz.biz){ nm=_sbz.name; if(!bz) bz=_sbz.biz; }"), '등록·수정 때 이름 끝 사업자번호 떼기 코드');
 ok(JSON.stringify(await T(`_clxStripBiz('ABC (123-45-67890)')`))===JSON.stringify({name:'ABC',biz:'123-45-67890'}) && (await T(`_clxStripBiz('ABC(주)').biz`))==='', '_clxStripBiz');
 // 회계 배정: 같은 이름이 번호 없이 있으면 그 업체에 번호 채우기
 await T(`clientList.push(_cliMake('우진전자','', '서울','')); _fxUnList=[{biz:'서울'}]; window.__pick=''; fxPickVend=function(i,n){ window.__pick=n; }; _fxVsbOf=function(){ return ''; };`);
 await T(`fxPickNewVend(0,'우진전자','516-12-02883')`); await pg.waitForTimeout(200);
 const uj=JSON.parse(await T(`JSON.stringify(clientList.filter(function(c){return /우진전자/.test(c[0]);}))`));
 ok(uj.length===1 && uj[0][1]==='516-12-02883' && (await T('window.__pick'))==='우진전자', '회계 배정: "우진전자 (번호)" 를 새로 만들지 않고 기존 업체에 번호 채움');
 await T(`window.__pick=''; fxPickNewVend(0,'태광ENG','999-99-99999')`);
 ok((await T('window.__pick'))==='태광ENG (999-99-99999)', '번호가 다른 같은 이름은 예전처럼 따로 등록');
 ok(errs.length===0, '페이지 오류 없음 '+JSON.stringify(errs));
 console.log(`\n${pass} pass / ${fail} fail`); await b.close(); process.exit(fail?1:0);
})();
