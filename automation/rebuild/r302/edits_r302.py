# -*- coding: utf-8 -*-
# r302 — 화면 이름 띄어쓰기 없이 (사용자 지시 2026-12-04)
#   · [거래처 동향] → [업체동향]   (하위탭 · 툴바 제목 · 불러오는 중 뼈대)
#   · [입금 확인]  → [입금확인]    (하위탭 · 툴바 제목)
#   · 일정 맨 위 카드 '내 담당 업체 동향' → '내 담당 업체동향'
#   id·data-page·함수 이름은 하나도 건드리지 않는다(trend / fxfind 그대로).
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

# ── 보이는 이름 ────────────────────────────────────────────────────────
rep('<button class="sub-tab" data-page="trend">거래처 동향</button><!-- r294 -->',
    '<button class="sub-tab" data-page="trend">업체동향</button><!-- r294 · r302 이름 변경 -->',
    1, 'TAB-TREND')

rep('<button class="sub-tab" data-page="fxfind">입금 확인</button><!-- r254 · r301 이름 변경 -->',
    '<button class="sub-tab" data-page="fxfind">입금확인</button><!-- r254 · r301·r302 이름 변경 -->',
    1, 'TAB-FXFIND')

# 동향 툴바 제목 두 군데(불러오는 중 뼈대 · 본 화면)
rep("""+'<div class="td-tb"><span class="td-lb">거래처 동향</span><span style="flex:1"></span>'""",
    """+'<div class="td-tb"><span class="td-lb">업체동향</span><span style="flex:1"></span>'""",
    1, 'LB-SKELETON')
rep("""+'<div class="td-tb"><span class="td-lb">거래처 동향</span>'""",
    """+'<div class="td-tb"><span class="td-lb">업체동향</span>'""",
    1, 'LB-MAIN')

# 입금확인 툴바 제목
rep("""'<span class="inv-flat-label">입금 확인</span>'""",
    """'<span class="inv-flat-label">입금확인</span>'""",
    1, 'LB-FXFIND')

# 일정 맨 위 카드
rep('<b>내 담당 업체 동향</b>', '<b>내 담당 업체동향</b>', 1, 'BANNER')

# ── 주석도 같은 이름으로 맞춘다(다음 사람이 헷갈리지 않게) ─────────────
rep('<!-- r294 거래처 동향 -->', '<!-- r294 업체동향 -->', 1, 'C-SECTION')
rep('// ─── r294: 거래처 동향 — 거래 흐름', '// ─── r294: 업체동향 — 거래 흐름', 1, 'C-HEAD')
rep('// 일정(메모장) 맨 위 — 내 담당 업체 동향 카드', '// 일정(메모장) 맨 위 — 내 담당 업체동향 카드', 1, 'C-BANNER')
rep('// r294 내 담당 업체 동향 내 담당 업체 매출 카드', '// r294 내 담당 업체동향 내 담당 업체 매출 카드', 1, 'C-HB')
rep('// r299: 미수현황과 거래처 동향이 **같은 함수**로', '// r299: 미수현황과 업체동향이 **같은 함수**로', 1, 'C-PAGER')

if IS_TEST:
    import re
    m = re.search(r'<!-- test build r\d+ [\d-]+ -->', s)
    assert m, 'NEED test marker'
    s = s.replace(m.group(0), '<!-- test build r302 2026-12-04 -->')
    n += 1

# 지켜야 할 것
assert '거래처 동향' not in s, 'FORBIDDEN old name 거래처 동향'
assert '입금 확인' not in s, 'FORBIDDEN old name 입금 확인'
assert '내 담당 업체 동향' not in s, 'FORBIDDEN old banner'
assert s.count('data-page="trend">업체동향<') == 1, 'KEEP trend tab label'
assert s.count('data-page="fxfind">입금확인<') == 1, 'KEEP fxfind tab label'
assert s.count('td-lb">업체동향<') == 2, 'KEEP toolbar labels'
assert s.count('inv-flat-label">입금확인<') == 1, 'KEEP fxfind label'
assert s.count('<b>내 담당 업체동향</b>') == 1, 'KEEP banner'
# 안쪽 이름은 그대로여야 한다
assert s.count('data-page="trend"') == 1 and s.count('data-page="fxfind"') == 1, 'KEEP data-page'
assert "_fxTab==='find'" in s, 'KEEP fxTab'
assert 'renderTrendPage' in s and '_tdBanner' in s and '_pagerHtml' in s, 'KEEP functions'
assert s.count('_CU_HIDE') == 3 and '_ffClients' in s and '_tdDays' in s, 'KEEP r296~r301'

io.open(dst, 'w', encoding='utf-8').write(s)
print('r302 edits applied:', n)
