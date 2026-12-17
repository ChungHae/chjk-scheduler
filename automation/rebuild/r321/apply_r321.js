// r321 적용기 — 발주 ① 업체·견적 선택 표 칸 너비 (사용자 12-17: 날짜 넓게 · 견적번호·업체 줄이고 · 공급가·작성·대성 발주·불러오기 넓게 · 불러오기 칸 제목)
//  표를 고정 배치(table-layout:fixed) + 비율 너비로. 마커는 건드리지 않는다. r320 필요.
var fs=require('fs');
var OLD='<div class="po-tw po-scroll"><table class="po-tbl"><thead><tr><th style="width:96px">날짜</th><th>견적번호</th><th>업체</th><th style="width:60px">품목</th><th style="width:120px">공급가</th><th style="width:80px">작성</th><th style="width:100px">대성 발주</th><th style="width:120px"></th></tr></thead>';
var NEW='<div class="po-tw po-scroll"><table class="po-tbl" style="table-layout:fixed"><thead><tr><th style="width:10%">날짜</th><th style="width:19%">견적번호</th><th style="width:17%">업체</th><th style="width:6%">품목</th><th style="width:13%">공급가</th><th style="width:10%">작성</th><th style="width:12%">대성 발주</th><th style="width:13%">불러오기</th></tr></thead>';   // r321
function r321Apply(s){ var n=s.split(OLD).length-1; if(n!==1) throw new Error('R321 FAIL count '+n+' (expect 1)'); s=s.split(OLD).join(NEW);
  var C="'#pageOrder table.po-tbl td.po-emp{"; if(s.split(C).length-1!==1) throw new Error('R321 FAIL css');
  return s.split(C).join("'#pageOrder .po-scroll table.po-tbl td{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }',   // r321\n    "+C); }
if(typeof module!=='undefined') module.exports=r321Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r321Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
