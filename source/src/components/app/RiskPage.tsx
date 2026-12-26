import { cn } from "@/lib/utils";
import { T, TA } from "@/lib/i18n";
import { go, useApp } from "@/lib/store";
import { bandOf, riskReg } from "@/lib/domain";
export { AiGlance } from "./AiForecast";
export { default } from "./riskpage/RiskPage";

/** The top risks, for the Overview. */
export function RiskGlance({ n = 3 }: { n?: number }) {
  useApp();
  const reg = riskReg().slice(0, n);
  return (
    <ul>
      {reg.map((r) => { const b = bandOf(r.s); return (
        <li key={r.n}><button type="button" onClick={() => go(r.go)} className="flex w-full items-center gap-4 border-t border-line py-3 text-left hover:bg-sunk">
          <b className={cn("fig w-8 flex-none text-[22px] font-bold", b[0] === "bad" && "text-hot")}>{r.s}</b>
          <span className="min-w-0 flex-1"><b className="block text-[16px] font-semibold leading-snug">{TA(r.t)}</b><span className="text-[14px] text-ink2">{b[1] + ": " + T("probabilidade ", "likelihood ", "可能性 ") + r.L + " × " + T("impacto ", "impact ", "影响 ") + r.I}</span></span>
        </button></li>); })}
    </ul>
  );
}
