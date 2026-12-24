// r344 적용기 — (사용자 12-24) 대성 발주현황 표: 진행자 오른쪽에 '진행상태' 칸 (대성 주문현황의 진행상태: 승인·수정·반려·재수정) + 엑셀에도
const fs=require('fs'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r344: 진행상태 칸')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
rep(`<td class="c dso-by">'+esc(o.by||'')+'</td>'`, `<td class="c dso-by">'+esc(o.by||'')+'</td><td class="c dso-st" style="color:'+_dsoStCls(o.status)+'">'+esc(o.status||'')+'</td>'   /* r344: 진행상태 칸 */`);
rep(`<th>진행자</th><th>비고</th>`, `<th>진행자</th><th>진행상태</th><th>비고</th>`);
rep(`<col style="width:90px"><col></colgroup>'`, `<col style="width:90px"><col style="width:84px"><col></colgroup>'`);
s=s.split(`colspan="11" class="po-emp"`).join(`colspan="12" class="po-emp"`);
rep(`'납품요청일','진행자','비고']];`, `'납품요청일','진행자','진행상태','비고']];`);
rep(`o.deliDate||'', o.by||'', o.remk||'']);`, `o.deliDate||'', o.by||'', o.status||'', o.remk||'']);`);
rep(`{wch:11},{wch:8},{wch:30}];`, `{wch:11},{wch:8},{wch:8},{wch:30}];`);
rep(`      '#pageDsStatus .dso-rgs{ display:inline-flex; gap:4px; }',`, `      '#pageDsStatus .dso-rgs{ display:inline-flex; gap:4px; }', '#pageDsStatus td.dso-st{ font-weight:700; white-space:nowrap; }',`);
fs.writeFileSync(OUT,s); console.log('ok');
