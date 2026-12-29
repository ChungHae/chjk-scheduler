// r358 적용기 — HTML 견적서에 품번별 제품 요약, 열리지 않던 SMC 카탈로그 링크 교체. 사용: node apply_r358.js <in.html> <out.html>
const fs=require('fs'),path=require('path'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('r358: HTML 견적서')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
const R=require('./smc_rules'),U=require('./use'),q=x=>"'"+x+"'";
const rules='[\n'+R.map(r=>'    ['+r[0]+(r[1]?','+q(r[1])+','+q(r[2]):'')+']').join(',\n')+'\n  ]';
const use='{\n'+Object.keys(U).map(k=>'    '+k+':'+q(U[k])).join(',\n')+'\n  }';
const mod=fs.readFileSync(path.join(__dirname,'r358_module.js'),'utf8').replace('/*RULES*/',()=>rules).replace('/*USE*/',()=>use);
rep(`  async function _qBuildQuoteHtml(){`, mod+`  async function _qBuildQuoteHtml(){`);
rep(`(c.name?'<div class="nm">'+esc(c.name)+'</div>':'')+(cx?`, `(c.name?'<div class="nm">'+esc(c.name)+'</div>':'')+_qsmHtml(c, mk)+(cx?`);
rep(`+'.thumb:empty{display:none}`, `+'.pn .ds{font-size:11.5px;color:#475569;margin-top:2px;max-width:300px;line-height:1.45;word-break:keep-all}.pn .ds b{font-family:inherit;font-size:11.5px;letter-spacing:0;color:#1B3A6B}'
      +'.thumb:empty{display:none}`);
// 예전 주소(ko-jp/detail)는 404. 품번 확인 화면은 영문만 있다. 같은 주소를 두 번 걸던 [카탈로그]·[2D/3D] 는 하나로
rep(`      a.push(A('https://www.smcworld.com/webcatalog/ko-jp/detail/?partNumber='+q,'카탈로그','SMC 웹카탈로그 — 사양·치수·2D/3D CAD'));
      a.push(A('https://www.smcworld.com/webcatalog/ko-jp/detail/?partNumber='+q,'2D/3D','SMC 웹카탈로그 제품 페이지에서 CAD 내려받기','cad'));`,
`      a.push(A('https://www.smcworld.com/webcatalog/s3s/en-jp/detail/?partNumber='+q,'제품 정보','SMC 웹카탈로그 — 이 품번의 사양 (영문 · 도면은 SMC 회원 로그인 필요)'));`);
rep(`'품목표의 <b>자료</b> 칸을 누르면 메이커 카탈로그·제품 페이지·2D/3D 도면으로 바로 연결됩니다. (인터넷 연결 필요)',`,
`'품번 아래 설명은 어떤 제품인지 간단히 요약한 것입니다. 자세한 사양은 <b>자료</b> 칸을 누르면 메이커 페이지에서 보실 수 있습니다. (인터넷 연결 필요)',`);
rep(`<input type="checkbox" id="mlAttHtml"> 견적서 HTML (카탈로그·도면 링크)</label>`, `<input type="checkbox" id="mlAttHtml" onchange="qsmMissShow()"> 견적서 HTML (품번별 제품 요약)</label>`);
rep(`      +'<div id="mlStatus" style="`, `      +'<div id="mlHtmlMiss" style="font-size:12px;color:#6b7280;line-height:1.5"></div>'
      +'<div id="mlStatus" style="`);
rep(`· 도면·카탈로그 링크 포함 · 카톡/메일로 그대로 전달`, `· 품번별 제품 요약 포함 · 카톡/메일로 그대로 전달`);
fs.writeFileSync(OUT,s); console.log('ok', s.length);
