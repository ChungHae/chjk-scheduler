// r350 적용기 — (사용자 12-28) 견적의 'SMC 확인' 탭 삭제. 저장 시 대기열 쌓기 · 메인 배너도 끔 (기존 자료는 지우지 않음)
const fs=require('fs'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r350: SMC 확인 탭 삭제')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
rep(`  <button id="qSubTabSmc" class="file-grp-tab" onclick="qSetSubTab('smc')">SMC 확인</button>\n`, `  <!-- r350: SMC 확인 탭 삭제 -->\n`);
rep(`window.qSetSubTab = function(which){ var tabs=`, `window.qSetSubTab = function(which){ if(which==='smc') which='quote'; var tabs=`);
rep(`    try{ await _smcCollectFromCart(); }catch(_se){}   // r181: 가격표에 없는 규격+E가 → SMC 확인 대기열`, `    // r350: SMC 확인 대기열 쌓기 끔 (탭 삭제)`);
rep(`  function _mmSmcBanner(){\n`, `  function _mmSmcBanner(){ return '';   // r350: SMC 확인 탭 삭제로 배너도 끔\n`);
rep(`\\n- 가격표에 없는 SMC 품번은 "SMC 확인" 대기열에 올라가고, 확인되면 가격표에 반영됩니다.`, ``);
fs.writeFileSync(OUT,s); console.log('ok');
