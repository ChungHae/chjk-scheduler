// mail/worker.js v6 (전자세금계산서) 가짜 팝빌 테스트. 실행(mail 폴더에서):
//   sed "s#import { connect } from 'cloudflare:sockets';#const connect=()=>{};#" worker.js > mw.mjs && node test_worker_v6.mjs
import W from './mw.mjs';
import crypto from 'node:crypto';
let pass=0, fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('  ✓',m);} else {fail++;console.log('  ✗',m);} };
const SECRET=Buffer.from('secret-key-for-test').toString('base64');
let log=[], docs={}, dropReply=false;
const J=(o,st=200)=>new Response(JSON.stringify(o),{status:st});
globalThis.fetch=async(url,opt={})=>{
  const u=new URL(url), h=opt.headers||{}; const m=h['X-HTTP-Method-Override']||opt.method||'GET'; log.push({host:u.host,path:u.pathname+u.search,m,body:opt.body});
  if(u.host==='auth.linkhub.co.kr'){
    if(u.pathname.endsWith('/Point')) return J({remainPoint:'12345'});
    // 팝빌 공식 SDK(TokenBuilder.js)와 같은 서명인지 따로 계산해 대조
    const bd=crypto.createHash('sha256').update(opt.body).digest('base64');
    const want=crypto.createHmac('sha256',Buffer.from(SECRET,'base64')).update(`POST\n${bd}\n${h['x-lh-date']}\n*\n2.0\n${u.pathname}`).digest('base64');
    if(h.Authorization!=='LINKHUB TESTER '+want) return J({code:-1,message:'서명 불일치'},400);
    return J({session_token:'TK'});
  }
  if(h.Authorization!=='Bearer TK') return J({code:-2,message:'토큰 없음'},400);
  if(m==='ISSUE'){ const d=JSON.parse(opt.body); if(docs[d.invoicerMgtKey]) return J({code:-11000005,message:'이미 등록된 문서번호'},400);
    docs[d.invoicerMgtKey]={...d,stateCode:300,ntsconfirmNum:'NTS'+Object.keys(docs).length,invoicerMgtKey:d.invoicerMgtKey};
    if(dropReply) throw new Error('연결 끊김'); return J({code:1,message:'발행 완료',ntsConfirmNum:docs[d.invoicerMgtKey].ntsconfirmNum}); }
  if(m==='CANCELISSUE'){ const k=u.pathname.split('/').pop(); if(docs[k].stateCode!==300) return J({code:-3,message:'취소할 수 없는 상태'},400); docs[k].stateCode=600; return J({code:1}); }
  if(u.pathname==='/Taxinvoice/SELL'&&m==='POST') return J(JSON.parse(opt.body).map(k=>docs[k]).filter(Boolean));
  if(u.search==='?cfg=UNITCOST') return J({unitCost:'100'});
  if(u.search==='?cfg=CERT') return J({certificateExpiration:'20271231235959'});
  if(u.pathname==='/Taxinvoice/CertCheck') return J({code:1});
  if(u.search==='?TG=VIEW'||u.search==='?TG=CERT') return J({url:'https://pop.test'+u.pathname});
  const k=u.pathname.split('/').pop(); return docs[k]?J(docs[k]):J({code:-4,message:'문서 없음'},400);
};
const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
const ENV={MAIL_KEY:'k1',POPBILL_LINKID:'TESTER',POPBILL_SECRETKEY:SECRET};
const call=async(p,b,env=ENV,key='k1')=>{ const r=await W.fetch(new Request('https://w.test/tax/'+p,{method:'POST',headers:{'X-Mail-Key':key},body:JSON.stringify(b)}),env); return [r.status,await r.json()]; };
const inv=(o={})=>({date:today,supply:105535,tax:10554,claim:'02',memo:'비고',supplier:{name:'충해전기(주)',ceo:'김해식'},buyer:{biz:'123-45-67890',name:'대국산기',ceo:'홍길동',email:'tax@dk.co.kr'},lines:[{name:'실린더',spec:'A',qty:3,price:12345,supply:37035,tax:3704},{name:'밸브',spec:'B',qty:2,price:34250,supply:68500,tax:6850}],...o});
let st,j;
[st,j]=await call('ping',{branch:'서울'},ENV,'bad'); ok(st===401,'열쇠가 틀리면 거절');
[st,j]=await call('ping',{branch:'서울'},{MAIL_KEY:'k1'}); ok(!j.ok&&/연동키/.test(j.error),'연동키 없으면 안내');
[st,j]=await call('ping',{branch:'서울'}); ok(j.ok&&j.live===false&&j.point===12345&&j.unitCost===100&&j.certExpire==='20271231'&&j.certError==='','상태 확인 + 서명 일치'); 
ok(log.some(x=>x.path==='/POPBILL_TEST/Token')&&log.every(x=>x.host!=='popbill.linkhub.co.kr'),'기본은 테스트 환경');
[st,j]=await call('issue',{branch:'서울',key:'st1-1',inv:inv()}); const d=docs['st1-1'];
ok(j.ok&&j.nts&&!j.live,'발행'); ok(d.invoicerCorpNum==='1138114978'&&d.invoiceeCorpNum==='1234567890'&&d.taxType==='과세'&&d.purposeType==='청구'&&d.totalAmount==='116089'&&d.detailList.length===2&&d.detailList[1].supplyCost==='68500','공급자·공급받는자·금액·품목');
ok(!JSON.stringify(d).includes('tax@dk.co.kr'),'테스트 환경에서는 거래처 메일을 넣지 않음'); ok(!('forceIssue' in d),'지연발행 기본 꺼짐');
[st,j]=await call('issue',{branch:'서울',key:'st1-1',inv:inv()}); ok(j.ok&&j.existed&&Object.keys(docs).length===1,'같은 문서를 다시 눌러도 한 장');
[st,j]=await call('issue',{branch:'서울',key:'st1-1',inv:inv({date:'2026-01-02'})}); ok(!j.ok&&/이미 다른 내용/.test(j.error),'내용이 바뀐 재발행은 막음');
dropReply=true; [st,j]=await call('issue',{branch:'화성',key:'st2-1',inv:inv()}); dropReply=false; ok(j.ok&&j.existed&&docs['st2-1'].invoicerCorpNum==='4068502616','응답이 끊겨도 발행 여부를 확인 · 화성 번호');
for(const [n,o,re] of [['합계 불일치',{supply:1},/합계/],['미래 날짜',{date:'2099-01-01'},/뒤입니다/],['사업자번호 없음',{buyer:{name:'a',ceo:'b'}},/10자리/],['0원',{supply:0,tax:0,lines:[{name:'a',supply:0,tax:0}]},/0원/],['영세율에 세액',{zero:true},/영세율/]]){ [st,j]=await call('issue',{branch:'서울',key:'x-1',inv:inv(o)}); ok(!j.ok&&re.test(j.error)&&!docs['x-1'],'막음: '+n); }
[st,j]=await call('issue',{branch:'부산',key:'x-1',inv:inv()}); ok(!j.ok,'모르는 지점 거절');
[st,j]=await call('issue',{branch:'서울',key:'../a',inv:inv()}); ok(!j.ok&&/문서번호/.test(j.error),'이상한 문서번호 거절');
[st,j]=await call('info',{branch:'서울',keys:['st1-1','none']}); ok(j.ok&&j.items.length===1&&j.items[0].stateCode===300&&j.items[0].nts,'상태 조회');
[st,j]=await call('url',{branch:'서울',what:'view',key:'st1-1'}); ok(j.ok&&/st1-1/.test(j.url),'보기 주소');
[st,j]=await call('cancel',{branch:'서울',key:'st1-1'}); ok(j.ok&&docs['st1-1'].stateCode===600,'발행 취소');
[st,j]=await call('issue',{branch:'서울',key:'st1-1',inv:inv()}); ok(!j.ok,'취소한 번호로는 재발행 안 됨');
log=[]; [st,j]=await call('issue',{branch:'서울',key:'st3-1',late:true,inv:inv()},{...ENV,POPBILL_LIVE:'on'}); ok(j.ok&&j.live&&log.some(x=>x.host==='popbill.linkhub.co.kr')&&log[0].path==='/POPBILL/Token'&&docs['st3-1'].invoiceeEmail1==='tax@dk.co.kr'&&docs['st3-1'].forceIssue===true,'운영: 실제 주소·거래처 메일·지연발행 확인');
[st,j]=await call('issue',{branch:'서울',key:'st4-1',live:false,inv:inv()},{...ENV,POPBILL_LIVE:'on'}); ok(!j.ok&&!docs['st4-1'],'테스트로 확인했는데 운영이면 발행하지 않음');
console.log(`\n[worker v6] ${pass}/${pass+fail}`); process.exit(fail?1:0);
