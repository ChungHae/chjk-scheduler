# -*- coding: utf-8 -*-
# r301 — 사용자 지시 2026-12-03
#  ① 회계 하위탭 [자료 검색] → [입금 확인] (툴바 제목도 함께)
#  ② 입금 확인의 검색칸을 둘로 나눈다 —
#     · 거래처: **고르는 칸**(등록된 거래처 + 입금에 배정된 거래처 이름). 고른 것과 똑같은 거래처만 거른다.
#     · 입금자명: 지금처럼 통장에 찍힌 이름을 글자로 찾는다.
#     둘을 같이 쓰면 교집합. 하나만 써도 된다.
#  ③ 쪽 줄의 '· 조건에 맞는 거래처 N곳' 삭제 — `_pagerHtml` 한 곳만 고치면
#     미수현황·거래처 동향이 함께 사라진다(r299 에서 한 함수로 모아 둔 덕).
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

# ── ① 이름 바꾸기 ──────────────────────────────────────────────────────
rep('<button class="sub-tab" data-page="fxfind">자료 검색</button><!-- r254 -->',
    '<button class="sub-tab" data-page="fxfind">입금 확인</button><!-- r254 · r301 이름 변경 -->',
    1, 'TAB-LABEL')

# ── ② 상태 ─────────────────────────────────────────────────────────────
rep("  var _fxFindQ = '', _fxFindShow = 200, _fxFindTimer = null;",
    "  var _fxFindQ = '', _fxFindShow = 200, _fxFindTimer = null;\n"
    "  // r301: 거래처는 '고르는 칸' — 고른 이름(_fxFindV)과 칸에 적힌 글자(_fxFindVRaw)를 따로 둔다.\n"
    "  //       적힌 글자가 목록의 이름과 똑같아질 때만 거르기가 걸린다(부분 글자로는 안 걸린다).\n"
    "  var _fxFindV = '', _fxFindVRaw = '', _fxFindVTimer = null;",
    1, 'STATE')

# ── ② 거래처 목록·드롭다운 ─────────────────────────────────────────────
rep("""  window.fxFindInput = function(v){""",
    """  // r301: 고를 수 있는 거래처 목록 — 등록된 거래처(업체 관리)에 입금에 배정된 이름을 합친다.
  //        합치는 까닭: 실제로 거를 수 있는 것은 '배정된 이름' 이고, 등록만 되고 입금이 없는 곳도
  //        고를 수 있어야 "없습니다" 를 확인할 수 있다. 건수는 옆에 적어 준다.
  var _ffCliCache = null, _ffCliBump = -1;
  function _ffClients(){
    if(_ffCliCache && _ffCliBump === _fxCacheBump) return _ffCliCache;
    var cnt = {}, raw = {};
    _ffBuild().forEach(function(r){
      if(!r.e || !r.e.vendor) return;
      var nm = String(r.e.vendor);
      cnt[nm] = (cnt[nm] || 0) + 1; raw[nm] = 1;
    });
    try{ (_fxClientOpts() || []).forEach(function(o){ if(o && o.name) raw[o.name] = 1; }); }catch(_e){}
    var vb = {};
    try{ (_fxClientOpts() || []).forEach(function(o){ if(o && o.name && o.vbiz) vb[o.name] = o.vbiz; }); }catch(_e){}
    var out = Object.keys(raw).map(function(nm){
      return { name: nm, n: cnt[nm] || 0, vbiz: vb[nm] || '', norm: _ffNorm(nm) };
    });
    out.sort(function(a, b){ return (b.n - a.n) || a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }); });
    _ffCliCache = out; _ffCliBump = _fxCacheBump;
    return out;
  }
  function _ffClientRows(q){
    var nq = _ffNorm(q), all = _ffClients();
    if(!nq) return all;
    return all.filter(function(c){ return c.norm.indexOf(nq) >= 0; });
  }
  function _ffExactClient(v){     // 적힌 글자가 목록의 이름과 똑같은가
    var nv = _ffNorm(v); if(!nv) return '';
    var hit = _ffClients().filter(function(c){ return c.norm === nv; })[0];
    return hit ? hit.name : '';
  }
  function _ffBindDD(){           // 드롭다운 밖을 누르면 닫는다 (한 번만 건다)
    if(window.__ffDDBound) return; window.__ffDDBound = true;
    document.addEventListener('mousedown', function(ev){
      var dd = document.getElementById('fxFindVdd'); if(!dd || dd.style.display === 'none') return;
      var inp = document.getElementById('fxFindV');
      if(dd.contains(ev.target)) return;
      if(inp && (inp === ev.target || inp.contains(ev.target))) return;
      dd.style.display = 'none';
    }, true);
  }
  window.fxFindVdd = function(){
    _ffBindDD();
    var dd = document.getElementById('fxFindVdd'); if(!dd) return;
    // 적힌 글자는 **상태**(_fxFindVRaw)에서 읽는다 — DOM 칸을 읽으면 코드로 불렀을 때 묵은 값이 쓰인다
    var rows = _ffClientRows(_fxFindVRaw).slice(0, 60);
    window._ffVNav = rows.map(function(r){ return r.name; }); window._ffVActive = -1;
    if(!rows.length){ dd.innerHTML = '<div style="padding:9px 12px;color:#bbb;font-size:13px">등록된 거래처에 없는 이름입니다</div>'; }
    else dd.innerHTML = rows.map(function(r, i){
      return '<div data-ffvi="' + i + '" class="ffvd-item" onclick="fxFindVPick(' + i + ')"'
        + ' style="padding:7px 12px;border-bottom:1px solid #edf1f5;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer">'
        + '<span style="flex:1;min-width:0;display:flex;align-items:baseline;gap:6px">'
        +   '<span style="font-size:13px;color:#1a1a1a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.name) + '</span>'
        +   (r.vbiz ? ('<span style="font-size:11px;color:#9ca3af;white-space:nowrap">' + esc(r.vbiz) + '</span>') : '')
        + '</span>'
        + '<span style="font-size:11px;color:' + (r.n ? '#5b7ba6' : '#c3cad5') + ';white-space:nowrap">' + (r.n ? (_fxFmt(r.n) + '건') : '입금 없음') + '</span>'
        + '</div>';
    }).join('');
    dd.style.display = 'block';
  };
  window.fxFindVPick = function(i){
    var nm = (window._ffVNav || [])[i]; if(nm == null) return;
    var dd = document.getElementById('fxFindVdd'); if(dd) dd.style.display = 'none';
    _fxFindVRaw = nm; _fxFindV = nm; _fxFindShow = 200;
    var inp = document.getElementById('fxFindV'); if(inp) inp.value = nm;
    _ffRender();
  };
  window.fxFindVkey = function(ev){
    var dd = document.getElementById('fxFindVdd'); if(!dd) return;
    var n = (window._ffVNav || []).length;
    if(ev.key === 'Escape'){ dd.style.display = 'none'; return; }
    if(ev.key === 'ArrowDown' || ev.key === 'ArrowUp'){
      if(!n) return; ev.preventDefault();
      window._ffVActive = (ev.key === 'ArrowDown')
        ? Math.min(n - 1, (window._ffVActive | 0) + 1)
        : Math.max(0, (window._ffVActive | 0) - 1);
      Array.prototype.forEach.call(dd.querySelectorAll('.ffvd-item'), function(el){
        var on = (+el.getAttribute('data-ffvi')) === window._ffVActive;
        el.style.background = on ? '#eaf1fb' : '#fff';
        if(on && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
      });
      return;
    }
    if(ev.key === 'Enter'){ ev.preventDefault();
      var idx = (window._ffVActive >= 0) ? window._ffVActive : (n === 1 ? 0 : -1);
      if(idx >= 0) fxFindVPick(idx);
    }
  };
  window.fxFindVInput = function(v){
    _fxFindVRaw = String(v == null ? '' : v);
    _fxFindV = _ffExactClient(_fxFindVRaw);     // 똑같아질 때만 거르기가 걸린다
    _fxFindShow = 200;
    var _i = document.getElementById('fxFindV');
    if(_i && _i.value !== _fxFindVRaw) _i.value = _fxFindVRaw;
    fxFindVdd();
    if(_fxFindVTimer) clearTimeout(_fxFindVTimer);
    _fxFindVTimer = setTimeout(function(){ _fxFindVTimer = null; _ffRender(); }, 200);
  };
  window.fxFindInput = function(v){""", 1, 'CLIENT-DD')

# ── ② 비슷한 이름 후보는 입금자 이름만 ─────────────────────────────────
rep("""    _ffBuild().forEach(function(r){
      [[r.e.payer, r.p], [r.e.vendor, r.v]].forEach(function(pair){
        var raw = pair[0], n = pair[1];
        if(!raw || !n || seen[raw]) return;
        if(n.indexOf(head) >= 0 || head.indexOf(n.slice(0, 2)) >= 0){ seen[raw] = 1; out.push(raw); }
      });
    });""",
"""    _ffBuild().forEach(function(r){
      // r301: 거래처는 고르는 칸이 따로 있으므로, 후보는 **입금자 이름**만 모은다
      var raw = r.e.payer, n = r.p;
      if(!raw || !n || seen[raw]) return;
      if(n.indexOf(head) >= 0 || head.indexOf(n.slice(0, 2)) >= 0){ seen[raw] = 1; out.push(raw); }
    });""", 1, 'SUGGEST')

# ── ② 거르기·안내문 ────────────────────────────────────────────────────
rep("""    var q = (_fxFindQ || '').trim();
    if(!q){
      host.innerHTML = '<div style="text-align:center;padding:52px 20px;color:#b6bec9;font-size:13px;line-height:2">'
        + '찾을 이름을 입력하세요.<br><span style="font-size:12px">통장에 찍힌 <b style="color:#5b7ba6">입금자 이름</b> 과 <b style="color:#5b7ba6">배정된 거래처</b> 를 함께 찾습니다.</span><br>'
        + '<span style="font-size:11.5px;color:#9ca3af">※ 출금 내역은 아직 보관하지 않아 검색되지 않습니다.</span></div>';
      return;
    }
    var nq = _ffNorm(q);
    if(!nq){ host.innerHTML = '<div style="text-align:center;padding:40px;color:#b6bec9;font-size:13px">찾을 이름을 입력하세요.</div>'; return; }
    var hits = _ffBuild().filter(function(r){ return (r.p && r.p.indexOf(nq) >= 0) || (r.v && r.v.indexOf(nq) >= 0); }).map(function(r){ return r.e; });""",
"""    var q = (_fxFindQ || '').trim();
    var vn = (_fxFindV || '').trim(), nv = _ffNorm(vn);     // r301: 고른 거래처
    if(!q && !nv){
      host.innerHTML = '<div style="text-align:center;padding:52px 20px;color:#b6bec9;font-size:13px;line-height:2">'
        + '<b style="color:#5b7ba6">거래처</b> 를 고르거나 <b style="color:#5b7ba6">입금자 이름</b> 을 입력하세요.<br>'
        + '<span style="font-size:12px">거래처는 등록된 거래처에서 고르고, 입금자 이름은 통장에 찍힌 그대로 찾습니다. 둘을 같이 쓰면 그 거래처의 그 입금자만 봅니다.</span><br>'
        + '<span style="font-size:11.5px;color:#9ca3af">※ 출금 내역은 아직 보관하지 않아 검색되지 않습니다.</span></div>';
      return;
    }
    var nq = _ffNorm(q);
    if(q && !nq && !nv){ host.innerHTML = '<div style="text-align:center;padding:40px;color:#b6bec9;font-size:13px">찾을 이름을 입력하세요.</div>'; return; }
    var hits = _ffBuild().filter(function(r){
      if(nv && r.v !== nv) return false;                    // 고른 거래처와 똑같은 것만
      if(nq && !(r.p && r.p.indexOf(nq) >= 0)) return false; // 입금자 이름은 글자로 찾는다
      return true;
    }).map(function(r){ return r.e; });
    var _ffLbl = [vn ? ('거래처 ' + vn) : '', q ? ('입금자 ' + q) : ''].filter(Boolean).join(' · ');""", 1, 'FILTER')

rep("""      host.innerHTML = '<div style="border:1px solid #e3e9f0;background:#fbfcfe;padding:26px 20px;text-align:center">'
        + '<div style="font-size:14px;color:#14305c;font-weight:700">입출금 내역에 <b>' + esc(q) + '</b> 이(가) 없습니다.</div>'
        + '<div style="font-size:12px;color:#8a94a6;margin-top:7px;line-height:1.9">입금자 이름과 배정된 거래처를 모두 찾아봤습니다.<br>'
        + '출금 내역은 아직 보관하지 않아 검색되지 않습니다.</div>'""",
"""      var vHint = (nq && !nv && _ffBuild().some(function(r){ return r.v && r.v.indexOf(nq) >= 0; }));
      host.innerHTML = '<div style="border:1px solid #e3e9f0;background:#fbfcfe;padding:26px 20px;text-align:center">'
        + '<div style="font-size:14px;color:#14305c;font-weight:700">입금 내역에 <b>' + esc(_ffLbl) + '</b> 이(가) 없습니다.</div>'
        + '<div style="font-size:12px;color:#8a94a6;margin-top:7px;line-height:1.9">'
        + (vHint ? '그 이름은 <b style="color:#5b7ba6">거래처</b> 쪽에 있습니다 — 왼쪽 거래처 칸에서 골라 보세요.<br>' : '')
        + '입금자 이름은 통장에 찍힌 그대로 찾습니다.<br>'
        + '출금 내역은 아직 보관하지 않아 검색되지 않습니다.</div>'""", 1, 'NOHIT')

rep("""      var sug = _ffSuggest(q);""",
    """      var sug = q ? _ffSuggest(q) : [];""", 1, 'NOHIT-SUG')

rep("""        + '<div style="font-size:13.5px;color:#14305c"><b>' + esc(q) + '</b> — ' + _fxFmt(hits.length) + '건 · 합계 <b>' + _fxFmt(sum) + '</b>원</div>'""",
    """        + '<div style="font-size:13.5px;color:#14305c"><b>' + esc(_ffLbl) + '</b> — ' + _fxFmt(hits.length) + '건 · 합계 <b>' + _fxFmt(sum) + '</b>원</div>'""",
    1, 'HEAD')

# ── ② 툴바 ─────────────────────────────────────────────────────────────
rep("""        '<span class="inv-flat-label">자료 검색</span>'
        + '<input type="text" class="q-flat" id="fxFindInput" placeholder="입금자명 · 거래처명 검색…" value="' + esc(_fxFindQ) + '" oninput="fxFindInput(this.value)" autocomplete="off">'
        + metaSpan
        + '<span style="flex:1"></span>'
        + '<span style="font-size:11px;color:#9ca3af;white-space:nowrap">통장에 찍힌 이름과 배정된 거래처를 함께 찾습니다</span>';""",
"""        '<span class="inv-flat-label">입금 확인</span>'
        // r301: 거래처는 등록된 거래처에서 고르는 칸, 입금자명은 지금처럼 글자로 찾는 칸
        + '<div style="position:relative;width:220px;flex:0 0 auto">'
        +   '<input type="text" class="q-flat" id="fxFindV" placeholder="거래처 고르기…" value="' + esc(_fxFindVRaw) + '"'
        +   ' oninput="fxFindVInput(this.value)" onfocus="fxFindVInput(this.value)" onkeydown="fxFindVkey(event)" autocomplete="off" style="width:220px">'
        +   '<div id="fxFindVdd" style="display:none;position:absolute;top:calc(100% + 2px);left:0;right:0;background:#fff;border:1px solid #d6e4f5;box-shadow:0 8px 22px rgba(27,58,107,.15);max-height:260px;overflow:auto;z-index:50"></div>'
        + '</div>'
        + '<span class="inv-flat-div"></span>'
        + '<input type="text" class="q-flat" id="fxFindInput" placeholder="입금자명 검색…" value="' + esc(_fxFindQ) + '" oninput="fxFindInput(this.value)" autocomplete="off">'
        + metaSpan
        + '<span style="flex:1"></span>'
        + '<span style="font-size:11px;color:#9ca3af;white-space:nowrap">거래처는 골라서, 입금자 이름은 통장에 찍힌 그대로 찾습니다</span>';""",
    1, 'TOOLBAR')

# 들어올 때 거래처 칸이 아니라 입금자명 칸에 커서 (지금과 같게)
rep("""        var i = document.getElementById('fxFindInput'); if(i) setTimeout(function(){ try{ i.focus(); }catch(_e){} }, 30);""",
    """        _ffBindDD();
        var i = document.getElementById('fxFindInput'); if(i) setTimeout(function(){ try{ i.focus(); }catch(_e){} }, 30);""",
    1, 'FOCUS')

# ── ③ 쪽 줄 문구 삭제 ──────────────────────────────────────────────────
rep("""      + '<span style="font-size:12px;color:#6b7280;margin-left:10px">'+page+' / '+totalPages+' 쪽 &middot; 조건에 맞는 '+(unit||'거래처')+' '+total+'곳</span>'""",
    """      // r301: 사용자 지시 — '조건에 맞는 거래처 N곳' 문구는 뺀다(쪽 수만 남긴다).
      //       unit 은 앞으로를 위해 받아만 두고 쓰지 않는다.
      + '<span style="font-size:12px;color:#6b7280;margin-left:10px">'+page+' / '+totalPages+' 쪽</span>'""",
    1, 'PAGER')

if IS_TEST:
    import re
    m = re.search(r'<!-- test build r\d+ [\d-]+ -->', s)
    assert m, 'NEED test marker'
    s = s.replace(m.group(0), '<!-- test build r301 2026-12-03 -->')
    n += 1

# 지켜야 할 것
assert s.count('입금 확인') >= 2, 'KEEP rename'
assert '자료 검색</button>' not in s and '>자료 검색</span>' not in s, 'FORBIDDEN old label'
assert '조건에 맞는 거래처 ' not in s.split('_pagerHtml')[1][:4000], 'FORBIDDEN pager text'
assert "'조건에 맞는 '+(unit" not in s, 'FORBIDDEN pager unit text'
assert '_ffClients' in s and '_ffExactClient' in s and 'fxFindVPick' in s, 'KEEP picker'
assert 'fxFindVdd' in s and '_ffBindDD' in s, 'KEEP dropdown'
assert '_ffClientRows(_fxFindVRaw)' in s, 'KEEP dd reads state'
assert "_ffClientRows(inp.value)" not in s, 'FORBIDDEN dd reads DOM'
assert s.count('_ffLbl') == 3, 'KEEP label'
assert '[[r.e.payer, r.p], [r.e.vendor, r.v]]' not in s, 'FORBIDDEN old suggest'
assert s.count('_CU_HIDE') == 3 and '_tdDays' in s and '_pagerHtml' in s, 'KEEP r296~r300'

io.open(dst, 'w', encoding='utf-8').write(s)
print('r301 edits applied:', n)
