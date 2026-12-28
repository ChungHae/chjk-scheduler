// r346 적용기 — (사용자 12-28) 매입처 카드의 전화번호·메일 주소를 눌러도 다른 화면으로 넘어가지 않고 요약 팝업
const fs=require('fs'); const [,,IN,OUT]=process.argv; let s=fs.readFileSync(IN,'utf8');
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,70)); s=s.replace(a,b); }
if(s.includes('r346: 카드 안 링크도 팝업')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
rep(`window.pvCardClick=function(ev, vid){ var t=ev&&ev.target; if(t&&t.closest&&t.closest('a,button,input,label')) return;`,
`window.pvCardClick=function(ev, vid){ var t=ev&&ev.target; if(t&&t.closest&&t.closest('button,input,label')) return; if(t&&t.closest&&t.closest('a')&&ev.preventDefault) ev.preventDefault();   /* r346: 카드 안 링크도 팝업 */`);
rep(`window.pvMailOpen=function(ev, vid, email){ try{ ev.preventDefault(); ev.stopPropagation(); }catch(_e){}`, `window.pvMailOpen=function(ev, vid, email){ try{ ev.preventDefault(); ev.stopPropagation(); }catch(_e){} var _tg=ev&&ev.target; if(_tg&&_tg.closest&&_tg.closest('.pv-card')){ pvInfoOpen(vid); return; }   /* r346: 카드의 메일 주소 → 요약 팝업 */`);
fs.writeFileSync(OUT,s); console.log('ok');
