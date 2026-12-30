// r380 테스트 — [E가 조회] (가짜 DB, 실제 클립보드 붙여넣기). 사용: node test_r380.js <index.html> [스크린샷 폴더]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const file=path.resolve(process.argv[2]), shots=process.argv[3]; let pass=0, fail=0; const ok=(c,m,e)=>{ c?pass++:fail++; console.log((c?'  ✓ ':'  ✗ ')+m+(c||e===undefined?'':' — '+JSON.stringify(e))); };
(async()=>{
  const src=fs.readFileSync(file,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
  const tmp=path.join(path.dirname(file),'_h_r380.html'); fs.writeFileSync(tmp,src);
  const br=await chromium.launch(); const cx=await br.newContext({viewport:{width:1600,height:950}}); await cx.grantPermissions(['clipboard-read','clipboard-write']); const pg=await cx.newPage(); pg.setDefaultTimeout(4000);
  const errs=[]; pg.on('pageerror',e=>errs.push(String(e))); await pg.route(/^https?:\/\//,r=>r.abort());
  await pg.goto('file://'+tmp); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ document.getElementById('authGate').style.display='none'; });
  const T=c=>pg.evaluate(c2=>window.__T(c2),c), W=ms=>pg.waitForTimeout(ms);
  await T(`_authUser={id:'김소준',name:'김소준',role:'admin'}; _fbDbUrl='https://x.test'; saveAll=function(){ window.__SV=(window.__SV||0)+1; }; debouncedFbSave=function(){}; doFbSave=function(){}; window.__MSG=[]; showInfoModal=function(t,m){ __MSG.push(t+' '+m); };
    quoteVendors=[{id:'v1',name:'가나다정밀(주)'}]; _qRows=[]; _qAllReady=true; _qAllIdx={}; priceMakers=[{id:'pmS',name:'SMC',count:0},{id:'pmC',name:'CDC',count:0}];
    window.__DB={pmS:[{spec:'KQ2T06-00A',ega:2220,extra:{'1DR3확판(개당)':890}},{spec:'D-M9BL',ega:20000},{spec:'TU0604B-20',ega:100,qr:'1~9'},{spec:'TU0604B-20',ega:90,qr:'10~'},{spec:'VQ7-6',ega:5000,st:'차단품'},{spec:'AB1-1',ega:777}],pmC:[{spec:'CDC-12',buy:5}]}; window.__PUT=[]; window.__FAIL=false;
    _priceBlobGet=async function(id){ if(__FAIL) return null; return JSON.parse(JSON.stringify(__DB[id]||null)); }; _priceBlobPut=async function(id,r){ __PUT.push(id); __DB[id]=JSON.parse(JSON.stringify(r)); }; smcQueue=[{id:'q1',spec:'as3002f-11',e:10080,status:'wait'}];
    window.RW_=function(s,x){ return Object.assign({vid:'v1',vname:'가나다정밀(주)',spec:s,name:'품목',qty:1,e:null,buy:null,sell:null,disc:'',eta:''},x||{}); };
    window.SET_=function(){ _qCart=[RW_('AS3002F-11'),RW_('KQ2U04-99A',{e:2000,buy:1400,sell:2000}),RW_('PSE300-LDC'),RW_('VV100-DUO01537'),RW_('D-M9BL'),RW_('TU0604B-20'),RW_('CDC-12'),RW_('AS3002F-11'),RW_('LVQ40-Z11N'),RW_('VQ7-6'),RW_('AB11'),RW_('실린더 (특주)'),RW_('OLD-1',{disc:'단종'})]; renderQCart(); return 1; };
    switchPage('estimate',true); _qCurId='v1'; SET_()`); await W(300);
  ok(await pg.locator('#qEgaBtn').count()===0,'다른 계정(관리자여도)에는 버튼이 없다'); await T(`qEga(); 1`); await W(200); ok(await pg.locator('#egaPaste').count()===0,'직접 불러도 열리지 않는다');
  await T(`_authUser={id:'김재성',name:'김재성',role:'admin'}; renderQCart(); 1`); const B=pg.locator('#qEgaBtn');
  ok(await B.evaluate(b=>b.closest('th').innerText.startsWith('E가')&&b.offsetWidth<=b.closest('th').clientWidth),'김재성 계정: E가 머리칸 버튼');
  await B.click(); await W(400); const clip=await pg.evaluate(()=>navigator.clipboard.readText());
  ok(clip==='AS3002F-11\nKQ2U04-99A\nPSE300-LDC\nVV100-DUO01537\nLVQ40-Z11N\nVQ7-6\nAB11','없는 품번만, 중복 없이 복사 (비슷한 품번 AB1-1 과 구분)',clip);
  const E=()=>T(`_qCart.map(function(c){return c.e;})`), txt=()=>pg.innerText('#egaOverlay');
  ok((await E())[4]===20000&&(await txt()).includes('TU0604B-20')&&(await txt()).includes('실린더 (특주)'),'가격표에 있는 E가는 바로 채우고, 수량별 가격·특주는 안내',await E());
  // 품번 목록만 붙인 경우
  const paste=async(html,text)=>{ await pg.evaluate(async([h,t])=>{ const o={'text/plain':new Blob([t],{type:'text/plain'})}; if(h) o['text/html']=new Blob([h],{type:'text/html'}); await navigator.clipboard.write([new ClipboardItem(o)]); },[html,text]); await pg.click('#egaPaste'); await pg.keyboard.press('Control+V'); await W(250); };
  await paste('',clip); ok(/품번 목록이 붙었습니다/.test(await txt()),'품번 목록만 붙이면 안내'); await paste('','엉뚱한 글'); ok(/찾지 못했습니다/.test(await txt()),'엉뚱한 글 안내');
  const D=c=>`<span style="color:${c}">●</span>`, R=(...a)=>'<tr>'+a.map(x=>`<td>${x}</td>`).join('')+'</tr>', G='rgb(0,128,0)';
  const rows=[['1','AS3002F-11','10,080','(0)','0','0','','1,741',D(G),'상세',''],['2','KQ2U04-99A','2,560','S(1,200)','2,020','0','','CN',D(G),'상세',''],['3','PSE300-LDC','','(0)','0','0','','0',D('rgb(255,255,0)'),'상세 분해','구형2'],['4','VV100-DUO01537','','','0','','','',D('rgb(255,0,0)'),'사양',''],['5','LVQ40-Z11N','30,000','(0)','0','0','','0',D('rgb(255,255,0)'),'상세','LOT관리품2'],['6','VQ7-6','7,000','(0)','0','','','',D(G),'상세','']];
  const html='<table>'+R('No','품번','E가격','BIN','물류','분해재고','고객','일본','체크','조회','조합')+rows.map(r=>R(...r)).join('')+'</table>', strip=x=>x.replace(/<[^>]+>/g,'');
  const res=()=>T(`JSON.stringify([..._ega.res].map(function(x){return [x[0],x[1].e,x[1].on];}))`), want=JSON.stringify([['AS3002F-11',10080,true],['KQ2U04-99A',2560,true],['PSE300-LDC',null,false],['VV100-DUO01537',null,false],['LVQ40-Z11N',30000,false],['VQ7-6',7000,true]]);
  await paste(html,'x'); let r=await res(); ok(r===want,'표째 복사: E가, 빈칸, 문의(노랑)는 체크 해제',r); if(shots) await pg.screenshot({path:path.join(shots,'r380_ega.png')});
  const W2=want.replace('30000,false','30000,true');   // 색이 없으면 문의 표시를 알 수 없다
  await T(`_ega.res=null;1`); await paste('',rows.map(x=>x.map(strip).join('\t')).join('\n')); r=await res(); ok(r===W2,'탭 글자',r);
  await T(`_ega.res=null;1`); await paste('',rows.map(x=>x.map(strip).filter(Boolean).join(' ')).join('\n')); r=await res(); ok(r===W2,'빈칸으로 합쳐진 글자: 0·재고를 E가로 읽지 않는다',r);
  await T(`_ega.res=null;1`); await paste('',rows.map(x=>x.map(strip).filter(Boolean).join('\n')).join('\n')); r=await res(); ok(r===W2,'칸마다 줄이 바뀐 글자',r);
  await T(`_ega.res=null;1`); await paste('',"AS3002F-11\t\t2,020\t0"); r=await res(); ok(JSON.parse(r)[0][1]===null,'E가 칸이 비면 뒤 재고 숫자를 쓰지 않는다',r);
  // 반영
  await T(`_ega.res=null;1`); await paste(html,'x'); await pg.click('text=/^반영 \\(/'); await W(400); let e=await E(); const db=()=>T(`JSON.stringify(__DB.pmS)`); let d=JSON.parse(await db());
  ok(e[0]===10080&&e[7]===10080&&e[1]===2000&&e[8]==null&&e[2]==null&&e[9]===7000,'견적: 빈칸만 채우고 적힌 E가·문의 품번은 그대로',e);
  ok(d.length===8&&d.find(x=>x.spec.toUpperCase()==='AS3002F-11').ega===10080&&d.find(x=>x.spec==='KQ2U04-99A').ega===2560&&d.find(x=>x.spec==='VQ7-6').ega===5000&&d[0].extra['1DR3확판(개당)']===890&&!d.find(x=>x.spec==='LVQ40-Z11N'),'가격표: 새 품번 2건만 추가, 있던 줄·차단품 그대로',d);
  ok(await T(`smcQueue[0].status==='ok'&&__PUT.join()==='pmS'`),'확인 대기 목록도 처리됨, 저장 한 번'); ok(/견적 3줄에 E가를 넣고, 가격표에 2건/.test(await txt()),'결과 안내',await txt());
  await pg.click('#egaOverlay >> text=닫기 >> nth=0'); await T(`qUndo();1`); ok((await E())[0]==null,'실행 취소'); await T(`qRedo&&qRedo();1`);
  await B.click(); await W(300); ok(!(await pg.evaluate(()=>navigator.clipboard.readText())).includes('KQ2U04-99A'),'등록된 품번은 다시 묻지 않는다'); await pg.click('#egaOverlay >> text=닫기 >> nth=0');
  // 적힌 E가 바꾸기 + 실패
  await T(`__DB.pmS=__DB.pmS.filter(function(x){return x.spec!=='KQ2U04-99A';}); SET_()`); await B.click(); await W(300); await paste(html,'x'); await pg.check('#egaOver'); await T(`__FAIL=true;1`); await pg.click('text=/^반영 \\(/'); await W(300); let c=await T(`JSON.stringify([_qCart[1].e,_qCart[1].buy,_qCart[1].sell])`);
  ok(c==='[2560,1800,2580]'&&/가격표에는 넣지 못했습니다/.test(await txt()),'적힌 E가 바꾸기(DC·마진 유지), 가격표 실패 안내',[c,await txt()]); await T(`__FAIL=false;1`); await pg.click('text=/^반영 \\(/'); await W(300); ok(JSON.parse(await db()).some(x=>x.spec==='KQ2U04-99A'),'다시 누르면 가격표 등록'); await pg.click('#egaOverlay >> text=닫기 >> nth=0');
  await T(`_qCart=[RW_('D-M9BL')]; renderQCart(); __MSG=[]; 1`); await B.click(); await W(300); ok((await E())[0]===20000&&/새로 조회할 품번은 없습니다/.test(await T(`__MSG.join()`)),'모두 있으면 채우고 끝',await T(`__MSG.join()`));
  await T(`__FAIL=true; _qCart=[RW_('X-100')]; renderQCart(); __MSG=[]; 1`); await B.click(); await W(300); ok(/읽지 못했습니다/.test(await T(`__MSG.join()`))&&await B.isEnabled(),'가격표를 못 읽으면 멈춘다');
  ok(errs.length===0,'스크립트 오류 없음',errs); await br.close(); fs.unlinkSync(tmp); console.log(pass+'/'+(pass+fail)); process.exit(fail?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
