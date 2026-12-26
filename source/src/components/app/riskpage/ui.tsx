/** The shared parts (../ui) with the shapes they had before the 2027 redesign, for the Risk analytics page only. */
import React from "react";
import { cn } from "@/lib/utils";
import { Listen } from "../Listen";
export * from "../ui";

type BtnV = "primary" | "outline" | "ghost" | "danger" | "brand" | "quiet";
const BV: Record<BtnV, string> = {
  primary: "bg-ink text-bg border-ink hover:opacity-90",
  outline: "bg-panel text-ink border-line2 hover:border-ink",
  ghost: "bg-transparent text-ink2 border-transparent hover:bg-sunk hover:text-ink",
  danger: "bg-panel text-hot border-line2 hover:border-hot",
  brand: "bg-brand text-brand-ink border-brand hover:brightness-95",
  quiet: "bg-sunk text-ink2 border-transparent hover:text-ink",
};

export function Btn({ v = "outline", sm, className, children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { v?: BtnV; sm?: boolean }) {
  return (
    <button type="button" {...p}
      className={cn("inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border font-medium transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40",
        sm ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-sm", BV[v], className)}>
      {children}
    </button>
  );
}

export function Panel({ className, children, id, pad = true, "data-testid": tid }: { className?: string; children: React.ReactNode; id?: string; pad?: boolean; "data-testid"?: string }) {
  return <div id={id} data-testid={tid} className={cn("rounded-[14px] border border-line bg-panel", pad && "p-4 sm:p-5", className)}>{children}</div>;
}

export function Seg<V extends string>({ value, options, onChange, className, size = "md" }: { value: V; options: [V, React.ReactNode][]; onChange: (v: V) => void; className?: string; size?: "sm" | "md" }) {
  return (
    <div role="group" className={cn("inline-flex max-w-full flex-wrap gap-0.5 rounded-lg bg-sunk p-0.5", className)}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}
          className={cn("rounded-md font-medium transition", size === "sm" ? "px-2.5 py-1 text-[12.5px]" : "px-3 py-1.5 text-[13px]",
            value === v ? "bg-panel text-ink shadow-[0_1px_2px_rgba(0,0,0,.08)] ring-1 ring-line" : "text-ink2 hover:text-ink")}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function Formula({ label, code, note, listen }: { label: string; code: string; note?: string; listen?: string }) {
  return (
    <div className="mb-3">
      <div className={cn("mb-1 text-[13px] font-semibold text-ink", listen && "flex flex-wrap items-center gap-x-2.5 gap-y-1.5")}>{label}{listen && <Listen k={listen} label={label} />}</div>
      <code className="fml-code" dangerouslySetInnerHTML={{ __html: code }} />
      {note && <p className="mt-1.5 text-[12.5px] leading-snug text-ink2" dangerouslySetInnerHTML={{ __html: note }} />}
    </div>
  );
}
