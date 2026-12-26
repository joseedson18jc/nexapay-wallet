import React from "react";
import { T, TA } from "@/lib/i18n";
import { useVersion } from "@/lib/store";
import { ops } from "@/lib/aiops";
import { runForecast, tempBand, type Opts } from "@/lib/forecast";

/** One forecast per store version and setting; the work is a few milliseconds. */
export function useForecast(o: Opts) {
  const v = useVersion();
  return React.useMemo(() => runForecast(o), [v, o.h, o.conf, o.vol, o.shift, o.seed]); // eslint-disable-line react-hooks/exhaustive-deps
}

export const odds = (p: number) => (p > 0 && p < 0.005 ? "<1%" : Math.round(p * 100) + "%");

/** The forecast in short, for the Overview. The whole of it is on the Risk analytics page (riskpage/AiForecast.tsx). */
export function AiGlance() {
  const f = useForecast({ h: 14, conf: 90, ...ops().stress, seed: 7 });
  const risky = f.events.filter((e) => !e.good).sort((a, b) => b.p * b.impact - a.p * a.impact).slice(0, 3), band = tempBand(f.temp);
  return (
    <div>
      <p className="mb-2 text-[16px]"><b className="fig text-[28px] font-bold leading-9">{f.temp + T(" de 100", " of 100", "/100")}</b> <b className={band[0] === "bad" ? "text-hot" : undefined}>{T("risco ", "risk: ", "风险：") + band[1]}</b></p>
      <ul>{risky.map((e) => <li key={e.k} className="border-t border-line py-2.5 text-[15px]"><div className="flex justify-between gap-4"><span>{TA(e.l)} <span className="text-ink2">{TA(e.sub)}</span></span><b className="fig flex-none text-[18px] font-bold">{odds(e.p)}</b></div>
        <div className="mt-1.5 h-2 rounded-full bg-line" aria-hidden="true"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: Math.max(2, e.p * 100) + "%", background: e.p >= 0.5 ? "var(--hot-fill)" : "var(--ink)" }} /></div></li>)}</ul>
    </div>
  );
}
