// r373 적용기 — (사용자 12-29) 한 페이지 50건으로 통일: 대성 발주현황(주문 60→50건), CDC 목록(나눔 없음 → 50줄씩).
// CDC 엑셀은 보이는 페이지가 아니라 거른 줄 전체. 사용: node apply_r373.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
rep("var list=_dsoList(); var PER=60;","var list=_dsoList(); var PER=50;",'dso per');
const i=s.indexOf("  function _cdcTable(head, rows, foot, cls){"); const j=s.indexOf('\n',i); if(i<0) throw new Error('cdcTable');
s=s.slice(0,i)+`  var _CDC_PER=50;   // r373: 한 페이지 50줄
  function _cdcTable(head, rows, foot, cls){
    _cdc.all={head:head, rows:rows};   // 엑셀은 전체
    var pages=Math.max(1,Math.ceil(rows.length/_CDC_PER)); if(!_cdc.page||_cdc.page>pages) _cdc.page=Math.min(_cdc.page||1,pages);
    var vis=_cdc.tab==='stock'?rows:rows.slice((_cdc.page-1)*_CDC_PER, _cdc.page*_CDC_PER);
    var pager=pages>1&&_cdc.tab!=='stock'?'<div class="cdc-pager" style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;padding:12px 0">'+Array.from({length:pages},function(_,k){ return '<button class="btn po-tbtn'+(k+1===_cdc.page?' btn-primary':'')+'" onclick="cdcPage('+(k+1)+')">'+(k+1)+'</button>'; }).join('')+'</div>':'';
    return '<table class="po-tbl cdc-tbl '+(cls||'')+'" id="cdcTbl"><thead><tr>'+head.map(function(h){ return '<th>'+h+'</th>'; }).join('')+'</tr></thead><tbody>'+(vis.length?vis.join(''):'<tr><td colspan="'+head.length+'" class="po-emp">'+(foot===false?'':'자료가 없습니다.')+'</td></tr>')+'</tbody>'+(foot&&rows.length?'<tfoot>'+foot+'</tfoot>':'')+'</table>'+pager;
  }
  window.cdcPage=function(n){ _cdc.page=n; _cdcPaint(); try{ document.getElementById('pageCdc').scrollIntoView({block:'start'}); }catch(_e){} };`+s.slice(j);
rep("  window.cdcTab=function(t){ _cdc.tab=t; _cdc.msg='';","  window.cdcTab=function(t){ _cdc.tab=t; _cdc.msg=''; _cdc.page=1;",'tab reset');
rep("  window.cdcPq=function(v){ _cdc.pq=v; _cdcPaint(); };","  window.cdcPq=function(v){ _cdc.pq=v; _cdc.page=1; _cdcPaint(); };",'pq reset');
rep("_cdc.from=_cdcKst(-days); _cdc.to=_cdcKst(0); _cdc.rg=k; renderCdcPage();","_cdc.from=_cdcKst(-days); _cdc.to=_cdcKst(0); _cdc.rg=k; _cdc.page=1; renderCdcPage();",'range reset');
rep("_cdc.rg=''; document.querySelectorAll('#pageCdc .cdc-rg')","_cdc.rg=''; _cdc.page=1; document.querySelectorAll('#pageCdc .cdc-rg')",'setrange reset');
// 엑셀: 전체 줄
rep("    [].forEach.call(tb.tBodies[0].rows,function(r){ rows.push(",
    "    var src=tb.tBodies[0]; if(_cdc.all&&_cdc.all.rows&&_cdc.all.rows.length>src.rows.length){ var tt=document.createElement('table'); tt.innerHTML='<tbody>'+_cdc.all.rows.join('')+'</tbody>'; src=tt.tBodies[0]; }   // r373: 페이지가 아니라 전체\n    [].forEach.call(src.rows,function(r){ rows.push(",'excel');
fs.writeFileSync(OUT,s); console.log('ok');
