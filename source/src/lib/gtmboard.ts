/**
 * Managers' board for the GTM page: notes, comments, decisions, questions, actions and risks, each tied to a section.
 *
 * On claude.ai the board is shared through the page's `db` capability (collection "gtmnotes", one document per note),
 * readable and writable only by people the artifact gives Contributor access or more; authors are stored as platform
 * user ids and their names are resolved at render with the `user` capability. Anywhere else (GitHub Pages, Vercel,
 * a signed-out or view-only visitor) notes stay in this browser, signed with the demo operator, and travel by export/import.
 * Shared text is untrusted: it is only ever rendered as React text.
 */
import { useSyncExternalStore } from "react";
import { T, store, aiWho } from "./i18n";
import { app, toast } from "./store";
import { OPS } from "./data";

export type Kind = "note" | "insight" | "decision" | "question" | "action" | "risk";
export type Status = "open" | "doing" | "done";
export const KINDS: Kind[] = ["note", "insight", "decision", "question", "action", "risk"];
export const STATUSES: Status[] = ["open", "doing", "done"];
export interface GNote { id: string; sec: string; kind: Kind; status: Status; text: string; by: string; at: number; parent?: string; edited?: number; ai?: boolean; imp?: boolean }
export type Mode = "connecting" | "shared" | "local";
export type Info = "" | "teamonly" | "offline" | "revoked" | "readonly" | "signedout";
export interface BoardUI { sec: string; kind: string; status: string; q: string; compSec: string }

const MAX = 4000, LK = "nxp-gtm-notes-v1", COL = "gtmnotes";

type Snap = { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } };
type QSnap = { docs: Snap[]; metadata: { fromCache: boolean } };
type DocRef = { set(d: Record<string, unknown>): Promise<void>; update(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> };
type Coll = { doc(id?: string): DocRef; orderBy(f: string, d?: "asc" | "desc"): { limit(n: number): { onSnapshot(n: (s: QSnap) => void, e?: (x: { code: string }) => void): () => void } } };
type DB = { collection(p: string): Coll; doc(p: string): DocRef };
type User = { id(): Promise<string | null>; can(n: string): Promise<boolean | null>; canEdit(): Promise<boolean>; profiles(ids: string[]): Promise<Record<string, { name?: string }>> };

interface St { mode: Mode; info: Info; shared: GNote[]; local: GNote[]; me: string | null; admin: boolean; loaded: boolean; stale: boolean; names: Record<string, string>; ui: BoardUI }
const st: St = { mode: "local", info: "", shared: [], local: [], me: null, admin: false, loaded: false, stale: false, names: {}, ui: { sec: "all", kind: "all", status: "all", q: "", compSec: "general" } };
let ver = 0;
const subs = new Set<() => void>();
const emit = () => { ver++; subs.forEach((f) => f()); };
const set = (p: Partial<St>) => { Object.assign(st, p); emit(); };
export function useBoard() { useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => ver); return st; }
export const setBoardUI = (p: Partial<BoardUI>) => set({ ui: { ...st.ui, ...p } });

let DBX: DB | null = null, USER: User | null = null, started = false;

// ---------- parsing (shared data is untrusted) ----------
const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
function parse(id: string, d: Record<string, unknown> | undefined): GNote | null {
  if (!d) return null;
  const text = str(d.text, MAX).trim(), at = typeof d.at === "number" && isFinite(d.at) ? d.at : 0;
  if (!text || !at) return null;
  const kind = (KINDS as string[]).includes(d.kind as string) ? (d.kind as Kind) : "note";
  const status = (STATUSES as string[]).includes(d.status as string) ? (d.status as Status) : "open";
  const n: GNote = { id: str(id, 200), sec: str(d.sec, 20) || "general", kind, status, text, by: str(d.by, 200), at };
  if (typeof d.parent === "string" && d.parent) n.parent = str(d.parent, 200);
  if (typeof d.edited === "number") n.edited = d.edited;
  if (d.ai === true) n.ai = true;
  if (d.imp === true) n.imp = true;
  return n;
}
const body = (n: GNote) => { const { id: _id, ...b } = n; void _id; return b as unknown as Record<string, unknown>; };

// ---------- local store ----------
function loadLocal(): GNote[] {
  try { const a = JSON.parse(store.get(LK) || "[]"); return Array.isArray(a) ? a.map((x) => parse(String(x?.id || ""), x)).filter((x): x is GNote => !!x) : []; } catch { return []; }
}
const saveLocal = () => store.set(LK, JSON.stringify(st.local));

// ---------- start ----------
export function startBoard() {
  if (started) return; started = true;
  st.local = loadLocal();
  const c = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
  if (!c?.use) { set({ mode: "local", loaded: true }); return; }
  set({ mode: "connecting" });
  let timer: ReturnType<typeof setTimeout> | undefined = setTimeout(() => { timer = undefined; if (st.mode === "connecting") set({ mode: "local", info: "offline", loaded: true }); else if (!st.loaded) set({ stale: true }); }, 10000);
  const done = () => { if (timer) { clearTimeout(timer); timer = undefined; } };
  Promise.all([c.use("db").catch(() => null), c.use("user").catch(() => null)]).then(async ([db, user]) => {
    USER = (user as User) || null;
    if (!db) { done(); set({ mode: "local", info: "signedout", loaded: true }); return; }
    DBX = db as DB;
    const [me, can, admin] = await Promise.all([
      USER ? USER.id().catch(() => null) : null,
      USER ? USER.can("data.write").catch(() => null) : null,
      USER ? USER.canEdit().catch(() => false) : false,
    ]);
    st.me = me; st.admin = !!admin;
    if (can === false) { done(); set({ mode: "local", info: "teamonly", loaded: true }); return; }
    try {
      DBX.collection(COL).orderBy("at", "desc").limit(800).onSnapshot((snap) => {
        if (!snap.metadata.fromCache) done();
        const list = snap.docs.map((d) => parse(d.id, d.data())).filter((x): x is GNote => !!x);
        set({ mode: "shared", info: st.info === "readonly" ? "readonly" : "", shared: list, loaded: true, stale: snap.metadata.fromCache });
        void names(list);
      }, (e) => { done(); set({ mode: "local", info: e?.code === "revoked" ? "revoked" : "offline", loaded: true }); });
    } catch { done(); set({ mode: "local", info: "offline", loaded: true }); }
  });
}

async function names(list: GNote[]) {
  if (!USER) return;
  const ids = [...new Set(list.map((n) => n.by).filter((x) => x && !x.startsWith("op:")))];
  if (!ids.length) return;
  try {
    const ps = await USER.profiles(ids);
    const out: Record<string, string> = {}; let changed = false;
    ids.forEach((id) => { const nm = (ps?.[id]?.name || "").slice(0, 80); out[id] = nm; if (st.names[id] !== nm) changed = true; });
    if (changed) set({ names: { ...st.names, ...out } });
  } catch { /* names stay unresolved */ }
}

// ---------- reading ----------
export const notes = () => (st.mode === "shared" ? st.shared : st.local);
export const isShared = () => st.mode === "shared";
export const canWrite = () => st.mode !== "connecting" && !(st.mode === "shared" && st.info === "readonly");
const opOf = (id: string) => OPS.find((o) => "op:" + o.id === id);
export function author(id: string) {
  if (!id) return T("Alguém", "Someone", "某人");
  if (id.startsWith("op:")) { const o = opOf(id); return o ? o.n + T(" (demo)", " (demo)", "（演示）") : T("Alguém", "Someone", "某人"); }
  if (id === "ai") return aiWho();
  return st.names[id] || (id === st.me ? T("Você", "You", "你") : T("Alguém", "Someone", "某人"));
}
export const initialsOf = (id: string) => { const n = author(id).replace(/\s*\(demo\)|（演示）/, "").trim(); const w = n.split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : n.slice(0, 2)).toUpperCase(); };
const meId = () => (st.mode === "shared" ? st.me || "" : "op:" + app.S.op);
export const mine = (n: GNote) => n.by === meId();
export const canChange = (n: GNote) => canWrite() && (mine(n) || st.mode === "local" || st.admin);
export const countFor = (sec: string) => notes().filter((n) => !n.parent && n.sec === sec).length;
export const repliesOf = (id: string) => notes().filter((n) => n.parent === id).sort((a, b) => a.at - b.at);

// ---------- writing (one write at a time per document) ----------
const mkId = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
function writeErr(e: unknown) {
  const code = (e as { code?: string })?.code;
  if (code === "invalid_argument") { set({ info: "readonly" }); toast(T("Você pode ler, mas não escrever neste quadro. Peça acesso de Colaborador ao dono.", "You can read but not write on this board. Ask the owner for Contributor access.", "你可以查看但无法在此面板写入。请向所有者申请协作者权限。"), true); }
  else if (code === "quota_exceeded") toast(T("O quadro atingiu o limite de armazenamento. Apague notas antigas.", "The board has reached its storage limit. Delete old notes.", "面板已达存储上限，请删除旧备注。"), true);
  else toast(T("Não foi possível salvar agora. Tente de novo.", "Couldn't save right now. Try again.", "暂时无法保存，请重试。"), true);
}
export async function addNote(p: { sec: string; kind: Kind; text: string; parent?: string; ai?: boolean }) {
  const text = p.text.trim().slice(0, MAX);
  if (!text || !canWrite()) return false;
  const n: GNote = { id: mkId(), sec: p.sec || "general", kind: p.kind, status: "open", text, by: meId(), at: Date.now() };
  if (p.parent) n.parent = p.parent;
  if (p.ai) n.ai = true;
  if (st.mode === "shared" && DBX) {
    try { await DBX.collection(COL).doc(n.id).set(body(n)); return true; } catch (e) { writeErr(e); return false; }
  }
  st.local = [n, ...st.local]; saveLocal(); emit(); return true;
}
export async function updateNote(id: string, patch: Partial<Pick<GNote, "status" | "text" | "kind" | "sec">>) {
  const n = notes().find((x) => x.id === id);
  if (!n || !canChange(n)) return false;
  const p: Partial<GNote> = { ...patch };
  if (typeof p.text === "string") { p.text = p.text.trim().slice(0, MAX); if (!p.text) return false; p.edited = Date.now(); }
  if (st.mode === "shared" && DBX) {
    try { await DBX.doc(COL + "/" + id).update(p as Record<string, unknown>); return true; } catch (e) { writeErr(e); return false; }
  }
  st.local = st.local.map((x) => (x.id === id ? { ...x, ...p } : x)); saveLocal(); emit(); return true;
}
export async function removeNote(id: string) {
  const n = notes().find((x) => x.id === id);
  if (!n || !canChange(n)) return false;
  const ids = [id, ...repliesOf(id).map((r) => r.id)];
  if (st.mode === "shared" && DBX) {
    try { for (const k of ids) await DBX.doc(COL + "/" + k).delete(); return true; } catch (e) { writeErr(e); return false; }
  }
  st.local = st.local.filter((x) => !ids.includes(x.id)); saveLocal(); emit(); return true;
}
/** Copies this browser's notes to the shared board (signed by the current viewer, marked as imported), then clears them here. */
export async function moveLocalToShared() {
  if (st.mode !== "shared" || !DBX || !st.local.length) return 0;
  let k = 0;
  for (const n of st.local.slice().reverse()) {
    try { await DBX.collection(COL).doc(n.id).set(body({ ...n, by: st.me || "", imp: true })); k++; } catch (e) { writeErr(e); break; }
  }
  if (k === st.local.length) { st.local = []; saveLocal(); emit(); }
  return k;
}
export const localCount = () => st.local.length;

// ---------- export / import ----------
export function exportJSON() {
  return JSON.stringify({ app: "nexapay-gtm-board", v: 1, exported: new Date().toISOString(), notes: notes().map((n) => ({ ...n, author: author(n.by) })) }, null, 2);
}
export function exportMD(secName: (k: string) => string, kindName: (k: Kind) => string, statusName: (k: Status) => string) {
  const all = notes(), top = all.filter((n) => !n.parent);
  const secs = [...new Set(top.map((n) => n.sec))];
  const d = (t: number) => new Date(t).toISOString().slice(0, 16).replace("T", " ");
  const lines = ["# NexaPay · GTM Strategy · " + T("Quadro dos gestores", "Managers' board", "管理层看板"), "", "_" + new Date().toISOString().slice(0, 10) + "_", ""];
  secs.forEach((s) => {
    lines.push("## " + secName(s), "");
    top.filter((n) => n.sec === s).forEach((n) => {
      lines.push("- **" + kindName(n.kind) + "** · " + statusName(n.status) + " · " + author(n.by) + (n.ai ? " · " + aiWho() : "") + " · " + d(n.at));
      n.text.split("\n").forEach((l) => lines.push("  " + l));
      repliesOf(n.id).forEach((r) => { lines.push("  - " + author(r.by) + " · " + d(r.at) + ": " + r.text.replace(/\n+/g, " ")); });
    });
    lines.push("");
  });
  return lines.join("\n");
}
/** Adds notes from an exported JSON file; returns how many were added. */
export async function importJSON(raw: string) {
  let arr: unknown[] = [];
  try { const o = JSON.parse(raw); arr = Array.isArray(o) ? o : Array.isArray(o?.notes) ? o.notes : []; } catch { return -1; }
  const list = arr.map((x) => parse(String((x as { id?: unknown })?.id || mkId()), x as Record<string, unknown>)).filter((x): x is GNote => !!x).slice(0, 500);
  if (!list.length || !canWrite()) return 0;
  if (st.mode === "shared" && DBX) {
    const have = new Set(st.shared.map((n) => n.id)); let k = 0;
    for (const n of list) { if (have.has(n.id)) continue; try { await DBX.collection(COL).doc(n.id).set(body({ ...n, by: st.me || "", imp: true })); k++; } catch (e) { writeErr(e); break; } }
    return k;
  }
  const have = new Set(st.local.map((n) => n.id)), add = list.filter((n) => !have.has(n.id)).map((n) => (n.by.startsWith("op:") ? n : { ...n, by: "op:" + app.S.op, imp: true }));
  st.local = [...add, ...st.local].sort((a, b) => b.at - a.at); saveLocal(); emit(); return add.length;
}
