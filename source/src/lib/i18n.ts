import { ZH } from "./zh";

export type Lang = "pt" | "en" | "zh";
export type L3 = [string, string, string?];

export const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
};

/** A language picked during the visit stays for that tab (sessionStorage).
 *  Otherwise the first supported browser language is used, then Portuguese.
 *  A link can still force one with ?lang=pt|en|zh. */
const sess = {
  get(k: string) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { sessionStorage.setItem(k, v); } catch { /* storage unavailable */ } },
};
const ok = (q: string | null): q is Lang => q === "pt" || q === "en" || q === "zh";
function initLang(): Lang {
  let u: string | null = null; try { u = new URLSearchParams(location.search).get("lang"); } catch { /* no location */ }
  if (ok(u)) return u;
  const q = sess.get("nxp-lang");
  if (ok(q)) return q;
  return browserLang() || "pt";
}
/** First of the visitor's browser languages that the app supports, if any. */
function browserLang(): Lang | null {
  try {
    const ls = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    for (const l of ls) { const b = (l || "").toLowerCase().slice(0, 2); if (ok(b)) return b; }
  } catch { /* no navigator */ }
  return null;
}

let LANG: Lang = initLang();
export const getLang = () => LANG;
export function setLangRaw(l: Lang) { LANG = l; sess.set("nxp-lang", l); }

const zhOf = (en: string, zh?: string) => (zh != null ? zh : Object.prototype.hasOwnProperty.call(ZH, en) ? ZH[en] : en);
/** Texts shown in English or Chinese → their Portuguese, so the audit trail (lib/audit.ts) reads in one language. */
const SHOWN = new Map<string, string>();
/** When the saved key is for another provider (lib/openai.ts), texts that name Claude say "AI" instead: it is not Claude
 *  answering. Links to claude.ai and the boards kept there keep the name. */
let neutral = false;
export const setNeutral = (v: boolean) => { neutral = v; };
const STAYS = /claude\.ai|\(Claude\)|on Claude is/;
const RULES: Record<Lang, [RegExp, string][]> = {
  pt: [[/Claude \(IA\)/g, "IA"], [/^Claude conectado\b/, "IA conectada"], [/\bele mudar\b/g, "ela mudar"], [/\bsozinho\b/g, "sozinha"], [/\bpr[oó]prio Claude\b/g, "própria IA"], [/\bdo Claude\b/g, "da IA"], [/\bao Claude\b/g, "à IA"], [/\bpelo Claude\b/g, "pela IA"], [/\bno Claude\b/g, "na IA"], [/\bo Claude\b/g, "a IA"], [/\bO Claude\b/g, "A IA"], [/^Claude (?=[a-zà-ú])/, "A IA "], [/\bClaude\b/g, "IA"]],
  en: [[/Claude \(AI\)/g, "AI"], [/^Claude['’]s /, "The AI’s "], [/\bClaude['’]s /g, "the AI’s "], [/^Claude (?=(searches|writes|reviews|set|raised|closed|added|completed|marked|is|rereads|declined) )/, "The AI "], [/\bClaude\b/g, "AI"]],
  zh: [[/Claude（AI）/g, "AI"], [/Claude/g, "AI"]],
};
export const neutralText = (s: string, l: Lang) => RULES[l].reduce((t, [a, b]) => t.replace(a, b), s);
/** The name on what the AI did: "Claude", or "AI" with another provider's key. */
export const aiWho = () => (neutral ? T("IA", "AI", "AI") : "Claude");

/** Three languages: Portuguese, English, Simplified Chinese (falls back to the dictionary keyed by the English text). */
export const T = (pt: string, en: string, zh?: string) => {
  if (neutral && en.includes("Claude") && !STAYS.test(en)) { zh = neutralText(zhOf(en, zh), "zh"); pt = neutralText(pt, "pt"); en = neutralText(en, "en"); }
  if (LANG === "pt") return pt;
  const s = LANG === "zh" ? zhOf(en, zh) : en;
  if (SHOWN.size > 8000) SHOWN.clear();
  SHOWN.set(s, pt);
  return s;
};
export const ptOf = (s: string) => SHOWN.get(s) || SHOWN.get(s.trim()) || s;
export const TA = (a: unknown): string => (Array.isArray(a) ? T(a[0], a[1], a[2]) : String(a ?? ""));
/** The text exactly as recorded, for subtitles that follow an audio file. */
export const TAudio = (a: L3) => { const was = neutral; neutral = false; try { return TA(a); } finally { neutral = was; } };

export const loc = () => (LANG === "pt" ? "pt-BR" : LANG === "zh" ? "zh-CN" : "en-US");
export const money = (n: number, c: string) =>
  new Intl.NumberFormat(loc(), { style: "currency", currency: c, currencyDisplay: "code", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0).replace(/ /g, " ");
export const moneyShort = (n: number, c: string) =>
  new Intl.NumberFormat(loc(), { style: "currency", currency: c, currencyDisplay: "code", notation: Math.abs(n) >= 100000 ? "compact" : "standard", maximumFractionDigits: Math.abs(n) >= 100000 ? 2 : 0 }).format(n || 0).replace(/ /g, " ");
export const num = (n: number, d?: number) =>
  new Intl.NumberFormat(loc(), { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 0 : d }).format(n || 0);
export const pct = (n: number, d?: number) => num(n, d == null ? 2 : d) + "%";
export const signed = (n: number, d = 1) => (n > 0 ? "+" : n < 0 ? "−" : "") + num(Math.abs(n), d) + "%";

export const H = 3600e3, D = 24 * H, MIN = 60e3;
const pad = (v: number) => String(v).padStart(2, "0");
/** Local calendar date as YYYYMMDD, used inside references such as PAY-20261201-0219. */
export const ymd = (ts: number) => { const d = new Date(ts); return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); };
export const isoDay = (ts: number) => { const d = new Date(ts); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
export const clock = (ts: number) => { const d = new Date(ts); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
export const clockS = (ts: number) => { const d = new Date(ts); return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()); };
export const stamp = (ts: number) => isoDay(ts) + " " + clock(ts);
export const fmtT = (ts: number) => new Intl.DateTimeFormat(loc(), { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(ts));
export const fmtD = (ts: number) => new Intl.DateTimeFormat(loc(), { day: "2-digit", month: "short", year: "numeric" }).format(new Date(ts));
export const fmtMonth = (ts: number) => new Intl.DateTimeFormat(loc(), { month: "long", year: "numeric" }).format(new Date(ts));
export const dayLbl = (ts: number) => new Intl.DateTimeFormat(loc(), { day: "2-digit", month: "2-digit" }).format(new Date(ts));
const sameDay = (a: number, b: number) => isoDay(a) === isoDay(b);
/** Short relative time: today shows the clock, yesterday says so, older shows the date. */
export const when = (ts: number) => sameDay(ts, Date.now()) ? clock(ts) : sameDay(ts, Date.now() - D) ? T("ontem ", "yesterday ", "昨天 ") + clock(ts) : isoDay(ts).slice(5) + " " + clock(ts);
/** "Today" is a rolling 24-hour window, so the demo never looks empty just after midnight. */
export const isToday = (ts: number) => Date.now() - ts < D && ts <= Date.now() + H;
export const ago = (ts: number) => {
  const m = Math.max(0, Math.round((Date.now() - ts) / MIN));
  if (m < 60) return T(m + " min", m + " min", m + " 分钟");
  const h = Math.round(m / 60);
  if (h < 36) return T(h + " h", h + " h", h + " 小时");
  const d = Math.round(h / 24); return T(d + (d === 1 ? " dia" : " dias"), d + (d === 1 ? " day" : " days"), d + " 天");
};
export const dueTxt = (ts: number) => {
  const h = Math.round((ts - Date.now()) / H);
  if (h < 0) return T("vencido há " + Math.abs(h) + " h", "overdue by " + Math.abs(h) + " h", "已逾期 " + Math.abs(h) + " 小时");
  if (h < 48) return T("vence em " + h + " h", "due in " + h + " h", h + " 小时后到期");
  return T("vence em " + Math.round(h / 24) + " dias", "due in " + Math.round(h / 24) + " days", Math.round(h / 24) + " 天后到期");
};
export const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return pad(Math.floor(s / 60)) + ":" + pad(s % 60); };
export const esc = (s: unknown) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
/** http(s) only, so a model citation or an imported field cannot become a javascript: link. */
export function safeHref(url: string): string | null {
  const raw = String(url || "").trim();
  if (!raw || raw.length > 2000 || /[\s<>]/.test(raw)) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.href;
  } catch { return null; }
}
/** A single mailbox, with no header injection and no query string. */
export function safeMailto(email: string): string | null {
  const e = String(email || "").trim();
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(e)) return null;
  return "mailto:" + e;
}
export const r2 = (v: number) => Math.round(v * 100) / 100;
export const r4 = (v: number) => Math.round(v * 10000) / 10000;

/** The one notice about the data: menu, overview and footer all show this text. */
export const dataNote = () => T("A maioria dos dados já é inferida e real, porém algumas ainda somente ilustrativas e em desenvolvimento.", "Most of the data is already inferred and real, but some is still only illustrative and in development.", "大部分数据已为推断数据和真实数据，但部分仍仅作示意，尚在开发中。");
