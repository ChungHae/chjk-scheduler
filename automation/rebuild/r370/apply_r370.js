// r370 적용기 — 등록 품번에서 아직 비던 제품 요약 채우기 (r366 위에). 사용: node apply_r370.js <in.html> <out.html>
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(!s.includes('r366: 부속품')) throw new Error('r366 먼저');
if(s.includes('// r370')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
rep(`  function _qsmMk(s, cls){`,`  // r370 등록 품번에서 비던 것
  _QSM_R.push([/^AS-\\d{2}[ADL]$/,'스피드 컨트롤러용 브래킷',''],[/^LQ[1-3]/,'불소수지 피팅','fit'],[/^VO3[01]7/,'3포트 솔레노이드 밸브','sol3'],[/^SZ\\d{4}/,'5포트 솔레노이드 밸브','sol5'],[/^SS-5J/,'솔레노이드 밸브용 매니폴드','mani'],[/^MD?BW/,'에어 실린더','cyl'],[/^KJL\\d/,'미니어처 원터치 피팅','fit'],[/^IR\\d{2}P-/,'정밀 레귤레이터용 부속품','']);
  _QSM_M.CDC=[[/^C(?:DC|DP|[A-F])[\\s-]*(?:\\d?\\s*[¼½¾]|(?:\\d-)?\\d\\/\\d|[1-6](?:\\s*\\d\\/\\d)?)(?:"|″)?\\s*\\((?:SUS|AL|PP)\\)$|^CAMLOCK|^캠록/,'캠록 커플러','cam']].concat(_QSM_M.CDC,[[/^JKB[\\s-]*(?:\\d|[소중대])|^HBM[\\s-]*(?:N\\s*)?[소중대]/,'호스 밴드','band'],[/^자바라/,'쿨런트 호스','cooll']]);
  _QSM_M.NITTA=_QSM_M.NITTA.concat([[/^(?:SA|SO|SC)-[A-Z]{1,3}\\d?-?\\d/,'유압 호스용 피팅 (수나사)','hfit'],[/^(?:SE|SF|SK)-[A-Z]{1,3}\\d?-?\\d/,'유압 호스용 피팅 (유니온 너트)','hfit'],[/^(?:007|010|020|025|030|045|060|064|069|090|110|130|145|150|190)-\\d{1,2}(?:-\\d|\\s|$)/,'유압 배관용 어댑터','hadp'],[/^[BS][VOP]H[NC][A-Z]*-?\\d/,'커플러 (H 시리즈)','coup']]);
  function _qsmMk(s, cls){`);
rep(`var pre='', m=s.match(/^(25A|1[0-3]|2[0-2])-(?=[A-Z])/); if(m){ s=s.slice(m[0].length); pre=(m[1]==='25A')?`,`var pre='', m=s.match(/^(25A?|1[0-3]|2[0-2]|30)-(?=[A-Z])/); if(m){ s=s.slice(m[0].length); pre=(m[1]==='25')?'':(m[1]==='30')?'UL 규격 대응 ':(m[1]==='25A')?`);
fs.writeFileSync(OUT,s); console.log('ok', s.length);
