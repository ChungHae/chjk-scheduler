// r341 적용기 — (사용자 12-24) 대성 발주현황: '대리점가 (E가)' · 엑셀 받기 · 칸 넓히고 비고 줄이기 · 3일/1주일/1개월/3개월 버튼 · 오른쪽 위 합계 글 없앰
const fs=require('fs'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r341: 기간 버튼')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
rep(`<th>대리점가</th><th>납품요청일</th><th>진행자</th><th>비고</th>`, `<th>대리점가 (E가)</th><th>납품요청일</th><th>진행자</th><th>비고</th>`);
rep(`<colgroup><col style="width:96px"><col style="width:130px"><col style="width:120px"><col style="width:20%"><col style="width:60px"><col style="width:95px"><col style="width:110px"><col style="width:95px"><col style="width:100px"><col style="width:80px"><col></colgroup>'`,
    `<colgroup><col style="width:106px"><col style="width:146px"><col style="width:136px"><col style="width:24%"><col style="width:70px"><col style="width:106px"><col style="width:122px"><col style="width:116px"><col style="width:110px"><col style="width:90px"><col></colgroup>'`);
// 오른쪽 위 합계 글 없앰 + 기간 버튼 + 엑셀
rep(`+'<span class="po-cnt" id="dsoMsg"></span><span style="flex:1"></span><span class="po-cnt" id="dsoCnt"></span></div>'`,
    `+'<span class="po-div"></span>'+[['3d','3일'],['1w','1주일'],['1m','1개월'],['3m','3개월']].map(function(p){ return '<button class="btn po-tbtn dso-rg" data-rg="'+p[0]+'" onclick="dsoRange(\\''+p[0]+'\\')">'+p[1]+'</button>'; }).join('')   // r341: 기간 버튼
      +'<span class="po-div"></span><button class="btn po-tbtn" onclick="dsoExcel()" title="지금 보이는 조건의 품목 줄 전체를 엑셀로 받습니다">엑셀</button>'
      +'<span class="po-cnt" id="dsoMsg"></span></div>'`);
rep(`  window.dsoPage=function(n){`, `  window.dsoRange=function(k){   // r341: 기간 버튼 — 오늘까지 3일·1주일·1개월·3개월
    var days={'3d':3,'1w':7,'1m':30,'3m':91}[k]||30; var to=_dsoYmd(_dsoKst(0)), from=_dsoYmd(_dsoKst(-(days-1)));
    var f=document.getElementById('dsoFrom'), t=document.getElementById('dsoTo'); if(f) f.value=from; if(t) t.value=to;
    _dso.from=from; _dso.to=to; _dso.page=1; _dsoPaint();
    var D=_dso.data||{}; var mf=D.minFrom||'';
    if(!_dso.busy && (!mf || from<mf)) _dsoSync(from, mf && mf>from ? mf : to, true);   // 아직 안 받은 앞 기간은 자동으로 받기
  };
  window.dsoExcel=function(){   // r341: 엑셀 받기 (지금 조건의 품목 줄 전체)
    if(typeof XLSX==='undefined'){ showInfoModal('엑셀','엑셀 도구를 아직 불러오지 못했습니다. 잠시 후 다시 눌러 주세요.'); return; }
    var list=_dsoList(); var rows=[['발주일','온라인주문번호','대성코드','규격','수량','매입가','금액','대리점가 (E가)','납품요청일','진행자','비고']];
    list.forEach(function(x){ var o=x.o; x.items.forEach(function(it){ var q=Number(it.qty)||0, p=Number(it.price)||0;
      rows.push([o.date||'', o.no||'', it.code||'', it.name||'', q, p, q*p, Number(it.list)||'', o.deliDate||'', o.by||'', o.remk||'']); }); });
    if(rows.length<2){ showInfoModal('엑셀','받을 줄이 없습니다.'); return; }
    var ws=XLSX.utils.aoa_to_sheet(rows); ws['!cols']=[{wch:11},{wch:16},{wch:15},{wch:28},{wch:7},{wch:11},{wch:12},{wch:12},{wch:11},{wch:8},{wch:30}];
    for(var r=1;r<rows.length;r++){ [4,5,6,7].forEach(function(c){ var a=XLSX.utils.encode_cell({r:r,c:c}); if(ws[a] && typeof ws[a].v==='number') ws[a].z='#,##0'; }); }
    var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, '대성 발주현황');
    XLSX.writeFile(wb, '대성발주현황_'+(_dso.from||'').replace(/-/g,'')+'-'+(_dso.to||'').replace(/-/g,'')+'.xlsx');
  };
  window.dsoPage=function(n){`);
// 받은 가장 이른 날짜 기억 (기간 버튼이 모자란 앞 기간만 받게)
rep(`      D.upd=Date.now(); patch.upd=D.upd;`, `      D.upd=Date.now(); patch.upd=D.upd;
      var _f8=String(from||''); if(_f8 && (!D.minFrom || _f8<D.minFrom)){ D.minFrom=_f8; patch.minFrom=_f8; }   // r341`);
rep(`      '#pageDsStatus select.po-flat{ width:auto; }`, `      '#pageDsStatus .dso-rg{ padding:0 8px; }',
      '#pageDsStatus select.po-flat{ width:auto; }`);
fs.writeFileSync(OUT,s); console.log('ok');
