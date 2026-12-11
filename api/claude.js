// NexaPay · Claude proxy (Vercel serverless function).
// The Anthropic key stays on the server: set ANTHROPIC_API_KEY in Vercel → Project → Settings → Environment Variables.
// Same-origin calls from this site are allowed; add other sites in ALLOWED_ORIGIN (comma-separated) if needed.
const MODELS = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"];
const MAX_TOKENS = 1500;

export default async function handler(req, res) {
  const origin = req.headers.origin || "";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  const extra = (process.env.ALLOWED_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = !origin || origin === "https://" + host || extra.includes(origin);
  res.setHeader("Vary", "Origin");
  if (ok && origin) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "content-type, anthropic-version");
  if (req.method === "OPTIONS") return res.status(ok ? 204 : 403).end();
  if (req.method !== "POST" || !ok) return res.status(403).json({ error: { message: "Not allowed" } });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: { message: "AI is not configured on this site yet (ANTHROPIC_API_KEY missing)." } });

  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const payload = {
    model: MODELS.includes(b.model) ? b.model : MODELS[0],
    max_tokens: Math.min(Number(b.max_tokens) || 800, MAX_TOKENS),
    system: typeof b.system === "string" ? b.system.slice(0, 60000) : undefined,
    messages: Array.isArray(b.messages) ? b.messages.slice(-12) : [],
  };
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": process.env.ANTHROPIC_VERSION || "2023-06-01" },
    body: JSON.stringify(payload),
  });
  res.status(r.status).setHeader("content-type", "application/json");
  return res.send(await r.text());
}
