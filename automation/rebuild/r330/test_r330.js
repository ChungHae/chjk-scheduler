// r330 테스트 — 사내 화면이 견적·발주 기준(윗줄 고정 흰 줄 · 가로 전체 · 각짐)으로 보이는지
const { chromium } = require('playwright'); const fs=require('fs');
const FILE=process.argv[2]||'test/index.html';
(async()=>{
 const src=fs.readFileSync(FILE,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
 const tmp=require('path').dirname(FILE)+'/_h_r330.html'; fs.writeFileSync(tmp,src);
 const b=await chromium.launch(); const pg=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();
 const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+require('path').resolve(tmp)); await pg.waitForTimeout(2500);
 await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; __T("_authUser={id:'chjk',name:'김재성',role:'admin'}; saveAll=function(){};"); });
 let pass=0, fail=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); c?pass++:fail++; };
 ok(await pg.evaluate(()=>!!document.getElementById('sanCss')), '스타일 들어감');
 const tb={memo:'#pageMemo > .q-toolbar', done:'#pageDone .dn-tb', weekly:'#pageWeekly > .q-toolbar', personal:'#pagePersonal > div:first-child', meeting:'#pageMeeting .mt-tb', rules:'#pageRules > .q-toolbar'};
 for(const [p,sel] of Object.entries(tb)){
  const r=await pg.evaluate(async([p,sel])=>{ document.querySelector(`.sub-tab[data-page="${p}"]`).click(); await new Promise(r=>setTimeout(r,500));
    const t=document.querySelector(sel); const sn=document.getElementById('scheduleSubNav').getBoundingClientRect(); const r=t.getBoundingClientRect(); const s=getComputedStyle(t);
    const rounded=[...document.querySelector('.page-section.active').querySelectorAll('*')].filter(e=>e.offsetParent&&!e.classList.contains('qic')&&e.type!=='checkbox'&&parseFloat(getComputedStyle(e).borderTopLeftRadius)>0).map(e=>e.tagName+'.'+e.className);
    return {x:r.x, w:r.width, gap:Math.round(r.y-sn.bottom), pos:s.position, bg:s.backgroundColor, rounded}; }, [p,sel]);
  ok(r.x===0 && r.w===1600 && Math.abs(r.gap)<=1 && r.pos==='sticky' && r.bg==='rgb(255, 255, 255)', p+' 윗줄: 서브탭 밑 가로 전체 고정 흰 줄 '+JSON.stringify({x:r.x,w:r.w,gap:r.gap,pos:r.pos}));
  ok(r.rounded.length===0, p+' 둥근 모서리 없음 '+(r.rounded.slice(0,4).join(',')));
 }
 const wide=await pg.evaluate(async()=>{ const o={}; for(const [p,sel] of [['memo','#pageMemo .mm-pad'],['weekly','#wkTable'],['personal','#personalWeekView'],['rules','#rlBody']]){ document.querySelector(`.sub-tab[data-page="${p}"]`).click(); await new Promise(r=>setTimeout(r,500)); const r=document.querySelector(sel).getBoundingClientRect(); o[p]=[Math.round(r.x),Math.round(r.width)]; } return o; });
 for(const [p,v] of Object.entries(wide)) ok(v[0]===0 && v[1]===1600, p+' 본문 가로 전체 '+v);
 ok(errs.length===0, '페이지 오류 없음 '+errs.slice(0,2).join(' | '));
 console.log(pass+' pass / '+fail+' fail'); fs.unlinkSync(tmp); await b.close(); process.exit(fail?1:0);
})();
