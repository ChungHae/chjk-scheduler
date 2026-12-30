// r380 적용기 — E가 머리칸 [E가 조회] (김재성 계정만). r268·r378 위에. 사용: node apply_r380.js <in.html> <out.html>
const fs=require('fs'),path=require('path'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('// ─── r380:')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,90)); s=s.split(a).join(b); }
const M=fs.readFileSync(path.join(__dirname,'module_r380.js'),'utf8');
rep(`oncontextmenu="qColHeaderMenu(event,\\'e_col\\')" style="padding:8px 10px;text-align:center">E가</th>`,
`oncontextmenu="qColHeaderMenu(event,\\'e_col\\')" style="padding:6px 2px;text-align:center">E가'+(_egaOn()?'<br><button type="button" id="qEgaBtn" class="qc-etabtn" onclick="qEga()" title="E가가 없는 SMC 품번을 모아 복사하고, SMC 전산 조회 결과를 붙여넣어 견적과 가격표에 반영합니다">E가 조회</button>':'')+'</th>`);
rep(`  // ─── r269: SMC 확인 — SMC 품번조회에`, M+`  // ─── r269: SMC 확인 — SMC 품번조회에`);
fs.writeFileSync(OUT,s); console.log('ok');
