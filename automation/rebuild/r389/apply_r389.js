// r389 적용기 — (사용자 12-30) 예상납기 5가지 구분: 충해전기 재고 · 물류(물류+조합) · 국내생산 · 일본발주 · 공급불가
//  SMC 품번 상세 재고 칸(Worker v14 /smc/detail)의 [조합가능]·국내생산가능품·공급불가 표시로 나눈다. 아이디별 문구(r388)도 이 5칸으로.
//  상세는 물류로 수량이 안 되는 정품번 줄만 부른다. 서버가 옛 버전이면 예전처럼(여유=물류, 부족·없음=일본발주) 나눈다.
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const repAny=(pairs,label)=>{ for(const [a,b] of pairs){ if(s.split(a).length-1===1){ s=s.replace(a,b); return; } } throw new Error(label+': 0곳'); };
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
// ── 분류
rep(`  function _setaVal(c, r){   // 충해전기 재고로 되면 그 문구, 아니면 SMC(정품번으로 확인된 것만)
    var o=_setaOwn(c), own=o?o.n+o.used:0, q=_setaQty(c); if(own>=q) return _SETA_OWN;
    if(!_setaRow(c) || !r || r.check!=='정품번') return '';
    if(r.stock==='부족' && r.max>0 && own+r.max>=q) return _SETA_TXT['여유'];
    return _SETA_TXT[r.stock]||'';
  }`,
`  // r389: 구분 → own 충해전기 재고 · logi 물류(물류창고·조합) · prod 국내생산 · jp 일본발주 · nosup 공급불가
  var _setaDet={}, _setaDetOld=false, _SETA_CLS={ logi:'3~5일', prod:'2~3주 예상', jp:'2~4주 예상', nosup:'별도 문의' };
  var _SETA_CLSNM={ own:'충해전기 재고', logi:'물류', prod:'국내생산', jp:'일본발주', nosup:'공급불가' };
  function _setaCls(c, r){
    var o=_setaOwn(c), own=o?o.n+o.used:0, q=_setaQty(c); if(own>=q) return 'own';
    if(!_setaRow(c) || !r || r.check!=='정품번' || !r.stock) return '';
    if(r.stock==='여유' || (r.stock==='부족' && r.max>0 && own+r.max>=q)) return 'logi';
    var d=_setaDet[r.pn];
    if(d && d.found){ if(d.combo>0) return 'logi'; if(d.prod) return 'prod'; if(d.nosup) return 'nosup'; return 'jp'; }
    return 'jp';
  }
  function _setaVal(c, r){ var k=_setaCls(c,r); return k==='own'?_SETA_OWN:(k?_SETA_CLS[k]:''); }`,'val');
// ── 상세 조회 (물류로 안 되는 정품번만)
rep(`    try{ await _setaMax(m, list.filter(function(c){ return _qCart.indexOf(c)>=0; })); }catch(_e){}   // 남은 개수를 못 구해도 납기는 채운다
  }`,
`    try{ await _setaMax(m, list.filter(function(c){ return _qCart.indexOf(c)>=0; })); }catch(_e){}   // 남은 개수를 못 구해도 납기는 채운다
    try{ await _setaDetail(m, list); }catch(_e){}   // r389: 상세를 못 받아도 납기는 채운다(일본발주로)
  }
  async function _setaDetail(m, list){
    if(_setaDetOld) return; var now=Date.now(), want={};
    list.forEach(function(c){ if(_qCart.indexOf(c)<0 || !_setaRow(c)) return; var r=_setaRes[_setaKey(c)]; if(!r || r.check!=='정품번' || !r.stock) return;
      var o=_setaOwn(c), own=o?o.n+o.used:0, q=_setaQty(c); if(own>=q || r.stock==='여유' || (r.stock==='부족' && r.max>0 && own+r.max>=q)) return;
      var d=_setaDet[r.pn]; if(!d || now-d.at>_SETA_TTL) want[r.pn]=1; });
    var pns=Object.keys(want);
    for(var i=0;i<pns.length;i+=40){
      var res=await fetch(_mailUrl(m,'/smc/detail'), {method:'POST', headers:{'Content-Type':'application/json','X-Mail-Key':m.key}, body:JSON.stringify({pns:pns.slice(i,i+40)})});
      var j=null; try{ j=await res.json(); }catch(_e){}
      if(res.status===404 || (j&&!j.ok&&/받는 사람이 없습니다|not found/.test(j.error||''))){ _setaDetOld=true; return; }
      if(!j || !j.ok) throw new Error((j&&j.error)||('서버 응답 이상 (HTTP '+res.status+')'));
      j.items.forEach(function(x){ x.at=Date.now(); _setaDet[x.pn]=x; });
    }
  }`,'fetch');
// ── 윗줄 요약: 5가지로
repAny([[`      var alt=[], ok=0, own=0, sh=[], no=0, chk=[], keep=0, cons=[], at=0;`,`      var alt=[], ok=0, own=0, sh=[], no=0, chk=[], keep=0, cons=[], at=0, cnt={logi:0,prod:0,jp:0,nosup:0};   // r389`],
  [`      var ok=0, own=0, sh=[], no=0, chk=[], keep=0, cons=[], at=0;`,`      var alt=[], ok=0, own=0, sh=[], no=0, chk=[], keep=0, cons=[], at=0, cnt={logi:0,prod:0,jp:0,nosup:0};   // r389 (정식: 대체품 찾기 없음 — alt 는 쓰지 않음)`]],'cnt');
repAny([[`        else { if(v===_SETA_TXT['여유']) ok++; else { no++; alt.push(c); } if(v!==(c.eta||'')) keep++; }`,
    `        else { var _k=_setaCls(c,r); if(cnt[_k]!=null) cnt[_k]++; if(_k==='logi') ok++; else { no++; alt.push(c); } if(v!==(c.eta||'')) keep++; }   // r389`],
  [`        else { if(v===_SETA_TXT['여유']) ok++; else no++; if(v!==(c.eta||'')) keep++; }`,`        else { var _k=_setaCls(c,r); if(cnt[_k]!=null) cnt[_k]++; if(_k==='logi') ok++; else { no++; alt.push(c); } if(v!==(c.eta||'')) keep++; }   // r389`]],'cnt2');
rep(`if(ok) p.push('재고 여유 <b>'+ok+'줄</b> ('+_SETA_TXT['여유']+')'); if(no) p.push('재고 부족·없음 <b>'+no+'줄</b> ('+_SETA_TXT['없음']+')');`,
    `['logi','prod','jp','nosup'].forEach(function(k){ if(cnt[k]) p.push(_SETA_CLSNM[k]+' <b>'+cnt[k]+'줄</b> ('+esc(_SETA_CLS[k])+')'); });   // r389`,'sum');
// ── 아이디별 문구 (r388 → 5칸)
rep(`  var _ETA_DEF={ own:'충해전기 재고', ok:'3~5일', short:'2~4주 예상', none:'2~4주 예상' }, _etaMine=null, _etaMineFor='';`,
    `  var _ETA_DEF={ own:'충해전기 재고', logi:'3~5일', prod:'2~3주 예상', jp:'2~4주 예상', nosup:'별도 문의' }, _ETA_KEYS=['own','logi','prod','jp','nosup'], _etaMine=null, _etaMineFor='';   // r389`,'def');
rep(`    var t=function(k){ var v=m&&String(m[k]||'').trim(); return v||_ETA_DEF[k]; };
    var old={own:_SETA_OWN, ok:_SETA_TXT['여유'], short:_SETA_TXT['부족'], none:_SETA_TXT['없음']};
    _SETA_OWN=t('own'); _SETA_TXT['여유']=t('ok'); _SETA_TXT['부족']=t('short'); _SETA_TXT['없음']=t('none');
    // 이미 자동으로 들어간 줄(손으로 안 고친 줄)은 새 문구로
    var map={}; map[old.own]=_SETA_OWN; map[old.ok]=_SETA_TXT['여유'];
    if(old.short===old.none){ if(_SETA_TXT['부족']===_SETA_TXT['없음']) map[old.short]=_SETA_TXT['부족']; } else { map[old.short]=_SETA_TXT['부족']; map[old.none]=_SETA_TXT['없음']; }`,
`    if(m && (m.ok||m.none||m.short) && !(m.logi||m.jp)){ m=Object.assign({}, m); if(m.ok) m.logi=m.ok; if(m.none||m.short) m.jp=m.none||m.short; }   // r388 때 저장한 문구 이어 쓰기
    var t=function(k){ var v=m&&String(m[k]||'').trim(); return v||_ETA_DEF[k]; };
    var old={own:_SETA_OWN, logi:_SETA_CLS.logi, prod:_SETA_CLS.prod, jp:_SETA_CLS.jp, nosup:_SETA_CLS.nosup};
    _SETA_OWN=t('own'); ['logi','prod','jp','nosup'].forEach(function(k){ _SETA_CLS[k]=t(k); });
    _SETA_TXT['여유']=_SETA_CLS.logi; _SETA_TXT['부족']=_SETA_CLS.jp; _SETA_TXT['없음']=_SETA_CLS.jp;   // 대체 제안(_apEtaOf) 등 예전 자리
    // 이미 자동으로 들어간 줄(손으로 안 고친 줄)은 새 문구로
    var map={}; map[old.own]=_SETA_OWN; ['logi','prod','jp','nosup'].forEach(function(k){ if(map[old[k]]==null) map[old[k]]=_SETA_CLS[k]; });`,'use');
rep(`      +row('own','충해전기 재고로 됨','(업무 > 재고 수량으로 다 됨)')
      +row('ok','SMC 재고 여유','(SMC 재고로 수량이 다 됨)')
      +row('short','SMC 재고 부족','(SMC 재고가 수량보다 적음)')
      +row('none','SMC 재고 없음','(SMC 재고 0)')`,
`      +row('own','충해전기 재고','(업무 > 재고 수량으로 다 됨)')
      +row('logi','물류','(SMC 대전 물류창고 재고 또는 조합가능)')
      +row('prod','국내생산','(물류 재고로 안 되고, 국내생산가능품)')
      +row('jp','일본발주','(물류·조합·국내생산 모두 아님 — 별도문의)')
      +row('nosup','공급불가','(SMC가 공급불가로 표시)')`,'rows');
rep(`    var row=function(k,lb,hint){`,`    if(m && (m.ok||m.none||m.short) && !(m.logi||m.jp)){ m=Object.assign({}, m); if(m.ok) m.logi=m.ok; if(m.none||m.short) m.jp=m.none||m.short; }   // r389
    var row=function(k,lb,hint){`,'modal mig');
rep(`  window.qEtaCfgReset=function(){ ['own','ok','short','none'].forEach(`,`  window.qEtaCfgReset=function(){ _ETA_KEYS.forEach(`,'reset');
rep(`    var o={}; ['own','ok','short','none'].forEach(`,`    var o={}; _ETA_KEYS.forEach(`,'save');
fs.writeFileSync(OUT,s); console.log('ok');
