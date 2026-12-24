import React from "react";
import { Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, getLang } from "@/lib/i18n";
import { toast } from "@/lib/store";
import { DICT_LANGS, browserRecognizer, createDictation, dictLang, setDictLang, type DictError, type Phase } from "@/lib/dictation";
import { record } from "@/lib/audit";
import { fmtT } from "./Listen";

const errTxt = (e: DictError) => ({
  unsupported: T("Este navegador não tem ditado. Use o microfone do teclado.", "This browser has no dictation. Use your keyboard’s microphone.", "此浏览器不支持听写，请使用键盘自带的麦克风。"),
  blocked: T("O microfone foi bloqueado. Permita o microfone para este site ou use o do teclado.", "The microphone was blocked. Allow it for this site or use your keyboard’s microphone.", "麦克风被阻止。请允许本网站使用麦克风，或使用键盘自带的麦克风。"),
  nomic: T("Nenhum microfone encontrado.", "No microphone found.", "未找到麦克风。"),
  network: T("O serviço de voz do navegador não respondeu. Verifique a internet e tente de novo.", "The browser’s speech service did not respond. Check the connection and try again.", "浏览器语音服务没有响应，请检查网络后重试。"),
  language: T("Este navegador não reconhece fala neste idioma.", "This browser cannot recognize speech in this language.", "此浏览器无法识别该语言的语音。"),
  full: T("O texto chegou ao limite do campo.", "The text reached the field’s limit.", "文字已达到输入上限。"),
  other: T("O ditado parou. Tente de novo.", "Dictation stopped. Try again.", "听写已停止，请重试。"),
}[e]);

export interface Dictation { phase: Phase; toggle: () => void; lang: string; setLang: (l: string) => void; typed: (t: string) => void }
/** Dictation for one text field. Pass typed text through `typed`; any other change of the text (sent, cleared, template) ends it. */
export function useDictation({ value, onText, lang: fixed, disabled, max }: { value: string; onText: (t: string) => void; lang?: string; disabled?: boolean; max?: number }): Dictation {
  const [phase, setPhase] = React.useState<Phase>("idle"), [own, setOwn] = React.useState(() => dictLang(getLang()));
  const lang = fixed || own, text = React.useRef(value), out = React.useRef(onText);
  const [d] = React.useState(() => createDictation({
    Rec: browserRecognizer, get: () => text.current, set: (t) => { text.current = t; out.current(t); },
    // Dictated text fires no typing event: the audit trail gets it when the microphone stops.
    onPhase: (p) => { setPhase(p); if (p === "idle" && text.current) record("field", "Texto ditado", text.current); }, onError: (e) => toast(errTxt(e), true), max,
  }));
  React.useEffect(() => { out.current = onText; });
  // Layout effect: compares in the same commit, before another speech event can move the text on.
  React.useLayoutEffect(() => { if (value !== text.current) { text.current = value; d.cancel(); } }, [value, d]);
  React.useEffect(() => { if (disabled) d.cancel(); }, [disabled, d]);
  React.useEffect(() => () => d.cancel(), [d]);
  return {
    phase, lang,
    toggle: () => { if (phase === "idle") d.start(fixed || dictLang(getLang())); else d.stop(); },
    setLang: (l) => { setDictLang(l); setOwn(l); if (phase !== "idle") d.start(l); },
    typed: (t) => { text.current = t; onText(t); },
  };
}

/** Shown under a field while it listens: state, real elapsed time and, unless the page sets it, the language. */
export function DictationPanel({ d, pickLang = true, className }: { d: Dictation; pickLang?: boolean; className?: string }) {
  const on = d.phase === "on", [s, setS] = React.useState(0);
  React.useEffect(() => { setS(0); if (!on) return; const t0 = Date.now(), t = window.setInterval(() => setS(Math.floor((Date.now() - t0) / 1000)), 250); return () => clearInterval(t); }, [on, d.lang]);
  if (d.phase === "idle") return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg bg-sunk px-3 py-1.5 text-[12.5px] text-ink2", className)} data-testid="dictation">
      {/* affectUI VoiceCapture goes here once installed: {on && <VoiceCapture start={0} />} */}
      <span className={cn("h-2 w-2 flex-none rounded-full", on ? "animate-pulse bg-hot-fill motion-reduce:animate-none" : "bg-line2")} aria-hidden="true" />
      <span role="status">{on ? T("Ouvindo", "Listening", "正在聆听") : T("Aguardando o microfone…", "Waiting for the microphone…", "正在等待麦克风…")}</span>
      {on && <span className="fig" aria-hidden="true">{fmtT(s)}</span>}
      {pickLang && <select value={d.lang} onChange={(e) => d.setLang(e.target.value)} aria-label={T("Idioma do ditado", "Dictation language", "语音输入语言")} className="ml-auto h-7 rounded-md border border-line2 bg-panel px-1.5 text-[12px] text-ink">{DICT_LANGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}
    </div>
  );
}

/** A textarea with a microphone button inside it. */
export function DictArea({ value, onText, className, wrap, disabled, maxLength, panelTop, ...p }: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> & { value: string; onText: (t: string) => void; wrap?: string; panelTop?: boolean }) {
  const d = useDictation({ value, onText, disabled, max: maxLength }), live = d.phase !== "idle";
  const panel = <DictationPanel d={d} className={panelTop ? "mb-1.5" : "mt-1.5"} />;
  return (
    <div className={cn("min-w-0", wrap)}>
      {panelTop && panel}
      <div className="relative flex">
        <textarea {...p} value={value} disabled={disabled} maxLength={maxLength} onChange={(e) => d.typed(e.target.value)} className={cn(className, "w-full pr-11", live && "border-hot-fill")} />
        <button type="button" onClick={d.toggle} disabled={disabled} aria-pressed={live} data-testid="dictate"
          aria-label={live ? T("Parar o ditado", "Stop dictation", "停止听写") : T("Ditar", "Dictate", "语音输入")}
          title={live ? T("Parar o ditado", "Stop dictation", "停止听写") : T("Ditar. O navegador pode enviar o áudio ao serviço de voz dele.", "Dictate. Your browser may send the audio to its speech service.", "语音输入。浏览器可能会将音频发送至其语音服务。")}
          className={cn("absolute bottom-1 right-1 grid h-8 w-8 place-items-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-40", live ? "bg-hot-soft text-hot" : "text-ink3 hover:bg-sunk hover:text-ink")}>
          {live ? <Square className="h-3 w-3 fill-current" /> : <Mic className="h-4 w-4" />}
        </button>
      </div>
      {!panelTop && panel}
    </div>
  );
}
