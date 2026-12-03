# -*- coding: utf-8 -*-
# r299 — 거래처 동향의 쪽 넘김·검색창·한 쪽 업체 수를 미수현황과 똑같이 (사용자 지시 2026-12-03)
#  ① 쪽 넘김: 미수현황과 **같은 함수**(_pagerHtml)를 써서 모양이 갈라질 수 없게 한다
#  ② 한 쪽 업체 수: 미수현황과 같은 _fxArPageSize(20) 를 그대로 쓴다 (옛 '앞에서 300곳만' 삭제)
#  ③ 검색창: 미수현황과 같은 q-flat (테두리 없는 납작한 칸)
import sys, io

src, dst = sys.argv[1], sys.argv[2]
IS_TEST = '--test' in sys.argv
s = io.open(src, encoding='utf-8').read()
n = 0

def rep(old, new, cnt, label):
    global s, n
    got = s.count(old)
    assert got == cnt, 'NEED %s: expected %d, got %d' % (label, cnt, got)
    s = s.replace(old, new)
    n += 1

# ── ① 쪽 넘김 그리기를 한 곳으로 모은다 (미수현황·동향 공용) ─────────────
rep(
"""  var _FX_AR_PNUM = 10;   // r297: 쪽 번호를 한 번에 몇 개까지 보여 줄지
  function _fxArPagerHtml(total, pageSize, page){
    var totalPages=Math.max(1, Math.ceil(total/pageSize));
    if(total<=pageSize) return '';""",
"""  var _FX_AR_PNUM = 10;   // r297: 쪽 번호를 한 번에 몇 개까지 보여 줄지
  // r299: 미수현황과 거래처 동향이 **같은 함수**로 쪽 줄을 그린다 — 모양이 갈라질 수 없다.
  //       goFn(n) 은 그 쪽으로, deltaFn(d) 는 앞뒤로. unit 은 '거래처' 같은 세는 말.
  function _fxArPagerHtml(total, pageSize, page){
    return _pagerHtml(total, pageSize, page, 'fxArPageGo', 'fxArPageDelta', '거래처');
  }
  function _pagerHtml(total, pageSize, page, goFn, deltaFn, unit){
    var totalPages=Math.max(1, Math.ceil(total/pageSize));
    if(total<=pageSize) return '';""", 1, 'PAGER-SPLIT')

rep(
"""    var _first=(page<=1), _last=(page>=totalPages);
    // r297: 가운데 쪽으로도 바로 갈 수 있게 번호 단추. 한 번에 _FX_AR_PNUM(10)개까지,
    //       보고 있는 쪽이 가운데에 오도록 창이 움직인다. 지금 쪽은 단추 대신 남색 칸.
    var win=_FX_AR_PNUM, from=Math.max(1, page-Math.floor((win-1)/2)), to=Math.min(totalPages, from+win-1);
    from=Math.max(1, Math.min(from, to-win+1));
    var nums='';
    for(var p=from; p<=to; p++){
      nums += (p===page)
        ? '<span style="font-size:11.5px;padding:3px 11px;border:1px solid #1B3A6B;background:#1B3A6B;color:#fff;font-weight:700">'+p+'</span>'
        : _pb('fxArPageGo('+p+')', String(p), false);
    }
    return '<div style="display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap;padding:10px var(--mpx,24px);border-top:1px solid #eef2f7;background:#fafbfc">'
      + _pb('fxArPageGo(1)',    '처음', _first)
      + _pb('fxArPageDelta(-1)','이전', _first)
      + '<span style="display:inline-flex;gap:4px;margin:0 4px">'+nums+'</span>'
      + _pb('fxArPageDelta(1)', '다음', _last)
      + _pb('fxArPageGo(-1)',   '끝', _last)
      + '<span style="font-size:12px;color:#6b7280;margin-left:10px">'+page+' / '+totalPages+' 쪽 &middot; 조건에 맞는 거래처 '+total+'곳</span>'
      + '</div>';""",
"""    var _first=(page<=1), _last=(page>=totalPages);
    // r297: 가운데 쪽으로도 바로 갈 수 있게 번호 단추. 한 번에 _FX_AR_PNUM(10)개까지,
    //       보고 있는 쪽이 가운데에 오도록 창이 움직인다. 지금 쪽은 단추 대신 남색 칸.
    var win=_FX_AR_PNUM, from=Math.max(1, page-Math.floor((win-1)/2)), to=Math.min(totalPages, from+win-1);
    from=Math.max(1, Math.min(from, to-win+1));
    var nums='';
    for(var p=from; p<=to; p++){
      nums += (p===page)
        ? '<span style="font-size:11.5px;padding:3px 11px;border:1px solid #1B3A6B;background:#1B3A6B;color:#fff;font-weight:700">'+p+'</span>'
        : _pb(goFn+'('+p+')', String(p), false);
    }
    return '<div style="display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap;padding:10px var(--mpx,24px);border-top:1px solid #eef2f7;background:#fafbfc">'
      + _pb(goFn+'(1)',    '처음', _first)
      + _pb(deltaFn+'(-1)','이전', _first)
      + '<span style="display:inline-flex;gap:4px;margin:0 4px">'+nums+'</span>'
      + _pb(deltaFn+'(1)', '다음', _last)
      + _pb(goFn+'(-1)',   '끝', _last)
      + '<span style="font-size:12px;color:#6b7280;margin-left:10px">'+page+' / '+totalPages+' 쪽 &middot; 조건에 맞는 '+(unit||'거래처')+' '+total+'곳</span>'
      + '</div>';""", 1, 'PAGER-GEN')

# ── ② 동향 쪽 상태·이동 함수 ────────────────────────────────────────────
rep(
"""  var _td={ f:'all', q:'', rgn:'all', mine:false, open:'', news:null, newsErr:'', loading:false, cache:null, stamp:'' };""",
"""  var _td={ f:'all', q:'', rgn:'all', mine:false, open:'', news:null, newsErr:'', loading:false, cache:null, stamp:'', page:1 };""", 1, 'TD-STATE')

rep(
"""  window.tdSet=function(k,v){ _td[k]=v; if(k!=='q') _td.open=''; renderTrendPage(); if(k==='q'){ var el=document.getElementById('tdQ'); if(el){ el.focus(); try{ el.setSelectionRange(el.value.length, el.value.length); }catch(_e){} } } };""",
"""  window.tdSet=function(k,v){ _td[k]=v; _td.page=1;   // r299: 거르는 조건이 바뀌면 첫 쪽부터
    if(k!=='q') _td.open=''; renderTrendPage();
    if(k==='q'){ var el=document.getElementById('tdQ'); if(el){ el.focus(); try{ el.setSelectionRange(el.value.length, el.value.length); }catch(_e){} } } };
  // r299: 쪽 넘김 — 미수현황(fxArPageGo/fxArPageDelta)과 같은 짜임
  window.tdPageGo=function(n){ _td.page=(n<0)?999999:Math.max(1, n|0); _td.open=''; renderTrendPage(); _tdTop(); };
  window.tdPageDelta=function(d){ _td.page=Math.max(1, (_td.page||1)+d); _td.open=''; renderTrendPage(); _tdTop(); };
  function _tdTop(){ try{ var e=document.querySelector('#pageTrend .td-wrap'); if(e) e.scrollIntoView({block:'start'}); }catch(_e){} }""", 1, 'TD-PAGEFN')

# ── 한 쪽 업체 수 = 미수현황과 같은 _fxArPageSize ───────────────────────
rep(
"""    var body=rows.slice(0,300).map(function(r){""",
"""    // r299: 한 쪽에 보여 주는 거래처 수도 미수현황과 같다(_fxArPageSize)
    var _tdPer=_fxArPageSize, _tdPages=Math.max(1, Math.ceil(rows.length/_tdPer));
    if(_td.page>_tdPages) _td.page=_tdPages;
    if(!(_td.page>=1)) _td.page=1;
    var _tdFrom=(_td.page-1)*_tdPer;
    var body=rows.slice(_tdFrom, _tdFrom+_tdPer).map(function(r){""", 1, 'TD-SLICE')

# 표 아래에 쪽 줄, '앞에서 300곳만' 안내 삭제
rep(
"""        +'<tbody>'+body+'</tbody></table></div>')""",
"""        +'<tbody>'+body+'</tbody></table>'+_pagerHtml(rows.length, _tdPer, _td.page, 'tdPageGo', 'tdPageDelta', '거래처')+'</div>')""", 1, 'TD-PAGER')

rep(
"""      +(rows.length>300?'<div style="font-size:11.5px;color:#6b7280;margin-top:6px">앞에서부터 300곳만 표시 — 검색으로 좁혀 주세요.</div>':'')
""", "", 1, 'TD-NOTE')

# ── ③ 검색창을 미수현황과 같은 q-flat 으로 ──────────────────────────────
rep(
"""      +'#pageTrend .btn{border-radius:0 !important}'""",
"""      +'#pageTrend .btn{border-radius:0 !important}'
      +'#pageTrend .q-flat{box-sizing:border-box;height:26px;padding:4px 6px;margin:0;border:none !important;border-radius:0 !important;background:transparent;outline:none;font-size:13px;font-family:inherit;color:#14305c}'
      +'#pageTrend input.q-flat{width:300px;max-width:100%}'
      +'#pageTrend .q-flat:hover{background:rgba(27,58,107,.045)}'
      +'#pageTrend .q-flat:focus{background:#f2f4f7}'
      +'#pageTrend .q-flat::placeholder{color:#aab4c2}'""", 1, 'TD-QFLAT-CSS')

rep(
"""        +'<input id="tdQ" value="'+_tdA(_td.q)+'" placeholder="업체명·담당자 검색…" oninput="tdSet(\\'q\\',this.value)" autocomplete="off" style="'+I+';width:260px;max-width:100%">'""",
"""        +'<input type="text" class="q-flat" id="tdQ" value="'+_tdA(_td.q)+'" placeholder="거래처명/담당자 검색…" oninput="tdSet(\\'q\\',this.value)" autocomplete="off">'""", 1, 'TD-QFLAT')

if IS_TEST:
    import re
    m = re.search(r'<!-- test build r\d+ [\d-]+ -->', s)
    assert m, 'NEED test marker'
    s = s.replace(m.group(0), '<!-- test build r299 2026-12-03 -->')
    n += 1

# 지켜야 할 것
assert '_pagerHtml' in s and s.count('_pagerHtml') == 3, 'KEEP shared pager'
assert 'rows.slice(0,300)' not in s and '앞에서부터 300곳만' not in s, 'FORBIDDEN old 300 cap'
assert 'window.tdPageGo' in s and 'window.tdPageDelta' in s, 'KEEP trend pager fns'
assert '_tdPer=_fxArPageSize' in s, 'KEEP same page size'
assert s.count('_CU_HIDE') == 3, 'KEEP r296'
assert '_fxArCmp' in s and 'td-wrap' in s, 'KEEP r297'
assert "cTot  :[47.50" in s, 'KEEP r293'

io.open(dst, 'w', encoding='utf-8').write(s)
print('r299 edits applied:', n)
