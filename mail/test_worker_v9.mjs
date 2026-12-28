// Worker v9 (/cdc/order) 테스트 — 가짜 CDC 서버. 사용: sed "s#import { connect } from 'cloudflare:sockets';#const connect=()=>{};#" worker.js > mw.mjs && node test_worker_v9.mjs
import W from './mw.mjs';
let pass=0, fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} };
let mode='ok', db=[], posts=[];
const H=(b,i)=>new Response(b,Object.assign({status:200,headers:{'Content-Type':'text/html'}},i||{})), J=o=>new Response(JSON.stringify(o),{status:200});
const day=new Date(Date.now()+9*3600000).toISOString().slice(0,10).replace(/-/g,'/');
const P={'PLJ 06N':['C1','1005.0000'],'STB 02':['C2','480.0000'],'NOPRICE':['C3','0']};
const page=(o)=>`<form method="post" id='pForm' action="/order/itemOrderProc"><input type="hidden" name="branchTP" value="S"/><input value="205470" type="hidden" name="custCD"><input type="checkbox" id="directYN"><input type="hidden" name="directYN" value="${o?o.directYN:''}">`
  +(o?o.rows.map(r=>`<input type="checkbox" name="detailDel" value="1"><input name="itemCD" value="${r.cd}"><input name="itemQTY" value="${r.q}"><input name="itemAMT" value="${Number(r.a).toLocaleString('en-US')}">`).join(''):'')
  +`<input type="hidden" name="millCD" value="CA"><input type="hidden" name="userTP" value="C"><input type="hidden" name="creEmpNO" value="E&amp;1"><input type="hidden" name="orderNO" value="${o?o.no:''}"><input type="hidden" name="pgmID" value="BBAE010"><input type="hidden" name="_csrf" id="_csrf" value="T9"></form>`;
globalThis.fetch=async(u,o)=>{ o=o||{}; const url=new URL(u), p=url.pathname, sp=new URLSearchParams(o.body||''), b=Object.fromEntries(sp);
  if(p==='/') return new Response('<input type="hidden" name="_csrf" value="T0">',{headers:{'set-cookie':'JSESSIONID=A'}});
  if(p==='/login') return new Response('',{status:302,headers:{location:'/main','set-cookie':'JSESSIONID=B'}});
  if(p==='/main') return H('<span>[205470] 충해전기(주)</span><input type="hidden" name="_csrf" value="T1">');
  if(p==='/deal/itemDeadLineList') return H('<input type="hidden" name="millCD" value="CA"><input type="hidden" name="custCD" value="205470">');
  if(p==='/order/getItemCodeAndPrice'){ const m=P[b.itemNM]; return J({list:m?[{itemCD:m[0],itemNM:b.itemNM,itemDAN:m[1]}]:[]}); }
  if(p==='/order/getItemOrderListSimple'){ if(mode==='listfail'&&posts.length) return H('x',{status:500}); return J({code:'0',list:db.map(x=>({yymmddDT:day,seqNO:x.seq,orderNO:'',confirmYN:'N'}))}); }
  if(p==='/order/itemOrderInfo'){ if(url.searchParams.get('condition')==='I') return H(mode==='changed'?page().replace('itemOrderProc','other'):page()); return H(page(db.find(x=>x.seq===url.searchParams.get('seqNO')))); }
  if(p==='/order/itemOrderProc'){ posts.push(sp); if(mode==='e403') return H('no',{status:403}); if(mode==='silent') return H('ok');
    const cd=sp.getAll('itemCD'), q=sp.getAll('itemQTY'), a=sp.getAll('itemAMT');
    if(mode==='other'){ db.push({seq:'900',directYN:'N',no:'',rows:[{cd:'ZZ',q:1,a:1}]}); return H('ok'); }
    db.push({seq:'901',directYN:'N',no:'',rows:[{cd:'ZZ',q:1,a:1}]});   // 같은 순간 다른 직원의 주문
    db.push({seq:'902',directYN:sp.get('directYN'),no:'CA-'+day.replace(/\//g,'')+'-902',rows:cd.map((c,i)=>({cd:c,q:q[i],a:mode==='amt'?1:a[i]}))});
    if(mode==='drop') throw new Error('socket'); return H('',{status:302}); }
  return H('nf',{status:404}); };
const call=async(b,m)=>{ mode=m||'ok'; db=[{seq:'217',directYN:'N',no:'CA-X-217',rows:[{cd:'C1',q:7,a:7035}]}]; posts=[]; const r=await W.fetch(new Request('https://w.dev/cdc/order',{method:'POST',headers:{'X-Mail-Key':'K'},body:JSON.stringify(Object.assign({cred:{id:'a1',pw:'p'},chulDate:day,items:[{code:'C1',pn:'PLJ 06N',qty:7},{code:'C2',pn:'STB 02',qty:150,memo:'급함'}]},b))}),{MAIL_KEY:'K'}); return r.json(); };
let r=await call({remk:'비고'}); const f=posts[0];
ok(r.ok&&r.verified&&r.orderNo==='CA-'+day.replace(/\//g,'')+'-902','다른 직원 주문과 섞여도 내 주문번호를 찾음 '+r.orderNo);
ok(f.getAll('itemCD').join()==='C1,C2'&&f.getAll('itemQTY').join()==='7,150'&&f.getAll('itemVAT').join()==='704,7200'&&f.getAll('totalAMT').join()==='7739,79200'&&f.getAll('befItemDAN')[0]==='1005.0000'&&f.getAll('flag').join()==='I,I','품목 줄 값 = 화면에서 본 계산');
ok(f.get('_csrf')==='T9'&&f.get('branchTP')==='S'&&f.get('creEmpNO')==='E&1'&&f.get('seqNO')==='0'&&f.get('condition')==='I'&&f.get('directYN')==='N'&&f.get('bigo')==='비고','주문서 숨은 값');
ok(posts.length===1&&r.sum===79035,'한 번만 저장, 합계 '+r.sum);
r=await call({direct:{cust:'화성영업소',tel:'031',addr:'화성시'}}); ok(r.verified&&posts[0].get('directYN')==='Y'&&posts[0].get('directAddr')==='화성시','직송');
r=await call({direct:{cust:'화성',tel:'',addr:'x'}}); ok(!r.ok&&!posts.length,'직송 칸이 비면 저장 안 함');
r=await call({dryRun:true}); ok(r.dryRun&&!posts.length&&!JSON.stringify(r).includes('T9'),'dryRun 은 저장 안 함');
r=await call({items:[{code:'WRONG',pn:'PLJ 06N',qty:1}]}); ok(!r.ok&&!posts.length,'코드가 다르면 멈춤');
r=await call({items:[{code:'C3',pn:'NOPRICE',qty:1}]}); ok(!r.ok&&!posts.length,'단가 없으면 멈춤');
r=await call({items:[{code:'C1',pn:'PLJ 06N',qty:1.5}]}); ok(!r.ok&&!posts.length,'수량이 정수가 아니면 멈춤');
r=await call({chulDate:'2020-01-01'}); ok(!r.ok&&!posts.length,'지난 출고일자 막음');
r=await call({},'changed'); ok(!r.ok&&!r.unknown&&!posts.length,'화면이 바뀌면 저장 안 함');
r=await call({},'drop'); ok(r.ok&&posts.length===1,'저장 중 연결이 끊겨도 목록에서 찾으면 완료, 다시 보내지 않음');
r=await call({},'silent'); ok(r.unknown&&posts.length===1,'응답은 왔는데 새 주문이 없으면 확인 필요');
r=await call({},'listfail'); ok(r.unknown,'저장 뒤 목록을 못 읽으면 확인 필요');
r=await call({},'other'); ok(r.unknown&&/900/.test(r.error),'새 주문의 품목이 다르면 확인 필요');
r=await call({},'e403'); ok(!r.ok&&!r.unknown,'CDC 가 거절하면 실패');
r=await call({},'amt'); ok(r.ok&&!r.verified&&/금액/.test(r.warn),'금액이 다르게 들어가면 경고');
console.log(`\n[worker v9] ${pass}/${pass+fail}`); process.exit(fail?1:0);
