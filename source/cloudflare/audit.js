// NexaPay · audit trail of the closed site: who signed in, who is online and what each person did.
//
//   GET  /api/audit            → { configured }                       does this copy of the site keep a trail?
//   POST /api/audit/login      { id, name, kek, keep } → { token }    a sign-in; the token names the person from then on
//   POST /api/audit/fail       { id }                                 a wrong password for an existing login
//   POST /api/audit/events     { vis, ev: [...] }                     what the person did; empty = "still here"
//   POST /api/audit/logout
//   GET  /api/audit/people     admins: everyone, with online state and totals
//   GET  /api/audit/visits     admins: each time a person came in (uid), newest first, at most 500
//   GET  /api/audit/log        admins: the trail (uid, kind, q, from, to, before, limit)
//
// How a person is known. The site key is the same for everyone, so it can't tell people apart. At sign-in the
// browser sends the key it made from the password (never the password). If that key opens the person's entry in
// access/keyring.json, they are who they say, and the entry says whether they are an admin. The key is used for
// that check only: it is not stored or logged. The browser's token is stored here only as a hash.
//
// Limits. Actions are reported by the person's own browser: someone technical could stop their browser from
// reporting. Sign-ins and online time can't be made up for another person. A wrong password says someone tried
// that login, not who: anyone who knows the name can cause one, so only a few are kept per login.
const LIVE = 75e3; // "online": heard from in the last 75 s (the app reports every 30 s)
const BACK = 5 * 6e4; // silent this long, then heard again: the person came back. Shorter is a reload.
const MAX_BODY = 256e3, MAX_EVENTS = 300;
const KINDS = new Set(["page", "click", "field", "submit", "download", "copy", "print", "file", "link", "action", "payment", "ai"]);
const enc = new TextEncoder();
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const str = (v, n) => String(v ?? "").slice(0, n);
const reply = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const no = (status, error) => reply(status, { error });

async function aes(raw, box) {
  const k = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(box.iv) }, k, b64(box.data))));
}

let ringCache = null;
/** The live list of logins. Kept for 30 s, so a removed login stops working within that time of being published. */
async function keyring(req, env, fresh) {
  if (!fresh && ringCache && Date.now() - ringCache.at < 30e3) return ringCache.ring;
  const r = await env.ASSETS.fetch(new Request(new URL("/access/keyring.json", req.url)));
  if (!r.ok) throw new Error("keyring " + r.status);
  ringCache = { at: Date.now(), ring: await r.json() };
  return ringCache.ring;
}
const entryTag = async (e) => (await sha(e.k)).slice(0, 16);

const hits = new Map();
/** Per address, in this Worker instance: enough to slow someone guessing, not a hard limit. */
function tooMany(req, what, max) {
  const k = what + "|" + (req.headers.get("CF-Connecting-IP") || "?"), now = Date.now();
  const a = (hits.get(k) || []).filter((t) => now - t < 6e5);
  a.push(now); hits.set(k, a);
  if (hits.size > 5000) hits.clear();
  return a.length > max;
}

function where(req) {
  const cf = req.cf || {}, ua = req.headers.get("User-Agent") || "";
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "";
  const br = /MicroMessenger/.test(ua) ? "WeChat" : /Edg/.test(ua) ? "Edge" : /OPR/.test(ua) ? "Opera" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "";
  return { ip: str(req.headers.get("CF-Connecting-IP"), 60), place: str([cf.city, cf.country].filter(Boolean).join(", "), 80), device: [br, os].filter(Boolean).join(" · ") };
}

const addEvent = (db, t, uid, sid, n, kind, label, detail) =>
  db.prepare("INSERT OR IGNORE INTO events (t, uid, sid, n, kind, page, label, detail) VALUES (?, ?, ?, ?, ?, '', ?, ?)").bind(t, uid, sid, n, kind, label, detail);

async function login(req, env, b) {
  if (tooMany(req, "login", 30)) return no(429, "rate");
  const id = str(b.id, 32), name = str(b.name, 80);
  const ring = await keyring(req, env, true), e = Object.hasOwn(ring.users, id) ? ring.users[id] : null;
  let own = null;
  if (e && (await sha("nexpl|" + name)).slice(0, 32) === id) { try { own = await aes(b64(str(b.kek, 64)), { iv: e.iv, data: e.k }); } catch { /* wrong key */ } }
  if (!own) return no(403, "login");
  const db = env.AUDIT, now = Date.now(), admin = own.a ? 1 : 0, w = where(req);
  const todo = [];
  if (admin) {
    // An admin's sign-in also opens the list of people, so the trail can show those who never signed in.
    try {
      for (const p of await aes(b64(own.a), ring.dir)) todo.push(person(db, (await sha("nexpl|" + p.n)).slice(0, 32), p.n, p.d, p.a));
    } catch (x) { console.error("audit people", String(x)); }
  }
  todo.push(db.prepare("INSERT INTO people (uid, name, admin) VALUES (?, ?, ?) ON CONFLICT (uid) DO UPDATE SET name = excluded.name, admin = excluded.admin").bind(id, name, admin));
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  todo.push(db.prepare("INSERT INTO sessions (tok, uid, tag, admin, t0, exp, seen) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(await sha(token), id, await entryTag(e), admin, now, now + (b.keep ? 30 * 864e5 : 12 * 36e5), now));
  const out = await db.batch(todo), sid = out[out.length - 1].results[0].id;
  await db.batch([
    db.prepare("INSERT INTO visits (uid, sid, pw, t0, seen, ip, place, device) VALUES (?, ?, 1, ?, ?, ?, ?, ?)").bind(id, sid, now, now, w.ip, w.place, w.device),
    addEvent(db, now, id, sid, "login", "login", w.device, [w.place, w.ip].filter(Boolean).join(" · ")),
  ]);
  return reply(200, { token });
}
const person = (db, uid, name, full, admin) =>
  db.prepare("INSERT INTO people (uid, name, full, admin) VALUES (?, ?, ?, ?) ON CONFLICT (uid) DO UPDATE SET name = excluded.name, full = excluded.full, admin = excluded.admin")
    .bind(uid, str(name, 80), str(full, 120), admin ? 1 : 0);

async function fail(req, env, b) {
  if (tooMany(req, "fail", 20)) return no(429, "rate");
  const id = str(b.id, 32), ring = await keyring(req, env);
  if (Object.hasOwn(ring.users, id)) {
    const w = where(req);
    const now = Date.now(), n = await env.AUDIT.prepare("SELECT COUNT(*) n FROM events WHERE uid = ? AND t > ? AND kind = 'fail'").bind(id, now - 6e5).first();
    if (n.n < 10) await addEvent(env.AUDIT, now, id, 0, crypto.randomUUID(), "fail", w.device, [w.place, w.ip].filter(Boolean).join(" · ")).run();
  }
  return reply(200, {});
}

/** The session behind the request's token, or null: unknown, ended, expired, or its password changed or access was removed. */
async function session(req, env) {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get("Authorization") || "");
  if (!m) return null;
  const s = await env.AUDIT.prepare("SELECT * FROM sessions WHERE tok = ?").bind(await sha(m[1])).first();
  if (!s || s.ended || s.exp < Date.now()) return null;
  const ring = await keyring(req, env), e = Object.hasOwn(ring.users, s.uid) ? ring.users[s.uid] : null;
  return e && (await entryTag(e)) === s.tag ? s : null;
}

async function events(req, env, s, b) {
  const db = env.AUDIT, w = where(req), now = Date.now(), vis = [1, 0, -1].includes(b.vis) ? b.vis : s.vis; // 1 in front, 0 hidden, -1 closed; none: as it was
  // Each event says how long ago it happened, so a wrong clock on the person's device doesn't matter.
  const ev = (Array.isArray(b.ev) ? b.ev : []).slice(0, MAX_EVENTS).filter((x) => x && KINDS.has(x.k)).map((x) => ({
    t: now - Math.min(Math.max(Number(x.ago) || 0, 0), now - s.t0), n: str(x.n, 40), k: x.k, p: str(x.p, 80), l: str(x.l, 300), d: str(x.d, 2000),
  }));
  const gap = now - s.seen;
  // In one transaction, and against the stored time: two tabs waking together count as one return.
  const back = " FROM sessions WHERE id = ? AND seen < ?", since = now - BACK;
  const todo = [
    db.prepare("INSERT INTO visits (uid, sid, pw, t0, seen, ip, place, device) SELECT uid, id, 0, ?, ?, ?, ?, ?" + back).bind(now, now, w.ip, w.place, w.device, s.id, since),
    db.prepare("INSERT OR IGNORE INTO events (t, uid, sid, n, kind, page, label, detail) SELECT ?, uid, id, ?, 'open', '', ?, ?" + back).bind(now, "open-" + now, w.device, [w.place, w.ip].filter(Boolean).join(" · "), s.id, since),
    db.prepare("UPDATE visits SET seen = ?, active = active + ? WHERE id = (SELECT MAX(id) FROM visits WHERE sid = ?)").bind(now, s.vis === 1 && gap < LIVE ? gap : 0, s.id),
    db.prepare("UPDATE sessions SET seen = ?, vis = ? WHERE id = ?").bind(now, vis, s.id),
  ];
  if (ev.length) todo.push(db.prepare("INSERT OR IGNORE INTO events (t, uid, sid, n, kind, page, label, detail) SELECT value->>'t', ?, ?, value->>'n', value->>'k', value->>'p', value->>'l', value->>'d' FROM json_each(?)")
    .bind(s.uid, s.id, JSON.stringify(ev)));
  await db.batch(todo);
  return reply(200, {});
}

async function people(req, env) {
  const now = Date.now(), db = env.AUDIT, ring = await keyring(req, env);
  const [ps, ss, vs, last, ev] = await db.batch([
    db.prepare("SELECT * FROM people"),
    db.prepare("SELECT uid, MAX(seen) seen, MAX(CASE WHEN ended = 0 AND seen > ? THEN 1 + vis ELSE 0 END) on_ FROM sessions GROUP BY uid").bind(now - LIVE),
    db.prepare("SELECT uid, COUNT(*) visits, SUM(pw) logins, MAX(t0) last, SUM(active) active FROM visits GROUP BY uid"),
    db.prepare("SELECT uid, place, device, MAX(seen) FROM visits GROUP BY uid"),
    db.prepare("SELECT uid, COUNT(*) n, SUM(kind = 'fail') fails FROM events GROUP BY uid"),
  ]);
  const by = (r) => new Map(r.results.map((x) => [x.uid, x])), S = by(ss), V = by(vs), L = by(last), E = by(ev), P = by(ps);
  // Everyone with a login now, plus anyone removed who left a trail.
  const ids = [...new Set([...Object.keys(ring.users), ...S.keys()])];
  return reply(200, { now, people: ids.map((uid) => {
    const p = P.get(uid), s = S.get(uid), v = V.get(uid), l = L.get(uid), e = E.get(uid);
    return { uid, name: p?.name || "", full: p?.full || "", admin: !!p?.admin, removed: !Object.hasOwn(ring.users, uid),
      state: s?.on_ === 2 ? "on" : s?.on_ === 1 ? "away" : "off", visits: v?.visits || 0, logins: v?.logins || 0, last: v?.last || 0, seen: s?.seen || 0, active: v?.active || 0,
      place: l?.place || "", device: l?.device || "", events: e?.n || 0, fails: e?.fails || 0 };
  }) });
}

async function visits(env, uid) {
  const r = await env.AUDIT.prepare("SELECT id, pw, t0, seen, active, place, ip, device FROM visits WHERE uid = ? ORDER BY t0 DESC LIMIT 500").bind(uid).all();
  return reply(200, { visits: r.results });
}

async function log(env, q) {
  const w = [], a = [], add = (sql, v) => { w.push(sql); a.push(v); };
  if (q.get("uid")) add("uid = ?", q.get("uid"));
  const kinds = (q.get("kind") || "").split(",").filter(Boolean).slice(0, 20);
  if (kinds.length) { w.push("kind IN (" + kinds.map(() => "?").join(",") + ")"); a.push(...kinds); }
  if (Number(q.get("from"))) add("t >= ?", Number(q.get("from")));
  if (Number(q.get("to"))) add("t < ?", Number(q.get("to")));
  const text = (q.get("q") || "").trim().slice(0, 100);
  if (text) { const v = "%" + text.replace(/[\\%_]/g, "\\$&") + "%"; w.push("(label LIKE ? ESCAPE '\\' OR detail LIKE ? ESCAPE '\\' OR page LIKE ? ESCAPE '\\')"); a.push(v, v, v); }
  // Pages by (time, id): several events can share a millisecond.
  const [bt, bi] = (q.get("before") || "").split("-").map(Number);
  if (bt && bi) { w.push("(t < ? OR (t = ? AND id < ?))"); a.push(bt, bt, bi); }
  const limit = Math.min(Math.max(Number(q.get("limit")) || 100, 1), 1000);
  const r = await env.AUDIT.prepare("SELECT id, t, uid, sid, kind, page, label, detail FROM events" + (w.length ? " WHERE " + w.join(" AND ") : "") + " ORDER BY t DESC, id DESC LIMIT " + (limit + 1)).bind(...a).all();
  const rows = r.results.slice(0, limit), z = rows[rows.length - 1];
  return reply(200, { rows, next: r.results.length > limit ? z.t + "-" + z.id : null });
}

export async function audit(req, env) {
  const url = new URL(req.url), what = url.pathname.replace(/^\/api\/audit\/?/, "").replace(/\/$/, "");
  if (!what) return reply(200, { configured: !!env.AUDIT });
  if (!env.AUDIT) return no(503, "not_configured");
  try {
    if (req.method === "POST") {
      // Same site only: other pages can't write to the trail from a visitor's browser.
      if (req.headers.get("Origin") !== url.origin) return no(403, "origin");
      const text = await req.text();
      if (text.length > MAX_BODY) return no(413, "size");
      let b; try { b = JSON.parse(text || "{}"); } catch { b = null; }
      if (!b || typeof b !== "object") return no(400, "json");
      if (what === "login") return await login(req, env, b);
      if (what === "fail") return await fail(req, env, b);
      const s = await session(req, env);
      if (!s) return no(401, "session");
      if (what === "events") return await events(req, env, s, b);
      if (what === "logout") {
        const now = Date.now();
        await env.AUDIT.batch([env.AUDIT.prepare("UPDATE sessions SET ended = ? WHERE id = ?").bind(now, s.id), addEvent(env.AUDIT, now, s.uid, s.id, "logout", "logout", "", "")]);
        return reply(200, {});
      }
    } else if (req.method === "GET" && ["people", "visits", "log"].includes(what)) {
      const s = await session(req, env);
      if (!s) return no(401, "session");
      if (!s.admin) return no(403, "admin");
      return what === "people" ? await people(req, env) : what === "visits" ? await visits(env, url.searchParams.get("uid") || "") : await log(env, url.searchParams);
    }
    return no(404, "not_found");
  } catch (e) {
    console.error("audit", what, String(e));
    return no(500, "error");
  }
}
/** Tests only: forget the cached login list and the counters. */
export const resetAudit = () => { ringCache = null; hits.clear(); };
