import React from "react";
import { createPortal } from "react-dom";
import { Captions, ListMusic, Pause, Play, SkipBack, SkipForward, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, getLang } from "@/lib/i18n";
import { narr } from "@/lib/narration";
import { AUDIO } from "@/lib/audioIndex";

/**
 * Section narration. Every "Listen" button plays the recorded voice-over for its section
 * (xAI Text to Speech, voice "lumen", served next to the page as audio/<key>.<lang>.mp3, listed with
 * its length in lib/audioIndex.ts). A key without a recording falls back to the Claude voice on
 * claude.ai ("tts" capability), else the device's own voices. No API key is involved.
 *
 * While a narration plays, a player bar at the bottom of the screen shows the section, progress,
 * time, speed, and subtitles: the exact narration text, sentence by sentence, in time with the voice.
 *
 * "Listen to the whole page" plays every Listen button of the page in reading order, scrolling to each
 * section as it starts; on a page with a module menu it then opens the next module and goes on.
 * The player bar shows the position and steps back or forward.
 */
type Tts = { speak: (t: string, o?: Record<string, unknown>) => Promise<void>; stop: () => void; pause: () => void; resume: () => void; onState: (f: (s: { state: string }) => void) => void };
let tts: Tts | null = null;
try {
  const w = window as unknown as { claude?: { use: (n: string) => Promise<unknown> } };
  if (w.claude?.use) w.claude.use("tts").then((x) => { if (x && typeof (x as Tts).speak === "function") tts = x as Tts; }).catch(() => {});
} catch { /* not on claude.ai */ }

const LANG = () => ({ pt: "pt-BR", en: "en-US", zh: "zh-CN" } as Record<string, string>)[getLang()] || "en-US";
const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);
function pickVoice(lang: string) {
  const vs = synth()?.getVoices() || [], base = lang.slice(0, 2);
  return vs.find((v) => v.lang === lang && /natural|premium|enhanced|google/i.test(v.name)) || vs.find((v) => v.lang === lang) || vs.find((v) => v.lang.replace("_", "-").startsWith(base)) || null;
}
export const canListen = () => true;
/** Length in seconds of the recording for this key in the panel's language, if there is one. */
export const recLen = (k: string) => AUDIO[k + "." + getLang()] || 0;
export const fmtT = (s: number) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

// ---------- preferences (this browser) ----------
const pref = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const setPref = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
const RATES = [1, 1.25, 1.5, 0.75];
const SIZES = ["m", "l", "s"] as const;
type Size = (typeof SIZES)[number];

// ---------- subtitles: the narration split into short lines, timed by length ----------
/** Split into sentences, then halve any line too long to read at a glance, at the punctuation nearest its middle. */
export function capLines(text: string): string[] {
  const out: string[] = [];
  const cut = (s: string) => {
    s = s.trim(); if (!s) return;
    if (s.length <= 150) { out.push(s); return; }
    const mid = s.length / 2; let best = -1;
    for (let i = 0; i < s.length; i++) if (/[;:,，；：、]/.test(s[i]) && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    if (best < 20 || best > s.length - 20) { out.push(s); return; }
    cut(s.slice(0, best + 1)); cut(s.slice(best + 1));
  };
  (text.match(/[^.!?。！？]+[.!?。！？]*/g) || [text]).forEach(cut);
  return out.length ? out : [text];
}
/** Cumulative end point of each line as a share of the whole (a short pause counted after each). */
const ends = (lines: string[]) => { const w = lines.map((l) => l.length + 8), tot = w.reduce((a, b) => a + b, 0); let a = 0; return w.map((x) => (a += x) / tot); };
const idxAt = (e: number[], f: number) => { const i = e.findIndex((x) => f < x); return i < 0 ? e.length - 1 : i; };
/** Spoken characters per second at normal speed, to time subtitles when there is no recording. */
const cps = () => (getLang() === "zh" ? 5 : getLang() === "en" ? 17 : 15.5);

// ---------- the one narration playing now ----------
export interface Now { id: string; k: string; title: string; state: "playing" | "paused"; lines: string[]; idx: number; t: number; dur: number; src: "file" | "claude" | "device"; pos: [number, number] | null; mod: [number, number] | null; modNext: boolean; auto: boolean }
let now: Now | null = null;
let player: HTMLAudioElement | null = null, timer = 0, lastTick = 0, ownerStop: (() => void) | null = null;
const failed = new Set<string>();
const subs = new Set<() => void>();
const emit = () => { if (typeof document !== "undefined") { if (now) document.body.dataset.np = "1"; else delete document.body.dataset.np; } subs.forEach((f) => f()); };
const set = (p: Partial<Now>) => { if (now) { now = { ...now, ...p }; emit(); } };
function useNow() { const [, f] = React.useState(0); React.useEffect(() => { const g = () => f((x) => x + 1); subs.add(g); return () => { subs.delete(g); }; }, []); return now; }
let rate = +pref("nxp-rate", "1") || 1;

function clearTimer() { if (timer) { clearInterval(timer); timer = 0; } }
/** Estimated clock for voices that report no position: advances t while playing. */
function startClock() {
  clearTimer(); lastTick = performance.now();
  timer = window.setInterval(() => {
    if (!now || now.state !== "playing") { lastTick = performance.now(); return; }
    const t2 = performance.now(), t = Math.min(now.dur, now.t + ((t2 - lastTick) / 1000) * rate); lastTick = t2;
    set({ t, idx: now.src === "device" ? now.idx : idxAt(ends(now.lines), t / (now.dur || 1)) });
  }, 200);
}
// ---------- whole page: every Listen button, one after another ----------
const starters = new Map<string, () => void>();
let auto = false;
/** The Listen buttons of the page, in reading order. */
function onPage(): HTMLElement[] {
  if (typeof document === "undefined") return [];
  const root = document.querySelector("main") || document.body;
  return Array.from(root.querySelectorAll<HTMLElement>("[data-lid]")).filter((e) => e.getClientRects().length > 0);
}
function playEl(el: HTMLElement | undefined) {
  const f = el && starters.get(el.dataset.lid || "");
  if (!el || !f) return false;
  el.scrollIntoView({ block: "center", behavior: "smooth" });
  f(); return true;
}
/** The page's module menu (FX Intel, USDT Wallet, Console…) and the module open now. */
function subMenu() {
  const nav = typeof document === "undefined" ? null : document.querySelector<HTMLElement>('main nav[aria-label="Sub-menu"]');
  const btns = nav ? Array.from(nav.querySelectorAll<HTMLElement>("button")) : [];
  return { nav, btns, i: btns.findIndex((b) => b.getAttribute("aria-current") === "page") };
}
let navTok = 0;
/** Opens the next module and plays its first section once it is on screen. */
function nextModule(): boolean {
  const { btns, i } = subMenu(), nxt = i >= 0 ? btns[i + 1] : undefined;
  if (!nxt) return false;
  const old = new Set(onPage().map((e) => e.dataset.k)), tok = ++navTok;
  nxt.click(); nxt.scrollIntoView({ block: "nearest", inline: "center" });
  let tries = 0;
  const wait = () => {
    if (tok !== navTok) return;
    const nav = subMenu().nav;
    const el = nav && onPage().find((e) => !old.has(e.dataset.k) && !!(nav.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING));
    if (el && playEl(el)) return;
    if (++tries < 50) window.setTimeout(wait, 100); else if (auto) { auto = false; emit(); }
  };
  window.setTimeout(wait, 120);
  return true;
}
/** Plays the section before or after the one playing now; after the last one, the next module. */
export function stepNarr(d: 1 | -1) {
  if (!now) return;
  const list = onPage(), i = list.findIndex((e) => e.dataset.lid === now!.id);
  if (i >= 0 && playEl(list[i + d])) return;
  if (d === 1 && now.modNext) { stopNarr(); nextModule(); }
}
/** Starts at the first section of the page and goes on to the next one each time a narration ends. */
export function playPage() { auto = true; if (!playEl(onPage()[0])) auto = false; }
/** A narration reached its end: in whole-page mode the next section follows. */
function finish(id: string) {
  if (now?.id !== id) return;
  const list = auto ? onPage() : [], i = list.findIndex((e) => e.dataset.lid === id);
  stopNarr();
  if (auto && !(i >= 0 && playEl(list[i + 1])) && !nextModule()) { auto = false; emit(); }
}
/** Stop pressed by the visitor: also leaves whole-page mode. */
export function stopAll() { auto = false; navTok++; stopNarr(); }

export function stopNarr() {
  clearTimer();
  if (player) { player.onended = player.ontimeupdate = player.onerror = null; player.pause(); player = null; }
  try { tts?.stop(); } catch { /* ignore */ }
  synth()?.cancel();
  const f = ownerStop; ownerStop = null; now = null; emit(); f?.();
}
export function pauseNarr() {
  if (!now) return;
  if (player) player.pause(); else { try { tts?.pause(); } catch { /* ignore */ } synth()?.pause(); }
  set({ state: "paused" });
}
export function resumeNarr() {
  if (!now) return;
  if (player) player.play().catch(() => {}); else { try { tts?.resume(); } catch { /* ignore */ } synth()?.resume(); lastTick = performance.now(); }
  set({ state: "playing" });
}
export function seekNarr(frac: number) { if (player && now && isFinite(player.duration)) { player.currentTime = Math.max(0, Math.min(1, frac)) * player.duration; set({ t: player.currentTime, idx: idxAt(ends(now.lines), frac) }); } }
/** Seeking needs a host that serves byte ranges (GitHub Pages and claude.ai do); without it the bar only shows progress. */
const canSeekNow = () => !!player && player.seekable.length > 0 && player.seekable.end(0) > 1;
export function setRate(r: number) { rate = r; setPref("nxp-rate", String(r)); if (player) player.playbackRate = r; emit(); }

function playFile(url: string): Promise<boolean> {
  if (failed.has(url)) return Promise.resolve(false);
  return new Promise((res) => {
    const a = new Audio(url); player = a; let started = false;
    a.playbackRate = rate;
    a.onloadedmetadata = () => { if (now && isFinite(a.duration)) set({ dur: a.duration }); };
    a.ontimeupdate = () => { if (now && player === a) set({ t: a.currentTime, idx: idxAt(ends(now.lines), a.currentTime / (a.duration || now.dur || 1)) }); };
    a.onended = () => { if (player === a && now) finish(now.id); };
    a.onerror = () => { if (!started) { failed.add(url); if (player === a) player = null; res(false); } };
    a.play().then(() => { started = true; res(true); }).catch((e: unknown) => {
      // Only a file the browser cannot play counts as missing; an interrupted or blocked play does not.
      if ((e as { name?: string })?.name === "NotSupportedError") failed.add(url);
      if (player === a) player = null; res(false);
    });
  });
}

async function startNarr(k: string, id: string, title: string, onStop: () => void) {
  stopNarr();
  const text = TA(narr(k)!), lang = LANG(), lines = capLines(text);
  const est = text.length / cps();
  ownerStop = onStop;
  const list = onPage(), at = list.findIndex((e) => e.dataset.lid === id), sm = subMenu();
  now = { id, k, title, state: "playing", lines, idx: 0, t: 0, dur: recLen(k) || est, src: "file", pos: at >= 0 ? [at + 1, list.length] : null,
    mod: sm.i >= 0 ? [sm.i + 1, sm.btns.length] : null, modNext: sm.i >= 0 && sm.i < sm.btns.length - 1, auto }; emit();
  if (recLen(k) && await playFile("audio/" + k + "." + getLang() + ".mp3")) return;
  if (now?.id !== id) return;
  now = { ...now, dur: est, t: 0 }; emit();
  if (tts) {
    set({ src: "claude" }); startClock();
    try { await tts.speak(text, { language: lang === "en-US" ? "en" : lang === "pt-BR" ? "pt-BR" : "zh", rate }); finish(id); return; }
    catch { if (now?.id !== id) return; /* fall back to the device voice */ }
  }
  const s = synth(); if (!s) { stopNarr(); return; }
  set({ src: "device" }); startClock(); s.cancel();
  const v = pickVoice(lang), e = ends(lines);
  lines.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p); u.lang = lang; if (v) u.voice = v; u.rate = rate;
    u.onstart = () => { if (now?.id === id) set({ idx: i, t: (i ? e[i - 1] : 0) * (now.dur || 1) }); };
    if (i === lines.length - 1) u.onend = () => finish(id);
    s.speak(u);
  });
}

/** Heading text of the section a button sits in, for the player bar. */
function titleNear(el: HTMLElement | null) {
  const h = el?.closest("h1,h2,h3") || el?.parentElement?.querySelector("h1,h2,h3");
  if (!h) return "";
  const c = h.cloneNode(true) as HTMLElement; c.querySelectorAll("[data-listen]").forEach((x) => x.remove());
  return (c.textContent || "").trim();
}

/** The "Listen" button of a section. */
export function Listen({ k, className, label }: { k: string; className?: string; label?: string }) {
  const id = React.useId(), ref = React.useRef<HTMLSpanElement>(null), n = useNow();
  React.useEffect(() => () => { if (now?.id === id) stopAll(); }, [id]);
  const start = () => { void startNarr(k, id, label || titleNear(ref.current) || T("Explicação", "Explanation", "说明"), () => {}); };
  React.useEffect(() => { starters.set(id, start); return () => { starters.delete(id); }; });
  if (!narr(k) || !canListen()) return null;
  const len = recLen(k);
  const play = () => { auto = false; navTok++; start(); };
  return (
    <span ref={ref} data-listen="" data-lid={id} data-k={k} className={cn("inline-flex flex-none items-center rounded-full border align-middle text-[13px] font-semibold leading-none transition", n?.id === id ? "border-[color:var(--brand)] bg-brand-soft text-ink shadow-[0_0_0_3px_var(--brand-soft)]" : "border-[color:var(--brand)] bg-brand-soft text-ink hover:bg-[color:var(--brand)] hover:text-[#0b0b0b]", className)}>
      {!(n && n.id === id)
        ? <button type="button" onClick={play} className="inline-flex h-9 items-center gap-2 rounded-full pl-1 pr-3.5" aria-label={T("Ouvir explicação desta seção", "Listen to this section's explanation", "收听本节说明") + (len ? " (" + fmtT(len) + ")" : "")} title={T("Ouvir explicação, com legendas", "Listen to the explanation, with subtitles", "收听说明（含字幕）")}>
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[color:var(--brand)] text-[#0b0b0b]"><Play className="ml-[1px] h-3.5 w-3.5 fill-current" /></span>
            {T("Ouvir", "Listen", "收听")}{len > 0 && <span className="fig font-medium text-ink3">{fmtT(len)}</span>}
          </button>
        : <>
            <button type="button" onClick={n.state === "playing" ? pauseNarr : resumeNarr} className="grid h-9 w-9 place-items-center rounded-full" aria-label={n.state === "playing" ? T("Pausar", "Pause", "暂停") : T("Continuar", "Resume", "继续")}>
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[color:var(--brand)] text-[#0b0b0b]">{n.state === "playing" ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="ml-[1px] h-3.5 w-3.5 fill-current" />}</span>
            </button>
            <span className="flex h-3.5 items-end gap-[2px] px-0.5" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} className={cn("w-[3px] rounded-full bg-ink", n.state === "playing" ? "animate-eq" : "h-1")} style={{ animationDelay: i * 0.12 + "s" }} />)}</span>
            <span className="fig px-1.5 text-[12.5px] font-medium text-ink2" aria-hidden="true">{fmtT(n.t)}</span>
            <button type="button" onClick={stopAll} className="mr-0.5 grid h-8 w-8 place-items-center rounded-full hover:bg-panel" aria-label={T("Parar", "Stop", "停止")}><Square className="h-3 w-3 fill-current" /></button>
          </>}
    </span>
  );
}

/** "Listen to the whole page": every section's narration in reading order. */
export function ListenPage({ className }: { className?: string }) {
  const n = useNow(), on = !!n?.auto;
  return (
    <button type="button" onClick={() => (on ? stopAll() : playPage())} aria-pressed={on} data-testid="listen-page"
      className={cn("inline-flex h-9 flex-none items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold leading-none transition", on ? "border-ink bg-ink text-panel" : "border-line2 bg-panel text-ink hover:border-ink", className)}
      title={T("Ouvir todas as seções desta página, uma após a outra, com legendas", "Hear every section of this page, one after another, with subtitles", "依次收听本页所有章节（含字幕）")}>
      {on ? <Square className="h-3 w-3 fill-current" /> : <ListMusic className="h-4 w-4" />}
      {on ? T("Parar a página", "Stop the page", "停止整页") : T("Ouvir a página toda", "Listen to the whole page", "收听整页")}
    </button>
  );
}

/** The player bar with subtitles, shown at the bottom of the screen while a narration plays. Rendered once, in App. */
export function NowPlaying() {
  const n = useNow();
  const [cc, setCc] = React.useState(() => pref("nxp-cc", "1") === "1");
  const [size, setSize] = React.useState<Size>(() => (SIZES as readonly string[]).includes(pref("nxp-cc-size", "m")) ? pref("nxp-cc-size", "m") as Size : "m");
  if (!n || typeof document === "undefined") return null;
  const frac = n.dur ? Math.min(1, n.t / n.dur) : 0, canSeek = n.src === "file" && canSeekNow();
  const capCls = size === "l" ? "text-[clamp(19px,2.6vw,25px)]" : size === "s" ? "text-[14.5px]" : "text-[clamp(16px,2vw,19.5px)]";
  const toggleCc = () => { setCc(!cc); setPref("nxp-cc", cc ? "0" : "1"); };
  const nextSize = () => { const s = SIZES[(SIZES.indexOf(size) + 1) % SIZES.length]; setSize(s); setPref("nxp-cc-size", s); };
  const btn = "grid h-9 min-w-9 place-items-center rounded-lg px-1.5 text-[12.5px] font-semibold text-white/85 hover:bg-white/10 hover:text-white";
  const many = (!!n.pos && n.pos[1] > 1) || n.modNext, hasPrev = !!n.pos && n.pos[0] > 1, hasNext = (!!n.pos && n.pos[0] < n.pos[1]) || n.modNext;
  return createPortal(
    <div className="fixed inset-x-0 bottom-0 z-[350] flex justify-center px-2 pb-[max(8px,env(safe-area-inset-bottom))] md:pl-[240px] lg:pl-[260px]" data-testid="np-dock">
      <div role="region" aria-label={T("Narração", "Narration", "语音讲解")} className="w-full max-w-[780px] animate-rise overflow-hidden rounded-2xl bg-[#111110]/95 text-white shadow-[0_12px_40px_rgba(0,0,0,.35)] ring-1 ring-white/10 backdrop-blur">
        {cc && (
          <div className="px-4 pb-1 pt-3 sm:px-5 sm:pt-3.5" data-testid="np-cap">
            <p className={cn("min-h-[2.6em] font-medium leading-snug [text-wrap:pretty]", capCls)} lang={LANG()}>{n.lines[n.idx]}</p>
          </div>
        )}
        <div className="flex items-center gap-1.5 px-2 py-2 sm:gap-2 sm:px-3">
          <button type="button" onClick={n.state === "playing" ? pauseNarr : resumeNarr} className="grid h-10 w-10 flex-none place-items-center rounded-full bg-[color:var(--brand)] text-[#0b0b0b]" aria-label={n.state === "playing" ? T("Pausar", "Pause", "暂停") : T("Continuar", "Resume", "继续")} data-testid="np-play">
            {n.state === "playing" ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-[2px] h-4 w-4 fill-current" />}
          </button>
          <div className="min-w-0 flex-1 px-1">
            <div className="truncate text-[12.5px] text-white/75" data-testid="np-title">{n.auto && (n.mod || n.pos) && <b className="mr-1.5 font-semibold text-[color:var(--brand)]" data-testid="np-pos">{T("Página toda", "Whole page", "整页")} {n.mod ? T("· módulo ", "· module ", "· 模块 ") + n.mod[0] + "/" + n.mod[1] : n.pos![0] + "/" + n.pos![1]}</b>}{n.title}</div>
            <div className={cn("group relative mt-1.5 h-4", canSeek && "cursor-pointer")} role={canSeek ? "slider" : undefined} aria-label={T("Posição", "Position", "进度")} aria-valuemin={0} aria-valuemax={Math.round(n.dur)} aria-valuenow={Math.round(n.t)} tabIndex={canSeek ? 0 : -1}
              onClick={(e) => { if (!canSeek) return; const r = e.currentTarget.getBoundingClientRect(); seekNarr((e.clientX - r.left) / r.width); }}
              onKeyDown={(e) => { if (!canSeek || !n.dur) return; if (e.key === "ArrowRight") seekNarr((n.t + 5) / n.dur); if (e.key === "ArrowLeft") seekNarr((n.t - 5) / n.dur); }}>
              <span className="absolute inset-x-0 top-1.5 h-1 rounded-full bg-white/20" />
              <span className="absolute left-0 top-1.5 h-1 rounded-full bg-[color:var(--brand)]" style={{ width: frac * 100 + "%" }} />
            </div>
          </div>
          <span className="fig hidden flex-none text-[12.5px] text-white/75 sm:block" data-testid="np-time">{fmtT(n.t)} / {fmtT(n.dur)}</span>
          {many && <button type="button" onClick={() => stepNarr(-1)} disabled={!hasPrev} className={cn(btn, "hidden disabled:opacity-35 sm:grid")} aria-label={T("Seção anterior", "Previous section", "上一节")} title={T("Seção anterior", "Previous section", "上一节")} data-testid="np-prev"><SkipBack className="h-[17px] w-[17px] fill-current" /></button>}
          {many && <button type="button" onClick={() => stepNarr(1)} disabled={!hasNext} className={cn(btn, "disabled:opacity-35")} aria-label={T("Próxima seção", "Next section", "下一节")} title={T("Próxima seção", "Next section", "下一节")} data-testid="np-next"><SkipForward className="h-[17px] w-[17px] fill-current" /></button>}
          <button type="button" onClick={() => setRate(RATES[(RATES.indexOf(rate) + 1) % RATES.length] || 1)} className={btn} aria-label={T("Velocidade", "Speed", "语速") + " " + rate + "×"} title={T("Velocidade", "Speed", "语速")} data-testid="np-rate">{rate}×</button>
          <button type="button" onClick={toggleCc} aria-pressed={cc} className={cn(btn, cc && "bg-white/15 text-white")} aria-label={T("Legendas", "Subtitles", "字幕")} title={T("Legendas", "Subtitles", "字幕")} data-testid="np-cc"><Captions className="h-[18px] w-[18px]" /></button>
          {cc && <button type="button" onClick={nextSize} className={btn} aria-label={T("Tamanho da legenda", "Subtitle size", "字幕大小")} title={T("Tamanho da legenda", "Subtitle size", "字幕大小")} data-testid="np-size"><span className={cn("font-bold", size === "l" ? "text-[16px]" : size === "s" ? "text-[11px]" : "text-[13.5px]")}>Aa</span></button>}
          <button type="button" onClick={stopAll} className={btn} aria-label={T("Fechar", "Close", "关闭")} data-testid="np-close"><X className="h-[18px] w-[18px]" /></button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
