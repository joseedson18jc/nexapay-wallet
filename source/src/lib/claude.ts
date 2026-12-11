/**
 * Optional connection to Claude through the Anthropic Messages API.
 * The key is kept in this browser's localStorage only: it is never written into the HTML file,
 * the exported data or the audit log. A proxy endpoint can be set for team use, so the key stays on a server.
 */
import { useSyncExternalStore } from "react";
import { T, TA, getLang } from "./i18n";
import { app } from "./store";
import { actions, cnProjection, custName, custProfit, excOpen, fxBook, kybOpen, overview, riskReg } from "./domain";
import type { Forecast, Opts } from "./forecast";

export interface AiCfg { key: string; model: string; endpoint: string; auto: boolean; every: number; autoApply: boolean; version: string }
export const DEFAULT_EP = "https://api.anthropic.com/v1/messages";
export const MODELS = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"];
const K = "nxp-ai", KL = "nxp-ai-last";
/** A published copy can name its own proxy in <meta name="nexapay-ai-endpoint">: visitors then need no key at all. */
export const SITE_EP = (() => { try { return document.querySelector('meta[name="nexapay-ai-endpoint"]')?.getAttribute("content")?.trim() || ""; } catch { return ""; } })();
const DEF: AiCfg = { key: "", model: MODELS[0], endpoint: SITE_EP || DEFAULT_EP, auto: false, every: 15, autoApply: false, version: "2023-06-01" };

let cfg: AiCfg = (() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(K) || "{}") }; } catch { return { ...DEF }; } })();
let ver = 0; const subs = new Set<() => void>();
const emit = () => { ver++; subs.forEach((f) => f()); };
const sub = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
export const getAi = () => cfg;
export function setAi(p: Partial<AiCfg>) { cfg = { ...cfg, ...p }; try { localStorage.setItem(K, JSON.stringify(cfg)); } catch { /* storage unavailable */ } emit(); }
export function clearKey() { setAi({ key: "" }); }
export function useAi() { useSyncExternalStore(sub, () => ver); return cfg; }
/** Published on claude.ai, the page can ask Claude through the platform with no key at all ("sample" capability). */
type Sample = ((input: string | { role: "user" | "assistant"; content: string }[], opts?: Record<string, unknown>) => Promise<{ text: string; truncated?: boolean }>);
let builtIn: Sample | null = null;
try {
  const w = window as unknown as { claude?: { use: (n: string) => Promise<unknown> } };
  if (w.claude && typeof w.claude.use === "function") w.claude.use("sample").then((x) => { if (typeof x === "function") { builtIn = x as Sample; emit(); } }).catch(() => {});
} catch { /* not on claude.ai */ }
export const hasBuiltIn = () => !!builtIn;
const useOwn = (c = cfg) => !!c.key || (!!c.endpoint && c.endpoint !== DEFAULT_EP);
/** Ready with a personal key, a proxy that holds the key, or the platform's built-in Claude. */
export const aiReady = (c = cfg) => useOwn(c) || !!builtIn;
export const aiSource = (c = cfg): "key" | "proxy" | "builtin" | "none" => (c.key ? "key" : useOwn(c) ? "proxy" : builtIn ? "builtin" : "none");
export const maskKey = (k: string) => (k ? k.slice(0, 7) + "…" + k.slice(-4) : "");

export async function callClaude(system: string, messages: { role: "user" | "assistant"; content: string }[], maxTokens = 1200): Promise<string> {
  const c = cfg;
  if (!useOwn(c) && builtIn) {
    const msgs = messages.map((m, i) => (i === 0 ? { ...m, content: system + "\n\n---\n\n" + m.content } : m));
    try { const r = await builtIn(msgs, { cache: false, modelTier: "default" }); return (r.text || "").trim(); }
    catch (e) { const er = e as { code?: string; message?: string }; throw new Error(er.code === "rate_limited" ? T("Muitas perguntas seguidas; tente em instantes.", "Too many questions in a row; try again shortly.", "提问过于频繁，请稍后再试。") : er.code === "not_granted" ? T("Permissão para usar o Claude não concedida.", "Permission to use Claude was not granted.", "未授予使用 Claude 的权限。") : (er.message || "Claude")); }
  }
  const h: Record<string, string> = { "content-type": "application/json", "anthropic-version": c.version || "2023-06-01" };
  if (c.key) { h["x-api-key"] = c.key; h["anthropic-dangerous-direct-browser-access"] = "true"; }
  let r: Response;
  try { r = await fetch(c.endpoint || DEFAULT_EP, { method: "POST", headers: h, body: JSON.stringify({ model: c.model, max_tokens: maxTokens, system, messages }) }); }
  catch { throw new Error(T("Sem conexão com a API. Abra o arquivo direto no navegador (algumas pré-visualizações bloqueiam a rede) ou confira o endereço.", "Could not reach the API. Open the file directly in a browser (some previews block the network) or check the endpoint.", "无法连接 API。请直接在浏览器中打开文件（部分预览会阻止网络），或检查地址。")); }
  const j = await r.json().catch(() => null) as { content?: { type: string; text?: string }[]; error?: { message?: string } } | null;
  if (!r.ok) {
    const m = j?.error?.message || r.statusText;
    if (r.status === 401) throw new Error(T("Chave recusada (401). Confira a chave da API.", "Key rejected (401). Check the API key.", "密钥被拒绝（401）。请检查 API 密钥。"));
    if (r.status === 404) throw new Error(T("Modelo não encontrado: ", "Model not found: ", "未找到模型：") + c.model + " · " + m);
    if (r.status === 429) throw new Error(T("Limite de uso atingido (429). Tente em instantes.", "Rate limit reached (429). Try again shortly.", "已达速率上限（429），请稍后再试。"));
    throw new Error("API " + r.status + ": " + m);
  }
  return (j?.content || []).filter((x) => x.type === "text").map((x) => x.text || "").join("\n").trim();
}

const LANG_NAME = () => ({ pt: "Brazilian Portuguese", en: "English", zh: "Simplified Chinese" } as Record<string, string>)[getLang()] || "English";

/** A compact, current snapshot of the dashboard for the model. Demo data only. */
export function snapshot(f?: Forecast) {
  const S = app.S, o = overview(), bk = fxBook(), pj = cnProjection();
  return {
    now: new Date().toISOString(), note: "NexaPay Trading Wallet demo: Brazil→China B2B payments. All companies and figures are demo data.",
    today: { payments: o.n, usdPaid: o.usd, cnyPaid: o.cny, pixInflows: o.pixN, pixBrl: o.pixBrl, inFlight: o.flight, kybOpen: o.kyb, docsPending: o.docs, exceptionsOpen: o.exc, approvalsPending: o.appr, deltaPaymentsVsYesterdayPct: Math.round(o.dN * 10) / 10 },
    partners: { brazilBRL: S.partners.br.brl, usdAccountUSD: S.partners.usd.usd, chinaCNY: S.partners.cn.cny, chinaSafetyLineCNY: S.partners.cn.safety, chinaOutflowPerHourCNY: S.partners.cn.rate, hoursToSafetyLine: Math.round(pj.hrs * 10) / 10 },
    fx: { routes: Object.values(S.routes).map((r) => ({ route: r.k, mid: r.mid, spreadPct: r.spread, fee: r.fee, status: r.st })), lockedCnyInFlight: bk.E, VaRusd: Math.round(bk.VaR * 100) / 100, breakEvenShockPct: Math.round(bk.be * 1000) / 1000, riskParams: S.riskp },
    riskRegister: riskReg().map((r) => ({ risk: TA(r.t), likelihood: r.L, impact: r.I, score: r.s })),
    customerReturns: custProfit().map((r) => ({ customer: custName(r.cust), tier: S.custs.find((c) => c.id === r.cust)?.tier, trades: r.n, volumePaidUSD: Math.round(r.vol), revenueUSD: Math.round(r.rev * 100) / 100, feesUSD: Math.round(r.fee * 100) / 100, fxMarginUSD: Math.round(r.fx * 100) / 100, directCostUSD: Math.round(r.cost * 100) / 100, netUSD: Math.round(r.net * 100) / 100, roiPct: Math.round(r.roi), yieldBps: Math.round(r.bps * 10) / 10 })),
    poolShareNexaPayPct: S.share,
    todo: actions().slice(0, 10).map((a) => a.t + " — " + a.d),
    kybQueue: kybOpen().map((k) => ({ id: k.id, company: k.co, risk: k.risk, status: k.status, dueHours: Math.round((k.due - Date.now()) / 36e5) })),
    exceptions: excOpen().map((e) => ({ id: e.id, type: e.type, ref: e.ref })),
    forecast: f ? {
      riskTemperature: f.temp, modelMeanErrorPct: Math.round(f.mape * 10) / 10,
      events: f.events.map((e) => ({ k: e.k, event: TA(e.l), when: TA(e.sub), probability: Math.round(e.p * 1000) / 1000, impact: e.impact, positive: !!e.good })),
      series: f.series.map((s) => ({ k: s.k, name: TA(s.name), last30: s.hist.map((v) => Math.round(v * 100) / 100), now: s.now, medianAtHorizon: Math.round(s.end * 100) / 100, low: Math.round(s.lo * 100) / 100, high: Math.round(s.hi * 100) / 100, changePct: Math.round(s.chg * 10) / 10, threshold: s.thr ? { value: s.thr.v, breachIf: s.thr.dir } : null, breachProbability: s.pBreach })),
      fx: { mid: f.fx.mid, dailyVolPct: Math.round(f.fx.vol * 1000) / 1000, lossProbability: f.fx.pLoss, VaR: f.fx.VaR, ES: f.fx.ES },
      liquidity: { p3h: f.liq.p3, p6h: f.liq.p6, p12h: f.liq.p12, lowestBalanceP50: Math.round(f.liq.minQ[50]) },
    } : undefined,
  };
}

export function chatSystem(f?: Forecast) {
  return "You are the AI analyst inside the NexaPay operations dashboard (Brazil→China B2B payments: Pix funding in BRL, USD named accounts, USD and CNY payouts via a licensed China partner, escrow and trade finance planned). " +
    "Your job: analyse the dashboard's numbers, check that KPIs, formulas and calculations are right (point out any that look wrong and show the corrected figure and the formula), explain what each figure means, and give practical insights so users understand and improve their work. " +
    "Answer using ONLY the live data snapshot below and general payments/risk knowledge. Show the calculation when you rank or compare (for example customer return: ROI = (revenue − direct cost) ÷ direct cost). Be concise (at most about 200 words), concrete, with numbers from the snapshot. " +
    "When you estimate odds or where a measure is heading, say how confident you are and what would change your view. Use **bold** for key figures. Do not invent customers or figures. This is demo data, not financial advice. " +
    "Reply in " + LANG_NAME() + ".\n\nSNAPSHOT:\n" + JSON.stringify(snapshot(f));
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

/** Asks Claude to read the statistical forecast and give its own probabilities, direction and settings. */
export async function claudeForecast(f: Forecast, o: Opts): Promise<ClaudeView> {
  const sys = "You are a senior risk analyst for a Brazil→China B2B payments operation. You receive a statistical forecast (damped Holt-Winters + bootstrapped Monte Carlo + GBM for FX) and the live data. " +
    "Give your own independent judgement. Return ONLY a JSON object, no prose, with this shape: " +
    '{"outlook": string (2-3 sentences), "temp": number 0-100 (overall risk temperature), "events": [{"k": one of the event keys given, "p": probability 0-1, "why": short reason}], ' +
    '"series": [{"k": series key, "direction": "up"|"down"|"flat", "note": short}], "actions": [3 short imperative actions], "adjust": {"vol": volatility stress multiplier 0.5-3, "shift": volume shock percent -30..30, "why": short}}. ' +
    "Write the text fields in " + LANG_NAME() + ". Base everything on the numbers; say when the data is thin.";
  const user = "Horizon " + o.h + " days, confidence " + o.conf + "%, current stress x" + o.vol + ", volume shock " + o.shift + "%.\n" + JSON.stringify(snapshot(f));
  const txt = await callClaude(sys, [{ role: "user", content: user }], 1500);
  const m = txt.match(/\{[\s\S]*\}/); if (!m) throw new Error(T("Resposta sem JSON.", "The reply had no JSON.", "回复中没有 JSON。"));
  const j = JSON.parse(m[0]) as Partial<ClaudeView>;
  const cl = (x: unknown, a: number, b: number, d: number) => { const n = Number(x); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
  const v: ClaudeView = {
    at: Date.now(), model: cfg.model, lang: getLang(), outlook: String(j.outlook || ""), temp: cl(j.temp, 0, 100, f.temp),
    events: (j.events || []).filter((e) => e && f.events.some((x) => x.k === e.k)).map((e) => ({ k: e.k, p: cl(e.p, 0, 1, 0), why: String(e.why || "") })),
    series: (j.series || []).filter((s) => s && s.k).map((s) => ({ k: s.k, direction: (["up", "down", "flat"].includes(s.direction) ? s.direction : "flat") as "up" | "down" | "flat", note: String(s.note || "") })),
    actions: (j.actions || []).slice(0, 4).map(String),
    adjust: j.adjust ? { vol: cl(j.adjust.vol, 0.5, 3, 1), shift: Math.round(cl(j.adjust.shift, -30, 30, 0) / 5) * 5, why: String(j.adjust.why || "") } : undefined,
  };
  keepView(v); return v;
}

/** Tiny markdown for chat replies: escapes HTML, then **bold** and line breaks. */
export function mdLite(s: string) {
  const e = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return e.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^[-•] (.*)$/gm, "• $1").replace(/\n/g, "<br/>");
}
