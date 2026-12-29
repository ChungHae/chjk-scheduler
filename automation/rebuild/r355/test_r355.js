// r355 테스트 — 발주 이름·표 정리 (발주/대성, NITTA MOORE, 탭 너비, 매입가·재고·품목코드). 가짜 서버. 사용: node test_r352.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), SH=process.argv[3]; let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r355.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1600,height:1000}}); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  let calls=[], mode='ok', dlg=[]; pg.on('dialog',d=>{ dlg.push(d.message()); d.accept(); });
  const IT={'PLJ 06N':{name:'PLJ 06N',code:'C1',price:1005,stock:19409,box:100},'STB 02':{name:'STB 02',code:'C2',price:480,stock:50,box:100},'PLJ 1/8C':{name:'PLJ 1/8C',code:'C4',price:1731,stock:0,box:100}};
  await pg.route(/^https?:\/\//, r=>{ const u=r.request().url(); if(!u.startsWith('https://w.test/')) return r.abort();
    const p=u.slice(14), b=JSON.parse(r.request().postData()||'{}'); calls.push({p,b}); const J=(o,s)=>r.fulfill({status:s||200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(o)});
    if(p==='/cdc/items') return J({ok:true,items:b.pns.map(x=>IT[x]?Object.assign({pn:x,found:true},IT[x]):{pn:x,found:false})});
    if(p==='/cdc/item') return J({ok:true,items:[IT['PLJ 1/8C']]});
    if(p==='/cdc/order'){ if(mode==='fail') return J({ok:false,error:'CDC 단가가 없는 품목입니다'},502); if(mode==='unknown') return J({ok:false,unknown:true,error:'확인하지 못했습니다'}); if(mode==='old') return J({ok:false,error:'not found'},404); if(mode==='cut') return r.abort();
      return J({ok:true,orderNo:'CA-20261228-300',sum:b.items.reduce((a,x)=>a+x.qty*1005,0),verified:true,warn:''}); }
    return J({ok:false,error:'nf'},404); });
  await pg.goto('file://'+tmp); await pg.waitForTimeout(2000); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), txt=()=>pg.evaluate(()=>document.getElementById('pageOrder').innerText), dis=s=>pg.evaluate(q=>{const e=document.querySelector(q);return e?e.disabled:null},s);
  await T(`_authUser={id:'kjs',name:'김재성',role:'admin'}; members=[{id:'m1',name:'김재성',group:'화성'}]; saveAll=function(){}; _cdcCfg={id:'ch',pw:'pw',url:'https://w.test',key:'K'}; window.__dc=[];
    _qPriceIdx={}; [['PLJ 06N','CDC'],['STB 02','CDC 씨디씨'],['PLJ 1/8 C','CDC'],['SY5120','SMC'],['UB0640','NITTA MOORE 닛다무어']].forEach(function(x){ _qPriceIdx[_qNorm(x[0])]={spec:x[0],maker:x[1]}; });
    _dsCall=async function(p,b){ window.__dc.push({p:p,b:JSON.parse(JSON.stringify(b))}); if(p==='/lookup') return {ok:true,ver:4,items:b.items.map(function(i){ return {pn:i.pn,found:true,code:'SMC-'+i.pn,price:38810,stock:{}}; })}; return {ok:true,ver:4,tmp:0,orderNo:'CN-1'}; };
    _qsBlobGet=async function(){ return [{spec:'SY5120',qty:2,e:38810,buy:25000,sell:30000},{spec:'plj06n',qty:7,e:1500,buy:1100,sell:1300},{spec:'STB 02',qty:100,buy:450,sell:600},{spec:'PLJ 1/8 C',qty:3,buy:1700,sell:2000},{spec:'UB0640',qty:1,buy:100,sell:120},{spec:'ZZZ',mk:'CDC',qty:1}]; };
    quoteSaved=[{id:'q1',title:'Q-1',vname:'대국산기',count:6,total:1,savedBy:'김재성',savedAt:Date.now()}]; switchPage('order'); 1`);
  const load=async()=>{ calls=[]; dlg=[]; await T(`_poNew(); 1`); await T(`poLoadQuote('q1')`); await pg.waitForTimeout(700); };
  await load();

  const sub=await pg.evaluate(()=>[...document.querySelectorAll('#orderSubNav .sub-tab')].map(b=>b.textContent.trim()).join(','));
  ok(sub==='발주,대성,CDC','소카테고리 '+sub);
  const seg=await pg.evaluate(()=>[...document.querySelectorAll('#pageOrder .po-vseg button')].map(b=>({t:b.textContent.replace(/\s+\d+$/,'').trim(),w:Math.round(b.getBoundingClientRect().width)})));
  ok(seg.map(x=>x.t).join('|')==='대성 (SMC)|CDC|NITTA MOORE','발주처 탭 '+seg.map(x=>x.t).join(' · '));
  ok(seg.every(x=>x.w===seg[0].w),'탭 버튼 너비 같음 '+seg.map(x=>x.w).join('/'));
  const hd=()=>pg.evaluate(()=>[...document.querySelectorAll('#pageOrder table.po-tbl thead th')].map(t=>t.textContent.trim()).filter(Boolean).join('|'));
  let h=await hd(); ok(/매입가\|재고\|품목코드/.test(h)&&!/대성가|대성 재고|대성 코드/.test(h),'대성 표 칸 '+h);
  ok(/매입가 = 대성 대리점가/.test(await txt()),'대성 표 설명: 매입가 = 대성 대리점가 × (1 − 대성 DC)');
  await T(`poTab('cdc')`); h=await hd(); ok(/매입가\|재고\|박스\|금액\|품목코드/.test(h)&&!/CDC 단가|CDC 재고|CDC 코드/.test(h),'CDC 표 칸 '+h);
  await T(`poTab('nt')`); ok(/NITTA MOORE 발주 기능은 아직/.test(await txt())&&!/닛다/.test(await txt()),'NITTA MOORE 안내');
  ok(await T(`_poVName('nt')`)==='NITTA MOORE','발주처 이름 NITTA MOORE');
  for(const w of [1600,390]){ await pg.setViewportSize({width:w,height:900}); await T(`poTab('ds')`); await pg.waitForTimeout(150); ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),w+': 옆으로 넘치지 않음'); if(SH) await pg.screenshot({path:path.join(SH,'r355_'+w+'.png')}); }
  ok(errs.length===0,'페이지 오류 없음 '+errs.join(' / '));
  await br.close(); fs.unlinkSync(tmp);
  console.log(`\n[r355] ${pass}/${pass+fail}`); process.exit(fail?1:0);
})();
