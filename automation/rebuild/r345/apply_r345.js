// r345 적용기 — (사용자 12-24) 매입처: 대리점(업체) 카드를 누르면 그 업체로 기록한 정보 요약 팝업
//   담당자 · 이메일 · FAX · 주소 · 홈페이지 · 취급 품목 · 메모 · 품번 문의 이력. 팝업에서 [문의 메일 쓰기] [수정].
const fs=require('fs'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r345: 매입처 업체 요약 팝업')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
rep(`if(window.getSelection&&String(window.getSelection())) return; pvInqOpen({vendorId:vid}); };`,
`if(window.getSelection&&String(window.getSelection())) return; pvInfoOpen(vid); };
  // r345: 매입처 업체 요약 팝업
  window.pvInfoOpen=function(vid){
    var v=(typeof purchaseVendors!=='undefined'?purchaseVendors:[]).find(function(x){ return x&&x.id===vid; }); if(!v) return;
    var E=function(x){ return esc(String(x==null?'':x)); };
    var row=function(k,val){ return val?'<tr><th>'+k+'</th><td>'+val+'</td></tr>':''; };
    var cs=(v.contacts||[]).filter(function(c){ return c&&(c.role||c.name||c.phone||c.email); });
    var csH=cs.map(function(c){ return '<div class="pvf-c">'+((c.role||c.name)?'<b>'+E([c.role,c.name].filter(Boolean).join(' '))+'</b>':'')+(c.phone?'<a href="tel:'+E(String(c.phone).replace(/[^0-9+]/g,''))+'">'+E(c.phone)+'</a>':'')+(c.email?'<a href="mailto:'+E(c.email)+'">'+E(c.email)+'</a>':'')+'</div>'; }).join('');
    var hp=v.homepage||''; var hpU=hp?(hp.indexOf('://')>=0?hp:'http://'+hp):'';
    var nm=String(v.distributor||'').trim(), bk=String(v.brand||'').trim().toLowerCase();
    var inq=(typeof pvInq!=='undefined'?pvInq:[]).filter(function(q){ if(!q) return false; if(q.vendorId===vid||(q.vendorIds||[]).indexOf(vid)>=0) return true; return !!nm && (q.vendors||[]).some(function(n){ return String(n||'').trim()===nm; }) && (!bk||!q.brand||String(q.brand).trim().toLowerCase()===bk); }).sort(function(a,b){ return (b.at||0)-(a.at||0); });
    var ST={wait:['회신 대기','#b45309'],reply:['회신 받음','#15803d'],done:['완료','#6b7280']};
    var d8=function(t){ var d=new Date(t||0); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); };
    var inqH=inq.length?('<table class="pvf-iq"><thead><tr><th>날짜</th><th>문의번호</th><th>품번</th><th>상태</th></tr></thead><tbody>'+inq.slice(0,5).map(function(q){ var st=ST[q.status]||['','#6b7280']; var it=(q.items||[]); return '<tr><td>'+d8(q.at)+'</td><td>'+E(q.no||'')+'</td><td>'+E(it.slice(0,3).map(function(i){ return i.spec+' ×'+(Number(i.qty)||1); }).join(', '))+(it.length>3?' 외 '+(it.length-3):'')+'</td><td style="color:'+st[1]+';font-weight:700">'+st[0]+'</td></tr>'; }).join('')+'</tbody></table>'+(inq.length>5?'<div class="pvf-more">최근 5건만 표시 · 전체 '+inq.length+'건은 [문의함]에서</div>':'')):'<div class="pvf-more">아직 보낸 품번 문의가 없습니다.</div>';
    var h='<div class="pvf-hd"><span class="pvf-t">'+E(v.brand||'(제조사 미지정)')+'</span>'+(v.region?'<span class="pvf-rg">● '+E(v.region)+'</span>':'')+'<span class="pvf-dn">'+E(nm)+'</span><span style="flex:1"></span><button type="button" class="pvf-x" onclick="pvInfoClose()" aria-label="닫기">×</button></div>'
      +'<table class="pvf-tb"><tbody>'+row('담당자',csH)+row('대표 이메일',v.email?'<a href="mailto:'+E(v.email)+'">'+E(v.email)+'</a>':'')+row('FAX',E(v.fax||''))+row('주소',E(v.address||''))+row('홈페이지',hp?'<a href="'+E(hpU)+'" target="_blank" rel="noopener">'+E(hp)+'</a>':'')+row('취급 품목',E(v.keywords||''))+row('메모',v.memo?'<span style="white-space:pre-wrap">'+E(v.memo)+'</span>':'')+'</tbody></table>'
      +((cs.length||v.email||v.fax||v.address||hp||v.keywords||v.memo)?'':'<div class="pvf-more" style="padding:14px 18px">기록된 정보가 없습니다. [수정]에서 담당자·연락처를 넣어 주세요.</div>')
      +'<div class="pvf-sec">품번 문의 이력 <span style="font-weight:400;color:#9ca3af">'+inq.length+'건</span></div>'+inqH
      +'<div class="pvf-ft"><button type="button" class="btn" onclick="pvInfoClose(); pvInqOpen({vendorId:\\''+vid+'\\'})" style="border-color:#1B3A6B;background:#1B3A6B;color:#fff">문의 메일 쓰기</button><button type="button" class="btn" onclick="pvInfoClose(); openPurchaseModal(\\''+vid+'\\')">수정</button><span style="flex:1"></span><button type="button" class="btn" onclick="pvInfoClose()">닫기</button></div>';
    var ov=_mailOverlay('pvInfoOverlay', h, 620); var box=ov.firstChild; if(box){ box.style.borderRadius='0'; box.classList.add('pvf'); }
    ov.onclick=function(e){ if(e.target===ov) pvInfoClose(); };
  };
  window.pvInfoClose=function(){ var ov=document.getElementById('pvInfoOverlay'); if(ov) ov.style.display='none'; };
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ var ov=document.getElementById('pvInfoOverlay'); if(ov&&ov.style.display!=='none') pvInfoClose(); } });
  (function(){ var st=document.createElement('style'); st.textContent=[
    '.pvf .pvf-hd{ display:flex; align-items:center; gap:8px; padding:12px 18px; border-bottom:2px solid #1B3A6B; flex-wrap:wrap; }',
    '.pvf .pvf-t{ font-size:16px; font-weight:800; color:#1B3A6B; } .pvf .pvf-rg{ font-size:11px; font-weight:700; color:#9ca3af; } .pvf .pvf-dn{ font-size:14px; font-weight:700; color:#1a1a1a; }',
    '.pvf .pvf-x{ background:none; border:none; font-size:22px; line-height:1; color:#6b7280; cursor:pointer; padding:0 4px; }',
    '.pvf table{ width:100%; border-collapse:collapse; font-size:12.5px; }',
    '.pvf .pvf-tb th{ width:92px; text-align:left; vertical-align:top; padding:7px 10px 7px 18px; background:#fafafa; color:#888; font-weight:600; border-bottom:1px solid #e4e9f0; white-space:nowrap; }',
    '.pvf .pvf-tb td{ padding:7px 18px 7px 10px; border-bottom:1px solid #e4e9f0; color:#1a1a1a; word-break:break-all; }',
    '.pvf a{ color:#1B3A6B; text-decoration:none; } .pvf a:hover{ text-decoration:underline; }',
    '.pvf .pvf-c{ display:flex; gap:10px; flex-wrap:wrap; line-height:1.7; }',
    '.pvf .pvf-sec{ padding:14px 18px 6px; font-size:12.5px; font-weight:700; color:#14305c; }',
    '.pvf .pvf-iq{ margin:0 18px; width:calc(100% - 36px); } .pvf .pvf-iq th{ background:#fafafa; color:#888; font-weight:600; padding:5px 8px; border:1px solid #e4e9f0; text-align:left; } .pvf .pvf-iq td{ padding:5px 8px; border:1px solid #e4e9f0; }',
    '.pvf .pvf-more{ padding:6px 18px; font-size:11.5px; color:#9ca3af; }',
    '.pvf .pvf-ft{ display:flex; gap:6px; padding:14px 18px; border-top:1px solid #e4e9f0; margin-top:12px; } .pvf .pvf-ft .btn{ border-radius:0; padding:5px 12px; font-size:12.5px; }'
  ].join('\\n'); document.head.appendChild(st); })();`);
rep(`title="눌러서 이 대리점에 견적·납기 문의 메일 쓰기"`, `title="눌러서 이 대리점 정보 보기"`);
fs.writeFileSync(OUT,s); console.log('ok');
