// r299 테스트 — 거래처 동향의 쪽 넘김·검색창·한 쪽 업체 수를 미수현황과 똑같이
//  사용:  node test_r299.js <index.html(__T 주입본)> [라벨]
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
    __T(`window.__LED=(function(){var N=['가나전기','다라테크','마바정밀','사아산업','자차엔지니어링','카타시스템'];
      var o=[],i,Y=new Date().getFullYear(),M=new Date().getMonth()+1;
      function iv(n,amt){var a=[],k;for(k=0;k<n;k++){var mm=M-k,yy=Y;while(mm<1){mm+=12;yy--;}a.push({date:yy+'-'+('0'+mm).slice(-2)+'-10',total:amt});}return a;}
      for(i=0;i<70;i++){var st=['완납','진행','미수','장기미수'][i%4];var bal=st==='완납'?0:(1000000*((i*37)%80+3));
        var ov=st==='장기미수'?(95+i):(st==='미수'?(5+i%80):0);
        o.push({key:'서울|k'+i,rgn:(i%3?'서울':'화성'),name:N[i%6]+' '+(i+1),vbiz:'1'+(230000000+i*7),bal:bal,invSum:bal*3+5000000,depSum:bal*2,
          status:st,over:ov,aging:[0,0,0,0,bal],lastInv:'2026-11-'+String(1+i%28).padStart(2,'0'),lastDep:'2026-10-'+String(1+i%28).padStart(2,'0'),term:'',
          L:{invs:iv(13,3000000+i*100000),deps:[{date:'2026-10-10',amount:2000000}],name:N[i%6]}});}
      return o;})()`);
    __T("_fxLedgers=function(r){ return window.__LED.filter(function(x){ return r==='all'||x.rgn===r; }); }");
    __T("_fxEnsureData=function(){ return Promise.resolve(); }; _fxLoaded=true;");
    __T("_tdLoadNews=function(){ _td.news={}; return Promise.resolve(); }; _td.news={};");
    __T("_coMap=function(){ return {}; }; _fxClientVbiz=function(){ return ''; };");
    __T("fxSalesInv=[{date:'2026-11-01',total:1000}]; fxDeposits=[{date:'2026-11-01',amt:1000}];");
    __T("switchPage('trend')");
  });
  await pg.waitForTimeout(1200);
  await pg.evaluate(() => { try{ __T("_td.page=1; renderTrendPage()"); }catch(e){} });
  await pg.waitForTimeout(400);

  const has = await pg.evaluate(() => typeof window.tdPageGo === 'function');
  if (!has) {
    ['쪽 넘김','한 쪽 업체 수','검색창'].forEach(n => ok('r299 기능 없음 — ' + n, false));
    ok('pageerror 없음', errs.length === 0, errs.slice(0,2).join(' | '));
    await b.close(); return out();
  }

  const snap = () => pg.evaluate(() => {
    var p=document.getElementById('pageTrend');
    var bar=p.querySelector('.td-wrap div[style*="border-top"]');
    var nums=[].slice.call(bar?bar.querySelectorAll('button'):[]).map(function(e){ return e.textContent.trim(); }).filter(function(t){ return /^[0-9]+$/.test(t); });
    var cur=[].slice.call(bar?bar.querySelectorAll('span'):[]).filter(function(e){ return /^[0-9]+$/.test(e.textContent.trim()) && /background:#1B3A6B/i.test(e.getAttribute('style')||''); }).map(function(e){ return e.textContent.trim(); });
    return { rows:p.querySelectorAll('table.td-tbl tbody tr.td-row').length,
             inBar: !!(bar && p.querySelector('.td-wrap').contains(bar)),
             txt:(bar?bar.innerText:'').replace(/\s+/g,' '), nums:nums, cur:cur[0]||null,
             first:(p.querySelector('table.td-tbl tbody tr.td-row td:nth-child(2)')||{innerText:''}).innerText.trim() };
  });

  // ── ① 한 쪽 업체 수 = 미수현황과 같다 ──
  const per = await pg.evaluate(() => __T("_fxArPageSize"));
  const s1 = await snap();
  ok('한 쪽 업체 수가 미수현황과 같은 값(_fxArPageSize)', per === 20, per);
  ok('첫 쪽에 그 수만큼만 나온다', s1.rows === per, s1.rows);
  ok('옛 "앞에서부터 300곳만" 안내가 없다',
     await pg.evaluate(() => document.getElementById('pageTrend').innerText.indexOf('300곳만') < 0));

  // ── ② 쪽 넘김이 미수현황과 같은 모양 ──
  ok('쪽 줄이 표 안(테두리 안)에 붙어 있다', s1.inBar);
  ok('[처음]·[이전]·[다음]·[끝] 이 있다',
     ['처음','이전','다음','끝'].every(function(t){ return s1.txt.indexOf(t) >= 0; }), s1.txt.slice(0,70));
  ok('가운데 쪽 번호 단추가 있다', s1.nums.length >= 1, JSON.stringify(s1.nums));
  ok('지금 쪽은 남색 칸', s1.cur === '1', s1.cur);
  ok('70곳 · 20건이면 4쪽', /1 \/ 4 쪽/.test(s1.txt), s1.txt.slice(0,70));
  // r301: 사용자 지시로 '조건에 맞는 거래처 N곳' 문구를 빼고 쪽 수만 남겼다
  ok("옛 '조건에 맞는 거래처 N곳' 문구가 없다", s1.txt.indexOf('조건에 맞는') < 0, s1.txt.slice(-40));
  ok('옛 « » 기호가 없다', s1.txt.indexOf('«') < 0 && s1.txt.indexOf('»') < 0);

  // 미수현황과 **같은 함수**로 그린다
  const same = await pg.evaluate(() => {
    var a=__T("_fxArPagerHtml(70, 20, 2)");
    var b=__T("_pagerHtml(70, 20, 2, 'tdPageGo', 'tdPageDelta', '거래처')");
    return { same: a.replace(/fxArPage(Go|Delta)/g,'X') === b.replace(/tdPage(Go|Delta)/g,'X'),
             shared: typeof __T("_pagerHtml") === 'function' };
  });
  ok('쪽 줄을 그리는 함수가 하나로 모였다(_pagerHtml)', same.shared);
  ok('미수현황과 글자 하나까지 같은 모양', same.same);

  // 쪽 이동
  await pg.evaluate(() => __T("tdPageGo(3)")); await pg.waitForTimeout(300);
  const s3 = await snap();
  ok('번호를 누르면 그 쪽으로 간다', /3 \/ 4 쪽/.test(s3.txt), s3.txt.slice(0,40));
  ok('쪽이 바뀌면 보이는 줄도 바뀐다', s3.first && s3.first !== s1.first, s1.first + ' → ' + s3.first);
  await pg.evaluate(() => __T("tdPageDelta(1)")); await pg.waitForTimeout(300);
  ok('[다음] 이 한 쪽 넘긴다', /4 \/ 4 쪽/.test((await snap()).txt));
  await pg.evaluate(() => __T("tdPageGo(-1)")); await pg.waitForTimeout(300);
  ok('[끝] 이 마지막 쪽으로', /4 \/ 4 쪽/.test((await snap()).txt));
  await pg.evaluate(() => __T("tdPageGo(1)")); await pg.waitForTimeout(300);
  ok('[처음] 이 첫 쪽으로', /1 \/ 4 쪽/.test((await snap()).txt));
  // 거르는 조건을 바꾸면 첫 쪽부터
  await pg.evaluate(() => { __T("tdPageGo(3)"); __T("tdSet('f','위험')"); }); await pg.waitForTimeout(400);
  ok('상태를 고르면 첫 쪽부터', await pg.evaluate(() => __T("_td.page")) === 1);
  await pg.evaluate(() => __T("tdSet('f','all')")); await pg.waitForTimeout(400);
  // 많을 때 번호 10개
  const many = await pg.evaluate(() => {
    var d=document.createElement('div'); d.innerHTML=__T("_pagerHtml(2000, 20, 50, 'tdPageGo', 'tdPageDelta', '거래처')");
    var nums=[].slice.call(d.querySelectorAll('button')).map(function(e){ return e.textContent.trim(); }).filter(function(t){ return /^[0-9]+$/.test(t); });
    var cur=[].slice.call(d.querySelectorAll('span')).filter(function(e){ return /^[0-9]+$/.test(e.textContent.trim()) && /background:#1B3A6B/i.test(e.getAttribute('style')||''); }).map(function(e){ return e.textContent.trim(); });
    var all=nums.concat(cur).map(Number).sort(function(a,b){ return a-b; });
    return { n:all.length, first:all[0], last:all[all.length-1], cur:cur[0] };
  });
  ok('쪽이 많아도 번호는 10개', many.n === 10, JSON.stringify(many));
  ok('보고 있는 쪽이 번호 창 가운데쯤', many.first <= 50 && many.last >= 50 && many.cur === '50', JSON.stringify(many));

  // ── ③ 검색창 ──
  const q = await pg.evaluate(() => {
    var t=document.querySelector('#pageTrend #tdQ'), f=document.querySelector('#pageFx .q-flat');
    if(!t) return null; var ct=getComputedStyle(t);
    return { cls:t.className, type:t.getAttribute('type'), ph:t.getAttribute('placeholder'),
             bw:ct.borderTopWidth, bg:ct.backgroundColor, w:Math.round(t.getBoundingClientRect().width),
             h:Math.round(t.getBoundingClientRect().height), r:ct.borderTopLeftRadius, auto:t.getAttribute('autocomplete') };
  });
  ok('검색창이 미수현황과 같은 q-flat', q && q.cls === 'q-flat', q && q.cls);
  ok('테두리 없는 납작한 칸', q && q.bw === '0px' && q.r === '0px', q && JSON.stringify([q.bw, q.r]));
  ok('바탕이 비친다(transparent)', q && /rgba\(0, 0, 0, 0\)/.test(q.bg), q && q.bg);
  ok('너비 300px · 높이 26px 로 미수현황과 같다', q && q.w === 300 && q.h === 26, q && JSON.stringify([q.w, q.h]));
  ok('type=text · autocomplete off', q && q.type === 'text' && q.auto === 'off', q && JSON.stringify([q.type, q.auto]));
  ok('안내 글이 미수현황과 같은 투', q && /검색…$/.test(q.ph), q && q.ph);
  // 검색이 여전히 돌아간다
  await pg.evaluate(() => __T("tdSet('q','가나전기 1')")); await pg.waitForTimeout(400);
  const sq = await snap();
  ok('검색하면 걸러진다', sq.rows > 0 && sq.rows < 20, sq.rows);
  await pg.evaluate(() => __T("tdSet('q','')")); await pg.waitForTimeout(400);

  ok('pageerror 없음', errs.length === 0, errs.slice(0,2).join(' | '));
  await b.close(); return out();

  function out(){
    let p = 0; P.forEach(x => { if (x[1]) p++; console.log((x[1]?'  OK  ':'  FAIL') + '  ' + x[0] + (x[1]?'':'   → ' + x[2])); });
    console.log('\n[' + LABEL + '] ' + p + '/' + P.length);
    process.exit(p === P.length ? 0 : 1);
  }
})().catch(e => { console.error('EXC', e); process.exit(2); });
