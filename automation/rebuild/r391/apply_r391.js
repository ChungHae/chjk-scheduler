// r391 적용기 — (사용자 12-30) 예상납기 기본 문구 '물류재고有' (아이디별로 바꿀 수 있음), 설정 창의 설명 '(SMC 대전 물류창고 재고로 수량이 다 됨)' 삭제.
const fs=require('fs'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
const rep=(a,b,label)=>{ const c=s.split(a).length-1; if(c!==1) throw new Error(label+': '+c+'곳'); s=s.replace(a,b); };
rep(`var _SETA_TXT={ '여유':'3~5일',`,`var _SETA_TXT={ '여유':'물류재고有',`,'txt');
rep(`own:'충해전기 재고', logi:'3~5일',`,`own:'충해전기 재고', logi:'물류재고有',`,'def');
rep(`_SETA_CLS={ logi:'3~5일',`,`_SETA_CLS={ logi:'물류재고有',`,'cls');
rep(`row('logi','물류 재고 있음','(SMC 대전 물류창고 재고로 수량이 다 됨)')`,`row('logi','물류 재고 있음','')`,'hint');
rep(`data-tip="예상납기 자동 문구 설정 (내 아이디)"`,`data-tip="예상납기 자동 문구 설정"`,'tip');
fs.writeFileSync(OUT,s); console.log('ok');
