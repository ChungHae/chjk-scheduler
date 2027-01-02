// 충해전기 사내전산 — 메일 발송 + 대성산업 WMIS 발주 중계 Worker (Cloudflare Workers)  v4 (2026-12-22: 대성 코드 없는 품번 = 임시품번 줄로 발주) · v3 (2026-11-13: /wmis/* 추가)
// v15 (2027-01-02: /smc/stock 에 lot — SMC LOT관리품 표시) · v14 (2026-12-30: 한국SMC 품번 상세 재고 /smc/detail — 조합가능·국내생산가능품·공급불가) · v13 (2026-12-29: 한국SMC 대체 후보 /smc/alt · 품번 사양 /smc/spec) · v12 (2026-12-29: 한국SMC 재고정보 /smc/stock) · v11 (2026-12-29: CDC 발주 뒤 확정된 주문까지 대조) · v10 (2026-12-29: CDC 확정된 주문 /cdc/confirmed) · v9 (2026-12-28: CDC 발주 /cdc/order) · v8 (2026-12-28: CDC 웹발주 조회 /cdc/* — 가격·재고·매입내역·세금계산서·외상매입금·주문목록) · v7 (2026-12-28: 메일 서버 접속이 안 되면 다시 접속 — 최대 3번) · v6 (2026-12-28: 전자세금계산서 자동 발행 /tax/* — 팝빌 API) · v5 (2026-12-24: 대성 주문현황)
// v2 (2026-10-17: 서울·화성 발신 계정 2개)
// 사내전산(chunghae.github.io/chjk-scheduler) 의 [메일 보내기] 가 이 Worker 를 호출하면
// 네이버 웍스 SMTP(smtp.worksmobile.com) 로 서울(chjk@chjk.co.kr) 또는 화성(hs-chjk@chjk.co.kr) 계정에서 메일을 보낸다.
//
// 설정(Workers 대시보드 > 설정 > 변수 및 보안 비밀):
//   SMTP_USER     = chjk@chjk.co.kr              (보안 비밀) — 서울 발신 계정
//   SMTP_PASS     = 그 계정의 네이버 웍스 '외부 앱 비밀번호' (보안 비밀)
//   SMTP_USER_HS  = hs-chjk@chjk.co.kr           (보안 비밀) — 화성 발신 계정 (선택)
//   SMTP_PASS_HS  = 그 계정의 외부 앱 비밀번호     (보안 비밀)
//   MAIL_KEY      = 사내전산이 보낼 때 붙이는 열쇠 (보안 비밀, 아무 긴 문자열 — 사내전산 메일 설정에 같은 값을 넣는다)
//   SMTP_HOST / SMTP_PORT / SMTP_SECURE(on|starttls|off) / ALLOW_ORIGIN  (선택)
//
// 요청: POST /send  (헤더 X-Mail-Key: <MAIL_KEY>)
//   { "account":"seoul"|"hs",  "to":"a@b.com, c@d.com", "cc":"", "subject":"…", "text":"…", "html":"<p>…</p>",
//     "fromName":"충해전기㈜ 김재성", "replyTo":"",
//     "attachments":[ { "name":"견적서 X.pdf", "type":"application/pdf", "b64":"JVBERi0…" } ] }
//   account 가 없으면 seoul. hs 인데 SMTP_USER_HS 가 없으면 오류.
// 응답: { ok:true, id:"<message-id>", from:"hs-chjk@chjk.co.kr" }  /  { ok:false, error:"…" }
// ── v3 대성 WMIS (같은 열쇠 X-Mail-Key) ──
//   POST /wmis/ping   {cred:{id,pw}}                         → { ok, user, cust, deliv }  (실제 로그인 시험)
//   POST /wmis/lookup {cred, items:[{pn,qty}]}                → { ok, items:[…], deliv }
//   POST /wmis/order  {cred, deli, deliDate, remk, items:[{code,qty,pn}], dryRun?} → { ok, orderNo }
//   대성 아이디·비밀번호: Worker 변수 WMIS_ID / WMIS_PW 가 있으면 그것, 없으면 사내전산 [대성 설정]에서 보낸 cred.
//   요청마다 새로 로그인하고 세션은 보관하지 않는다. 비밀번호는 응답·로그에 남기지 않는다.
// ── v6 전자세금계산서 (팝빌 → 국세청 홈택스, 같은 열쇠 X-Mail-Key) ──
//   POPBILL_LINKID / POPBILL_SECRETKEY = 팝빌 연동신청 때 메일로 받은 값 (보안 비밀)
//   POPBILL_LIVE = on 이면 실제 발행. 없거나 다른 값이면 팝빌 테스트 환경(국세청 신고 안 됨, 거래처 메일도 보내지 않음)
//   POST /tax/ping   {branch}                       → { ok, live, point, unitCost, certExpire, certError }
//   POST /tax/issue  {branch, key, inv, live?, late?} → { ok, live, nts, existed? }   같은 key 는 한 번만 발행된다
//   POST /tax/info   {branch, keys:[…≤50]}          → { ok, live, items:[{key,stateCode,nts,…}] }
//   POST /tax/cancel {branch, key, memo}            → { ok, live }   국세청 전송 전에만 된다
//   POST /tax/url    {branch, what:'view'|'cert'|'charge', key?} → { ok, url }   30초짜리 주소
// ── v8 CDC 웹발주 (order.cdcpneumatics.com, 같은 열쇠 X-Mail-Key) — /cdc/order 말고는 조회만 ──
//   CDC 아이디·비밀번호: Worker 변수 CDC_ID / CDC_PW 가 있으면 그것, 없으면 사내전산 [CDC 설정]에서 보낸 cred.
//   POST /cdc/ping      {cred}                    → { ok, user, cust }
//   POST /cdc/item      {cred, q}                 → { ok, items:[{name,code,price,stock,box}] }   품번 일부로 찾기(최대 10)
//   POST /cdc/items     {cred, pns:[…≤30]}        → { ok, items:[{pn,found,name,code,price,stock,box}] } 품번 그대로
//   POST /cdc/purchases {cred, from, to}          → { ok, rows:[{grp1,grp2,pn,taxDate,specDate,kind,qty,outQty,unit,price,cur,amt,vat,memo}] }
//   POST /cdc/taxbills  {cred, from, to}          → { ok, rows:[{date,desc,amt,vat,total,slip,nts}] }
//   POST /cdc/payable   {cred, from, to}  (YYYY/MM) → { ok, groups:[{title,rows:[[label,value]]}] }
//   POST /cdc/orders    {cred, from, to}          → { ok, orders:[…] }
//   POST /cdc/confirmed {cred, from, to}          → { ok, orders:[{no,date,arrive,direct…,items:[{code,pn,qty,price,amt,vat,total,memo}],sum}] }   (v10, 확정된 주문)
//   POST /cdc/order     {cred, items:[{code,pn,qty,memo}], chulDate, remk, direct?:{cust,tel,addr}, dryRun?}   (v9)
//        → { ok, orderNo, confirmed?, verified, warn? }  저장 = 주문 접수. 저장 뒤 CDC 에서 그 주문을 다시 읽어 품목·수량을 맞춰 본다.
//          바로 확정된 주문은 confirmed:true 이고 orderNo 가 빈다 (CDC 확정 현황 화면에 주문번호가 없다).
//        → { ok:false, unknown:true, error }  저장됐는지 알 수 없음 — 다시 보내기 전에 CDC 주문현황을 확인해야 한다.
//   요청마다 새로 로그인하고 세션은 보관하지 않는다. 비밀번호는 응답·로그에 남기지 않는다.
// ── v12 한국SMC 재고정보 (www.smckorea.co.kr, 로그인 없는 공개 페이지, 같은 열쇠 X-Mail-Key) — 조회만 ──
//   POST /smc/stock {items:[{pn,qty}…≤100]} → { ok, items:[{pn,qty,stock:'여유'|'부족'|'없음'|'',check:'정품번'|…,old,consign}] }
//   POST /smc/alt   {pn,qty,add:[pn…],find} → { ok, found, items:[{…/smc/stock 과 같은 칸, cand}] }  첫 줄 = 원품, find:false 면 후보를 찾지 않고 add 만 조회
//   POST /smc/spec  {pns:[…≤8]} → { ok, spec:{ 품번:[[구분,모델번호,모델사양]…] } }  SMC 쪽이 품번당 2~4초 걸려 재고와 나눠 받는다
//   stock = 대전 물류창고에 그 수량이 있는지. 납기 날짜는 이 페이지에 없다.
// GET /ping → { ok:true, user:"ch***@chjk.co.kr", accounts:{ seoul:"ch***@…", hs:"hs***@…"|null } }

import { connect } from 'cloudflare:sockets';

export default {
  async fetch(request, env) {
    const origin = env.ALLOW_ORIGIN || 'https://chunghae.github.io';
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Mail-Key, X-Wmis-Key',
      'Access-Control-Max-Age': '86400',
    };
    const json = (obj, status) => new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors) });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    const ACC = {
      seoul: { user: env.SMTP_USER, pass: env.SMTP_PASS, label: '서울' },
      hs:    { user: env.SMTP_USER_HS, pass: env.SMTP_PASS_HS, label: '화성' },
    };
    if (url.pathname.indexOf('/wmis/') === 0) {   // v3: 대성 WMIS 중계
      if (!env.MAIL_KEY || (request.headers.get('X-Mail-Key') || request.headers.get('X-Wmis-Key')) !== env.MAIL_KEY) return json({ ok: false, error: '열쇠(X-Mail-Key)가 맞지 않습니다' }, 401);
      if (request.method !== 'POST') return json({ ok: false, error: 'POST 만 됩니다' }, 405);
      let wb; try { wb = await request.json(); } catch (e) { return json({ ok: false, error: 'JSON 본문이 아닙니다' }, 400); }
      const c = (wb && wb.cred) || {};
      const cred = { id: env.WMIS_ID || String(c.id || '').trim(), pw: env.WMIS_PW || String(c.pw || '') };
      if (!cred.id || !cred.pw) return json({ ok: false, error: '대성 아이디·비밀번호가 없습니다 — 사내전산 [대성 설정]에서 넣어 주세요' }, 400);
      try {
        const s = await wmisLogin(cred);
        const p = url.pathname.slice(6);
        if (p === 'ping') { const deliv = await getDeliv(s).catch(() => null); return json({ ok: true, user: mask(cred.id), cust: s.sess.userName || s.sess.userId || '', deliv }); }
        if (p === 'lookup') return json(await doLookup(s, wb));
        if (p === 'order') return json(await doOrder(s, wb));
        if (p === 'orders') return json(await doOrders(s, wb));          // v5: 주문현황 목록
        if (p === 'orderDetails') return json(await doOrderDetails(s, wb)); // v5: 주문 세부내역(최대 15건)
        return json({ ok: false, error: 'not found' }, 404);
      } catch (e) { return json({ ok: false, error: String(e && e.message || e) }, 502); }
    }
    if (url.pathname.indexOf('/cdc/') === 0) {   // v8: CDC 웹발주 조회
      if (!env.MAIL_KEY || request.headers.get('X-Mail-Key') !== env.MAIL_KEY) return json({ ok: false, error: '열쇠(X-Mail-Key)가 맞지 않습니다' }, 401);
      if (request.method !== 'POST') return json({ ok: false, error: 'POST 만 됩니다' }, 405);
      let cb; try { cb = await request.json(); } catch (e) { return json({ ok: false, error: 'JSON 본문이 아닙니다' }, 400); }
      const c = (cb && cb.cred) || {};
      const cred = { id: env.CDC_ID || String(c.id || '').trim(), pw: env.CDC_PW || String(c.pw || '') };
      if (!cred.id || !cred.pw) return json({ ok: false, error: 'CDC 아이디·비밀번호가 없습니다 — 사내전산 [CDC 설정]에서 넣어 주세요' }, 400);
      try {
        const run = CDC_ROUTES[url.pathname.slice(5)];
        if (!run) return json({ ok: false, error: 'not found' }, 404);
        const s = await cdcLogin(cred);
        return json(await run(s, cb, cred));
      } catch (e) { return json({ ok: false, error: String(e && e.message || e) }, 502); }
    }
    if (url.pathname === '/smc/stock') {   // v12: 한국SMC 재고정보
      if (!env.MAIL_KEY || request.headers.get('X-Mail-Key') !== env.MAIL_KEY) return json({ ok: false, error: '열쇠(X-Mail-Key)가 맞지 않습니다' }, 401);
      if (request.method !== 'POST') return json({ ok: false, error: 'POST 만 됩니다' }, 405);
      let sb; try { sb = await request.json(); } catch (e) { return json({ ok: false, error: 'JSON 본문이 아닙니다' }, 400); }
      try { return json(await smcStock(sb && sb.items)); } catch (e) { return json({ ok: false, error: String(e && e.message || e) }, 502); }
    }
    if (url.pathname === '/smc/detail') {   // v14: 품번 상세의 재고 칸 (조합가능 · 국내생산가능품 · 공급불가)
      if (!env.MAIL_KEY || request.headers.get('X-Mail-Key') !== env.MAIL_KEY) return json({ ok: false, error: '열쇠(X-Mail-Key)가 맞지 않습니다' }, 401);
      if (request.method !== 'POST') return json({ ok: false, error: 'POST 만 됩니다' }, 405);
      let db; try { db = await request.json(); } catch (e) { return json({ ok: false, error: 'JSON 본문이 아닙니다' }, 400); }
      try { return json(await smcDetail(db || {})); } catch (e) { return json({ ok: false, error: String(e && e.message || e) }, 502); }
    }
    if (url.pathname === '/smc/alt' || url.pathname === '/smc/spec') {   // v13: 재고 없는 품번의 대체 후보 · 품번 사양
      if (!env.MAIL_KEY || request.headers.get('X-Mail-Key') !== env.MAIL_KEY) return json({ ok: false, error: '열쇠(X-Mail-Key)가 맞지 않습니다' }, 401);
      if (request.method !== 'POST') return json({ ok: false, error: 'POST 만 됩니다' }, 405);
      let ab; try { ab = await request.json(); } catch (e) { return json({ ok: false, error: 'JSON 본문이 아닙니다' }, 400); }
      try { return json(await (url.pathname === '/smc/alt' ? smcAlt : smcSpec)(ab || {})); } catch (e) { return json({ ok: false, error: String(e && e.message || e) }, 502); }
    }
    if (url.pathname.indexOf('/tax/') === 0) {   // v6: 전자세금계산서 (팝빌)
      if (!env.MAIL_KEY || request.headers.get('X-Mail-Key') !== env.MAIL_KEY) return json({ ok: false, error: '열쇠(X-Mail-Key)가 맞지 않습니다' }, 401);
      if (request.method !== 'POST') return json({ ok: false, error: 'POST 만 됩니다' }, 405);
      let tb; try { tb = await request.json(); } catch (e) { return json({ ok: false, error: 'JSON 본문이 아닙니다' }, 400); }
      try {
        const run = TAX_ROUTES[url.pathname.slice(5)];
        if (!run) return json({ ok: false, error: 'not found' }, 404);
        return json(await run(pbOpen(env, tb.branch), tb));
      } catch (e) { return json({ ok: false, code: (e && e.pbCode) || 0, error: String(e && e.message || e) }, 502); }
    }
    if (request.method === 'GET' && url.pathname === '/ping') return json({ ok: true, user: env.SMTP_USER ? maskUser(env.SMTP_USER) : null, accounts: { seoul: ACC.seoul.user ? maskUser(ACC.seoul.user) : null, hs: ACC.hs.user ? maskUser(ACC.hs.user) : null } });
    if (request.method !== 'POST' || url.pathname !== '/send') return json({ ok: false, error: 'not found' }, 404);
    if (!env.MAIL_KEY || request.headers.get('X-Mail-Key') !== env.MAIL_KEY) return json({ ok: false, error: '열쇠(X-Mail-Key)가 맞지 않습니다' }, 401);

    let body;
    try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'JSON 본문이 아닙니다' }, 400); }
    const acctKey = (body.account === 'hs') ? 'hs' : 'seoul';
    const acct = ACC[acctKey];
    if (!acct.user || !acct.pass) return json({ ok: false, error: acctKey === 'hs' ? '화성 발신 계정(SMTP_USER_HS / SMTP_PASS_HS)이 Worker 에 설정되지 않았습니다' : 'SMTP_USER / SMTP_PASS 가 설정되지 않았습니다' }, 500);
    const to = splitAddrs(body.to), cc = splitAddrs(body.cc), bcc = splitAddrs(body.bcc);
    if (!to.length) return json({ ok: false, error: '받는 사람이 없습니다' }, 400);
    const bad = to.concat(cc, bcc).find(a => !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(a));
    if (bad) return json({ ok: false, error: '주소 형식이 이상합니다: ' + bad }, 400);
    const atts = Array.isArray(body.attachments) ? body.attachments : [];
    let total = 0; for (const a of atts) total += (a && a.b64 ? a.b64.length : 0);
    if (total > 18 * 1024 * 1024) return json({ ok: false, error: '첨부가 너무 큽니다 (최대 약 13MB)' }, 413);

    try {
      const mime = buildMime({
        from: acct.user, fromName: body.fromName || '', replyTo: body.replyTo || '',
        to, cc, subject: body.subject || '(제목 없음)', text: body.text || '', html: body.html || '', attachments: atts,
      });
      await smtpSend(env, acct, to.concat(cc, bcc), mime.raw);
      return json({ ok: true, id: mime.id, from: acct.user });
    } catch (e) {
      return json({ ok: false, error: String(e && e.message || e) }, 502);
    }
  },
};

function maskUser(u) { const i = u.indexOf('@'); return i > 1 ? u.slice(0, 2) + '***' + u.slice(i) : '***'; }
function splitAddrs(s) { return String(s || '').split(/[,;\s]+/).map(x => x.trim()).filter(Boolean); }

// ── MIME ─────────────────────────────────────────────────────────────────
function b64utf8(s) { return btoa(String.fromCharCode(...new TextEncoder().encode(s))); }
function encWord(s) { return /^[\x20-\x7e]*$/.test(s) ? s : '=?UTF-8?B?' + b64utf8(s) + '?='; }
function wrap76(b64) { return b64.replace(/.{1,76}/g, '$&\r\n'); }
function fold(s) { return s; }
function buildMime(m) {
  const id = '<' + Date.now().toString(36) + '.' + Math.random().toString(36).slice(2, 10) + '@' + (m.from.split('@')[1] || 'chjk.co.kr') + '>';
  const bnd = 'chjk_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  const alt = 'alt_' + Math.random().toString(36).slice(2);
  const fromHdr = m.fromName ? encWord(m.fromName) + ' <' + m.from + '>' : m.from;
  const H = [];
  H.push('From: ' + fromHdr);
  H.push('To: ' + m.to.join(', '));
  if (m.cc.length) H.push('Cc: ' + m.cc.join(', '));
  if (m.replyTo) H.push('Reply-To: ' + m.replyTo);
  H.push('Subject: ' + encWord(m.subject));
  H.push('Date: ' + new Date().toUTCString().replace('GMT', '+0000'));
  H.push('Message-ID: ' + id);
  H.push('MIME-Version: 1.0');
  const hasAtt = m.attachments.length > 0;
  const text = m.text || (m.html ? m.html.replace(/<[^>]+>/g, '') : '');
  const html = m.html || ('<pre style="font-family:inherit;white-space:pre-wrap">' + escapeHtml(text) + '</pre>');
  const altPart =
    '--' + alt + '\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n' + wrap76(b64utf8(text)) + '\r\n' +
    '--' + alt + '\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n' + wrap76(b64utf8(html)) + '\r\n' +
    '--' + alt + '--\r\n';
  let body;
  if (!hasAtt) {
    H.push('Content-Type: multipart/alternative; boundary="' + alt + '"');
    body = altPart;
  } else {
    H.push('Content-Type: multipart/mixed; boundary="' + bnd + '"');
    body = '--' + bnd + '\r\nContent-Type: multipart/alternative; boundary="' + alt + '"\r\n\r\n' + altPart;
    for (const a of m.attachments) {
      if (!a || !a.b64) continue;
      const name = String(a.name || 'file');
      const type = String(a.type || 'application/octet-stream');
      body += '--' + bnd + '\r\nContent-Type: ' + type + '; name="' + encWord(name) + '"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename="' + encWord(name) + '"\r\n\r\n' + wrap76(String(a.b64).replace(/\s+/g, '')) + '\r\n';
    }
    body += '--' + bnd + '--\r\n';
  }
  // SMTP 투명성: 줄 첫머리 '.' 은 '..' 으로
  const raw = (H.join('\r\n') + '\r\n\r\n' + body).replace(/\r\n\./g, '\r\n..');
  return { raw, id };
}
function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

// ── SMTP (SSL, AUTH LOGIN) ──────────────────────────────────────────────
const SMTP_TRIES = 3, SMTP_OPEN_MS = 10000;   // v7: 접속 시도 횟수 · 한 번에 기다리는 시간
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function within(p, ms, what) {
  let t; const late = new Promise((_, rej) => { t = setTimeout(() => rej(new Error(what + ' 시간 초과')), ms); });
  return Promise.race([p, late]).finally(() => clearTimeout(t));
}
async function smtpExpect(io, codes, what) {
  const line = await io.readReply();
  const code = Number(line.slice(0, 3));
  if (!codes.includes(code)) throw new Error((what || 'SMTP') + ' 실패: ' + line.trim().slice(0, 200));
  return line;
}
// 접속 → 인사(EHLO)까지. 여기까지는 메일 내용이 나가지 않으므로 다시 해도 두 통이 가지 않는다.
async function smtpOpen(env) {
  const host = env.SMTP_HOST || 'smtp.worksmobile.com';
  const port = Number(env.SMTP_PORT || 465);
  const secure = String(env.SMTP_SECURE || 'on');   // 'on' = SSL(465) / 'starttls' = 587 / 'off' = 평문(테스트용)
  let last;
  for (let n = 1; n <= SMTP_TRIES; n++) {
    let s;
    try {
      const sock = s = connect({ hostname: host, port }, { secureTransport: secure === 'off' ? 'off' : (secure === 'starttls' ? 'starttls' : 'on'), allowHalfOpen: false });
      sock.closed.catch(() => {});
      return await within((async () => {
        await sock.opened;
        const io = makeIO(sock);
        await smtpExpect(io, [220], '접속');
        await io.write('EHLO chjk-scheduler\r\n'); await smtpExpect(io, [250], 'EHLO');
        if (secure === 'starttls') {
          await io.write('STARTTLS\r\n'); await smtpExpect(io, [220], 'STARTTLS');
          s = sock.startTls(); s.closed.catch(() => {}); io.rebind(s);
          await io.write('EHLO chjk-scheduler\r\n'); await smtpExpect(io, [250], 'EHLO(TLS)');
        }
        return { s, io };
      })(), SMTP_OPEN_MS, '접속');
    } catch (e) {
      last = e;
      try { if (s) s.close().catch(() => {}); } catch (_) {}
      if (n < SMTP_TRIES) await sleep(n * 1000);
    }
  }
  throw new Error('네이버 웍스 메일 서버에 접속하지 못했습니다(' + SMTP_TRIES + '번 시도). 메일은 나가지 않았으니 잠시 뒤 다시 보내 주세요. [' + String(last && last.message || last) + ']');
}
async function smtpSend(env, acct, rcpts, raw) {
  const from = acct.user;
  const { s, io } = await smtpOpen(env);
  const expect = (codes, what) => smtpExpect(io, codes, what);
  try {
    await io.write('AUTH LOGIN\r\n'); await expect([334], 'AUTH');
    await io.write(btoa(acct.user) + '\r\n'); await expect([334], 'AUTH(아이디)');
    await io.write(btoa(acct.pass) + '\r\n'); await expect([235], '로그인 (아이디/외부 앱 비밀번호 확인)');
    await io.write('MAIL FROM:<' + from + '>\r\n'); await expect([250], 'MAIL FROM');
    for (const r of rcpts) { await io.write('RCPT TO:<' + r + '>\r\n'); await expect([250, 251], 'RCPT TO ' + r); }
    await io.write('DATA\r\n'); await expect([354], 'DATA');
    await io.write(raw + '\r\n.\r\n'); await expect([250], '전송');
    await io.write('QUIT\r\n');
    try { await io.readReply(); } catch (e) {}
  } finally {
    try { await s.close(); } catch (e) {}
  }
}
function makeIO(sock) {
  let reader, writer, buf = '';
  const dec = new TextDecoder(), enc = new TextEncoder();
  const bind = (s) => { reader = s.readable.getReader(); writer = s.writable.getWriter(); buf = ''; };
  bind(sock);
  return {
    rebind: bind,
    async write(str) { await writer.write(enc.encode(str)); },
    async readReply() {   // 여러 줄 응답(250-xxx … 250 xxx) 을 마지막 줄까지 읽는다
      for (;;) {
        const nl = buf.indexOf('\r\n');
        if (nl >= 0) {
          const line = buf.slice(0, nl); buf = buf.slice(nl + 2);
          if (/^\d{3}-/.test(line)) continue;
          return line;
        }
        const { value, done } = await reader.read();
        if (done) throw new Error('서버가 연결을 끊었습니다');
        buf += dec.decode(value, { stream: true });
      }
    },
  };
}

// ═══════════════ v3: 대성산업 WMIS (customer.wmis.co.kr) — 주문등록 화면 로직 그대로 ═══════════════
const BASE = 'https://customer.wmis.co.kr';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

function mask(u) { u = String(u || ''); return u.length > 2 ? u.slice(0, 2) + '***' : '***'; }

// ── 세션: 요청마다 새로 로그인 (WMIS 세션이 짧고, 다른 곳 로그인과 엉키지 않게) ──
async function wmisLogin(cred) {
  const jar = {};
  const s = { jar, sess: {} };
  await req(s, '/a09/w/login', { method: 'GET' });                         // JSESSIONID 받기
  const r = await req(s, '/a09/w/login/process', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json, text/javascript, */*; q=0.01' },
    body: new URLSearchParams({ userid: cred.id, password: cred.pw }).toString(),
  });
  if (r.status === 401) throw new Error('대성 로그인 실패 — 대성 아이디·비밀번호를 확인하세요');
  if (!r.ok) throw new Error('대성 로그인 응답 이상 (HTTP ' + r.status + ')');
  const main = await req(s, '/a09/w/main', { method: 'GET' });
  s.sess = parseSession(await main.text());
  if (!s.sess.compCode) throw new Error('대성 로그인 뒤 세션 정보를 읽지 못했습니다');
  return s;
}
// 페이지에 박힌 '{compCode=A000000001, custId=…, …}' 를 읽는다
function parseSession(html) {
  const m = html.match(/\$\.each\('\{([^']*)\}'\.replace/) || html.match(/'\{(compCode=[^']*)\}'/);
  const o = {};
  if (!m) return o;
  m[1].split(',').forEach(kv => { const i = kv.indexOf('='); if (i > 0) o[kv.slice(0, i).replace(/\s/g, '')] = kv.slice(i + 1).trim(); });
  return o;
}
async function req(s, path, opt) {
  const h = Object.assign({ 'User-Agent': UA, 'Referer': BASE + '/a09/w/main' }, opt.headers || {});
  const ck = Object.keys(s.jar).map(k => k + '=' + s.jar[k]).join('; ');
  if (ck) h['Cookie'] = ck;
  const r = await fetch(BASE + path, { method: opt.method || 'GET', headers: h, body: opt.body, redirect: 'manual' });
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : (r.headers.get('set-cookie') ? [r.headers.get('set-cookie')] : []);
  sc.forEach(c => { const p = String(c).split(';')[0]; const i = p.indexOf('='); if (i > 0) s.jar[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
  return r;
}
async function getJson(s, path, params) {
  const q = params ? ('?' + new URLSearchParams(params).toString()) : '';
  const r = await req(s, path + q, { method: 'GET', headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error('대성 조회 실패 ' + path + ' (HTTP ' + r.status + ')');
  return r.json();
}
async function postJson(s, path, obj) {
  const r = await req(s, path, { method: 'POST', headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify(obj) });
  const t = await r.text();
  if (!r.ok) throw new Error('대성 저장 실패 (HTTP ' + r.status + ') ' + t.slice(0, 200));
  try { return JSON.parse(t); } catch (e) { return { raw: t.slice(0, 500) }; }
}

// ── 이하 조회·발주 (WMIS 화면 로직 그대로) ──
const STORE_NAMES = { storeAma00: '서울', storeAmc02: 'BDC', storeAmc00: '부산', storeAmd00: '대구' };
const normPn = x => String(x || '').toUpperCase().replace(/[\s\-_.\/]/g, '');
function stockOf(r) { const o = {}; Object.keys(STORE_NAMES).forEach(k => { if (r[k] != null) o[STORE_NAMES[k]] = Number(r[k]) || 0; }); return o; }
async function searchItem(s, pn) {
  const rows = await getJson(s, '/a09/w/agt/stockQ/selectGridStockQ3', { compCode: s.sess.compCode, searchType: 'itemName', keyword: pn, stockYn: '%', langCode: 'ko', makerCd: '%' });
  return Array.isArray(rows) ? rows : [];
}
// 품번 → 대성 상품코드·대리점가·재고. 품명(itemName)이 품번과 정확히 같은 것만 '찾음', 나머지는 후보로.
async function doLookup(s, body) {
  const items = (Array.isArray(body.items) ? body.items : []).slice(0, 80);
  const out = [];
  for (const it of items) {
    const pn = String(it && it.pn || '').trim();
    if (!pn) { out.push({ pn, found: false, cands: [] }); continue; }
    let rows = [];
    try { rows = await searchItem(s, pn); } catch (e) { out.push({ pn, found: false, error: String(e.message || e), cands: [] }); continue; }
    const key = normPn(pn);
    const hit = rows.find(r => normPn(r.itemName) === key) || rows.find(r => normPn(r.itemCd) === key);
    const conv = r => ({ code: r.itemCd, pn: r.itemName, name: r.makerName || '', price: Number(r.unitPrice) || 0, stock: stockOf(r) });
    if (hit) out.push(Object.assign({ pn, found: true }, conv(hit), { name: hit.makerName || '' }));
    else out.push({ pn, found: false, cands: rows.slice(0, 5).map(conv) });
  }
  const deliv = await getDeliv(s).catch(() => null);
  return { ok: true, ver: 4, items: out, deliv };   // v4: 임시품번 발주 지원 표시
}
async function getDeliv(s) {
  return getJson(s, '/a09/w/agt/saleOrdE/getCustDeliveryInfo', { custId: s.sess.userId });
}
const ymd = d => String(d || '').replace(/[^0-9]/g, '').slice(0, 8);
function todayKst() { const d = new Date(Date.now() + 9 * 3600000); return d.toISOString().slice(0, 10).replace(/-/g, ''); }
// 발주 저장 — WMIS 주문등록 화면의 addMain(신규) → popRefGoodsCallback(상품 추가) → calcAmount(금액 계산) → saveMain(저장) 과 같은 값을 만든다.
async function doOrder(s, body) {
  const cust = s.sess.userId;
  const items = (Array.isArray(body.items) ? body.items : []).filter(x => x && (x.code || (x.tmp && String(x.pn || '').trim())) && Number(x.qty) > 0);   // v4: 코드 없는 줄 = 임시품번(tmp)
  if (!items.length) throw new Error('발주할 품목이 없습니다');
  if (items.length > 60) throw new Error('한 번에 60품목까지만 발주할 수 있습니다');
  const seen = {}; for (const x of items) { if (!x.code) continue; if (seen[x.code]) throw new Error('같은 상품코드가 두 번 있습니다: ' + x.code); seen[x.code] = 1; }
  const deliDate = ymd(body.deliDate); if (deliDate.length !== 8) throw new Error('납품요청일이 이상합니다');
  const def = await getDeliv(s).catch(() => ({}));
  const d = body.deli || {};
  const storeR = await req(s, '/a09/w/agt/saleOrdE/selectMajorStoreCd?' + new URLSearchParams({ p_CUST_ID: cust }), { method: 'GET', headers: { 'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/json' } });
  const store = (await storeR.text()).trim();
  let cred = {};
  try { const c = await getJson(s, '/a09/w/agt/saleOrdE/WSP_QR_WCA01MP_7', { custId: cust }); if (Array.isArray(c) && c.length === 1) cred = c[0]; } catch (e) {}
  const grid = []; let sumAmt = 0, tmpN = 0;
  for (const x of items) {
    const qty = Math.floor(Number(x.qty));
    if (!x.code) {   // v4: 화면 [신규상품추가] 줄과 같은 모양 — ITEM_CD '임시N', 품명에 품번, 금액 0 (calcAmount 가 임시 줄에 넣는 값)
      tmpN++;
      grid.push({ check: 'false', ITEM_CD: '임시' + tmpN, ITEM_NAME: String(x.pn).trim().slice(0, 100), ORDR_QTY: String(qty), LIMIT_QTY: '',
        CUST_TYPE_UNIT_PRICE: '0', STD_PRICE: '0', CONT_PRICE: '0', UNIT_PRICE: '0', SALE_PRICE: '0', VAT_AMT: '0', STOCK: '', BEFR_OUT_QTY: '0',
        AVAIL_QTY: '0', EXPT_UNIT_PRICE: '0', SALE_RATE: '0', SUM_PRICE: '0', CUST_RQST_NO: '', CUST_RQST_YN: '' });
      continue;
    }
    const r5 = await getJson(s, '/a09/w/agt/saleOrdE/WSP_QR_WZA01MP_5', { p_CUST_ID: cust, p_ITEM_CD: x.code, p_STORE_CD: store });
    const b = Array.isArray(r5) ? r5[0] : null;
    if (!b || !b.ITEM_NAME) throw new Error('대성에서 상품을 찾지 못했습니다: ' + (x.pn || x.code));
    const r43 = await getJson(s, '/a09/w/agt/saleOrdE/WSP_QR_WZA01MP_43', { p_CUST_ID: cust, p_ITEM_CD: x.code, p_ORDR_QTY: qty, p_UNIT_PRICE: b.UNIT_PRICE });
    const unit = Number(b.UNIT_PRICE) || 0, ctp = Number(r43.p_RTN_CUSTTYPE_PRICE) || 0, std = Number(r43.p_RTN_UNIT_PRICE) || 0;
    const sale = qty * unit, vat = Math.floor(sale * 0.1), sum = Number((sale + vat).toFixed(0));
    sumAmt += sum;
    const rate = ctp === 0 ? (std === 0 ? '' : Number((unit / std * 100).toFixed(0))) : Number((unit / ctp * 100).toFixed(0));
    // 화면: addRows(상품 추가) → 수량 입력 → calcAmount 뒤 getGridDataAll(true) 와 같은 줄
    grid.push({ check: 'false', ITEM_CD: x.code, ITEM_NAME: b.ITEM_NAME, ORDR_QTY: String(qty), LIMIT_QTY: 0,
      CUST_TYPE_UNIT_PRICE: String(r43.p_RTN_CUSTTYPE_PRICE), STD_PRICE: String(r43.p_RTN_UNIT_PRICE), CONT_PRICE: String(r43.p_RTN_CONT_PRICE), UNIT_PRICE: b.UNIT_PRICE,
      SALE_PRICE: String(sale), VAT_AMT: String(vat), STOCK: b.STOCK, BEFR_OUT_QTY: b.BEFR_OUT_QTY,
      AVAIL_QTY: '0', EXPT_UNIT_PRICE: '0', SALE_RATE: String(rate === '' ? 0 : rate), SUM_PRICE: String(sum), CUST_RQST_NO: '', CUST_RQST_YN: '' });
  }
  const credTotal = Number(cred.credAmtSum || 0) + Number(cred.thisBillSelf || 0) + Number(cred.bill75 || 0) * 0.75 + Number(cred.bill50 || 0) * 0.5 + Number(cred.bill25 || 0) * 0.25;
  const over = credTotal + Number(cred.thisOrderAamt || 0) - Number(cred.credLimit || 0);
  // 화면의 $.fnGetGroupData(...Save) 와 같은 모양: 빈 칸(새 주문의 주문번호·상태·담당 등)은 아예 보내지 않는다(JSON.stringify 가 undefined 를 뺌)
  const hasCred = cred.credLimit != null;
  const form = {
    CUST_ID: cust, CUST_NAME: s.sess.userName || undefined,
    OUT_AMT: '0', SUM_ORDR_AMT: sumAmt,
    deliType: String(d.type || def.deliType || '').slice(0, 100), deliCmpy: String(d.cmpy != null && d.cmpy !== '' ? d.cmpy : (def.deliCmpy || '')).slice(0, 100),
    deliPlace: String(d.addr || def.deliPlace || '').slice(0, 200), deliTel: String(d.tel || def.deliTel || '').slice(0, 40),
    remk: String(body.remk || '').slice(0, 300) || undefined,
    CUST_LIMIT_AMT: hasCred ? cred.credLimit : undefined, ORDR_CRED: hasCred ? cred.thisOrderAmt : undefined,
    TOTAL_CRED_AMT: hasCred ? credTotal.toFixed(0) : undefined, CRED_AMT: hasCred ? cred.credAmtSum : undefined,
    BEFR_0_AR: cred.credAmtThis, BEFR_1_AR: cred.credAmt1, BEFR_2_AR: cred.credAmt2, BEFR_3_AR: cred.credAmt3,
    OWNS_BILL: cred.thisBillSelf, BILL_75: cred.bill75, BILL_50: cred.bill50, BILL_25: cred.bill25, BILL_0: cred.bill0,
    CUST_OVER_YN: 'N', OVER_LIMIT_BEFR: hasCred ? Number(credTotal.toFixed(0)) + Number(cred.thisOrderAmt || 0) - Number(cred.credLimit || 0) : undefined,
    orderDate: todayKst(), deliDate,
    grid,
  };
  if (body.dryRun) return { ok: true, ver: 4, tmp: tmpN, dryRun: true, payload: form, overLimit: over > 0 };
  const res = await postJson(s, '/a09/w/agt/saleOrdE/saveCustOrderInfo', form);
  const ec = res && res.errChk;
  if (ec === 'OK') return { ok: true, ver: 4, tmp: tmpN, orderNo: res.CUST_ORDER_NO || '', seq: res.CUST_ORDER_NO_SEQ || '', sum: sumAmt, overLimit: over > 0 };
  if (ec === 'EMPTY') throw new Error('대성: 등록된 영업담당자가 없습니다 — 대성 영업담당자에게 문의');
  throw new Error('대성 저장 응답: ' + (ec || JSON.stringify(res).slice(0, 200)));
}

// ── v5: 주문현황 · 세부내역 (조회만, 저장 없음) ──
function ymd8(x) { return String(x || '').replace(/[^0-9]/g, '').slice(0, 8); }
async function doOrders(s, body) {
  const to = ymd8(body.to) || todayKst();
  const from = ymd8(body.from) || ymd8(new Date(Date.now() + 9 * 3600000 - 60 * 86400000).toISOString());
  const custId = s.sess.userId || s.sess.custId;
  const rows = await getJson(s, '/a09/w/agt/saleOrdQ/selectListSaleOrdQ', { fromDate: from, toDate: to, userId: custId, status: '%' });
  const list = (Array.isArray(rows) ? rows : []).map(r => ({
    no: r.custOrderNo, seq: r.custOrderNoSeq, date: r.orderDateFormat || r.orderDate, deliDate: r.deliDate, saleNo: r.saleOrderNo || '',
    status: r.statusCdName || r.statusCd || '', statusCd: r.statusCd || '', n: Number(r.orderQtySum) || 1,
    first: { name: r.itemName, qty: Number(r.ordrQty) || 0, price: Number(r.unitPrice) || 0, amt: Number(r.salePrice) || 0, vat: Number(r.vatAmt) || 0 },
    by: r.userName || '', updt: r.updtDate || '',
  }));
  return { ok: true, ver: 5, from, to, orders: list };
}
async function doOrderDetails(s, body) {
  const want = (Array.isArray(body.orders) ? body.orders : []).slice(0, 15);
  const custId = s.sess.userId || s.sess.custId;
  let store = 'MA001';
  try { const st = await getJson(s, '/a09/w/agt/saleOrdE/selectMajorStoreCd', { p_CUST_ID: custId }); const v = Array.isArray(st) ? st[0] : st; store = (v && (v.STORE_CD || v.storeCd)) || store; } catch (e) {}
  const out = [];
  for (const o of want) {
    const no = String(o.no || ''); const key = no.replace(/-/g, ''); const seq = String(o.seq || 1);
    try {
      const [d, m] = await Promise.all([
        getJson(s, '/a09/w/agt/saleOrdE/selectCustOrderDetailInfo', { p_CUST_ORDER_NO: key, p_CUST_ORDER_NO_SEQ: seq, p_CUST_ID: custId, p_STORE_CD: store }),
        getJson(s, '/a09/w/agt/saleOrdE/selectCustOrderMasterInfo', { p_CUST_ORDER_NO: key, p_CUST_ORDER_NO_SEQ: seq }).catch(() => null),
      ]);
      const mm = Array.isArray(m) ? m[0] : m;
      out.push({ no, seq: o.seq, ok: true,
        remk: (mm && mm.REMK) || '', deliType: (mm && mm.DELI_TYPE) || '', deliCmpy: (mm && mm.DELI_CMPY) || '', deliPlace: (mm && mm.DELI_PLACE) || '',
        items: (Array.isArray(d) ? d : []).map(r => ({ code: r.ITEM_CD || '', name: r.ITEM_NAME || '', qty: Number(r.ORDR_QTY) || 0, price: Number(r.UNIT_PRICE) || 0, list: Number(r.CUST_TYPE_UNIT_PRICE) || 0 })) });
    } catch (e) { out.push({ no, seq: o.seq, ok: false, error: String(e && e.message || e) }); }
  }
  return { ok: true, ver: 5, details: out };
}

// ═══════════════ v6: 전자세금계산서 — 팝빌 API (인증·주소는 팝빌 공식 node SDK 1.64.2 와 같다) ═══════════════
const TAX_CORP = { '서울': '1138114978', '화성': '4068502616' };   // 공급자 사업자번호는 여기서만 정한다
const PB_AUTH = 'https://auth.linkhub.co.kr';

function pbOpen(env, branch) {
  const corp = TAX_CORP[branch];
  if (!corp) throw new Error('지점은 서울 또는 화성이어야 합니다');
  if (!env.POPBILL_LINKID || !env.POPBILL_SECRETKEY) throw new Error('팝빌 연동키(POPBILL_LINKID / POPBILL_SECRETKEY)가 Worker 에 없습니다');
  const live = String(env.POPBILL_LIVE || '').trim().toLowerCase() === 'on';
  return { corp, live, linkId: env.POPBILL_LINKID, secret: env.POPBILL_SECRETKEY, service: live ? 'POPBILL' : 'POPBILL_TEST',
    base: live ? 'https://popbill.linkhub.co.kr' : 'https://popbill-test.linkhub.co.kr', token: null };
}
function b64ToBytes(b) { return Uint8Array.from(atob(b), c => c.charCodeAt(0)); }
function bytesToB64(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))); }
async function pbRead(r) {
  const t = await r.text(); let j = null;
  try { j = JSON.parse(t); } catch (e) {}
  if (!r.ok) { const e = new Error('팝빌: ' + ((j && j.message) || ('HTTP ' + r.status)) + (j && j.code ? ' (' + j.code + ')' : '')); e.pbCode = (j && j.code) || 0; throw e; }
  return j;
}
async function pbToken(pb) {
  if (pb.token) return pb.token;
  const uri = '/' + pb.service + '/Token', date = new Date().toISOString(), enc = new TextEncoder();
  const body = JSON.stringify({ access_id: pb.corp, scope: ['member', '110'] });
  const digest = bytesToB64(await crypto.subtle.digest('SHA-256', enc.encode(body)));
  // '*' = 토큰을 받은 IP 와 쓰는 IP 가 달라도 됨 (Cloudflare 는 나가는 IP 가 매번 바뀐다)
  const target = ['POST', digest, date, '*', '2.0', uri].join('\n');
  const key = await crypto.subtle.importKey('raw', b64ToBytes(pb.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = bytesToB64(await crypto.subtle.sign('HMAC', key, enc.encode(target)));
  const r = await fetch(PB_AUTH + uri, { method: 'POST', body, headers: { 'x-lh-date': date, 'x-lh-version': '2.0', 'x-lh-forwarded': '*', 'Authorization': 'LINKHUB ' + pb.linkId + ' ' + sig, 'Content-Type': 'application/json' } });
  const j = await pbRead(r);
  if (!j || !j.session_token) throw new Error('팝빌 인증 응답 이상');
  pb.token = j.session_token;
  return pb.token;
}
async function pbCall(pb, path, method, data) {
  const h = { 'Authorization': 'Bearer ' + await pbToken(pb), 'Content-Type': 'application/json;charset=utf-8' };
  const get = !method || method === 'GET';
  if (!get && method !== 'POST') h['X-HTTP-Method-Override'] = method;
  return pbRead(await fetch(pb.base + path, { method: get ? 'GET' : 'POST', headers: h, body: get ? undefined : JSON.stringify(data || {}) }));
}
function taxKey(k) { k = String(k || ''); if (!/^[A-Za-z0-9_-]{1,24}$/.test(k)) throw new Error('문서번호 형식이 이상합니다: ' + k); return k; }
const cut = (s, n) => String(s == null ? '' : s).trim().slice(0, n);

// 사내전산이 보낸 명세서 → 팝빌 Taxinvoice. 합계는 품목에서 다시 계산해 맞는지 확인한다.
function taxBuild(pb, body) {
  const v = body.inv || {}, S = v.supplier || {}, B = v.buyer || {}, L = Array.isArray(v.lines) ? v.lines : [];
  const date = String(v.date || '').replace(/-/g, '');
  if (!/^\d{8}$/.test(date)) throw new Error('작성일자가 이상합니다');
  if (date > todayKst()) throw new Error('작성일자가 오늘보다 뒤입니다 — 미래 날짜로는 발행할 수 없습니다');
  const buyerNum = String(B.biz || '').replace(/\D/g, '');
  if (buyerNum.length !== 10) throw new Error('공급받는자 사업자번호 10자리가 필요합니다');
  if (!cut(B.name, 200) || !cut(B.ceo, 100)) throw new Error('공급받는자 상호·대표자가 필요합니다');
  if (!cut(S.name, 200) || !cut(S.ceo, 100)) throw new Error('공급자 상호·대표자가 필요합니다');
  if (!L.length) throw new Error('품목이 없습니다');
  if (L.length > 99) throw new Error('품목은 계산서 한 장에 99줄까지입니다');
  let supply = 0, tax = 0;
  const detail = L.map((l, i) => {
    const s = Number(l.supply), t = Number(l.tax);
    if (!Number.isInteger(s) || !Number.isInteger(t)) throw new Error((i + 1) + '번째 줄 금액이 정수가 아닙니다');
    if (v.zero && t !== 0) throw new Error('영세율인데 세액이 있습니다');
    supply += s; tax += t;
    return { serialNum: i + 1, purchaseDT: date, itemName: cut(l.name, 100), spec: cut(l.spec, 100), qty: String(l.qty == null ? '' : l.qty), unitCost: String(l.price == null ? '' : l.price), supplyCost: String(s), tax: String(t), remark: cut(l.note, 100) };
  });
  if (supply !== Number(v.supply) || tax !== Number(v.tax)) throw new Error('품목 합계와 계산서 합계가 다릅니다');
  if (supply <= 0) throw new Error('공급가액이 0원 이하인 계산서는 여기서 발행할 수 없습니다');
  const t = {
    writeDate: date, chargeDirection: '정과금', issueType: '정발행', purposeType: v.claim === '01' ? '영수' : '청구', taxType: v.zero ? '영세' : '과세',
    invoicerMgtKey: taxKey(body.key), invoicerCorpNum: pb.corp, invoicerCorpName: cut(S.name, 200), invoicerCEOName: cut(S.ceo, 100), invoicerAddr: cut(S.addr, 300),
    invoicerBizType: cut(S.uptae, 100), invoicerBizClass: cut(S.jongmok, 100), invoicerContactName: cut(S.person, 100), invoicerTEL: cut(S.tel, 20), invoicerEmail: cut(S.mail, 100),
    invoiceeType: '사업자', invoiceeCorpNum: buyerNum, invoiceeTaxRegID: /^\d{4}$/.test(String(B.sub || '')) ? String(B.sub) : undefined,
    invoiceeCorpName: cut(B.name, 200), invoiceeCEOName: cut(B.ceo, 100), invoiceeAddr: cut(B.addr, 300), invoiceeBizType: cut(B.uptae, 100), invoiceeBizClass: cut(B.jongmok, 100),
    invoiceeEmail1: pb.live ? cut(B.email, 100) : undefined,   // 테스트 환경도 메일은 실제로 나가므로 거래처 주소를 넣지 않는다
    supplyCostTotal: String(supply), taxTotal: String(tax), totalAmount: String(supply + tax), remark1: cut(v.memo, 150), detailList: detail,
  };
  if (body.late === true) t.forceIssue = true;   // 다음 달 10일이 지난 작성일자 — 사용자가 확인한 때만
  return t;
}
async function taxInfoOne(pb, key) { return pbCall(pb, '/Taxinvoice/SELL/' + key); }
function taxInfoOut(x) { return { key: x.invoicerMgtKey || '', stateCode: Number(x.stateCode) || 0, nts: x.ntsconfirmNum || '', issueDT: x.issueDT || '', sendDT: x.ntssendDT || '', resultDT: x.ntsresultDT || '', errCode: x.ntssendErrCode || '' }; }
const TAX_ROUTES = {
  async ping(pb) {
    await pbToken(pb);   // 연동키·회원 여부가 틀리면 여기서 이유가 나온다
    const [bal, cost, cert, chk] = await Promise.all([
      fetch(PB_AUTH + '/' + pb.service + '/Point', { headers: { 'Authorization': 'Bearer ' + pb.token } }).then(pbRead).catch(() => null),
      pbCall(pb, '/Taxinvoice?cfg=UNITCOST').catch(() => null),
      pbCall(pb, '/Taxinvoice?cfg=CERT').catch(() => null),
      pbCall(pb, '/Taxinvoice/CertCheck').then(() => '').catch(e => e.message),
    ]);
    return { ok: true, ver: 6, live: pb.live, point: bal ? Number(bal.remainPoint) : null, unitCost: cost ? Number(cost.unitCost) : null,
      certExpire: cert && cert.certificateExpiration ? String(cert.certificateExpiration).slice(0, 8) : '', certError: chk };
  },
  async issue(pb, body) {
    if (typeof body.live === 'boolean' && body.live !== pb.live) throw new Error('확인한 발행 방식(테스트/실제)이 그사이 바뀌었습니다 — 창을 닫고 다시 시도해 주세요');
    const t = taxBuild(pb, body);
    try {
      const r = await pbCall(pb, '/Taxinvoice', 'ISSUE', t);
      return { ok: true, ver: 6, live: pb.live, nts: (r && r.ntsConfirmNum) || '' };
    } catch (e) {
      // 응답을 못 받았거나 이미 발행된 문서번호일 수 있다 → 실제로 발행됐는지 확인한다 (두 번 발행 방지)
      const x = await taxInfoOne(pb, t.invoicerMgtKey).catch(() => null);
      const st = x ? Number(x.stateCode) : 0;
      if (st >= 300 && st < 400) {
        if (String(x.supplyCostTotal) !== t.supplyCostTotal || String(x.taxTotal) !== t.taxTotal || String(x.invoiceeCorpNum) !== t.invoiceeCorpNum || String(x.writeDate) !== t.writeDate)
          throw new Error('이 명세서는 이미 다른 내용으로 발행되어 있습니다 (승인번호 ' + (x.ntsconfirmNum || '') + ')');
        return { ok: true, ver: 6, live: pb.live, existed: true, nts: x.ntsconfirmNum || '' };
      }
      throw e;
    }
  },
  async info(pb, body) {
    const keys = (Array.isArray(body.keys) ? body.keys : []).slice(0, 50).map(taxKey);
    if (!keys.length) return { ok: true, ver: 6, live: pb.live, items: [] };
    const r = await pbCall(pb, '/Taxinvoice/SELL', 'POST', keys);
    return { ok: true, ver: 6, live: pb.live, items: (Array.isArray(r) ? r : []).map(taxInfoOut) };
  },
  async cancel(pb, body) {
    await pbCall(pb, '/Taxinvoice/SELL/' + taxKey(body.key), 'CANCELISSUE', { memo: cut(body.memo, 200) || undefined });
    return { ok: true, ver: 6, live: pb.live };
  },
  async url(pb, body) {
    const path = body.what === 'view' ? '/Taxinvoice/SELL/' + taxKey(body.key) + '?TG=VIEW' : body.what === 'cert' ? '/Member?TG=CERT' : body.what === 'charge' ? '/Member?TG=CHRG' : '';
    if (!path) throw new Error('알 수 없는 주소 요청');
    const r = await pbCall(pb, path);
    return { ok: true, ver: 6, live: pb.live, url: r.url };
  },
};

// ═══════════════ v8: CDC 웹발주 (order.cdcpneumatics.com) — 주문 화면이 쓰는 요청 그대로 ═══════════════
const CDC_BASE = 'http://order.cdcpneumatics.com';   // https 는 열리지 않는다
async function cdcReq(s, path, opt) {
  opt = opt || {};
  const h = Object.assign({ 'User-Agent': UA, 'Referer': CDC_BASE + '/main' }, opt.headers || {});
  const ck = Object.keys(s.jar).map(k => k + '=' + s.jar[k]).join('; ');
  if (ck) h['Cookie'] = ck;
  const r = await fetch(CDC_BASE + path, { method: opt.method || 'GET', headers: h, body: opt.body, redirect: 'manual' });
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : (r.headers.get('set-cookie') ? [r.headers.get('set-cookie')] : []);
  sc.forEach(c => { const p = String(c).split(';')[0]; const i = p.indexOf('='); if (i > 0) s.jar[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
  return r;
}
function cdcCsrf(html) { const m = String(html).match(/name="_csrf"[^>]*value="([^"]+)"/) || String(html).match(/value="([^"]+)"[^>]*name="_csrf"/) || String(html).match(/id="_csrf"[^>]*value="([^"]+)"/); return m ? m[1] : ''; }
function cdcInput(html, name) { const re = new RegExp('name="' + name + '"[^>]*value="([^"]*)"'); const m = String(html).match(re); return m ? m[1] : ''; }
async function cdcLogin(cred) {
  const s = { jar: {}, csrf: '', cust: '', custCD: '', millCD: '' };
  const first = await cdcReq(s, '/');
  const tok = cdcCsrf(await first.text());
  const r = await cdcReq(s, '/login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'Referer': CDC_BASE + '/' },
    body: new URLSearchParams({ userId: String(cred.id).toUpperCase(), userPW: cred.pw, _csrf: tok }).toString() });
  const loc = r.headers.get('location') || '';
  if (/error|fail|login/i.test(loc) && !/main/i.test(loc)) throw new Error('CDC 로그인 실패 — CDC 아이디·비밀번호를 확인하세요');
  const main = await cdcReq(s, '/main');
  const mh = await main.text();
  if (main.status >= 300 || /name="userPW"/.test(mh)) throw new Error('CDC 로그인 실패 — CDC 아이디·비밀번호를 확인하세요');
  s.csrf = cdcCsrf(mh);
  const cm = mh.match(/\[(\d{4,})\]\s*([^<\n]+)/); if (cm) s.cust = ('[' + cm[1] + '] ' + cm[2]).trim();
  const dl = await (await cdcReq(s, '/deal/itemDeadLineList')).text();
  s.custCD = cdcInput(dl, 'custCD'); s.millCD = cdcInput(dl, 'millCD') || 'CA';
  if (!s.csrf) s.csrf = cdcCsrf(dl);
  if (!s.csrf) throw new Error('CDC 로그인 뒤 보안값(_csrf)을 읽지 못했습니다');
  return s;
}
async function cdcPost(s, path, obj, asHtml) {
  const r = await cdcReq(s, path, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-CSRF-TOKEN': s.csrf, 'X-Requested-With': asHtml ? '' : 'XMLHttpRequest' },
    body: new URLSearchParams(Object.assign({ _csrf: s.csrf }, obj || {})).toString() });
  const t = await r.text();
  if (!r.ok) throw new Error('CDC 조회 실패 ' + path + ' (HTTP ' + r.status + ')');
  if (asHtml) return t;
  try { return JSON.parse(t); } catch (e) { throw new Error('CDC 응답을 읽지 못했습니다 ' + path); }
}
// HTML 표 → [[셀…]…] (표마다)
function cdcTables(html) {
  const ent = x => x.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n));
  const out = [];
  const tre = /<table\b([^>]*)>([\s\S]*?)<\/table>/gi; let tm;
  while ((tm = tre.exec(html))) {
    const idm = tm[1].match(/id="([^"]*)"/); const rows = [];
    const rre = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi; let rm;
    while ((rm = rre.exec(tm[2]))) { const cells = []; const cre = /<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi; let cm; while ((cm = cre.exec(rm[1]))) cells.push(ent(cm[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()); if (cells.length) rows.push(cells); }
    out.push({ id: idm ? idm[1] : '', rows });
  }
  return out;
}
const cdcNum = x => Number(String(x == null ? '' : x).replace(/[^0-9.\-]/g, '')) || 0;
const cdcDate = x => { const d = String(x || '').replace(/[^0-9]/g, ''); return d.length >= 8 ? d.slice(0, 4) + '/' + d.slice(4, 6) + '/' + d.slice(6, 8) : ''; };
const cdcYm = x => { const d = String(x || '').replace(/[^0-9]/g, ''); return d.length >= 6 ? d.slice(0, 4) + '/' + d.slice(4, 6) : ''; };
function cdcKst(off) { const d = new Date(Date.now() + 9 * 3600000 + (off || 0) * 86400000); return d.toISOString().slice(0, 10).replace(/-/g, '/'); }
async function cdcOne(s, name) {
  const j = await cdcPost(s, '/order/getItemCodeAndPrice', { itemNM: name, custCD: s.custCD, millCD: s.millCD });
  const r = (j && j.list && j.list[0]) || null;
  if (!r || !r.itemCD) return null;
  const [stock, box] = await Promise.all([
    cdcPost(s, '/getWareHouseJaego', { itemCD: r.itemCD }).catch(() => null),
    cdcPost(s, '/getItemBoxQty', { itemCD: r.itemCD }).catch(() => null),
  ]);
  return { name: r.itemNM || name, code: r.itemCD, price: cdcNum(r.itemDAN), stock: stock == null ? null : cdcNum(stock), box: box == null ? (cdcNum(r.boxQTY) || null) : cdcNum(box) };
}
// ── v9: CDC 발주 — '제품 주문 관리 > 신규작성 > 저장' 화면이 보내는 pForm 과 같은 값 ──
const CDC_SAVE = '/order/itemOrderProc';
const cdcEnt = x => String(x || '').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// 화면 HTML 의 입력칸 → [{name,value,type,id}] (같은 이름이 여러 줄이면 순서대로)
function cdcFields(html) {
  const out = [];
  for (const m of String(html).matchAll(/<input\b[^>]*>/gi)) {
    const a = {}; for (const x of m[0].matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) a[x[1].toLowerCase()] = cdcEnt(x[2] != null ? x[2] : x[3]);
    if (a.name) out.push({ name: a.name, value: a.value || '', type: (a.type || 'text').toLowerCase(), id: a.id || '' });
  }
  return out;
}
const cdcVals = (f, name) => f.filter(x => x.name === name && x.type !== 'checkbox').map(x => x.value);
async function cdcOrderPage(s, q) {
  const r = await cdcReq(s, '/order/itemOrderInfo?' + new URLSearchParams(q));
  const t = await r.text();
  if (r.status !== 200 || !/pForm/.test(t)) throw new Error('CDC 주문 화면을 열지 못했습니다 (HTTP ' + r.status + ')');
  return t;
}
// 최근 30일 미확정 주문 (확정되면 빠진다)
async function cdcDayOrders(s, day) {
  const j = await cdcPost(s, '/order/getItemOrderListSimple', { startDT: cdcKst(-30), endDT: day, millCD: s.millCD, custCD: s.custCD });
  if (!j || !Array.isArray(j.list)) throw new Error('CDC 주문 목록을 읽지 못했습니다');
  return j.list;
}
const cdcKey = rows => rows.map(r => r.code + '×' + r.qty).sort().join('|');
async function cdcOrder(s, b) {
  const items = (Array.isArray(b.items) ? b.items : []).map(x => ({ code: String(x && x.code || '').trim(), pn: String(x && x.pn || '').trim(), qty: Number(x && x.qty), memo: String(x && x.memo || '').slice(0, 100) }));
  if (!items.length) throw new Error('발주할 품목이 없습니다');
  if (items.length > 30) throw new Error('한 번에 30품목까지만 발주할 수 있습니다');
  for (const x of items) {
    if (!x.code || !x.pn) throw new Error('CDC 품목코드가 없는 줄이 있습니다: ' + (x.pn || x.code || '?'));
    if (!Number.isInteger(x.qty) || x.qty < 1) throw new Error('수량이 이상합니다: ' + x.pn);
  }
  const chul = cdcDate(b.chulDate); if (!chul) throw new Error('출고일자가 이상합니다');
  const day = cdcKst(0); if (chul < day) throw new Error('출고일자가 오늘보다 앞입니다');
  const dr = b.direct || null;
  if (dr && !(String(dr.cust || '').trim() && String(dr.tel || '').trim() && String(dr.addr || '').trim())) throw new Error('직송은 배송지·전화번호·주소가 모두 있어야 합니다');

  // 단가는 지금 CDC 값으로 다시 읽는다. 코드가 화면에서 본 것과 다르면 멈춘다.
  const rows = [];
  for (const x of items) {
    const j = await cdcPost(s, '/order/getItemCodeAndPrice', { itemNM: x.pn, custCD: s.custCD, millCD: s.millCD });
    const r = ((j && j.list) || []).find(v => v.itemCD === x.code);
    if (!r) throw new Error('CDC에서 품목을 다시 찾지 못했습니다: ' + x.pn);
    const price = cdcNum(r.itemDAN); if (!(price > 0)) throw new Error('CDC 단가가 없는 품목입니다: ' + x.pn);
    const amt = Math.round(price * x.qty), vat = Math.round(amt * 0.1);   // 화면 계산: 1,005 × 7 = 7,035 → 부가세 704 (반올림)
    rows.push({ code: x.code, name: r.itemNM || x.pn, qty: x.qty, price, raw: String(r.itemDAN), amt, vat, memo: x.memo });
  }

  const html = await cdcOrderPage(s, { condition: 'I', millCD: s.millCD });
  if (html.indexOf(CDC_SAVE) < 0) throw new Error('CDC 주문 화면이 바뀌어 발주를 멈췄습니다 — 개발 확인이 필요합니다');
  const f = cdcFields(html), one = (n, d) => { const v = cdcVals(f, n); return v.length ? v[0] : (d || ''); };
  const branch = one('branchTP'), custCD = one('custCD') || s.custCD;
  if (!branch || !custCD) throw new Error('CDC 주문 화면에서 담당지사·거래처 값을 읽지 못했습니다');
  const form = new URLSearchParams(), add = (k, v) => form.append(k, String(v == null ? '' : v));
  add('yymmddDT', day); add('yymmddBikyo', day); add('seqNO', '0'); add('branchTP', branch); add('directYN', dr ? 'Y' : 'N');
  add('chulDT', chul); add('custCD', custCD); add('bigo', String(b.remk || '').slice(0, 300));
  add('directCust', dr ? String(dr.cust).trim().slice(0, 100) : ''); add('directTel', dr ? String(dr.tel).trim().slice(0, 40) : ''); add('directAddr', dr ? String(dr.addr).trim().slice(0, 200) : '');
  for (const r of rows) {
    add('itemNM', r.name); add('itemCD', r.code); add('itemQTY', r.qty); add('itemDAN', r.price); add('befItemDAN', r.raw);
    add('itemAMT', r.amt); add('itemVAT', r.vat); add('totalAMT', r.amt + r.vat); add('dtl_bigo', r.memo); add('flag', 'I');
  }
  add('searchText', ''); add('condition', 'I'); add('millCD', one('millCD') || s.millCD); add('userTP', one('userTP')); add('creEmpNO', one('creEmpNO')); add('orderNO', '');
  add('pgmID', one('pgmID', 'BBAE010')); add('startDT', ''); add('endDT', ''); add('sch_custNM', ''); add('_csrf', one('_csrf') || s.csrf);
  const sum = rows.reduce((a, r) => a + r.amt, 0), vat = rows.reduce((a, r) => a + r.vat, 0);
  if (b.dryRun) { const show = [...form].filter(x => !/^(_csrf|creEmpNO)$/.test(x[0])); return { ok: true, ver: 11, dryRun: true, sum, vat, form: show }; }

  const oid = r => String(r.yymmddDT || '') + '#' + r.seqNO, seqs = l => l.map(oid);
  // 확정되면 주문 목록에서 빠지므로(v10) 확정 현황도 저장 전후로 비교한다. 30일을 읽는 것은 오늘 확정이 없어도 표가 비지 않게.
  const confRead = () => cdcConfirmed(s, cdcKst(-30), day);
  // 읽는 순서가 중요: 저장 전에는 목록 → 확정, 저장 뒤에는 확정 → 목록. 그사이 다른 주문이 확정돼도 내 주문으로 잘못 세지 않는다.
  const before = new Set(seqs(await cdcDayOrders(s, day)));
  const confBefore = await confRead().catch(() => null);
  // 여기부터는 저장됐을 수도 있다 → 어떤 오류든 '모름' 으로 알리고 절대 자동으로 다시 보내지 않는다
  const unknown = why => ({ ok: false, ver: 11, unknown: true, error: 'CDC에 저장됐는지 확인하지 못했습니다 (' + why + '). 다시 발주하기 전에 CDC 주문 목록에서 미확정과 확정 주문을 모두 확인하세요' });
  let st = 0, sendErr = '';
  try {
    const r = await cdcReq(s, CDC_SAVE, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'Referer': CDC_BASE + '/order/itemOrderInfo' }, body: form.toString() });
    st = r.status; await r.text();
  } catch (e) { sendErr = String(e && e.message || e); }
  const want = cdcKey(rows), noOf = o => o.orderNO || (s.millCD + '-' + day.replace(/\//g, '') + '-' + o.seqNO);
  // 새로 생긴 미확정 주문 → 새로 생긴 확정 주문 순서로 찾는다 → {hit} 또는 {why, none(양쪽 다 읽었고 새 주문 없음)}
  const find = async () => {
    const conf = confBefore ? await confRead().catch(() => null) : null;
    let list; try { list = await cdcDayOrders(s, day); } catch (e) { return { why: '주문 목록 조회 실패' }; }
    const fresh = list.filter(r => !before.has(oid(r))); let readErr = false;
    for (const o of fresh) {
      try {
        const g = cdcFields(await cdcOrderPage(s, { condition: 'U', millCD: s.millCD, yymmddDT: o.yymmddDT || day, seqNO: o.seqNO, informEmpNO: o.informEmpNO || '' }));
        const cd = cdcVals(g, 'itemCD'), qt = cdcVals(g, 'itemQTY'), am = cdcVals(g, 'itemAMT');
        const got = cd.map((c, i) => ({ code: c, qty: cdcNum(qt[i]), amt: cdcNum(am[i]) })).filter(x => x.code);
        if (cdcKey(got) !== want) continue;
        return { hit: { no: cdcVals(g, 'orderNO')[0] || noOf(o), seq: String(o.seqNO), amt: got.reduce((a, x) => a + x.amt, 0), direct: cdcVals(g, 'directYN')[0] === 'Y' } };
      } catch (e) { readErr = true; }
    }
    if (!conf) return { why: '확정 현황을 읽지 못함' };
    const same = l => l.filter(o => cdcKey(o.items) === want), added = same(conf).length - same(confBefore).length;
    // 저장 전부터 있던 같은 품목의 미확정 주문이 그사이 확정된 것일 수도 있다 → 사라진 주문 수보다 많이 늘었을 때만 내 주문으로 본다
    const now = new Set(seqs(list)), gone = [...before].filter(x => !now.has(x)).length;
    if (added > gone) { const o = same(conf).filter(x => x.date === day)[0] || same(conf)[0]; return { hit: { no: '', seq: '', confirmed: true, amt: o.sum, direct: null } }; }
    if (added > 0) return { why: '같은 품목의 다른 주문이 함께 확정되어 구분할 수 없음' };
    return fresh.length ? { why: (readErr ? '새 주문을 읽지 못함' : '새 주문의 품목이 보낸 것과 다름') + ': ' + fresh.map(noOf).join(', ') } : { none: true, why: '새 주문이 목록에 없음' };
  };
  let f2 = await find();
  if (!f2.hit) { await new Promise(r => setTimeout(r, 1500)); f2 = await find(); }   // 목록에 늦게 뜨는 경우 한 번만 더 읽는다(저장은 다시 하지 않음)
  const hit = f2.hit;
  if (!hit) {
    if (f2.none && !sendErr && st >= 400 && st < 500) throw new Error('CDC가 주문을 받지 않았습니다 (HTTP ' + st + ')');
    return unknown((sendErr ? '연결 끊김, ' : '') + f2.why);
  }
  const warn = [];
  if (hit.amt !== sum) warn.push('CDC에 들어간 금액(' + hit.amt + ')이 계산한 금액(' + sum + ')과 다릅니다');
  if (hit.direct != null && hit.direct !== !!dr) warn.push('직송 여부가 요청과 다르게 저장됐습니다');
  if (hit.direct == null && dr) warn.push('바로 확정된 주문이라 직송 여부를 확인하지 못했습니다');
  return { ok: true, ver: 11, orderNo: hit.no, seq: hit.seq, confirmed: !!hit.confirmed, date: day, sum, vat, verified: !warn.length, warn: warn.join(' · ') };
}
// ── v10: 확정된 주문 — '제품 주문 확정 현황'(/order/itemOrderConfirmList). 확정되면 getItemOrderListSimple 에서 빠진다.
// 표(fm_table_list) 19칸: NO·확정일·대리점·도착예정·본사직송 | 대분류·중분류·Barcode·품번·수량·단가·주문금액·VAT·총금액·비고 | 직송·배송지·전화·주소
// 같은 주문의 둘째 품목부터는 앞 5칸·뒤 4칸이 rowspan 이라 10칸. 소계 줄은 품번 칸 앞에 '소계'. 주문번호·순번은 이 화면에 없다.
async function cdcConfirmed(s, from, to) {
  const h = await cdcPost(s, '/order/itemOrderConfirmList', { millCD: s.millCD, startDT: from, endDT: to, itemNM: '', itemGrpTP2: '', itemGrpTP3: '' }, true);
  const t = cdcTables(h).find(x => x.id === 'fm_table_list');
  if (!t) throw new Error('CDC 확정 현황 표를 읽지 못했습니다');
  const out = []; let cur = null;
  const item = c => ({ grp1: c[0], grp2: c[1], code: c[2], pn: c[3], qty: cdcNum(c[4]), price: cdcNum(c[5]), amt: cdcNum(c[6]), vat: cdcNum(c[7]), total: cdcNum(c[8]), memo: c[9] || '' });
  for (const r of t.rows) {
    if (r.some(x => /소계|합계/.test(x))) continue;
    if (r.length >= 19 && /^\d+$/.test(r[0]) && /^\d{4}\/\d{2}\/\d{2}$/.test(r[1])) {
      cur = { no: +r[0], date: r[1], arrive: r[3], hqDirect: r[4], direct: r[15], directCust: r[16], directTel: r[17], directAddr: r[18], items: [] };
      out.push(cur); cur.items.push(item(r.slice(5, 15)));
    } else if (r.length === 10 && cur) cur.items.push(item(r));
  }
  out.forEach(o => { o.sum = o.items.reduce((a, x) => a + x.amt, 0); });
  return out;
}
const CDC_ROUTES = {
  order: (s, b) => cdcOrder(s, b),
  async ping(s, b, cred) { return { ok: true, ver: 11, user: mask(cred.id), cust: s.cust }; },
  async item(s, b) {
    const q = String(b.q || '').trim(); if (!q) throw new Error('품번을 넣어 주세요');
    const ac = await cdcPost(s, '/getItemAutoCompleteList', { searchText: q });
    let names = ((ac && ac.list) || []).map(x => String(x.codeName || '').trim()).filter(Boolean);
    if (!names.some(n => n.toUpperCase() === q.toUpperCase())) names.unshift(q);
    names = names.filter((n, i) => names.indexOf(n) === i).slice(0, 10);
    const got = await Promise.all(names.map(n => cdcOne(s, n).catch(() => null)));
    return { ok: true, ver: 8, at: Date.now(), items: got.filter(Boolean) };
  },
  async items(s, b) {
    const pns = (Array.isArray(b.pns) ? b.pns : []).map(x => String(x || '').trim()).filter(Boolean).slice(0, 30);
    const out = [];
    for (let i = 0; i < pns.length; i += 6) {
      const part = await Promise.all(pns.slice(i, i + 6).map(pn => cdcOne(s, pn).then(r => r ? Object.assign({ pn, found: true }, r) : { pn, found: false }).catch(e => ({ pn, found: false, error: String(e && e.message || e) }))));
      out.push(...part);
    }
    return { ok: true, ver: 9, at: Date.now(), items: out };
  },
  async purchases(s, b) {
    const from = cdcDate(b.from) || cdcKst(-60), to = cdcDate(b.to) || cdcKst(0);
    const h = await cdcPost(s, '/deal/itemDeadLineList', { millCD: s.millCD, custCD: s.custCD, startDT: from, endDT: to, itemCD: '', itemGrpTP2: '', itemGrpTP3: '' }, true);
    const t = cdcTables(h).find(x => x.id === 'fm_table_list');
    const rows = ((t && t.rows) || []).filter(r => r.length >= 13).map(r => ({ grp1: r[0], grp2: r[1], pn: r[2], taxDate: r[3], specDate: r[4], kind: r[5], qty: cdcNum(r[6]), outQty: cdcNum(r[7]), unit: r[8], price: cdcNum(r[9]), cur: r[10], amt: cdcNum(r[11]), vat: cdcNum(r[12]), memo: r[13] || '' }));
    return { ok: true, ver: 8, from, to, rows };
  },
  async taxbills(s, b) {
    const from = cdcDate(b.from) || cdcKst(-90), to = cdcDate(b.to) || cdcKst(0);
    const h = await cdcPost(s, '/deal/taxBillRecepList', { millCD: s.millCD, custCD: s.custCD, startDT: from, endDT: to }, true);
    const rows = [];
    cdcTables(h).forEach(t => { if (t.id === 'fm_table' || t.id === 'accum_table') return; t.rows.forEach(r => { if (r.length >= 5 && /^\d{4}\/\d{2}\/\d{2}$/.test(r[0])) rows.push({ date: r[0], desc: r[1], amt: cdcNum(r[2]), vat: cdcNum(r[3]), total: cdcNum(r[4]), slip: r[5] || '', nts: r[6] || '' }); }); });
    return { ok: true, ver: 8, from, to, rows };
  },
  async payable(s, b) {
    const ym = cdcKst(0).slice(0, 7);
    const from = cdcYm(b.from) || ym, to = cdcYm(b.to) || ym;
    const h = await cdcPost(s, '/deal/accountsPayList', { millCD: s.millCD, sYearMMYM: from, eYearMMYM: to }, true);
    const groups = cdcTables(h).filter(t => t.rows.length >= 2 && t.rows[0].length === 1).map(t => ({ title: t.rows[0][0].replace(/\s+/g, ''), rows: t.rows.slice(1).filter(r => r.length >= 2).map(r => [r[0].replace(/\s+/g, ''), cdcNum(r[1])]) }));
    return { ok: true, ver: 8, from, to, groups };
  },
  async confirmed(s, b) {
    const from = cdcDate(b.from) || cdcKst(-30), to = cdcDate(b.to) || cdcKst(0);
    return { ok: true, ver: 10, from, to, orders: await cdcConfirmed(s, from, to) };
  },
  async orders(s, b) {
    const from = cdcDate(b.from) || cdcKst(-30), to = cdcDate(b.to) || cdcKst(0);
    const j = await cdcPost(s, '/order/getItemOrderListSimple', { startDT: from, endDT: to, millCD: s.millCD, custCD: s.custCD });
    const orders = ((j && j.list) || []).map(r => ({ date: r.yymmddDT || '', seq: r.seqNO || '', orderNo: r.orderNO || '', confirm: r.confirmYN || '', chul: r.chulYN || '', chulDate: r.chulDT || '', memo: r.mstBigo || '', n: cdcNum(r.dtlCnt), proc: r.procTP || '' }));
    return { ok: true, ver: 8, from, to, orders };
  },
};

// ── v12 한국SMC 재고정보 ─────────────────────────────────────────────────
// 화면은 한 번에 20줄. 폼 그대로 POST 하면 결과가 같은 표에 채워져 돌아온다 (EUC-KR).
const SMC_URL = 'https://www.smckorea.co.kr/homepage/ver3.5/srch/mdnm_split_list_homein.asp';
async function smcStock(items) {
  const list = (Array.isArray(items) ? items : []).map(x => ({ pn: String((x && x.pn) || '').trim().toUpperCase(), qty: Math.min(999999, Math.max(1, Math.ceil(Number(x && x.qty) || 1))) }));
  if (!list.length) return { ok: false, error: '품번이 없습니다' };
  if (list.length > 100) return { ok: false, error: '한 번에 100개까지입니다' };
  const bad = list.find(x => !/^[A-Z0-9][A-Z0-9 .,_\/+()*=#-]{0,59}$/.test(x.pn));
  if (bad) return { ok: false, error: '품번에 쓸 수 없는 글자가 있습니다: ' + bad.pn.slice(0, 60) };
  const out = [];
  for (let i = 0; i < list.length; i += 20) out.push(...await smcPage(list.slice(i, i + 20)));
  return { ok: true, ver: 15, items: out };
}
async function smcPage(part) {
  const f = new URLSearchParams({ call_3s: 'Y', mdnm_number: '20' });
  for (let i = 0; i < 20; i++) { f.set('paste' + i, part[i] ? part[i].pn : ''); f.set('qty' + i, part[i] ? String(part[i].qty) : ''); }
  const r = await fetch(SMC_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: f.toString(), signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('SMC 페이지 응답 이상 (HTTP ' + r.status + ')');
  return smcParse(new TextDecoder('euc-kr').decode(await r.arrayBuffer()), part);
}
function smcParse(html, part) {
  const text = h => h.replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const rows = html.split(/<tr[\s>]/i);
  return part.map((x, i) => {
    const row = rows.find(t => t.includes('name="paste' + i + '"')) || '';
    const val = (row.match(new RegExp('name="paste' + i + '"[^>]*\\svalue="([^"]*)"')) || [])[1];
    const td = row.replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/gi, ' ').split(/<td[^>]*>/i).slice(1);
    // 칸: 번호 · 품번 · 수량 · 대전 물류창고 · 위탁점 재고 · 체크 · 사양조회. 줄이 어긋나면 남의 재고를 읽지 않도록 멈춘다
    if (td.length !== 7 || String(val || '').trim().toUpperCase() !== x.pn) throw new Error('SMC 페이지 모양이 바뀌어 결과를 읽지 못했습니다');
    const stock = text(td[3]);
    if (stock && !/^(여유|부족|없음)$/.test(stock)) throw new Error('SMC 페이지에 모르는 재고 표시가 있습니다: ' + stock.slice(0, 20));
    return { pn: x.pn, qty: x.qty, stock, check: text(td[5]).replace(/[●\s]+$/, ''), old: /구형/.test(td[6]), lot: /LOT\s*관리/i.test(td[6]), consign: !!text(td[4]) || /<(a|img|button)\b/i.test(td[4]) };
  });
}

// ── v13 한국SMC 대체 후보 · 품번 사양 ───────────────────────────────
// 후보 = 재고정보의 [상세 조회]가 보여 주는 '재고 보유 품번'(최대 20개쯤, 있음/없음만) → 수량 기준 재고는 smcStock 으로 다시 본다.
const SMC_CAND_URL = 'https://www.smckorea.co.kr/homepage/ver3.5/srch/hconfiguration_pop_ajax.asp?query=';
const SMC_SPEC_URL = 'https://www.smckorea.co.kr/homepage/ver3.5/srch/spec_compare_home.asp?pmbn=';
const SMC_PN = /^[A-Z0-9][A-Z0-9 .,_\/+()*=#-]{0,59}$/;
async function smcGet(u) {
  const r = await fetch(u, { signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('SMC 페이지 응답 이상 (HTTP ' + r.status + ')');
  return new TextDecoder('euc-kr').decode(await r.arrayBuffer());
}
const smcText = h => String(h || '').replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
async function smcAlt(b) {
  const up = x => String(x || '').trim().toUpperCase(), pn = up(b.pn), qty = Math.min(999999, Math.max(1, Math.ceil(Number(b.qty) || 1)));
  if (!pn) return { ok: false, error: '품번이 없습니다' };
  const add = (Array.isArray(b.add) ? b.add : []).map(up).filter(Boolean);
  if (add.length > 20) return { ok: false, error: '추가 품번은 한 번에 20개까지입니다' };
  const bad = [pn].concat(add).find(x => !SMC_PN.test(x));
  if (bad) return { ok: false, error: '품번에 쓸 수 없는 글자가 있습니다: ' + bad.slice(0, 60) };
  const cand = b.find === false ? [] : smcCandParse(await smcGet(SMC_CAND_URL + encodeURIComponent(pn)), pn);
  const all = [...new Set([pn].concat(add, cand))].slice(0, 45);
  const st = await smcStock(all.map(x => ({ pn: x, qty })));
  return { ok: true, ver: 13, found: cand.length, items: st.items.map(x => Object.assign(x, { cand: cand.includes(x.pn) })) };
}
async function smcSpec(b) {
  const list = [...new Set((Array.isArray(b.pns) ? b.pns : []).map(x => String(x || '').trim().toUpperCase()).filter(Boolean))];
  if (!list.length) return { ok: false, error: '품번이 없습니다' };
  if (list.length > 8) return { ok: false, error: '한 번에 8개까지입니다' };
  const bad = list.find(x => !SMC_PN.test(x));
  if (bad) return { ok: false, error: '품번에 쓸 수 없는 글자가 있습니다: ' + bad.slice(0, 60) };
  const parts = []; for (let i = 0; i < list.length; i += 2) parts.push(list.slice(i, i + 2));
  const r = await Promise.all(parts.map(async p => smcSpecParse(await smcGet(SMC_SPEC_URL + encodeURIComponent(p.join(';') + ';')), p)));
  return { ok: true, ver: 13, spec: Object.assign({}, ...r) };
}
function smcCandParse(html, pn) {
  const i = html.indexOf('id="seqlist"');
  if (i < 0) throw new Error('SMC 재고 보유 품번 목록의 모양이 바뀌었습니다');
  const out = [];
  html.slice(i).split(/<tr[\s>]/i).slice(1).forEach(t => {
    const m = t.match(/pop3s\('([^']+)'\)/); if (!m) return;
    const p = m[1].trim().toUpperCase();
    if (p !== pn && SMC_PN.test(p) && /있음/.test(smcText(t)) && !out.includes(p)) out.push(p);
  });
  return out;
}
function smcSpecParse(html, part) {
  const o = {};
  html.replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/gi, ' ').split(/class="checktd2"/i).slice(1).forEach(t => {
    const p = smcText(t.slice(t.indexOf('>') + 1, t.search(/<\/td>/i))).toUpperCase();
    o[p] = (t.slice(0, t.search(/<\/table>/i)).match(/<tr>\s*<td>[\s\S]*?<\/tr>/gi) || []).map(r => (r.match(/<td>[\s\S]*?<\/td>/gi) || []).map(smcText)).filter(c => c.length === 3 && c[0]);
  });
  // 요청한 품번의 칸이 빠졌으면 다른 품번의 사양을 읽지 않도록 멈춘다
  const miss = part.find(p => !o[p]);
  if (miss) throw new Error('SMC 사양 비교에서 품번을 찾지 못했습니다: ' + miss);
  return o;
}

// ── v14 한국SMC 품번 상세 재고 칸 ───────────────────────────────────
// 품번 상세(search.asp)가 부르는 재고 칸. 로그인 없이 열린다(12-30 확인). 품번마다 1번씩 부르므로 한 번에 40개까지, 4개씩 나눠 부른다.
//  logi: '100+' | '100-' | '10-' | '0' | ''(못 읽음) · combo: [조합가능] 수량(없으면 0) · prod: 국내생산가능품 · nosup: 비고에 공급불가 · ask: 별도문의
const SMC_DETAIL_URL = 'https://www.smckorea.co.kr/homepage/ver3.5/srch/ajax/result_as400_ajax.asp?auth=&query=';
async function smcDetail(b) {
  const list = [...new Set((Array.isArray(b.pns) ? b.pns : []).map(x => String(x || '').trim().toUpperCase()).filter(Boolean))];
  if (!list.length) return { ok: false, error: '품번이 없습니다' };
  if (list.length > 40) return { ok: false, error: '한 번에 40개까지입니다' };
  const bad = list.find(x => !SMC_PN.test(x));
  if (bad) return { ok: false, error: '품번에 쓸 수 없는 글자가 있습니다: ' + bad.slice(0, 60) };
  const out = [];
  for (let i = 0; i < list.length; i += 4) out.push(...await Promise.all(list.slice(i, i + 4).map(async pn => {
    const r = await fetch(SMC_DETAIL_URL + encodeURIComponent(pn), { headers: { 'X-Requested-With': 'XMLHttpRequest', 'Referer': 'https://www.smckorea.co.kr/homepage/ver3.5/srch/search.asp?query=' + encodeURIComponent(pn), 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('SMC 상세 페이지 응답 이상 (HTTP ' + r.status + ')');
    return smcDetailParse(new TextDecoder('euc-kr').decode(await r.arrayBuffer()), pn);
  })));
  return { ok: true, ver: 14, items: out };
}
function smcDetailParse(html, pn) {
  const i = html.indexOf('srch_busan_stock'), j = html.indexOf('srch_3s_red11', i);
  if (i < 0 || j < 0) return { pn, found: false };
  const seg = html.slice(i, j).replace(/<!--[\s\S]*?-->/g, ' ');
  const cells = seg.split(/<th[^>]*>/i);
  const logiCell = cells.find(c => /대전\s*물류/.test(c)) || '';
  const logiTxt = smcText(logiCell.replace(/^[\s\S]*?<\/th>/i, ''));
  const noteCell = cells.find(c => /^\s*비고/.test(c)) || '';
  const t = smcText(seg);
  const logi = /100\s*개\s*이상/.test(logiTxt) ? '100+' : /100\s*개\s*이하/.test(logiTxt) ? '100-' : /10\s*개\s*이하/.test(logiTxt) ? '10-' : /^0(\s|$)/.test(logiTxt) ? '0' : '';
  const cm = t.match(/\[\s*조합가능\s*\]\s*([0-9,]+)\s*개/);
  return { pn, found: true, logi, combo: cm ? Number(cm[1].replace(/,/g, '')) : 0, prod: /국내생산가능품/.test(t), nosup: /공급불가/.test(smcText(noteCell)), ask: /별도\s*문의/.test(t), raw: t.replace(/^.*?대전\s*물류\s*창고/, '').replace(/구매문의/g, '').replace(/<.*$/, '').replace(/\s+/g, ' ').trim().slice(0, 120) };
}
