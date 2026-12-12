/**
 * Runs the Claude autopilot on its own from time to time: every `pilotEvery` minutes while the page is open and visible
 * (first run once the page has been visible for 20 s). One tab at a time (a short lock in localStorage).
 * Needs the real API (a personal key or the site's proxy); if the site has no ANTHROPIC_API_KEY it stays quiet.
 * On claude.ai (no network for the page) the schedule is off and "Review now" runs through claude.ai's Claude.
 */
import { useSyncExternalStore } from "react";
import { aiAgent, aiErr, aiFull, directBlocked, getAi } from "./claude";
import { endRun, ops, startRun } from "./aiops";
import { pilotRun, radarScan, type AgentEvent } from "./agent";

type St = { busy: boolean; kind: "" | "pilot" | "radar"; live: string; err: string; stopped: boolean; events: AgentEvent[] };
let st: St = { busy: false, kind: "", live: "", err: "", stopped: false, events: [] };
let ver = 0; const subs = new Set<() => void>();
const set = (p: Partial<St>) => { st = { ...st, ...p }; ver++; subs.forEach((f) => f()); };
export const pilotState = () => st;
export function usePilot() { useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => ver); return st; }

const LOCK = "nxp-pilot-lock";
const locked = () => { try { const t = +(localStorage.getItem(LOCK) || 0); return Date.now() - t < 5 * 60e3; } catch { return false; } };
const lock = (on: boolean) => { try { if (on) localStorage.setItem(LOCK, String(Date.now())); else localStorage.removeItem(LOCK); } catch { /* storage unavailable */ } };
let ctl: AbortController | null = null;

/** One autopilot run. trigger "manual" runs even when the schedule is off (mode then "act" unless set to suggest). */
export async function runPilot(trigger: "auto" | "manual") {
  const c = getAi();
  // Scheduled runs need the real API; on claude.ai a person starts each run ("Review now").
  if (st.busy || !(trigger === "auto" ? aiFull(c) : aiAgent(c))) return;
  const mode = c.pilot === "suggest" ? "suggest" : "act";
  const run = startRun({ trigger, mode, model: c.model });
  set({ busy: true, kind: "pilot", live: "", err: "", events: [] }); lock(true); ctl = new AbortController();
  try {
    const r = await pilotRun({ id: run.id, mode }, trigger, (e) => { if (e.type === "text") set({ live: st.live + e.delta }); else set({ events: [...st.events, e] }); }, ctl.signal);
    endRun(run, { ok: true, note: r.text.slice(0, 600) });
  } catch (e) {
    const er = aiErr(e);
    endRun(run, { ok: false, err: er.message });
    // A scheduled run that found no network inside claude.ai: not an error to show, the schedule is simply off there.
    if (trigger === "auto" && er.code === "network" && directBlocked()) set({ err: "" });
    else set({ err: er.message, stopped: er.code === "not_configured" || er.code === "auth" || er.code === "forbidden" });
  } finally { lock(false); ctl = null; set({ busy: false, kind: "" }); }
}
/** Claude searches the web for more ICP matches and adds them to the radar. */
export async function runRadarScan(focus = "") {
  const c = getAi();
  if (st.busy || !aiAgent(c)) return;
  const run = startRun({ trigger: "radar", mode: "act", model: c.model });
  set({ busy: true, kind: "radar", live: "", err: "", events: [] }); ctl = new AbortController();
  try {
    const r = await radarScan({ id: run.id, mode: "act" }, (e) => { if (e.type === "text") set({ live: st.live + e.delta }); else set({ events: [...st.events, e] }); }, ctl.signal, focus);
    endRun(run, { ok: true, note: r.text.slice(0, 600) });
  } catch (e) { const er = aiErr(e); endRun(run, { ok: false, err: er.message }); set({ err: er.message }); }
  finally { ctl = null; set({ busy: false, kind: "" }); }
}
export function stopRun() { ctl?.abort(); }

let started = false, visibleFor = 0;
/** Starts the schedule once, from App. */
export function initAutopilot() {
  if (started || typeof window === "undefined") return; started = true;
  setInterval(() => {
    if (document.hidden) { visibleFor = 0; return; }
    visibleFor += 5;
    const c = getAi();
    if (c.pilot === "off" || st.busy || st.stopped || visibleFor < 20 || !aiFull(c) || locked()) return;
    const last = ops().last || 0;
    if (Date.now() - last < Math.max(5, c.pilotEvery) * 60e3) return;
    runPilot("auto");
  }, 5000);
}
