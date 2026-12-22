/**
 * Dictation into a text field with the browser's own speech recognition (no key and no server of ours; Chrome and
 * Safari may send the audio to their speech service). One field listens at a time: starting one ends the other.
 *
 * Words appear in the field while the person speaks and are corrected in place until the browser settles them, so
 * what is on screen is always what gets sent. Typing during dictation is kept: the phrase being spoken is left as
 * the person edited it, and the next phrase goes on after it.
 */
export type Results = ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
export interface Recognizer {
  lang: string; continuous: boolean; interimResults: boolean;
  start: () => void; stop: () => void; abort?: () => void;
  onstart: (() => void) | null; onend: (() => void) | null;
  onresult: ((e: { results: Results }) => void) | null; onerror: ((e: { error: string }) => void) | null;
}
export type Phase = "idle" | "starting" | "on";
export type DictError = "unsupported" | "blocked" | "nomic" | "network" | "language" | "full" | "other";

export const DICT_LANGS = [["pt-BR", "Português"], ["en-US", "English"], ["zh-CN", "中文"]] as const;
const LKEY = "nxp-dict-lang";
/** The dictation language last chosen in this browser, else the panel's language. */
export function dictLang(ui: string): string {
  try { const s = localStorage.getItem(LKEY); if (DICT_LANGS.some(([k]) => k === s)) return s!; } catch { /* storage unavailable */ }
  return DICT_LANGS.find(([k]) => k.startsWith(ui))?.[0] || "en-US";
}
export function setDictLang(l: string) { try { localStorage.setItem(LKEY, l); } catch { /* storage unavailable */ } }

export function browserRecognizer(): (new () => Recognizer) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

const gap = (before: string, lang: string) => (!before || /\s$/.test(before) || lang.startsWith("zh") ? "" : " ");
/** The phrases from index `from` on as one text. Android repeats a phrase as it grows; only its longest form is kept. */
export function spoken(results: Results, from: number, lang: string): string {
  const parts: string[] = [];
  for (let i = from; i < results.length; i++) {
    const s = results[i][0].transcript.trim(); if (!s) continue;
    const last = parts[parts.length - 1];
    if (last && s.toLowerCase().startsWith(last.toLowerCase())) parts[parts.length - 1] = s; else parts.push(s);
  }
  return parts.reduce((a, s) => a + gap(a, lang) + s, "");
}

const ERR: Record<string, DictError> = { "not-allowed": "blocked", "service-not-allowed": "blocked", "audio-capture": "nomic", network: "network", "language-not-supported": "language" };
let active: { cancel: () => void } | null = null;

export interface DictOpts { Rec: () => (new () => Recognizer) | null; get: () => string; set: (t: string) => void; onPhase: (p: Phase) => void; onError: (e: DictError) => void; max?: number }
export function createDictation(o: DictOpts) {
  let r: Recognizer | null = null, stopping = false;
  const me = {
    start(lang: string) {
      active?.cancel();
      const C = o.Rec(); if (!C) { o.onError("unsupported"); return; }
      const c = new C(); r = c; active = me; stopping = false;
      let from = 0, tail = "";
      c.lang = lang; c.continuous = true; c.interimResults = true;
      c.onstart = () => { if (r === c) o.onPhase("on"); };
      c.onresult = (e) => {
        if (r !== c) return;
        const now = o.get();
        if (tail && !now.endsWith(tail)) { from = e.results.length; tail = ""; return; } // edited by hand: keep it
        const base = tail ? now.slice(0, -tail.length) : now, said = spoken(e.results, from, lang);
        // The space before the speech belongs to the tail, so a withdrawn guess leaves the field as it was.
        const next = said ? gap(base, lang) + said : "";
        if (next === tail) return;
        if (o.max && base.length + next.length > o.max) { o.set((base + next).slice(0, o.max)); me.cancel(); o.onError("full"); return; }
        tail = next; o.set(base + next);
      };
      // "no-speech" and "aborted" just end the dictation; there is nothing for the person to fix.
      c.onerror = (e) => { if (r !== c) return; me.cancel(); if (e.error !== "no-speech" && e.error !== "aborted") o.onError(ERR[e.error] || "other"); };
      c.onend = () => { if (r === c) me.cancel(); };
      o.onPhase("starting");
      try { c.start(); } catch { me.cancel(); o.onError("other"); }
    },
    /** Ends after the last words arrive. A second call ends at once. */
    stop() { if (!r) return; if (stopping) { me.cancel(); return; } stopping = true; try { r.stop(); } catch { me.cancel(); } },
    /** Ends now; anything still being recognized is dropped. */
    cancel() {
      if (active === me) active = null;
      const c = r; if (!c) return;
      r = null; c.onstart = c.onresult = c.onerror = c.onend = null;
      try { if (c.abort) c.abort(); else c.stop(); } catch { /* already ended */ }
      o.onPhase("idle");
    },
  };
  return me;
}
