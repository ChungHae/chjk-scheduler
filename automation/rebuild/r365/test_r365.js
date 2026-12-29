// r365 테스트 — 닛다 보안접속 단추·설정·PC용 파일 내용(실행은 윈도우에서만 가능). 사용: node test_r365.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), SH=process.argv[3]; let pass=0, fail=0; function ok(c,m){ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} }
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r365.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(), pg=await br.newPage({viewport:{width:1600,height:760},acceptDownloads:true}), errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.route(/^https?:\/\//,r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(x=>window.__T(x),c), txt=()=>pg.evaluate(()=>document.getElementById('pageOrder').innerText);
  await T(`_authUser={id:'k',name:'김재성',role:'admin'}; saveAll=function(){}; quoteSaved=[]; window.__cfg=null; window.__put=null; window.__info=[]; showInfoModal=function(a,b){ __info.push(b); };
    _fbFetch=async function(u,o){ if(/sched_nitta_cfg/.test(u)){ if(o&&o.method){ __cfg=JSON.parse(o.body); __put=u; } return {ok:true,json:async function(){ return __cfg; }}; } return {ok:true,json:async function(){ return null; }}; };
    HTMLAnchorElement.prototype.__c=HTMLAnchorElement.prototype.click; window.__href=[]; HTMLAnchorElement.prototype.click=function(){ if(/^chjk/.test(this.href)){ __href.push(this.href); return; } this.__c(); };
    switchPage('order'); _poNew(); _ds.lines=[{v:'nt',pn:'N2-1',qty:20,on:true},{v:'tpc',pn:'T1',qty:1,on:true}]; _ds.vt='nt'; renderOrderPage(); 1`);
  ok(/③ 보안접속/.test(await txt())&&/④ 발주 자료/.test(await txt()),'닛다 탭에 보안접속 칸'); if(SH) await pg.screenshot({path:path.join(SH,'r365_nt.png')});
  await T(`ntSetup()`); ok(/보안접속 주소가 없습니다/.test(await T(`__info.pop()`)),'주소가 없으면 파일을 만들지 않음');
  await T(`ntOpenCfg()`); await pg.fill('#ntCfgPortal','vpn.example.test" & calc'); await T(`ntCfgSave()`); ok(!(await T(`__put`)),'이상한 문자가 든 주소는 저장하지 않음');
  await pg.fill('#ntCfgPortal','https://vpn.example.test/'); await pg.fill('#ntCfgSite','http://a.test/x&calc'); await T(`ntCfgSave()`); ok(!(await T(`__put`)),'사이트 주소의 & 거부');
  await pg.fill('#ntCfgSite','https://order.example.test/login'); await T(`ntCfgSave()`); ok(/_?sched_nitta_cfg/.test(await T(`__put`))&&(await T(`__cfg.portal`))==='vpn.example.test','설정 저장'); if(SH) await pg.screenshot({path:path.join(SH,'r365_cfg.png')});
  await pg.evaluate(()=>{ document.getElementById('ntCfgOverlay').style.display='none'; });
  const [d]=await Promise.all([pg.waitForEvent('download'), T(`ntSetup(); 1`)]); const buf=fs.readFileSync(await d.path()), out=new TextDecoder('euc-kr').decode(buf);
  ok(/\.cmd$/.test(d.suggestedFilename())&&/set "PORTAL=vpn\.example\.test"\r\n/.test(out)&&/set "SITE=https:\/\/order\.example\.test\/login"\r\n/.test(out)&&!/@@/.test(out),'PC용 파일에 주소가 채워짐 '+d.suggestedFilename()+' '+/@@/.test(out)+' '+(out.match(/set "(PORTAL|SITE).*/g)||[]).join(' ')); ok(/준비가 끝났습니다/.test(out)&&!/[^\r]\n/.test(out),'한글 윈도우용 글자·줄바꿈');
  const labels=new Set([...out.matchAll(/^:(\w+)/gm)].map(m=>m[1])), miss=[...out.matchAll(/(?:goto |call :)(\w+)/g)].map(m=>m[1]).filter(x=>!labels.has(x)); ok(!miss.length,'이동할 곳이 모두 있음 '+miss);
  await T(`ntGo('on'); ntGo('off'); ntGo('x')`); ok((await T(`__href.join()`))==='chjknitta-on:,chjknitta-off:','켜기·끄기는 정해진 두 명령만'); 
  await T(`poTab('tpc')`); ok(!/보안접속/.test(await txt()),'TPC 탭에는 없음'); await T(`_authUser.role='user'; poTab('nt')`); ok(!/닛다 설정/.test(await txt()),'일반 직원에게 설정 단추 없음');
  ok(!errs.length,'페이지 오류 없음 '+errs.join('|')); console.log(`\n[r365] ${pass}/${pass+fail}`); fs.unlinkSync(tmp); await br.close(); process.exit(fail?1:0);
})();
