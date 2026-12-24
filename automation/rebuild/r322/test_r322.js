// r322 테스트 — 발주 화면 주황 강조 되돌림. 사용: node test_r322.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r322.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  await pg.evaluate(()=>__T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; var n=Date.now(); quoteSaved=[{id:'qs1',title:'Q-1',vname:'JAMO',count:2,total:1000,savedBy:'김재성',savedAt:n,dsOrders:[{at:n,no:'SO1',n:1,sum:10,branch:'서울',by:'김재성'}]}];`));
  await pg.click('#tabOrder, .page-tab[data-page="order"]'); await pg.waitForTimeout(300);
  await pg.evaluate(()=>__T(`_poNew(); _ds.qid='qs1'; _ds.lines=[{pn:'S',qty:2,e:38810,buy:25230,sell:30000,st:'ok',on:true,code:'SMC1',price:38810}]; renderOrderPage();`));
  const O='rgb(194, 65, 12)';
  const c=await pg.evaluate(()=>{ const g=(sel,p)=>{ const e=document.querySelector(sel); return e?getComputedStyle(e)[p]:null; };
    return { go:g('#dsGo','backgroundColor'), seg:g('#pageOrder .po-seg button.on','backgroundColor'), cur:g('#pageOrder tr.po-cur td','backgroundColor'),
      badge:g('#pageOrder .po-scroll .po-chip','color'), title:g('#pageOrder .po-sub b','color'),
      dsp:[...document.querySelectorAll('#pageOrder td.r')].map(td=>getComputedStyle(td).color).filter(x=>x==='rgb(194, 65, 12)').length,
      no:[...document.querySelectorAll('#pageOrder td')].filter(td=>td.textContent==='SO1').map(td=>getComputedStyle(td).color)[0],
      rad:[...document.querySelectorAll('#pageOrder *')].filter(e=>e.type!=='checkbox'&&parseFloat(getComputedStyle(e).borderTopLeftRadius)>0).length }; });
  ok(c.go===O, '[대성에 발주] 주황'); ok(c.seg===O, '고른 지점 버튼 주황'); ok(c.cur==='rgb(255, 247, 237)', '고른 견적 줄 연한 주황');
  ok(c.badge===O, "'대성 발주 N' 배지 주황"); ok(c.title===O, "제목 '대성산업 발주' 주황"); ok(c.dsp>=1, '대성가 칸 주황'); ok(c.no===O, '최근 발주 주문번호 주황');
  ok(c.rad===0, '모양은 그대로 각짐'); ok(errs.length===0, '페이지 오류 없음');
  await br.close(); try{ fs.unlinkSync(tmp); }catch(_e){} console.log('[r322] '+pass+'/'+(pass+fail));
})();
