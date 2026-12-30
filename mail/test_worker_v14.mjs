// Worker v14 /smc/detail 시험 (가짜 SMC 상세 재고 칸, EUC-KR). 사용: node test_worker_v14.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process';
const d=fs.mkdtempSync(path.join(os.tmpdir(),'w14')); fs.writeFileSync(d+'/w.mjs',fs.readFileSync(new URL('./worker.js',import.meta.url),'utf8').replace(/import \{ connect \} from 'cloudflare:sockets'[^\n]*/,'const connect=null;'));
const W=(await import(d+'/w.mjs')).default; let p=0,f=0; const ok=(c,m,e)=>{ c?p++:f++; console.log((c?'  ✓ ':'  ✗ ')+m+(c?'':' '+JSON.stringify(e))); };
const euc=s=>execFileSync('iconv',['-f','utf-8','-t','euc-kr'],{input:s});
const page=(logi,note)=>`<table class="srch_3s_stock"><tr><th width="10%">재고</th><td><table class="srch_busan_stock"><tr><th>대전 물류 창고</th><td>${logi}</td></tr></table><!-- <td>숨은 공급불가</td> --></td><div class="modal_srch"></div><th width="10%">비고</th><td><span class="srch_btn_buy"><a href="javascript:cmd_gumae('X');">구매문의</a></span> ${note}</td></tr></table><div class="srch_3s_red11"><li>※</li></div>`;
const P={ 'C1':page('재고 100개 이상 보유','-'), 'C2':page('재고 10개 이하 보유(※ 문의요망) <span>(국내생산가능품 <a href="javascript:popup_produt_qty(\'C2\')">[수량확인]</a> )</span>','-'),
  'H1':page('0 <span style="color:#ff5203">[조합가능] 50개 이하 </span>',"<span>( 별도문의 )</span>"), 'M1':page('0 (국내생산가능품 [수량확인] )',"공급불가 (-별도문의-)"),
  'J1':page('0',"<span>( 별도문의 )</span>"), 'X1':page('0',"공급불가 ( 별도문의 )") };
let calls=[]; globalThis.fetch=async(u,o)=>{ u=String(u); calls.push([u,o&&o.headers]); const pn=decodeURIComponent(u.split('query=')[1]); if(pn==='E500') return new Response('x',{status:500}); return new Response(P[pn]?euc(P[pn]):euc('<html>없음</html>'),{status:200}); };
const call=async(b,key='K')=>{ calls=[]; const r=await W.fetch(new Request('https://w.dev/smc/detail',{method:'POST',headers:{'X-Mail-Key':key},body:JSON.stringify(b)}),{MAIL_KEY:'K'}); return [r.status, await r.json()]; };
let [s,r]=await call({pns:['c1','C2','H1','M1','J1','X1','NONE','c1']}); const by={}; (r.items||[]).forEach(x=>by[x.pn]=x);
ok(r.ok&&r.items.length===7&&calls.length===7,'중복 빼고 품번마다 1번',[r,calls.length]);
ok(by.C1.logi==='100+'&&!by.C1.combo&&!by.C1.prod&&!by.C1.nosup,'C1 물류 100개 이상',by.C1);
ok(by.C2.logi==='10-'&&by.C2.prod,'C2 10개 이하 + 국내생산',by.C2);
ok(by.H1.logi==='0'&&by.H1.combo===50&&by.H1.ask&&!by.H1.nosup,'H1 조합가능 50',by.H1);
ok(by.M1.prod&&by.M1.nosup,'M1 국내생산 + 공급불가 표시',by.M1);
ok(by.J1.logi==='0'&&!by.J1.prod&&!by.J1.combo&&by.J1.ask&&!by.J1.nosup,'J1 물류 0 + 별도문의만 (주석 속 공급불가는 무시)',by.J1);
ok(by.X1.nosup,'X1 공급불가',by.X1); ok(by.NONE.found===false,'상세 칸 없으면 found:false',by.NONE);
ok(calls.every(([u,h])=>/result_as400_ajax\.asp/.test(u)&&h['X-Requested-With']==='XMLHttpRequest'),'상세 재고 주소 + XHR 머리말');
ok((await call({pns:['A']},'X'))[0]===401,'열쇠 틀리면 401'); ok(!(await call({pns:['<b>']}))[1].ok,'이상한 글자 거절'); ok(!(await call({pns:Array.from({length:41},(_,i)=>'P'+i)}))[1].ok,'41개 거절'); ok(!(await call({}))[1].ok,'빈 목록 거절');
[s,r]=await call({pns:['E500']}); ok(s===502&&/HTTP 500/.test(r.error),'SMC 오류는 502',r);
console.log(p+'/'+(p+f)); process.exit(f?1:0);
