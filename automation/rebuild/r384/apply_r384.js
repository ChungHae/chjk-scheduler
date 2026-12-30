// r384 적용기 — 구품번 → 신품번 안내 칸 (live·test). 사용: node apply_r384.js <in.html> <out.html>
const fs=require('fs'),path=require('path'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('// ─── r384:')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,90)); s=s.split(a).join(b); }
rep(`  window.qCartField = function(i, field, val){`, fs.readFileSync(path.join(__dirname,'module_r384.js'),'utf8')+`  window.qCartField = function(i, field, val){`);
// 화면
rep('>${cSpec}</td>','>${cSpec}${_npnHtml(c,i)}</td>');
rep(`    #qCart .qc-etabtn:hover {`,`    #qCart .qc-npn { display:flex; align-items:center; gap:4px; margin:0; padding:0 6px 4px; font-size:11.5px; font-weight:400; line-height:1.4; color:#8a94a6; } /* r384 */
    #qCart .qc-npn > span { flex:none; } #qCart .qc-npn > input { flex:1; min-width:0; height:20px; padding:0 4px; border:none; border-radius:0; background:transparent; color:#1B3A6B; font:inherit; font-weight:700; text-align:left; outline:none; }
    #qCart .qc-npn > input:hover { background:rgba(27,58,107,.045); } #qCart .qc-npn > input:focus { background:#f2f4f7; box-shadow:inset 0 0 0 2px #1B3A6B; } #qCart .qc-npn > input::placeholder { color:#aab4c2; font-weight:400; }
    #qCart .qc-etabtn:hover {`);
rep(`      +it('행 삭제 (D)','qCartDel('+i+')','#dc2626');`,`      +(String(_qCart[i].spec||'').trim()&&!_qCart[i].altOf&&!_qCart[i].altOff?(it(_npnOld(_qCart[i])?'구품번 고치기':'신품번 안내 적기','qNpnOpen('+i+')')+'<div style="height:1px;background:#eef1f4;margin:4px 6px"></div>'):'')   // r384
      +it('행 삭제 (D)','qCartDel('+i+')','#dc2626');`);
rep(`if(c.altOff) tags.push('재고 없음');`,`if(c.altOff) tags.push('재고 없음'); if(_npnOld(c)) tags.push('구품번 '+_npnOld(c));`);
// 규격을 직접 바꾸면 구품번 안내는 남기지 않는다
rep(`    try{ if(_qCart[i]) delete _qCart[i].mk; }catch(_e){}   // r309: 규격이 바뀌면 직접 입력한 브랜드는 지운다`,`    try{ if(_qCart[i]) delete _qCart[i].mk; }catch(_e){}   // r309: 규격이 바뀌면 직접 입력한 브랜드는 지운다
    var _npHad=!!(_qCart[i]&&_qCart[i].oldpn); try{ if(_qCart[i]) delete _qCart[i].oldpn; }catch(_e){}   // r384`);
rep(`    if(act){ _qCartSave(); renderQCart(); }
    if(act==='cleared') showInfoModal('규격 변경',`,`    if(act||_npHad||_npnWant(_qCart[i])){ _qCartSave(); renderQCart(); }   // r384: 가격을 못 찾으면 신품번 칸을 보인다
    if(act==='cleared') showInfoModal('규격 변경',`);
rep(`    if(_qNorm(c.spec)!==_qNorm(r.spec)) delete c.mk;   // r309`,`    if(_qNorm(c.spec)!==_qNorm(r.spec)){ delete c.mk; delete c.oldpn; }   // r309 · r384`);
// 인쇄 PDF
rep('<td class="spec">${esc(c.spec||\'\')}</td>','<td class="spec">${esc(c.spec||\'\')}${_npnOld(c)?\'<div style="font-size:.82em;line-height:1.3;color:#4b5563;font-weight:400">\'+esc(_npnText(c))+\'</div>\':\'\'}</td>');
// 받는 PDF
rep(`[_c(c.spec||'',{alignment:'left',margin:[2.25,0,2.25,0]})]`,`[_npnOld(c)?{stack:[_c(c.spec||''),_c(_npnText(c),{fontSize:7.5,color:'#4b5563',bold:false})],alignment:'left',margin:[2.25,0,2.25,0]}:_c(c.spec||'',{alignment:'left',margin:[2.25,0,2.25,0]})]`);
rep(`        if(!_cell||typeof _cell!=='object') continue;
        _cell.noWrap=true;`,`        if(!_cell||typeof _cell!=='object') continue;
        if(_cell.stack){ var _sAv=widths[_ci]-4.5; _cell.stack.forEach(function(x){ var b=x.fontSize||9, w=_meas(x.text,b,false)*1.14; if(w>_sAv) x.fontSize=Math.max(4.5,Math.floor((b*_sAv/w)/0.375)*0.375); }); continue; }   // r384: 두 줄 칸도 폭에 맞게 (끝까지 안 들어가면 줄바꿈)
        _cell.noWrap=true;`);
// 안내가 있는 줄만큼 빈 줄을 줄여 한 장을 지킨다
rep('var _contentRows=_qCart.length + (_nego?1:0);','var _contentRows=_qCart.length + (_nego?1:0) + _npnCount();   // r384');
rep('var _contentRows=_qCart.length+(_nego?1:0);','var _contentRows=_qCart.length+(_nego?1:0)+_npnCount();   // r384');
// 고객용 엑셀
rep(`else if(col.k==='spec') put(rowIdx,k,c.spec||'',S.tdL);`,`else if(col.k==='spec'){ if(_npnOld(c)) put(rowIdx,k,c.spec+'\\n('+_npnText(c)+')',Object.assign({},S.tdL,{alignment:Object.assign({},S.tdL.alignment,{wrapText:true})})); else put(rowIdx,k,c.spec||'',S.tdL); }   // r384`);
rep(`      });
      rows[rowIdx]={hpt:18}; rowIdx++;
    });
    if(_nego){`,`      });
      rows[rowIdx]={hpt:_npnOld(c)?30:18}; rowIdx++;
    });
    if(_nego){`);
// HTML 견적서
rep(`</span><div><b>'+esc(c.spec||'')+'</b>'`,`</span><div><b>'+esc(c.spec||'')+'</b>'+(_npnOld(c)?'<div class="nm">'+esc(_npnText(c))+'</div>':'')`);
fs.writeFileSync(OUT,s); console.log('ok');
