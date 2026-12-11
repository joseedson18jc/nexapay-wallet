import React from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, getLang } from "@/lib/i18n";
import { narr } from "@/lib/narration";

/**
 * Small audio player that reads a section's explanation aloud in the panel's language.
 * On claude.ai it uses the platform's Claude voice ("tts" capability); elsewhere, the device's own voices.
 * No API key is involved.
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

/** Recorded voice-overs (xAI Text to Speech) served next to the page as audio/<name>.<lang>.mp3.
 *  Sections whose recording was published under another name point to it here. */
const ALIAS: Record<string, string> = {
  "p-console": "console", "p-buyer": "pay", "p-phases": "phases", "p-case": "title",
  "c-problem": "problem", "c-how": "how-it-works", "o-who": "how-it-works",
  "m-fx": "pricing", "m-pool": "revenue-pool", "ph-roadmap": "roadmap",
  "t-welcome": "tour-welcome", "t-overview": "tour-start", "t-pay": "tour-buyer", "t-console": "tour-console", "t-risk": "tour-risk", "t-case": "tour-case", "t-phases": "tour-phases",
};
let player: HTMLAudioElement | null = null;
const missing = new Set<string>();
function playFile(url: string, onEnd: () => void): Promise<boolean> {
  if (missing.has(url)) return Promise.resolve(false);
  return new Promise((res) => {
    player?.pause(); const a = new Audio(url); player = a; let started = false;
    a.onended = onEnd; a.onerror = () => { if (!started) { missing.add(url); res(false); } };
    a.play().then(() => { started = true; res(true); }).catch(() => { missing.add(url); res(false); });
  });
}

let current: { id: string; stop: () => void } | null = null;
const listeners = new Set<() => void>();
const ping = () => listeners.forEach((f) => f());

export function Listen({ k, className }: { k: string; className?: string }) {
  const id = React.useId();
  const [st, setSt] = React.useState<"idle" | "playing" | "paused">("idle"), [, force] = React.useState(0);
  React.useEffect(() => { const f = () => force((x) => x + 1); listeners.add(f); return () => { listeners.delete(f); if (current?.id === id) current.stop(); }; }, [id]);
  if (!narr(k) || !canListen()) return null;
  const mine = current?.id === id, state = mine ? st : "idle";
  const stop = () => { player?.pause(); player = null; try { tts?.stop(); } catch { /* ignore */ } synth()?.cancel(); setSt("idle"); if (current?.id === id) current = null; ping(); };
  const play = async () => {
    if (current && current.id !== id) current.stop();
    const text = TA(narr(k)!), lang = LANG();
    current = { id, stop }; setSt("playing"); ping();
    const end = () => { if (current?.id === id) stop(); };
    if (await playFile("audio/" + (ALIAS[k] || k) + "." + getLang() + ".mp3", end)) return;
    if (current?.id !== id) return;
    if (tts) {
      try { await tts.speak(text, { language: lang === "en-US" ? "en" : lang === "pt-BR" ? "pt-BR" : "zh", rate: 1 }); if (current?.id === id) stop(); return; }
      catch { /* fall back to the device voice */ }
    }
    const s = synth(); if (!s) { stop(); return; }
    s.cancel();
    const parts = text.match(/[^.!?。！？]+[.!?。！？]*/g) || [text], v = pickVoice(lang);
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p.trim()); u.lang = lang; if (v) u.voice = v; u.rate = 1;
      if (i === parts.length - 1) u.onend = () => { if (current?.id === id) stop(); };
      s.speak(u);
    });
  };
  const pause = () => { if (player) { player.pause(); setSt("paused"); return; } if (tts) { try { tts.pause(); } catch { /* ignore */ } } synth()?.pause(); setSt("paused"); };
  const resume = () => { if (player) { player.play().catch(() => {}); setSt("playing"); return; } if (tts) { try { tts.resume(); } catch { /* ignore */ } } synth()?.resume(); setSt("playing"); };
  return (
    <span className={cn("inline-flex flex-none items-center gap-0.5 rounded-full border align-middle text-[12px] font-semibold transition", state === "idle" ? "border-line2 bg-panel text-ink2 hover:border-ink hover:text-ink" : "border-transparent bg-s1-soft text-s1", className)}>
      {state === "idle"
        ? <button type="button" onClick={play} className="inline-flex h-7 items-center gap-1.5 px-2.5" aria-label={T("Ouvir explicação desta seção", "Listen to this section's explanation", "收听本节说明")} title={T("Ouvir explicação", "Listen to the explanation", "收听说明")}><Volume2 className="h-3.5 w-3.5" />{T("Ouvir", "Listen", "收听")}</button>
        : <>
            <button type="button" onClick={state === "playing" ? pause : resume} className="grid h-7 w-7 place-items-center rounded-full hover:bg-panel" aria-label={state === "playing" ? T("Pausar", "Pause", "暂停") : T("Continuar", "Resume", "继续")}>{state === "playing" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}</button>
            <span className="flex h-3 items-end gap-[2px] px-0.5" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} className={cn("w-[3px] rounded-full bg-s1", state === "playing" ? "animate-eq" : "h-1")} style={{ animationDelay: i * 0.12 + "s" }} />)}</span>
            <button type="button" onClick={stop} className="grid h-7 w-7 place-items-center rounded-full hover:bg-panel" aria-label={T("Parar", "Stop", "停止")}><Square className="h-3 w-3" /></button>
          </>}
    </span>
  );
}
