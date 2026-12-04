// r302 테스트 — [거래처 동향]→[업체동향] · [입금 확인]→[입금확인] (띄어쓰기 없이)
//  사용:  node test_r302.js <index.html(__T 주입본, 절대경로)> [라벨]
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const FILE = process.argv[2], LABEL = process.argv[3] || '?';
const P = [];
const ok = (n, c, e) => P.push([n, !!c, e === undefined ? '' : String(e)]);

(async () => {
  const b = await chromium.launch({});
  const pg = await (await b.newContext({ timezoneId:'Asia/Seoul', viewport:{width:1600,height:1000} })).newPage();
  await pg.route(/^https?:\/\//, r => r.abort());
  const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0,200)));
  await pg.goto('file://' + FILE); await pg.waitForTimeout(3000);

  await pg.evaluate(() => {
    var g = document.getElementById('authGate'); if (g) g.style.display = 'none';
    __T("_authUser={id:'chjk',name:'김재성',role:'master'}");
    __T("debouncedFbSave=function(){}; doFbSave=function(){}; saveAll=function(){};");
    __T("_fxEnsureData=function(){ return Promise.resolve(); }; _fxLoaded=true;");
    __T(`window.__LED=(function(){var o=[],i;for(i=0;i<8;i++){var bal=1000000*(i+1);
      o.push({key:'서울|k'+i,rgn:'서울',name:'거래처'+i,vbiz:'1'+(230000000+i*7),bal:bal,invSum:bal*3,depSum:bal*2,
        status:'미수',over:(i%3===0?120:10),aging:[0,0,0,0,bal],lastInv:'2026-12-01',lastDep:'2026-10-01',term:'',
        L:{invs:[{date:'2026-11-10',total:3000000}],deps:[{date:'2026-10-10',amount:1000000}],adjs:[],name:'거래처'+i}});}return o;})()`);
    __T("_fxLedgers=function(r){ return window.__LED.filter(function(x){ return r==='all'||x.rgn==='서울'; }); }");
    __T("_td.news={}; _td.cache=null;");
    __T("fxSalesInv=[]; fxPurchInv=[]; fxDeposits=[]; _fxCacheBump++;");
    __T("allClients=function(){ return [['거래처0','123-45-67890']]; }");
  });

  // ───────── ① 하위탭 이름 ─────────
  const tabs = await pg.evaluate(() => {
    var t = document.querySelector('.sub-tab[data-page="trend"]');
    var f = document.querySelector('.sub-tab[data-page="fxfind"]');
    return { trend: t && t.textContent.trim(), fxfind: f && f.textContent.trim(),
             all: [].slice.call(document.querySelectorAll('.sub-tab')).map(function(e){ return e.textContent.trim(); }) };
  });
  ok('하위탭이 [업체동향]', tabs.trend === '업체동향', tabs.trend);
  ok('하위탭이 [입금확인]', tabs.fxfind === '입금확인', tabs.fxfind);
  ok('옛 이름 [거래처 동향] 이 어디에도 없다', tabs.all.indexOf('거래처 동향') < 0, JSON.stringify(tabs.all));
  ok('옛 이름 [입금 확인] 이 어디에도 없다', tabs.all.indexOf('입금 확인') < 0, JSON.stringify(tabs.all));
  ok('띄어쓴 이름이 소스 어디에도 없다',
     await pg.evaluate(() => document.documentElement.innerHTML.indexOf('거래처 동향') < 0
                          && document.documentElement.innerHTML.indexOf('입금 확인') < 0));

  // ───────── ② 안쪽 이름(id·data-page·함수)은 그대로 ─────────
  const inner = await pg.evaluate(() => ({
    trendPage: !!document.getElementById('pageTrend'),
    fxPage: !!document.getElementById('pageFx'),
    render: typeof __T("renderTrendPage") === 'function',
    banner: typeof __T("_tdBanner") === 'function',
    find: typeof window.fxFindVInput === 'function',
    pager: typeof __T("_pagerHtml") === 'function'
  }));
  ok('id·함수는 그대로다', inner.trendPage && inner.fxPage && inner.render && inner.banner && inner.find && inner.pager,
     JSON.stringify(inner));
  // 회계 탭 아래에 그대로 붙어 있는지 (switchPage 가 상위 탭을 켜 준다)
  const acct = await pg.evaluate(async () => {
    __T("switchPage('trend')"); await new Promise(r => setTimeout(r, 400));
    var t = document.getElementById('tabAccounting');
    return { on: !!(t && t.classList.contains('active')), page: (document.getElementById('pageTrend')||{}).className };
  });
  ok('업체동향은 여전히 회계 탭 아래', acct.on && /active/.test(acct.page || ''), JSON.stringify(acct));

  // ───────── ③ 업체동향 화면 ─────────
  await pg.evaluate(() => __T("switchPage('trend')"));
  await pg.waitForTimeout(800);
  const td = await pg.evaluate(() => {
    var p = document.getElementById('pageTrend');
    return { lb: (p.querySelector('.td-lb') || {}).textContent,
             rows: p.querySelectorAll('table.td-tbl tbody tr.td-row').length,
             th: [].slice.call(p.querySelectorAll('table.td-tbl thead th')).map(function(e){ return e.textContent.trim(); }) };
  });
  ok('툴바 제목이 [업체동향]', td.lb === '업체동향', td.lb);
  ok('표가 그대로 그려진다', td.rows > 0, td.rows);
  ok('열 구성은 그대로(소식 칸 포함)',
     td.th.join('|') === '상태|거래처|신호|최근 3개월 매출|작년 대비|미수|기일 경과|마지막 입금|담당|소식', td.th.join('|'));

  // 불러오는 중 뼈대에도 새 이름
  const skel = await pg.evaluate(async () => {
    __T("_fxLoaded=false; _td.loading=false; _fxEnsureData=function(){ return new Promise(function(res){ window.__R=res; }); }");
    __T("renderTrendPage()");
    var lb = (document.querySelector('#pageTrend .td-lb') || {}).textContent;
    __T("_fxLoaded=true; _fxEnsureData=function(){ return Promise.resolve(); }");
    if (window.__R) window.__R();
    return lb;
  });
  ok('불러오는 중 뼈대에도 [업체동향]', skel === '업체동향', skel);
  await pg.evaluate(() => { __T("_td.loading=false; _td.cache=null; renderTrendPage()"); });
  await pg.waitForTimeout(400);

  // ───────── ④ 입금확인 화면 ─────────
  await pg.evaluate(() => __T("switchPage('fxfind')"));
  await pg.waitForTimeout(800);
  const ff = await pg.evaluate(() => {
    var t = document.getElementById('fxToolbar');
    return { lb: (t.querySelector('.inv-flat-label') || {}).textContent,
             vBox: !!document.getElementById('fxFindV'), qBox: !!document.getElementById('fxFindInput') };
  });
  ok('툴바 제목이 [입금확인]', ff.lb === '입금확인', ff.lb);
  ok('r301 의 두 칸(거래처·입금자명)은 그대로', ff.vBox && ff.qBox, JSON.stringify(ff));

  // ───────── ⑤ 일정 맨 위 카드 ─────────
  const card = await pg.evaluate(() => {
    __T("_coMap=function(){ return {'거래처0':{who:'김재성'}}; }");
    __T("_td.cache=null");
    return __T("_tdBanner()");
  });
  ok('일정 카드가 [내 담당 업체동향]', /내 담당 업체동향/.test(card) && !/내 담당 업체 동향/.test(card),
     String(card).slice(0, 90));

  ok('pageerror 없음', errs.length === 0, errs.slice(0, 2).join(' | '));
  await b.close(); return out();

  function out() {
    let p = 0; P.forEach(x => { if (x[1]) p++; console.log((x[1] ? '  OK  ' : '  FAIL') + '  ' + x[0] + (x[1] ? '' : '   → ' + x[2])); });
    console.log('\n[' + LABEL + '] ' + p + '/' + P.length);
    process.exit(p === P.length ? 0 : 1);
  }
})().catch(e => { console.error('EXC', e); process.exit(2); });
