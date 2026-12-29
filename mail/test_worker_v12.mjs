// Worker v12 /smc/stock 시험. 사용: node test_worker_v12.mjs [live]  (live = 실제 SMC 페이지 조회)
import fs from 'fs'; import os from 'os'; import path from 'path';
const d=fs.mkdtempSync(path.join(os.tmpdir(),'w12')); const src=fs.readFileSync(new URL('./worker.js',import.meta.url),'utf8').replace(/import \{ connect \} from 'cloudflare:sockets';/,'const connect=null;');
fs.writeFileSync(d+'/w.mjs',src); const W=(await import(d+'/w.mjs')).default; let p=0,f=0; const ok=(c,m,e)=>{ c?p++:f++; console.log((c?'  ✓ ':'  ✗ ')+m+(c?'':' '+JSON.stringify(e))); };
const real=globalThis.fetch; const call=async(items,key='K')=>{ const r=await W.fetch(new Request('https://w.dev/smc/stock',{method:'POST',headers:{'X-Mail-Key':key},body:JSON.stringify({items})}),{MAIL_KEY:'K'}); return [r.status,await r.json()]; };
if(process.argv[2]==='live'){ console.log(JSON.stringify(await call([{pn:'KQ2T06-00A',qty:10},{pn:'KQ2T06-00A',qty:100000},{pn:'ISG190-030',qty:1},{pn:'AW30-03BG-A',qty:2},{pn:'ZZZ999',qty:1},...Array(17).fill({pn:'d-m9bl',qty:1})]),null,0)); process.exit(0); }
let n=0, mode=''; const euc={'여유':[0xBF,0xA9,0xC0,0xAF],'없음':[0xBE,0xF8,0xC0,0xBD],'정품번':[0xC1,0xA4,0xC7,0xB0,0xB9,0xF8]};
globalThis.fetch=async(u,o)=>{ n++; if(mode==='500') return new Response('x',{status:500}); const b=new URLSearchParams(o.body); let h=''; 
  for(let i=0;i<20;i++){ const v=b.get('paste'+(mode==='shift'?(i+1)%20:i)); h+=`<tr><td align="center">${i+1}</td><td><input name="paste${i}" id="paste${i}" class="paste" value="${v}"><span id='ccc'>${v}</span></td><td><input name="qty${i}" value="${b.get('qty'+i)}"></td><td align="center"><font>${mode==='word'?'문의':/^A/.test(v)?'없음':'여유'}</font></td><td>${/^C/.test(v)?'<a onclick="cmd_witakmodal(1)"><img></a>':' '}</td><td><div id='cccc'>정품번</div><font>●</font><script>$.ajax({url:"<td>"})</script></td><td><a>x</a></td></tr>`; }
  const parts=h.split(/(여유|없음|정품번)/); return new Response(Buffer.concat(parts.map(x=>euc[x]?Buffer.from(euc[x]):Buffer.from(x.replace(/[^\x00-\x7f]/g,mode==='word'?'?':' '))))); };
let [st,r]=await call([{pn:'a1',qty:0},{pn:'B2',qty:3},{pn:'C3'}]); ok(st===200&&r.ok&&r.items.map(x=>x.pn+x.qty+x.stock+x.check+x.consign).join()==='A11없음정품번false,B23여유정품번false,C31여유정품번true','재고·정품번·위탁점 읽기',r);
n=0; [st,r]=await call(Array.from({length:45},(_,i)=>({pn:'B'+i,qty:1}))); ok(n===3&&r.items.length===45&&r.items[44].pn==='B44','20개씩 나눠 조회',[n]);
mode='shift'; [st,r]=await call([{pn:'A1'},{pn:'B2'}]); ok(st===502&&/모양이 바뀌어/.test(r.error),'줄이 어긋나면 읽지 않는다',r);
mode='word'; [st,r]=await call([{pn:'A1'}]); ok(!r.ok,'모르는 재고 표시는 오류',r); mode='500'; [st,r]=await call([{pn:'A1'}]); ok(/HTTP 500/.test(r.error),'SMC 쪽 오류',r);
mode=''; n=0; ok((await call([{pn:'A1'}],'X'))[0]===401&&!(await call([{pn:'<b>'}]))[1].ok&&!(await call([]))[1].ok&&!(await call(Array(101).fill({pn:'A1'})))[1].ok&&n===0,'열쇠·글자·개수 확인');
console.log(p+'/'+(p+f)); process.exit(f?1:0);
