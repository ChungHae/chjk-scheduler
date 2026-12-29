  /* r368 */ // ── CDC 품번 설명: 품번에서 읽히는 것(크기·도금·색상)과 automation/cdc_spec 의 재질·색깔(cdcSpec)을 합쳐 보여 준다. 발주 사이트 품번 끝의 색상 표기(-W, (RED), (BK), (IV), (100M/BLUE))가 있으면 그것이 먼저. 모르는 것은 비운다.
  function _cdcNameOf(s){ var L=(typeof _QSM_M!=='undefined'&&_QSM_M&&_QSM_M.CDC)||_CDC_NM; for(var i=0;i<L.length;i++) if(L[i][0].test(s)) return L[i][1]; return ''; }
  var _CDC_COL={BK:'검정',BLACK:'검정',WT:'흰색',WHITE:'흰색',W:'흰색',RD:'빨강',RED:'빨강',BU:'파랑',BLUE:'파랑',YL:'노랑',YELLOW:'노랑',GR:'초록',GN:'초록',GREEN:'초록',CL:'투명',CR:'투명',CLEAR:'투명',SL:'은색',SILVER:'은색',TB:'투명 파랑','TRANS BLUE':'투명 파랑',IV:'아이보리',IVORY:'아이보리',NATURAL:'내추럴(무색)'};
  function _cdcSpec(pn){
    var s=String(pn||'').trim().toUpperCase().replace(/\s+/g,' '); if(!s) return null; var name=_cdcNameOf(s); if(!name) return null;
    var o={name:name, size:[], mat:'', col:'', plate:'', etc:[], ask:''}, m;
    var tube=/튜브$/.test(name), pre=(s.match(/^(SUS-?\s?[A-Z]+|PL45|[A-Z]+)/)||['',''])[1].replace(/\s/g,''), t=s.slice((s.match(/^(SUS-?\s?[A-Z]+|PL45|[A-Z]+)/)||[''])[0].length).replace(/^[\s-]+/,'');
    if((m=t.match(/\((?:(\d+)M\/)?([A-Z][A-Z ]*)\)$/))){ if(_CDC_COL[m[2]]){ o.col=_CDC_COL[m[2]]; t=t.slice(0,m.index).trim(); if(m[1]) o.etc.push(m[1]+'m 롤'); } else if(m[2]==='D'){ o.etc.push('드라이버로 조절'); t=t.slice(0,m.index).trim(); } else if(m[2]==='DC') t=t.slice(0,m.index).trim(); }
    else if((m=t.match(/-W$/))){ o.col='흰색'; t=t.slice(0,m.index); }
    else if(tube&&(m=t.match(/^(\d{4}(?:-[\d.]+)?)\s*([A-Z]{2})$/))&&_CDC_COL[m[2]]){ o.col=_CDC_COL[m[2]]; t=m[1]; }
    if(tube){
      if((m=t.match(/^(\d\d)(\d\d)(?!\d)/))){ var id=+m[2]/10; if(id<2) id=+m[2]; if(id<+m[1]) o.size.push('외경 '+(+m[1])+' × 내경 '+id+'mm'); }
      else if((m=t.match(/^(\d\/\d+)/))) o.size.push('외경 '+m[1]+'"');
      if(pre==='UC'&&(m=t.match(/^\d{4}C?-([\d.,]+)/))) o.etc.push('길이 표기 '+m[1].replace(',','.'));
      _cdcFill(o, pre+' '+t);
      return o;
    }
    t=t.replace(/\(\d\)$/,'');
    if(/^\S*\dN$/.test(t)){ t=t.slice(0,-1); if(/나사|스피드|황동/.test(name)||/^(SPC|SPL|HVC|CVPC)$/.test(pre)) o.plate='니켈 도금'; }
    if(/[\dU]C$/.test(t)&&/원터치/.test(name)){ t=t.slice(0,-1); o.etc.push('소형'); }
    var TH={'1':'1/8','2':'1/4','3':'3/8','4':'1/2'}, th=function(x){ var k; if((k=x.match(/^M(\d+)$/))) return 'M'+k[1]; if(x==='U') return '10-32UNF'; if(x==='N0') return 'NPT1/16'; if((k=x.match(/^([GNR]?)0?([1-4])$/))&&(k[1]||x.length===2)) return ({G:'G',N:'NPT',R:'R','':/암나사/.test(name)?'Rc':'R'})[k[1]]+TH[k[2]]; return ''; };
    var threaded=/나사/.test(name)&&!/벌크헤드 유니온/.test(name)||/^(NSC|NSS|MSC|SMSC|ESC|NSCP|NSSP|PVSC|SPC|SPL|HVC|CVPC|SMPC|SMPL|SMPT|BPC|BPL|BPT|CK|GCK|CC|CL|CT|SUS-?PC|SUS-?PL|PHT|PHL|PL45)$/.test(pre), pair=/이경|유니온|플러그인|연결관/.test(name)||/^(HVU|HBVU|SPU|SPUM|CVPU|NSF|MSF|SMSF|BUC|BUL|BUT|SUS-?PU[CLT])$/.test(pre);
    var tu=function(x){ return /\//.test(x)?'튜브 '+x+'"':'튜브 φ'+(+x); };
    if(threaded&&(m=t.match(/^(\d\d|\d\/\d+)[\s-]*(M\d+|[GNR]?0?[0-4]|U)$/))&&th(m[2])){ o.size.push(tu(m[1])); o.size.push('나사 '+th(m[2])); }
    else if(pair&&(m=t.match(/^(\d\d|\d\/\d+)(?:[\s-]*(\d\d|\d\/\d+))?$/))){ o.size.push(tu(m[1])+(m[2]&&m[2]!==m[1]?' ↔ '+tu(m[2]).replace('튜브 ',''):'')); }
    var small=o.etc.indexOf('소형')>=0; _cdcFill(o, pre+' '+t+(small?'-C':''));
    if(!o.col&&/^MSC$/.test(pre)){ o.color='연회색 / 검정(파란 슬리브)'; o.ask='카탈로그에 연회색과 검정이 함께 있습니다. 색을 확인하세요.'; }
    if(!o.col&&o.ask&&/^M/.test(pre)) o.ask+=' (CDC에는 끝에 -W가 붙은 흰색 품번이 따로 있기도 합니다.)';
    return o;
  }
  function _cdcFill(o, base){ var x=(typeof cdcSpec==='function')?cdcSpec(base):null; if(x){ o.mat=x.mat||''; o.color=x.color||''; o.ask=x.ask||''; } if(o.col){ o.color=''; if(/색/.test(o.ask)) o.ask=''; } }
  function _cdcSpecHtml(pn){
    var o=_cdcSpec(pn); if(!o) return '';
    var a=[o.name].concat(o.size,o.etc).filter(Boolean).join(' · '), b=[o.col?'<b style="color:#14305c">'+esc(o.col)+'</b>':esc(o.color||''), esc(o.plate), esc(o.mat)].filter(Boolean).join(' · ');
    return '<div class="cdc-spec">'+esc(a)+(b?'<br>'+b:'')+(o.ask?'<br><span style="color:#b45309">⚠ '+esc(o.ask)+'</span>':'')+'</div>';
  }
  function _cdcColTag(pn){ var o=_cdcSpec(pn), a=o?[o.col,o.plate].filter(Boolean).join('·'):''; return a?' <span style="color:#6b7280">('+esc(a)+')</span>':''; }
  window.cdcGoOrder=function(){ _poWant='cdc'; if(!_ds) _poNew(); if(_ds) _ds.vt='cdc'; switchPage('order'); renderOrderPage(); };
  var _poWant='';
