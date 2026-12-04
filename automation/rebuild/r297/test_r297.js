// r297 테스트 — 미수현황 나열 차례·쪽 번호 · 업체동향을 미수현황 디자인으로
//  사용:  node test_r297.js <index.html(__T 주입본)> [라벨]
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
    __T("_fxNotes=function(){return [];}; _fxExclList=function(){return [];}; _fxDupActive=function(){return [];}; _fxNameMismatch=function(){return [];};");
    __T("_tdLoadNews=function(){ _td.news={}; return Promise.resolve(); }; _td.news={};");
    __T("_coMap=function(){ return {'가나전기 1':{who:'김재성'}}; }; _fxClientVbiz=function(){ return ''; };");
    __T("fxSalesInv=[{date:'2026-11-01',total:1000}]; fxDeposits=[{date:'2026-11-01',amt:1000}];");
    __T("switchPage('fx')");
  });
  await pg.waitForTimeout(900);
  await pg.evaluate(() => { __T("_fxArPage=1; _fxRenderArBody()"); });
  await pg.waitForTimeout(400);

  const hasCmp = await pg.evaluate(() => { try { return typeof __T("_fxArCmp") === 'function'; } catch(e){ return false; } });
  if (!hasCmp) {
    ['나열 차례','쪽 번호','동향 디자인'].forEach(n => ok('r297 기능 없음 — ' + n, false));
    ok('pageerror 없음', errs.length === 0, errs.slice(0,2).join(' | '));
    await b.close(); return out();
  }

  // ── ① 미수현황 나열 차례 ──
  const rd = await pg.evaluate(() => {
    var trs = [].slice.call(document.querySelectorAll('#fxArList tbody tr'));
    return trs.map(function(tr){ var t = tr.children[0] ? tr.children[0].innerText.trim() : '';
      var bal = tr.children[3] ? Number(String(tr.children[3].innerText).replace(/[^0-9]/g,'')) : -1;
      return { st:t, bal:bal }; }).filter(function(x){ return x.st; });
  });
  const ORD = { '장기미수':0, '미수':1, '진행':2, '완납':3 };
  ok('첫 쪽에 줄이 있다', rd.length > 0, rd.length);
  ok('상태 차례가 장기미수 → 미수 → 진행 → 완납',
     rd.every(function(x,i){ return i===0 || ORD[rd[i-1].st] <= ORD[x.st]; }),
     rd.slice(0,6).map(x=>x.st).join(' > '));
  ok('첫 줄이 장기미수', rd[0] && rd[0].st === '장기미수', rd[0] && rd[0].st);
  ok('같은 상태 안에서는 미수 잔액 큰 순',
     rd.every(function(x,i){ return i===0 || rd[i-1].st !== x.st || rd[i-1].bal >= x.bal; }),
     JSON.stringify(rd.slice(0,5)));
  const cmp = await pg.evaluate(() => {
    var A={status:'미수',bal:10,over:1,name:'가'}, B={status:'장기미수',bal:1,over:1,name:'나'},
        C={status:'미수',bal:50,over:1,name:'다'}, D={status:'완납',bal:0,over:0,name:'라'}, E={status:'진행',bal:9,over:0,name:'마'};
    var f=__T("_fxArCmp");
    return { ab:f(A,B)>0, ac:f(A,C)>0, de:f(D,E)>0, ee:f(E,A)>0 };
  });
  ok('장기미수가 미수보다 앞', cmp.ab);
  ok('같은 미수면 잔액 큰 쪽이 앞', cmp.ac);
  ok('완납이 진행보다 뒤', cmp.de);
  ok('진행이 미수보다 뒤', cmp.ee);

  // ── ② 쪽 번호 ──
  const pgr = await pg.evaluate(() => {
    var host=document.getElementById('fxArList'); if(!host) return null;
    var bar=host.querySelector('div[style*="border-top"]');
    var all=[].slice.call(host.querySelectorAll('button,span')).map(function(e){ return e.textContent.trim(); });
    var nums=[].slice.call(host.querySelectorAll('button')).map(function(e){ return e.textContent.trim(); }).filter(function(t){ return /^[0-9]+$/.test(t); });
    var cur=[].slice.call(host.querySelectorAll('span')).filter(function(e){ return /^[0-9]+$/.test(e.textContent.trim()) && /#1B3A6B/i.test(e.getAttribute('style')||''); }).map(function(e){ return e.textContent.trim(); });
    return { nums:nums, cur:cur, hasFirst:all.indexOf('처음')>=0, hasLast:all.indexOf('끝')>=0,
             hasPrev:all.indexOf('이전')>=0, hasNext:all.indexOf('다음')>=0, txt:(bar?bar.innerText:'').replace(/\s+/g,' ') };
  });
  ok('쪽 이동 줄에 [처음]·[이전]·[다음]·[끝] 이 있다', pgr && pgr.hasFirst && pgr.hasPrev && pgr.hasNext && pgr.hasLast, JSON.stringify(pgr));
  ok('가운데 쪽으로 가는 번호 단추가 있다', pgr && pgr.nums.length >= 1, JSON.stringify(pgr && pgr.nums));
  ok('지금 쪽은 단추가 아니라 남색 칸', pgr && pgr.cur.length === 1 && pgr.cur[0] === '1', JSON.stringify(pgr && pgr.cur));
  ok('70곳 · 한 쪽 20건이면 4쪽', /1 \/ 4 쪽/.test(pgr.txt), pgr.txt.slice(0,80));
  ok('옛 « » 기호가 없다', pgr.txt.indexOf('«') < 0 && pgr.txt.indexOf('»') < 0, pgr.txt.slice(0,60));
  const win = await pg.evaluate(() => __T("_FX_AR_PNUM"));
  ok('번호는 한 번에 10개까지', win === 10, win);
  // 번호를 눌러 가운데 쪽으로 바로 간다
  const mid = await pg.evaluate(() => { __T("fxArPageGo(3)"); var host=document.getElementById('fxArList');
    return (host.querySelector('div[style*="border-top"]')||{innerText:''}).innerText.replace(/\s+/g,' '); });
  ok('번호를 누르면 그 쪽으로 바로 간다', /3 \/ 4 쪽/.test(mid), mid.slice(0,60));
  // 쪽이 많을 때 창이 10개로 제한되고 보고 있는 쪽이 가운데
  const many = await pg.evaluate(() => {
    var h=__T("_fxArPagerHtml(2000, 20, 50)");
    var d=document.createElement('div'); d.innerHTML=h;
    var nums=[].slice.call(d.querySelectorAll('button')).map(function(e){ return e.textContent.trim(); }).filter(function(t){ return /^[0-9]+$/.test(t); });
    var cur=[].slice.call(d.querySelectorAll('span')).filter(function(e){
      return /^[0-9]+$/.test(e.textContent.trim()) && /background:#1B3A6B/i.test(e.getAttribute('style')||''); })
      .map(function(e){ return e.textContent.trim(); });
    var all=nums.concat(cur).map(Number).sort(function(a,b){ return a-b; });
    return { n:all.length, first:all[0], last:all[all.length-1], cur:cur[0] };
  });
  ok('쪽이 많아도 번호는 10개', many.n === 10, JSON.stringify(many));
  ok('보고 있는 쪽이 번호 창 가운데쯤', Number(many.first) <= 50 && Number(many.last) >= 50 && many.cur === '50', JSON.stringify(many));

  // ── ③④ 업체동향 ──
  await pg.evaluate(() => __T("switchPage('trend')"));
  await pg.waitForTimeout(900);
  await pg.evaluate(() => { try{ __T("renderTrendPage()"); }catch(e){} });
  await pg.waitForTimeout(500);
  const td = await pg.evaluate(() => {
    var p=document.getElementById('pageTrend');
    var wrap=p.querySelector('.td-wrap'), tbl=p.querySelector('table.td-tbl');
    var ths=[].slice.call(p.querySelectorAll('table.td-tbl thead th'));
    var btns=[].slice.call(p.querySelectorAll('.td-tb button'));
    var inp=p.querySelector('#tdQ');
    var chips=[].slice.call(p.querySelectorAll('.td-tb ~ div span')).slice(0,3);
    var pw=p.getBoundingClientRect().width, ww=wrap?wrap.getBoundingClientRect().width:0;
    var round=[].slice.call(p.querySelectorAll('*')).filter(function(e){
      var r=getComputedStyle(e).borderRadius||''; return /\d/.test(r) && !/^0/.test(r) && e.className!=='qic';
    }).length;
    return { hasWrap:!!wrap, hasTbl:!!tbl,
      thAlign: ths.map(function(e){ return getComputedStyle(e).textAlign; }),
      thText: ths.map(function(e){ return e.textContent.trim(); }),
      btnRadius: btns.map(function(e){ return getComputedStyle(e).borderTopLeftRadius; }),
      inpRadius: inp?getComputedStyle(inp).borderTopLeftRadius:'?',
      wrapWider: ww >= pw,   // 좌우 음수 여백으로 화면 끝까지
      pw: Math.round(pw), ww: Math.round(ww), round: round,
      label: (p.querySelector('.td-lb')||{textContent:''}).textContent.trim(),
      rows: p.querySelectorAll('table.td-tbl tbody tr.td-row').length };
  });
  ok('동향 표가 미수현황과 같은 틀(td-wrap)', td.hasWrap && td.hasTbl, JSON.stringify([td.hasWrap, td.hasTbl]));
  ok('가로가 화면 전체(좌우 여백 밖까지)', td.wrapWider, td.pw + ' → ' + td.ww);
  ok('옛 max-width:1320px 틀이 없다', await pg.evaluate(() => document.getElementById('pageTrend').innerHTML.indexOf('max-width:1320px') < 0));
  ok('표 제목이 모두 가운데 정렬', td.thAlign.length === 10 && td.thAlign.every(function(a){ return a === 'center'; }), JSON.stringify(td.thAlign));
  ok('표 제목이 미수현황과 같은 열 구성', td.thText.join('|') === '상태|거래처|신호|최근 3개월 매출|작년 대비|미수|기일 경과|마지막 입금|담당|소식', td.thText.join('|'));
  ok('툴바 단추가 각지다(모서리 0)', td.btnRadius.length > 0 && td.btnRadius.every(function(r){ return r === '0px'; }), JSON.stringify(td.btnRadius.slice(0,4)));
  ok('검색칸도 각지다', td.inpRadius === '0px', td.inpRadius);
  ok('둥근 모서리가 남아 있지 않다', td.round === 0, td.round);
  // r302: 이름이 [업체동향] 으로 바뀌었다(띄어쓰기 없이)
  ok('툴바에 화면 이름 [업체동향]', td.label === '업체동향', td.label);
  ok('줄이 그려진다', td.rows > 0, td.rows);
  const chip = await pg.evaluate(() => {
    var p=document.getElementById('pageTrend');
    var e=[].slice.call(p.querySelectorAll('span')).filter(function(x){ return /최근 3개월 매출/.test(x.textContent) && /EAF1FB|rgb\(234, 241, 251\)/i.test(getComputedStyle(x).backgroundColor+ (x.getAttribute('style')||'')); })[0];
    return { has:!!e, r: e?getComputedStyle(e).borderTopLeftRadius:'?' };
  });
  ok('요약이 미수현황과 같은 칩', chip.has, JSON.stringify(chip));
  ok('그 칩도 각지다', chip.has && chip.r === '0px', chip.r);
  const st = await pg.evaluate(() => {
    var e=document.querySelector('#pageTrend table.td-tbl tbody tr.td-row td span');
    return e ? { t:e.textContent.trim(), r:getComputedStyle(e).borderTopLeftRadius, bw:getComputedStyle(e).borderTopWidth } : null;
  });
  ok('상태 배지가 미수현황처럼 각진 테두리', st && st.r === '0px' && st.bw === '1px', JSON.stringify(st));
  // 펼침
  const det = await pg.evaluate(() => {
    // r299: 쪽 넘김이 생겨 _tdAll()[0] 이 첫 쪽에 없을 수 있다 — 지금 그려진 첫 줄을 펼친다
    var tr=document.querySelector('#pageTrend table.td-tbl tbody tr.td-row');
    var m=/tdOpen\('([^']+)'\)/.exec(tr?tr.getAttribute('onclick'):'');
    var k=m?m[1]:__T("_tdAll()")[0].key;
    __T("_td.open=" + JSON.stringify(k) + "; renderTrendPage()");
    var d=document.querySelector('#pageTrend table.td-tbl tbody tr td[colspan="10"]');
    var inp=d?d.querySelector('#tdNewsText'):null;
    return { has:!!d, r: inp?getComputedStyle(inp).borderTopLeftRadius:'?' };
  });
  ok('줄을 펼치면 자세히가 나온다', det.has, JSON.stringify(det));
  ok('펼친 칸의 입력칸도 각지다', det.r === '0px', det.r);

  ok('pageerror 없음', errs.length === 0, errs.slice(0,2).join(' | '));
  await b.close(); return out();

  function out(){
    let p = 0; P.forEach(x => { if (x[1]) p++; console.log((x[1]?'  OK  ':'  FAIL') + '  ' + x[0] + (x[1]?'':'   → ' + x[2])); });
    console.log('\n[' + LABEL + '] ' + p + '/' + P.length);
    process.exit(p === P.length ? 0 : 1);
  }
})().catch(e => { console.error('EXC', e); process.exit(2); });
