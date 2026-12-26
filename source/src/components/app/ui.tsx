import React from "react";
import { Listen } from "./Listen";
import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/domain";
import { Check, Globe, Lock, Signal, Wifi, BatteryFull } from "lucide-react";
import { T, loc, safeHref, when, type L3, aiWho } from "@/lib/i18n";
import { OPS, type Note } from "@/lib/data";

type BtnV = "primary" | "outline" | "ghost" | "danger" | "brand" | "quiet";
const BV: Record<BtnV, string> = {
  primary: "bg-ink text-bg border-ink hover:opacity-90",
  outline: "bg-panel text-ink border-[color:var(--outline)] hover:bg-sunk",
  ghost: "bg-transparent text-ink2 border-transparent hover:bg-sunk hover:text-ink",
  danger: "bg-panel text-hot border-line2 hover:border-hot",
  brand: "bg-brand text-brand-ink border-brand hover:brightness-95",
  quiet: "bg-sunk text-ink2 border-transparent hover:text-ink",
};
/** External link that drops anything other than http(s), so citations stay links and scripts do not. */
export function SafeLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const u = safeHref(href);
  if (!u) return <span className={className}>{children}</span>;
  return <a href={u} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
}
export function Btn({ v = "outline", sm, className, children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { v?: BtnV; sm?: boolean }) {
  return (
    <button type="button" {...p}
      className={cn("inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40",
        sm ? "h-9 px-3.5 text-[13px]" : "h-11 px-5 text-[15px]", BV[v], className)}>
      {children}
    </button>
  );
}

const CT: Record<Tone, string> = {
  "": "border-line2 text-ink2",
  ok: "border-transparent bg-ok-soft text-ok",
  warn: "border-transparent bg-warn-soft text-warn",
  bad: "border-transparent bg-hot-soft text-hot",
  mute: "border-transparent bg-sunk text-ink3",
  info: "border-transparent bg-info-soft text-info",
};
export function Chip({ tone = "", children, className, icon = true, title }: { tone?: Tone; children: React.ReactNode; className?: string; icon?: boolean; title?: string }) {
  return (
    <span title={title} className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-[1px] text-[12px] font-medium leading-5", CT[tone], className)}>
      {icon && tone === "ok" && <Check className="h-3 w-3" strokeWidth={2.5} />}
      {icon && tone === "bad" && <span className="h-1.5 w-1.5 rounded-full bg-hot-fill" />}
      {icon && tone === "warn" && <span className="h-1.5 w-1.5 rounded-full bg-warn-fill" />}
      {icon && tone === "info" && <span className="h-1.5 w-1.5 rounded-full bg-info-fill" />}
      {children}
    </span>
  );
}
export const Demo = () => <span className="rounded-full border border-line2 px-1.5 text-[11px] font-medium text-ink3">demo</span>;

export function Panel({ className, children, id, pad = true, "data-testid": tid }: { className?: string; children: React.ReactNode; id?: string; pad?: boolean; "data-testid"?: string }) {
  return <div id={id} data-testid={tid} className={cn("rounded-[20px] border border-line bg-panel", pad && "p-4 sm:p-5", className)}>{children}</div>;
}

export function SecHead({ id, title, note, right, className, listen }: { id?: string; title: string; note?: React.ReactNode; right?: React.ReactNode; className?: string; listen?: string }) {
  return (
    <div id={id} className={cn("mb-3 mt-12 flex scroll-mt-20 flex-wrap items-end justify-between gap-x-4 gap-y-1", className)}>
      <div>
        <h2 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[22px] font-bold leading-tight">{title}{listen && <Listen k={listen} />}</h2>
        {note && <p className="mt-0.5 text-[13.5px] text-ink2">{note}</p>}
      </div>
      {right}
    </div>
  );
}

/** One line for a folded section: its narration, its note and its controls (the title is already in the summary). */
export function MoreHead({ listen, label, note, right }: { listen?: string; label?: string; note?: React.ReactNode; right?: React.ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2"><div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-x-3 gap-y-2">{listen && <Listen k={listen} label={label} />}{note && <p className="min-w-0 flex-1 basis-[240px] text-[14px] text-ink2">{note}</p>}</div>{right}</div>;
}

export function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("text-[12.5px] font-medium text-ink3", className)}>{children}</div>;
}

export function KV({ rows, className }: { rows: [React.ReactNode, React.ReactNode, boolean?][]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[13.5px]", className)}>
      {rows.map((r, i) => (
        <React.Fragment key={i}>
          <dt className={cn("text-ink3", r[2] && "border-t border-line2 pt-2 font-medium text-ink")}>{r[0]}</dt>
          <dd className={cn("text-right tabular-nums [overflow-wrap:anywhere]", r[2] && "border-t border-line2 pt-2 font-semibold")}>{r[1]}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}
/** Ruled rows like the video's detail panes: label left, value right. */
export function Rows({ rows, className }: { rows: [React.ReactNode, React.ReactNode][]; className?: string }) {
  return (
    <dl className={cn("text-[13.5px]", className)}>
      {rows.map((r, i) => <div key={i} className="flex items-center justify-between gap-4 border-b border-line py-2.5 last:border-b-0"><dt className="text-ink2">{r[0]}</dt><dd className="min-w-0 text-right tabular-nums [overflow-wrap:anywhere]">{r[1]}</dd></div>)}
    </dl>
  );
}

export function Field({ label, hint, children, className }: { label: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1 text-[13px] font-medium text-ink2", className)}>
      <span>{label}{hint && <span className="ml-1 font-normal text-ink3">{hint}</span>}</span>
      {children}
    </label>
  );
}
export const inputCls = "h-10 w-full rounded-lg border border-line2 bg-panel px-3 text-[16px] sm:text-sm text-ink outline-none transition placeholder:text-ink3 focus:border-ink focus:ring-[3px] focus:ring-brand-soft disabled:opacity-50";
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} {...p} className={cn(inputCls, className)} />
));
Input.displayName = "Input";
export function Select({ className, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={cn(inputCls, "pr-8", className)}>{children}</select>;
}

/** Number input that commits on blur/Enter, so typing never fights the re-render. */
export function NumIn({ value, onCommit, min = 0, step = 1, disabled, className, max, id, label }: { value: number; onCommit: (v: number) => void; min?: number; step?: number; disabled?: boolean; className?: string; max?: number; id?: string; label?: string }) {
  const [v, setV] = React.useState(String(value));
  React.useEffect(() => setV(String(value)), [value]);
  const done = () => { const n = parseFloat(v); if (isFinite(n) && n >= min && (max == null || n <= max)) { if (n !== value) onCommit(n); } else setV(String(value)); };
  return <input id={id} aria-label={label} type="number" inputMode="decimal" value={v} min={min} max={max} step={step} disabled={disabled} onChange={(e) => setV(e.target.value)} onBlur={done}
    onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} className={cn(inputCls, "w-28 text-right tabular-nums", className)} />;
}

export function Seg<V extends string>({ value, options, onChange, className, size = "md" }: { value: V; options: [V, React.ReactNode][]; onChange: (v: V) => void; className?: string; size?: "sm" | "md" }) {
  return (
    <div role="group" className={cn("inline-flex max-w-full flex-wrap gap-0.5 rounded-full bg-sunk p-0.5", className)}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}
          className={cn("rounded-full font-semibold transition", size === "sm" ? "px-2.5 py-1 text-[12.5px]" : "px-3 py-1.5 text-[13px]",
            value === v ? "bg-brand text-brand-ink" : "text-ink2 hover:text-ink")}>
          {l}
        </button>
      ))}
    </div>
  );
}

/** Underlined tabs with optional counts, like the console's sub-pages. */
export function Tabs<V extends string>({ value, items, onChange, className }: { value: V; items: [V, React.ReactNode, number?][]; onChange: (v: V) => void; className?: string }) {
  return (
    <div role="tablist" className={cn("scroll-x no-sb mb-4 flex gap-1 border-b border-line", className)}>
      {items.map(([k, l, n]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={cn("relative flex flex-none items-center gap-1.5 whitespace-nowrap px-2.5 pb-2.5 pt-1 text-[13.5px] font-medium transition", value === k ? "text-ink" : "text-ink2 hover:text-ink")}>
          {l}{n != null && <span className={cn("rounded-full px-1.5 text-[11.5px] font-bold leading-[18px]", n ? "bg-sunk text-ink" : "text-ink3")}>{n}</span>}
          {value === k && <span className="absolute inset-x-1 -bottom-px h-[2.5px] rounded-t bg-brand" />}
        </button>
      ))}
    </div>
  );
}
/** Filter pills, like the audit log filters in the video. */
export function Pills<V extends string>({ value, items, onChange, className }: { value: V; items: [V, React.ReactNode, number?][]; onChange: (v: V) => void; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map(([k, l, n]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}
          className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition", value === k ? "border-brand-ink bg-brand text-brand-ink" : "border-[color:var(--outline)] bg-panel text-ink hover:bg-sunk")}>
          {l}{n != null && <span className={cn("tabular-nums", value === k ? "opacity-80" : "text-ink3")}>{n}</span>}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onClick, label, disabled }: { on: boolean; onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onClick}
      className={cn("relative h-6 w-10 flex-none rounded-full transition disabled:opacity-40", on ? "bg-ok-fill" : "bg-line2")}>
      <span className={cn("absolute left-[3px] top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow transition", on && "translate-x-4")} />
    </button>
  );
}

export function Msg({ tone = "", children, className }: { tone?: "" | "ok" | "warn" | "bad" | "info"; children: React.ReactNode; className?: string }) {
  const c = tone === "bad" ? "bg-hot-soft text-hot border-l-hot-fill" : tone === "warn" ? "bg-warn-soft text-warn border-l-warn-fill" : tone === "ok" ? "bg-ok-soft text-ok border-l-ok-fill" : tone === "info" ? "bg-info-soft text-info border-l-info-fill" : "bg-sunk text-ink2 border-l-line2";
  return <div className={cn("rounded-lg border-l-[3px] px-3 py-2 text-[13.5px] leading-snug", c, className)}>{children}</div>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-3 py-5 text-center text-[13.5px] text-ink3">{children}</p>;
}

export function ReadOnly({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-sunk px-2.5 py-1 text-[12.5px] text-ink2"><Lock className="h-3.5 w-3.5" />{children}</span>;
}

export function Table({ children, className, maxH, minW }: { children: React.ReactNode; className?: string; maxH?: number; minW?: number }) {
  return <div className={cn("scroll-x rounded-xl border border-line bg-panel", className)} style={maxH ? { maxHeight: maxH, overflowY: "auto" } : undefined}><table className="tbl" style={minW ? { minWidth: minW } : undefined}>{children}</table></div>;
}

export function Formula({ label, code, note, listen }: { label: string; code: string; note?: string; listen?: string }) {
  return (
    <div className="mb-3">
      <div className={cn("mb-1 text-[13px] font-semibold text-ink", listen && "flex flex-wrap items-center gap-x-2.5 gap-y-1.5")}>{label}{listen && <Listen k={listen} label={label} />}</div>
      <details className="text-[13px]"><summary className="cursor-pointer py-1 font-medium text-ink2 underline underline-offset-4">{T("Fórmula", "Formula", "公式")}</summary>
        <code className="fml-code mt-1" dangerouslySetInnerHTML={{ __html: code }} />
        {note && <p className="mt-1.5 text-[12.5px] leading-snug text-ink2" dangerouslySetInnerHTML={{ __html: note }} />}
      </details>
    </div>
  );
}
export const FigNote = ({ children }: { children: React.ReactNode }) => <p className="mt-1.5 text-[12px] leading-snug text-ink3">{children}</p>;

export function Avatar({ op, className }: { op: string; className?: string }) {
  const o = OPS.find((x) => x.id === op), t = o ? (o.zh ? o.zh[0] : o.n.split(" ").map((w) => w[0]).join("")) : op === "C" ? "C" : op === "AI" ? "✦" : "S";
  return <span title={o ? o.n : op === "AI" ? aiWho() : undefined} className={cn("grid h-6 w-6 flex-none place-items-center rounded-full text-[11px] font-bold ring-1", op === "AI" ? "bg-s7-soft text-s7 ring-s7" : "bg-brand-soft text-ink ring-line2", className)}>{t}</span>;
}

/** A note thread with an input; used by exceptions, cases and reconciliation differences. */
export function Notes({ notes, onAdd, name, required, disabled }: { notes: Note[]; onAdd: (t: string) => boolean | void; name: (op: string) => string; required?: boolean; disabled?: boolean }) {
  const [t, setT] = React.useState("");
  return (
    <div>
      {notes.length > 0 && <ul className="mb-2 flex flex-col gap-2">{notes.map((n, i) => (
        <li key={i} className="flex gap-2 text-[13px] leading-snug"><Avatar op={n.op} /><div className="min-w-0 flex-1 rounded-lg bg-sunk px-2.5 py-1.5"><div className="text-[11.5px] text-ink3">{name(n.op)} · {when(n.t)}</div>{n.txt}</div></li>))}</ul>}
      <div className="flex items-end gap-2">
        <textarea rows={2} value={t} disabled={disabled} onChange={(e) => setT(e.target.value)} placeholder={required ? T("Nota de tratamento (obrigatória)", "Handling note (required)", "处理备注（必填）") : T("Adicionar nota", "Add a note", "添加备注")}
          aria-label={T("Nota", "Note", "备注")} className="min-h-[44px] flex-1 resize-y rounded-lg border border-line2 bg-panel px-3 py-2 text-[16px] outline-none focus:border-ink disabled:opacity-50 sm:text-sm" />
        <Btn sm disabled={disabled || !t.trim()} onClick={() => { if (onAdd(t) !== false) setT(""); }}>{T("Adicionar", "Add", "添加")}</Btn>
      </div>
    </div>
  );
}

export function Stat({ l, v, sub, onClick, tone, foot }: { l: React.ReactNode; v: React.ReactNode; sub?: React.ReactNode; onClick?: () => void; tone?: "hot" | "brand"; foot?: React.ReactNode }) {
  const C = onClick ? "button" : "div";
  return (
    <C type={onClick ? "button" : undefined} onClick={onClick} className={cn("group flex min-w-0 flex-col items-start gap-0.5 rounded-[14px] border p-4 text-left transition", tone === "brand" ? "border-brand bg-brand-soft" : "border-line bg-panel", onClick && "hover:border-ink")}>
      <span className="text-[13px] text-ink2">{l}</span>
      <span className={cn("fig text-[clamp(20px,2.3vw,26px)] font-bold leading-tight [overflow-wrap:anywhere]", tone === "hot" && "text-hot")}>{v}</span>
      {sub && <span className="text-[12.5px] leading-snug text-ink3">{sub}</span>}
      {foot}
    </C>
  );
}
/** Money with a small currency code, so long amounts fit in narrow cards. */
/** Six-figure amounts switch to compact notation (1,2 mi · 1.2M · 120万) so they stay inside the card; the full value is in the tooltip. */
export const Amt = ({ v, c, d = 2 }: { v: number; c: string; d?: number }) => {
  const big = Math.abs(v) >= 1e5;
  const t = new Intl.NumberFormat(loc(), big ? { notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 2 } : { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  const full = big ? c + " " + new Intl.NumberFormat(loc(), { minimumFractionDigits: d, maximumFractionDigits: d }).format(v) : undefined;
  return <span className="whitespace-nowrap" title={full}><span className="mr-1 text-[0.58em] font-semibold tracking-wide text-ink3">{c}</span>{t}</span>;
};
export const Delta = ({ v, l }: { v: number; l: string }) => <span className={cn("inline-flex items-center gap-1 text-[12.5px] font-semibold", v >= 0 ? "text-ok" : "text-hot")}>{v >= 0 ? "▲" : "▼"} {new Intl.NumberFormat(loc(), { maximumFractionDigits: 1 }).format(Math.abs(v))}% <span className="font-normal text-ink3">{l}</span></span>;

/** Phone frame shared by the buyer app, the seller app and the phase previews. */
export function Phone({ children, className, top, bar }: { children: React.ReactNode; className?: string; top?: React.ReactNode; bar?: React.ReactNode }) {
  return (
    <div className={cn("mx-auto flex w-full max-w-[400px] flex-col rounded-[38px] bg-[#0d0d0c] p-0 sm:p-2.5 sm:shadow-pop", className)}>
      <div className="flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-[18px] border border-line bg-panel sm:min-h-[640px] sm:rounded-[30px] sm:border-0">
        <div className="relative flex items-center justify-between px-6 pb-1 pt-3 text-[12px] font-semibold"><span className="num">9:41</span><span className="absolute left-1/2 top-2 hidden h-[22px] w-[90px] -translate-x-1/2 rounded-full bg-[#0d0d0c] sm:block" /><span className="flex items-center gap-1 text-ink2"><Signal className="h-3.5 w-3.5" /><Wifi className="h-3.5 w-3.5" /><BatteryFull className="h-4 w-4" /></span></div>
        {top}
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        {bar}
      </div>
    </div>
  );
}
/** The brand mark (the same ribbon as the login screen) on a black tile. */
export const Logo = ({ className }: { className?: string }) => <span className={cn("grid h-10 w-10 flex-none place-items-center rounded-xl bg-[#111110] ring-1 ring-white/10", className)}><svg viewBox="0 0 90 84" className="w-[66%]" aria-hidden="true"><path fill="#cf8802" d="M1 42v15l23 12V51zM89 42V27L66 15v18z" /><path fill="#ffbf08" d="M1 57V37q0-4 4-6L41 13V0l33 18v19L53 27 5 52q-4 2-4 5Z" /><path fill="#ffd033" d="M41 0v13l33 17V18Z" /><path fill="#ffc414" d="M89 27v20q0 4-4 6L49 71v13L16 66V47l21 10 48-25q4-2 4-5Z" /><path fill="#ffda54" d="M16 47v12l21 10V57Z" /></svg></span>;
export const L = (a: L3) => a;
export function useTick(on: boolean) {
  const [, f] = React.useState(0);
  React.useEffect(() => { if (!on) return; const t = setInterval(() => f((x) => x + 1), 1000); return () => clearInterval(t); }, [on]);
}

/** Process diagram from the original panel: boxes joined by arrows, ending in a decision with its outcomes. */
export function Flow({ steps, outs, className }: { steps: [string, string, "dec"?][]; outs?: [string, string?, boolean?][]; className?: string }) {
  const box = (t: string, sub: string, dec?: boolean, k?: React.Key) => (
    <div key={k} className={cn("flex min-w-[132px] max-w-[180px] flex-col justify-center rounded-xl border px-3 py-2.5", dec ? "border-ink bg-ink text-bg" : "border-line2 bg-panel")}>
      <b className="text-[13px] leading-snug">{t}</b>{sub && <span className={cn("mt-0.5 text-[11.5px] leading-snug", dec ? "opacity-75" : "text-ink3")}>{sub}</span>}
    </div>
  );
  const arrow = (k: React.Key) => <span key={k} className="flex flex-none items-center text-ink3" aria-hidden="true"><svg width="26" height="12" viewBox="0 0 26 12"><path d="M0 6h22m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>;
  return (
    <div className={cn("scroll-x no-sb -mx-1 px-1", className)}>
      <div className="flex w-max items-stretch gap-1.5 py-1">
        {steps.map(([t, sub, d], i) => [i > 0 && arrow("a" + i), box(t, sub, d === "dec", "b" + i)])}
        {outs && outs.length > 0 && <>{arrow("ao")}<div className="flex flex-col justify-center gap-1.5">{outs.map(([t, sub, hot], i) => <div key={i} className={cn("rounded-lg border px-2.5 py-1.5 text-[12.5px] leading-snug", hot ? "border-transparent bg-brand-soft" : "border-line2 bg-panel")}><b>{t}</b>{sub && <span className="block text-[11.5px] text-ink3">{sub}</span>}</div>)}</div></>}
      </div>
    </div>
  );
}

/** The platform's public address, shown on every page. */
export const SITE = "www.nxpaylatam.app";
export const SiteLink = ({ className }: { className?: string }) => (
  <a href={"https://" + SITE} target="_blank" rel="noopener noreferrer" title={T("Endereço oficial da plataforma", "Official platform address", "平台官方网址")}
    className={cn("flex min-h-10 min-w-0 items-center gap-1.5 text-[14px] font-semibold underline underline-offset-4", className)}>
    <Globe className="h-4 w-4 flex-none" /><span className="truncate">{SITE}</span>
  </a>
);
