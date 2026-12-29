// r368 적용기 — CDC 품번 설명(종류·크기·색상·도금·재질), CDC 메뉴의 [견적 불러와 발주]. r365 위에. 사용: node apply_r368.js <in.html> <out.html>
// 품번 이름표는 r360/maker_rules.js 하나만 쓴다: 바탕에 _QSM_M(r360)이 있으면 그것을, 없으면(정식) 같은 표의 CDC 부분을 넣는다.
const fs=require('fs'), path=require('path'); const [IN,OUT]=process.argv.slice(2); let s=fs.readFileSync(IN,'utf8');
if(s.includes('/* r368 */')){ fs.writeFileSync(OUT,s); console.log('already'); process.exit(0); }
function rep(a,b){ const n=s.split(a).length-1; if(n!==1) throw new Error('anchor x'+n+': '+a.slice(0,80)); s=s.replace(a,()=>b); }
const {R}=require('../r360/maker_rules'), nm=s.includes('var _QSM_M=')?'[]':'[\n'+R.CDC.map(r=>'    ['+r[0]+",'"+r[1]+"']").join(',\n')+']';
rep(`  function _poOtherSecs(v){`, `  var _CDC_NM=${nm};\n`+fs.readFileSync(path.join(__dirname,'../../cdc_spec/cdc_spec.js'),'utf8')+fs.readFileSync(path.join(__dirname,'cdc_spec.js'),'utf8')+`  function _poOtherSecs(v){`);
rep(`변경 제안</span>':'')+'</td>';\n      var qty='<td class="po-inc"><input type="number" class="po-in" min="1" value="'+l.qty+'"'+(lock?' disabled':'')+' onchange="poCdcQty(`,`변경 제안</span>':'')+(v==='cdc'?_cdcSpecHtml(l.pnUsed||l.pn):'')+'</td>';\n      var qty='<td class="po-inc"><input type="number" class="po-in" min="1" value="'+l.qty+'"'+(lock?' disabled':'')+' onchange="poCdcQty(`);
rep(`style="color:#1B3A6B">'+esc(x.name)+'</a>'; }).join(', ')`,`style="color:#1B3A6B">'+esc(x.name)+'</a>'+_cdcColTag(x.name); }).join(', ')`);
rep(`'<tr><td class="cdc-pn">'+esc(x.name||x.pn||'')+'</td>`,`'<tr><td class="cdc-pn">'+esc(x.name||x.pn||'')+_cdcSpecHtml(x.name||x.pn)+'</td>`);
rep(`_ds.vt=(_PO_V.find(function(x){ return _poVLines(x[0]).length; })||_PO_V[0])[0];`,`_ds.vt=(_poWant&&_poVLines(_poWant).length)?_poWant:(_PO_V.find(function(x){ return _poVLines(x[0]).length; })||_PO_V[0])[0]; _poWant='';`);
rep(`      +'<span style="flex:1"></span>'+(_isAdmin()?'<button class="btn po-tbtn" onclick="cdcOpenCfg()">`,`      +'<span style="flex:1"></span><button class="btn po-tbtn" onclick="cdcGoOrder()">견적 불러와 발주</button>'+(_isAdmin()?'<button class="btn po-tbtn" onclick="cdcOpenCfg()">`);
rep(`'#pageOrder .po-vseg{ display:inline-flex;`,`'.cdc-spec{ margin-top:2px; font-size:11px; line-height:1.5; font-weight:400; color:#6b7280; white-space:normal; }',\n    '#pageOrder .po-vseg{ display:inline-flex;`);
rep(`return num(c.textContent.trim()); })); });`,`var sp=c.querySelector('.cdc-spec'); return num((sp?c.textContent.replace(sp.textContent,''):c.textContent).trim()); })); });`);   // 엑셀에는 품번만
fs.writeFileSync(OUT,s); console.log('ok');
