/**
 * "Update using AI" for any data module of the FX Intel and USDT Wallet menus.
 *
 * Two steps, both on the AI settings the rest of the site uses (Claude Opus 5.5 by default; the visitor's own key, from
 * Anthropic or any OpenAI-compatible provider, or the site proxy; never a key in this code):
 *  1. Research: Claude searches the web for what changed since the module's data was written and writes dated notes with sources.
 *  2. Draft: a second call without tools turns the notes into JSON Pointer patches (structured output, fixed schema).
 * Every patch is checked against the current data (path exists, same type and shape, ids untouched, values in range,
 * an http(s) source) before the reviewer sees it. Nothing changes until a person applies the patches they tick.
 * An applied update is kept in this browser on top of the published copy, and can be reset at any time.
 * The same module also offers "Translate using AI" for its English prose, cached per language.
 */
import { useSyncExternalStore } from "react";
import type { BetaMessage, BetaToolUnion } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { T, getLang, store, type L3, type Lang } from "./i18n";
import { AiError, LANG_NAME, NOT_CONFIGURED, aiErr, aiFull, aiOff, aiWeb, callClaude, fallbackOpts, getAi, hasBuiltIn, isConnErr, markBlocked, sdk, textOf } from "./claude";
import { runAgent, type Cite } from "./agent";

// ========== tiny store ==========
let version = 0;
const subs = new Set<() => void>();
const emit = () => { version++; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Re-render when any update, run or translation changes. */
export function useUpdates() { return useSyncExternalStore(subscribe, () => version); }

/** Short stable hash, to notice when the published copy under an applied update has changed. */
export function sig(v: unknown) {
  const s = JSON.stringify(v); let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
const clone = <V,>(v: V): V => JSON.parse(JSON.stringify(v));

// ========== saved updates (per browser) ==========
export interface Change { op: Patch["op"]; label: string; why: string; source: string }
export interface Saved { data: unknown; at: number; model: string; summary: string; changes: Change[]; cites: Cite[]; base: string }
const KEY = "nxp-upd-v1";
let saved: Record<string, Saved> = (() => { try { const o = JSON.parse(store.get(KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch { return {}; } })();
const persist = () => store.set(KEY, JSON.stringify(saved));
export const savedOf = (id: string): Saved | undefined => saved[id];
/** The module's data as this browser sees it: the applied update if there is one, otherwise the published copy. */
export function dataOf<V>(id: string, base: V): V { return (saved[id]?.data as V) ?? base; }
export function useData<V>(id: string, base: V): V { useUpdates(); return dataOf(id, base); }
export function resetUpdate(id: string) { delete saved[id]; persist(); emit(); }
/** Everything applied in this browser, to copy out and publish for everyone. */
export function exportUpdates(ids?: string[]) {
  const o: Record<string, Saved> = {};
  for (const [k, v] of Object.entries(saved)) if (!ids || ids.includes(k)) o[k] = v;
  return JSON.stringify(o, null, 2);
}

// ========== patches ==========
export interface Patch { op: "replace" | "add" | "remove"; path: string; value?: unknown; why: string; source: string }
export interface Checked extends Patch { ok: boolean; err?: string; old?: unknown; label: string }
const ID_KEYS = new Set(["id", "k", "code", "cc", "lg"]);
const OPTIONAL = new Set(["alt", "sol", "ag", "per", "more", "note", "b", "a", "under", "plusUsd", "flatUsd", "below", "est", "sc", "info", "y", "risk", "riskS", "li"]);
const ptr = (p: string): string[] | null => (typeof p !== "string" || !p.startsWith("/") ? null : p.slice(1).split("/").map((s) => s.replace(/~1/g, "/").replace(/~0/g, "~")));
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Same type and shape: numbers stay numbers, [pt,en,zh] stays three strings, objects keep their keys. */
function compat(old: unknown, nu: unknown, path: string): string | null {
  if (old === null || old === undefined) return nu === null || ["string", "number", "boolean"].includes(typeof nu) || Array.isArray(nu) || isObj(nu) ? null : "bad value at " + path;
  if (Array.isArray(old)) {
    if (!Array.isArray(nu)) return "expected a list at " + path;
    if (nu.length > 60) return "list too long at " + path;
    if (old.length) for (let i = 0; i < nu.length; i++) { const e = compat(old[Math.min(i, old.length - 1)], nu[i], path + "/" + i); if (e) return e; }
    return null;
  }
  if (isObj(old)) {
    if (!isObj(nu)) return "expected an object at " + path;
    for (const k of Object.keys(nu)) if (!(k in old) && !OPTIONAL.has(k)) return "unknown field " + path + "/" + k;
    for (const k of Object.keys(old)) {
      if (!(k in nu)) { if (OPTIONAL.has(k)) continue; return "missing field " + path + "/" + k; }
      const e = compat(old[k], nu[k], path + "/" + k); if (e) return e;
    }
    return null;
  }
  if (typeof old === "number") return typeof nu === "number" && Number.isFinite(nu) ? null : "expected a number at " + path;
  if (typeof old === "string") return typeof nu === "string" ? (nu.length > 2400 ? "text too long at " + path : null) : "expected text at " + path;
  if (typeof old === "boolean") return typeof nu === "boolean" ? null : "expected true/false at " + path;
  return null;
}

/** Human label for a path: list items by their name, so "/list/3/fee" reads "dLocal › fee". */
const CONTAINERS = new Set(["list", "rows", "items", "cards", "phases", "duties", "fees", "tiers", "c"]);
function labelOf(data: unknown, segs: string[], names?: Record<string, string>) {
  const out: string[] = []; let cur: unknown = data;
  for (const s of segs) {
    if (isObj(cur) && (names?.[s] === "" || (CONTAINERS.has(s) && Array.isArray(cur[s])))) { cur = cur[s]; continue; }
    if (Array.isArray(cur)) {
      const el = s === "-" ? undefined : cur[+s];
      const nm = isObj(el) ? (el.n ?? el.name ?? el.code ?? el.k ?? el.id ?? el.cc) : Array.isArray(el) && typeof el[0] === "string" ? el[0] : undefined;
      out.push(typeof nm === "string" ? nm : Array.isArray(nm) ? String(nm[1] ?? nm[0]) : s === "-" ? T("novo item", "new item", "新条目") : "#" + (+s + 1));
      cur = el;
    } else if (isObj(cur)) { out.push(names?.[s] || s); cur = cur[s]; } else { out.push(names?.[s] || s); cur = undefined; }
  }
  return out.join(" › ");
}

export type CheckFn = (segs: string[], value: unknown) => string | null;
export function checkPatches(data: unknown, ps: Patch[], extra?: CheckFn, names?: Record<string, string>): Checked[] {
  return ps.slice(0, 40).map((p) => {
    const segs = ptr(p.path); const label = segs ? labelOf(data, segs, names) : String(p.path);
    let prev: unknown;
    try { if (segs) { let c: unknown = data; for (const s of segs) c = Array.isArray(c) ? c[+s] : isObj(c) ? c[s] : undefined; prev = c; } } catch { prev = undefined; }
    const bad = (err: string): Checked => ({ ...p, ok: false, err, label, old: prev });
    if (!segs || !segs.length) return bad("invalid path");
    if (!/^https?:\/\/\S+$/.test(p.source || "")) return bad(T("sem fonte http(s)", "no http(s) source", "没有 http(s) 来源"));
    let parent: unknown = data;
    for (const s of segs.slice(0, -1)) { parent = Array.isArray(parent) ? parent[+s] : isObj(parent) ? parent[s] : undefined; if (parent === undefined) return bad("path not found"); }
    const last = segs[segs.length - 1];
    if (p.op === "add") {
      if (!Array.isArray(parent)) return bad("add only appends to a list");
      if (last !== "-" && +last !== parent.length) return bad("add must append (use /-)");
      if (!parent.length) return bad("empty list: no template to check against");
      const e = compat(parent[0], p.value, p.path); if (e) return bad(e);
      const idk = isObj(p.value) ? ["id", "code", "cc", "k", "name", "n"].find((k) => k in (p.value as object)) : undefined;
      if (idk && parent.some((x) => isObj(x) && x[idk] === (p.value as Record<string, unknown>)[idk])) return bad("duplicate " + idk);
      const x = extra?.(segs, p.value); if (x) return bad(x);
      return { ...p, ok: true, label };
    }
    const old = Array.isArray(parent) ? (/^\d+$/.test(last) ? parent[+last] : undefined) : isObj(parent) ? parent[last] : undefined;
    if (old === undefined && !(isObj(parent) && OPTIONAL.has(last))) return bad("path not found");
    if (p.op === "remove") return Array.isArray(parent) ? { ...p, ok: true, old, label } : bad("remove only deletes list items");
    if (ID_KEYS.has(last)) return bad("ids are not edited");
    if (JSON.stringify(old) === JSON.stringify(p.value)) return bad(T("sem mudança", "no change", "无变化"));
    const e = compat(old, p.value, p.path); if (e) return bad(e);
    const x = extra?.(segs, p.value); if (x) return bad(x);
    return { ...p, ok: true, old, label };
  });
}
export function applyPatches<V>(data: V, ps: Patch[]): V {
  const out = clone(data) as unknown;
  const parentOf = (segs: string[]) => { let c: unknown = out; for (const s of segs.slice(0, -1)) c = Array.isArray(c) ? c[+s] : (c as Record<string, unknown>)[s]; return c; };
  const rep = ps.filter((p) => p.op === "replace"), add = ps.filter((p) => p.op === "add"), rem = ps.filter((p) => p.op === "remove");
  for (const p of rep) { const s = ptr(p.path)!, par = parentOf(s), k = s[s.length - 1]; if (Array.isArray(par)) par[+k] = clone(p.value); else (par as Record<string, unknown>)[k] = clone(p.value); }
  for (const p of add) { const s = ptr(p.path)!; (parentOf(s) as unknown[]).push(clone(p.value)); }
  rem.map((p) => ptr(p.path)!).sort((a, b) => +b[b.length - 1] - +a[a.length - 1]).forEach((s) => (parentOf(s) as unknown[]).splice(+s[s.length - 1], 1));
  return out as V;
}

// ========== Claude calls ==========
const parseJson = (txt: string) => {
  const t = txt.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  try { return JSON.parse(t); } catch { const m = t.match(/\{[\s\S]*\}/); if (m) try { return JSON.parse(m[0]); } catch { /* fall through */ } }
  throw new AiError("other", T("A resposta não era um JSON válido.", "The reply was not valid JSON.", "回复不是有效的 JSON。"));
};
/** One call with structured output (a fixed JSON schema). On claude.ai, where the page has no network, the same request goes to the built-in Claude. */
export async function jsonCall(system: string, user: string, schema: Record<string, unknown>, maxTokens = 16000, signal?: AbortSignal): Promise<{ j: Record<string, unknown>; model: string }> {
  if (!aiFull() && hasBuiltIn()) {
    const txt = await callClaude(system + "\n\nReturn ONLY one JSON object that matches this JSON Schema, no prose, no code fences:\n" + JSON.stringify(schema), [{ role: "user", content: user }], maxTokens, "medium");
    return { j: parseJson(txt), model: "claude.ai" };
  }
  if (aiOff()) throw new AiError("not_configured", NOT_CONFIGURED());
  const model = getAi().model;
  let msg: BetaMessage;
  try {
    msg = await (await sdk()).beta.messages.stream({
      model, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }],
      thinking: { type: "adaptive" }, output_config: { effort: "medium", format: { type: "json_schema", schema } }, ...fallbackOpts(model),
    }, { signal }).finalMessage();
  } catch (e) {
    if (hasBuiltIn() && isConnErr(e)) { markBlocked(); return jsonCall(system, user, schema, maxTokens, signal); }
    throw aiErr(e);
  }
  if (msg.stop_reason === "max_tokens") throw new AiError("truncated", T("Resposta cortada no limite de tokens; tente de novo.", "The reply hit the token limit; try again.", "回复达到长度上限，请重试。"));
  return { j: parseJson(textOf(msg)), model };
}
const webSearch = (n: number) => ({ type: "web_search_20260318", name: "web_search", max_uses: n } as BetaToolUnion);
const today = () => new Date().toISOString().slice(0, 10);
export const CONTEXT = "NexaPay is a Brazilian business wallet for importers that pay suppliers in China. The merchant tops up BRL by Pix into an account in its own name at GOWD (a Brazilian payment institution); BRL is converted to USDT (the open leg: Banco BS2 does it by hand today, NexaPay is choosing an FX provider with an API that also covers MXN, ARS, COP, CLP and PEN); NexaPay Fintech LLC holds one USDT balance per merchant; payouts go out through OwlTing (USD off-ramp 7 bps; into China 22 bps + US$2) or NexaPay's own China rail (CNY, 4 bps, needs trade documents). The CEO is Ms. Wei Duan; José Edson leads the Brazil work.";

const PATCH_SCHEMA = {
  type: "object", additionalProperties: false, required: ["summary", "patches"],
  properties: {
    summary: { type: "string", description: "Two or three sentences: what changed and what was confirmed unchanged" },
    patches: { type: "array", items: { type: "object", additionalProperties: false, required: ["op", "path", "value_json", "why", "source_url"], properties: {
      op: { type: "string", enum: ["replace", "add", "remove"] },
      path: { type: "string", description: "JSON Pointer into current_data, e.g. /list/3/fee. To add a list item use /list/-" },
      value_json: { type: "string", description: "The new value encoded as JSON (a JSON string literal for text). Empty string for remove." },
      why: { type: "string", description: "One sentence: the new fact and its date" },
      source_url: { type: "string", description: "http(s) URL of the page that supports this change" },
    } } },
  },
};

// ========== runs ==========
export interface UpdSpec {
  /** Module id, also the storage key. */ id: string;
  /** English name of the module, for the prompt. */ title: string;
  /** What to check on the web for this module. */ brief: string;
  /** Published data for this module. */ base: unknown;
  /** Extra constraints for the drafting step (ranges, languages, style). */ rules?: string;
  /** What was refreshed in the published data after the original report, and when: [pt, en, zh]. */ revised?: L3;
  check?: CheckFn; maxSearch?: number;
  /** Display names for field keys in the review ("" hides a key). */ names?: () => Record<string, string>;
}
export type Phase = "research" | "draft" | "review" | "error";
export interface Run { id: string; phase: Phase; searches: string[]; notes: string; summary: string; patches: Checked[]; cites: Cite[]; model: string; err?: string; at: number; ctl: AbortController; via: string; /** The provider could search the web. */ web: boolean }
const runs: Record<string, Run> = {};
export const runOf = (id: string): Run | undefined => runs[id];
export const anyRunning = () => Object.values(runs).some((r) => r.phase === "research" || r.phase === "draft");
export function stopRun(id: string) { const r = runs[id]; if (r) { r.ctl.abort(); delete runs[id]; emit(); } }
export function discardRun(id: string) { delete runs[id]; emit(); }

/** The site proxy (api/guard.js) allows at most 6 web searches per request. */
const MAX_SEARCH = 6;
export async function startUpdate(spec: UpdSpec): Promise<void> {
  if (runs[spec.id] && (runs[spec.id].phase === "research" || runs[spec.id].phase === "draft")) return;
  const current = dataOf(spec.id, spec.base);
  const run: Run = { id: spec.id, phase: "research", searches: [], notes: "", summary: "", patches: [], cites: [], model: getAi().model, at: Date.now(), ctl: new AbortController(), via: "", web: aiWeb() };
  runs[spec.id] = run; emit();
  const alive = () => runs[spec.id] === run;
  try {
    const sys = CONTEXT + "\n\nYou keep one section of NexaPay's intel center current. Today is " + today() + ". " +
      "Search the web for what has changed since the data below was written, for the facts this section holds. Prefer primary sources (regulators, company pages, filings, official price pages) and reputable press, newest first. " +
      "Write research notes in English: one bullet per fact, each with the fact's date, the exact new value and the source URL. Also list facts you checked that have not changed. Say plainly when nothing newer turned up. Never invent figures, names or URLs.";
    const user = "Section: " + spec.title + "\nWhat to check: " + spec.brief + "\n<current_data>\n" + JSON.stringify(current) + "\n</current_data>";
    const out = await runAgent({
      system: sys, messages: [{ role: "user", content: user }], tools: [webSearch(Math.min(MAX_SEARCH, spec.maxSearch ?? 5))], effort: "medium", maxTokens: 8000, maxSteps: 6,
      run: { id: "upd-" + spec.id, mode: "suggest" }, signal: run.ctl.signal, interactive: true,
      offline: "Without web access, only flag what you reliably know changed after the data's date, and mark each as to verify. Do not propose changes you cannot date.",
      onEvent: (e) => { if (!alive()) return; if (e.type === "search") { run.searches.push(e.query); emit(); } else if (e.type === "text") { run.notes += e.delta; emit(); } },
    });
    if (!alive()) return;
    run.notes = out.text || run.notes; run.cites = out.cites; run.via = out.via; run.web = out.web; run.phase = "draft"; emit();
    const sys2 = "You turn research notes into precise edits of one data section of NexaPay's intel center. Only change a value when the notes give a newer, dated fact with a source URL. " +
      "Keep every value's type and shape exactly: numbers stay numbers; lists keep their item shape; a three-language field [pt, en, zh] stays three strings and you rewrite all three (Brazilian Portuguese, English, Simplified Chinese). " +
      "For text, replace the whole field and keep the existing style: plain words, short sentences, no marketing. Never change ids. Append new list items with the path ending in /-; do not insert in the middle. " +
      "Use one patch per changed field. If nothing should change, return an empty patches list. Write summary and why in " + LANG_NAME() + "." + (spec.rules ? "\nSection rules: " + spec.rules : "");
    const user2 = "Section: " + spec.title + "\n<current_data>\n" + JSON.stringify(current) + "\n</current_data>\n<research_notes>\n" + run.notes + "\n</research_notes>\n<sources_found>\n" + run.cites.map((c) => c.title + " — " + c.url).join("\n") + "\n</sources_found>";
    const { j, model } = await jsonCall(sys2, user2, PATCH_SCHEMA, 16000, run.ctl.signal);
    if (!alive()) return;
    const raw = Array.isArray(j.patches) ? (j.patches as Record<string, unknown>[]) : [];
    const ps: Patch[] = raw.map((p) => {
      let value: unknown; const vj = String(p.value_json ?? "");
      try { value = vj === "" ? undefined : JSON.parse(vj); } catch { value = vj; }
      return { op: (["replace", "add", "remove"].includes(String(p.op)) ? p.op : "replace") as Patch["op"], path: String(p.path || ""), value, why: String(p.why || ""), source: String(p.source_url || "") };
    });
    run.patches = checkPatches(current, ps, spec.check, spec.names?.()); run.summary = String(j.summary || ""); run.model = model; run.phase = "review"; emit();
  } catch (e) {
    if (!alive()) return;
    const er = aiErr(e); if (er.code === "aborted") { delete runs[spec.id]; emit(); return; }
    run.phase = "error"; run.err = er.message; emit();
  }
}
/** Apply the ticked patches on top of the current data and keep the result in this browser. */
export function applyRun(spec: UpdSpec, pick: boolean[]) {
  const r = runs[spec.id]; if (!r) return 0;
  const chosen = r.patches.filter((p, i) => p.ok && pick[i]);
  if (!chosen.length) { discardRun(spec.id); return 0; }
  const current = dataOf(spec.id, spec.base);
  const prev = saved[spec.id];
  saved[spec.id] = {
    data: applyPatches(current, chosen), at: Date.now(), model: r.model, summary: r.summary, base: sig(spec.base),
    changes: [...chosen.map((p) => ({ op: p.op, label: p.label, why: p.why, source: p.source })), ...(prev?.changes || [])].slice(0, 60),
    cites: [...r.cites, ...(prev?.cites || [])].filter((c, i, a) => a.findIndex((x) => x.url === c.url) === i).slice(0, 40),
  };
  persist(); delete runs[spec.id]; emit();
  return chosen.length;
}
/** The published copy changed (a new deploy) after this browser applied an update on top of an older one. */
export const baseChanged = (spec: UpdSpec) => !!saved[spec.id] && saved[spec.id].base !== sig(spec.base);

// ========== translation ==========
type TrCache = Record<string, Partial<Record<Lang, { sig: string; map: Record<string, string> }>>>;
const TKEY = "nxp-tr-v1";
let tr: TrCache = (() => { try { return JSON.parse(store.get(TKEY) || "{}") || {}; } catch { return {}; } })();
const trRun: Record<string, { done: number; total: number; err?: string; ctl: AbortController }> = {};
export const trRunOf = (id: string) => trRun[id];
const SKIP = new Set(["id", "u", "url", "lg", "co", "cc", "cur", "alt", "code", "k", "f", "n", "name", "src", "t", "go", "cites", "source"]);
const URLISH = /^(https?:|www\.)/i;
/** English prose leaves worth translating: keys not in SKIP, not under "src", not URLs or bare numbers. */
function strings(v: unknown, skip?: (segs: string[]) => boolean, segs: string[] = [], out = new Set<string>()) {
  if (typeof v === "string") { if (v.trim().length > 1 && !URLISH.test(v) && /[A-Za-z]{2}/.test(v) && !(skip && skip(segs))) out.add(v); return out; }
  if (Array.isArray(v)) {
    // a [pt, en, zh] field is already translated
    if (v.length === 3 && v.every((x) => typeof x === "string") && /[\u4e00-\u9fff]/.test(String(v[2]))) return out;
    v.forEach((x, i) => strings(x, skip, [...segs, String(i)], out)); return out;
  }
  if (isObj(v)) for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) strings(x, skip, [...segs, k], out);
  return out;
}
function mapStrings<V>(v: V, m: Record<string, string>, skip?: (segs: string[]) => boolean, segs: string[] = []): V {
  if (typeof v === "string") return ((skip && skip(segs)) ? v : m[v] ?? v) as V;
  if (Array.isArray(v)) return v.map((x, i) => mapStrings(x, m, skip, [...segs, String(i)])) as V;
  if (isObj(v)) { const o: Record<string, unknown> = {}; for (const [k, x] of Object.entries(v)) o[k] = SKIP.has(k) ? x : mapStrings(x, m, skip, [...segs, k]); return o as V; }
  return v;
}
/** Shipped translations (English string → text), checked before any "Translate using AI" result. */
const fixed: Partial<Record<Lang, Record<string, string>>> = {};
export function addFixedTr(lang: Lang, map: Record<string, string>) { fixed[lang] = { ...(fixed[lang] || {}), ...map }; }
/** True when every string in the data already has a shipped translation, so no button is needed. */
const fullyFixed = (data: unknown, skip: ((segs: string[]) => boolean) | undefined, l: Lang) => { const f = fixed[l]; return !!f && [...strings(data, skip)].every((s) => s in f); };
export const hasTr = (id: string, data: unknown, lang = getLang()) => lang !== "en" && tr[id]?.[lang]?.sig === sig(data);
export const coveredTr = (data: unknown, skip?: (segs: string[]) => boolean, lang = getLang()) => lang !== "en" && fullyFixed(data, skip, lang);
export function useTr<V>(id: string, data: V, skip?: (segs: string[]) => boolean): V {
  useUpdates();
  const l = getLang(); if (l === "en") return data;
  const c = tr[id]?.[l], f = fixed[l];
  const m = c && c.sig === sig(data) ? (f ? { ...f, ...c.map } : c.map) : f;
  return m ? mapStrings(data, m, skip) : data;
}
export function clearTr(id: string) { delete tr[id]; store.set(TKEY, JSON.stringify(tr)); emit(); }
export async function translate(id: string, data: unknown, skip?: (segs: string[]) => boolean) {
  const l = getLang(); if (l === "en" || trRun[id]) return;
  const f = fixed[l] || {};
  const all = [...strings(data, skip)].filter((s) => !(s in f));
  const batches: string[][] = []; let cur: string[] = [], size = 0;
  for (const s of all) { if (cur.length && (size + s.length > 9000 || cur.length >= 90)) { batches.push(cur); cur = []; size = 0; } cur.push(s); size += s.length; }
  if (cur.length) batches.push(cur);
  const run = { done: 0, total: all.length, ctl: new AbortController() as AbortController, err: undefined as string | undefined }; trRun[id] = run; emit();
  const map: Record<string, string> = {};
  try {
    for (const b of batches) {
      const sys = "Translate each English string into " + LANG_NAME() + " for NexaPay's business report on FX and payment providers (" + (l === "zh" ? "Simplified Chinese as used in mainland business writing" : "Brazilian Portuguese as used in business writing") + "). Keep company names, product names, people's names, currency codes, numbers, dates and units as they are. Keep it short and plain. Return the translations in the same order, one per input string.";
      const schema = { type: "object", additionalProperties: false, required: ["t"], properties: { t: { type: "array", items: { type: "string" } } } };
      const { j } = await jsonCall(sys, JSON.stringify(b), schema, 16000, run.ctl.signal);
      const t = Array.isArray(j.t) ? (j.t as unknown[]).map(String) : [];
      if (t.length !== b.length) throw new AiError("other", T("A tradução voltou com um número diferente de textos.", "The translation came back with a different number of strings.", "译文条数与原文不一致。"));
      b.forEach((s, i) => { map[s] = t[i]; });
      run.done += b.length; emit();
    }
    tr = { ...tr, [id]: { ...(tr[id] || {}), [l]: { sig: sig(data), map } } }; store.set(TKEY, JSON.stringify(tr));
    delete trRun[id]; emit();
  } catch (e) { const er = aiErr(e); if (er.code === "aborted") { delete trRun[id]; emit(); return; } run.err = er.message; emit(); }
}
export function stopTr(id: string) { trRun[id]?.ctl.abort(); delete trRun[id]; emit(); }
