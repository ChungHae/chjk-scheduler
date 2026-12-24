// r337 테스트 — 연차 수정 모드 · 막대/현황 칩 클릭 · 삭제
const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
(async()=>{ const F=path.resolve(process.argv[2]); const src=fs.readFileSync(F,'utf8').replace('  function _vacUnlimited(id){','window.__T=function(c){return eval(c);}; function _vacUnlimited(id){');
 const tmp=path.join(path.dirname(F),'_h_r337.html'); fs.writeFileSync(tmp,src);
 const b=await chromium.launch(); const pg=await (await b.newContext({viewport:{width:1500,height:900},timezoneId:'Asia/Seoul'})).newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('dialog',d=>d.dismiss());
 await pg.route(/^https?:\/\//, r=>r.abort()); await pg.goto('file://'+tmp); await pg.waitForTimeout(2500);
 const r=await pg.evaluate(async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)); const res=[]; const ok=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
  document.getElementById('authGate').style.display='none';
  __T(`members.length=0; members.push({id:'m1',name:'김소준',branch:'서울',hireDate:'2020-01-01'}); members.push({id:'m2',name:'박철수',branch:'서울',hireDate:'2020-01-01'}); myMemberId='m1'; _authUser={id:'sojun',name:'김소준',role:'user'};`);
  const E=k=>__T("JSON.stringify((entries['"+k+"']||{}).vacation||null)");
  const closeInfo=()=>{ const o=document.getElementById('infoOverlay'); if(o) o.style.display='none'; };
  document.querySelector('#tabSchedule').click(); await W(150); document.querySelector('.sub-tab[data-page="personal"]').click(); await W(300);
  const r0=__T('calcVacationRemain("m1")');
  openVacationModal(); document.getElementById('vacStart').value='2026-12-28'; document.getElementById('vacEnd').value='2026-12-30'; previewVacation(); applyVacationRange(); closeInfo(); await W(100);
  const r1=__T('calcVacationRemain("m1")'); ok('등록 3일', r0-r1===3, r0+'→'+r1);
  __T('renderPersonalPage()'); await W(200);
  // 막대 전체 클릭
  const bar=[...document.querySelectorAll('#personalWeekView div[onclick*="openVacationEdit"]')]; ok('본인 막대 전체 클릭 가능', bar.length>=3, bar.length);
  bar[0].click(); await W(100); const ov=document.getElementById('vacEditOverlay'); ok('막대 누르면 수정/삭제 창', ov && ov.style.display==='flex');
  // 수정: 28~30 → 29~31 (3일) 
  [...ov.querySelectorAll('button')].find(x=>x.textContent.trim()==='수정').click(); await W(100);
  ok('수정 창 제목', document.getElementById('vacModalTitle').textContent==='연차 수정' && document.getElementById('vacModalOk').textContent==='수정 저장');
  ok('기존 기간 채워짐', document.getElementById('vacStart').value==='2026-12-28' && document.getElementById('vacEnd').value==='2026-12-30', document.getElementById('vacStart').value+'~'+document.getElementById('vacEnd').value);
  document.getElementById('vacStart').value='2026-12-29'; document.getElementById('vacEnd').value='2026-12-31'; previewVacation(); applyVacationRange(); await W(100);
  ok('수정 후 28일 없어짐', E('m1_2026-12-28')==='null');
  ok('수정 후 31일 생김', E('m1_2026-12-31')!=='null');
  ok('잔여 그대로 3일 차감', r0-__T('calcVacationRemain("m1")')===3, String(__T('calcVacationRemain("m1")')));
  const it=document.getElementById('infoOverlay').innerText; ok('완료 안내 문구', /연차 수정 완료/.test(it), it.replace(/\s+/g,' ').slice(0,60)); closeInfo();
  // 잔여 부족으로 실패하면 원래대로
  __T("var _bk=window.calcVacationAllocForYear;");
  openVacationEdit('m1','2026-12-29'); await W(50); editVacationDay('m1','2026-12-29'); await W(50);
  document.getElementById('vacStart').value=''; document.getElementById('vacEnd').value=''; applyVacationRange(); closeInfo(); await W(50);
  ok('날짜 비우면 저장 안 되고 원래대로', E('m1_2026-12-29')!=='null' && E('m1_2026-12-31')!=='null');
  document.getElementById('vacationModal').style.display='none';
  // 새로 등록 창은 다시 '연차 등록'
  openVacationModal(); ok('새 등록은 등록 모드', document.getElementById('vacModalTitle').textContent==='연차 등록' && !__vacEditing()); document.getElementById('vacationModal').style.display='none';
  // 연차 현황 칩 클릭 → 삭제
  openVacAdmin(); await W(100); const chip=[...document.querySelectorAll('#vacAdminOverlay span[onclick*="openVacationEdit"]')]; ok('현황 칩 클릭 가능', chip.length===3, chip.length);
  chip[0].click(); await W(100); ok('칩 누르면 수정/삭제 창', document.getElementById('vacEditOverlay').style.display==='flex');
  [...document.getElementById('vacEditOverlay').querySelectorAll('button')].find(x=>/전체 삭제/.test(x.textContent)).click(); await W(150);
  const del=[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&x.textContent.trim()==='전체 삭제').pop(); if(del) del.click(); await W(150);
  ok('전체 삭제', ['29','30','31'].every(d=>E('m1_2026-12-'+d)==='null'));
  ok('삭제 후 잔여 복구', __T('calcVacationRemain("m1")')===r0);
  // 남의 연차는 일반 직원이 못 누름
  __T("entries['m2_2026-12-29']={status:'휴가',vacation:{type:'연차',timeFrom:'09:00',timeTo:'18:00',dayVal:1}}; renderPersonalPage();"); await W(150);
  ok('남의 막대는 클릭 안 됨', ![...document.querySelectorAll('#personalWeekView div[onclick*="openVacationEdit"]')].length);
  return res; });
 r.forEach(x=>console.log(x)); if(errs.length) console.log('ERR',errs.slice(0,3).join(' | '));
 const fail=r.filter(x=>x.startsWith('FAIL')).length+(errs.length?1:0); console.log((fail?'FAILED ':'ALL PASS ')+(r.length-fail)+'/'+r.length); fs.unlinkSync(tmp); await b.close(); process.exit(fail?1:0); })();
