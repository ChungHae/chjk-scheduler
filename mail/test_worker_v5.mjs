// mail/worker.js v5 (주문현황·세부내역) 가짜 WMIS 테스트. 실행: sed "s#import { connect } from 'cloudflare:sockets';#const connect=()=>{};#" worker.js > mw.mjs && node test_worker_v5.mjs
import W from './mw.mjs';
let pass=0, fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} };
const log=[];
globalThis.fetch = async (url, opt={}) => {
  const u=new URL(url); const p=u.pathname; const ck=(opt.headers&&opt.headers.Cookie)||''; log.push({p,m:opt.method||'GET',q:Object.fromEntries(u.searchParams)});
  const J=(o,st=200,h={})=>new Response(JSON.stringify(o),{status:st,headers:Object.assign({'content-type':'application/json'},h)});
  if(p==='/a09/w/login') return new Response('x',{status:200,headers:{'set-cookie':'JSESSIONID=AAA; Path=/'}});
  if(p==='/a09/w/login/process') return J({},200,{'set-cookie':'JSESSIONID=BBB; Path=/'});
  if(!ck.includes('JSESSIONID=BBB')) return new Response('stub');
  if(p==='/a09/w/main') return new Response("x $.each('{userId=S0757, userName=충해전기(주), compCode=A000000001}'.replace(/{/g, '')");
  if(p==='/a09/w/agt/saleOrdQ/selectListSaleOrdQ') return J([{custOrderNo:'CN-202612-1298',custOrderNoSeq:2,orderDate:'20261222',orderDateFormat:'2026-12-22',saleOrderNo:'SN1',deliDate:'2026-12-22',statusCd:'W01',statusCdName:'승인',itemName:'V111-5LZ',ordrQty:10,unitPrice:15600,vatAmt:15600,orderQtySum:2,userName:'양지은',salePrice:156000,updtDate:'2026-12-22 오후 1:00:00'}]);
  if(p==='/a09/w/agt/saleOrdE/selectMajorStoreCd') return new Response('MA001');
  if(p==='/a09/w/agt/saleOrdE/selectCustOrderDetailInfo'){ if(u.searchParams.get('p_CUST_ORDER_NO')==='CN2026120000') return new Response('err',{status:500});
    return J([{ITEM_CD:'SMC000223816',ITEM_NAME:'V111-5LZ',ORDR_QTY:10,UNIT_PRICE:15600,CUST_TYPE_UNIT_PRICE:24000},{ITEM_CD:'SMC000274071',ITEM_NAME:'SY3120-5LZE-M5',ORDR_QTY:2,UNIT_PRICE:24090,CUST_TYPE_UNIT_PRICE:37050}]); }
  if(p==='/a09/w/agt/saleOrdE/selectCustOrderMasterInfo') return J([{REMK:'충해전기 Q2612-01 / 테스트',DELI_TYPE:'충해전기',DELI_CMPY:'구로정기배송',DELI_PLACE:'서울 구로'}]);
  if(p==='/a09/w/agt/saleOrdE/saveCustOrderInfo') throw new Error('저장 호출 금지');
  return new Response('nf',{status:404});
};
const env={MAIL_KEY:'k1'}; const CRED={id:'S0757',pw:'pw'};
const call=async(path,body)=>{ const r=await W.fetch(new Request('https://w.test/wmis'+path,{method:'POST',headers:{'X-Mail-Key':'k1','Content-Type':'application/json'},body:JSON.stringify(Object.assign({cred:CRED},body||{}))}),env); return [r.status, await r.json()]; };
let [st,j]=await call('/orders',{from:'2026-12-01',to:'2026-12-24'});
ok(st===200&&j.ok&&j.ver===5&&j.orders.length===1,'orders: 목록');
const q=log.find(x=>x.p==='/a09/w/agt/saleOrdQ/selectListSaleOrdQ').q; ok(q.fromDate==='20261201'&&q.toDate==='20261224'&&q.userId==='S0757'&&q.status==='%','orders: 조회 조건 = 화면과 같음');
const o=j.orders[0]; ok(o.no==='CN-202612-1298'&&o.seq===2&&o.n===2&&o.status==='승인'&&o.first.price===15600&&o.date==='2026-12-22','orders: 줄 모양');
[st,j]=await call('/orders',{}); ok(j.ok&&/^\d{8}$/.test(j.from)&&/^\d{8}$/.test(j.to)&&j.from<j.to,'orders: 기간 없으면 최근 60일');
[st,j]=await call('/orderDetails',{orders:[{no:'CN-202612-1298',seq:2},{no:'CN-202612-0000',seq:1}]});
ok(j.ok&&j.details.length===2,'orderDetails: 2건');
const d=j.details[0]; ok(d.ok&&d.items.length===2&&d.items[1].name==='SY3120-5LZE-M5'&&d.items[1].qty===2&&d.items[1].price===24090&&d.items[1].list===37050,'orderDetails: 규격·수량·매입가');
ok(d.remk==='충해전기 Q2612-01 / 테스트'&&d.deliPlace==='서울 구로','orderDetails: 기타요청사항·도착지');
const dq=log.filter(x=>x.p==='/a09/w/agt/saleOrdE/selectCustOrderDetailInfo')[0].q; ok(dq.p_CUST_ORDER_NO==='CN2026121298'&&dq.p_CUST_ORDER_NO_SEQ==='2'&&dq.p_STORE_CD==='MA001','orderDetails: 주문번호는 - 빼고');
ok(!j.details[1].ok&&j.details[1].error,'orderDetails: 한 건 실패해도 나머지는 받음');
[st,j]=await call('/orderDetails',{orders:Array.from({length:30},(_,i)=>({no:'CN-1-'+i,seq:1}))}); ok(j.details.length===15,'orderDetails: 한 번에 15건까지');
ok(!log.some(x=>x.m==='POST'&&x.p.indexOf('/saleOrdE/save')>=0),'저장 요청 없음');
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
