// r340 적용기 — (사용자 12-24) 대성 발주현황 표: 주문 머리줄 없애고 한 줄에 한 품목
//  칸 = 발주일 · 온라인주문번호(CN…) · 대성코드(SMC…) · 규격 · 수량 · 매입가 · 금액 · 대리점가 · 납품요청일 · 진행자 · 비고. '승인'·'N품목' 표기 없앰.
const fs=require('fs'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r340: 한 줄에 한 품목')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
const i=s.indexOf("      var o=x.o, tot=0; x.items.forEach(function(it){ tot+=(Number(it.qty)||0)*(Number(it.price)||0); });");
const j=s.indexOf("      return head+rows;", i); if(i<0||j<0) throw new Error('render block');
s=s.slice(0,i)+`      var o=x.o;   // r340: 한 줄에 한 품목 (주문 머리줄 없음)
      return x.items.map(function(it, k){ var a=(Number(it.qty)||0)*(Number(it.price)||0);
        return '<tr class="'+(k===0?'dso-first':'dso-cont')+'"><td class="c dso-d">'+esc(o.date||'')+'</td><td class="c dso-no">'+esc(o.no||'')+'</td><td class="c dso-code">'+esc(it.code||'')+'</td>'
          +'<td class="dso-nm">'+esc(it.name||'')+'</td><td class="r">'+_dsFmt(it.qty)+'</td><td class="r">'+_dsFmt(it.price)+'</td><td class="r"><b>'+_dsFmt(a)+'</b></td>'
          +'<td class="r dso-list">'+(it.list?_dsFmt(it.list):'')+'</td><td class="c dso-dd">'+esc(o.deliDate||'')+'</td><td class="c dso-by">'+esc(o.by||'')+'</td>'
          +'<td class="dso-rm" title="'+esc(o.remk||'')+'">'+esc(o.remk||'')+'</td></tr>'; }).join('');`+s.slice(j+"      return head+rows;".length);
rep(`<colgroup><col style="width:140px"><col><col style="width:70px"><col style="width:100px"><col style="width:120px"><col style="width:100px"><col style="width:100px"></colgroup>'`,
`<colgroup><col style="width:96px"><col style="width:130px"><col style="width:120px"><col style="width:20%"><col style="width:60px"><col style="width:95px"><col style="width:110px"><col style="width:95px"><col style="width:100px"><col style="width:80px"><col></colgroup>'`);
rep(`'<thead><tr><th>대성코드</th><th>규격</th><th>수량</th><th>매입가</th><th>금액</th><th>대리점가</th><th>납품요청일</th></tr></thead>`,
`'<thead><tr><th>발주일</th><th>온라인주문번호</th><th>대성코드</th><th>규격</th><th>수량</th><th>매입가</th><th>금액</th><th>대리점가</th><th>납품요청일</th><th>진행자</th><th>비고</th></tr></thead>`);
s=s.split(`b.innerHTML='<tr><td colspan="7" class="po-emp">`).join(`b.innerHTML='<tr><td colspan="11" class="po-emp">`);
// 개수 = 품목 줄 기준 페이지 (주문 40건 → 품목 100줄)
rep(`var list=_dsoList(); var PER=40;`, `var list=_dsoList(); var PER=60;`);
rep(`      '#pageDsStatus select.po-flat{ width:auto; }`, `      '#pageDsStatus tr.dso-first td{ border-top:1px solid #c8d2de; } #pageDsStatus tr.dso-cont td.dso-d, #pageDsStatus tr.dso-cont td.dso-no{ color:#c0c7d2; }',
      '#pageDsStatus td.dso-d{ color:#6b7280; white-space:nowrap; } #pageDsStatus td.dso-no{ font-weight:600; color:#14305c; white-space:nowrap; } #pageDsStatus td.dso-by{ color:#374151; white-space:nowrap; } #pageDsStatus td.dso-code{ color:#6b7280; font-size:12px; white-space:nowrap; }',
      '#pageDsStatus td.dso-rm{ display:table-cell; max-width:none; color:#374151; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }',
      '#pageDsStatus table.dso-tbl{ table-layout:fixed; } #pageDsStatus td.dso-nm{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }',
      '#pageDsStatus select.po-flat{ width:auto; }`);
rep(`    if((o.n||1)<=1) return false;                     // 1품목은 목록 줄이 곧 세부내역
`, `    if((o.n||1)<=1){ var it0=old&&Array.isArray(old.items)&&old.items[0]; return !it0 || !it0.code || String(old.seq)!==String(o.seq) || String(old.updt||'')!==String(o.updt||''); }   // r340: 1품목도 대성코드 받기
`);
rep(`        if((o.n||1)<=1){ rec.items=[{code:(old&&old.items&&old.items[0]&&old.items[0].code)||'', name:o.first.name, qty:o.first.qty, price:o.first.price, list:0}]; }
        else if(_dsoNeedDetail(o, old)){ need.push({no:o.no, seq:o.seq}); }`,
`        if((o.n||1)<=1 && !(old&&old.items&&old.items[0]&&old.items[0].code)){ rec.items=[{code:'', name:o.first.name, qty:o.first.qty, price:o.first.price, list:0}]; }   // 세부 받기 전 임시
        if(_dsoNeedDetail(o, old)){ need.push({no:o.no, seq:o.seq}); }`);
fs.writeFileSync(OUT,s); console.log('ok');
