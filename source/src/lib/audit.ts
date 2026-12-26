/** Audit trail, browser side: reports what the signed-in person does to the site's server (cloudflare/audit.js).
 *
 *  Pages, clicks, fields filled in, downloads, copies, prints, files opened, links followed, console actions,
 *  simulated payments and questions to the AI. It runs only on the closed site, after a login.
 *  Passwords, access keys and tokens are never sent: `isSecret` skips the field and `scrub` masks them in any text. */
import { ptOf } from "./i18n";
import { nx } from "./locked";

export type Kind = "page" | "click" | "field" | "submit" | "download" | "copy" | "print" | "file" | "link" | "action" | "payment" | "ai";
type Ev = { at: number; n: string; k: Kind; p: string; l: string; d: string };
const HIDDEN = "•••";

/** Masks anything that looks like a password made by the access manager, an API key or a token. */
export const scrub = (s: string) => s
  .replace(/\b((?:sk-|xai-|gsk_|AIza)[A-Za-z0-9_-]{8,}|github_pat_\w+|gh[opsur]_\w+|eyJ[\w-]+\.[\w-]+\.[\w-]+)/g, HIDDEN)
  .replace(/\b[A-HJ-NP-Za-km-z2-9]{4}(?:-[A-HJ-NP-Za-km-z2-9]{4}){3}\b/g, HIDDEN)
  // The same password typed with spaces or nothing between the groups, which the login accepts too.
  .replace(/\b(?=[A-Za-z ]*(?:\d|[a-z][A-Z]))[A-HJ-NP-Za-km-z2-9]{4}(?: ?[A-HJ-NP-Za-km-z2-9]{4}){3}\b/g, HIDDEN)
  .replace(/\b(?=[A-Za-z0-9_+]*\d)(?=[A-Za-z0-9_+]*[A-Za-z])[A-Za-z0-9_+]{32,}={0,2}/g, HIDDEN);

type FieldEl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const SECRET = /senha|password|passcode|密码|密钥|令牌|\btoken\b|secret|api.?key|chave d[ae] (api|acesso)|sk-ant|\bcvv\b|\bcvc\b/i;
const wasSecret = new WeakSet<Element>();
/** A field whose text must not be sent. A password field shown as plain text ("Show") still counts. */
export function isSecret(el: Element, label = ""): boolean {
  if (wasSecret.has(el)) return true;
  const a = (k: string) => el.getAttribute(k) || "";
  const hit = a("type") === "password" || /password|one-time-code|cc-csc/.test(a("autocomplete")) || !!el.closest("[data-secret]")
    || SECRET.test([label, a("name"), a("id"), a("placeholder"), a("aria-label")].join(" "));
  if (hit) wasSecret.add(el);
  return hit;
}

const tidy = (s: string, n: number) => { const t = scrub(s.replace(/\s+/g, " ").trim()); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
/** The text someone sees on an element, in Portuguese where the app has it, so the trail reads the same whatever language they use. */
function seen(el: Element, n = 120): string {
  const own = el.getAttribute("aria-label") || el.getAttribute("title");
  if (own) return tidy(ptOf(own), n);
  const out: string[] = [], w = el.ownerDocument.createTreeWalker(el, 4 /* text */);
  while (w.nextNode() && out.join(" ").length < n) {
    const p = w.currentNode.parentElement, t = w.currentNode.nodeValue!.trim();
    if (t && !/^[!→←✕×]$/.test(t) && p && !p.closest("script,style,select,textarea")) out.push(ptOf(t));
  }
  return tidy(out.join(" ") || el.querySelector("img[alt]")?.getAttribute("alt") || "", n);
}
function labelOf(el: FieldEl): string {
  const a = el.getAttribute("aria-label"), by = el.getAttribute("aria-labelledby");
  if (a) return tidy(ptOf(a), 120);
  const l = el.labels?.[0] || (by && el.ownerDocument.getElementById(by.split(" ")[0]));
  return (l && seen(l)) || tidy(ptOf(el.getAttribute("placeholder") || el.name || el.id || ""), 120);
}
/** Where on the page: the open window's title, or the heading above. */
function area(el: Element): string {
  for (let p: Element | null = el.closest("[role=dialog]") || el.parentElement; p && p.tagName !== "BODY"; p = p.parentElement) {
    const h = p.querySelector("h1,h2,h3");
    if (h && (p.matches("[role=dialog]") || h.compareDocumentPosition(el) & 4 /* el comes after */)) return seen(h, 80);
  }
  return "";
}

const EVERY = 30e3, SOON = 4000, MAX_Q = 3000, BATCH = 200;
let on = false, dead = false, q: Ev[] = [], seq = 0, soon = 0, busy = false, page = "", frame = "";
const tab = Math.random().toString(36).slice(2, 10);
const here = () => location.hash.slice(1) || "overview";

export function record(k: Kind, label: string, detail = "") {
  if (!on || dead) return;
  if (k !== "page") movePage();
  q.push({ at: Date.now(), n: tab + "-" + ++seq, k, p: here() + (frame ? " › " + frame : ""), l: scrub(label), d: scrub(detail) });
  if (q.length > MAX_Q) q.shift();
  if (!soon) soon = window.setTimeout(() => { soon = 0; void send(); }, SOON);
}
/** Notes a change of page. The app moves with pushState, which fires no event, so this runs after every store change. */
export function movePage() { if (on && here() !== page) { page = here(); record("page", page); } }

/** vis: 1 in front, 0 just hidden, -1 closing. A hidden tab's later beats leave it out: another tab may be in front. */
async function send(vis: 1 | 0 | -1 | null = document.visibilityState === "visible" ? 1 : null) {
  const last = vis === 0 || vis === -1;
  const n = nx();
  if (!n?.audit || dead || (busy && !last)) return;
  busy = true;
  // A page being closed can send at most 64 KB.
  let part = q.slice(0, BATCH);
  const pack = () => JSON.stringify({ vis, ev: part.map(({ at, ...e }) => ({ ...e, ago: Date.now() - at })) });
  let body = pack();
  const cap = last ? 6e4 : 2e5;
  while (new Blob([body]).size > cap && part.length > 1) { part = part.slice(0, part.length >> 1); body = pack(); }
  try {
    const r = await fetch("api/audit/events", { method: "POST", keepalive: last, headers: { "Content-Type": "application/json", Authorization: "Bearer " + n.audit }, body });
    // The password changed, access was removed or the session ran out: back to the login screen.
    if (r.status === 401) { dead = true; await n.logout(); return; }
    // The server numbers what it already has, so a batch sent twice is kept once.
    if (r.ok || r.status === 400 || r.status === 413) { const got = new Set(part.map((e) => e.n)); q = q.filter((e) => !got.has(e.n)); }
    busy = false;
    if (r.ok && q.length && !last) void send();
  } catch { /* offline: kept and sent with the next beat */ } finally { busy = false; }
}

/** The audit screen's own filters: opening it is recorded, using it would only fill the trail. */
const quiet = (el: Element) => !!el.closest("[data-quiet]");
const pending = new Map<FieldEl, { label: string; value: string }>(), sent = new WeakMap<Element, string>();
function valueOf(el: FieldEl): string {
  if (el.tagName === "SELECT") return Array.from((el as HTMLSelectElement).selectedOptions, (o) => ptOf(o.text)).join(", ");
  const i = el as HTMLInputElement;
  return i.type === "checkbox" || i.type === "radio" ? (i.checked ? "✓" : "✗") : i.type === "file" ? Array.from(i.files || [], (f) => f.name).join(", ") : i.value;
}
const isField = (t: EventTarget | null): t is FieldEl => !!t && /^(INPUT|TEXTAREA|SELECT)$/.test((t as Element).tagName || "");
function flushFields() {
  for (const [el, { label, value }] of pending) if (sent.get(el) !== value) { sent.set(el, value); record((el as HTMLInputElement).type === "file" ? "file" : "field", label, value); }
  pending.clear();
}

/** Listens to one document: the app's, and the pages it shows inside a frame (the 90-day plan, the magazine). */
function listen(d: Document, name = "") {
  const on_ = (type: string, f: (e: Event) => void) => d.addEventListener(type, (e) => { frame = name; try { f(e); } catch { /* never in the way of the app */ } frame = ""; }, true);
  const typed = (e: Event) => { const el = e.target; if (isField(el) && !quiet(el)) { const label = labelOf(el); pending.set(el, { label, value: isSecret(el, label) ? HIDDEN : valueOf(el) }); } };
  on_("input", typed);
  on_("change", (e) => { typed(e); flushFields(); });
  on_("focusout", flushFields);
  on_("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter" && !(e as KeyboardEvent).shiftKey) flushFields(); });
  on_("submit", (e) => { flushFields(); const f = e.target as HTMLFormElement; record("submit", area(f) || seen(f, 60)); });
  on_("click", (e) => {
    flushFields();
    const t = e.target as Element, a = t.closest("a[href]") as HTMLAnchorElement | null;
    // A download or link opened by code comes from an element that is not on the page.
    if (a?.hasAttribute("download")) return record("download", a.download || seen(a), area(a));
    if (a && /^https?:/.test(a.protocol) && a.host !== location.host) return record("link", seen(a) || a.host, a.origin + a.pathname);
    if (a && /^mailto:|^tel:/.test(a.href)) return record("link", seen(a), a.href.split("?")[0]);
    if (quiet(t)) return;
    const el = t.closest("button,a,summary,select,input,textarea,label,[role=button],[role=tab],[role=menuitem],[role=option],[role=switch],[role=checkbox],[role=slider],[tabindex]:not(main)");
    if (el && el.tagName === "LABEL" && (el as HTMLLabelElement).control) return; // the field it belongs to gets its own click
    if (el) return record("click", (isField(el) ? labelOf(el) : seen(el)) || el.tagName.toLowerCase(), area(el));
    record("click", tidy(ptOf((t.textContent || "").trim()), 80) || "—", area(t));
  });
  on_("copy", (e) => {
    const sel = d.getSelection(), s = String(sel || ""), at = e.target as Element, near = (n?: Node | null) => (n && n.nodeType !== 1 ? n.parentElement : (n as Element | null));
    // Part of a password is not recognisable, so what counts is where it was copied from.
    const hide = isSecret(at, isField(at) ? labelOf(at) : "") || [sel?.anchorNode, sel?.focusNode].some((n) => near(n)?.closest("[data-secret]")) || (sel?.rangeCount && near(sel.getRangeAt(0).commonAncestorContainer)?.querySelector("[data-secret]"));
    if (s.trim() || hide) record("copy", hide ? HIDDEN : tidy(s, 200));
  });
  on_("load", (e) => { if ((e.target as Element).tagName === "IFRAME") frameIn(e.target as HTMLIFrameElement); });
}
const known = new WeakSet<Document>();
function frameIn(f: HTMLIFrameElement) {
  try { const d = f.contentDocument; if (d?.body && !known.has(d)) { known.add(d); listen(d, ptOf(f.title)); } } catch { /* another site's page */ }
}

/** Starts the trail. Does nothing where there is no login or no audit server. */
export function startAudit(subscribe: (f: () => void) => void) {
  const n = nx();
  if (on || !n?.audit) return;
  on = true;
  movePage();
  listen(document);
  // The app announces a move just before it changes the address, so look once that is done.
  subscribe(() => queueMicrotask(movePage));
  addEventListener("hashchange", movePage);
  addEventListener("beforeprint", () => record("print", document.title));
  document.addEventListener("visibilitychange", () => { flushFields(); void send(document.visibilityState === "hidden" ? 0 : 1); });
  addEventListener("pagehide", () => { flushFields(); void send(-1); });
  setInterval(() => void send(), EVERY);
  void send();
}
