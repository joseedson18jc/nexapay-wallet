/**
 * Connection to the AI through the official Anthropic SDK (@anthropic-ai/sdk).
 * Three ways in, in this order:
 *  1. a personal API key kept in this browser's localStorage only (never in the HTML, the data export or the audit log):
 *     an Anthropic key, or a key from any OpenAI-compatible provider (lib/openai.ts translates its format);
 *  2. the site's own proxy, named in <meta name="nexapay-ai-endpoint"> (on Vercel: api/claude.js, which holds ANTHROPIC_API_KEY);
 *  3. the claude.ai platform's built-in Claude, when the page is published there. Inside the claude.ai viewer the page has
 *     no network of its own, so 1 and 2 cannot connect there: every call then goes through the built-in Claude instead
 *     (the viewer's own claude.ai account; the page's tools work, web search does not).
 * Without any of them the site works normally and the AI parts say so.
 */
import { useSyncExternalStore } from "react";
import type Anthropic from "@anthropic-ai/sdk";
import type { BetaMessage, BetaMessageParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { T, TA, getLang, setNeutral } from "./i18n";
import { OPENAI, openaiBase, openaiFetch, openaiModels, webTool } from "./openai";
import { app } from "./store";
import { actions, cnProjection, custName, custProfit, excOpen, fxBook, kybOpen, overview, riskReg } from "./domain";
import type { Forecast, Opts } from "./forecast";
import { officialVaR } from "./forecast";

export type Pilot = "off" | "suggest" | "act";
/** Whose format the key speaks: Anthropic's, or the OpenAI one that most other providers share. */
export type Kind = "anthropic" | "openai";
export interface AiCfg { kind: Kind; key: string; model: string; endpoint: string; auto: boolean; every: number; autoApply: boolean; pilot: Pilot; pilotEvery: number }
/** Empty endpoint = the SDK's default (api.anthropic.com). */
export const DEFAULT_EP = "";
export const MODELS = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"];
export const MODEL_L: Record<string, string> = { "claude-opus-5-5": "Claude Opus 5.5", "claude-sonnet-5-5": "Claude Sonnet 5.5", "claude-haiku-5-5": "Claude Haiku 5.5" };
export const modelName = (m: string) => MODEL_L[m] || m;
const K = "nxp-ai", KL = "nxp-ai-last", KA = "nxp-ai-auth";
/** A published copy can name its own proxy in <meta name="nexapay-ai-endpoint">: visitors then need no key at all. */
export const SITE_EP = (() => { try { if (location.hostname.endsWith(".github.io") && document.querySelector('meta[name="nexapay-ai-endpoint"]')?.getAttribute("content")==="/api/claude") return ""; return document.querySelector('meta[name="nexapay-ai-endpoint"]')?.getAttribute("content")?.trim() || ""; } catch { return ""; } })();
const DEF: AiCfg = { kind: "anthropic", key: "", model: MODELS[0], endpoint: SITE_EP, auto: false, every: 15, autoApply: false, pilot: "act", pilotEvery: 30 };

/** A pasted key often carries a line break, spaces, quotes, an invisible character or a "Bearer"/"x-api-key:" label.
 *  Any of these breaks the request (a browser refuses a header with a non-Latin-1 character), so keep only the key. */
export function cleanKey(s: string) {
  let k = (s || "").replace(/[\s\u00A0\u200B-\u200D\u2060\uFEFF]+/g, "");
  k = k.replace(/^["'`\u201C\u201D\u2018\u2019]+|["'`\u201C\u201D\u2018\u2019]+$/g, "");
  k = k.replace(/^(?:[A-Z_]*API_KEY=|x-api-key:|authorization:)/i, "").replace(/^bearer/i, "");
  k = k.replace(/^["'`]+|["'`]+$/g, "");
  return k.replace(/[^\x21-\x7E]/g, "");
}
/** Anthropic API keys look like sk-ant-api03-…; anything else is most likely a wrong paste (an id, a URL, a claude.ai link). */
export const keyLooksRight = (k: string) => /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(k);
/** Endpoint as the SDK needs it. Empty means api.anthropic.com. Fixes the common slips: "api.anthropic.com" typed without
 *  https:// (the browser would read it as a page of this site), a pasted ".../v1/messages", and an address on this same site
 *  when the site has no proxy (GitHub Pages: an address saved from the Vercel copy or typed by hand can never answer). */
export function normEp(ep: string) {
  let e = (ep || "").trim().replace(/\/+$/, "").replace(/\/v1(\/messages)?$/i, "").replace(/\/+$/, "");
  if (!e) return "";
  if (/^(https?:\/\/)?api\.anthropic\.com$/i.test(e)) return "";
  if (!/^[a-z]+:\/\//i.test(e) && !e.startsWith("/") && !e.startsWith(".") && /^[\w-]+(\.[\w-]+)+(:\d+)?(\/|$)/.test(e)) e = "https://" + e;
  if (!SITE_EP) { try { if (new URL(e, location.href).origin === location.origin) return ""; } catch { /* keep as typed */ } }
  return e;
}

function loadCfg(): AiCfg {
  try {
    const o = { ...DEF, ...JSON.parse(localStorage.getItem(K) || "{}") } as AiCfg & { version?: string };
    delete o.version;
    o.key = cleanKey(o.key || "");
    if (o.kind === "openai") { o.endpoint = openaiBase(o.endpoint || ""); o.model = String(o.model || ""); if (!["off", "suggest", "act"].includes(o.pilot)) o.pilot = DEF.pilot; return o; }
    o.kind = "anthropic";
    // Older copies saved the raw Messages URL or an address that cannot answer here; the site's proxy wins over a saved default.
    o.endpoint = normEp(o.endpoint || "") || SITE_EP;
    if (!MODELS.includes(o.model) && !/^claude-/.test(o.model)) o.model = MODELS[0];
    if (!["off", "suggest", "act"].includes(o.pilot)) o.pilot = DEF.pilot;
    return o;
  } catch { return { ...DEF }; }
}
let cfg: AiCfg = loadCfg();
setNeutral(cfg.kind === "openai");
let ver = 0; const subs = new Set<() => void>();
const emit = () => { ver++; subs.forEach((f) => f()); };
const sub = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
export const getAi = () => cfg;
export function setAi(p: Partial<AiCfg>) {
  const kind = p.kind ?? cfg.kind;
  if (p.key !== undefined) p = { ...p, key: cleanKey(p.key) };
  if (p.endpoint !== undefined || kind !== cfg.kind) p = { ...p, endpoint: kind === "openai" ? openaiBase(p.endpoint || "") : normEp(p.endpoint || "") || SITE_EP };
  // A saved key only ever goes to the provider it was saved for.
  if (p.key === undefined && cfg.key && (kind !== cfg.kind || (kind === "openai" && p.endpoint !== undefined && hostOf(p.endpoint) !== hostOf(cfg.endpoint)))) p = { ...p, key: "" };
  if (p.key !== undefined && p.key !== cfg.key) { authStyle = "bearer"; try { localStorage.removeItem(KA); } catch { /* storage unavailable */ } }
  cfg = { ...cfg, ...p }; setNeutral(cfg.kind === "openai"); try { localStorage.setItem(K, JSON.stringify(cfg)); } catch { /* storage unavailable */ } client = null; emit(); if (p.endpoint !== undefined || p.key !== undefined) checkSite(); }
/** Without a key of their own, people go back to the site's own AI, which is Claude. */
export function clearKey() { setAi(cfg.kind === "openai" ? { kind: "anthropic", key: "", model: MODELS[0], endpoint: "" } : { key: "" }); }
export function useAi() { useSyncExternalStore(sub, () => ver); return cfg; }

/** Published on claude.ai, the page can ask Claude through the platform with no key at all ("sample" capability). */
export type Sample = ((input: string | { role: "user" | "assistant"; content: string }[], opts?: Record<string, unknown>) => Promise<{ text: string; truncated?: boolean; modelApplied?: string }>) & { limits?: () => Promise<{ tools?: { maxCount: number } }> };
let builtIn: Sample | null = null, builtInTools = 0;
/** True inside the claude.ai viewer: the page's own network is blocked there, so a key or proxy cannot connect. */
let blocked = false;
try {
  const w = window as unknown as { claude?: { use: (n: string) => Promise<unknown> } };
  if (w.claude && typeof w.claude.use === "function") w.claude.use("sample").then((x) => {
    if (typeof x !== "function") return;
    builtIn = x as Sample; blocked = true; emit();
    builtIn.limits?.().then((l) => { builtInTools = l?.tools?.maxCount || 0; emit(); }).catch(() => {});
  }).catch(() => {});
} catch { /* not on claude.ai */ }
export const hasBuiltIn = () => !!builtIn;
export const sampleFn = () => builtIn;
export const sampleTools = () => builtInTools;
/** Direct API calls cannot leave this page (the claude.ai viewer). */
export const directBlocked = () => blocked;
/** A connection that never left the page (not a timeout): inside claude.ai this means "no network here". */
export const isConnErr = (e: unknown) => !!SDK && e instanceof SDK.APIConnectionError && !(e instanceof SDK.APIConnectionTimeoutError);
/** Called when a direct call could not connect while the built-in Claude is there: use it from now on. */
export function markBlocked() { if (!blocked) { blocked = true; emit(); } }

// ========== CONNECTION ==========
/** Absolute base URL for the SDK: "/api/claude" → "https://site/api/claude"; a pasted ".../v1/messages" is trimmed. */
function baseOf(ep: string) {
  const e = ep.trim().replace(/\/+$/, "").replace(/\/v1\/messages$/, "");
  try { return new URL(e, location.href).href.replace(/\/+$/, ""); } catch { return e; }
}
const hostOf = (u: string) => { try { return new URL(u).host; } catch { return ""; } };
type Mode = "key" | "proxy" | "none";
function conn(c = cfg): { mode: Mode; baseURL?: string } {
  if (c.kind === "openai") return { mode: c.key && c.model ? "key" : "none", baseURL: c.endpoint || OPENAI };
  if (c.key) return { mode: "key", baseURL: c.endpoint && c.endpoint !== SITE_EP ? baseOf(c.endpoint) : undefined };
  if (c.endpoint) return { mode: "proxy", baseURL: baseOf(c.endpoint) };
  return { mode: "none" };
}
/** The site proxy reports whether ANTHROPIC_API_KEY is set: "off" means the owner has not added it yet. */
type Site = "unknown" | "ready" | "off";
let site: Site = "unknown";
export const siteState = () => site;
export async function checkSite() {
  const k = conn(); if (k.mode !== "proxy" || !k.baseURL) return;
  try {
    const r = await fetch(k.baseURL, { method: "GET", cache: "no-store", headers: { accept: "application/json" } });
    const j = (await r.json().catch(() => null)) as { configured?: boolean } | null;
    site = j && j.configured === false ? "off" : r.ok ? "ready" : site;
  } catch { /* offline or no proxy here: keep "unknown", calls will report the error */ }
  emit();
}
if (typeof window !== "undefined") setTimeout(checkSite, 0);

/** Ready with a personal key, a configured site proxy, or the platform's built-in Claude. */
export const aiReady = (c = cfg) => { const m = conn(c).mode; return m === "key" || (m === "proxy" && site !== "off") || !!builtIn; };
/** True when this site has a proxy but its owner has not set ANTHROPIC_API_KEY yet. */
export const aiOff = (c = cfg) => conn(c).mode === "proxy" && site === "off" && !builtIn;
/** The real API (key or proxy) and a network to reach it: web search and the scheduled autopilot need this. */
export const aiFull = (c = cfg) => { const m = conn(c).mode; return !blocked && (m === "key" || (m === "proxy" && site !== "off")); };
/** Web search too: always with Claude's API; with another provider only where it runs its own search (lib/openai.ts). */
export const aiWeb = (c = cfg) => aiFull(c) && (c.kind !== "openai" || !!webTool(c.endpoint));
/** Claude with the page's tools (assistant actions, radar scan, a manual autopilot run): the real API, or the built-in Claude where it can run tools. */
export const aiAgent = (c = cfg) => aiFull(c) || (!!builtIn && builtInTools > 0);
export const aiSource = (c = cfg): "key" | "proxy" | "builtin" | "none" => { const m = conn(c).mode; return aiFull(c) ? (m === "key" ? "key" : "proxy") : builtIn ? "builtin" : m === "key" ? "key" : "none"; };
export const maskKey = (k: string) => (k ? k.slice(0, 7) + "…" + k.slice(-4) : "");
export const NOT_CONFIGURED = () => T("A IA ainda não está configurada neste site.", "AI is not configured on this site yet.", "本站尚未配置 AI。");

let client: Anthropic | null = null;
/** The SDK module, loaded the first time the AI is used, so the page opens without it. */
let SDK: typeof Anthropic | null = null;
/** How a personal key goes to Anthropic. The SDK sends it as "Authorization: Bearer" (API version 2026-10-21); Anthropic
 *  also takes it as "x-api-key", the header browsers have always been allowed to send there. If one way is refused by the
 *  browser (a cross-origin block shows up as "Failed to fetch") or answered 401, the other is tried once and remembered. */
type AuthStyle = "bearer" | "xkey";
let authStyle: AuthStyle = (() => { try { return localStorage.getItem(KA) === "xkey" ? "xkey" : "bearer"; } catch { return "bearer"; } })();
export const keyHeader = () => (authStyle === "xkey" ? "x-api-key" : "Authorization: Bearer");
function keyFetch(key: string): typeof fetch {
  const send = (style: AuthStyle, url: RequestInfo | URL, init?: RequestInit) => {
    const h = new Headers(init?.headers);
    h.delete("authorization"); h.delete("x-api-key");
    if (style === "xkey") h.set("x-api-key", key); else h.set("authorization", "Bearer " + key);
    return fetch(url, { ...init, headers: h });
  };
  const keep = (st: AuthStyle) => { if (authStyle !== st) { authStyle = st; try { localStorage.setItem(KA, st); } catch { /* storage unavailable */ } } };
  return async (url, init) => {
    const first = authStyle, other: AuthStyle = first === "xkey" ? "bearer" : "xkey";
    let r: Response;
    try { r = await send(first, url, init); }
    catch (e) {
      if (init?.signal?.aborted) throw e;
      const r2 = await send(other, url, init); // throws the network error again if this way is blocked too
      keep(other); return r2;
    }
    if (r.status !== 401) return r;
    const r2 = await send(other, url, init).catch(() => null);
    if (r2 && r2.status !== 401) { keep(other); return r2; }
    return r;
  };
}

/** One SDK client per connection; the proxy ignores the placeholder key and uses its own. */
export async function sdk(): Promise<Anthropic> {
  if (client) return client;
  if (!SDK) SDK = (await import("@anthropic-ai/sdk")).default;
  const k = conn(), other = cfg.kind === "openai", direct = !other && k.mode === "key" && !k.baseURL;
  client = new SDK({
    apiKey: other ? "unused" : k.mode === "key" ? cfg.key : "site-proxy", baseURL: k.baseURL, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 5 * 60e3,
    ...(other ? { fetch: openaiFetch(k.baseURL!, cfg.key) } : direct ? { fetch: keyFetch(cfg.key) } : {}),
  });
  return client;
}
/** The models the saved key can use, by name, straight from its provider. */
export async function listModels(): Promise<string[]> {
  if (cfg.kind === "openai") {
    try { return await openaiModels(cfg.endpoint || OPENAI, cfg.key); }
    catch (e) { throw e instanceof TypeError ? new AiError("network", unreachable("")) : new AiError("other", (e as Error).message); }
  }
  const out: string[] = [];
  try { for await (const m of (await sdk()).models.list({ limit: 100 })) out.push(m.id); } catch (e) { throw aiErr(e); }
  return out;
}
/** Where calls go now, for messages: "api.anthropic.com", a proxy's host, or this site's proxy. */
export const target = () => { const k = conn(); try { return k.baseURL ? new URL(k.baseURL).host : "api.anthropic.com"; } catch { return k.baseURL || "api.anthropic.com"; } };

/** Server-side fallbacks on refusal: Opus 5.5 and Sonnet 5.5 route to a fallback model by refusal category. Haiku has none. */
export function fallbackOpts(model: string): { betas?: string[]; fallbacks?: "default" } {
  return /^claude-(opus|sonnet)-5-5|^claude-fable-5/.test(model) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" } : {};
}

// ========== ERRORS ==========
export type AiCode = "not_configured" | "auth" | "forbidden" | "model" | "rate" | "busy" | "network" | "refusal" | "truncated" | "aborted" | "bad_request" | "other";
export class AiError extends Error { code: AiCode; constructor(code: AiCode, msg: string) { super(msg); this.code = code; } }
/** Another provider that never answered: most often it does not take calls from a web page. */
const unreachable = (cause: string) => T("Não consegui falar com ", "Could not reach ", "无法连接 ") + target() + (cause ? " (" + cause + ")" : "") + ". " + T("Confira o endereço. Se ele estiver certo, este provedor não aceita chamadas feitas direto do navegador: use a chave dele pelo OpenRouter ou por um proxy seu.", "Check the address. If it is right, this provider does not accept calls made straight from a browser: use it through OpenRouter or a proxy of your own.", "请检查地址。若地址无误，则该服务商不接受浏览器直接调用：请通过 OpenRouter 或您自己的代理使用。");
/** Turns SDK errors into short messages in the visitor's language. */
export function aiErr(e: unknown): AiError {
  if (e instanceof AiError) return e;
  const A = SDK;
  if (!A) return new AiError("other", (e as Error)?.message || String(e));
  if (e instanceof A.APIUserAbortError) return new AiError("aborted", T("Cancelado.", "Cancelled.", "已取消。"));
  if (e instanceof A.APIConnectionTimeoutError) return new AiError("network", T("A API demorou demais para responder (", "The API took too long to answer (", "API 响应超时（") + target() + T("). Tente de novo.", "). Try again.", "）。请重试。"));
  if (e instanceof A.APIConnectionError) {
    const cause = ((e as { cause?: { message?: string } }).cause?.message || e.message || "").slice(0, 120);
    if (cfg.kind === "openai") return new AiError("network", unreachable(cause));
    return new AiError("network", T("Sem conexão com a API em ", "Could not reach the API at ", "无法连接 API：") + target() + (cause ? " (" + cause + ")" : "") + ". " + T("Abra a página direto no navegador (algumas pré-visualizações, VPNs ou bloqueadores cortam a rede)" + (conn().baseURL ? " ou deixe o campo Endereço vazio." : "."), "Open the page directly in a browser (some previews, VPNs or blockers cut the network)" + (conn().baseURL ? " or leave the Endpoint field empty." : "."), "请直接在浏览器中打开页面（部分预览、VPN 或拦截插件会阻断网络）" + (conn().baseURL ? "，或将“地址”留空。" : "。")));
  }
  if (e instanceof A.APIError) {
    const body = e.error as { error?: { type?: string; message?: string } } | undefined, ty = body?.error?.type, m = body?.error?.message || e.message;
    if (ty === "not_configured") { site = "off"; emit(); return new AiError("not_configured", NOT_CONFIGURED()); }
    if (e.status === 402 || (e.status === 429 && /quota|billing|credit|balance/i.test(m))) return new AiError("rate", T("Sem crédito ou cota nesta conta de API: ", "No credit or quota left on this API account: ", "此 API 账户的余额或配额不足：") + m.slice(0, 200));
    if (cfg.kind === "openai" && e.status === 401) return new AiError("auth", T("Chave recusada por ", "Key rejected by ", "密钥被拒绝：") + target() + " (401): " + m.slice(0, 200) + T(" · Confira se a chave é deste provedor.", " · Check that the key belongs to this provider.", " · 请确认密钥属于该服务商。"));
    if (cfg.kind === "openai" && e.status === 404 && ty !== "not_found_error") return new AiError("other", "API 404 (" + target() + "): " + m.slice(0, 200) + T(" · Confira o endereço; em geral ele termina em /v1.", " · Check the address; it usually ends in /v1.", " · 请检查地址，通常以 /v1 结尾。"));
    if (e.status === 401) return new AiError("auth", T("Chave recusada (401): ", "Key rejected (401): ", "密钥被拒绝（401）：") + m + (cfg.key && !keyLooksRight(cfg.key) ? T(" · A chave salva não parece uma chave da API da Anthropic (começa com sk-ant-).", " · The saved key does not look like an Anthropic API key (it starts with sk-ant-).", " · 已保存的密钥不像 Anthropic API 密钥（应以 sk-ant- 开头）。") : T(" · Confira se a chave não foi apagada ou desativada em console.anthropic.com → API keys.", " · Check that the key was not deleted or disabled at console.anthropic.com → API keys.", " · 请在 console.anthropic.com → API keys 确认密钥未被删除或停用。")));
    if (e.status === 403) return new AiError("forbidden", T("Acesso recusado (403): ", "Access refused (403): ", "访问被拒绝（403）：") + m);
    if (e.status === 404) return ty === "not_found_error" && /model/i.test(m) ? new AiError("model", T("Modelo não encontrado: ", "Model not found: ", "未找到模型：") + cfg.model + " · " + m) : new AiError("other", "API 404 (" + target() + "): " + m + (conn().baseURL ? T(" · Deixe o campo Endereço vazio para usar api.anthropic.com.", " · Leave the Endpoint field empty to use api.anthropic.com.", " · 将“地址”留空即可使用 api.anthropic.com。") : ""));
    if (e.status === 429) return new AiError("rate", T("Limite de uso atingido (429). Tente em instantes.", "Rate limit reached (429). Try again shortly.", "已达速率上限（429），请稍后再试。"));
    if (e.status === 529 || ty === "overloaded_error") return new AiError("busy", T("O Claude está sobrecarregado agora. Tente em instantes.", "Claude is overloaded right now. Try again shortly.", "Claude 当前负载过高，请稍后再试。"));
    if (e.status === 400) return new AiError("bad_request", "API 400: " + m);
    return new AiError("other", "API " + (e.status || "") + " (" + target() + "): " + m.slice(0, 300));
  }
  return new AiError("other", (e as Error)?.message || String(e));
}
/** Errors of the claude.ai built-in Claude ({code, message}) in the visitor's language. */
export function sampleErr(e: unknown): AiError {
  const er = (e || {}) as { code?: string; message?: string };
  switch (er.code) {
    case "cancelled": return new AiError("aborted", T("Cancelado.", "Cancelled.", "已取消。"));
    case "rate_limited": return new AiError("rate", T("Muitas perguntas seguidas ou limite de uso do claude.ai atingido; tente em instantes.", "Too many questions in a row, or your claude.ai usage limit was reached; try again shortly.", "提问过于频繁或已达 claude.ai 用量上限，请稍后再试。"));
    case "not_granted": case "sampling_disabled": case "not_declared": case "capability_disabled": case "capability_removed":
      return new AiError("forbidden", T("O claude.ai não permitiu que esta página use o Claude. Recarregue e toque em Permitir quando o claude.ai perguntar.", "claude.ai did not allow this page to use Claude. Reload and tap Allow when claude.ai asks.", "claude.ai 未允许此页面使用 Claude。请刷新页面，并在 claude.ai 询问时点击“允许”。"));
    case "session_expired": return new AiError("auth", T("Sua sessão do claude.ai expirou. Entre de novo e recarregue.", "Your claude.ai session expired. Sign in again and reload.", "claude.ai 会话已过期，请重新登录并刷新。"));
    case "refused": return refusalErr();
    case "prompt_too_large": return new AiError("bad_request", T("Pedido grande demais; comece uma conversa nova.", "Request too large; start a new conversation.", "请求过大，请开始新的对话。"));
    default: return new AiError("other", "claude.ai: " + (er.message || er.code || "error"));
  }
}
export const refusalErr = () => new AiError("refusal", T("O Claude recusou este pedido.", "Claude declined this request.", "Claude 拒绝了此请求。"));

/** Text of a finished message, checking the stop reason first. */
export function textOf(m: BetaMessage) {
  if (m.stop_reason === "refusal") throw refusalErr();
  return m.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join("").trim();
}

/** A plain text question. Used by the settings test and as the chat fallback on claude.ai. */
export async function callClaude(system: string, messages: { role: "user" | "assistant"; content: string }[], maxTokens = 1200, effort: "low" | "medium" | "high" = "low"): Promise<string> {
  const c = cfg;
  const viaBuiltIn = async () => {
    const msgs = [{ role: "user" as const, content: "<instructions>\n" + system + "\n</instructions>" }, ...messages];
    try { const r = await builtIn!(msgs, { cache: false, modelTier: "default" }); return (r.text || "").trim(); }
    catch (e) { throw sampleErr(e); }
  };
  if (!aiFull(c) && builtIn) return viaBuiltIn();
  if (aiOff(c)) throw new AiError("not_configured", NOT_CONFIGURED());
  try {
    const msg = await (await sdk()).beta.messages.stream({
      model: c.model, max_tokens: maxTokens, system, messages: messages as BetaMessageParam[],
      thinking: { type: "adaptive" }, output_config: { effort }, ...fallbackOpts(c.model),
    }).finalMessage();
    return textOf(msg);
  } catch (e) {
    if (builtIn && isConnErr(e)) { markBlocked(); return viaBuiltIn(); }
    throw aiErr(e);
  }
}

export const LANG_NAME = () => ({ pt: "Brazilian Portuguese", en: "English", zh: "Simplified Chinese" } as Record<string, string>)[getLang()] || "English";

/** A compact, current snapshot of the dashboard for the model. Demo data only. */
export function snapshot(f?: Forecast) {
  const S = app.S, o = overview(), bk = fxBook(), pj = cnProjection();
  return {
    now: new Date().toISOString(), note: "NexaPay Trading Wallet demo: Brazil→China B2B payments. All companies and figures are demo data.",
    today: { payments: o.n, usdPaid: Math.round(o.usd), cnyPaid: Math.round(o.cny), cnyShareOfPaymentsPct: Math.round(o.mixCny * 10) / 10, pixInflows: o.pixN, pixBrl: Math.round(o.pixBrl), inFlight: o.flight, longestProcessingMin: o.longest, kybOpen: o.kyb, docsPending: o.docs, exceptionsOpen: o.exc, approvalsPending: o.appr, deltaPaymentsVsYesterdayPct: Math.round(o.dN * 10) / 10, deltaUsdVsYesterdayPct: Math.round(o.dUsd * 10) / 10, yesterday: S.base.yday, reconciliationRatePct: S.base.recon.rate },
    partners: { brazilBRL: S.partners.br.brl, usdAccountUSD: S.partners.usd.usd, chinaCNY: S.partners.cn.cny, chinaSafetyLineCNY: S.partners.cn.safety, chinaOutflowPerHourCNY: S.partners.cn.rate, hoursToSafetyLine: Math.round(pj.hrs * 10) / 10 },
    fx: { routes: Object.values(S.routes).map((r) => ({ route: r.k, mid: r.mid, spreadPct: r.spread, fee: r.fee, status: r.st })), lockedCnyInFlight: bk.E, VaRusd: Math.round(officialVaR() * 100) / 100, VaRformulaUsd: Math.round(bk.VaR * 100) / 100, breakEvenShockPct: Math.round(bk.be * 1000) / 1000, riskParams: S.riskp },
    riskRegister: riskReg().map((r) => ({ risk: TA(r.t), likelihood: r.L, impact: r.I, score: r.s })),
    customerReturns: custProfit().map((r) => ({ customer: custName(r.cust), tier: S.custs.find((c) => c.id === r.cust)?.tier, trades: r.n, volumePaidUSD: Math.round(r.vol), revenueUSD: Math.round(r.rev * 100) / 100, netUSD: Math.round(r.net * 100) / 100, roiPct: Math.round(r.roi), yieldBps: Math.round(r.bps * 10) / 10 })),
    poolShareNexaPayPct: S.share,
    todo: actions().slice(0, 12).map((a) => a.t + " — " + a.d),
    kybQueue: kybOpen().map((k) => ({ id: k.id, company: k.co, risk: k.risk, status: k.status, dueHours: Math.round((k.due - Date.now()) / 36e5) })),
    exceptions: excOpen().map((e) => ({ id: e.id, type: e.type, ref: e.ref })),
    forecast: f ? {
      riskTemperature: f.temp, modelMeanErrorPct: Math.round(f.mape * 10) / 10,
      events: f.events.map((e) => ({ k: e.k, event: TA(e.l), when: TA(e.sub), probability: Math.round(e.p * 1000) / 1000, impact: e.impact, positive: !!e.good })),
      series: f.series.map((s) => ({ k: s.k, name: TA(s.name), last30: s.hist.map((v) => Math.round(v * 100) / 100), now: s.now, medianAtHorizon: Math.round(s.end * 100) / 100, low: Math.round(s.lo * 100) / 100, high: Math.round(s.hi * 100) / 100, changePct: Math.round(s.chg * 10) / 10, threshold: s.thr ? { value: s.thr.v, breachIf: s.thr.dir } : null, breachProbability: s.pBreach })),
      fx: { mid: f.fx.mid, dailyVolPct: Math.round(f.fx.vol * 1000) / 1000, lossProbability: f.fx.pLoss, VaR: f.fx.VaR, ES: f.fx.ES, confidencePct: f.fx.conf, horizonDays: f.fx.h },
      liquidity: { p3h: f.liq.p3, p6h: f.liq.p6, p12h: f.liq.p12, lowestBalanceP50: Math.round(f.liq.minQ[50]) },
    } : undefined,
  };
}

/** Text-only chat prompt for the claude.ai built-in Claude (no tools there). */
export function chatSystem(f?: Forecast) {
  return "You are the AI analyst inside the NexaPay operations dashboard (Brazil→China B2B payments: Pix funding in BRL, USD named accounts, USD and CNY payouts via a licensed China partner, escrow and trade finance planned). " +
    "Analyse the dashboard's numbers, check that KPIs, formulas and calculations are right (show the corrected figure and the formula), explain what each figure means, and give practical insights. " +
    "Answer using ONLY the live data snapshot below and general payments/risk knowledge. Show the calculation when you rank or compare. Be concise (about 200 words), concrete, with numbers from the snapshot. Use **bold** for key figures. Do not invent customers or figures. This is demo data, not financial advice. " +
    "Reply in " + LANG_NAME() + ".\n\n<live_data>\n" + JSON.stringify(snapshot(f)) + "\n</live_data>";
}

export interface ClaudeView {
  at: number; model: string; lang: string;
  outlook: string; temp: number;
  events: { k: string; p: number; why: string }[];
  series: { k: string; direction: "up" | "down" | "flat"; note: string }[];
  actions: string[];
  adjust?: { vol: number; shift: number; why: string };
}
export function lastView(): ClaudeView | null { try { const v = JSON.parse(localStorage.getItem(KL) || "null"); return v && v.at ? v : null; } catch { return null; } }
function keepView(v: ClaudeView) { try { localStorage.setItem(KL, JSON.stringify(v)); } catch { /* storage unavailable */ } }

/** JSON schema for Claude's forecast read (structured outputs: the reply is guaranteed to parse). Ranges are clamped after. */
function forecastSchema(eventKeys: string[], seriesKeys: string[]) {
  const str = { type: "string" }, num = { type: "number" };
  return {
    type: "object", additionalProperties: false, required: ["outlook", "temp", "events", "series", "actions", "adjust"],
    properties: {
      outlook: { type: "string", description: "2-3 sentences" },
      temp: { type: "number", description: "overall risk temperature, 0-100" },
      events: { type: "array", items: { type: "object", additionalProperties: false, required: ["k", "p", "why"], properties: { k: { type: "string", enum: eventKeys }, p: { type: "number", description: "probability 0-1" }, why: str } } },
      series: { type: "array", items: { type: "object", additionalProperties: false, required: ["k", "direction", "note"], properties: { k: { type: "string", enum: seriesKeys }, direction: { type: "string", enum: ["up", "down", "flat"] }, note: str } } },
      actions: { type: "array", items: str, description: "3 short imperative actions" },
      adjust: { type: "object", additionalProperties: false, required: ["vol", "shift", "why"], properties: { vol: { ...num, description: "volatility stress multiplier 0.5-3" }, shift: { ...num, description: "volume shock percent -30..30" }, why: str } },
    },
  };
}

/** Asks Claude to read the statistical forecast and give its own probabilities, direction and settings. */
export async function claudeForecast(f: Forecast, o: Opts): Promise<ClaudeView> {
  const sys = "You are a senior risk analyst for NexaPay, a Brazil→China B2B payments operation. You receive a statistical forecast (damped Holt-Winters + bootstrapped Monte Carlo + GBM for FX) and the live data. " +
    "Give your own independent judgement: an outlook, a 0-100 risk temperature, your own probability for each forecast event, the direction of each series, three short imperative actions, and the volatility stress (0.5-3) and volume shock (-30..30 %) you would run the model with. " +
    "Write the text fields in " + LANG_NAME() + ". Base everything on the numbers; say when the data is thin.";
  const user = "Horizon " + o.h + " days, confidence " + o.conf + "%, current stress x" + o.vol + ", volume shock " + o.shift + "%.\n<live_data>\n" + JSON.stringify(snapshot(f)) + "\n</live_data>";
  let j: Partial<ClaudeView>;
  if (!aiFull() && builtIn) {
    const txt = await callClaude(sys + ' Return ONLY a JSON object with keys outlook, temp, events[{k,p,why}], series[{k,direction,note}], actions[], adjust{vol,shift,why}.', [{ role: "user", content: user }], 1500);
    const m = txt.match(/\{[\s\S]*\}/); if (!m) throw new AiError("other", T("Resposta sem JSON.", "The reply had no JSON.", "回复中没有 JSON。"));
    j = JSON.parse(m[0]);
  } else {
    if (aiOff()) throw new AiError("not_configured", NOT_CONFIGURED());
    let msg: BetaMessage;
    try {
      msg = await (await sdk()).beta.messages.stream({
        model: cfg.model, max_tokens: 12000, system: sys, messages: [{ role: "user", content: user }],
        thinking: { type: "adaptive" },
        output_config: { effort: "medium", format: { type: "json_schema", schema: forecastSchema(f.events.map((e) => e.k), f.series.map((s) => s.k)) } },
        ...fallbackOpts(cfg.model),
      }).finalMessage();
    } catch (e) {
      if (builtIn && isConnErr(e)) { markBlocked(); return claudeForecast(f, o); }
      throw aiErr(e);
    }
    if (msg.stop_reason === "max_tokens") throw new AiError("truncated", T("Resposta cortada no limite de tokens; tente de novo.", "The reply hit the token limit; try again.", "回复达到长度上限，请重试。"));
    const txt = textOf(msg);
    try { j = JSON.parse(txt.match(/\{[\s\S]*\}/)?.[0] || txt); } catch { throw new AiError("other", T("Resposta sem JSON válido.", "The reply was not valid JSON.", "回复不是有效的 JSON。")); }
  }
  const cl = (x: unknown, a: number, b: number, d: number) => { const n = Number(x); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
  const v: ClaudeView = {
    at: Date.now(), model: aiSource() === "builtin" ? "claude.ai" : cfg.model, lang: getLang(), outlook: String(j.outlook || ""), temp: cl(j.temp, 0, 100, f.temp),
    events: (j.events || []).filter((e) => e && f.events.some((x) => x.k === e.k)).map((e) => ({ k: e.k, p: cl(e.p, 0, 1, 0), why: String(e.why || "") })),
    series: (j.series || []).filter((s) => s && s.k).map((s) => ({ k: s.k, direction: (["up", "down", "flat"].includes(s.direction) ? s.direction : "flat") as "up" | "down" | "flat", note: String(s.note || "") })),
    actions: (j.actions || []).slice(0, 4).map(String),
    adjust: j.adjust ? { vol: Math.round(cl(j.adjust.vol, 0.5, 3, 1) * 4) / 4, shift: Math.round(cl(j.adjust.shift, -30, 30, 0) / 5) * 5, why: String(j.adjust.why || "") } : undefined,
  };
  keepView(v); return v;
}

/** Tiny markdown for chat replies: escapes HTML, then **bold**, bullets, headings and line breaks. */
export function mdLite(s: string) {
  const e = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return e.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^#{1,4} (.*)$/gm, "<b>$1</b>").replace(/^[-•*] (.*)$/gm, "• $1").replace(/\n/g, "<br/>");
}
