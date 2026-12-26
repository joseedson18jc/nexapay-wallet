import { useSyncExternalStore } from "react";
import { H, T, TA, store, setLangRaw, ymd, type L3, type Lang } from "./i18n";
import { MODS, OPS, PERMS, ROLES, rebase, seed, type AuditCat, type OpId, type Perm, type State } from "./data";
import { record } from "./audit";
import { FX_REF } from "./fxref";
import { FXI_MODS, UW_MODS } from "./menus";

export type Page = "overview" | "fxintel" | "usdt" | "case" | "buyer" | "console" | "risk" | "radar" | "phases" | "gtm" | "events" | "calendar" | "ninety" | "magazine";
export type Dlg = null | "assistant" | "brief" | "data" | "more" | "search" | "ai";
export interface UIState {
  page: Page; mod: string; sel: Record<string, string | null>; tab: Record<string, string>; payF: string; audF: string; q: string;
  view: Record<string, "op" | "risk">; dlg: Dlg; deck: boolean; slide: number; tour: number;
  toast: { msg: string; bad: boolean; k: number } | null;
}

/** Scenarios saved on earlier default volatilities move to the current market reference; values someone chose stay. */
export function upgradeRisk(s: State) {
  const p = s.riskp;
  if (p && FX_REF.past.some(([c, b]) => p.volCny === c && p.volBrl === b)) { p.volCny = FX_REF.cny.vol; p.volBrl = FX_REF.brl.vol; }
}

/** Scenarios saved with the old starting CNY prefund move to the current one; a balance someone changed stays. */
export function upgradeCash(s: State) { const cn = s.partners?.cn; if (cn && cn.cny === 1836000) cn.cny = 3672000; }

function load(): State {
  try {
    const raw = store.get("nxp-state-v5");
    if (raw) {
      const o = JSON.parse(raw) as State;
      if (o && o.v === 5 && o.sess && Array.isArray(o.payments) && Array.isArray(o.kyb) && OPS.some((op) => op.id === o.op)) {
        const last = o.savedAt || o.anchor, delta = Date.now() - last;
        if (last && delta > H) rebase(o, delta);
        upgradeRisk(o); upgradeCash(o);
        return o;
      }
    }
  } catch { /* fall back to the seed */ }
  return seed();
}

export const app: { S: State; UI: UIState } = {
  S: load(),
  UI: { page: "overview", mod: "kyb", sel: {}, tab: {}, payF: "all", audF: "all", q: "", view: {}, dlg: null, deck: false, slide: 0, tour: -1, toast: null },
};

let version = 0;
const listeners = new Set<() => void>();
const emit = () => { version++; listeners.forEach((l) => l()); };
export const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useApp() { useSyncExternalStore(subscribe, () => version); return app; }
/** The store version, for memoising heavy derived data (the forecast). */
export function useVersion() { return useSyncExternalStore(subscribe, () => version); }

/** Hooks run before every save: risk tiers are recomputed and document deadlines are swept. */
const hooks: (() => void)[] = [];
export function addHook(f: () => void) { hooks.push(f); f(); }
export const setSyncRisk = addHook;
export function save() { app.S.savedAt = Date.now(); store.set("nxp-state-v5", JSON.stringify(app.S)); }
export function commit() { hooks.forEach((f) => f()); save(); emit(); }
export function setUI(p: Partial<UIState>) { Object.assign(app.UI, p); emit(); }
export function setSel(k: string, v: string | null) { app.UI.sel = { ...app.UI.sel, [k]: v }; emit(); }
export function setTab(k: string, v: string) { app.UI.tab = { ...app.UI.tab, [k]: v }; emit(); }
export function replaceState(S: State) { app.S = S; commit(); }
export function setLang(l: Lang) { setLangRaw(l); emit(); }
export const rerender = emit;

// ========== PEOPLE AND PERMISSIONS ==========
export const me = () => OPS.find((o) => o.id === app.S.op)!;
export const roleTxt = (id: string) => { const o = OPS.find((x) => x.id === id); return o ? TA(ROLES[o.role]) : ""; };
export const can = (p: Perm) => PERMS[p].roles.indexOf(me().role) >= 0;
export const whoCan = (p: Perm) => OPS.filter((o) => PERMS[p].roles.indexOf(o.role) >= 0).map((o) => o.n).join(", ");
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(msg: string, bad = false) {
  clearTimeout(toastTimer);
  setUI({ toast: { msg, bad, k: Date.now() } });
  toastTimer = setTimeout(() => setUI({ toast: null }), bad ? 5200 : 3400);
}
export function need(p: Perm) {
  if (can(p)) return true;
  toast(T("Seu papel (" + roleTxt(app.S.op) + ") não tem a permissão “" + TA(PERMS[p].lbl) + "”. Pode agir: " + whoCan(p) + ".",
    "Your role (" + roleTxt(app.S.op) + ") lacks the “" + TA(PERMS[p].lbl) + "” permission. Can act: " + whoCan(p) + ".",
    "您的角色（" + roleTxt(app.S.op) + "）没有“" + TA(PERMS[p].lbl) + "”权限。可操作：" + whoCan(p) + "。"), true);
  return false;
}
/** Append-only audit log. */
export function log(cat: AuditCat, a: L3, ref: string, o: { why?: string | L3; eyes?: "none" | "pending" | OpId; sys?: boolean; cust?: boolean; ai?: boolean } = {}) {
  app.S.audit.unshift({ t: Date.now(), op: o.ai ? "AI" : o.sys ? "S" : o.cust ? "C" : app.S.op, cat, a, ref, why: o.why, eyes: o.eyes || "none" });
  if (app.S.audit.length > 400) app.S.audit.length = 400;
  // The site's own trail names the person signed in. Payments made in the buyer app are recorded there with their amounts.
  if (!o.sys && !o.ai && !(o.cust && (cat === "pay" || cat === "funds"))) record("action", a[0], [ref, Array.isArray(o.why) ? o.why[0] : o.why].filter(Boolean).join(" · "));
}
const p4 = (n: number, w = 4) => String(n).padStart(w, "0");
/** Next reference in the scenario's formats: PAY-20261201-0227, DEP-…, KYB-…, QUO-88214, S-008 … */
export function nextId(k: string) {
  const s = app.S.seq, n = (s[k] = (s[k] || 1) + 1) - 1, d = ymd(Date.now());
  switch (k) {
    case "kyb": return "KYB-" + d + "-" + p4(n);
    case "pay": return "PAY-" + d + "-" + p4(n);
    case "dep": return "DEP-" + d + "-" + p4(n);
    case "lp": return "LP-" + d + "-" + p4(n);
    case "ex": return "EX-" + d + "-" + p4(n, 2);
    case "tm": return "TM-" + d + "-" + p4(n);
    case "cs": return "CASE-" + d + "-" + p4(n, 3);
    case "ir": return "IR-" + d + "-" + p4(n);
    case "ap": return "AP-" + p4(n);
    case "rb": return "RB-" + d + "-" + p4(n, 2);
    case "quo": return "QUO-" + n;
    case "led": return "LED-" + n;
    case "ptn": return "CP-" + n;
    case "po": return "PO-" + new Date().getFullYear() + "-" + p4(n, 3);
    case "sid": return "S-" + p4(n, 3);
    case "th": return "MSG-" + p4(n);
    default: return k + n;
  }
}
export function setOperator(op: OpId) { app.S.op = op; app.S.staff[op].last = Date.now(); commit(); const o = me(); toast(T("Agora operando como ", "Now operating as ", "当前操作身份：") + o.n + " · " + TA(ROLES[o.role])); }

// ========== NAVIGATION (hash routing: #overview, #case, #pay, #console-kyb … #radar, #phases, #gtm, #90-days, #nexmagazine, #fx-intel-*, #usdt-*) ==========
const PAGE_HASH: Record<Page, string> = { overview: "overview", fxintel: "fx-intel", usdt: "usdt", case: "case", buyer: "pay", console: "console", risk: "risk", radar: "radar", phases: "phases", gtm: "gtm", events: "events", calendar: "calendar-2027", ninety: "90-days", magazine: "nexmagazine" };
/** Pages with their own sub-menu; the open sub-page lives in app.UI.tab[page] and in the hash (#fx-intel-providers). */
export const SUBNAV: Partial<Record<Page, readonly [string, L3][]>> = { fxintel: FXI_MODS, usdt: UW_MODS };
export const subOf = (page: Page) => app.UI.tab[page] || SUBNAV[page]?.[0][0] || "";
export function hashFor(page: Page, mod?: string) {
  if (page === "console") return "console-" + (mod || app.UI.mod);
  if (SUBNAV[page]) { const t = mod || app.UI.tab[page]; return PAGE_HASH[page] + (t ? "-" + t : ""); }
  return PAGE_HASH[page];
}
export function parseHash(h: string): { page: Page; mod?: string; tab?: string } | null {
  h = h.replace(/^#/, "");
  for (const pg of Object.keys(SUBNAV) as Page[]) {
    const base = PAGE_HASH[pg];
    if (h === base) return { page: pg };
    if (h.startsWith(base + "-")) { const t = h.slice(base.length + 1); if (SUBNAV[pg]!.some(([k]) => k === t)) return { page: pg, tab: t }; }
  }
  if (!h || h === "overview") return { page: "overview" };
  if (h === "pay") return { page: "buyer" };
  if (h === "phases") return { page: "phases" };
  if (h === "case") return { page: "case" };
  if (h === "risk") return { page: "risk" };
  if (h === "radar") return { page: "radar" };
  if (h === "gtm") return { page: "gtm" };
  if (h === "events") return { page: "events" };
  if (h === "calendar-2027") return { page: "calendar" };
  if (h === "90-days") return { page: "ninety" };
  if (h === "nexmagazine") return { page: "magazine" };
  if (h === "console") return { page: "console" };
  const m = /^console-([a-z]+)$/.exec(h);
  if (m && (m[1] === "all" || MODS.some(([id])=>id===m[1]))) return { page: "console", mod: m[1] };
  return null;
}
function writeHash(page: Page, mod?: string) {
  const h = "#" + hashFor(page, page === "console" ? mod : undefined);
  try { if (location.hash !== h) history.pushState(null, "", h); } catch { /* sandboxed */ }
}
export interface GoTo { page?: Page; mod?: string; sel?: string; sec?: string; tab?: string }
let navigation = 0;
export function go(d: GoTo) {
  const page = d.page || app.UI.page;
  const id = ++navigation;
  const p: Partial<UIState> = { page, dlg: null };
  if (d.mod) p.mod = d.mod;
  const key = d.mod || (page === "phases" ? "esc" : page);
  if (d.sel) p.sel = { ...app.UI.sel, [key]: d.sel };
  if (d.tab) p.tab = { ...app.UI.tab, [key]: d.tab };
  if (d.mod) p.view = { ...app.UI.view, [d.mod]: "op" };
  setUI(p);
  writeHash(page, p.mod);
  const target = d.sec || (d.mod ? "mod-tabs" : "");
  const start = performance.now();
  const reveal = () => {
    if (navigation !== id || app.UI.page !== page || (d.mod && app.UI.mod !== d.mod)) return;
    const el = d.sec ? document.getElementById(d.sec) : d.mod ? document.getElementById("mod-tabs") : null;
    if (el) {
      const details = el.closest("details");
      if (details) details.open = true;
      el.scrollIntoView({block:"start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
    } else if(target && performance.now()-start < 3000) setTimeout(reveal,60);
    else window.scrollTo({top:0});
  };
  requestAnimationFrame(reveal);
}
export function initHash() {
  const r = parseHash(location.hash);
  if (r) { app.UI.page = r.page; if (r.mod) app.UI.mod = r.mod; if (r.tab) app.UI.tab = { ...app.UI.tab, [r.page]: r.tab }; }
  addEventListener("hashchange", () => { const x = parseHash(location.hash); navigation++; if (x) setUI({ page: x.page, dlg:null, ...(x.mod ? { mod: x.mod } : {}), ...(x.tab ? { tab: { ...app.UI.tab, [x.page]: x.tab } } : {}) }); });
}
