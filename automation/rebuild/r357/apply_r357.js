// r357 적용기 — 발주 결과를 모를 때 [CDC 주문 목록 보기]는 저장본이 아니라 항상 지금 CDC에서 받은 목록만 보여 준다. r356 위에. 사용: node apply_r357.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('/* r357 */')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
// 1) 버튼: 최근 30일로 맞추고 '꼭 새로 받기'(_cdc.must) 를 건다
rep(`  window.poCdcSee=function(){ switchPage('cdc'); cdcTab('orders'); };`,
`  window.poCdcSee=function(){ _cdc.must={at:Date.now(), ok:false, err:'', run:false}; _cdc.from=_cdcKst(-30); _cdc.to=_cdcKst(0); _cdc.rg='1m'; _cdc.tab='orders'; _cdc.msg=''; switchPage('cdc'); renderCdcPage(); };   /* r357 */`);
// 2) 결과를 모르게 된 순간 예전 확인은 무효
rep(`else { c.unsure=true; c.msg=`,`else { c.unsure=true; _cdc.must=null; c.msg=`);
// 3) 새로 받은 목록을 보기 전에는 잠금을 풀지 않는다
rep(`window.poCdcUnlock=function(){ if(!confirm(`,`window.poCdcUnlock=function(){ if(!(_cdc.must&&_cdc.must.ok)){ showInfoModal('CDC 발주','먼저 [CDC 주문 목록 보기]를 눌러 지금 CDC에 있는 주문을 확인해 주세요. 목록을 새로 받아야 다시 발주할 수 있습니다.'); return; } if(!confirm(`);
// 4) 받기 전·실패하면 저장본을 보여 주지 않는다
rep(`    if(!d){ b.innerHTML=_cdcTable(['불러오는 중…'],[],false); return; }`,
`    if(t==='orders'&&_cdcMustWait()){ var me=_cdc.must.err; b.innerHTML='<table class="po-tbl cdc-tbl" id="cdcTbl"><thead><tr><th>주문 목록</th></tr></thead><tbody><tr><td class="po-emp">'+(me?'<b style="color:#dc2626">CDC에서 주문을 받지 못했습니다. 주문이 없다는 뜻이 아닙니다.</b><br>'+esc(me)+'<br><button class="btn" style="margin-top:8px" onclick="cdcMustRetry()">다시 받기</button>':'지금 CDC에 있는 주문을 새로 받는 중입니다…')+'</td></tr></tbody></table>'; return; }
    if(!d){ b.innerHTML=_cdcTable(['불러오는 중…'],[],false); return; }`);
rep(`  async function _cdcOpen(t){
    if(!_cdc.st) _cdc.st={};`,
`  function _cdcMustWait(){ return !!(_cdc.must&&!_cdc.must.ok); }
  window.cdcMustRetry=function(){ if(_cdc.must) _cdc.must.err=''; _cdcPaint(); _cdcMustLoad(); };
  async function _cdcMustLoad(){
    var m=_cdc.must; if(!m||m.ok||m.run) return; m.run=true;
    try{
      if(!_cdc.st) _cdc.st={};
      if(!_cdc.st.orders){ var sv=await _cdcSGet('orders'); if(!_cdc.st.orders){ _cdc.st.orders=sv||false; if(sv) _cdc.data.orders=sv; } }   // 예전에 쌓인 자료를 먼저 읽어야 저장할 때 지워지지 않는다
      while(_cdc.busy) await new Promise(function(r){ setTimeout(r,200); });   // 다른 조회가 끝난 뒤에
      if(_cdc.must!==m||m.ok||_cdc.tab!=='orders') return;   // 탭을 떠났으면 돌아올 때 다시
      await cdcLoad(true,true);
    } finally { m.run=false; if(_cdc.must!==m&&_cdcMustWait()&&_cdc.tab==='orders') _cdcMustLoad(); }
  }
  async function _cdcOpen(t){
    if(t==='orders'&&_cdcMustWait()){ if(!_cdc.must.err) _cdcMustLoad(); return; }
    if(!_cdc.st) _cdc.st={};`);
// 5) 저장본을 늦게 읽어 새로 받은 것을 덮지 않게
rep(`var sv=await _cdcSGet(t); _cdc.st[t]=sv||false; if(sv){`,`var sv=await _cdcSGet(t); if(_cdc.st[t]) sv=null; else _cdc.st[t]=sv||false; if(sv){`);
rep(`    var sv2=_cdc.st[t]; if(_cdc.busy||_cdc.tab!==t) return;`,`    var sv2=_cdc.st[t]; if(_cdc.busy||_cdc.tab!==t||(t==='orders'&&_cdcMustWait())) return;`);
// 6) 받기: 누른 뒤에 시작해 오늘까지 받은 것만 인정. 확정 주문을 못 읽으면 실패로 본다
rep(`    var a=_cdc.from, z=_cdc.to; if(recent){ a=_cdcKst(-30); z=_cdcKst(0); }`,`    var a=_cdc.from, z=_cdc.to; if(recent){ a=_cdcKst(-30); z=_cdcKst(0); }
    var mu=(t==='orders'&&_cdcMustWait())?_cdc.must:null; if(mu) mu.err='';`);
rep(`'받는 중…</span>'+(_cdc.data[t]?`,`'받는 중…</span>'+(_cdc.data[t]&&!mu?`);
rep(`      _cdc.data[t]=m; if(!_cdc.st) _cdc.st={}; _cdc.st[t]=m; _cdcSPut(t, m);`,`      _cdc.data[t]=m; if(!_cdc.st) _cdc.st={}; _cdc.st[t]=m; _cdcSPut(t, m);
      if(mu){ if(m.cErr) mu.err='확정된 주문을 읽지 못했습니다. '+m.cErr; else if(a>_cdcKst(-1)||z<_cdcKst(0)) mu.err='어제와 오늘이 들어가게 기간을 넣고 다시 받아 주세요.'; else mu.ok=true; }`);
rep(`    }catch(e){ _cdc.data[t]=_cdc.data[t]||{rows:[],groups:[],orders:[]};`,`    }catch(e){ if(mu) mu.err=String(e&&e.message||e); _cdc.data[t]=_cdc.data[t]||{rows:[],groups:[],orders:[]};`);
// 7) 확정 주문을 못 읽었을 때 쌓아 둔 확정 주문을 지우지 않는다
rep(`out.confirmed=sortD(keepOut(o.confirmed).concat(fresh.confirmed||[]));`,`out.confirmed=fresh.cErr?(o.confirmed||[]):sortD(keepOut(o.confirmed).concat(fresh.confirmed||[]));`);
fs.writeFileSync(OUT,s); console.log('ok');
