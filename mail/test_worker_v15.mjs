// Worker v15 lot(LOT관리품) 시험 — 실제 SMC 공개 페이지 1회 조회. 사용: NODE_USE_ENV_PROXY=1 node test_worker_v15.mjs
import fs from 'fs'; import os from 'os'; import path from 'path';
const d=fs.mkdtempSync(path.join(os.tmpdir(),'w15')); fs.writeFileSync(d+'/w.mjs',fs.readFileSync(new URL('./worker.js',import.meta.url),'utf8').replace(/import \{ connect \} from 'cloudflare:sockets';/,'const connect=null;'));
const W=(await import(d+'/w.mjs')).default, want={'ZS-46-5L-X240':true,'KQL03-34-X69':true,'LVQ40-Z11N':true,'D-M9BL':false,'ZS-46-5L':false,'PSE310-B':false};
const r=await (await W.fetch(new Request('https://w.dev/smc/stock',{method:'POST',headers:{'X-Mail-Key':'K'},body:JSON.stringify({items:Object.keys(want).map(pn=>({pn,qty:1}))})}),{MAIL_KEY:'K'})).json();
const ok=r.ok&&r.ver===15&&r.items.every(x=>x.lot===want[x.pn]); console.log(ok?'  ✓ LOT관리품 가려내기':'  ✗ '+JSON.stringify(r)); process.exit(ok?0:1);
