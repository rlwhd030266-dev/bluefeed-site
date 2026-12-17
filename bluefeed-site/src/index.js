var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.js
var enc = new TextEncoder();
var j = /* @__PURE__ */ __name((o, s = 200, h = {}) => new Response(JSON.stringify(o), {
  status: s,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...h }
}), "j");
var has = /* @__PURE__ */ __name((list, e) => (list || "").toLowerCase().split(",").map((s) => s.trim()).includes(e), "has");
var b64e = /* @__PURE__ */ __name((buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "b64e");
var b64u = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), "b64u");
var NOW = "strftime('%Y-%m-%dT%H:%M:%SZ','now')";
var SESSION_SEC = 365 * 86400;
var same = /* @__PURE__ */ __name((a, b) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}, "same");
var pbkdf2 = /* @__PURE__ */ __name(async (pw, salt) => b64e(await crypto.subtle.deriveBits(
  { name: "PBKDF2", hash: "SHA-256", salt, iterations: 1e5 },
  await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]),
  256
)), "pbkdf2");
var sha = /* @__PURE__ */ __name(async (s) => b64e(await crypto.subtle.digest("SHA-256", enc.encode(s))), "sha");
var makePw = /* @__PURE__ */ __name(async (pw) => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return b64e(salt) + "." + await pbkdf2(pw, salt);
}, "makePw");
var checkPw = /* @__PURE__ */ __name(async (pw, stored) => {
  const [s, h] = String(stored).split(".");
  return !!(s && h) && same(await pbkdf2(pw, b64u(s)), h);
}, "checkPw");
var audit = /* @__PURE__ */ __name((env, who, action, detail) => env.DB.prepare("INSERT INTO audit(who,action,detail) VALUES(?,?,?)").bind(who, action, String(detail).slice(0, 2500)).run(), "audit");
var jbody = /* @__PURE__ */ __name(async (req) => await req.json().catch(() => null) || {}, "jbody");
var cookieOf = /* @__PURE__ */ __name((req) => (/(?:^|;\s*)bf_session=([^;]+)/.exec(req.headers.get("Cookie") || "") || [])[1], "cookieOf");
var CLEAR = "bf_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax";
async function newSession(env, email) {
  const t = b64e(crypto.getRandomValues(new Uint8Array(32))), now = Math.floor(Date.now() / 1e3);
  await env.DB.prepare("DELETE FROM sessions WHERE exp<?").bind(now).run();
  await env.DB.prepare("INSERT INTO sessions(token_hash,email,exp) VALUES(?,?,?)").bind(await sha(t), email, now + SESSION_SEC).run();
  return `bf_session=${t}; Path=/; Max-Age=${SESSION_SEC}; HttpOnly; Secure; SameSite=Lax`;
}
__name(newSession, "newSession");
async function userOf(req, env) {
  const t = cookieOf(req);
  if (!t) return null;
  return env.DB.prepare("SELECT u.email,u.name,u.role FROM sessions s JOIN users u ON u.email=s.email WHERE s.token_hash=? AND s.exp>?").bind(await sha(t), Math.floor(Date.now() / 1e3)).first();
}
__name(userOf, "userOf");
async function auth(req, env, action) {
  const count = /* @__PURE__ */ __name(async () => (await env.DB.prepare("SELECT COUNT(*) n FROM users").first()).n, "count");
  if (action === "state") return j({ setup: !await count() });
  const b = await jbody(req), email = String(b.email || "").trim().toLowerCase(), pw = String(b.pw || "");
  const k = (req.headers.get("CF-Connecting-IP") || "-") + "|" + email;
  const f = await env.DB.prepare("SELECT COUNT(*) n FROM login_fails WHERE k=? AND at > strftime('%Y-%m-%dT%H:%M:%SZ','now','-15 minutes')").bind(k).first();
  if (f.n >= 5) return j({ error: "\uC2DC\uB3C4\uAC00 \uB108\uBB34 \uB9CE\uC2B5\uB2C8\uB2E4. 15\uBD84 \uB4A4 \uB2E4\uC2DC \uD574 \uC8FC\uC138\uC694" }, 429);
  const fail = /* @__PURE__ */ __name(async (msg) => {
    await env.DB.prepare("INSERT INTO login_fails(k) VALUES(?)").bind(k).run();
    return j({ error: msg }, 401);
  }, "fail");
  if (action === "setup") {
    const code = String(env.SETUP_CODE || "");
    if (await count() || code.length < 8) return j({ error: "\uCD08\uAE30 \uC124\uC815\uC774 \uC774\uBBF8 \uB05D\uB0AC\uC2B5\uB2C8\uB2E4" }, 403);
    if (!same(String(b.code || ""), code)) return fail("\uC124\uC815 \uCF54\uB4DC\uAC00 \uB9DE\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
    if (!has(env.ADMIN_EMAILS, email)) return j({ error: "\uB300\uD45C \uC774\uBA54\uC77C\uC774 \uC544\uB2D9\uB2C8\uB2E4" }, 403);
    if (pw.length < 8) return j({ error: "\uBE44\uBC00\uBC88\uD638\uB294 8\uC790 \uC774\uC0C1\uC73C\uB85C \uD574 \uC8FC\uC138\uC694" }, 400);
    await env.DB.prepare("INSERT INTO users(email,name,role,pw) VALUES(?,?,'admin',?)").bind(email, String(b.name || "").trim().slice(0, 30) || "\uB300\uD45C", await makePw(pw)).run();
    await audit(env, email, "user.setup", "\uB300\uD45C \uACC4\uC815 \uC0DD\uC131");
    return j({ ok: true }, 200, { "Set-Cookie": await newSession(env, email) });
  }
  const u = await env.DB.prepare("SELECT pw FROM users WHERE email=?").bind(email).first();
  if (!u || !await checkPw(pw, u.pw)) return fail("\uC774\uBA54\uC77C \uB610\uB294 \uBE44\uBC00\uBC88\uD638\uAC00 \uB9DE\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
  await env.DB.prepare("DELETE FROM login_fails WHERE k=? OR at < strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day')").bind(k).run();
  return j({ ok: true }, 200, { "Set-Cookie": await newSession(env, email) });
}
__name(auth, "auth");
var LOGIN = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>BLUEFEED \uC9C1\uC6D0 \uB85C\uADF8\uC778</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#e8eef8;font-family:"Noto Sans KR",system-ui,sans-serif;color:#16243a}
.box{width:min(420px,92vw);background:#fff;border:1px solid #c9d6ea;border-top:5px solid #0f4c8a;padding:32px 28px}
.logo{font-weight:900;font-size:28px;color:#0f4c8a;letter-spacing:.5px}.sub{font-size:12px;color:#5b6b82;margin-bottom:22px}
h1{font-size:18px;margin:0 0 16px}label{display:grid;gap:4px;font-size:13px;color:#5b6b82;margin-bottom:12px}
input{width:100%;padding:11px 12px;border:1px solid #c9d6ea;border-radius:4px;font:inherit;background:#f4f7fc;color:#16243a}
input:focus,button:focus-visible{outline:3px solid #f5b83d;outline-offset:1px}
button{width:100%;padding:12px;border:0;border-radius:4px;background:#0f4c8a;color:#fff;font:inherit;font-weight:700;cursor:pointer;margin-top:4px}
#m{color:#b3261e;font-size:13px;min-height:20px;margin:10px 0 0}.n{font-size:12px;color:#5b6b82;margin-top:14px;text-align:center}.n a{color:#0f4c8a}[hidden]{display:none!important}</style></head><body>
<div class="box"><div class="logo">BLUEFEED</div><div class="sub">AQUACULTURE FEED &amp; NUTRITION</div><h1 id="t">\uC9C1\uC6D0 \uB85C\uADF8\uC778</h1>
<form id="f"><label id="nw" hidden>\uC774\uB984<input id="n" autocomplete="name" maxlength="30"></label>
<label>\uC774\uBA54\uC77C<input id="e" type="email" autocomplete="username" required></label>
<label>\uBE44\uBC00\uBC88\uD638<input id="p" type="password" autocomplete="current-password" required></label>
<label id="cw" hidden>\uC124\uC815 \uCF54\uB4DC (\uCD5C\uCD08 1\uD68C)<input id="c" autocomplete="off"></label>
<button id="b">\uB85C\uADF8\uC778</button><p id="m" role="alert"></p></form>
<p class="n">\uD55C \uBC88 \uB85C\uADF8\uC778\uD558\uBA74 1\uB144\uAC04 \uC720\uC9C0\uB429\uB2C8\uB2E4 \xB7 <a href="/">\uD648\uD398\uC774\uC9C0\uB85C</a></p></div>
<script>var $=function(i){return document.getElementById(i)},setup=false;
fetch('/api/auth/state').then(function(r){return r.json()}).then(function(s){if(s.setup){setup=true;$('t').textContent='\uCC98\uC74C \uC124\uC815 \xB7 \uB300\uD45C \uACC4\uC815 \uB9CC\uB4E4\uAE30';$('nw').hidden=false;$('cw').hidden=false;$('b').textContent='\uACC4\uC815 \uB9CC\uB4E4\uACE0 \uC2DC\uC791';$('p').autocomplete='new-password'}}).catch(function(){});
$('f').onsubmit=function(ev){ev.preventDefault();$('m').textContent='';var body={email:$('e').value,pw:$('p').value};if(setup){body.code=$('c').value;body.name=$('n').value}
fetch('/api/auth/'+(setup?'setup':'login'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(r.ok)location.href='/team/';else $('m').textContent=d.error||'\uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4'})}).catch(function(){$('m').textContent='\uB124\uD2B8\uC6CC\uD06C \uC624\uB958'})}<\/script></body></html>`;
var body = /* @__PURE__ */ __name(async (req) => {
  const b = await req.json().catch(() => null);
  if (!b || typeof b.name !== "string" || !b.name.trim() || b.name.length > 100) return null;
  if (!b.data || typeof b.data !== "object") return null;
  const data = JSON.stringify(b.data);
  return data.length > 1e5 ? null : { name: b.name.trim(), data };
}, "body");
async function inquiry(req, env) {
  const b = await req.json().catch(() => null);
  if (!b) return j({ error: "\uC785\uB825\uAC12 \uC624\uB958" }, 400);
  if (b.website) return j({ ok: true });
  const t = /* @__PURE__ */ __name((v, n) => String(v || "").trim().slice(0, n), "t");
  const co = t(b.co, 100), ct = t(b.ct, 100);
  if (!co || !ct) return j({ error: "\uD68C\uC0AC\uBA85\uACFC \uC5F0\uB77D\uCC98\uB97C \uC785\uB825\uD574 \uC8FC\uC138\uC694" }, 400);
  const ip = req.headers.get("CF-Connecting-IP") || "-";
  try {
    const r = await env.DB.prepare("SELECT COUNT(*) n FROM audit WHERE who=? AND action='inquiry' AND at > strftime('%Y-%m-%dT%H:%M:%SZ','now','-10 minutes')").bind(ip).first();
    if (r && r.n >= 5) return j({ error: "\uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694" }, 429);
  } catch (e) {
  }
  const q = { sp: t(b.sp, 300), qty: t(b.qty, 100), wh: t(b.when, 100), msg: t(b.msg, 2e3) };
  const text = `\uD68C\uC0AC\uBA85: ${co}
\uB2F4\uB2F9\uC790\xB7\uC5F0\uB77D\uCC98: ${ct}
\uD544\uC694 \uC5B4\uC885: ${q.sp}
\uD76C\uB9DD \uBB3C\uB7C9: ${q.qty}
\uD76C\uB9DD \uC778\uB3C4 \uC2DC\uAE30: ${q.wh}
\uC694\uCCAD \uC0AC\uD56D: ${q.msg}`;
  const to = (env.INQUIRY_TO || "").split(",").map((x) => x.trim()).filter(Boolean);
  const res = env.EMAIL && to.length ? await Promise.allSettled(to.map((addr) => env.EMAIL.send({ to: addr, from: env.INQUIRY_FROM, subject: "[\uACAC\uC801 \uBB38\uC758] " + co, text }))) : [];
  try {
    await env.DB.prepare("INSERT INTO inquiries(co,ct,sp,qty,wh,msg,mailed) VALUES(?,?,?,?,?,?,?)").bind(co, ct, q.sp, q.qty, q.wh, q.msg, res.some((x) => x.status === "fulfilled") ? 1 : 0).run();
    await audit(env, ip, "inquiry", co);
  } catch (e) {
    return j({ error: "\uC804\uC1A1 \uC2E4\uD328" }, 502);
  }
  return j({ ok: true });
}
__name(inquiry, "inquiry");
function cleanLedger(b) {
  const amount = Number(b && b.amount);
  if (!b || !["\uC218\uC785", "\uC9C0\uCD9C"].includes(b.kind) || !["\uC6D0", "\uB2EC\uB7EC", "\uB8E8\uD53C\uC544"].includes(b.currency) || !isFinite(amount) || !b.date) return null;
  return { date: String(b.date).slice(0, 10), kind: b.kind, category: String(b.category || "").slice(0, 60), memo: String(b.memo || "").slice(0, 200), currency: b.currency, amount, fx: Number(b.fx) || null };
}
__name(cleanLedger, "cleanLedger");
var html = /* @__PURE__ */ __name((s, st = 200) => new Response(s, { status: st, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } }), "html");
var INQ_ST = ["\uC2E0\uADDC", "\uC5F0\uB77D\uC911", "\uACAC\uC801\uBC1C\uC1A1", "\uC644\uB8CC", "\uBCF4\uB958"];
var index_default = {
  async fetch(req, env) {
    const url = new URL(req.url), m = req.method, p = url.pathname;
    if (m !== "GET" && m !== "HEAD") {
      const o = req.headers.get("Origin");
      if (o && o !== url.origin) return j({ error: "\uD5C8\uC6A9\uB418\uC9C0 \uC54A\uC740 \uC694\uCCAD" }, 403);
    }
    if (p === "/inquiry" && m === "POST") return inquiry(req, env);
    if (p === "/login") return html(LOGIN);
    if (p === "/logout") {
      const t = cookieOf(req);
      if (t) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha(t)).run();
      return new Response(null, { status: 302, headers: { Location: "/", "Set-Cookie": CLEAR, "cache-control": "no-store" } });
    }
    if (p === "/api/auth/state") return auth(req, env, "state");
    if (p === "/api/auth/login" && m === "POST") return auth(req, env, "login");
    if (p === "/api/auth/setup" && m === "POST") return auth(req, env, "setup");
    const user = await userOf(req, env);
    if (p === "/team" || p.startsWith("/team/")) {
      if (!user) return Response.redirect(url.origin + "/login", 302);
      const a = await env.ASSETS.fetch(req), r = new Response(a.body, a);
      r.headers.set("cache-control", "private, no-store");
      return r;
    }
    if (!p.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (!user) return j({ error: "\uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4" }, 401);
    const email = user.email, role = user.role, isA = role === "admin";
    const P = p.split("/"), res = P[2], id = P[3] && decodeURIComponent(P[3]), sub = P[4], sid = P[5];
    try {
      const ledgerOk = isA || env.LEDGER_STAFF === "true";
      if (res === "me") return j({ email, name: user.name, role, ledger: ledgerOk });
      if (res === "password" && m === "POST") {
        const b = await jbody(req), u = await env.DB.prepare("SELECT pw FROM users WHERE email=?").bind(email).first();
        if (!await checkPw(String(b.old || ""), u.pw)) return j({ error: "\uD604\uC7AC \uBE44\uBC00\uBC88\uD638\uAC00 \uB9DE\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4" }, 403);
        if (String(b.pw || "").length < 8) return j({ error: "\uC0C8 \uBE44\uBC00\uBC88\uD638\uB294 8\uC790 \uC774\uC0C1\uC73C\uB85C \uD574 \uC8FC\uC138\uC694" }, 400);
        await env.DB.prepare("UPDATE users SET pw=? WHERE email=?").bind(await makePw(String(b.pw)), email).run();
        await env.DB.prepare("DELETE FROM sessions WHERE email=? AND token_hash<>?").bind(email, await sha(cookieOf(req))).run();
        await audit(env, email, "password.change", email);
        return j({ ok: true });
      }
      if (res === "users") {
        if (m === "GET") return j((await env.DB.prepare("SELECT email,name,role,created_at FROM users ORDER BY role,created_at").all()).results);
        if (!isA) return j({ error: "\uB300\uD45C\uB9CC \uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4" }, 403);
        if (m === "POST") {
          const b = await jbody(req), e = String(b.email || "").trim().toLowerCase(), nm = String(b.name || "").trim().slice(0, 30), pw = String(b.pw || "");
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || !nm || pw.length < 8) return j({ error: "\uC774\uBA54\uC77C\xB7\uC774\uB984\uC744 \uD655\uC778\uD558\uACE0 \uBE44\uBC00\uBC88\uD638\uB294 8\uC790 \uC774\uC0C1\uC73C\uB85C \uD574 \uC8FC\uC138\uC694" }, 400);
          if (await env.DB.prepare("SELECT 1 x FROM users WHERE email=?").bind(e).first()) return j({ error: "\uC774\uBBF8 \uB4F1\uB85D\uB41C \uC774\uBA54\uC77C\uC785\uB2C8\uB2E4" }, 409);
          await env.DB.prepare("INSERT INTO users(email,name,role,pw) VALUES(?,?,?,?)").bind(e, nm, b.role === "admin" ? "admin" : "staff", await makePw(pw)).run();
          await audit(env, email, "user.create", nm + " " + e);
          return j({ ok: true });
        }
        if (m === "PUT" && id) {
          const pw = String((await jbody(req)).pw || "");
          if (pw.length < 8) return j({ error: "\uBE44\uBC00\uBC88\uD638\uB294 8\uC790 \uC774\uC0C1\uC73C\uB85C \uD574 \uC8FC\uC138\uC694" }, 400);
          await env.DB.prepare("UPDATE users SET pw=? WHERE email=?").bind(await makePw(pw), id).run();
          await env.DB.prepare("DELETE FROM sessions WHERE email=?").bind(id).run();
          await audit(env, email, "user.reset", id);
          return j({ ok: true });
        }
        if (m === "DELETE" && id) {
          if (id === email) return j({ error: "\uBCF8\uC778 \uACC4\uC815\uC740 \uC0AD\uC81C\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4" }, 400);
          await env.DB.prepare("DELETE FROM sessions WHERE email=?").bind(id).run();
          await env.DB.prepare("DELETE FROM users WHERE email=?").bind(id).run();
          await audit(env, email, "user.delete", id);
          return j({ ok: true });
        }
      }
      if (res === "posts") {
        if (m === "GET" && !id) return j((await env.DB.prepare("SELECT p.*,(SELECT COUNT(*) FROM comments c WHERE c.post_id=p.id) cc FROM posts p ORDER BY pinned DESC,id DESC LIMIT 200").all()).results);
        if (m === "POST" && !id) {
          const b = await jbody(req), title = String(b.title || "").trim().slice(0, 120), text = String(b.body || "").trim().slice(0, 5e3), kind = b.kind === "notice" ? "notice" : "board";
          if (!title || !text) return j({ error: "\uC81C\uBAA9\uACFC \uB0B4\uC6A9\uC744 \uC785\uB825\uD558\uC138\uC694" }, 400);
          if (kind === "notice" && !isA) return j({ error: "\uACF5\uC9C0\uB294 \uB300\uD45C\uB9CC \uC62C\uB9B4 \uC218 \uC788\uC2B5\uB2C8\uB2E4" }, 403);
          await env.DB.prepare("INSERT INTO posts(kind,title,body,pinned,created_by) VALUES(?,?,?,?,?)").bind(kind, title, text, isA && b.pinned ? 1 : 0, email).run();
          await audit(env, email, "post.create", title);
          return j({ ok: true });
        }
        if (m === "PUT" && id && !sub) {
          if (!isA) return j({ error: "\uB300\uD45C\uB9CC \uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4" }, 403);
          await env.DB.prepare("UPDATE posts SET pinned=? WHERE id=?").bind((await jbody(req)).pinned ? 1 : 0, id).run();
          return j({ ok: true });
        }
        if (m === "DELETE" && id && !sub) {
          const o = await env.DB.prepare("SELECT created_by,title FROM posts WHERE id=?").bind(id).first();
          if (!o) return j({ error: "\uC5C6\uB294 \uAE00" }, 404);
          if (!isA && o.created_by !== email) return j({ error: "\uBCF8\uC778 \uAE00\uB9CC \uC0AD\uC81C\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4" }, 403);
          await env.DB.batch([env.DB.prepare("DELETE FROM comments WHERE post_id=?").bind(id), env.DB.prepare("DELETE FROM posts WHERE id=?").bind(id)]);
          await audit(env, email, "post.delete", o.title);
          return j({ ok: true });
        }
        if (sub === "comments" && id) {
          if (m === "GET") return j((await env.DB.prepare("SELECT * FROM comments WHERE post_id=? ORDER BY id").bind(id).all()).results);
          if (m === "POST") {
            const text = String((await jbody(req)).body || "").trim().slice(0, 1e3);
            if (!text) return j({ error: "\uB313\uAE00 \uB0B4\uC6A9\uC744 \uC785\uB825\uD558\uC138\uC694" }, 400);
            const o = await env.DB.prepare("SELECT title FROM posts WHERE id=?").bind(id).first();
            if (!o) return j({ error: "\uC5C6\uB294 \uAE00" }, 404);
            await env.DB.prepare("INSERT INTO comments(post_id,body,created_by) VALUES(?,?,?)").bind(id, text, email).run();
            await audit(env, email, "comment.create", o.title);
            return j({ ok: true });
          }
          if (m === "DELETE" && sid) {
            const q = isA ? env.DB.prepare("DELETE FROM comments WHERE id=? AND post_id=?").bind(sid, id) : env.DB.prepare("DELETE FROM comments WHERE id=? AND post_id=? AND created_by=?").bind(sid, id, email);
            if (!(await q.run()).meta.changes) return j({ error: "\uBCF8\uC778 \uB313\uAE00\uB9CC \uC0AD\uC81C\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4" }, 403);
            return j({ ok: true });
          }
        }
      }
      if (res === "inquiries") {
        if (m === "GET") return j((await env.DB.prepare("SELECT * FROM inquiries ORDER BY id DESC LIMIT 300").all()).results);
        if (m === "PUT" && id) {
          const b = await jbody(req);
          if (!INQ_ST.includes(b.status)) return j({ error: "\uC0C1\uD0DC \uAC12 \uC624\uB958" }, 400);
          await env.DB.prepare("UPDATE inquiries SET status=?,note=?,handled_by=? WHERE id=?").bind(b.status, String(b.note || "").slice(0, 500), email, id).run();
          const o = await env.DB.prepare("SELECT co FROM inquiries WHERE id=?").bind(id).first();
          await audit(env, email, "inquiry.update", `${o ? o.co : id} \u2192 ${b.status}`);
          return j({ ok: true });
        }
        if (m === "DELETE" && id) {
          if (!isA) return j({ error: "\uB300\uD45C\uB9CC \uC0AD\uC81C\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4" }, 403);
          await env.DB.prepare("DELETE FROM inquiries WHERE id=?").bind(id).run();
          return j({ ok: true });
        }
      }
      if (res === "activity") {
        const { results } = await env.DB.prepare("SELECT at,who,action,detail FROM audit WHERE action<>'inquiry' ORDER BY id DESC LIMIT 60").all();
        return j(results.filter((r) => ledgerOk || !r.action.startsWith("ledger.")).slice(0, 25));
      }
      if (res === "scenarios") {
        if (m === "GET" && !id) {
          const { results } = await env.DB.prepare(
            "SELECT id,name,created_by,created_at,updated_by,updated_at FROM scenarios ORDER BY COALESCE(updated_at,created_at) DESC"
          ).all();
          return j(results);
        }
        if (m === "GET" && id) {
          const r = await env.DB.prepare("SELECT * FROM scenarios WHERE id=?").bind(id).first();
          return r ? j({ ...r, data: JSON.parse(r.data) }) : j({ error: "\uC5C6\uB294 \uD56D\uBAA9" }, 404);
        }
        if (m === "POST") {
          const b = await body(req);
          if (!b) return j({ error: "\uC785\uB825\uAC12 \uC624\uB958" }, 400);
          const r = await env.DB.prepare("INSERT INTO scenarios(name,data,created_by) VALUES(?,?,?)").bind(b.name, b.data, email).run();
          await audit(env, email, "scenario.create", b.name);
          return j({ id: r.meta.last_row_id });
        }
        if (m === "PUT" && id) {
          const b = await body(req);
          if (!b) return j({ error: "\uC785\uB825\uAC12 \uC624\uB958" }, 400);
          await env.DB.prepare(`UPDATE scenarios SET name=?,data=?,updated_by=?,updated_at=${NOW} WHERE id=?`).bind(b.name, b.data, email, id).run();
          await audit(env, email, "scenario.update", `${id}:${b.name}`);
          return j({ ok: true });
        }
        if (m === "DELETE" && id) {
          if (role !== "admin") return j({ error: "\uB300\uD45C\uB9CC \uC0AD\uC81C\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4" }, 403);
          await env.DB.prepare("DELETE FROM scenarios WHERE id=?").bind(id).run();
          await audit(env, email, "scenario.delete", id);
          return j({ ok: true });
        }
      }
      if (res === "ledger") {
        if (!ledgerOk) return j({ error: "\uAD8C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4" }, 403);
        if (m === "GET") {
          const { results } = await env.DB.prepare("SELECT * FROM ledger ORDER BY date DESC, id DESC LIMIT 1000").all();
          return j(results);
        }
        if (m === "POST" && id === "import") {
          const body2 = await req.json().catch(() => null);
          const list = body2 && Array.isArray(body2.rows) ? body2.rows.slice(0, 500) : null;
          if (!list) return j({ error: "\uC785\uB825\uAC12 \uC624\uB958" }, 400);
          const key = /* @__PURE__ */ __name((r) => [r.date, r.kind, r.category, r.memo, r.currency, Number(r.amount)].join("|"), "key");
          const { results: ex } = await env.DB.prepare("SELECT date,kind,category,memo,currency,amount FROM ledger").all();
          const seen = new Set(ex.map(key));
          const stmts = [];
          let skipped = 0;
          for (const raw of list) {
            const r = cleanLedger(raw);
            if (!r || seen.has(key(r))) {
              skipped++;
              continue;
            }
            seen.add(key(r));
            stmts.push(env.DB.prepare("INSERT INTO ledger(date,kind,category,memo,currency,amount,fx,created_by) VALUES(?,?,?,?,?,?,?,?)").bind(r.date, r.kind, r.category, r.memo, r.currency, r.amount, r.fx, email));
          }
          if (stmts.length) await env.DB.batch(stmts);
          await audit(env, email, "ledger.import", `${stmts.length}\uAC74 \uCD94\uAC00, ${skipped}\uAC74 \uC81C\uC678`);
          return j({ added: stmts.length, skipped });
        }
        if (m === "POST") {
          const r = cleanLedger(await req.json().catch(() => null));
          if (!r) return j({ error: "\uC785\uB825\uAC12 \uC624\uB958" }, 400);
          await env.DB.prepare("INSERT INTO ledger(date,kind,category,memo,currency,amount,fx,created_by) VALUES(?,?,?,?,?,?,?,?)").bind(r.date, r.kind, r.category, r.memo, r.currency, r.amount, r.fx, email).run();
          await audit(env, email, "ledger.create", `${r.kind} ${r.amount}${r.currency}`);
          return j({ ok: true });
        }
        if (m === "DELETE" && id) {
          const q = role === "admin" ? env.DB.prepare("DELETE FROM ledger WHERE id=?").bind(id) : env.DB.prepare("DELETE FROM ledger WHERE id=? AND created_by=?").bind(id, email);
          const r = await q.run();
          if (!r.meta.changes) return j({ error: "\uBCF8\uC778\uC774 \uC785\uB825\uD55C \uD56D\uBAA9\uB9CC \uC0AD\uC81C\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4" }, 403);
          await audit(env, email, "ledger.delete", id);
          return j({ ok: true });
        }
      }
      return j({ error: "\uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 \uC694\uCCAD" }, 404);
    } catch (e) {
      return j({ error: "\uC11C\uBC84 \uC624\uB958" }, 500);
    }
  }
};
export {
  index_default as default
};
