# -*- coding: utf-8 -*-
# r296 — 카드사용(r224) 카테고리를 숨긴다 (사용자 지시 2026-12-03). ※ 처음 r295 로 만들었다가 같은 날 다른 대화창의 r295(견적)와 겹쳐 재번호..
#   기능과 자료는 그대로 두고 '들어가는 길' 세 군데만 막는다 —
#   ① 회계 하위탭 [카드사용] ② 일정 툴바 [내 카드 사용] 아이콘 ③ 메모장 '내 카드 미분류' 배너.
#   되살리려면 _CU_HIDE 를 false 로 바꾸고 두 곳의 display:none 만 지우면 된다.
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

# ① 회계 하위탭
rep(
'  <button class="sub-tab" data-page="carduse">카드사용</button><!-- r224 -->',
'  <button class="sub-tab" data-page="carduse" style="display:none">카드사용</button><!-- r224 · r296 숨김 -->', 1, 'TAB')

# ② 일정 툴바 [내 카드 사용] 아이콘
rep(
'<button class="qic" onclick="cuOpenMine()" data-tip="내 카드 사용" aria-label="내 카드 사용" style="border-color:#b45309;color:#b45309">',
'<button class="qic" onclick="cuOpenMine()" data-tip="내 카드 사용" aria-label="내 카드 사용" style="display:none;border-color:#b45309;color:#b45309">', 1, 'ICON')

# ③ 숨김 스위치
rep(
"  var _CU_ROOT='teamdata_test_carduse';",
"  var _CU_ROOT='teamdata_test_carduse';\n  // r296: 카드사용 카테고리 숨김(사용자 지시 2026-12-03). 기능·자료는 그대로 — false 로 바꾸면 다시 보인다.\n  var _CU_HIDE = true;", 1, 'FLAG')

# ④ 메모장 배너
rep(
"  function _cuBanner(){ if(!_cu.loaded) return '';",
"  function _cuBanner(){ if(_CU_HIDE) return '';   // r296 숨김\n    if(!_cu.loaded) return '';", 1, 'BANNER')

# ⑤ 배너용 미리 읽기도 멈춘다 (쓸데없는 통신)
rep(
"  function _cuWarmForMemo(){ if(!_fbDbUrl||!_cuMe()) return;",
"  function _cuWarmForMemo(){ if(_CU_HIDE) return;   // r296 숨김\n    if(!_fbDbUrl||!_cuMe()) return;", 1, 'WARM')

if IS_TEST:
    import re
    m = re.search(r'<!-- test build r\d+ [\d-]+ -->', s)
    assert m, 'NEED test marker'
    s = s.replace(m.group(0), '<!-- test build r296 2026-12-03 -->')
    n += 1

# 지켜야 할 것 — 기능·자료는 건드리지 않았다
assert 'renderCardUsePage' in s, 'KEEP page renderer'
assert "id=\"pageCardUse\"" in s, 'KEEP page element'
assert "'cardsales','carduse','trend'" in s, 'KEEP _ACCT'
assert "carduse:'pageCardUse'" in s, 'KEEP pageMap'
assert '_CU_ROOT' in s and s.count('_CU_HIDE') == 3, 'KEEP flag uses'
assert 'window.cuOpenMine' in s, 'KEEP cuOpenMine'
# 숨김이 실제로 걸렸는지
assert 'data-page="carduse" style="display:none"' in s, 'NEED tab hidden'
assert 'aria-label="내 카드 사용" style="display:none;' in s, 'NEED icon hidden'

io.open(dst, 'w', encoding='utf-8').write(s)
print('r296 edits applied:', n)
