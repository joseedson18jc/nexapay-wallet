// Request checks for the Claude proxy. Kept free of the Anthropic SDK so tests can import it.
// The handler in claude.js is the only caller.

export const MODELS = new Set(["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"]);
export const FALLBACK_MODELS = /^claude-(opus|sonnet)-5-5$/;
export const TOOL_NAMES = new Set(["set_kpi_goal", "create_alert", "close_alert", "add_task", "complete_task", "set_forecast_stress", "update_prospect", "add_prospect", "open_page"]);
export const EFFORTS = new Set(["low", "medium", "high"]);
export const MAX_TOKENS = 16000, MAX_SYSTEM = 120000, MAX_MESSAGES = 80, MAX_SEARCHES = 6;

const BANNED_BLOCK = /code_execution|\bbash\b|computer|text_editor/;

function hdr(req, name) {
  const h = req?.headers || {};
  const v = h[name] ?? h[name.toLowerCase()];
  if (Array.isArray(v)) return v.join(",");
  return v == null ? "" : String(v);
}

/** Client address for the rate limit. Prefer the platform's x-real-ip.
 *  x-forwarded-for's first value is chosen by the caller, so a public proxy that
 *  trusted it could be rotated past the limit. The last hop is the one the platform added. */
export function clientIp(req) {
  const real = hdr(req, "x-real-ip").split(",")[0].trim();
  if (real) return real.slice(0, 80);
  const forwarded = hdr(req, "x-forwarded-for").split(",").map((s) => s.trim()).filter(Boolean);
  if (forwarded.length) return forwarded[forwarded.length - 1].slice(0, 80);
  return String(req?.socket?.remoteAddress || "?").slice(0, 80);
}

export function originOk(req) {
  const origin = hdr(req, "origin");
  const host = (hdr(req, "x-forwarded-host") || hdr(req, "host")).split(",")[0].trim();
  const extra = (process.env.ALLOWED_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
  let ok = false;
  if (origin && extra.includes(origin)) ok = true;
  else if (origin) {
    try {
      const u = new URL(origin);
      const local = u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "[::1]";
      const same = u.host === host;
      ok = (u.protocol === "https:" && same) || (u.protocol === "http:" && local && same);
    } catch { ok = false; }
  }
  return { origin, ok };
}

function messagesOk(messages) {
  for (const m of messages) {
    if (!m || (m.role !== "user" && m.role !== "assistant")) return "Message role not allowed";
    const c = m.content;
    if (typeof c === "string") {
      if (c.length > 200000) return "Message too large";
      continue;
    }
    if (!Array.isArray(c) || !c.length || c.length > 100) return "Message content not allowed";
    for (const b of c) {
      if (!b || typeof b !== "object") return "Message content not allowed";
      if (typeof b.type === "string" && BANNED_BLOCK.test(b.type)) return "Message content not allowed";
    }
  }
  return null;
}

function cleanTool(t) {
  if (t && typeof t.type === "string" && t.type.startsWith("web_search")) {
    if (t.type !== "web_search_20260318" || t.name !== "web_search" || !(t.max_uses >= 1 && t.max_uses <= MAX_SEARCHES)) return "Web search settings not allowed";
    return { type: t.type, name: "web_search", max_uses: Math.floor(Number(t.max_uses)) };
  }
  const name = String(t && t.name || "").slice(0, 40);
  if (!t || !TOOL_NAMES.has(t.name) || (t.type && t.type !== "custom")) return "Tool not allowed: " + name;
  const out = { name: t.name };
  if (t.description !== undefined) {
    if (typeof t.description !== "string" || t.description.length > 4000) return "Tool description not allowed";
    out.description = t.description;
  }
  if (t.input_schema !== undefined) {
    if (!t.input_schema || typeof t.input_schema !== "object" || JSON.stringify(t.input_schema).length > 20000) return "Tool schema not allowed";
    out.input_schema = t.input_schema;
  }
  if (t.strict !== undefined) out.strict = t.strict === true;
  if (t.type === "custom") out.type = "custom";
  return out;
}

/** Rebuilds the request from allowed fields only; returns a string when something is not allowed. */
export function clean(b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return "Body must be a JSON object";
  if (!MODELS.has(b.model)) return "Model not allowed";
  if (typeof b.system !== "string" || b.system.length > MAX_SYSTEM || !b.system.includes("NexaPay")) return "System prompt not allowed";
  if (!Array.isArray(b.messages) || !b.messages.length || b.messages.length > MAX_MESSAGES) return "Too many or no messages";
  const badMsg = messagesOk(b.messages);
  if (badMsg) return badMsg;
  const p = { model: b.model, max_tokens: Math.max(1, Math.min(Number(b.max_tokens) || 1024, MAX_TOKENS)), system: b.system, messages: b.messages, stream: b.stream === true };
  if (b.tools !== undefined) {
    if (!Array.isArray(b.tools) || b.tools.length > 12) return "Too many tools";
    const tools = [];
    for (const t of b.tools) {
      const c = cleanTool(t);
      if (typeof c === "string") return c;
      tools.push(c);
    }
    p.tools = tools;
  }
  if (b.tool_choice !== undefined) { if (!b.tool_choice || !["auto", "none"].includes(b.tool_choice.type)) return "tool_choice not allowed"; p.tool_choice = { type: b.tool_choice.type }; }
  if (b.thinking !== undefined) { if (b.thinking?.type !== "adaptive") return "Only adaptive thinking"; p.thinking = { type: "adaptive" }; }
  if (b.output_config !== undefined) {
    const o = b.output_config || {}, out = {};
    if (o.effort !== undefined) { if (!EFFORTS.has(o.effort)) return "Effort not allowed"; out.effort = o.effort; }
    if (o.format !== undefined) {
      if (o.format?.type !== "json_schema" || typeof o.format.schema !== "object" || JSON.stringify(o.format.schema).length > 80000) return "Output format not allowed";
      out.format = { type: "json_schema", schema: o.format.schema };
    }
    p.output_config = out;
  }
  if (b.cache_control !== undefined) { if (b.cache_control?.type !== "ephemeral") return "cache_control not allowed"; p.cache_control = { type: "ephemeral" }; }
  if (b.container !== undefined && b.container !== null) { if (typeof b.container !== "string" || !/^[A-Za-z0-9_-]{1,200}$/.test(b.container)) return "container not allowed"; p.container = b.container; }
  if (b.fallbacks !== undefined) { if (b.fallbacks !== "default" || !FALLBACK_MODELS.test(b.model)) return "fallbacks not allowed"; p.fallbacks = "default"; }
  return p;
}
