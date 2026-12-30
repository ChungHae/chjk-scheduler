// r381 테스트 — 안내 줄 문구가 코드에 남지 않고, 실 마진 계산 코드는 남아 있음.
const fs=require('fs'); const s=fs.readFileSync(process.argv[2],'utf8'); let p=0,f=0; const ok=(c,m)=>{ c?p++:f++; console.log(c?'  ✓':'  ✗',m); };
ok(!s.includes('매입 기준 <b>실 마진</b>을 마진율 칸'),'안내 문구 없음'); ok(!s.includes('qc-realbar'),'안내 줄 없음');
ok(s.includes("var _rBar='';"),'자리만 남김'); ok(/\$\{_wBar\}\$\{_rBar\}/.test(s),'출력 자리 그대로');
console.log(`\n[r381] ${p}/${p+f}`); process.exit(f?1:0);
