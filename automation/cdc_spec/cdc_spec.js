// CDC 품번 → 재질·색깔. 출처: 재질 = CDC 카탈로그(피팅편·배관자재편)의 재질 칸·구조도·제품 분류명, 색깔 = cdcpneumatics.com 제품 사진과 튜브 색상표 (2026-12-29 확인)
// cdcSpec('MPL 06-01') → {mat:'황동 + 나일론(PA66)', color:'검정 몸통·파란 슬리브 / 연회색', ask:'…'} · 모르면 null · 확인 안 된 칸은 ''
// ask = 품번만으로 정해지지 않아 주문할 때 확인할 것. 앞에 있는 규칙이 먼저.
(function(root){
  var BL='검정 몸통·파란 슬리브', TWO='검정(파란 슬리브) / 연회색', A2='같은 품번에 검정과 연회색이 있습니다. 색을 확인하세요.', NI='은색', B='황동(금색)';
  var RESIN='PL45|PLLP|PLL|PLF|PLM|PLJ|PL|PTF|PTJ|PT|PST|PSJ|PWT|PWJ|PW|PKD|PKG|PKJ|PXT|PXG|PXJ|PHF|PHL|PHT|PH|PAF|PAT|PA|PUC|PUL|PUT|PYJ|PY|PGT|PGJ|PG|PZA|PMG';
  var METAL='PCF|PCP|PC|POC|PMM|PMF';
  var R=[
    // 캠록 (에어건 CA·CB01, 투터치 CC 와 글자가 같아 크기 꼴로 구분)
    [/^C(?:A|B|C|D|E|F|DC|DP)(?:\d?[¼½¾]|(?:\d-)?\d\/\d|[1-6](?:\d\/\d)?)["”″]?\(?SUS\)?$/,'스테인리스','은색',''],
    [/^C(?:A|B|C|D|E|F|DC|DP)(?:\d?[¼½¾]|(?:\d-)?\d\/\d|[1-6](?:\d\/\d)?)["”″]?\(?AL\)?$/,'알루미늄','은색',''],
    [/^C(?:A|B|C|D|E|F|DC|DP)(?:\d?[¼½¾]|(?:\d-)?\d\/\d|[1-6](?:\d\/\d)?)["”″]?$/,'','은색','스테인리스(SUS)와 알루미늄(AL)이 있습니다. 재질을 확인하세요.'],
    [/^CA\d/,'엔지니어링 플라스틱','검정 몸통·빨간 손잡이',''],[/^CB01/,'엔지니어링 플라스틱','파란색',''],
    // 튜브
    [/^E?PU\d/,'폴리우레탄','TUBE',''],[/^E?UC\d/,'폴리우레탄','COIL',''],[/^PE\d/,'폴리에틸렌','TUBE',''],[/^PA(?:04(?:25)|0640|0860|1008|1075|1209)(?!-\d|-G|-M)/,'나일론','TUBE',''],
    // 스테인리스
    [/^(?:SS-?P|SUS-?P)(?:CF|C|MF|MM|L|T|UC|UL|UT)/,'스테인리스 SUS316L',NI,''],[/^S-P(?:CF|C|MF|MM|L|T|UC|UL|UT)|^S-NSC/,'스테인리스 SUS304',NI,''],
    [/^SMP[CLT]|^SMS[CF]/,'스테인리스 SUS303 + 나일론(PA66)','연회색 몸통·은색 금속',''],
    [/^TSPM?-?\d.*SUS|^SUS-?TSP|^SP-?\d.*SUS|^SUS-?SP\d/,'스테인리스 SUS304',NI,''],[/^TSP-?\d+TM/,'','','황동(금색)과 스테인리스(은색)가 같은 품번을 씁니다. 재질을 확인하세요.'],[/^TSPM?-?\d|^SP-?\d+-?[SP]/,'황동','금색',''],
    [/^(?:SMH|SFF|SRFF|SMM|SFUL45|SFUL|SFUT|SFU|SFRL|SFML|SFRT|SMFU|SMP|SFC|SSN|SMN|SLN|SSF|SSP)-?\d/,'스테인리스',NI,''],[/^(?:SSNA|SELA|SSND)/,'스테인리스 SUS304',NI,''],
    [/^[123]PC-?SB|^SBFF?\d|^SB(?:MF|MM)/,'스테인리스','은색·파란 손잡이',''],[/^SY-?\d/,'스테인리스',NI,''],
    // 신형 M · 표준형 E
    [/^MSC|^MSF/,'황동 + 나일론(PA66)','연회색 몸통·은색 금속',''],[/^M(?:PCF|PC|POC|PMM|PMF)-?\d/,'황동 (슬리브 나일론 PA66)','은색·슬리브 파랑 / 연회색','같은 품번에 파란 슬리브와 연회색 슬리브가 있습니다. 색을 확인하세요.'],
    [new RegExp('^M(?:'+RESIN+'|PPF|PMP)-?\\d'),'P66',TWO,A2],[/^MCVPU|^MEV[US]/,'',TWO,A2],[/^GSC|^EPSC/,'','연회색',''],
    [/^E(?:PCF|PC|PMM|PMF)-?(?:\d+-?)?G?\d/,'황동','EG',''],[new RegExp('^E(?:'+RESIN+')-?\\d'),'수지 몸통',BL,''],[/^ENS[CF]/,'수지 몸통 + 금속',BL,''],[/^EHVU|^EBUC/,'','EH',''],[/^ECVPU/,'',BL,''],
    // 컴팩트 (-C)
    [new RegExp('^(?:'+METAL+')-?\\d.*-C$'),'황동 니켈 도금 (슬리브 POM)','은색·검정 슬리브',''],[new RegExp('^(?:'+RESIN+')-?\\d.*-C$'),'황동 니켈 도금 + PBT','검정 몸통·검정 슬리브',''],
    // 밸브류
    [/^NSCF|^NSF[FP]/,'','은색 금속',''],[/^NSC?P|^NSSP/,'','검정 몸통·파란 손잡이',''],[/^NS(?:C|S|FB|F)-?\d/,'황동 + PBT (슬리브 POM)',BL,''],
    [/^HV(?:C|F|U|M)-?G?\d/,'황동 + PBT (손잡이 POM)','검정 몸통·파란 손잡이',''],[/^HSV/,'황동 + 알루미늄','파란색·금색',''],
    [/^SP(?:C|UM)-?\d/,'황동 (슬리브 POM)','은색·파란 슬리브',''],[/^SP(?:L|U)-?\d/,'황동 + PBT (슬리브 POM)',BL,''],[/^PVSC/,'황동 + PBT (슬리브 POM)',BL,''],[/^PVSF/,'황동 + 아연 합금','은색 금속',''],
    [/^CVPC/,'황동 (슬리브 POM)','은색·파란 슬리브',''],[/^CVPU-?1[02]/,'알루미늄','은색·파란 슬리브',''],[/^CVPU/,'',BL,''],[/^CVPF|^CVFF/,'','은색 금속',''],[/^ESC/,'',BL,''],
    // 투터치 · 바브 · 브라스 · 소음기
    [/^(?:CK|GCK|FCK)\d/,'POM','파란색',''],[/^(?:CC|CL|CT|CUC|CUL|CUT|CSM)-?\d+(?:X\d|$|-)/,'황동','금색',''],[/^(?:BCC|BCLL|BCL|BHC|BHLL|BHL)/,'황동',NI,''],[/^B(?:PC|PL|PT|UC|UL|UT)-?\d/,'황동 (슬리브까지)',NI,''],[/^BSC/,'황동',NI,''],
    [/^STB|^STC/,'','금색 금속',''],[/^ST-?\d/,'POM (필터 PE)','검정 / 흰색','사진에 검정과 흰색이 있습니다. 색을 확인하세요.'],
    // 카플러
    [/^BP(?:M\d|0[12])$/,'황동',NI,''],[/^BS[HMF]\d\d|^BP[HMF]\d\d|^KS[HMF]\d|^KP[HMF]\d/,'황동','금색',''],[/^(?:O?S[HMFN]|P[HMFN]|H[SP][HMFN])(?:20|30|40|400|600|800)$|^O?SN(?:08|10|12)$|^PN(?:08|10|12)$|^H[SP]N(?:08|10|12)$|^O?LC-?0?\d|^RPM/,'스틸',NI,''],
    // 니플 · 볼밸브 · 밴드 · 게이지
    [/^BGN[ABC]/,'황동','금색',''],[/^(?:BMH|BMM|BFUL|BFUT|BFML|BMFU|BFMR|BFF|BHH|BMHL|BHUT|BFC|BHUY|BMML|BMP|BFZ|BFH|BMMU|BMR[CLT]|BYH[CML]|BRLL|BRNUT|BRS|BRU|HNUT)-?\d/,'황동','금색',''],
    [/^IS(?:N[A-FS]|MT|ME)|^IEL[A-ES]|^IHB|^IFA|^IA?PA|^IHSA/,'철 (3가 백색 아연도금)',NI,''],
    [/^BB-?N/,'황동','금색·은색 손잡이',''],[/^BB/,'황동','금색·빨간 손잡이',''],
    [/^HB[BDM].*SUS/,'스테인리스 SUS304',NI,''],[/^HBM-?N/,'','은색·노란 손잡이',''],[/^HB[BDM]-?\d/,'',NI,''],
    [/^G[SV](?:A|BD)-?\d/,'케이스 스틸·나사 황동(비도금)','검정 테두리',''],[/^GO(?:A|BD)-?\d/,'케이스 SUS304·나사 황동(도금)','은색 테두리',''],
    [/^CSA-?N/,'',NI,''],[/^CSA/,'','검정',''],[/^MF-?\d/,'',NI,''],[/^OEL/,'플라스틱','파란색·주황색',''],
    // FLUIDFIT
    [/^HT(?:PL|PT|ST|WT|UC|UL|UT|UY)/,'PPSU','흰색',''],[/^PHP[CL]|^PHBVU|^PHCAS/,'PP','FP',''],[/^HC(?:PL|UC|UT)/,'PVDF','반투명 흰색',''],[/^HACV/,'무연 황동','금색·흰색',''],[/^HCAS-?[FH]/,'황동 + POM','금색·검정',''],[/^HBVU/,'POM','HB',''],
    [/^(?:HUL|HUT|HPC|HPL|HUC|HCF|HCJ|HLJ|HUY|HGJ|HMM|HPP|HPF|HZA|HCBB|HUFF|HCJB|HLJB|HRPL|HRPT|HRST|HRWT|HTJ|HSJ|HTWD|HBUJ|HBU|HUTT|HCVU|HSL[BU]|HST[BU]|HBMU|HCP|HCVB|HUCP|HULS|HULP|HASV|HESV|HAAV)-?\d/,'POM','POM',''],
    // 기본 원터치 피팅
    [/^PMP-?\d|^P(?:P|PF|IJ|IG)-?\d/,'수지','검정',''],[/^CAS-?\d/,'','파란 슬리브',''],[/^PCP-?\d/,'','은색·파란 슬리브',''],[new RegExp('^(?:'+METAL+')-?\\d'),'황동','은색·파란 슬리브',''],[new RegExp('^(?:'+RESIN+')(?:\\(\\d\\))?-?\\d'),'수지 몸통 + 황동 나사',BL,'']
  ];
  // 공식 사이트에 검정과 흰색이 같은 품번으로 올라 있는 것
  var WH={}; 'HPC06R01 HPC06R02 HPC08R01 HPC08R02 HPC10R03 HPC10R04 HPC12R03 HPC12R04 HPL04R01 HPL06R01 HPL06R02 HPL08R02 HPL10R03 HPL12R04 HUC0404 HUC0604 HUC0606 HUC0806 HUC0808 HUC1008 HUC1010 HUC1210 HUC1212 HUL0404 HUL0606 HUL0806 HUL0808 HUL1010 HUL1212 HUT0404 HUT0606 HUT0808 HUT1010 HUT1212'.split(' ').forEach(function(k){ WH[k]=1; });
  var TC={WT:'흰색',BK:'검정',RD:'빨강',BU:'파랑',YL:'노랑',GR:'초록',GN:'초록',CL:'투명',CR:'투명',SL:'은색',TB:'반투명 파랑'};
  // 나사가 없는 이음(양쪽 튜브)은 황동 나사 문구를 뺀다
  var NOTHREAD=/^M?(?:PUC|PUL|PUT|PYJ|PY|PGT|PGJ|PG|PZA|PW|PWJ|PXG|PXJ|PLJ|PTJ|PSJ|PKG|PKJ|PMG|PPF|PMP)-?\d/;
  function cdcSpec(part){
    var s=String(part||'').toUpperCase().trim().replace(/\s*([\-\/X*×])\s*/g,'$1').replace(/×/g,'X').replace(/\s+/g,'');
    // 'S -PC' 'SS-PC' 'SUS PC' 'S-PC' 는 하이픈을 남긴다
    for(var i=0;i<R.length;i++){ var r=R[i]; if(!r[0].test(s)) continue;
      var mat=r[1], color=r[2], ask=r[3], m;
      if(color==='TUBE'||color==='COIL'){ m=s.match(/(WT|BK|RD|BU|YL|GR|GN|CL|CR|SL|TB)$/); if(m) color=TC[m[1]]; else { color=''; ask='품번에 색 코드가 없습니다. 튜브 색을 확인하세요.'; } }
      else if(color==='EG') color=(/G\d/.test(s)?'은색':'금색')+'·파란 슬리브';
      else if(color==='EH') color=/^EBUC/.test(s)?BL:'검정 몸통·파란 손잡이';
      else if(color==='FP') color=/^PHBVU/.test(s)?'흰색·파란 손잡이':'흰색';
      else if(color==='HB'||color==='POM'){ var f1=/^H[A-Z]+-?\d\/\d/.test(s), inch=f1||(/\d\/\d/.test(s)&&!/^H[A-Z]+-?(?:15|22|28)/.test(s)), hd=color==='HB'||/^H(?:ASV|ESV|AAV)/.test(s)?'·파란 손잡이':'';
        if(inch||/^H(?:UCP|ULS|ULP|ASV|ESV|AAV)/.test(s)) color='밝은 회색'+hd, ask=color==='밝은 회색·파란 손잡이'&&/^HBVU/.test(s)?'':ask; else color='검정'+hd;
        if(inch&&!f1&&!/^H(?:UCP|ULS|ULP|ASV|ESV|AAV)/.test(s)) color='';   // 06-1/4 처럼 섞인 크기는 색이 갈린다
        if(/^HUTT/.test(s)) color='밝은 회색'; if(WH[s]){ color='검정 / 흰색'; ask='같은 품번에 검정과 흰색이 있습니다. 색을 확인하세요.'; } if(/^HBVU/.test(s)&&inch) color='흰색·파란 손잡이'; }
      if(mat==='P66') mat=NOTHREAD.test(s)?'나일론(PA66)':'황동 + 나일론(PA66)';
      if(/황동 나사$/.test(mat)&&NOTHREAD.test(s)) mat='수지 몸통'; if(/PBT$/.test(mat)&&/-C$/.test(s)&&NOTHREAD.test(s)) mat='PBT';
      return {mat:mat,color:color,ask:ask};
    }
    return null;
  }
  root.cdcSpec=cdcSpec; if(typeof module!=='undefined') module.exports=cdcSpec;
})(typeof window!=='undefined'?window:globalThis);
