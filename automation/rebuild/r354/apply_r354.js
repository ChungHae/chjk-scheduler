// r354 적용기 — CDC 발주 뒤 바로 확정된 주문 안내 (서버 v11). r352·r353 위에. 사용: node apply_r354.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('/* r354 */')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
rep(`      _dsLog(d.qid, j.orderNo||'', L.map(`,`      var _no=j.orderNo||(j.confirmed?'바로 확정 (번호 없음)':'');   /* r354 */\n      _dsLog(d.qid, _no, L.map(`);
rep(`CDC에 발주했습니다 — 주문번호 '+esc(j.orderNo||'')+'.</span>`,`CDC에 발주했습니다 — '+(j.confirmed?'CDC가 바로 확정했습니다. 확정된 주문에는 주문번호가 나오지 않습니다':'주문번호 '+esc(_no))+'.</span>`);
rep(`_mtToast('CDC 발주 완료 · '+(j.orderNo||''))`,`_mtToast('CDC 발주 완료 · '+_no)`);
rep(`CDC 주문 목록에 이 주문이 없는 것을 확인하셨나요?\\n`,`CDC 주문 목록에서 미확정 주문과 확정된 주문을 모두 보고, 이 주문이 없는 것을 확인하셨나요?\\n`);
rep(`mail/worker.js(v9)로`,`mail/worker.js(v11)로`);
fs.writeFileSync(OUT,s); console.log('ok');
