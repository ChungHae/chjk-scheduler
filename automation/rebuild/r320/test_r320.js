// r320 테스트 — 발주 화면 디자인 통일(가로 전체 · 각진 표 · 견적식 툴바). 사용: node test_r320.js <index.html>
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]); let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r320.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const errs=[];
  for(const W of [1600,1024,390]){
    const pg=await br.newPage({viewport:{width:W,height:900}}); pg.on('pageerror',e=>errs.push(String(e)));
    await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(2000);
    await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
    await pg.evaluate(()=>__T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; saveAll=function(){}; var n=Date.now(); quoteSaved=[{id:'qs1',title:'Q-1',vname:'JAMO',count:2,total:1000,savedBy:'김재성',savedAt:n,dsOrders:[{at:n,no:'SO1',n:1,sum:10,branch:'서울',by:'김재성'}]}];`));
    await pg.click('#tabOrder, .page-tab[data-page="order"]'); await pg.waitForTimeout(300);
    await pg.evaluate(()=>__T(`_poNew(); _ds.qid='qs1'; _ds.qno='Q-1'; _ds.lines=[{pn:'SY5120',qty:2,e:38810,buy:25230,sell:30000,st:'ok',on:true,code:'SMC1',price:38810,stock:{'서울':3}}]; renderOrderPage();`));
    const r=await pg.evaluate(()=>{ const pg=document.getElementById('pageOrder'), main=document.querySelector('.main');
      const rad=[...pg.querySelectorAll('*')].filter(e=>e.type!=='checkbox' && parseFloat(getComputedStyle(e).borderTopLeftRadius)>0).map(e=>e.tagName+'.'+e.className);
      const t=pg.querySelector('table.po-tbl'); const tb=pg.querySelector('.po-toolbar');
      return { rad, tblW:t.getBoundingClientRect().width, mainW:main.clientWidth, sticky:getComputedStyle(tb).position, maxw:!!pg.querySelector('[style*="max-width:1100px"]'),
        th:getComputedStyle(pg.querySelector('table.po-tbl thead th')).backgroundColor, over:document.documentElement.scrollWidth-window.innerWidth,
        ids:['poVendor','poVendorList','poDsRate','poThr','dsDate','dsType','dsCmpy','dsTel','dsAddr','dsRemk','dsMsg','dsGo'].filter(i=>!document.getElementById(i)) }; });
    if(W===1600){
      ok(!r.maxw && r.tblW>=r.mainW-2, '가로 전체 사용 (표 '+Math.round(r.tblW)+' / 화면 '+r.mainW+')');
      ok(r.rad.length===0, '둥근 모서리 없음 '+(r.rad.length?r.rad.slice(0,4).join(' '):''));
      ok(r.sticky==='sticky', '업체명 줄 = 견적 툴바처럼 위에 붙음');
      ok(r.th==='rgb(250, 250, 250)', '표 머리줄 = 견적 표와 같은 #fafafa');
      ok(r.ids.length===0, '입력칸 ID 그대로 '+r.ids.join(','));
      ok(await pg.evaluate(()=>getComputedStyle(document.getElementById('dsGo')).backgroundColor)==='rgb(27, 58, 107)', '[대성에 발주] = 견적과 같은 남색');
      await pg.evaluate(()=>__T(`dsBranch('화성')`)); ok(await pg.evaluate(()=>document.querySelector('#pageOrder .po-seg button.on').textContent)==='화성', '지점 버튼 전환');
      ok(await pg.evaluate(()=>{ const i=document.querySelector('#pageOrder td.po-inc input.po-in[type=number]'); return !!i && getComputedStyle(i).borderTopStyle==='none' && i.getAttribute('onchange')==='dsQty(0,this.value)'; }), '수량 칸 = 테두리 없이 바로 입력 (dsQty 연결)');
    } else ok(r.over<=1, W+'px 가로 넘침 없음 ('+r.over+')');
    await pg.close();
  }
  ok(errs.length===0, '페이지 오류 없음 '+errs.slice(0,2).join(' | '));
  await br.close(); try{ fs.unlinkSync(tmp); }catch(_e){}
  console.log('[r320] '+pass+'/'+(pass+fail));
})();
