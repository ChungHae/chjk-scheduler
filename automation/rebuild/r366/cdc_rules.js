// r366: CDC 빠진 품번. 이름 = cdcpneumatics.com 제품 페이지의 제품 분류(2026-12-29 확인, cdc_site.tsv)
const R=[],F=[]; const b=c=>'^'+c.replace(/ /g,'[\\s-]*')+'[\\s-]*(?:[GNMRU]?\\d|[(½¾])';
const add=(L,codes,n,u,re)=>codes.split(',').forEach(c=>L.push([new RegExp(re?re.replace('@',c):b(c)),n,u]));
// 같은 글자를 쓰는 다른 제품이라 먼저 본다
add(F,'CA,CB,CC,CD,CE,CF,CDC,CDP','캠록 커플러','cam','^@[\\s-]*(?:\\d?\\s*[¼½¾]|(?:\\d-)?\\d\\/\\d|[1-6](?:\\s+\\d\\/\\d)?)(?:"|″)?(?:\\s*(?:SUS|AL|PP|황동)\\S*)?$');
add(F,'HPF','POM 피팅 (암 마개)','pom','^@[\\s-]*(?:0[468]|1[0-2]|15|22|\\d\\/\\d+)(?!\\d)');
F.push([/^(?:SUS[\s-]*|SS[\s-]*|S[\s-]+)P(?:CF|MF|MM|C|L|T|UC|UL|UT)[\s-]*[GM]?\d/,'스테인리스 원터치 피팅','fits'],[/^S[\s-]+NSC[\s-]*\d/,'스테인리스 스피드 컨트롤러','spd'],[/^BB[\s-]*(?:N|C|FM|FF)?[\s-]*(?:F[MF])?[\s-]*\d/,'황동 볼 밸브','ballv'],[/^[123]PC[\s-]*SB/,'스테인리스 볼 밸브','ballv']);
// 표준형 E · 신형 M 원터치 피팅 : PC → 수나사 직선 …
const S={PC:'수나사 직선',POC:'수나사 직선',PCF:'암나사 직선',PL:'수나사 엘보',PLF:'암나사 엘보',PT:'수나사 티',PTF:'암나사 티',PST:'수나사 티',PWT:'수나사 Y',PXT:'수나사 더블 Y',PKD:'수나사 3분기',PHF:'암나사 밴조',PAF:'암나사 분기',PMM:'벌크헤드 유니온',PMP:'벌크헤드 유니온',PMF:'벌크헤드 암나사',PUC:'직선 유니온',PUL:'엘보 유니온',PUT:'티 유니온',PY:'Y 유니온',PZA:'십자 유니온',PG:'이경 직선',PGT:'이경 티',PW:'이경 Y',PKG:'이경 3분기',PXG:'이경 더블 Y',PLJ:'플러그인 엘보',PGJ:'플러그인 이경',PYJ:'플러그인 Y',PWJ:'플러그인 이경 Y',PXJ:'플러그인 더블 Y',PSJ:'플러그인 티',PTJ:'플러그인 티',PKJ:'플러그인 3분기'};
'PC PCF PL PLF PT PMM PMF PUC PUL PUT PY PG PGT PW'.split(' ').forEach(k=>add(R,'E'+k,'원터치 피팅 ('+S[k]+')','fit'));
Object.keys(S).forEach(k=>add(R,'M'+k,'원터치 피팅 ('+S[k]+')','fit'));
add(R,'MPPF','튜브 마개 (캡)','capt');add(R,'CAS','원터치 피팅 (카트리지)','cart');add(R,'ENSC,ENSF,EPSC','스피드 컨트롤러','spd');add(R,'GSC','눈금형 스피드 컨트롤러','spd');
add(R,'EPU','우레탄 튜브','tube');add(R,'EUC,EUC C','우레탄 코일 튜브','coil');add(R,'EHVU,EBUC','핸드 밸브','hand');add(R,'ECVPU,MCVPU','체크 밸브','chk');add(R,'MEVU,MEVS','급속 배기 밸브','quick');
add(R,'RPM','로터리 커플러','coup');add(R,'TSPM,TSP TM,TSP TS,TSP TP','TSP 커플러','coup');add(R,'LC2A,LC3A,OLC 2A,OLC 3A','라인 커플러 (여러 갈래)','coup','^@');
add(R,'CSA,CSA N,CSA H,CSA NH','쇼크 업소버','shock');add(R,'SBFF,SBMF,SBMM,SY','스테인리스 볼 밸브','ballv');add(R,'MF','에어 분배구','dist');
add(R,'HBB,HBD,HBM,HBM N','호스 밴드','band');add(R,'GSA,GSBD,GVA,GVBD,GOA,GOBD','압력 게이지','gauge');add(R,'BGNA,BGNB,BGNC','그리스 니플','grease');add(R,'BSC','황동 피팅','fitb');
add(R,'BMH,BMM,BFUL,BFUT,BFML,BMFU,BFMR,BFF,BHH,BMHL,BHUT,BFC,BHUY,BMML,BMP,BFZ,BFH,BMMU,BMRC,BMRL,BMRT,BYHC,BYHM,BYHL,BRLL,BRNUT,BRS,BRU,HNUT','황동 니플 (배관 이음쇠)','nip');
add(R,'ISNA,ISNB,ISNC,ISND,ISNE,ISNF,ISNS,IELA,IELB,IELC,IELD,IELE,IELS,IHB,IFA,IPA,IAPA,IHSA,ISMT,ISME','철 니플 (배관 이음쇠)','nip');
add(R,'SMH,SFF,SRFF,SMM,SFU,SFUL,SFUL45,SFRL,SFML,SFUT,SFRT,SMFU,SMP,SFC,SSN,SMN,SLN,SSF,SSP','스테인리스 니플 (배관 이음쇠)','nip');add(R,'SSNA,SELA,SSND','스테인리스 유압 니플 (배관 이음쇠)','nip');
// FLUIDFIT (POM 피팅 등)
const P={HPC:'수나사 직선',HPL:'수나사 엘보',HCF:'암나사 직선',HCJ:'스템 어댑터',HUC:'직선 유니온',HUL:'엘보 유니온',HUT:'티 유니온',HUY:'Y 분기',HLJ:'플러그인 엘보',HGJ:'플러그인 이경',HMM:'벌크헤드 유니온',HPP:'수 마개',HZA:'십자 유니온',HCBB:'바브 연결',HUFF:'암나사 이경',HCJB:'플러그인 바브',HLJB:'플러그인 바브 엘보',HRPL:'회전 수나사 엘보',HRPT:'회전 수나사 티',HRST:'회전 수나사 티',HRWT:'회전 수나사 Y',HTJ:'플러그인 티',HSJ:'플러그인 어댑터',HTWD:'3분기',HBU:'U자 연결',HBUJ:'플러그인 U자',HUTT:'분배기',HUCP:'직선 유니온',HULS:'엘보 유니온',HULP:'엘보 유니온'};
Object.keys(P).forEach(k=>add(R,k,'POM 피팅 ('+P[k]+')','pom'));
add(R,'HCP','POM 피팅용 잠금 클립','');add(R,'HMCP','POM 피팅용 고정 클립','');add(R,'HRT','POM 피팅용 스패너','');add(R,'HCAS F,HCAS H,HCAS P,PHCAS P','피팅용 카트리지','cart');
add(R,'HCVU','체크 밸브 (POM)','chk');add(R,'HCVB,HASV,HESV,HAAV','볼 밸브 (POM)','ballv');add(R,'PHBVU','볼 밸브 (PP)','ballv');add(R,'HSLB,HSLU,HSTB,HSTU','유량 조절 밸브 (POM)','fval');add(R,'HBMU','필터 여과기 (POM)','strn');add(R,'HACV','앵글 스톱 밸브 (무연 황동)','ballv');
add(R,'HTPL,HTPT,HTST,HTWT,HTUC,HTUL,HTUT,HTUY','고온·고압용 피팅 (PPSU)','fitgen');add(R,'PHPC,PHPL','PP 피팅','fitgen');add(R,'HCPL,HCUC,HCUT','PVDF 피팅','fitgen');
exports.FIRST=F;exports.LAST=R;
