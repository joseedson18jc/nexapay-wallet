// Contact details for decision makers: kept only in this browser (localStorage), never in the shared
// app state, never sent to the AI and never published. Filled by hand, by the user's own Hunter key
// or by a CSV import. Professional details only (LGPD: legitimate B2B interest; honour opt-outs).
import { store, T } from "./i18n";
import { rerender } from "./store";
import { cleanKey } from "./claude";
import { PEOPLE, all, byId, type Prospect } from "./radar";

export interface Contact {
  email?: string; score?: number; status?: string; phone?: string; li?: string; pos?: string; note?: string;
  src?: "hunter" | "manual" | "csv"; at?: number;
}
export interface Extra { n: string; r: string }
interface Book { c: Record<string, Contact>; extra: Record<string, Extra[]>; dom: Record<string, string> }
const KB = "nxp-contacts-v1", KH = "nxp-hunter";
let book: Book | null = null;
function load(): Book {
  if (book) return book;
  try { const o = JSON.parse(store.get(KB) || "{}"); book = { c: o.c || {}, extra: o.extra || {}, dom: o.dom || {} }; } catch { book = { c: {}, extra: {}, dom: {} }; }
  return book;
}
const persist = () => { store.set(KB, JSON.stringify(load())); rerender(); };
export const ckey = (pid: string, name: string) => pid + "|" + name.trim();
export const contactOf = (pid: string, name: string): Contact => load().c[ckey(pid, name)] || {};
export function setContact(pid: string, name: string, c: Contact) {
  const b = load(), k = ckey(pid, name), v = { ...(b.c[k] || {}), ...c, at: Date.now() };
  (Object.keys(v) as (keyof Contact)[]).forEach((x) => { if (v[x] === "" || v[x] === undefined) delete v[x]; });
  b.c[k] = v; persist();
}
export function clearContact(pid: string, name: string) { delete load().c[ckey(pid, name)]; persist(); }
export const extrasOf = (pid: string) => load().extra[pid] || [];
export function addExtra(pid: string, n: string, r: string) {
  const b = load(), list = b.extra[pid] || (b.extra[pid] = []), nn = n.trim();
  if (nn && !list.some((x) => x.n === nn) && !namesOf(pid).some((x) => x.n === nn)) list.push({ n: nn, r: r.trim() });
  persist();
}
export function removeExtra(pid: string, n: string) { const b = load(); b.extra[pid] = (b.extra[pid] || []).filter((x) => x.n !== n); delete b.c[ckey(pid, n)]; persist(); }
/** Everyone we know at an account: people named in the news (a "A, B" entry is two people), then the ones the user added. */
export function namesOf(pid: string): { n: string; r: string; extra?: boolean }[] {
  const out: { n: string; r: string; extra?: boolean }[] = [];
  (PEOPLE[pid] || []).forEach((x) => x.n.split(", ").forEach((n) => out.push({ n, r: x.r[1] || x.r[0] })));
  (load().extra[pid] || []).forEach((x) => out.push({ n: x.n, r: x.r, extra: true }));
  return out;
}
export const contactCount = () => Object.values(load().c).filter((c) => c.email || c.phone || c.li).length;
export const initials = (n: string) => n.split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÀ-Ý]/.test(w)).map((w) => w[0]).filter((ch) => /[A-Za-zÀ-ÿ]/.test(ch)).slice(0, 2).join("").toUpperCase() || "?";
/** Digits for a wa.me link; Brazilian numbers typed without the country code get 55. */
export function waDigits(phone: string) {
  let d = (phone || "").replace(/\D/g, "");
  if (!d) return "";
  if (!(phone || "").trim().startsWith("+") && (d.length === 10 || d.length === 11)) d = "55" + d;
  return d;
}
export const liProfile = (u?: string) => !!u && /^https:\/\/([a-z]{2,3}\.)?(www\.)?linkedin\.com\/in\//i.test(u);

// ========== HUNTER (the user's own key, browser only) ==========
export const hunterKey = () => cleanKey(store.get(KH) || "");
export const hasHunter = () => !!hunterKey();
export function setHunterKey(k: string) { const v = cleanKey(k); if (v) store.set(KH, v); else { try { localStorage.removeItem(KH); } catch { /* no storage */ } } rerender(); }
const HUNTER = "https://api.hunter.io/v2/";
async function hget(path: string, q: Record<string, string>, signal?: AbortSignal) {
  const key = hunterKey();
  if (!key) throw new Error(T("Adicione sua chave do Hunter primeiro.", "Add your Hunter key first.", "请先添加 Hunter 密钥。"));
  let r: Response;
  try { r = await fetch(HUNTER + path + "?" + new URLSearchParams({ ...q, api_key: key }), { signal }); }
  catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new Error(T("Sem acesso ao Hunter daqui (sem internet ou bloqueado). Na versão online funciona.", "Can't reach Hunter from here (no internet or blocked). It works in the online version.", "此处无法连接 Hunter（无网络或被拦截）。在线版可用。"));
  }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error(T("Chave do Hunter recusada: confira em hunter.io > API.", "Hunter refused the key: check it at hunter.io > API.", "Hunter 拒绝该密钥：请在 hunter.io > API 中核对。"));
  if (r.status === 429) throw new Error(T("Limite do Hunter atingido (créditos do mês ou muitas buscas seguidas).", "Hunter limit reached (monthly credits or too many lookups at once).", "已达 Hunter 上限（本月额度或请求过快）。"));
  if (r.status === 451) throw new Error(T("Esta pessoa pediu ao Hunter para não ter dados mostrados.", "This person asked Hunter not to show their details.", "此人已要求 Hunter 不展示其信息。"));
  if (!r.ok) throw new Error("Hunter " + r.status + ": " + ((j as { errors?: { details?: string }[] }).errors?.[0]?.details || r.statusText));
  return (j as { data?: Record<string, unknown> }).data || {};
}
/** Credits left this month, to show next to the key. */
export async function hunterCredits(signal?: AbortSignal) {
  const d = await hget("account", {}, signal) as { requests?: { searches?: { used: number; available: number } } };
  const s = d.requests?.searches; return s ? { used: s.used, available: s.available } : null;
}
/** Email Finder: by the company's site when we know it, else by its name. Hunter charges a credit only when it finds an email. */
export async function hunterFind(p: Prospect, name: string, signal?: AbortSignal) {
  const dom = load().dom[p.id], q: Record<string, string> = { full_name: name };
  if (dom) q.domain = dom; else q.company = p.name.split(" (")[0];
  const d = await hget("email-finder", q, signal) as { email?: string; score?: number; position?: string; linkedin_url?: string; phone_number?: string; domain?: string; verification?: { status?: string } };
  if (d.domain && !dom) { load().dom[p.id] = d.domain; }
  const c: Contact = { email: d.email || undefined, score: d.score ?? undefined, status: d.verification?.status || undefined, pos: d.position || undefined, li: d.linkedin_url || undefined, phone: d.phone_number || undefined, src: "hunter" };
  const prev = contactOf(p.id, name);
  setContact(p.id, name, { ...c, phone: prev.phone || c.phone, li: prev.li || c.li, note: prev.note });
  return c;
}

// ========== CSV ==========
export const CSV_HEAD = ["account_id", "company", "name", "role", "email", "email_score", "email_status", "phone", "linkedin", "position_hunter", "notes"];
export function contactRows(): string[][] {
  const rows: string[][] = [CSV_HEAD];
  all().forEach((p) => namesOf(p.id).forEach((x) => { const c = contactOf(p.id, x.n); rows.push([p.id, p.name, x.n, x.r, c.email || "", c.score != null ? String(c.score) : "", c.status || "", c.phone || "", c.li || "", c.pos || "", c.note || ""]); }));
  return rows;
}
export function parseCsv(txt: string): string[][] {
  const t = txt.replace(/^﻿/, ""), rows: string[][] = []; let row: string[] = [], f = "", q = false;
  const sep = (t.split("\n")[0].match(/;/g) || []).length > (t.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true;
    else if (ch === sep) { row.push(f); f = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(f); f = ""; if (row.some((x) => x.trim())) rows.push(row); row = []; }
    else f += ch;
  }
  row.push(f); if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}
/** Imports rows with the export's columns. Unknown names become people the user added; unknown accounts are skipped. */
export function importCsv(txt: string) {
  const rows = parseCsv(txt); if (rows.length < 2) return { ok: 0, skip: 0 };
  const h = rows[0].map((x) => x.trim().toLowerCase()), ix = (k: string) => h.indexOf(k);
  const iA = ix("account_id"), iN = ix("name");
  if (iA < 0 || iN < 0) throw new Error(T("CSV sem as colunas account_id e name.", "The CSV lacks the account_id and name columns.", "CSV 缺少 account_id 和 name 列。"));
  const b = load(); let ok = 0, skip = 0;
  rows.slice(1).forEach((r) => {
    const pid = (r[iA] || "").trim(), n = (r[iN] || "").trim(), get = (k: string) => (ix(k) >= 0 ? (r[ix(k)] || "").trim() : "");
    if (!pid || !n || !byId(pid)) { skip++; return; }
    if (!namesOf(pid).some((x) => x.n === n)) (b.extra[pid] || (b.extra[pid] = [])).push({ n, r: get("role") });
    const sc = parseInt(get("email_score"), 10), c: Contact = { email: get("email") || undefined, score: isNaN(sc) ? undefined : sc, status: get("email_status") || undefined, phone: get("phone") || undefined, li: get("linkedin") || undefined, pos: get("position_hunter") || undefined, note: get("notes") || undefined, src: "csv", at: Date.now() };
    (Object.keys(c) as (keyof Contact)[]).forEach((x) => { if (c[x] === undefined) delete c[x]; });
    b.c[ckey(pid, n)] = { ...(b.c[ckey(pid, n)] || {}), ...c }; ok++;
  });
  persist(); return { ok, skip };
}
