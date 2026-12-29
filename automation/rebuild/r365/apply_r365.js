// r365 적용기 — 닛다 보안접속(GlobalProtect): 이 PC 준비·켜기·발주 완료 후 끄기, 닛다 설정. r364 위에. 사용: node apply_r365.js <in.html> <out.html>
// PC용 파일은 nitta_template.cmd 를 CP949(한글 윈도우 기본)로 바꿔 base64 로 넣는다. 포털 주소는 코드에 없고 관리자 설정(sched_nitta_cfg)에서 채운다.
const fs=require('fs'), path=require('path'), cp=require('child_process'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('/* r365 */')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
const T64=cp.execFileSync('python3',['-c',`import sys,base64;t=open(sys.argv[1],encoding='utf8').read().replace('\\r\\n','\\n').replace('\\n','\\r\\n');sys.stdout.write(base64.b64encode(t.encode('cp949')).decode())`,path.join(__dirname,'nitta_template.cmd')]).toString();
rep(`    if(nt) return h+'<div class="po-sec"><div class="po-sh">③ 발주 자료</div>`,`    if(nt) return h+(v==='nt'?_ntSec():'')+'<div class="po-sec"><div class="po-sh">'+(v==='nt'?'④':'③')+' 발주 자료</div>`);
rep(`'보안 프로그램을 실행하고 닛다 발주 사이트에 접속해 직접 넣어 주세요.'`,`'보안접속을 켠 뒤 닛다 발주 사이트에서 직접 넣어 주세요.'`);
rep(`  /* r364 */`,`  /* r365 */ // ── 닛다 보안접속: 웹은 PC 프로그램을 못 켜고 끄므로, PC에 한 번 등록한 고정 명령 두 개(chjknitta-on / chjknitta-off)만 부른다
  var _NT_CMD='${T64}';
  var _ntCfg=null;
  async function _ntLoadCfg(force){
    if(_ntCfg&&!force) return _ntCfg;
    try{ var r=await _fbFetch(_fbDbUrl+'/'+_AUTH_BASE+'/sched_nitta_cfg.json'); if(r&&r.ok){ _ntCfg=(await r.json())||{}; return _ntCfg; } }catch(_e){}
    return {_loadErr:true};
  }
  function _ntPortalOk(p){ return /^[A-Za-z0-9](?:[A-Za-z0-9.\\-]*[A-Za-z0-9])?$/.test(String(p||'')); }
  function _ntSiteOk(u){ return !u||/^https?:\\/\\/[A-Za-z0-9.\\-]+(?::\\d+)?(?:\\/[A-Za-z0-9._~\\/?=\\-]*)?$/.test(u); }   // 배치 파일에 들어가므로 & % " 등은 받지 않는다
  function _ntSec(){
    return '<div class="po-sec"><div class="po-sh">③ 보안접속</div><div class="po-msg"><button class="btn btn-primary" onclick="ntGo(\\'on\\')">보안접속 켜기</button> <button class="btn" onclick="ntGo(\\'off\\')">발주 완료 · 보안접속 끄기</button> <button class="btn" onclick="ntSetup()">이 PC 준비</button>'+(_isAdmin()?' <button class="btn" onclick="ntOpenCfg()">닛다 설정</button>':'')
      +'<div style="margin-top:8px;color:#6b7280">처음 쓰는 PC는 [이 PC 준비]를 한 번 해야 켜기·끄기가 동작합니다. 보안 프로그램이 없으면 내려받는 화면부터 열립니다.</div></div></div>';
  }
  window.ntGo=function(m){ if(m!=='on'&&m!=='off') return; var a=document.createElement('a'); a.href='chjknitta-'+m+':'; a.style.display='none'; document.body.appendChild(a); a.click(); a.remove(); _mtToast('브라우저가 물으면 [열기]를 눌러 주세요. 아무 창도 안 뜨면 [이 PC 준비]를 먼저 해 주세요.'); };
  window.ntSetup=async function(){
    var c=await _ntLoadCfg(true); if(c._loadErr){ showInfoModal('닛다 보안접속','설정을 불러오지 못했습니다. 잠시 후 다시 눌러 주세요.'); return; }
    if(!_ntPortalOk(c.portal)||!_ntSiteOk(c.site)){ showInfoModal('닛다 보안접속','보안접속 주소가 없습니다. 관리자가 [닛다 설정]에서 먼저 넣어 주세요.'); return; }
    var b=atob(_NT_CMD).split('@@PORTAL@@').join(c.portal).split('@@SITE@@').join(c.site||''), u8=new Uint8Array(b.length); for(var i=0;i<b.length;i++) u8[i]=b.charCodeAt(i);
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([u8],{type:'application/octet-stream'})); a.download='nitta_setup.cmd'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); },10000);
    showInfoModal('닛다 보안접속','내려받은 [nitta_setup.cmd]를 이 PC에서 한 번 실행해 주세요.\\n\\n보안 프로그램이 없으면 닛다 내려받기 화면이 열립니다. 닛다 아이디로 로그인해 설치한 뒤 검은 창으로 돌아와 아무 키나 누르면 됩니다.\\n\\n윈도우가 알 수 없는 파일이라고 알리면, 방금 이 화면에서 받은 파일인지 확인하고 실행해 주세요.');
  };
  window.ntOpenCfg=async function(){
    if(!_isAdmin()){ showInfoModal('권한','닛다 설정은 관리자만 할 수 있습니다.'); return; }
    var c=await _ntLoadCfg(true); if(c._loadErr){ showInfoModal('닛다 설정','저장된 설정을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'); return; }
    var I='width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #d6e0ec;border-radius:0;font-size:13px;font-family:inherit', L='font-size:12px;font-weight:700;color:#14305c;margin-bottom:4px';
    var ov=_mailOverlay('ntCfgOverlay','<div style="padding:14px 20px;border-bottom:2px solid #1B3A6B;display:flex;justify-content:space-between;align-items:center"><span style="font-size:16px;font-weight:700;color:#1B3A6B">닛다 설정</span><button class="btn" onclick="document.getElementById(\\'ntCfgOverlay\\').style.display=\\'none\\'">닫기</button></div>'
      +'<div style="padding:16px 20px;display:flex;flex-direction:column;gap:12px"><div style="background:#f4f8fe;border:1px solid #d6e0ec;padding:10px 13px;font-size:11.5px;color:#374151;line-height:1.8">닛다 아이디와 비밀번호는 여기에 넣지 않습니다. 로그인은 보안 프로그램 창에서 직접 합니다. 주소를 바꾸면 PC마다 [이 PC 준비]를 다시 해야 합니다.</div>'
      +'<div><div style="'+L+'">보안접속 주소 (GlobalProtect 창의 Portal 칸)</div><input id="ntCfgPortal" value="'+_poA(c.portal||'')+'" autocomplete="off" style="'+I+'"></div>'
      +'<div><div style="'+L+'">닛다 발주 사이트 주소 (연결되면 자동으로 열림, 비워도 됨)</div><input id="ntCfgSite" value="'+_poA(c.site||'')+'" placeholder="https://" autocomplete="off" style="'+I+'"></div>'
      +'<div id="ntCfgMsg" style="font-size:12px;color:#6b7280;min-height:18px"></div><div style="display:flex;justify-content:flex-end"><button class="btn btn-primary" onclick="ntCfgSave()" style="border-radius:0">저장</button></div></div>', 520);
    if(ov&&ov.firstChild) ov.firstChild.style.borderRadius='0';
  };
  window.ntCfgSave=async function(){
    if(!_isAdmin()) return; var m=document.getElementById('ntCfgMsg'), f={portal:document.getElementById('ntCfgPortal').value.trim().replace(/^https?:\\/\\//i,'').replace(/\\/+$/,''), site:document.getElementById('ntCfgSite').value.trim()};
    if(!_ntPortalOk(f.portal)){ m.textContent='보안접속 주소는 숫자·영문·점(.)만 넣어 주세요.'; return; }
    if(!_ntSiteOk(f.site)){ m.textContent='발주 사이트 주소는 http(s):// 로 시작하고 & % 같은 기호가 없어야 합니다. 첫 화면 주소를 넣어 주세요.'; return; }
    try{ var r=await _fbFetch(_fbDbUrl+'/'+_AUTH_BASE+'/sched_nitta_cfg.json',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)}); if(!r||!r.ok) throw new Error('저장 실패 (HTTP '+(r?r.status:'네트워크')+')'); _ntCfg=f; m.innerHTML='<span style="color:#15803d">저장했습니다.</span>'; }
    catch(e){ m.innerHTML='<span style="color:#dc2626">'+esc(e.message||String(e))+'</span>'; }
  };
  /* r364 */`);
fs.writeFileSync(OUT,s); console.log('ok');
