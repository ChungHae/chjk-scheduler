// r388 적용기 — (사용자 12-30) 예상납기 자동 문구를 아이디별로 정하는 [납기 문구] 버튼 (견적 도구줄 + 왼쪽)
//  구분 4가지: 충해전기 재고로 됨 / SMC 재고 여유 / SMC 재고 부족 / SMC 재고 없음. 비우면 기본 문구.
//  저장: Firebase `${_FB_PATH}_etaTxt/<아이디>` — 어느 PC에서 들어와도 같은 문구.
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
// 버튼
rep(`      <button class="qic" id="qAddBtn"`,
`      <button class="qic" id="qEtaCfgBtn" onclick="qEtaCfgOpen()" data-tip="예상납기 자동 문구 설정 (내 아이디)" aria-label="예상납기 자동 문구 설정" style="border-color:#1B3A6B;color:#1B3A6B"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18M8 14h5M8 17h8"/></svg></button>   <!-- r388 -->
      <button class="qic" id="qAddBtn"`,'btn');
// 기본 문구 보관 + 내 문구 불러오기/적용
rep(`  var _SETA_OWN='충해전기 재고', _setaSeen={}, _setaRows=new WeakSet();`,
`  var _SETA_OWN='충해전기 재고', _setaSeen={}, _setaRows=new WeakSet();
  // r388: 아이디별 예상납기 문구 — 비운 칸은 기본 문구
  var _ETA_DEF={ own:'충해전기 재고', ok:'3~5일', short:'2~4주 예상', none:'2~4주 예상' }, _etaMine=null, _etaMineFor='';
  function _etaUid(){ return String((_authUser&&_authUser.id)||'').replace(/[.#$\\[\\]\\/]/g,'_'); }
  function _etaUrl(){ return _fbDbUrl+'/'+_FB_PATH+'_etaTxt/'+encodeURIComponent(_etaUid())+'.json'; }
  function _etaUse(m){
    var t=function(k){ var v=m&&String(m[k]||'').trim(); return v||_ETA_DEF[k]; };
    var old={own:_SETA_OWN, ok:_SETA_TXT['여유'], short:_SETA_TXT['부족'], none:_SETA_TXT['없음']};
    _SETA_OWN=t('own'); _SETA_TXT['여유']=t('ok'); _SETA_TXT['부족']=t('short'); _SETA_TXT['없음']=t('none');
    // 이미 자동으로 들어간 줄(손으로 안 고친 줄)은 새 문구로
    var map={}; map[old.own]=_SETA_OWN; map[old.ok]=_SETA_TXT['여유'];
    if(old.short===old.none){ if(_SETA_TXT['부족']===_SETA_TXT['없음']) map[old.short]=_SETA_TXT['부족']; } else { map[old.short]=_SETA_TXT['부족']; map[old.none]=_SETA_TXT['없음']; }
    var n=0; (_qCart||[]).forEach(function(c){ if(c && _setaAuto(c) && map[c.eta]!=null && map[c.eta]!==c.eta){ var r=_setaRes[_setaKey(c)]; var v=(r||_setaOwn(c))?_setaVal(c,r):map[c.eta]; if(v){ c.eta=v; c.smcEta=v; n++; } } });
    if(n){ try{ _qCartSave(); renderQCart(); }catch(_e){} }
  }
  async function _etaLoadMine(force){
    var u=_etaUid(); if(!u || !_fbDbUrl) return; if(!force && _etaMineFor===u) return;
    _etaMineFor=u; try{ var r=await _fbFetch(_etaUrl()); _etaMine=(r&&r.ok)?(await r.json()):null; }catch(_e){ _etaMine=null; }
    _etaUse(_etaMine);
  }
  window.qEtaCfgOpen=async function(){
    if(!_etaUid()){ showInfoModal('예상납기 문구','로그인한 뒤에 쓸 수 있습니다.'); return; }
    await _etaLoadMine(true); var m=_etaMine||{};
    var I='width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #d6e0ec;border-radius:0;font-size:13px;font-family:inherit';
    var row=function(k,lb,hint){ return '<div><div style="font-size:12px;font-weight:700;color:#14305c;margin-bottom:4px">'+lb+' <span style="font-weight:400;color:#9ca3af">'+hint+'</span></div><input id="etaCfg_'+k+'" value="'+esc(String(m[k]||'')).replace(/"/g,'&quot;')+'" placeholder="'+esc(_ETA_DEF[k])+'" maxlength="40" autocomplete="off" style="'+I+'"></div>'; };
    _mailOverlay('etaCfgOverlay',
      '<div style="padding:14px 20px;border-bottom:2px solid #1B3A6B;display:flex;justify-content:space-between;align-items:center"><span style="font-size:16px;font-weight:700;color:#1B3A6B">예상납기 자동 문구 <span style="font-size:12px;font-weight:400;color:#6b7280">· '+esc((_authUser&&(_authUser.name||_authUser.id))||'')+' 아이디</span></span><button class="btn" onclick="document.getElementById(\\'etaCfgOverlay\\').style.display=\\'none\\'">닫기</button></div>'
      +'<div style="padding:16px 20px;display:flex;flex-direction:column;gap:12px">'
      +'<div style="background:#f4f8fe;border:1px solid #d6e0ec;padding:10px 13px;font-size:11.5px;color:#374151;line-height:1.8">[조회]를 누르면 아래 구분대로 예상납기 칸에 문구가 들어갑니다. <b>내 아이디에만</b> 적용되고, 비워 두면 회색 기본 문구를 씁니다.</div>'
      +row('own','충해전기 재고로 됨','(업무 > 재고 수량으로 다 됨)')
      +row('ok','SMC 재고 여유','(SMC 재고로 수량이 다 됨)')
      +row('short','SMC 재고 부족','(SMC 재고가 수량보다 적음)')
      +row('none','SMC 재고 없음','(SMC 재고 0)')
      +'<div style="display:flex;justify-content:space-between;gap:8px;margin-top:4px"><button class="btn" onclick="qEtaCfgReset()">기본 문구로</button><button class="btn btn-primary" onclick="qEtaCfgSave()">저장</button></div>'
      +'</div>', 460);
  };
  window.qEtaCfgReset=function(){ ['own','ok','short','none'].forEach(function(k){ var e=document.getElementById('etaCfg_'+k); if(e) e.value=''; }); };
  window.qEtaCfgSave=async function(){
    var o={}; ['own','ok','short','none'].forEach(function(k){ var e=document.getElementById('etaCfg_'+k); var v=e?String(e.value||'').trim():''; if(v) o[k]=v; });
    try{ await _fbPutOk(_etaUrl(), Object.keys(o).length?o:null, '예상납기 문구'); }catch(e){ showInfoModal('예상납기 문구', String(e&&e.message||e)); return; }
    _etaMine=Object.keys(o).length?o:null; _etaUse(_etaMine);
    var ov=document.getElementById('etaCfgOverlay'); if(ov) ov.style.display='none';
  };`,'core');
// 견적 화면을 열 때 내 문구 불러오기
rep(`    _qClearIfEmpty();   // 견적번호만 있고 목록이 비었으면 초기화 (새로고침·재진입)`,
    `    _qClearIfEmpty();   // 견적번호만 있고 목록이 비었으면 초기화 (새로고침·재진입)\n    try{ _etaLoadMine(); }catch(_e){}   // r388`,'hook');
fs.writeFileSync(OUT,s); console.log('ok');
