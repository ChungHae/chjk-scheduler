// CDC · NITTA MOORE · CONVUM 품번 → [정규식, 이름, 쓰임 key]. 위에서부터 먼저 맞는 것.
// 출처: CDC PNEUMATICS Catalogue / NITTA General Catalog B-TU-19-E(품번 색인 p.205~208) / CONVUM 製品一覧·シリーズ別カタログ. 확인 안 된 코드는 넣지 않는다(빈칸).
const R={CDC:[],NITTA:[],CONVUM:[]};
const d=(codes,name,use,mk)=>codes.split(' ').forEach(c=>L.push([c,name,use])); let L=[];
// ── CDC: 코드 뒤에는 크기(숫자)나 나사(G·N·M+숫자)가 온다
const cdc=(c)=>new RegExp('^'+c+'[\\s-]*(?:[GNM]?\\d|\\([A-Z\\d])');
R.CDC.push([/^SUS-?\s?T?SP[\s-]*\d/,'스테인리스 커플러','coup'],[/^SUS-?\s?P(?:C|L|UL|UC|UT)[\s-]*[GM]?\d/,'스테인리스 원터치 피팅','fits'],
 [/^PH[\s-]*(?:20|30|40|400|600|800)(?!\d|[\s-]*-)/,'에어 커플러 (플러그)','coup'],[/^PA[\s-]*(?:0420|0425|0640|0860|1008|1209)(?!\d)/,'나일론 튜브','tube'],
 [/^UC(?:\s?C)?[\s-]*\d/,'우레탄 코일 튜브','coil'],[/^PL45[\s-]*[GN]?\d/,'원터치 피팅 (45° 엘보)','fit']);
d('PC MPC POC MPOC','원터치 피팅 (수나사 직선)','fit');d('PCF MPCF','원터치 피팅 (암나사 직선)','fit');d('PL MPL','원터치 피팅 (수나사 엘보)','fit');d('PLL MPLL PLLP','원터치 피팅 (수나사 긴 엘보)','fit');d('PLF MPLF','원터치 피팅 (암나사 엘보)','fit');
d('PT MPT PST','원터치 피팅 (수나사 티)','fit');d('PTF MPTF','원터치 피팅 (암나사 티)','fit');d('PWT','원터치 피팅 (수나사 Y)','fit');d('PXT','원터치 피팅 (수나사 더블 Y)','fit');d('PKD','원터치 피팅 (수나사 3분기)','fit');
d('PH MPH','원터치 피팅 (수나사 밴조)','fit');d('PHF MPHF','원터치 피팅 (암나사 밴조)','fit');d('PHL','원터치 피팅 (다단 유니버설 엘보)','fit');d('PHT','원터치 피팅 (유니버설 티)','fit');d('PA PAT','원터치 피팅 (수나사 분기)','fit');d('PAF','원터치 피팅 (암나사 분기)','fit');
d('PMM MPMM PMP','원터치 피팅 (벌크헤드 유니온)','fit');d('PMF MPMF','원터치 피팅 (벌크헤드 암나사)','fit');d('PLM','원터치 피팅 (벌크헤드 엘보)','fit');
d('PUC MPUC','원터치 피팅 (직선 유니온)','fit');d('PUL MPUL','원터치 피팅 (엘보 유니온)','fit');d('PUT MPUT','원터치 피팅 (티 유니온)','fit');d('PY MPY','원터치 피팅 (Y 유니온)','fit');d('PZA','원터치 피팅 (십자 유니온)','fit');
d('PG MPG','원터치 피팅 (이경 직선)','fit');d('PGT','원터치 피팅 (이경 티)','fit');d('PW MPW','원터치 피팅 (이경 Y)','fit');d('PKG','원터치 피팅 (이경 3분기)','fit');d('PXG','원터치 피팅 (이경 더블 Y)','fit');d('PMG','원터치 피팅','fit');
d('PLJ MPLJ','원터치 피팅 (플러그인 엘보)','fit');d('PGJ','원터치 피팅 (플러그인 이경)','fit');d('PYJ','원터치 피팅 (플러그인 Y)','fit');d('PWJ','원터치 피팅 (플러그인 이경 Y)','fit');d('PXJ','원터치 피팅 (플러그인 더블 Y)','fit');d('PSJ PTJ','원터치 피팅 (플러그인 티)','fit');d('PKJ','원터치 피팅 (플러그인 3분기)','fit');
d('PIJ PIG','튜브 연결관','fit');d('PCP MPCP','원터치 피팅 (커플러 플러그)','fit');d('PP','원터치 피팅용 마개 (플러그)','capp');d('PPF','튜브 마개 (캡)','capt');
d('NSC NSS MSC NSCF','스피드 컨트롤러 (엘보)','spd');d('NSF MSF NSFF','스피드 컨트롤러 (인라인)','spd');d('NSFB MSFB','스피드 컨트롤러 (패널 고정)','spd');d('ESC','급속 배기 스피드 컨트롤러','spdq');d('NSCP NSSP NSFP','잔압 배기 스피드 컨트롤러','spdr');d('PVSC PVSF','파일럿 체크 밸브 스피드 컨트롤러','spdp');
d('HVC HVM HVF HVU HSV','핸드 밸브','hand');d('HBVU HBVU-S','볼 밸브','ball');d('SPC SPL SPU SPUM','스톱 피팅','stopf');d('CVPC CVPF CVPU CVFF','체크 밸브','chk');
d('SMPC SMPL SMPT','2차전지용 원터치 피팅','fit');d('SMSC SMSF','2차전지용 스피드 컨트롤러','spd');d('BPC BPL BPT BUC BUL BUT','황동 원터치 피팅','fitb');d('CK GCK FCK','투터치 피팅 (수지)','fit2');d('CC CL CT CUC CUL CUT','투터치 피팅 (황동)','fit2');d('CSM CSN NUT','투터치 피팅 부속','');
d('ST STM','소음기 (수지)','sil');d('STB STC','소음기 (금속)','sil');d('PU','우레탄 튜브','tube');d('PE','폴리에틸렌 튜브','tube');d('ETC','튜브 커터','tcut');d('CA CAF CB','에어건','blow');d('OEL','쿨런트 호스 (오일 분사 라인)','cooll');
d('SH SM SF SN BSH BSM BSF KSH KSM KSF OSH OSM OSF OSN HSH HSM HSF HSN','에어 커플러 (소켓)','coup');d('PM PF PN BPH BPM BPF KPH KPM KPF HPH HPM HPF HPN','에어 커플러 (플러그)','coup');d('LC OLC','라인 커플러 (여러 갈래)','coup');d('SP TSP','커플러 (SP형)','coup');
d('BCC BCL BCLL BHC BHL BHLL','소형 피팅','fitm');
d('BP','소형 피팅용 마개','');
L.forEach(x=>R.CDC.push([cdc(x[0]),x[1],x[2]]));
// ── NITTA MOORE
const F={AAL:'어댑터 엘보',C:'수나사 직선',CC:'튜브 캡',FC:'암나사 직선',FL:'암나사 엘보',L:'수나사 엘보',LB:'유니버설 엘보',LL:'수나사 긴 엘보',LTB:'3단 유니버설 엘보',LWB:'2단 유니버설 엘보',LY:'분기 엘보',LYB:'유니버설 분기 엘보',MA:'매니폴드',MB:'매니폴드',PC:'패널 고정 유니온',PFC:'패널 고정 암나사',PL:'패널 고정 엘보',R:'이경 직선',ST:'수나사 티',T:'수나사 티',TC:'튜브 관통형',UC:'직선 유니온',UL:'엘보 유니온',ULY:'분기 엘보 유니온',UT:'티 유니온',UWY:'더블 Y 유니온',Y:'수나사 Y',YA:'Y 플러그',YB:'Y 유니온'};
const N=(re,n,u)=>R.NITTA.push([re,n,u]);
N(/^U2(?:-\d|$)/,'우레탄 튜브','tube');N(/^U1(?:-\d|$)/,'우레탄 튜브 (고압용)','tube');N(/^U5(?:-\d|$)/,'초유연 우레탄 튜브','tube');N(/^N2(?:-\d|$)/,'나일론 튜브','tube');N(/^N5(?:-\d|$)/,'연질 나일론 튜브','tube');N(/^N1(?:-\d|$)/,'경질 나일론 튜브','tube');
N(/^TES-\d-/,'불소수지 2층 튜브','tubep');N(/^FUK-\d-/,'난연 튜브','tubef');N(/^FS-\d-/,'난연 튜브','tubef');N(/^FWU?-\d-/,'난연 2층 튜브','tubef');N(/^UE-\d-/,'도전성 우레탄 튜브','tubea');N(/^1300(?!\d)/,'형상 유지 튜브 (DK)','tubek');N(/^PB-\d-/,'폴리부텐 튜브','tubeb');N(/^ES-\d-/,'대전 방지 클린 튜브','tubec');N(/^P[LN]-\d-/,'폴리올레핀 클린 튜브','tubec');N(/^TA-\d-/,'불소수지 튜브 (PFA)','tubep');N(/^TP-\d-/,'불소수지 튜브 (FEP)','tubep');
N(/^(?:UC|USC)-\d/,'우레탄 코일 튜브','coil');N(/^UMC-?\d/,'우레탄 코일 튜브 (여러 가닥)','coil');N(/^UML-?\d/,'우레탄 다심 튜브','tubem');N(/^S\d\/\d+-O[RL]-/,'나일론 코일 튜브','coil');N(/^1213(?!\d)/,'묶음 튜브','tubem');
N(/^ESC\d.*-C1SG/,'클린용 스피드 컨트롤러 (케미피트)','spd');N(/^ESU\d.*-C1SG/,'클린용 스피드 컨트롤러 (케미피트 · 인라인)','spd');
Object.keys(F).sort((a,b)=>b.length-a.length).forEach(k=>{ const z=k==='AAL'?'[AE]AL':'[AE]'+k; const f=(suf,n,u)=>N(new RegExp('^'+z+'\\d'+suf),n+' ('+F[k]+')',u); f('.*-C1S?$','클린용 원터치 피팅 케미피트','fitc'); f('.*-M$','소형 원터치 피팅 푸시원','fit'); f('','원터치 피팅 푸시원','fit'); });
N(/^[AE]45L\d/,'원터치 피팅 푸시원 (45° 엘보)','fit');N(/^ME(?:L|ST|T|UC|UL|UT)\d/,'황동 원터치 피팅 푸시원','fit');N(/^BC\d/,'원터치 피팅용 마개 (플러그)','capp');N(/^EN\d/,'튜브 연결관 (니플)','fit');
N(/^AS[CDU]\d/,'스피드 컨트롤러','spd');N(/^AN[CU]\d/,'스로틀 밸브','thr');N(/^[EQ]MV[ABC]\d/,'소형 밸브','thr');N(/^V[SA]-[A-Z]\d/,'볼 밸브','ball');N(/^ECV\d/,'밸브 내장 피팅','stopf');N(/^S?10[13][A-Z-]/,'소형 커플러 (Q.D.C)','coup');
N(/^(?:UCT|SC|FC|ST|UC|UL|UT|C|L|T)[124]N\d.*-S$/,'너트 체결 피팅 퀵실 (스테인리스)','fitsi');N(/^(?:UCT|SC|FC|ST|UC|UL|UT|C|L|T)[124]N\d/,'너트 체결 피팅 퀵실 (황동)','fiti');N(/^4A0[1-8]-/,'너트 체결 피팅 퀵실 (인서트리스)','fiti');N(/^(?:DC|DL|DT|UDC|UDT|DUT|DUP)\d/,'DK 튜브용 피팅 퀵실','fiti');N(/^S\d\/\d+-(?:M|ES|FS)\d/,'나일론 코일 튜브용 피팅 퀵실','fiti');N(/^(?:N(?:4|6|8|1[0-9]|\d\/\d+)(?:-S)?|(?:M?SN|SS|SI)\d+(?:\/\d+)?)$/,'퀵실 피팅 부속','');
N(/^CSE-(?:C|FC|L|T|ST|UC|UL|UT|UCT)\d/,'클린용 스테인리스 피팅 케미피트','fitsi');N(/^(?:(?:330|3A0)-|CSAN)\d/,'케미피트 CSE 부속','');N(/^CP-(?:C|L|T|ST|UC|UL|UT)\d/,'클린용 수지 피팅 케미피트','fitc');N(/^CP[INS]\d/,'케미피트 CP 부속','');N(/^CP(?:FW|P)?\d/,'스패터 캡','spat');
N(/^(?:BUVL|BUVT|BAN|BAB|BBP|BL|BT|BN)-?M?\d/,'바브 피팅 (소형)','fitm');N(/^TC0[14]|^HC03/,'튜브 커터','tcut');N(/^TC0[23]U?/,'난연 튜브 피복 제거 공구','');N(/^HPN\d/,'스피드 컨트롤러 부속','');N(/^PTR-\d/,'튜브 릴','');N(/^EOT/,'튜브 분리 공구','trel');
// ── CONVUM (국내 품번은 앞에 B 가 붙기도 한다 → 모듈에서 B 를 떼고 한 번 더 찾는다)
const C=(re,n,u)=>R.CONVUM.push([re,n,u]);
C(/^PYKG?-/,'파우치 개봉용 진공 패드','pad');C(/^PK2L-/,'고내구 진공 패드 (장원형)','pad');C(/^PK2B-/,'고내구 진공 패드 (주름형)','pad');C(/^PK2-/,'고내구 진공 패드 (평형)','pad');C(/^PNG?-13[234]B/,'필름용 진공 패드 (주름형)','pad');
const P={FO:'홈붙이 평형 진공 패드',BO:'홈붙이 주름형 진공 패드',CD:'링 진공 패드',F:'평형 진공 패드',A:'박형 진공 패드',B:'2단 주름 진공 패드',J:'박형 2단 주름 진공 패드',C:'3단 주름 진공 패드',U:'회전형 진공 패드',D:'스펀지 진공 패드',N:'필름용 진공 패드',W:'장원형 진공 패드',R:'원통물용 진공 패드',E:'변형 방지 진공 패드',M:'별 모양 진공 패드',L:'다단 주름 진공 패드',Q:'회전 방지 진공 패드',H:'구형 평형 진공 패드',K:'진공 패드',P:'극소형 진공 패드'};
Object.keys(P).forEach(k=>{ C(new RegExp('^(?:P'+k+'G|P'+(k==='P'?'PH':k+'GB')+')-?\\d'),P[k],'pad'); C(new RegExp('^P'+k+'[TY]K[A-Z]?-?\\d'),P[k]+' (금구 부착)','pad'); C(new RegExp('^NAP'+k+'[TY][SH]?[A-Z]{0,2}-?\\d'),P[k]+' (버퍼 금구 부착)','pad'); });
C(/^PDH-\d/,P.D,'pad');C(/^PD[TY]M-\d/,P.D+' (금구 부착)','pad');C(/^PCD(?:J|M|JM|JF|F)?-\d/,P.CD,'pad');C(/^PKMG-\d/,P.K,'pad');C(/^PSS-L\d+-P[A-Z]+-/,'진공 패드 (소형 버퍼 금구 부착)','pad');C(/^HGL-\d/,'위생용 진공 패드','pad');C(/^TN-P/,'진공 패드 고정 나사','');
C(/^CVA2-?/,'다기능 진공 이젝터','eject');C(/^CVF-\d/,'필터 일체형 진공 이젝터','eject');C(/^CVZF?-?\d/,'대유량 진공 이젝터','eject');C(/^CV-\d/,'진공 이젝터 (기본형)','eject');C(/^MCV-\d/,'경량 수지 진공 이젝터','eject');C(/^MCA-\d/,'인라인 진공 이젝터','eject');C(/^CCV/,'초소형 진공 이젝터','eject');C(/^NCV[123]/,'진공 이젝터','eject');C(/^SC1/,'10mm 폭 다기능 진공 이젝터','eject');C(/^SC2/,'소형 다기능 진공 이젝터','eject');C(/^SC3/,'중형 다기능 진공 이젝터','eject');C(/^MC10/,'에너지 절약형 진공 이젝터','eject');C(/^MC22/,'20mm 폭 다기능 진공 이젝터','eject');C(/^MC42/,'10mm 폭 진공 이젝터 유니트','eject');C(/^MC72/,'대형 다기능 진공 이젝터','eject');C(/^EC1/,'기계식 다기능 진공 이젝터','eject');C(/^HFV-\d/,'고유량 진공 이젝터','eject');C(/^MVE-\d/,'물세척 가능 진공 이젝터','eject');C(/^HDV-020/,'고진공 이젝터','eject');
C(/^MPS-?ACC/,'압력 센서 부속','');C(/^MPS-?[A-Z]{0,2}10(?!\d)/,'밸브 제어 겸용 압력 센서','psen');C(/^MVS-?C?20[12]/,'밸브 제어 겸용 압력 센서','psen');C(/^MPS-?[A-Z]{0,2}(?:9|23)(?!\d)/,'이젝터용 압력 센서','psen');C(/^MVS-?030/,'이젝터용 압력 센서','psen');C(/^MPS-?[A-Z]{0,2}3[45](?!\d)/,'디지털 압력 센서','psw');C(/^MPS-?[A-Z]{0,2}42(?!\d)/,'미차압 센서','psen');C(/^MPS-?[A-Z]{0,2}60(?!\d)/,'건전지식 압력 센서','psen');C(/^MPS-?[A-Z]{0,2}81(?!\d)/,'압력 센서 헤드','psen');C(/^MPS-?[A-Z]{0,2}7[148](?!\d)/,'분리형 압력 센서','psen');C(/^CVA-V/,'기계식 압력 스위치','pswm');
C(/^VF-\d/,'진공 필터','vfil');C(/^VFL-/,'인라인 진공 필터','vfil');C(/^CH-01/,'진공용 체크 밸브','chk');C(/^FPV/,'낙하 방지 체크 밸브','');C(/^MS(?:[SML]-\d|6-\d)/,'이젝터용 소음기','sil');C(/^MPV[34]2/,'진공 전환 밸브','vsw');C(/^COPS?-\d/,'비접촉 패드','ncon');C(/^LFK/,'리프팅 패드','');C(/^[TM]KY-/,'소형 에어 실린더','cyl');
C(/^SGB/,'벌룬 핸드','ghand');C(/^SGPE/,'전동 진공 그리퍼','vhand');C(/^SGE/,'전동 흡착 핸드','vhand');C(/^SGP-H/,'포대용 진공 핸드','vhand');C(/^SGP/,'로봇용 진공 그리퍼','vhand');C(/^SGR/,'포대용 진공 핸드','vhand');C(/^SGS/,'대구경 패드 핸드','vhand');C(/^SGH/,'로봇용 다기능 핸드','vhand');C(/^SGC/,'피킹 패드','');C(/^CRK/,'로봇 핸드 키트 부품','');C(/^CDV-|^CRV-(?:16|25)/,'소형 진공 펌프','vpump');
const U={coil:'용수철처럼 늘어났다 줄어드는 공압 튜브',capp:'쓰지 않는 튜브 구멍을 막는 부품',capt:'튜브 끝을 막는 부품',spdr:'실린더 속도를 맞추고 남은 공기를 빼 주는 밸브',hand:'손으로 여닫고, 잠그면 출구 쪽 남은 공기를 빼 주는 밸브',ball:'손잡이를 돌려 배관을 여닫는 밸브',stopf:'튜브를 빼면 공기가 자동으로 막히는 이음쇠',fitb:'불꽃과 열에 강한 황동 재질의 튜브 이음쇠',fit2:'튜브를 끼우고 너트로 조여, 진동이 있는 곳에 쓰는 이음쇠',cooll:'공작기계에서 절삭유를 원하는 방향으로 뿌리는 호스',fitm:'좁은 곳에 쓰는 소형 튜브 이음쇠',
tubek:'구부린 모양이 그대로 유지되는 튜브',tubeb:'고온 살균이 필요한 식품 기계에 쓰는 튜브',tubec:'클린룸 등 청정 배관에 쓰는 튜브',tubem:'튜브 여러 가닥을 하나로 묶은 배관용 튜브',thr:'공기량을 손으로 조절하는 밸브',spat:'용접 불꽃으로부터 피팅 연결부를 보호하는 덮개',vsw:'진공을 켜고 끄는 밸브',ghand:'부풀어 오르는 고무로 물건을 잡는 로봇 핸드',vhand:'진공으로 물건을 흡착해 옮기는 로봇 핸드',vpump:'전기 모터로 진공을 만드는 펌프'};
module.exports={R,U};
