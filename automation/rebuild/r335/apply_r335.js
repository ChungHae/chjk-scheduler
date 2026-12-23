// r335 적용기 (r334 다음) — 폐업: 날짜를 몰라도 표시('폐업' 체크칸, 날짜는 선택) · 폐업 줄은 흐린 바탕 + 진한 적색 글씨 (사용자 12-23)
//  closed 값: 'YYYY-MM-DD'(날짜 앎) 또는 'Y'(날짜 모름) 또는 ''(영업 중)
var fs=require('fs');
function rep(s,a,b,name){ var n=s.split(a).length-1; if(n!==1) throw new Error('R335 FAIL '+name+' '+n); return s.replace(a,b); }
var OLD_FORM=`+ '<div style="grid-column:span 1;display:flex;flex-direction:column;gap:3px;min-width:0"><span style="font-size:11px;font-weight:700;color:#5b7ba6">폐업일 <span style="font-weight:400;color:#9ca3af">(폐업한 업체만 · 비우면 영업 중)</span></span>' + '<input type="date" class="clx-f" data-k="closed" value="'+esc(inf.closed||'')+'" style="width:100%;height:30px;box-sizing:border-box;padding:0 8px;border:1px solid '+(inf.closed?'#9ca3af':'#c8d2de')+';border-radius:0;font-size:12.5px;color:#374151;font-family:inherit;outline:none;background:'+(inf.closed?'#f3f4f6':'#fff')+'"></div>'`;
var NEW_FORM=`+ '<div style="grid-column:span 1;display:flex;flex-direction:column;gap:3px;min-width:0"><span style="font-size:11px;font-weight:700;color:#5b7ba6">폐업 <span style="font-weight:400;color:#9ca3af">(날짜는 알 때만 입력)</span></span>'
      + '<div class="clx-closed-box" style="display:flex;gap:6px;align-items:center">'
      +   '<label style="display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;box-sizing:border-box;border:1px solid '+(inf.closed?'#991b1b':'#c8d2de')+';background:'+(inf.closed?'#fef2f2':'#fff')+';font-size:12.5px;font-weight:700;color:'+(inf.closed?'#991b1b':'#374151')+';cursor:pointer;white-space:nowrap"><input type="checkbox" class="clx-closed-on" '+(inf.closed?'checked':'')+' onchange="clxClosedChk(this)" style="width:14px;height:14px;margin:0;accent-color:#991b1b">폐업</label>'
      +   '<input type="date" class="clx-f" data-k="closed" value="'+(/^\\d{4}-\\d{2}-\\d{2}$/.test(String(inf.closed||''))?esc(inf.closed):'')+'" onchange="clxClosedDate(this)" title="폐업일 (모르면 비워 두세요)" style="flex:1;min-width:0;height:30px;box-sizing:border-box;padding:0 8px;border:1px solid #c8d2de;border-radius:0;font-size:12.5px;color:#374151;font-family:inherit;outline:none">'
      + '</div></div>'`;
var OLD_SAVE=`memo:get('memo'), contacts:contacts, closed:get('closed') };`;
var NEW_SAVE=`memo:get('memo'), contacts:contacts, closed:(get('closed') || ((box.querySelector('.clx-closed-on')||{}).checked ? 'Y' : '')) };   // r335: 날짜 모르면 'Y'`;
var OLD_CHIP=`window._cliClosedChip=function(name, biz, withDate){ var d=window._cliClosedOf(name, biz); if(!d) return ''; return ' <span class="cli-closed" title="'+esc(d)+' 폐업">폐업'+(withDate?(' '+esc(d)):'')+'</span>'; };`;
var NEW_CHIP=`window._cliClosedChip=function(name, biz, withDate){ var d=window._cliClosedOf(name, biz); if(!d) return ''; var dt=/^\\d{4}-/.test(d)?d:''; return ' <span class="cli-closed" title="'+(dt?esc(dt)+' ':'')+'폐업">폐업'+(withDate&&dt?(' '+esc(dt)):'')+'</span>'; };
  window.clxClosedChk=function(el){ var b=el.closest('.clx-closed-box'); if(!b) return; if(!el.checked){ var d=b.querySelector('.clx-f[data-k="closed"]'); if(d) d.value=''; } };   // r335
  window.clxClosedDate=function(el){ var b=el.closest('.clx-closed-box'); if(!b) return; var c=b.querySelector('.clx-closed-on'); if(c && el.value) c.checked=true; };`;
var OLD_CSS=`st.textContent='.cli-closed{ display:inline-block; font-size:10.5px; font-weight:700; color:#6b7280; border:1px solid #9ca3af; background:#f3f4f6; padding:0 5px; margin-left:4px; border-radius:0; white-space:nowrap; vertical-align:1px; text-decoration:none; }'
      +' tr.clx-closed td{ color:#9ca3af !important; } tr.clx-closed td .clx-nm{ text-decoration:line-through; }';`;
var NEW_CSS=`st.textContent='.cli-closed{ display:inline-block; font-size:10.5px; font-weight:700; color:#991b1b; border:1px solid #991b1b; background:#fef2f2; padding:0 5px; margin-left:4px; border-radius:0; white-space:nowrap; vertical-align:1px; text-decoration:none; }'
      +' tr.clx-closed td{ color:#991b1b !important; background:#f3f4f6; } tr.clx-closed td *{ color:#991b1b !important; } tr.clx-closed td .clx-nm{ text-decoration:line-through; } tr.clx-closed td .clx-mail-btn{ opacity:.5; } tr.clx-closed > td:nth-child(2), tr.clx-closed > td:nth-child(4), tr.clx-closed > td:nth-child(5), tr.clx-closed > td:nth-child(6), tr.clx-closed > td:nth-child(7){ text-decoration:line-through; }';   // r335: 흐린 바탕 + 진한 적색 글씨`;
var OLD_ROWCHIP=`(_cd?(' <span class="cli-closed">폐업 '+esc(_cd)+'</span>'):'')`;
var NEW_ROWCHIP=`(_cd?(' <span class="cli-closed">폐업'+(/^\\d{4}-/.test(_cd)?(' '+esc(_cd)):'')+'</span>'):'')`;
var OLD_TITLE=`title="'+esc(nm)+(_cd?(' · '+esc(_cd)+' 폐업'):'')+'"`;
var NEW_TITLE=`title="'+esc(nm)+(_cd?(' · '+(/^\\d{4}-/.test(_cd)?esc(_cd)+' ':'')+'폐업'):'')+'"`;
function r335Apply(s){
  if(s.indexOf('window.clxClosedChk=')>=0) return s;
  s=rep(s,OLD_FORM,NEW_FORM,'FORM'); s=rep(s,OLD_SAVE,NEW_SAVE,'SAVE'); s=rep(s,OLD_CHIP,NEW_CHIP,'CHIP'); s=rep(s,OLD_CSS,NEW_CSS,'CSS'); s=rep(s,OLD_ROWCHIP,NEW_ROWCHIP,'ROWCHIP'); s=rep(s,OLD_TITLE,NEW_TITLE,'TITLE');
  return s;
}
if(typeof module!=='undefined') module.exports=r335Apply;
if(require.main===module){ var src=process.argv[2], out=process.argv[3]; fs.writeFileSync(out, r335Apply(fs.readFileSync(src,'utf8'))); console.log('ok →', out); }
