import React from "react";
import { cn } from "@/lib/utils";
import { T, num } from "@/lib/i18n";
import { tt, useWidth } from "./charts";

const r2 = (v: number) => Math.round(v * 100) / 100;
function niceRange(mn: number, mx: number) { if (mx === mn) { mx += 1; mn -= 1; } const pad = (mx - mn) * 0.08; return [mn - pad, mx + pad]; }
const ticks = (mn: number, mx: number, n: number) => Array.from({ length: n + 1 }, (_, k) => mn + ((mx - mn) * k) / n);

/** Animated number: eases from the previous value to the new one. */
export function useCount(target: number, dur = 650) {
  const [v, setV] = React.useState(target), from = React.useRef(target);
  React.useEffect(() => {
    const a = from.current, b = target, t0 = performance.now(); let raf = 0;
    const step = (t: number) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); setV(a + (b - a) * e); if (k < 1) raf = requestAnimationFrame(step); else from.current = b; };
    raf = requestAnimationFrame(step); return () => { cancelAnimationFrame(raf); from.current = b; };
  }, [target, dur]);
  return v;
}
export const Count = ({ v, fmt }: { v: number; fmt: (x: number) => string }) => <>{fmt(useCount(v))}</>;

/** History, then the forecast: median (dashed), inner 50% band and the chosen confidence band, threshold and "today". */
export function FanChart(o: { labels: string[]; fut: string[]; hist: number[]; q: Record<string, number[]>; lo: number; hi: number; color: string; fmt: (v: number) => string; thr?: { v: number; label: string }; h?: number; aria: string }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const Hh = o.h || 270, L = 54, R = 14, Tp = 22, B = 26, nh = o.hist.length, n = nh + o.fut.length;
  const [cursor,setCursor] = React.useState<number|null>(null);
  const pos = Math.max(0,Math.min(n-1,cursor==null ? nh : nh+cursor));
  const lo = o.q[o.lo], hi = o.q[o.hi], md = o.q[50], q25 = o.q[25], q75 = o.q[75];
  const all = [...o.hist, ...lo, ...hi, ...(o.thr ? [o.thr.v] : [])], [mn, mx] = niceRange(Math.min(...all), Math.max(...all));
  const x = (i: number) => L + (W - L - R) * (i / (n - 1)), y = (v: number) => Tp + (Hh - Tp - B) * (1 - (v - mn) / (mx - mn));
  const line = (vals: number[], off: number) => vals.map((v, i) => (i ? "L" : "M") + r2(x(i + off)) + " " + r2(y(v))).join(" ");
  const band = (a: number[], b: number[]) => "M" + r2(x(nh - 1)) + " " + r2(y(o.hist[nh - 1])) + " " + a.map((v, i) => "L" + r2(x(nh + i)) + " " + r2(y(v))).join(" ") + " " + b.map((v, i) => [i, v] as const).reverse().map(([i, v]) => "L" + r2(x(nh + i)) + " " + r2(y(v))).join(" ") + " Z";
  const labs = [...o.labels, ...o.fut], every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L) / 64))));

  return (
    <div ref={ref} className="w-full min-w-0">
      {W > 0 && (
        <svg width={W} height={Hh} role="img" aria-label={o.aria} className="block overflow-visible">
          {ticks(mn, mx, 4).map((t, i) => <g key={i}><line className="ch-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="ch-ax" x={L - 8} y={y(t) + 3.5} textAnchor="end">{o.fmt(t)}</text></g>)}
          {labs.map((l, i) => (i % every === 0 || i === n - 1) && (i === n - 1 || n - 1 - i >= every * 0.6) ? <text key={i} className="ch-ax" x={x(i)} y={Hh - 7} textAnchor={i === n - 1 ? "end" : i === 0 ? "start" : "middle"}>{l}</text> : null)}
          <path className="fan-anim" d={band(hi, lo)} fill="var(--band1)" />
          <path className="fan-anim" d={band(q75, q25)} fill="var(--band2)" />
          {o.thr && <g><line className="ch-thr" x1={L} x2={W - R} y1={y(o.thr.v)} y2={y(o.thr.v)} /><text className="ch-lab" x={L + 6} y={y(o.thr.v) - 6}>{o.thr.label}</text></g>}
          <path d={line(o.hist, 0)} fill="none" stroke={o.color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
          <path className="fan-anim" d={"M" + r2(x(nh - 1)) + " " + r2(y(o.hist[nh - 1])) + " " + line(md, nh).slice(1).replace(/^/, "L")} fill="none" stroke={o.color} strokeWidth={2.2} strokeDasharray="6 5" strokeLinecap="round" />
          <line x1={x(nh - 1)} x2={x(nh - 1)} y1={Tp} y2={Hh - B} stroke="var(--ink)" strokeWidth={1.2} strokeDasharray="2 3" opacity={0.6} />
          <text className="ch-lab" x={Math.max(4,Math.min(W-105,x(nh - 1)+6))} y={Tp - 6}>{T("hoje → previsão", "today → forecast", "今天 → 预测")}</text>
          <circle className="ch-now" cx={x(nh - 1)} cy={y(o.hist[nh - 1])} r={5.5} />
          {labs.map((l, i) => {
            const isF = i >= nh, k = i - nh, bw = (W - L - R) / (n - 1);
            const lines = isF ? [l + " · " + T("previsão", "forecast", "预测"), T("mediana ", "median ", "中位数 ") + o.fmt(md[k]), T("faixa ", "range ", "区间 ") + o.fmt(lo[k]) + " – " + o.fmt(hi[k])] : [l, o.fmt(o.hist[i])];
            return <g key={"h" + i} className="group cursor-pointer" onClick={()=>setCursor(i-nh)} data-tt={tt(...lines)}>
              <rect x={x(i) - bw / 2} y={Tp} width={Math.max(1, bw)} height={Hh - Tp - B} fill="transparent" />
              <line className="opacity-0 group-hover:opacity-100" stroke="var(--line2)" x1={x(i)} x2={x(i)} y1={Tp} y2={Hh - B} />
              <circle className="opacity-0 group-hover:opacity-100" cx={x(i)} cy={y(isF ? md[k] : o.hist[i])} r={4} fill={o.color} stroke="var(--panel)" strokeWidth={2} />
            </g>;
          })}
          <line x1={x(pos)} x2={x(pos)} y1={Tp} y2={Hh-B} pointerEvents="none" stroke={o.color} opacity={0.65}/>
          <circle cx={x(pos)} cy={y(pos<nh ? o.hist[pos] : md[pos-nh])} r={4.5} fill={o.color} stroke="var(--panel)" strokeWidth={2} pointerEvents="none" />
        </svg>
      )}
      <div className="nx-inspect">
        <button className="nx-icon" type="button" disabled={pos===0} aria-label={T("Dia anterior","Previous day","前一天")} onClick={()=>setCursor(pos-nh-1)}>←</button>
        <output><b>{labs[pos]}</b> · {pos<nh ? T("Histórico","History","历史")+" "+o.fmt(o.hist[pos]) : T("Mediana","Median","中位数")+" "+o.fmt(md[pos-nh])+" · "+(o.hi-o.lo)+"% ["+o.fmt(lo[pos-nh])+", "+o.fmt(hi[pos-nh])+"]"}</output>
        <button className="nx-icon" type="button" disabled={pos===n-1} aria-label={T("Próximo dia","Next day","后一天")} onClick={()=>setCursor(pos-nh+1)}>→</button>
      </div>
      <input aria-label={T("Explorar a série por dia","Explore series by day","按日查看序列")} className="w-full" style={{accentColor:o.color}} type="range" min={0} max={n-1} value={pos} aria-valuetext={labs[pos]} onChange={e=>setCursor(Number(e.target.value)-nh)} />
    </div>
  );
}

/** Small fan for the trend cards: last 14 days and the forecast band. */
export function MiniFan({ hist, q, lo, hi, color }: { hist: number[]; q: Record<string, number[]>; lo: number; hi: number; color: string }) {
  const W = 220, Hh = 54, hh = hist.slice(-14), n = hh.length + q[50].length;
  const all = [...hh, ...q[lo], ...q[hi]], mn = Math.min(...all), mx = Math.max(...all) || 1, rg = mx - mn || 1;
  const x = (i: number) => (W * i) / (n - 1), y = (v: number) => 4 + (Hh - 8) * (1 - (v - mn) / rg);
  const top = q[hi].map((v, i) => r2(x(hh.length + i)) + "," + r2(y(v))), bot = q[lo].map((v, i) => r2(x(hh.length + i)) + "," + r2(y(v))).reverse();
  const start = r2(x(hh.length - 1)) + "," + r2(y(hh[hh.length - 1]));
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} className="block h-[54px] w-full" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={[start, ...top, ...bot].join(" ")} fill="var(--band2)" />
      <polyline points={hh.map((v, i) => r2(x(i)) + "," + r2(y(v))).join(" ")} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <polyline points={[start, ...q[50].map((v, i) => r2(x(hh.length + i)) + "," + r2(y(v)))].join(" ")} fill="none" stroke={color} strokeWidth={2} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Risk temperature, 0 to 100: the number, then where it falls between calm, watch and high. */
export function TempMeter({ t, label, tone }: { t: number; label: string; tone: "ok" | "warn" | "bad" }) {
  const v = useCount(t), z: [number, string, string][] = [[25, "var(--line)", T("calmo", "calm", "平稳")], [20, "var(--hot-mid)", T("atenção", "watch", "关注")], [55, "var(--hot-fill)", T("alto", "high", "高")]];
  return (
    <div role="img" aria-label={T("Temperatura de risco ", "Risk temperature ", "风险温度 ") + Math.round(t) + "/100, " + label}>
      <p className="text-[16px]"><b className="fig text-[52px] font-bold leading-[1.1]">{Math.round(v)}</b> {T("de 100, ", "of 100, ", "/100，")}<b className={tone === "bad" ? "text-hot" : undefined}>{label}</b></p>
      <div className="relative mt-4 flex h-3.5 gap-0.5">{z.map(([w, c]) => <span key={c} className="rounded-[3px]" style={{ width: w + "%", background: c }} />)}<i className="absolute -bottom-2.5 -top-2.5 w-1 -translate-x-1/2 rounded-full bg-ink" style={{ left: v + "%" }} /></div>
      <div className="mt-3 flex text-[14px] text-ink2">{z.map(([w, , l]) => <span key={l} style={{ width: w + "%" }}>{l}</span>)}</div>
    </div>
  );
}

/** Monte Carlo outcome histogram: losses in orange, gains in grey, VaR and expected shortfall marked. */
export function Histogram({ values, fmt, marks, h = 220, aria }: { values: number[]; fmt: (v: number) => string; marks?: { v: number; label: string }[]; h?: number; aria: string }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const L = 10, R = 10, Tp = 22, B = 30, nb = 34, mn0 = Math.min(...values), mx0 = Math.max(...values), [mn, mx] = mn0 === mx0 ? [mn0 - 1, mx0 + 1] : [mn0, mx0];
  const bins = new Array(nb).fill(0), w = (mx - mn) / nb; values.forEach((v) => { bins[Math.min(nb - 1, Math.floor((v - mn) / w))]++; });
  const top = Math.max(...bins, 1), x = (v: number) => L + (W - L - R) * ((v - mn) / (mx - mn)), y = (c: number) => Tp + (h - Tp - B) * (1 - c / top), bw = (W - L - R) / nb;
  return (
    <div ref={ref} className="w-full">
      {W > 0 && <svg width={W} height={h} role="img" aria-label={aria} className="block">
        <line className="ch-grid" x1={L} x2={W - R} y1={y(0)} y2={y(0)} />
        {bins.map((c, i) => { const a = mn + i * w, b = a + w, mid = (a + b) / 2; return (
          <g key={i} data-tt={tt(fmt(a) + " … " + fmt(b), num((c / values.length) * 100, 1) + "% " + T("dos cenários", "of scenarios", "的情景"))}>
            <rect x={L + i * bw} y={Tp} width={bw} height={h - Tp - B} fill="transparent" />
            {c > 0 && <rect className="hist-bar" x={r2(L + i * bw + 1)} y={r2(y(c))} width={Math.max(1, r2(bw - 2))} height={r2(y(0) - y(c))} rx={2} fill={mid < 0 ? "var(--hot-fill)" : "var(--bar)"} />}
          </g>); })}
        {mn < 0 && mx > 0 && <line x1={x(0)} x2={x(0)} y1={Tp - 6} y2={h - B} stroke="var(--ink)" strokeWidth={1} opacity={0.5} />}
        {(marks || []).map((m, i) => m.v >= mn && m.v <= mx ? <g key={i}><line x1={x(m.v)} x2={x(m.v)} y1={Tp - 4} y2={h - B} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="4 3" /><text className="ch-lab" x={x(m.v) + (i % 2 ? 6 : -6)} y={Tp - 8 + i * 12} textAnchor={i % 2 ? "start" : "end"}>{m.label}</text></g> : null)}
        <text className="ch-ax" x={L} y={h - 8}>{fmt(mn)}</text><text className="ch-ax" x={W - R} y={h - 8} textAnchor="end">{fmt(mx)}</text>
        {mn < 0 && mx > 0 && x(0) > 80 && x(0) < W - 80 && <text className="ch-ax" x={x(0)} y={h - 8} textAnchor="middle">0</text>}
      </svg>}
    </div>
  );
}

/** Text that types itself in when it changes, like an analyst writing. */
export function Typewriter({ text, className }: { text: string; className?: string }) {
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    setN(0); let raf = 0; const t0 = performance.now(), dur = Math.min(1600, 12 * text.length);
    const step = (t: number) => { const k = Math.min(1, (t - t0) / dur); setN(Math.ceil(text.length * k)); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [text]);
  return <span className={cn(className)}>{text.slice(0, n)}{n < text.length && <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-ink" />}</span>;
}
