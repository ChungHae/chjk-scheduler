// r301 테스트 — [자료 검색]→[입금확인](r302 에서 띄어쓰기 삭제) · 거래처/입금자명 칸 분리 · 쪽 줄 문구 삭제
//  사용:  node test_r301.js <index.html(__T 주입본, 절대경로)> [라벨]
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
  const T = (code) => pg.evaluate(c => window.__T(c), code);

  await pg.evaluate(() => {
    var g = document.getElementById('authGate'); if (g) g.style.display = 'none';
    __T("_authUser={id:'chjk',name:'김재성',role:'master'}");
    __T("debouncedFbSave=function(){}; doFbSave=function(){}; saveAll=function(){};");
    __T("_fxEnsureData=function(){ return Promise.resolve(); }; _fxLoaded=true;");
    // 입금 자료 — 같은 입금자가 여러 거래처에, 같은 거래처에 여러 입금자
    __T(`window.__D=[
      {id:'d1',biz:'서울',date:'2026-11-01',kind:'bank',bank:'신한',amount:1200000,payer:'홍길동',vendor:'가나전기'},
      {id:'d2',biz:'서울',date:'2026-10-02',kind:'bank',bank:'신한',amount:800000,payer:'홍길동',vendor:'다라테크'},
      {id:'d3',biz:'서울',date:'2026-09-03',kind:'bank',bank:'국민',amount:500000,payer:'김영수',vendor:'가나전기'},
      {id:'d4',biz:'서울',date:'2026-08-04',kind:'note',bank:'신한',amount:300000,payer:'홍길동',vendor:'가나전기'},
      {id:'d5',biz:'서울',date:'2026-07-05',kind:'bank',bank:'신한',amount:200000,payer:'홍길순',vendor:''},
      {id:'d6',biz:'서울',obiz:'서울',date:'2026-06-06',kind:'bank',bank:'신한',amount:100000,payer:'박철수',vendor:'마바정밀'}
    ]`);
    __T("fxSalesInv=[]; fxPurchInv=[]; fxDeposits=window.__D; _fxCacheBump++;");
    // 등록된 거래처 — 입금이 없는 '사아산업' 도 고를 수 있어야 한다
    __T("allClients=function(){ return [['가나전기','123-45-67890'],['다라테크','111-22-33333'],['마바정밀','222-33-44444'],['사아산업','333-44-55555']]; }");
    __T("_fxCOCache=null; _ffCliCache=null;");
  });

  const has = await T("typeof window.fxFindVInput==='function' && typeof _ffClients==='function'");
  if (!has) {
    ['이름 변경','거래처 고르는 칸','입금자명 칸','쪽 줄 문구'].forEach(n => ok('r301 기능 없음 — ' + n, false));
    ok('pageerror 없음', errs.length === 0, errs.slice(0,2).join(' | '));
    await b.close(); return out();
  }

  // ───────── ① 이름이 [입금확인] 로 바뀌었다 ─────────
  const nm = await pg.evaluate(() => {
    var t = document.querySelector('.sub-tab[data-page="fxfind"]');
    var labels = [].slice.call(document.querySelectorAll('.sub-tab')).map(function(e){ return e.textContent.trim(); });
    return { tab: t && t.textContent.trim(), labels: labels };
  });
  // r302: 띄어쓰기를 없앴다
  ok('회계 하위탭 이름이 [입금확인]', nm.tab === '입금확인', nm.tab);
  ok('어디에도 [자료 검색] 이 남아 있지 않다', nm.labels.indexOf('자료 검색') < 0 && nm.labels.indexOf('입금 확인') < 0, JSON.stringify(nm.labels));

  await pg.evaluate(() => __T("switchPage('fxfind')"));
  await pg.waitForTimeout(700);
  const tb = await pg.evaluate(() => {
    var t = document.getElementById('fxToolbar');
    return { lbl: (t.querySelector('.inv-flat-label') || {}).textContent,
             txt: (t.innerText || '').replace(/\s+/g, ' '),
             vBox: !!document.getElementById('fxFindV'), vDd: !!document.getElementById('fxFindVdd'),
             qBox: !!document.getElementById('fxFindInput'),
             vPh: (document.getElementById('fxFindV') || {}).placeholder,
             qPh: (document.getElementById('fxFindInput') || {}).placeholder,
             vCls: (document.getElementById('fxFindV') || {}).className,
             qCls: (document.getElementById('fxFindInput') || {}).className };
  });
  ok('툴바 제목도 [입금확인]', tb.lbl === '입금확인', tb.lbl);
  ok('거래처 칸과 입금자명 칸이 따로 있다', tb.vBox && tb.qBox && tb.vDd, JSON.stringify(tb));
  ok('거래처 칸은 "고르기" 라고 알려 준다', /거래처 고르기/.test(tb.vPh || ''), tb.vPh);
  ok('입금자명 칸은 입금자명만 받는다', tb.qPh === '입금자명 검색…', tb.qPh);
  ok('두 칸 모두 미수현황과 같은 q-flat', tb.vCls === 'q-flat' && tb.qCls === 'q-flat', JSON.stringify([tb.vCls, tb.qCls]));
  ok('옛 "입금자명 · 거래처명" 한 칸이 아니다', !/입금자명 · 거래처명/.test(tb.txt), tb.txt.slice(0, 80));

  // ───────── ② 고를 수 있는 거래처 목록 ─────────
  const list = await pg.evaluate(() => {
    var rows = __T("_ffClients()");
    return { names: rows.map(function(r){ return r.name; }), first: rows[0], n: rows.length };
  });
  ok('등록된 거래처가 모두 목록에 있다',
     ['가나전기','다라테크','마바정밀','사아산업'].every(function(n){ return list.names.indexOf(n) >= 0; }), JSON.stringify(list.names));
  ok('입금 많은 거래처가 위에 온다', list.first && list.first.name === '가나전기' && list.first.n === 3, JSON.stringify(list.first));
  ok('입금이 없는 거래처도 고를 수 있다',
     list.names.indexOf('사아산업') >= 0 && (await T("_ffClients().filter(function(c){return c.name==='사아산업';})[0].n")) === 0);

  const dd = await pg.evaluate(async () => {
    var inp = document.getElementById('fxFindV');
    inp.value = '가나'; __T("fxFindVInput('가나')");
    await new Promise(r => setTimeout(r, 60));
    var d = document.getElementById('fxFindVdd');
    return { shown: d.style.display === 'block', items: [].slice.call(d.querySelectorAll('.ffvd-item')).map(function(e){ return (e.innerText||'').replace(/\s+/g,' ').trim(); }) };
  });
  ok('글자를 치면 목록이 좁혀져 내려온다', dd.shown && dd.items.length === 1 && /가나전기/.test(dd.items[0]), JSON.stringify(dd));
  ok('목록에 사업자번호와 건수가 같이 보인다', /123-45-67890/.test(dd.items[0]) && /3건/.test(dd.items[0]), dd.items[0]);

  const none = await pg.evaluate(async () => {
    __T("fxFindVInput('없는거래처')"); await new Promise(r => setTimeout(r, 60));
    return (document.getElementById('fxFindVdd').innerText || '').trim();
  });
  ok('목록에 없는 이름이면 그렇다고 알려 준다', /등록된 거래처에 없는 이름/.test(none), none);

  // 부분 글자만으로는 거르지 않는다 — 고른 것만 걸린다
  const partial = await pg.evaluate(async () => {
    __T("_fxFindQ=''; fxFindVInput('가나')"); await new Promise(r => setTimeout(r, 300));
    return { v: __T("_fxFindV"), body: (document.getElementById('fxFindBody').innerText || '').replace(/\s+/g, ' ').slice(0, 60) };
  });
  ok('부분 글자만 쳤을 때는 거르지 않는다(고를 때까지)', partial.v === '', JSON.stringify(partial));

  // ───────── ③ 거래처만 골라도 나온다 ─────────
  const pick = await pg.evaluate(async () => {
    __T("fxFindVInput('가나전기')"); await new Promise(r => setTimeout(r, 300));
    var h = document.getElementById('fxFindBody');
    var rows = [].slice.call(h.querySelectorAll('tbody tr'));
    return { v: __T("_fxFindV"), rows: rows.length,
             payers: rows.map(function(tr){ return (tr.children[4].innerText || '').trim(); }),
             head: (h.innerText || '').replace(/\s+/g, ' ').slice(0, 90) };
  });
  ok('거래처만 골라도 그 거래처 입금이 모두 나온다', pick.rows === 3, JSON.stringify(pick));
  ok('그 거래처에 들어온 입금자가 모두 보인다',
     pick.payers.indexOf('홍길동') >= 0 && pick.payers.indexOf('김영수') >= 0, JSON.stringify(pick.payers));
  ok('제목에 "거래처 가나전기" 가 적힌다', /거래처 가나전기/.test(pick.head), pick.head);
  ok('합계도 같이 나온다', /합계/.test(pick.head), pick.head);

  // 드롭다운 항목 클릭으로도 골라진다
  const byClick = await pg.evaluate(async () => {
    __T("fxFindVInput('다라')"); await new Promise(r => setTimeout(r, 80));
    var it = document.querySelector('#fxFindVdd .ffvd-item'); if (!it) return null;
    it.click(); await new Promise(r => setTimeout(r, 250));
    return { v: __T("_fxFindV"), box: (document.getElementById('fxFindV') || {}).value,
             rows: document.getElementById('fxFindBody').querySelectorAll('tbody tr').length,
             ddOpen: document.getElementById('fxFindVdd').style.display !== 'none' };
  });
  ok('목록을 누르면 그 거래처로 골라진다', byClick && byClick.v === '다라테크' && byClick.box === '다라테크', JSON.stringify(byClick));
  ok('고르면 목록이 닫힌다', byClick && !byClick.ddOpen);
  ok('고른 거래처의 입금만 나온다', byClick && byClick.rows === 1, byClick && byClick.rows);

  // Enter 로도 골라진다
  const byKey = await pg.evaluate(async () => {
    __T("fxFindVInput('마바')"); await new Promise(r => setTimeout(r, 80));
    __T("fxFindVkey({key:'Enter', preventDefault:function(){}})"); await new Promise(r => setTimeout(r, 250));
    return { v: __T("_fxFindV"), rows: document.getElementById('fxFindBody').querySelectorAll('tbody tr').length };
  });
  ok('하나만 남았을 때 Enter 로 골라진다', byKey.v === '마바정밀' && byKey.rows === 1, JSON.stringify(byKey));

  // ───────── ④ 입금자명은 그대로 글자로 찾는다 ─────────
  const byPayer = await pg.evaluate(async () => {
    __T("fxFindVInput(''); "); await new Promise(r => setTimeout(r, 250));
    __T("fxFindInput('홍길동')"); await new Promise(r => setTimeout(r, 350));
    var h = document.getElementById('fxFindBody');
    return { rows: h.querySelectorAll('tbody tr').length, head: (h.innerText || '').replace(/\s+/g, ' ').slice(0, 80) };
  });
  ok('입금자 이름으로 찾으면 그 사람 입금이 다 나온다', byPayer.rows === 3, JSON.stringify(byPayer));
  ok('제목에 "입금자 홍길동" 이 적힌다', /입금자 홍길동/.test(byPayer.head), byPayer.head);

  // ───────── ⑤ 둘을 같이 쓰면 교집합 ─────────
  const both = await pg.evaluate(async () => {
    __T("fxFindVInput('가나전기')"); await new Promise(r => setTimeout(r, 300));
    var h = document.getElementById('fxFindBody');
    var rows = [].slice.call(h.querySelectorAll('tbody tr'));
    return { rows: rows.length, payers: rows.map(function(tr){ return (tr.children[4].innerText||'').trim(); }),
             head: (h.innerText || '').replace(/\s+/g, ' ').slice(0, 90) };
  });
  ok('거래처+입금자를 같이 쓰면 교집합', both.rows === 2 && both.payers.every(function(p){ return p === '홍길동'; }), JSON.stringify(both));
  ok('제목에 두 조건이 함께 적힌다', /거래처 가나전기 · 입금자 홍길동/.test(both.head), both.head);

  // ───────── ⑥ 거래처 이름을 입금자명 칸에 치면 안내해 준다 ─────────
  const hint = await pg.evaluate(async () => {
    __T("fxFindVInput(''); "); await new Promise(r => setTimeout(r, 250));
    __T("fxFindInput('가나전기')"); await new Promise(r => setTimeout(r, 350));
    var h = document.getElementById('fxFindBody');
    return { rows: h.querySelectorAll('tbody tr').length, txt: (h.innerText || '').replace(/\s+/g, ' ') };
  });
  ok('입금자명 칸으로는 거래처가 걸리지 않는다', hint.rows === 0, hint.rows);
  ok('거래처 칸에서 고르라고 알려 준다', /거래처.*칸에서 골라/.test(hint.txt), hint.txt.slice(0, 140));

  // 비슷한 이름 후보는 입금자 이름만
  const sug = await pg.evaluate(async () => {
    __T("fxFindInput('홍길도')"); await new Promise(r => setTimeout(r, 350));
    var h = document.getElementById('fxFindBody');
    return [].slice.call(h.querySelectorAll('button')).map(function(x){ return (x.innerText||'').trim(); });
  });
  ok('비슷한 이름 후보는 입금자 이름만 보여 준다',
     sug.indexOf('홍길동') >= 0 && sug.indexOf('홍길순') >= 0 && sug.indexOf('가나전기') < 0, JSON.stringify(sug));

  // 빈 화면 안내
  const empty = await pg.evaluate(async () => {
    __T("fxFindInput(''); fxFindVInput('')"); await new Promise(r => setTimeout(r, 350));
    return (document.getElementById('fxFindBody').innerText || '').replace(/\s+/g, ' ');
  });
  ok('둘 다 비면 두 칸을 안내한다', /거래처 를 고르거나 입금자 이름 을 입력/.test(empty), empty.slice(0, 120));
  ok('출금 안내는 그대로 남아 있다', /출금 내역은 아직 보관하지 않아/.test(empty));

  // ───────── ⑦ 쪽 줄의 '조건에 맞는 거래처 N곳' 삭제 ─────────
  const pager = await pg.evaluate(() => {
    var a = __T("_pagerHtml(70, 20, 2, 'fxArPageGo', 'fxArPageDelta', '거래처')");
    var b = __T("_fxArPagerHtml(70, 20, 2)");
    var c = __T("_pagerHtml(70, 20, 2, 'tdPageGo', 'tdPageDelta', '거래처')");
    var d = document.createElement('div'); d.innerHTML = a;
    return { txt: (d.innerText || '').replace(/\s+/g, ' ').trim(),
             hasCond: /조건에 맞는/.test(a), srcHas: /조건에 맞는 '\+\(unit/.test(document.documentElement.innerHTML),
             same: b.replace(/fxArPage(Go|Delta)/g, 'X') === c.replace(/tdPage(Go|Delta)/g, 'X'),
             pages: /2 \/ 4 쪽/.test(d.innerText || '') };
  });
  ok("쪽 줄에 '조건에 맞는 거래처 N곳' 이 없다", !pager.hasCond, pager.txt);
  ok('쪽 수(n / N 쪽)는 그대로 남는다', pager.pages, pager.txt);
  ok('소스에도 옛 문구가 남아 있지 않다', !pager.srcHas);
  ok('미수현황과 동향이 여전히 같은 쪽 줄을 쓴다', pager.same);
  ok("'곳' 이라는 글자가 쪽 줄에 없다", pager.txt.indexOf('곳') < 0, pager.txt);

  // 미수현황 화면에서 실제로도 사라졌는지
  const onAr = await pg.evaluate(async () => {
    __T(`window.__LED=(function(){var o=[],i;for(i=0;i<70;i++){var st=['완납','진행','미수','장기미수'][i%4];var bal=st==='완납'?0:(1000000*((i*37)%80+3));
      o.push({key:'서울|k'+i,rgn:(i%3?'서울':'화성'),name:'거래처'+i,vbiz:'1'+(230000000+i*7),bal:bal,invSum:bal*3,depSum:bal*2,status:st,
        over:(st==='장기미수'?95+i:(st==='미수'?5+i%80:0)),aging:[0,0,0,0,bal],lastInv:'2026-11-01',lastDep:'2026-10-01',term:'',
        L:{invs:[],deps:[],adjs:[],name:'거래처'+i}});}return o;})()`);
    __T("_fxLedgers=function(r){ return window.__LED.filter(function(x){ return r==='all'||x.rgn===r; }); }");
    __T("switchPage('fx')"); await new Promise(r => setTimeout(r, 900));
    var t = (document.getElementById('pageFx').innerText || '').replace(/\s+/g, ' ');
    return { cond: /조건에 맞는 거래처/.test(t), pages: /\/ \d+ 쪽/.test(t) };
  });
  ok('미수현황 화면에도 그 문구가 없다', !onAr.cond);
  ok('미수현황 쪽 수는 그대로 보인다', onAr.pages);

  ok('pageerror 없음', errs.length === 0, errs.slice(0, 2).join(' | '));
  await b.close(); return out();

  function out() {
    let p = 0; P.forEach(x => { if (x[1]) p++; console.log((x[1] ? '  OK  ' : '  FAIL') + '  ' + x[0] + (x[1] ? '' : '   → ' + x[2])); });
    console.log('\n[' + LABEL + '] ' + p + '/' + P.length);
    process.exit(p === P.length ? 0 : 1);
  }
})().catch(e => { console.error('EXC', e); process.exit(2); });
