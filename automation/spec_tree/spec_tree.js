// 품번 스펙 트리: (메이커, 품번, 품명) → 사양 카드. 품번 글자에서 읽은 값만 넣고, 못 읽은 것은 비워 둔다(추측 금지).
// 카드: {cls 대분류, kind 종류, shape 형상, a 튜브외경, b 상대쪽 튜브, th 나사종류, sz 나사크기, mat 재질, use 용도, no 못읽은이유}
const TH={'01':'1/8','02':'1/4','03':'3/8','04':'1/2'};
const INCH=/^(1\/8|5\/32|3\/16|1\/4|5\/16|3\/8|1\/2|5\/8|3\/4)$/;
const mm=s=>{ if(s==null) return null; if(INCH.test(s)) return s+'"'; const n=+s; return n>=2&&n<=25?'φ'+n:null; };
function thread(s){ let m;
  if((m=/^M(\d+)$/.exec(s))) return ['M','M'+m[1]];
  if((m=/^([GNR]?)(0[1-4])$/.exec(s))) return [{G:'G',N:'NPT',R:'R','':'R'}[m[1]],TH[m[2]]];
  if((m=/^(PT|R|NPT|N|PF|G)(\d\/\d)$/.exec(s))) return [{PT:'R',R:'R',NPT:'NPT',N:'NPT',PF:'G',G:'G'}[m[1]],m[2]];
  return null; }
function klass(name){ const n=name||'';
  const sh=(/\(([^)]*)\)\s*$/.exec(n)||[])[1]||'';
  if(/공구|부속|캡$|홀더/.test(n)) return ['배관','부속',n];
  if(/스피드 컨트롤러/.test(n)) return ['배관','스피드 컨트롤러',n];
  if(/체크 밸브|스톱 피팅|핸드 밸브|볼 밸브/.test(n)) return ['배관',(/체크 밸브|스톱 피팅|핸드 밸브|볼 밸브/.exec(n))[0],sh];
  if(/커플러/.test(n)&&!/원터치 피팅/.test(n)) return ['배관','커플러',sh];
  if(/마개/.test(n)) return ['배관','마개',n];
  if(/연결관/.test(n)) return ['배관','튜브 연결관',''];
  if(/튜브/.test(n)&&!/피팅/.test(n)) return ['배관','튜브',n];
  if(/피팅/.test(n)) return ['배관',/너트 체결|투터치/.test(n)?'너트 체결 피팅':'원터치 피팅',sh];
  if(/패드/.test(n)) return ['진공','진공 패드',n.replace(/ ?\(금구 부착\)/,'')];
  if(/이젝터/.test(n)&&!/소음기|센서/.test(n)) return ['진공','진공 이젝터',n];
  if(/센서/.test(n)) return ['센서','압력 센서',n];
  if(/필터/.test(n)) return ['진공','진공 필터',n];
  if(/소음기/.test(n)) return ['배관','소음기',sh];
  return ['기타',n.replace(/ ?\(.*/,'')||'미분류','']; }
// 앞글자로 형상이 정해지는데 품명 괄호에는 재질만 적힌 품목
const SHAPE={CDC:{BPC:'수나사 직선',BPL:'수나사 엘보',BPT:'수나사 티','SUS-PC':'수나사 직선','SUS-PL':'수나사 엘보','SUS-PUC':'직선 유니온','SUS-PUL':'엘보 유니온','SUS-PUT':'티 유니온',SMPC:'수나사 직선',SMPL:'수나사 엘보',SMPT:'수나사 티'},
 NITTA:{MEL:'수나사 엘보',MET:'수나사 티',MEST:'수나사 티'}};
function card(maker,pn,name){
  name=name||'';
  const [cls,kind,sh0]=klass(name); const c={maker,pn,name,cls,kind,shape:sh0};
  if(/스테인리스/.test(name)) c.mat='스테인리스'; else if(/황동/.test(name)) c.mat='황동';
  if(/2차전지/.test(name)) c.use='2차전지용'; else if(/클린/.test(name)) c.use='클린용'; else if(/소형/.test(name)&&kind==='원터치 피팅') c.use='소형';
  let m;
  if(maker==='CDC'){
    m=/^(PL45|[A-Z]+(?:-[A-Z]+)?)[\s-]*(.*)$/.exec(pn); if(!m) return c;
    c.pre=m[1]; if(SHAPE.CDC[m[1]]) c.shape=SHAPE.CDC[m[1]];
    let t=m[2].replace(/\((?:D|DC)\)$/,''), x;
    if((x=/\((\d)\)$/.exec(t))){ c.ports=+x[1]; t=t.replace(/\(\d\)$/,''); }   // PHT 06-01(3)의 (3): 연결구 수. 다르면 다른 물건
    if(/^PST$/.test(c.pre)) c.shape='수나사 티(직렬)';
    if((x=/^(\d+(?:\/\d+)?)(?:×([\d.]+))?(?:-([GN]?0[1-4]))?$/.exec(t))&&kind==='너트 체결 피팅'&&(x[2]||x[3])){ c.a=mm(x[1]); if(x[2]) c.id='φ'+x[2]; const h=x[3]&&thread(x[3]); if(h){ c.th=h[0]; c.sz=h[1]; }
      const N={CC:'수나사 직선',CL:'수나사 엘보',CT:'수나사 티',CUC:'직선 유니온',CUL:'엘보 유니온',CUT:'티 유니온'}[c.pre]; if(N) c.shape=N; } else
    if(kind==='튜브'){ if((x=/^(\d\d)(\d\d)(?:-|$)/.exec(t))){ c.a=mm(x[1]); c.id='φ'+(+x[2]/10); if(+x[2]/10>=+x[1]) delete c.id; } else c.a=mm(t); }
    else if((x=/^(\d+\/\d+|\d\d)[\s-]*([GNR]?0[1-4]|M\d+)C?$/.exec(t)) && !/^\d{4}$/.test(t)||(/나사/.test(c.shape)||/스피드|체크|스톱/.test(kind))&&(x=/^(\d\d)([GNR]?0[1-4]|M\d+)C?$/.exec(t))){
      if(/^(HVF|CVPF|HVM|NSCF|PVSF)$/.test(c.pre)) c.no='나사 쪽 순서가 달라 따로 봐야 함';
      else { c.a=mm(x[1]); const h=thread(x[2]); if(h){ c.th=h[0]; c.sz=h[1]; } } }
    else if((x=/^(\d\d)(\d\d)C?$/.exec(t))||(x=/^(\d\d)-(\d\d)C?$/.exec(t))&&/이경|유니온/.test(c.shape)){ c.a=mm(x[1]); c.b=mm(x[2]); }
    else if((x=/^(\d+\/\d+|\d\d)C?$/.exec(t))) c.a=mm(x[1]);
  } else if(maker==='NITTA'){
    m=(kind==='튜브'?/^([A-Z]+\d?-\d-)(.*)$/:/^((?:[A-Z]+45[A-Z]+|VS-E|VA-E|CSE-[A-Z]+|CP-[A-Z]+|(?:FC|SC|UCT|UC|UL|UT|ST|C|L|T)[124]N|[A-Z]+))(.*)$/).exec(pn); if(!m) return c;
    c.pre=m[1]; if(SHAPE.NITTA[m[1]]) c.shape=SHAPE.NITTA[m[1]]; if(/^(EST|AST|MEST|CSE-ST|CP-ST|ST[124]N)$/.test(m[1])) c.shape='수나사 티(직렬)';
    const Q={C:'수나사 직선',L:'수나사 엘보',T:'수나사 티',ST:'수나사 티',FC:'암나사 직선',UC:'직선 유니온',UL:'엘보 유니온',UT:'티 유니온'};
    let q=/^(?:CSE-|CP-)?([A-Z]+?)(?:[124]N)?$/.exec(m[1]); if(q&&Q[q[1]]&&/퀵실|케미피트/.test(name)&&!/나사|유니온/.test(c.shape)) c.shape=Q[q[1]];
    let t=m[2], x;
    if((x=/^(\d+\/\d+|\d+)(?:×([\d.]+))?(?:-((?:PT|R|NPT|N|PF)\d\/\d|M\d+))?(?:-(\d+\/\d+|\d+))?(?=$|[-A-Z])/.exec(t))){
      c.a=mm(x[1]); if(x[2]) c.id='φ'+x[2]; if(x[3]){ const h=thread(x[3]); c.th=h[0]; c.sz=h[1]; } if(x[4]&&!x[3]) c.b=mm(x[4]); }
    if(kind==='볼 밸브'&&(x=/^(\d+)-([FM])(\d\/\d)/.exec(t))){ c.a=mm(x[1]); c.shape=x[2]==='F'?'암나사':'수나사'; c.sz=x[3]; }
    if(kind==='스피드 컨트롤러') c.ctl=/-O(-|$)/.test(pn)?'미터아웃':/-I(-|$)/.test(pn)?'미터인':null;
  } else if(maker==='CONVUM'&&kind==='진공 패드'){
    m=/^([A-Z]+\d?B?)-(\d+(?:\.\d+)?)(?:X(\d+(?:\.\d+)?))?/.exec(pn);
    if(m){ c.pre=m[1]; c.mount=/금구/.test(name)?'금구 부착':'패드만'; if(/^PN|^PPG|^PCD/.test(m[1])) c.no='숫자가 지름이 아니라 번호'; else c.a='φ'+m[2]+(m[3]?'×'+m[3]:''); }
  }
  for(const k of ['a','b','id','th','sz']) if(c[k]==null) delete c[k];
  return c; }
// 카드가 대체 비교에 쓸 만큼 찼는가
function ready(c){
  if(c.kind==='원터치 피팅'||c.kind==='너트 체결 피팅'){ if(!c.a||!c.shape) return false; if(c.sz) return true; if(/이경/.test(c.shape)) return !!c.b; return /유니온/.test(c.shape); }
  if(c.kind==='튜브') return !!(c.a&&c.id); if(c.kind==='진공 패드') return !!c.a;
  if(c.kind==='스피드 컨트롤러'||c.kind==='체크 밸브'||c.kind==='스톱 피팅') return !!(c.a&&c.sz);
  return false; }
const key=c=>[c.kind,c.shape,c.ports||'',c.use||'',c.mat||'',c.a||'',c.b||'',c.id||'',c.th||'',c.sz||''].join('|');
module.exports={card,ready,key,klass,thread};
