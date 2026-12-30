// r390 적용기 — (사용자 12-30) "애매하면 안 보여주는 게 낫다": 예상납기는 SMC 대전 물류창고 재고로 수량이 되는 줄만 채운다.
//  충해전기 재고·국내생산·공급불가·일본발주 문구는 넣지 않는다(빈칸). 상세 재고(/smc/detail)는 부르지 않는다.
//  충해전기 재고 수량 표시와 [빼기]는 그대로 둔다(납기 문구로만 안 쓴다). 아이디별 문구 창은 '물류' 한 칸.
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
rep(`  function _setaCls(c, r){
    var o=_setaOwn(c), own=o?o.n+o.used:0, q=_setaQty(c); if(own>=q) return 'own';
    if(!_setaRow(c) || !r || r.check!=='정품번' || !r.stock) return '';
    if(r.stock==='여유' || (r.stock==='부족' && r.max>0 && own+r.max>=q)) return 'logi';
    var d=_setaDet[r.pn];
    if(d && d.found){ if(d.combo>0) return 'logi'; if(d.prod) return 'prod'; if(d.nosup) return 'nosup'; return 'jp'; }
    return 'jp';
  }`,
`  function _setaCls(c, r){   // r390: 물류 재고로 수량이 되는 줄만
    if(!_setaRow(c) || !r || r.check!=='정품번') return '';
    return r.stock==='여유' ? 'logi' : '';
  }`,'cls');
rep(`    try{ await _setaDetail(m, list); }catch(_e){}   // r389: 상세를 못 받아도 납기는 채운다(일본발주로)\n`,'','detail call');
// 윗줄 요약: 충해전기 재고 줄 따로 세지 않음, 물류 재고 없는 정품번은 '납기 비움'으로
rep(`        if(_setaOwn(c) && _setaVal(c,_setaRes[_setaKey(c)])===_SETA_OWN){ own++; if(c.eta!==_SETA_OWN) keep++; return; }\n`,'','own count');
rep(`        if(!v){ if(!smc) return; chk.push(`,`        if(!v && r.check==='정품번' && r.stock){ nolog++; alt.push(c); }   // r390: 물류 재고로 안 되는 줄 — 납기 비움
        else if(!v){ if(!smc) return; chk.push(`,'nolog');
rep(`cnt={logi:0,prod:0,jp:0,nosup:0};   // r389`,`cnt={logi:0,prod:0,jp:0,nosup:0}, nolog=0;   // r389 · r390`,'nolog var');
rep(`['logi','prod','jp','nosup'].forEach(function(k){ if(cnt[k]) p.push(_SETA_CLSNM[k]+' <b>'+cnt[k]+'줄</b> ('+esc(_SETA_CLS[k])+')'); });   // r389`,
    `if(cnt.logi) p.push('물류 재고 <b>'+cnt.logi+'줄</b> ('+esc(_SETA_CLS.logi)+')'); if(nolog) p.push('물류 재고 부족·없음 <b>'+nolog+'줄</b> (납기 비움)');   // r390`,'sum');
// 아이디별 문구: 물류 한 칸
rep(`      +row('own','충해전기 재고','(업무 > 재고 수량으로 다 됨)')
      +row('logi','물류','(SMC 대전 물류창고 재고 또는 조합가능)')
      +row('prod','국내생산','(물류 재고로 안 되고, 국내생산가능품)')
      +row('jp','일본발주','(물류·조합·국내생산 모두 아님 — 별도문의)')
      +row('nosup','공급불가','(SMC가 공급불가로 표시)')`,
`      +row('logi','물류 재고 있음','(SMC 대전 물류창고 재고로 수량이 다 됨)')
      +'<div style="font-size:11.5px;color:#6b7280">물류 재고가 모자라거나 없는 줄은 예상납기를 비워 둡니다.</div>'`,'rows');
rep(`_ETA_KEYS=['own','logi','prod','jp','nosup']`,`_ETA_KEYS=['logi']`,'keys');
fs.writeFileSync(OUT,s); console.log('ok');
