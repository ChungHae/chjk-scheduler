// r347 적용기 — (사용자 12-28 "홈택스 세금계산서 발행 … 자동 발행이 가능한 부분으로") 세금계산서 바로 발행 + 회계 아래 [세금계산서] 탭
//   바탕에 r273(거래명세서)이 있어야 한다. 정식에 올릴 때는 r273 → r347 순서. 발행 서버는 mail/worker.js v6.
//   사용: node apply_r347.js <in.html> <out.html>
const fs=require('fs'), path=require('path'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
if(s.includes('r347: 세금계산서 바로 발행')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
// 탭: 상단 [거래명세서](숨김) 자리를 없애고 회계 아래로
s=s.replace(/  <button class="page-tab" data-page="stmt"[^>]*>거래명세서<\/button><!--[^>]*-->\n/, '');
rep('  <button class="sub-tab" data-page="cardsales">카드매출</button>\n','  <button class="sub-tab" data-page="stmt">세금계산서</button><!-- r347: 거래명세서 작성 + 세금계산서 발행 -->\n  <button class="sub-tab" data-page="cardsales">카드매출</button>\n');
rep("var _ACCT=['fx','fxsum','fxfind','fxup','cardsales','carduse'];","var _ACCT=['fx','fxsum','fxfind','fxup','cardsales','carduse','stmt'];");
// 옛 화면(그리기·배지) → 새 모듈
const a=s.indexOf('  function _stTotHtml(t){'), endMark="세금계산서 비고란에 들어갑니다)\" style=\"'+I+';width:100%\"></div></div></div>';\n  };\n", b=s.indexOf(endMark,a);
if(a<0||b<0) throw new Error('r273 화면 구간을 찾지 못함');
s=s.slice(0,a)+fs.readFileSync(path.join(__dirname,'r347_module.js'),'utf8')+s.slice(b+endMark.length);
// 공급자 업태·종목 = 발행 설정 값
rep("function _stSup(br){ var b=_ST_SUP[br==='화성'?'화성':'서울'], o={}, k; for(k in b) o[k]=b[k];","function _stSup(br){ var b=_ST_SUP[br==='화성'?'화성':'서울'], o={}, k; for(k in b) o[k]=b[k]; var _cs=((_st.cfg||{}).sup||{})[br==='화성'?'화성':'서울']||{}; for(k in _cs){ if(_cs[k]) o[k]=_cs[k]; }");
rep("_st.list=j?Object.keys(j)","_st.cfg=(j&&j._cfg)||{}; _st.list=j?Object.keys(j)");
// 저장: 발행한 명세서는 품목을 못 고치고, 그사이 다른 사람이 발행했으면 덮지 않는다
rep("    await _stLoad();\n    d.lines=_stRealLines(d);","    await _stLoad();\n    if(d.id && !_stIssued(d)){ try{ var _cr=await _fbFetch(_stUrl(d.id)), _cx=(_cr&&_cr.ok)?await _cr.json():null; if(_stIssued(_cx)){ _st.msg='<span style=\"color:#dc2626\">그사이 세금계산서가 발행된 명세서라 저장하지 않았습니다. 목록에서 다시 열어 주세요.</span>'; renderStmtPage(); return false; } }catch(_e){} }   // r347\n    d.lines=_stRealLines(d);");
rep("c.date=_stToday(); c.tax=null;","c.date=_stToday(); c.tax=null; c.taxRev=1; c.mails=[];");
// 목록 선택: 단추 두 개의 건수
rep("if(b) b.textContent='홈택스 세금계산서 엑셀'+(n?(' ('+n+'건)'):''); };","if(b) b.textContent='홈택스 엑셀'+(n?(' ('+n+')'):''); var g=document.getElementById('stGoBtn'); if(g) g.textContent='세금계산서 발행'+(n?(' ('+n+')'):''); };");
rep("체크 → [홈택스 세금계산서 엑셀]\\n2)","체크 → [홈택스 엑셀]\\n2)");
rep("5) 사내전산 목록에서 [발행 완료] 를 눌러 표시","5) 사내전산 목록에서 [발행 완료 표시]를 눌러 표시");
rep("홈택스에서 발급을 마친 뒤 [발행 완료]를 눌러 표시해 주세요.","홈택스에서 발급을 마친 뒤 [발행 완료 표시]를 눌러 주세요.");
fs.writeFileSync(OUT,s); console.log('ok');
