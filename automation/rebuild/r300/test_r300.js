// r300 테스트 — 업체동향: 기다리는 시간 줄이기 + 미수현황식 나열 차례
//  사용:  node test_r300.js <index.html(__T 주입본, 절대경로)> [라벨]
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

  // 자료 깔기 — 거래처 60곳(상태 섞어서) · 업체 목록 400곳 · 담당표 6곳
  await pg.evaluate(() => {
    var g = document.getElementById('authGate'); if (g) g.style.display = 'none';
    __T("_authUser={id:'chjk',name:'김재성',role:'master'}");
    __T("debouncedFbSave=function(){}; doFbSave=function(){}; saveAll=function(){};");
    __T(`window.__LED=(function(){
      var o=[],i,k;
      function dt(back){var d=new Date();d.setDate(d.getDate()-back);return d.toISOString().slice(0,10);}
      for(i=0;i<60;i++){
        var invs=[],deps=[];
        for(k=0;k<12;k++) invs.push({date:dt(20+k*30), total:3000000+k*10000, supply:2700000+k*9000});
        for(k=0;k<10;k++) deps.push({date:dt(25+k*35), amount:2000000+k*5000, kind:(k%4?'':'note')});
        var ov=[0,10,45,120][i%4];
        var bal=1000000*((i*17)%70+1);
        o.push({key:'서울|k'+i, rgn:(i%3?'서울':'화성'), name:'거래처'+i, vbiz:'1'+(230000000+i*7),
          bal:bal, invSum:bal*3, depSum:bal*2, status:ov>90?'장기미수':(ov>0?'미수':'진행'),
          over:ov, aging:[0,bal/4,bal/4,bal/4,bal/4], lastInv:dt(i%25), lastDep:dt(20+i%90), term:'',
          L:{invs:invs, deps:deps, adjs:[{date:dt(400), amount:500000}], opening:300000, openDate:dt(900), name:'거래처'+i}});
      }
      return o;})()`);
    __T("_fxLedgers=function(r){ return window.__LED.filter(function(x){ return r==='all'||x.rgn===r; }); }");
    __T("_fxEnsureData=function(){ return Promise.resolve(); }; _fxLoaded=true;");
    // 업체 목록 400곳 — '거래처0' 은 사업자번호가 목록에 있고, '거래처1' 은 없다(_fxVbizOf 로 찾아야 함)
    __T(`allClients=function(){ var a=[['거래처0','111-11-11111']],i; for(i=0;i<400;i++) a.push(['업체'+i,'123-45-'+('0000'+i).slice(-5)]); return a; }`);
    __T("fxSalesInv=[{date:'2026-11-01',total:1000,biz:'서울',vendor:'거래처1',vbiz:'222-22-22222'}]; fxDeposits=[{date:'2026-11-01',amt:1000,biz:'서울',vendor:'거래처1'}];");
    __T("_coMap=function(){ return {'거래처0':{who:'김재성'}, '거래처1':{who:'이영희'}, '거래처2':{who:'박철수'}}; }");
  });

  const hasR300 = await pg.evaluate(() => { try { return typeof __T("_tdDays") === 'function' && typeof __T("_fxClientOptsBuild") === 'function'; } catch (e) { return false; } });
  if (!hasR300) {
    ['_tdDays','_fxClientOptsBuild','소식 안 기다림','나열 차례'].forEach(n => ok('r300 기능 없음 — ' + n, false));
    ok('pageerror 없음', errs.length === 0, errs.slice(0,2).join(' | '));
    await b.close(); return out();
  }

  // ───────── ① 느림의 주범: 업체 목록을 한 번만 만든다 ─────────
  const cnt1 = await pg.evaluate(() => {
    __T("window.__NB=0; _fxCOCache=null; _fxClientOptsBuild=(function(o){ return function(){ window.__NB++; return o(); }; })(_fxClientOptsBuild)");
    __T("_tdOwners()");
    return __T("window.__NB");
  });
  ok('담당 연결이 업체 목록을 한 번만 만든다(전에는 32번)', cnt1 === 1, cnt1);

  const cnt2 = await pg.evaluate(() => {
    __T("window.__NB=0; _td.cache=null; _tdAll()");
    return __T("window.__NB");
  });
  ok('동향 전체 계산에서도 업체 목록은 한 번', cnt2 === 1, cnt2);

  // 한 틱 기억 — 같은 틱이면 같은 배열, 다음 틱이면 새로 만든다
  const cache = await pg.evaluate(async () => {
    __T("_fxCOCache=null; window.__NB=0");
    var same = __T("(function(){ var a=_fxClientOpts(), b=_fxClientOpts(); return a===b; })()");
    var inTick = __T("window.__NB");
    await new Promise(r => setTimeout(r, 30));
    __T("window.__NB=0; _fxClientOpts()");
    return { same: same, inTick: inTick, next: __T("window.__NB") };
  });
  ok('같은 순간에 두 번 부르면 한 번만 만든다', cache.same === true && cache.inTick === 1, JSON.stringify(cache));
  ok('다음 틱에는 다시 만든다(묵은 값이 남지 않는다)', cache.next === 1, cache.next);

  // 실제로 빨라졌는지 — 60곳이면 15ms 안
  const dur = await pg.evaluate(() => {
    __T("_fxCOCache=null; _td.cache=null");
    var t = performance.now(); __T("_tdAll()"); return +(performance.now() - t).toFixed(1);
  });
  ok('동향 전체 계산이 60곳에서 15ms 안', dur < 15, dur + 'ms');

  // ───────── ② 담당 연결이 그대로다 ─────────
  const who = await pg.evaluate(() => {
    __T("_td.cache=null");
    var r = __T("_tdAll()");
    var m = {}; r.forEach(function (x) { m[x.name] = x.who; });
    return { c0: m['거래처0'], c1: m['거래처1'], c2: m['거래처2'], c9: m['거래처9'] };
  });
  ok('업체 목록에 사업자번호가 있으면 그걸로 담당 연결', who.c0 === '김재성', who.c0);
  ok('목록에 없으면 계산서에서 찾아 담당 연결', who.c1 === '이영희', who.c1);
  ok('이름만으로도 담당 연결', who.c2 === '박철수', who.c2);
  ok('담당표에 없는 곳은 빈칸', !who.c9, who.c9);

  // ───────── ③ 3개월 전 잔액 계산이 옛 방식과 같다 ─────────
  const b90 = await pg.evaluate(() => {
    var x = window.__LED[3];
    __T("window.__X=window.__LED[3]");
    var got = __T("_tdOne(window.__X).bal90");
    // 옛 방식(balAt) 그대로 다시 계산
    var a90 = __T("_tdAgo(90)");
    var L = x.L, want = 0;
    if (L.opening && (!L.openDate || L.openDate <= a90)) want += L.opening;
    L.invs.forEach(function (e) { if (e.date <= a90) want += Number(e.total) || 0; });
    (L.adjs || []).forEach(function (a) { if (a.date <= a90) want += Number(a.amount) || 0; });
    L.deps.forEach(function (e) { if (e.date <= a90) want -= Number(e.amount) || 0; });
    return { got: got, want: want };
  });
  ok('3개월 전 잔액이 옛 계산과 같다(한 바퀴로 줄여도)', b90.got === b90.want, JSON.stringify(b90));

  // 날짜 기준값을 돌려 쓴다
  const days = await pg.evaluate(() => {
    var d = __T("_tdDays()");
    return { keys: Object.keys(d).sort().join(','), a90: d.a90 === __T("_tdAgo(90)") };
  });
  ok('날짜 기준값을 한 번 만들어 돌려 쓴다', days.keys === 'a180,a360,a60,a90,t0,y0,y90' && days.a90, JSON.stringify(days));

  // ───────── ④ 소식을 기다리지 않는다 ─────────
  let newsCalls = 0;
  await pg.evaluate(() => {
    __T("window.__TDLN=_tdLoadNews; window.__NEWSN=0; window.__NEWSRES=null; _td.news=null; _td.cache=null; _tdNewsP=null");
    __T("_tdLoadNews=(function(){ return function(){ window.__NEWSN++; if(window.__NEWSP) return window.__NEWSP; window.__NEWSP=new Promise(function(res){ window.__NEWSRES=function(){ _td.news={}; _td.cache=null; window.__NEWSP=null; res(); var p=document.getElementById('pageTrend'); if(p&&p.classList.contains('active')) renderTrendPage(); }; }); return window.__NEWSP; }; })()");
    __T("switchPage('trend')");
  });
  await pg.waitForTimeout(600);
  const waiting = await pg.evaluate(() => {
    var p = document.getElementById('pageTrend');
    return { rows: p.querySelectorAll('table.td-tbl tbody tr.td-row').length,
             note: !!p.querySelector('#tdNewsWait'),
             calls: __T("window.__NEWSN"), newsNull: __T("_td.news") === null };
  });
  ok('소식이 아직 안 와도 표를 먼저 그린다', waiting.rows > 0, JSON.stringify(waiting));
  ok('소식을 보내 두기는 한다', waiting.calls >= 1, waiting.calls);
  ok('소식 기다리는 중임을 한 줄로 알려 준다', waiting.note);
  await pg.evaluate(() => { __T("window.__NEWSRES && window.__NEWSRES()"); });
  await pg.waitForTimeout(400);
  const arrived = await pg.evaluate(() => {
    var p = document.getElementById('pageTrend');
    return { rows: p.querySelectorAll('table.td-tbl tbody tr.td-row').length, note: !!p.querySelector('#tdNewsWait') };
  });
  ok('소식이 들어오면 다시 그린다(안내 줄 사라짐)', arrived.rows > 0 && !arrived.note, JSON.stringify(arrived));
  ok('옛 "둘 다 기다리기"가 없다',
     await pg.evaluate(() => document.documentElement.innerHTML.indexOf('Promise.all([_fxEnsureData(), _tdLoadNews()])') < 0));

  // 소식 받기는 한 번만 — 동시에 여러 번 불러도
  const once = await pg.evaluate(async () => {
    __T("_tdLoadNews=window.__TDLN; _td.news=null; _tdNewsP=null; window.__FN=0");
    __T("_fbDbUrl='https://x.invalid'; _fbFetch=function(){ window.__FN++; return new Promise(function(res){ setTimeout(function(){ res({ok:true, json:function(){ return Promise.resolve({}); }}); }, 120); }); }");
    __T("_tdLoadNews(); _tdLoadNews(); _tdLoadNews()");
    await new Promise(r => setTimeout(r, 400));
    return { fetches: __T("window.__FN"), news: __T("_td.news") !== null };
  });
  ok('동시에 여러 번 불러도 소식은 한 번만 받는다', once.fetches === 1, JSON.stringify(once));
  ok('받으면 _td.news 가 채워진다', once.news);

  // ───────── ⑤ 불러오는 동안에도 툴바·표 틀을 보여 준다 ─────────
  const skel = await pg.evaluate(async () => {
    __T("_fxLoaded=false; _td.loading=false; _fxEnsureData=function(){ return new Promise(function(res){ window.__FXRES=res; }); }");
    __T("renderTrendPage()");
    var p = document.getElementById('pageTrend');
    var r = { tb: !!p.querySelector('.td-tb'), lb: (p.querySelector('.td-lb') || {}).textContent,
              wrap: !!p.querySelector('.td-wrap'), txt: p.innerText.replace(/\s+/g, ' ').slice(0, 120) };
    __T("_fxLoaded=true; _fxEnsureData=function(){ return Promise.resolve(); }");
    if (window.__FXRES) window.__FXRES();
    return r;
  });
  ok('불러오는 동안에도 툴바가 보인다', skel.tb, JSON.stringify(skel));
  ok('불러오는 동안에도 표 틀이 보인다', skel.wrap);
  // r302: 이름이 [업체동향] 으로 바뀌었다
  ok('제목 "업체동향" 이 보인다', skel.lb === '업체동향', skel.lb);
  ok('옛 빈 화면(한 줄만) 이 아니다', skel.txt.indexOf('업체동향') >= 0 && /불러오는 중/.test(skel.txt), skel.txt);
  await pg.evaluate(() => { __T("_td.loading=false; _td.news=_td.news||{}; _td.cache=null; renderTrendPage()"); });
  await pg.waitForTimeout(400);

  // ───────── ⑥ 검색은 미수현황과 같은 180ms 디바운스 ─────────
  const deb = await pg.evaluate(async () => {
    __T("window.__RN=0; renderTrendPage=(function(o){ return function(){ window.__RN++; return o.apply(null, arguments); }; })(renderTrendPage)");
    var el = document.getElementById('tdQ');
    __T("tdSet('q','거')"); __T("tdSet('q','거래')"); __T("tdSet('q','거래처1')");
    await new Promise(r => setTimeout(r, 60));
    var early = __T("window.__RN");
    await new Promise(r => setTimeout(r, 300));
    var late = __T("window.__RN");
    return { early: early, late: late, rows: document.getElementById('pageTrend').querySelectorAll('tr.td-row').length };
  });
  ok('글자를 칠 때마다 화면을 다시 그리지 않는다', deb.early === 0, JSON.stringify(deb));
  ok('손을 멈추면 한 번 그린다', deb.late === 1, JSON.stringify(deb));
  ok('검색은 그대로 걸러진다', deb.rows > 0 && deb.rows < 20, deb.rows);
  const dms = await pg.evaluate(() => {
    var m = document.documentElement.innerHTML.match(/_tdSearchT=setTimeout\([\s\S]{0,400}?\},\s*(\d+)\)/);
    var f = document.documentElement.innerHTML.match(/_fxSearchT=setTimeout\([\s\S]{0,400}?\},\s*(\d+)\)/);
    return { td: m && m[1], fx: f && f[1] };
  });
  ok('기다리는 시간이 미수현황과 같은 180ms', dms.td === '180', JSON.stringify(dms));
  await pg.evaluate(() => __T("tdSet('q','')")); await pg.waitForTimeout(400);

  // ───────── ⑦ 회계 탭에 들어오면 소식을 미리 받아 둔다 ─────────
  const pre = await pg.evaluate(async () => {
    __T("window.__NEWSN=0; _tdLoadNews=function(){ window.__NEWSN++; return Promise.resolve(); }");
    __T("switchPage('fx')");
    await new Promise(r => setTimeout(r, 200));
    return __T("window.__NEWSN");
  });
  ok('미수현황(회계 탭)에 들어오면 소식을 미리 받는다', pre >= 1, pre);

  // ───────── ⑧ 나열 차례: 위험 → 주의 → 성장 → 안정, 그다음 미수 잔액 큰 순 ─────────
  await pg.evaluate(async () => {
    __T("_td.news={}; _td.cache=null; _td.q=''; _td.f='all'; _td.rgn='all'; _td.mine=false; _td.page=1");
    __T("switchPage('trend')");
    await new Promise(r => setTimeout(r, 300));
    __T("renderTrendPage()");
  });
  await pg.waitForTimeout(500);
  const sort = await pg.evaluate(() => {
    var p = document.getElementById('pageTrend');
    var tr = [].slice.call(p.querySelectorAll('table.td-tbl tbody tr.td-row'));
    var st = tr.map(function (r) { return (r.querySelector('td') || {}).innerText.trim(); });
    // 줄마다 onclick="tdOpen('<키>')" 가 붙어 있다 — 그 키로 자료를 되찾는다
    var byKey = {}; __T("_tdAll()").forEach(function (x) { byKey[x.key] = x; });
    var seq = tr.map(function (r) {
      var m = (r.getAttribute('onclick') || '').match(/tdOpen\('([^']*)'\)/);
      return m ? (byKey[m[1]] || byKey[decodeURIComponent(m[1])] || null) : null;
    }).filter(Boolean);
    var ord = { '위험': 0, '주의': 1, '성장': 2, '안정': 3 };
    var stOk = true, balOk = true;
    for (var i = 1; i < seq.length; i++) {
      var a = seq[i - 1], b = seq[i];
      if (ord[a.st] > ord[b.st]) stOk = false;
      if (a.st === b.st && a.bal < b.bal) balOk = false;
    }
    var all = __T("_tdAll()");
    return { n: seq.length, tr: tr.length, st: st.slice(0, 4), stOk: stOk, balOk: balOk,
             firstSt: seq[0] && seq[0].st, firstBal: seq[0] && seq[0].bal,
             screenSt: st.join(','),
             states: Object.keys(ord).filter(function (k) { return all.some(function (x) { return x.st === k; }); }) };
  });
  ok('화면에 그려진 줄을 모두 집었다', sort.n >= 10 && sort.n === sort.tr, JSON.stringify(sort));
  ok('여러 상태가 섞인 자료다(시험이 뜻있게)', sort.states.length >= 2, JSON.stringify(sort.states));
  ok('위험 → 주의 → 성장 → 안정 차례', sort.stOk, JSON.stringify(sort));
  ok('같은 상태 안에서는 미수 잔액 큰 순', sort.balOk, JSON.stringify(sort));
  ok('맨 위는 가장 위험한 쪽', sort.firstSt === sort.states[0], sort.firstSt + ' / ' + sort.screenSt.slice(0, 40));
  ok('화면 상태 칸도 같은 차례', (function () {
      var o = { '위험': 0, '주의': 1, '성장': 2, '안정': 3 }, a = sort.screenSt.split(','), good = true;
      for (var i = 1; i < a.length; i++) if (o[a[i - 1]] > o[a[i]]) good = false;
      return good; })(), sort.screenSt.slice(0, 60));
  const srt = await pg.evaluate(() => /\(ord\[a\.st\]-ord\[b\.st\]\)\s*\|\|\s*\(b\.bal-a\.bal\)/.test(document.documentElement.innerHTML));
  ok('나열 차례 2순위가 미수 잔액(점수 아님)', srt);

  // ───────── ⑨ 회귀 ─────────
  const reg = await pg.evaluate(() => {
    var p = document.getElementById('pageTrend');
    var a = __T("_fxArPagerHtml(60, 20, 2)");
    var b = __T("_pagerHtml(60, 20, 2, 'tdPageGo', 'tdPageDelta', '거래처')");
    var css = __T("_tdCss()");
    return { pager: !!p.querySelector('.td-wrap div[style*="border-top"]'),
             same: a.replace(/fxArPage(Go|Delta)/g, 'X') === b.replace(/tdPage(Go|Delta)/g, 'X'),
             per: /_tdPer\s*=\s*_fxArPageSize/.test(document.documentElement.innerHTML),
             cssInline: css.indexOf('<style>') === 0,
             sq: /border-radius:0/.test(css),
             dq: (document.documentElement.innerHTML.match(/style="[^"]*"/g) || []).filter(function (s) { return /font-family/.test(s) && /&quot;/.test(s); }).length };
  });
  ok('쪽 넘김이 그대로 있다', reg.pager);
  ok('미수현황과 같은 쪽 줄을 쓴다', reg.same);
  ok('한 쪽 업체 수가 미수현황과 같다', reg.per);
  ok('새 틀(css)이 style 묶음으로 들어간다', reg.cssInline && reg.sq, JSON.stringify(reg));
  ok('style 속성 안에 큰따옴표를 넣지 않았다(r290 교훈)', reg.dq === 0, reg.dq);
  ok('카드 사용은 여전히 숨김(r296)', await pg.evaluate(() => __T("_CU_HIDE") === true));

  ok('pageerror 없음', errs.length === 0, errs.slice(0, 2).join(' | '));
  await b.close(); return out();

  function out() {
    let p = 0; P.forEach(x => { if (x[1]) p++; console.log((x[1] ? '  OK  ' : '  FAIL') + '  ' + x[0] + (x[1] ? '' : '   → ' + x[2])); });
    console.log('\n[' + LABEL + '] ' + p + '/' + P.length);
    process.exit(p === P.length ? 0 : 1);
  }
})().catch(e => { console.error('EXC', e); process.exit(2); });
