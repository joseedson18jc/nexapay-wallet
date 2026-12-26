/**
 * Any OpenAI-compatible provider, behind the same code that talks to Claude.
 *
 * The app has one AI client, the Anthropic SDK (lib/claude.ts). When the saved key is for another provider, this file
 * stands in for the SDK's fetch: it turns the Messages request into the provider's own format, sends it with the
 * visitor's key, and turns the reply back into Messages stream events. So the assistant, the autopilot, the forecast,
 * the radar and every "Update using AI" button work the same with either kind of key.
 *
 * OpenAI and xAI are called on /responses (that is where they offer web search); everyone else on /chat/completions.
 * Web search exists only where the provider runs it itself: `webTool` says which. Without it, callers must say so.
 */
type J = Record<string, unknown>;
export interface Provider { name: string; base: string; /** What this provider's keys start with. */ key?: RegExp; responses?: boolean; /** Its own web search tool. */ web?: string }
export const PROVIDERS: Provider[] = [
  { name: "OpenAI", base: "https://api.openai.com/v1", key: /^sk-(proj|svcacct|admin)-/, responses: true, web: "web_search" },
  { name: "OpenRouter", base: "https://openrouter.ai/api/v1", key: /^sk-or-/, web: "openrouter:web_search" },
  { name: "Google Gemini", base: "https://generativelanguage.googleapis.com/v1beta/openai", key: /^AIza/ },
  { name: "xAI", base: "https://api.x.ai/v1", key: /^xai-/, responses: true, web: "web_search" },
  { name: "Groq", base: "https://api.groq.com/openai/v1", key: /^gsk_/ },
  { name: "DeepSeek", base: "https://api.deepseek.com" },
];
export const OPENAI = PROVIDERS[0].base;
const hostOf = (u: string) => { try { return new URL(u).host; } catch { return ""; } };
export const providerAt = (base: string) => PROVIDERS.find((p) => hostOf(p.base) === hostOf(base || OPENAI));
export const webTool = (base: string) => providerAt(base)?.web;
/** The provider a key belongs to, when its first characters say so. */
export const providerOfKey = (key: string) => PROVIDERS.find((p) => p.key?.test(key));

/** Base address as typed or pasted: adds https://, drops ".../chat/completions", and adds /v1 when only a host was given. */
export function openaiBase(ep: string) {
  let e = (ep || "").trim().replace(/[?#].*$/, "").replace(/\/+$/, "").replace(/\/(chat\/completions|completions|responses|models)$/i, "").replace(/\/+$/, "");
  if (!e) return OPENAI;
  if (!/^[a-z]+:\/\//i.test(e)) e = (/^(localhost|127\.|\[::1\])/i.test(e) ? "http://" : "https://") + e;
  try {
    const u = new URL(e);
    if (!/^https?:$/.test(u.protocol)) return OPENAI;
    if (u.pathname === "/" || !u.pathname) return PROVIDERS.find((p) => p.base === u.origin)?.base || u.origin + "/v1";
    return u.origin + u.pathname;
  } catch { return OPENAI; }
}

// ========== REQUEST ==========
type Block = J & { type: string };
const blocks = (c: unknown): Block[] => (typeof c === "string" ? [{ type: "text", text: c }] : Array.isArray(c) ? (c as Block[]) : []);
const textIn = (c: unknown) => blocks(c).map((b) => (b.type === "text" ? String(b.text ?? "") : "")).filter(Boolean).join("\n\n");
/** The prompts introduce the model as Claude; another model must not be told that. */
const introduce = (s: string) => s.replace(/\bYou are Claude,? /g, "You are ").replace(/\bClaude['’]s knowledge\b/g, "AI knowledge").replace(/\bClaude\b(?!\.ai)/g, "the AI assistant");
interface Ask { model: string; system: string; messages: { role: string; content: unknown }[]; max: number; tools: J[]; web: number; schema?: J }
function read(b: J): Ask {
  const tools = (Array.isArray(b.tools) ? b.tools : []) as J[], web = tools.find((t) => String(t.type || "").startsWith("web_search"));
  const f = (b.output_config as { format?: { schema?: J } } | undefined)?.format;
  return {
    model: String(b.model || ""), system: introduce(typeof b.system === "string" ? b.system : textIn(b.system)), messages: (b.messages || []) as Ask["messages"],
    max: Number(b.max_tokens) || 4096, tools: tools.filter((t) => t.input_schema), web: web ? Number(web.max_uses) || 5 : 0, schema: f?.schema,
  };
}
/** What a server turned out not to accept, learned from its 400 replies and remembered for the visit. */
export interface Quirks { max?: "max_completion_tokens" | "none"; json?: "object" | "none"; noCap?: boolean }
const asJson = (schema: J) => "\n\nReturn ONLY one JSON object that matches this JSON Schema, no prose, no code fences:\n" + JSON.stringify(schema);
const args = (v: unknown) => JSON.stringify(v && typeof v === "object" ? v : {});

function chatBody(a: Ask, base: string, q: Quirks): J {
  const messages: J[] = [];
  const system = a.system + (a.schema && q.json ? asJson(a.schema) : "");
  if (system) messages.push({ role: "system", content: system });
  for (const m of a.messages) {
    const bs = blocks(m.content), text = textIn(m.content);
    if (m.role === "assistant") {
      const uses = bs.filter((b) => b.type === "tool_use"), think = bs.find((b) => b.type === "thinking" && b.nx);
      if (!text && !uses.length) continue;
      messages.push({
        role: "assistant", content: text || null,
        // Some providers refuse the next step of a tool run unless their own reasoning comes back with it.
        ...(uses.length && think ? (think.nx as J) : {}),
        ...(uses.length ? { tool_calls: uses.map((u) => ({ id: u.id, type: "function", function: { name: u.name, arguments: args(u.input) }, ...((u.nx as J) || {}) })) } : {}),
      });
      continue;
    }
    for (const b of bs) if (b.type === "tool_result") messages.push({ role: "tool", tool_call_id: b.tool_use_id, content: textIn(b.content) || "ok" });
    if (text) messages.push({ role: "user", content: text });
  }
  const web = a.web ? webTool(base) : undefined;
  const tools: J[] = [...a.tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.input_schema } })), ...(web ? [{ type: web }] : [])];
  return {
    model: a.model, messages, stream: true,
    ...(q.max === "none" ? {} : { [q.max || "max_tokens"]: a.max }),
    ...(tools.length ? { tools } : {}),
    ...(!a.schema || q.json === "none" ? {} : { response_format: q.json === "object" ? { type: "json_object" } : { type: "json_schema", json_schema: { name: "reply", strict: true, schema: a.schema } } }),
  };
}
function responsesBody(a: Ask, base: string, q: Quirks): J {
  const input: J[] = [];
  const system = a.system + (a.schema && q.json ? asJson(a.schema) : "");
  if (system) input.push({ role: "system", content: system });
  for (const m of a.messages) {
    const bs = blocks(m.content), text = textIn(m.content);
    if (m.role === "assistant") {
      if (text) input.push({ role: "assistant", content: text });
      for (const u of bs) if (u.type === "tool_use") input.push({ type: "function_call", call_id: u.id, name: u.name, arguments: args(u.input) });
      continue;
    }
    for (const b of bs) if (b.type === "tool_result") input.push({ type: "function_call_output", call_id: b.tool_use_id, output: textIn(b.content) || "ok" });
    if (text) input.push({ role: "user", content: text });
  }
  const web = a.web ? webTool(base) : undefined;
  const tools: J[] = [...a.tools.map((t) => ({ type: "function", name: t.name, description: t.description, parameters: t.input_schema, strict: true })), ...(web ? [{ type: web }] : [])];
  return {
    model: a.model, input, stream: true, store: false,
    ...(q.max === "none" ? {} : { max_output_tokens: a.max }),
    ...(tools.length ? { tools } : {}),
    ...(web && !q.noCap && hostOf(base) === hostOf(OPENAI) ? { max_tool_calls: a.web } : {}),
    ...(!a.schema || q.json === "none" ? {} : { text: { format: q.json === "object" ? { type: "json_object" } : { type: "json_schema", name: "reply", strict: true, schema: a.schema } } }),
  };
}
/** Reads a 400: which optional part to change before asking again. Null when there is nothing left to change. */
export function learn(q: Quirks, msg: string, hasSchema: boolean): Quirks | null {
  if (/max_tool_calls/.test(msg) && !q.noCap) return { ...q, noCap: true };
  if (/max_completion_tokens/.test(msg) && !q.max) return { ...q, max: "max_completion_tokens" };
  if (/max_(output_|completion_)?tokens|maximum context length|output tokens/i.test(msg) && q.max !== "none") return { ...q, max: "none" };
  // Structured output is where servers differ most, and some refuse it with no reason given.
  if (hasSchema && q.json !== "none" && !/\bmodel\b.*(not found|not exist|does not|invalid)|web_search|api.?key/i.test(msg)) return { ...q, json: q.json ? "none" : "object" };
  return null;
}

// ========== REPLY ==========
type Stop = "end_turn" | "max_tokens" | "tool_use" | "refusal";
interface Call { id: string; name: string; args: string; nx?: J }
/** Builds the Messages stream events the SDK expects. */
function writer(put: (e: J) => void, model: string) {
  let i = -1, open = "", n = 0;
  const seen = new Set<string>();
  const close = () => { if (open) put({ type: "content_block_stop", index: i }); open = ""; };
  const begin = (kind: string, content_block: J) => { close(); i++; open = kind; put({ type: "content_block_start", index: i, content_block }); };
  const delta = (d: J) => put({ type: "content_block_delta", index: i, delta: d });
  put({ type: "message_start", message: { id: "msg_" + Date.now().toString(36), type: "message", role: "assistant", model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 0, output_tokens: 0 } } });
  // Local models often write their thinking into the answer as <think>…</think>: leave it out.
  let head = "", state: "head" | "think" | "text" = "head";
  const text = (s: string) => { if (!s) return; if (open !== "text") begin("text", { type: "text", text: "", citations: null }); delta({ type: "text_delta", text: s }); };
  const flush = () => { if (state === "head" && head) text(head); head = ""; state = "text"; };
  return {
    text(s: string) {
      if (state === "text") return text(s);
      head += s;
      if (state === "head") {
        const t = head.trimStart();
        if (t.startsWith("<think>")) state = "think"; else if (!"<think>".startsWith(t)) return flush(); else return;
      }
      const end = head.indexOf("</think>");
      if (end >= 0) { const rest = head.slice(end + 8).trimStart(); head = ""; state = "text"; text(rest); }
    },
    cite(url: string, title: string) {
      if (!/^https?:/.test(url) || seen.has(url)) return; seen.add(url);
      if (open !== "text") begin("text", { type: "text", text: "", citations: null });
      delta({ type: "citations_delta", citation: { type: "web_search_result_location", url, title: title || url, cited_text: "", encrypted_index: "" } });
    },
    search(query: string) { begin("search", { type: "server_tool_use", id: "srvtoolu_" + ++n, name: "web_search", input: {} }); delta({ type: "input_json_delta", partial_json: JSON.stringify({ query }) }); close(); },
    end(stop: Stop, calls: Call[], reasoning?: J) {
      flush();
      if (calls.length && reasoning) { begin("thinking", { type: "thinking", thinking: "", signature: "", nx: reasoning }); close(); }
      for (const c of calls) {
        let input = "{}"; try { const v = JSON.parse(c.args || "{}"); if (v && typeof v === "object") input = JSON.stringify(v); } catch { /* cut or broken arguments: the tool's own checks answer the model */ }
        begin("tool", { type: "tool_use", id: c.id || "call_" + Date.now().toString(36) + "_" + ++n, name: c.name, input: {}, ...(c.nx ? { nx: c.nx } : {}) });
        delta({ type: "input_json_delta", partial_json: input }); close();
      }
      close();
      put({ type: "message_delta", delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 0 } });
      put({ type: "message_stop" });
    },
  };
}
type Writer = ReturnType<typeof writer>;
class ProviderError extends Error {}
const msgOf = (e: unknown): string => {
  const v = (Array.isArray(e) ? e[0] : e) as J | string | undefined;
  if (typeof v === "string") return v;
  const x = (v?.error ?? v?.message ?? v?.detail ?? "") as J | string;
  const m = typeof x === "string" ? x : String(x?.message || x?.code || JSON.stringify(x));
  // OpenRouter keeps the model provider's own words one level down.
  const raw = typeof x === "object" && (x?.metadata as J | undefined)?.raw;
  return m + (raw ? " · " + String(raw).slice(0, 200) : "");
};

/** Chat Completions chunks (or one whole reply) → events. */
function chatReader(w: Writer) {
  const calls: (Call & { key: unknown })[] = []; let stop = "", refused = false, rc = ""; const rd: unknown[] = [];
  return {
    push(j: J) {
      if (j.error) throw new ProviderError(msgOf(j));
      const c = (j.choices as J[] | undefined)?.[0]; if (!c) return;
      const d = (c.delta || c.message || {}) as J;
      if (typeof d.reasoning_content === "string") rc += d.reasoning_content;
      if (Array.isArray(d.reasoning_details)) rd.push(...d.reasoning_details);
      if (d.refusal) refused = true;
      if (typeof d.content === "string") w.text(d.content);
      else if (Array.isArray(d.content)) w.text(textIn(d.content));
      for (const a of (d.annotations || []) as J[]) { const u = (a.url_citation || a) as J; if (u.url) w.cite(String(u.url), String(u.title || "")); }
      ((d.tool_calls || []) as J[]).forEach((t, k) => {
        const f = (t.function || {}) as J, key = t.index ?? t.id ?? k;
        let x = calls.find((y) => y.key === key);
        if (!x || (t.id && x.id && t.id !== x.id)) calls.push(x = { key, id: "", name: "", args: "" });
        if (t.id) x.id = String(t.id);
        if (f.name && !x.name) x.name = String(f.name);
        if (f.arguments != null) x.args += typeof f.arguments === "string" ? f.arguments : JSON.stringify(f.arguments);
        if (t.extra_content) x.nx = { extra_content: t.extra_content };
      });
      if (c.finish_reason) stop = String(c.finish_reason);
    },
    done() {
      const s: Stop = refused || stop === "content_filter" ? "refusal" : stop === "length" ? "max_tokens" : calls.length ? "tool_use" : "end_turn";
      w.end(s, calls.filter((c) => c.name), rc || rd.length ? { ...(rc ? { reasoning_content: rc } : {}), ...(rd.length ? { reasoning_details: rd } : {}) } : undefined);
    },
  };
}
/** Responses API events (or one whole response) → events. */
function responsesReader(w: Writer) {
  const calls: Call[] = []; let refused = false, cut = "", spoke = false;
  const item = (it: J, whole: boolean) => {
    if (it.type === "function_call") calls.push({ id: String(it.call_id || ""), name: String(it.name || ""), args: String(it.arguments || "") });
    if (it.type === "web_search_call") { const a = (it.action || {}) as J, q = a.query || (a.queries as string[] | undefined)?.join(" · "); if (q) w.search(String(q)); }
    if (it.type === "message") for (const p of (it.content || []) as J[]) {
      if (p.type === "refusal") refused = true;
      if (p.type === "output_text") { if (whole || !spoke) w.text(String(p.text || "")); for (const a of (p.annotations || []) as J[]) if (a.url) w.cite(String(a.url), String(a.title || "")); }
    }
  };
  const finish = (r: J) => {
    if (r.error) throw new ProviderError(msgOf(r));
    cut = String((r.incomplete_details as J | null)?.reason || "");
  };
  return {
    push(j: J) {
      switch (j.type) {
        case "response.output_text.delta": spoke = true; w.text(String(j.delta || "")); break;
        case "response.output_text.annotation.added": { const a = (j.annotation || {}) as J; if (a.url) w.cite(String(a.url), String(a.title || "")); break; }
        case "response.refusal.delta": refused = true; break;
        case "response.output_item.done": item((j.item || {}) as J, false); break;
        case "response.completed": case "response.incomplete": case "response.failed": finish((j.response || {}) as J); break;
        case "error": throw new ProviderError(msgOf(j));
        default: if (Array.isArray(j.output)) { finish(j); for (const it of j.output as J[]) item(it, true); } else if (j.error) throw new ProviderError(msgOf(j));
      }
    },
    done() { w.end(refused || cut === "content_filter" ? "refusal" : cut ? "max_tokens" : calls.length ? "tool_use" : "end_turn", calls); },
  };
}

/** The provider's reply as a Messages event stream. */
function translate(up: Response, model: string, responses: boolean): Response {
  const enc = new TextEncoder(), rd = up.body!.getReader();
  const body = new ReadableStream<Uint8Array>({
    async start(ctl) {
      const put = (e: J) => ctl.enqueue(enc.encode("event: " + e.type + "\ndata: " + JSON.stringify(e) + "\n\n"));
      try {
        const w = writer(put, model), r = responses ? responsesReader(w) : chatReader(w), dec = new TextDecoder();
        let buf = "";
        const line = (l: string) => { if (!l.startsWith("data:")) return; const d = l.slice(5).trim(); if (d && d !== "[DONE]") r.push(JSON.parse(d)); };
        const whole = (up.headers.get("content-type") || "").includes("application/json");
        for (;;) {
          const { done, value } = await rd.read();
          buf += done ? dec.decode() : dec.decode(value, { stream: true });
          if (!whole) { const ls = buf.split(/\r?\n/); buf = ls.pop() || ""; ls.forEach(line); }
          if (done) break;
        }
        if (whole) r.push(JSON.parse(buf)); else line(buf);
        r.done(); ctl.close();
      } catch (e) {
        if (e instanceof ProviderError || e instanceof SyntaxError) { put({ type: "error", error: { type: "api_error", message: e.message } }); ctl.close(); } else ctl.error(e);
      }
    },
    cancel(why) { return rd.cancel(why); },
  });
  return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
}
/** The provider's error in the shape the SDK (and aiErr) reads. */
function refuse(status: number, text: string): Response {
  let m = text; try { m = msgOf(JSON.parse(text)); } catch { m = /<html|<!doctype/i.test(text) ? "" : text; }
  const type = status === 404 && /model/i.test(m) ? "not_found_error" : status === 401 ? "authentication_error" : "api_error";
  // No credit left also comes as a 429, but asking again does not help.
  const again = status >= 500 || (status === 429 && !/quota|billing|credit|balance/i.test(m));
  return new Response(JSON.stringify({ type: "error", error: { type, message: (m || "HTTP " + status).slice(0, 500) } }), { status, headers: { "content-type": "application/json", "x-should-retry": String(again) } });
}

const learned = new Map<string, Quirks>();
/** Stands in for the Anthropic SDK's fetch when the saved key is for an OpenAI-compatible provider. */
export function openaiFetch(base: string, key: string, send: typeof fetch = (u, i) => fetch(u, i)): typeof fetch {
  return async (_url, init) => {
    const a = read(JSON.parse(String(init?.body || "{}"))), responses = !!providerAt(base)?.responses, id = base + "|" + a.model;
    let q = learned.get(id) || {};
    for (let n = 0; ; n++) {
      const up = await send(base + (responses ? "/responses" : "/chat/completions"), {
        method: "POST", signal: init?.signal, headers: { "content-type": "application/json", authorization: "Bearer " + key },
        body: JSON.stringify(responses ? responsesBody(a, base, q) : chatBody(a, base, q)),
      });
      if (up.ok && up.body) { learned.set(id, q); return translate(up, a.model, responses); }
      const text = await up.text().catch(() => "");
      const next = (up.status === 400 || up.status === 422) && n < 4 ? learn(q, text, !!a.schema) : null;
      if (!next) return refuse(up.status, text);
      q = next;
    }
  };
}

/** The provider's model names, without the ones that cannot chat. */
export async function openaiModels(base: string, key: string, send: typeof fetch = (u, i) => fetch(u, i)): Promise<string[]> {
  const r = await send(base + "/models", { headers: { authorization: "Bearer " + key } });
  const t = await r.text();
  if (!r.ok) { let m = t; try { m = msgOf(JSON.parse(t)); } catch { m = ""; } throw new Error("API " + r.status + (m ? ": " + m.slice(0, 300) : "")); }
  const j = JSON.parse(t) as J | J[], list = (Array.isArray(j) ? j : (j.data || j.models || [])) as J[];
  return [...new Set(list.map((x) => String(x.id || x.name || "").replace(/^models\//, "")).filter((s) => s && !/embed|whisper|tts|audio|realtime|transcri|moderation|dall-e|image|guard|rerank|sora|veo|imagen|aqa/i.test(s)))].sort();
}
