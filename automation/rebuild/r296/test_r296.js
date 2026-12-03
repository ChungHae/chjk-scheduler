// r296 테스트 — 카드사용 카테고리 숨김 (기능·자료는 그대로)
//  사용:  node test_r296.js <index.html(__T 주입본)> [라벨]
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const FILE = process.argv[2], LABEL = process.argv[3] || '?';
const P = [];
const ok = (n, c, e) => P.push([n, !!c, e === undefined ? '' : String(e)]);

(async () => {
  const b = await chromium.launch({});
  const pg = await (await b.newContext({ timezoneId:'Asia/Seoul', viewport:{width:1500,height:950} })).newPage();
  await pg.route(/^https?:\/\//, r => r.abort());
  const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0,200)));
  await pg.goto('file://' + FILE); await pg.waitForTimeout(3000);

  await pg.evaluate(() => {
    var g = document.getElementById('authGate'); if (g) g.style.display = 'none';
    __T("_authUser={id:'chjk',name:'김재성',role:'master'}");
    __T("debouncedFbSave=function(){}; doFbSave=function(){}; saveAll=function(){};");
  });
  await pg.waitForTimeout(300);

  const src = await pg.evaluate(() => document.documentElement.innerHTML);
  const hasFlag = await pg.evaluate(() => { try { return __T("_CU_HIDE") === true; } catch(e){ return false; } });
  if (!hasFlag) {
    ['숨김 스위치','회계 하위탭','툴바 아이콘','메모장 배너'].forEach(n => ok('r296 기능 없음 — ' + n, false));
    ok('pageerror 없음', errs.length === 0, errs.slice(0,2).join(' | '));
    await b.close(); return out();
  }
  ok('숨김 스위치 _CU_HIDE 가 켜져 있다', hasFlag);

  // ── ① 회계 하위탭 ──
  await pg.evaluate(() => __T("switchPage('fxsum')"));
  await pg.waitForTimeout(300);
  const tabs = await pg.evaluate(() => {
    var ns = [].slice.call(document.querySelectorAll('#acctSubNav .sub-tab'));
    return ns.map(function(e){ return { p:e.getAttribute('data-page'), t:e.textContent.trim(),
      shown: getComputedStyle(e).display !== 'none' && e.offsetParent !== null }; });
  });
  const cu = tabs.filter(t => t.p === 'carduse')[0];
  ok('회계 하위탭에 carduse 단추는 남아 있다(되살리기 쉽게)', !!cu, JSON.stringify(tabs.map(t=>t.p)));
  ok('그 단추가 화면에 안 보인다', cu && !cu.shown, cu && JSON.stringify(cu));
  ok('보이는 회계 하위탭에 [카드사용] 이 없다',
     tabs.filter(t => t.shown).every(t => t.t.indexOf('카드사용') < 0),
     tabs.filter(t => t.shown).map(t => t.t).join(' · '));
  ok('[카드매출] 은 그대로 보인다',
     tabs.some(t => t.p === 'cardsales' && t.shown), JSON.stringify(tabs.filter(t=>t.p==='cardsales')));
  ok('[거래처 동향]·[자료 검색] 도 그대로', 
     tabs.some(t => t.p === 'trend' && t.shown) && tabs.some(t => t.p === 'fxfind' && t.shown));

  // ── ② 일정 툴바 아이콘 ──
  await pg.evaluate(() => __T("switchPage('memo')"));
  await pg.waitForTimeout(600);
  const ic = await pg.evaluate(() => {
    var es = [].slice.call(document.querySelectorAll('button.qic'));
    var card = es.filter(function(e){ return (e.getAttribute('aria-label')||'') === '내 카드 사용'; })[0];
    var others = es.filter(function(e){ return ['영업 자료','내 담당 업체 매출','적는 법'].indexOf(e.getAttribute('aria-label')||'') >= 0; });
    return { has:!!card, shown: card ? (getComputedStyle(card).display !== 'none') : null,
             othersShown: others.length && others.every(function(e){ return getComputedStyle(e).display !== 'none'; }),
             othersN: others.length };
  });
  ok('일정 툴바에 [내 카드 사용] 단추는 남아 있다', ic.has);
  ok('그 아이콘이 화면에 안 보인다', ic.has && !ic.shown, String(ic.shown));
  ok('옆 아이콘들(영업 자료·담당 업체·적는 법)은 그대로 보인다', ic.othersShown, ic.othersN);

  // ── ③ 메모장 배너 ──
  const ban = await pg.evaluate(() => {
    __T("_cu.loaded=true; _cu.rows=[{id:'x',status:'ok',mer:'테스트가맹점',amt:10000,user:'김재성'}];");
    var h = '';
    try { h = __T("_cuBanner()"); } catch(e) { h = 'ERR:' + e.message; }
    var warm = 'n/a';
    try { warm = String(__T("_cuWarmForMemo()")); } catch(e) { warm = 'ERR:' + e.message; }
    return { h: h, warm: warm, inPage: (document.getElementById('pageMemo')||{innerHTML:''}).innerHTML.indexOf('내 카드 사용 미분류') >= 0 };
  });
  ok('_cuBanner() 가 빈 문자열을 돌려준다', ban.h === '', JSON.stringify(ban.h).slice(0,80));
  ok('메모장 화면에 미분류 배너가 없다', !ban.inPage);
  ok('_cuWarmForMemo() 도 바로 돌아온다(쓸데없는 통신 없음)', !/^ERR/.test(ban.warm), ban.warm);

  // ── ④ 기능·자료는 그대로 ──
  const keep = await pg.evaluate(() => ({
    page: !!document.getElementById('pageCardUse'),
    render: typeof __T("renderCardUsePage") === 'function',
    open: typeof window.cuOpenMine === 'function',
    acct: __T("(function(){var a=[];try{a=_ACCT}catch(e){}return a})()") || null,
    root: __T("_CU_ROOT")
  }));
  ok('카드사용 화면(#pageCardUse)은 남아 있다', keep.page);
  ok('renderCardUsePage 함수 그대로', keep.render);
  ok('cuOpenMine 함수 그대로(되살리면 바로 쓸 수 있다)', keep.open);
  ok('자료 경로 teamdata_test_carduse 그대로', keep.root === 'teamdata_test_carduse', keep.root);
  ok('소스에 카드사용 기능 코드가 남아 있다', src.indexOf('renderCardUsePage') >= 0 && src.indexOf('_cuEnsure') >= 0);
  ok('내규 법인카드 안내 문구는 그대로', src.indexOf('카드사용 화면에서 용도만 골라 주세요') >= 0);

  ok('pageerror 없음', errs.length === 0, errs.slice(0,2).join(' | '));
  await b.close(); return out();

  function out(){
    let p = 0; P.forEach(x => { if (x[1]) p++; console.log((x[1]?'  OK  ':'  FAIL') + '  ' + x[0] + (x[1]?'':'   → ' + x[2])); });
    console.log('\n[' + LABEL + '] ' + p + '/' + P.length);
    process.exit(p === P.length ? 0 : 1);
  }
})().catch(e => { console.error('EXC', e); process.exit(2); });
