// NexaPay · Claude proxy (Vercel Node function), built on the official Anthropic SDK.
// The Anthropic key stays on the server: Vercel → Project → Settings → Environment Variables → ANTHROPIC_API_KEY
// (mark it Sensitive), then Redeploy. Without it the site works normally and the AI parts say
// "AI is not configured on this site yet".
//
//   GET  /api/claude                → { configured: boolean }    (the page checks this on load)
//   POST /api/claude/v1/messages    → Messages API, streamed      (the browser SDK's baseURL is /api/claude)
//
// Only this site's own pages may call it (same origin; add others in ALLOWED_ORIGIN, comma-separated).
// Requests are checked against what the page actually sends: models, tools, limits. A per-IP rate limit
// (AI_RATE_LIMIT requests per 10 minutes, default 60) slows down abuse; for a public site also consider
// Vercel Firewall rules or password protection, since anyone who can open the page can use the AI.
import Anthropic from "@anthropic-ai/sdk";

const MODELS = new Set(["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"]);
const FALLBACK_MODELS = /^claude-(opus|sonnet)-5-5$/;
const TOOL_NAMES = new Set(["set_kpi_goal", "create_alert", "close_alert", "add_task", "complete_task", "set_forecast_stress", "update_prospect", "add_prospect", "open_page"]);
const BETAS = new Set(["server-side-fallback-2026-07-01"]);
const EFFORTS = new Set(["low", "medium", "high"]);
const MAX_TOKENS = 16000, MAX_SYSTEM = 120000, MAX_MESSAGES = 80, MAX_BODY = 900000, MAX_SEARCHES = 6;
const WINDOW = 10 * 60e3, LIMIT = Number(process.env.AI_RATE_LIMIT) || 60;
const hits = new Map();

const err = (res, status, type, message, extra = {}) => {
  res.setHeader("x-should-retry", "false");
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v);
  return res.status(status).json({ type: "error", error: { type, message } });
};

function originOk(req) {
  const origin = req.headers.origin || "";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  const extra = (process.env.ALLOWED_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
  return { origin, ok: !!origin && (origin === "https://" + host || origin === "http://" + host || extra.includes(origin)) };
}
function limited(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim(), now = Date.now();
  const a = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
  a.push(now); hits.set(ip, a);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW)) hits.delete(k);
  return a.length > LIMIT ? Math.ceil((WINDOW - (now - a[0])) / 1000) : 0;
}

/** Rebuilds the request from allowed fields only; returns a string when something is not allowed. */
function clean(b) {
  if (!b || typeof b !== "object") return "Body must be a JSON object";
  if (!MODELS.has(b.model)) return "Model not allowed";
  if (typeof b.system !== "string" || b.system.length > MAX_SYSTEM || !b.system.includes("NexaPay")) return "System prompt not allowed";
  if (!Array.isArray(b.messages) || !b.messages.length || b.messages.length > MAX_MESSAGES) return "Too many or no messages";
  const p = { model: b.model, max_tokens: Math.max(1, Math.min(Number(b.max_tokens) || 1024, MAX_TOKENS)), system: b.system, messages: b.messages, stream: b.stream === true };
  if (b.tools !== undefined) {
    if (!Array.isArray(b.tools) || b.tools.length > 12) return "Too many tools";
    for (const t of b.tools) {
      if (t && typeof t.type === "string" && t.type.startsWith("web_search")) {
        if (t.type !== "web_search_20260318" || t.name !== "web_search" || !(t.max_uses >= 1 && t.max_uses <= MAX_SEARCHES)) return "Web search settings not allowed";
      } else if (!t || !TOOL_NAMES.has(t.name) || t.type && t.type !== "custom") return "Tool not allowed: " + (t && t.name);
    }
    p.tools = b.tools;
  }
  if (b.tool_choice !== undefined) { if (!b.tool_choice || !["auto", "none"].includes(b.tool_choice.type)) return "tool_choice not allowed"; p.tool_choice = { type: b.tool_choice.type }; }
  if (b.thinking !== undefined) { if (b.thinking?.type !== "adaptive") return "Only adaptive thinking"; p.thinking = { type: "adaptive" }; }
  if (b.output_config !== undefined) {
    const o = b.output_config || {}, out = {};
    if (o.effort !== undefined) { if (!EFFORTS.has(o.effort)) return "Effort not allowed"; out.effort = o.effort; }
    if (o.format !== undefined) { if (o.format?.type !== "json_schema" || typeof o.format.schema !== "object") return "Output format not allowed"; out.format = { type: "json_schema", schema: o.format.schema }; }
    p.output_config = out;
  }
  if (b.cache_control !== undefined) { if (b.cache_control?.type !== "ephemeral") return "cache_control not allowed"; p.cache_control = { type: "ephemeral" }; }
  if (b.container !== undefined && b.container !== null) { if (typeof b.container !== "string" || b.container.length > 200) return "container not allowed"; p.container = b.container; }
  // Refusal fallbacks (server-side): only the "default" routing, only where the model supports it.
  if (b.fallbacks !== undefined) { if (b.fallbacks !== "default" || !FALLBACK_MODELS.test(b.model)) return "fallbacks not allowed"; p.fallbacks = "default"; }
  return p;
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
