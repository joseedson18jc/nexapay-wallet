// NexaPay · Cloudflare Worker: the login page and the Claude proxy. Every other file is a static asset.
// Port of api/claude.js (Vercel) with the same request checks (guard.js, copied next to this file).
//
//   GET  /api/claude                → { configured: boolean }   (the page checks this on load)
//   POST /api/claude/v1/messages    → Messages API, streamed     (also POST /api/claude)
//   /api/audit…                      → the audit trail (audit.js)
//
// The Anthropic key lives only in a Worker secret: Cloudflare → Workers & Pages → nexapay-wallet →
// Settings → Variables and Secrets → Add → Secret, name ANTHROPIC_API_KEY. With it set, the login page is
// served with <meta name="nexapay-ai-endpoint" content="/api/claude">, so signed-in people need no key of
// their own. Without it, nothing changes: each person can still add their own key in AI settings.
// Optional variables: AI_RATE_LIMIT (requests per address per 10 min, default 60), ALLOWED_ORIGIN.
import { audit } from "./audit.js";
import { clean } from "./guard.js";

const BETAS = new Set(["server-side-fallback-2026-07-01"]);
const MAX_BODY = 900000;
const WINDOW = 10 * 60e3;
const hits = new Map();

const json = (status, obj, extra = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...extra } });
const fail = (status, type, message, extra = {}) => json(status, { type: "error", error: { type, message } }, { "x-should-retry": "false", ...extra });

function originOk(req, env) {
  const origin = req.headers.get("Origin") || "";
  if (!origin) return { origin, ok: false };
  const extra = String(env.ALLOWED_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (extra.includes(origin)) return { origin, ok: true };
  try {
    const u = new URL(origin), self = new URL(req.url);
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "[::1]";
    return { origin, ok: u.host === self.host && (u.protocol === "https:" || (u.protocol === "http:" && local)) };
  } catch { return { origin, ok: false }; }
}

function limited(req, env) {
  const n = Number(env.AI_RATE_LIMIT), limit = Number.isFinite(n) && n > 0 ? n : 60;
  const ip = (req.headers.get("CF-Connecting-IP") || "?").slice(0, 80), now = Date.now();
  const a = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
  a.push(now); hits.set(ip, a);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW)) hits.delete(k);
  return a.length > limit ? Math.ceil((WINDOW - (now - a[0])) / 1000) : 0;
}

async function claude(req, env) {
  const { origin, ok } = originOk(req, env);
  const cors = { Vary: "Origin" };
  if (ok) Object.assign(cors, {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": req.headers.get("Access-Control-Request-Headers") || "content-type",
  });
  if (req.method === "OPTIONS") return new Response(null, { status: ok ? 204 : 403, headers: cors });
  const configured = !!env.ANTHROPIC_API_KEY;
  if (req.method === "GET") return json(200, { configured }, cors);
  if (req.method !== "POST") return fail(405, "invalid_request_error", "Use POST", cors);
  if (!ok) return fail(403, "permission_error", "This endpoint only serves the NexaPay site itself.", cors);
  if (!configured) return fail(503, "not_configured", "AI is not configured on this site yet (ANTHROPIC_API_KEY missing).", cors);
  const wait = limited(req, env);
  if (wait) return fail(429, "rate_limit_error", "Too many AI requests from this address; try again in a few minutes.", { ...cors, "retry-after": String(wait) });

  const text = await req.text();
  if (text.length > MAX_BODY) return fail(413, "request_too_large", "Request too large", cors);
  let b;
  try { b = JSON.parse(text || "{}"); } catch { return fail(400, "invalid_request_error", "Invalid JSON", cors); }
  const p = clean(b);
  if (typeof p === "string") return fail(400, "invalid_request_error", p, cors);
  const betas = String(req.headers.get("anthropic-beta") || "").split(",").map((s) => s.trim()).filter((s) => BETAS.has(s));
  if (p.fallbacks && !betas.includes("server-side-fallback-2026-07-01")) betas.push("server-side-fallback-2026-07-01");

  const headers = { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": env.ANTHROPIC_VERSION || "2023-06-01" };
  if (betas.length) headers["anthropic-beta"] = betas.join(",");
  let up;
  try {
    up = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers, body: JSON.stringify(p), signal: req.signal });
  } catch (e) {
    console.error("claude proxy", String(e));
    return fail(502, "api_error", "Could not reach the Anthropic API.", { ...cors, "x-should-retry": "true" });
  }
  const h = new Headers(cors);
  h.set("content-type", up.headers.get("content-type") || (p.stream ? "text/event-stream" : "application/json"));
  h.set("cache-control", "no-store");
  for (const k of ["request-id", "retry-after"]) { const v = up.headers.get(k); if (v) h.set(k, v); }
  if (!up.ok) h.set("x-should-retry", up.status === 429 || up.status >= 500 ? "true" : "false");
  return new Response(up.body, { status: up.status, headers: h });
}

async function loginPage(req, env) {
  if (!env.ANTHROPIC_API_KEY) return env.ASSETS.fetch(req);
  // With the shared key on, name the proxy in the page. Ask for the full file so the rewrite always applies.
  const q = new Headers(req.headers); q.delete("If-None-Match"); q.delete("If-Modified-Since");
  const res = await env.ASSETS.fetch(new Request(req.url, { method: req.method, headers: q }));
  if (!res.ok || !(res.headers.get("content-type") || "").includes("text/html")) return res;
  const out = new HTMLRewriter()
    .on('meta[name="nexapay-ai-endpoint"]', { element(e) { e.setAttribute("content", "/api/claude"); } })
    .transform(res);
  const h = new Headers(out.headers); h.delete("ETag"); h.set("cache-control", "no-cache");
  return new Response(out.body, { status: out.status, headers: h });
}

export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (path === "/api/claude" || path === "/api/claude/" || path === "/api/claude/v1/messages") return claude(req, env);
    if (path === "/api/audit" || path.startsWith("/api/audit/")) return audit(req, env);
    if (path.startsWith("/api/")) return fail(404, "not_found_error", "Not found");
    if (path === "/" || path === "/index.html") return loginPage(req, env);
    return env.ASSETS.fetch(req);
  },
};
