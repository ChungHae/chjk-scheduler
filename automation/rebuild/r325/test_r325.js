// r325 테스트 — 주소 검색 스크립트가 새 도메인을 쓰고, kakao/daum 어느 쪽 Postcode 로도 열리는지 (네트워크는 가짜 스크립트)
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const fs=require('fs');
const FILE=process.argv[2];
(async()=>{
 const src=fs.readFileSync(FILE,'utf8'); let pass=0,fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('✓',m);} else {fail++;console.log('✗',m);} };
 ok(!src.includes('t1.daumcdn.net'), 'daumcdn 주소 없음');
 ok(src.includes("sc.src='https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js'"), 'kakaocdn 주소 사용');
 fs.writeFileSync('/tmp/r325h.html', src);
 const b=await chromium.launch();
 for(const ns of ['kakao','daum']){
   const pg=await b.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,150))); let asked='';
   await pg.route('**/*', r=>{ const u=r.request().url(); if(u.startsWith('file://')) return r.continue();
     if(/postcode\.v2\.js/.test(u)){ asked=u; return r.fulfill({status:200,contentType:'application/javascript',body:`window.${ns}={Postcode:function(o){ this.embed=function(el){ el.setAttribute('data-embedded','${ns}'); window.__pcOpt=o; }; }};`}); }
     return r.abort(); });
   await pg.goto('file:///tmp/r325h.html'); await pg.waitForTimeout(1200);
   await pg.evaluate(()=>{ showInfoModal=function(){}; const w=document.createElement('div'); w.id='clxPostWrap'; w.style.display='none'; document.body.appendChild(w); clxAddrSearch(); });
   await pg.waitForTimeout(500);
   const emb=await pg.evaluate(()=>document.getElementById('clxPostWrap').getAttribute('data-embedded'));
   ok(/t1\.kakaocdn\.net/.test(asked) && emb===ns, ns+'.Postcode 로 주소 검색 창 열림');
   await pg.close();
 }
 await b.close(); console.log(`\n${pass} pass / ${fail} fail`); process.exit(fail?1:0);
})();
