// NexaPay · Claude proxy (Vercel Node function), built on the official Anthropic SDK.
// The Anthropic key stays on the server: Vercel → Project → Settings → Environment Variables → ANTHROPIC_API_KEY
// (mark it Sensitive), then Redeploy. Without it the site works normally and the AI parts say
// "AI is not configured on this site yet".
//
//   GET  /api/claude                → { configured: boolean }    (the page checks this on load)
//   POST /api/claude/v1/messages    → Messages API, streamed      (the browser SDK's baseURL is /api/claude)
//
// Only this site's own pages may call it (https same-origin, or http on localhost; add others in
// ALLOWED_ORIGIN, comma-separated). Requests are checked against what the page actually sends:
// models, tools, limits. A per-IP rate limit (AI_RATE_LIMIT requests per 10 minutes, default 60)
// uses x-real-ip so a caller cannot rotate the first X-Forwarded-For value. For a public site also
// consider Vercel Firewall rules or password protection, since anyone who can open the page can use the AI.
import Anthropic from "@anthropic-ai/sdk";
import { clean, clientIp, originOk } from "./guard.js";

const BETAS = new Set(["server-side-fallback-2026-07-01"]);
const MAX_BODY = 900000;
const WINDOW = 10 * 60e3;
const limitN = Number(process.env.AI_RATE_LIMIT);
const LIMIT = Number.isFinite(limitN) && limitN > 0 ? limitN : 60;
const hits = new Map();

const err = (res, status, type, message, extra = {}) => {
  res.setHeader("x-should-retry", "false");
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v);
  return res.status(status).json({ type: "error", error: { type, message } });
};

function limited(req) {
  const ip = clientIp(req), now = Date.now();
  const a = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
  a.push(now); hits.set(ip, a);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW)) hits.delete(k);
  return a.length > LIMIT ? Math.ceil((WINDOW - (now - a[0])) / 1000) : 0;
}

let client;
const sdk = () => (client ||= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 290e3 }));

export default async function handler(req, res) {
  const { origin, ok } = originOk(req);
  res.setHeader("Vary", "Origin");
  res.setHeader("Cache-Control", "no-store");
  if (ok) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", req.headers["access-control-request-headers"] || "content-type");
  }
  if (req.method === "OPTIONS") return res.status(ok ? 204 : 403).end();
  const configured = !!process.env.ANTHROPIC_API_KEY;
  if (req.method === "GET") return res.status(200).json({ configured });
  if (req.method !== "POST") return err(res, 405, "invalid_request_error", "Use POST");
  if (!ok) return err(res, 403, "permission_error", "This endpoint only serves the NexaPay site itself.");
  if (!configured) return err(res, 503, "not_configured", "AI is not configured on this site yet (ANTHROPIC_API_KEY missing).");
  const wait = limited(req);
  if (wait) return err(res, 429, "rate_limit_error", "Too many AI requests from this address; try again in a few minutes.", { "retry-after": String(wait) });

  let b = req.body;
  try { if (typeof b === "string") b = JSON.parse(b || "{}"); } catch { return err(res, 400, "invalid_request_error", "Invalid JSON"); }
  if (JSON.stringify(b || {}).length > MAX_BODY) return err(res, 413, "request_too_large", "Request too large");
  const p = clean(b);
  if (typeof p === "string") return err(res, 400, "invalid_request_error", p);
  const betas = String(req.headers["anthropic-beta"] || "").split(",").map((s) => s.trim()).filter((s) => BETAS.has(s));
  if (p.fallbacks && !betas.includes("server-side-fallback-2026-07-01")) betas.push("server-side-fallback-2026-07-01");

  const ac = new AbortController();
  res.on("close", () => { if (!res.writableEnded) ac.abort(); });
  try {
    const params = { ...p, ...(betas.length ? { betas } : {}) };
    const up = await sdk().beta.messages.create(params, { signal: ac.signal }).asResponse();
    res.status(up.status);
    res.setHeader("content-type", up.headers.get("content-type") || (p.stream ? "text/event-stream" : "application/json"));
    const rid = up.headers.get("request-id"); if (rid) res.setHeader("request-id", rid);
    if (!up.body) return res.end();
    for await (const chunk of up.body) res.write(Buffer.from(chunk));
    return res.end();
  } catch (e) {
    if (ac.signal.aborted) return res.end();
    if (e instanceof Anthropic.APIError && e.status) {
      const ra = e.headers?.get?.("retry-after"); if (ra) res.setHeader("retry-after", ra);
      res.setHeader("x-should-retry", e.status === 429 || e.status >= 500 ? "true" : "false");
      return res.status(e.status).json(e.error && typeof e.error === "object" ? e.error : { type: "error", error: { type: "api_error", message: e.message } });
    }
    console.error("claude proxy", e);
    if (res.headersSent) return res.end();
    return err(res, 502, "api_error", "Could not reach the Anthropic API.");
  }
}
