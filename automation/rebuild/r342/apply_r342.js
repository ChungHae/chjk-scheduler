// r342 적용기 — (사용자 12-24) 대성 발주현황 윗줄 정리: 날짜 → [3일][1주일][1개월][3개월](누른 것 색) → [새로 받기] → 마지막 받음 … 오른쪽 끝 엑셀 아이콘(카드매출과 같은 모양)
const fs=require('fs'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r342: 윗줄 정리')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
const RG=`+[['3d','3일'],['1w','1주일'],['1m','1개월'],['3m','3개월']].map(function(p){ return '<button class="btn po-tbtn dso-rg" data-rg="'+p[0]+'" onclick="dsoRange(\\''+p[0]+'\\')">'+p[1]+'</button>'; }).join('')`;
// 옛 기간 버튼·엑셀 자리 지우기
rep(`+'<span class="po-div"></span>'${RG}   // r341: 기간 버튼
      +'<span class="po-div"></span><button class="btn po-tbtn" onclick="dsoExcel()" title="지금 보이는 조건의 품목 줄 전체를 엑셀로 받습니다">엑셀</button>'
      +'<span class="po-cnt" id="dsoMsg"></span></div>'`,
`+'<span style="flex:1"></span><button type="button" class="qic" id="dsoExcelBtn" onclick="dsoExcel()" data-tip="엑셀 다운로드" aria-label="엑셀 다운로드"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12"/><path d="M7.5 11.5 12 16l4.5-4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg></button></div>'   // r342: 윗줄 정리 — 엑셀은 오른쪽 끝 아이콘`);
// 날짜 뒤에 기간 버튼, 새로 받기 뒤에 마지막 받음
rep(`+'<button class="btn btn-primary po-tbtn" id="dsoSyncBtn" onclick="dsoSync()"`, `+'<span class="dso-rgs">'${RG}+'</span>'
      +'<button class="btn btn-primary po-tbtn" id="dsoSyncBtn" onclick="dsoSync()"`);
rep(`title="이 기간의 대성 주문현황과 세부내역을 새로 받아 옵니다">새로 받기</button>'`, `title="이 기간의 대성 주문현황과 세부내역을 새로 받아 옵니다">새로 받기</button><span class="po-cnt" id="dsoMsg"></span>'`);
// 누른 기간 버튼 색 표시 (날짜를 손으로 바꾸면 풀림)
rep(`    _dso.from=from; _dso.to=to; _dso.page=1; _dsoPaint();
    var D=_dso.data||{}; var mf=D.minFrom||'';`, `    _dso.from=from; _dso.to=to; _dso.page=1; _dso.rg=k; _dsoPaint();
    var D=_dso.data||{}; var mf=D.minFrom||'';`);
rep(`  window.dsoSetRange=function(){ var f=document.getElementById('dsoFrom')`, `  window.dsoSetRange=function(){ _dso.rg=''; var f=document.getElementById('dsoFrom')`);
rep(`    var rb=document.getElementById('dsoSyncBtn'); if(rb) rb.disabled=_dso.busy;`, `    var rb=document.getElementById('dsoSyncBtn'); if(rb) rb.disabled=_dso.busy;
    [].forEach.call(document.querySelectorAll('#pageDsStatus .dso-rg'), function(b){ b.classList.toggle('on', b.getAttribute('data-rg')===(_dso.rg||'')); });   // r342`);
rep(`      '#pageDsStatus .dso-rg{ padding:0 8px; }',`, `      '#pageDsStatus .dso-rgs{ display:inline-flex; gap:4px; }',
      '#pageDsStatus .dso-rg{ padding:0 8px; background:#fff; color:#14305c; border:1px solid #c8d2de; }',
      '#pageDsStatus .dso-rg.on{ background:#1B3A6B; color:#fff; border-color:#1B3A6B; }',
      '#pageDsStatus #dsoExcelBtn{ width:26px; min-width:26px; height:26px; border-radius:0; border-color:#1B3A6B; color:#1B3A6B; flex:0 0 auto; }',
      '#pageDsStatus #dsoExcelBtn svg{ width:15px; height:15px; }',
      '#pageDsStatus #dsoExcelBtn[data-tip]:hover::after, #pageDsStatus #dsoExcelBtn[data-tip]:focus-visible::after{ left:auto; right:0; transform:none; }',`);
fs.writeFileSync(OUT,s); console.log('ok');
