import React from "react";
import { num, T, TA } from "@/lib/i18n";
import type { L3 } from "@/lib/i18n";

/** Width of a box, kept current with a ResizeObserver, so charts draw at real pixel size. */
export function useWidth<E extends HTMLElement>(): [React.RefObject<E | null>, number] {
  const ref = React.useRef<E>(null);
  const [w, setW] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}
const r2 = (v: number) => Math.round(v * 100) / 100;
const ticks = (mn: number, mx: number, n: number) => Array.from({ length: n + 1 }, (_, k) => mn + ((mx - mn) * k) / n);
function niceMax(v: number) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }
/** Text for the floating tooltip (the layer itself is in ../charts). */
export const tt = (...lines: string[]) => lines.join("|");

export interface Series { name: string; color: string; data: number[]; dash?: boolean }
export function LineChart(o: { labels: string[]; series: Series[]; h?: number; fmt?: (v: number) => string; detail?: (v: number) => string; thr?: { v: number; label: string }; min?: number; max?: number; area?: boolean; aria: string }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const Hh = o.h || 200, L = 50, R = 12, Tp = 14, B = 24, n = o.labels.length;
  const all = o.series.flatMap((s) => s.data);
  let mn = o.min != null ? o.min : Math.min(0, ...all), mx = o.max != null ? o.max : Math.max(...all, ...(o.thr ? [o.thr.v] : []));
  if (o.min == null && mn >= 0) { mn = 0; mx = niceMax(mx); } else if (o.max == null && o.min == null) { const a = niceMax(Math.max(Math.abs(mn), Math.abs(mx))); mn = mn < 0 ? -a : 0; mx = a; }
  if (mx === mn) mx = mn + 1;
  const fmt = o.fmt || ((v: number) => num(v, 0));
  const x = (i: number) => L + (W - L - R) * (n > 1 ? i / (n - 1) : 0.5), y = (v: number) => Tp + (Hh - Tp - B) * (1 - (v - mn) / (mx - mn));
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L) / 70))));
  const bw = (W - L - R) / Math.max(1, n - 1);
  return (
    <div ref={ref} className="w-full">
      {W > 0 && (
        <svg width={W} height={Hh} role="img" aria-label={o.aria} className="block overflow-visible">
          {ticks(mn, mx, 4).map((t, i) => <g key={i}><line className="ch-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="ch-ax" x={L - 8} y={y(t) + 3.5} textAnchor="end">{fmt(t)}</text></g>)}
          {o.labels.map((l, i) => (i % every === 0 || i === n - 1) && (i === n - 1 || n - 1 - i >= every * 0.6) ? <text key={i} className="ch-ax" x={x(i)} y={Hh - 6} textAnchor={i === n - 1 ? "end" : i === 0 ? "start" : "middle"}>{l}</text> : null)}
          {mn < 0 && <line className="ch-zero" x1={L} x2={W - R} y1={y(0)} y2={y(0)} />}
          {o.series.map((s, si) => {
            const pts = s.data.map((v, i) => x(i) + "," + r2(y(v))).join(" ");
            return <g key={si}>
              {o.area && <polygon points={x(0) + "," + y(Math.max(mn, 0)) + " " + pts + " " + x(n - 1) + "," + y(Math.max(mn, 0))} fill={s.color} opacity={0.1} />}
              <polyline points={pts} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash ? "5 4" : undefined} />
              <circle cx={x(n - 1)} cy={y(s.data[n - 1])} r={3.5} fill={s.color} />
            </g>;
          })}
          {o.thr && <g><line className="ch-thr" x1={L} x2={W - R} y1={y(o.thr.v)} y2={y(o.thr.v)} /><text className="ch-lab" x={L + 6} y={y(o.thr.v) - 6}>{o.thr.label}</text></g>}
          {o.labels.map((l, i) => (
            <g key={"h" + i} className="group" data-tt={tt(l, ...o.series.map((s) => s.name + ": " + (o.detail || fmt)(s.data[i])))}>
              <rect x={Math.max(L,x(i) - bw / 2)} y={Tp} width={Math.max(1,Math.min(W-R,x(i)+bw/2)-Math.max(L,x(i)-bw/2))} height={Hh - Tp - B} fill="transparent" />
              <line className="opacity-0 group-hover:opacity-100" stroke="var(--line2)" x1={x(i)} x2={x(i)} y1={Tp} y2={Hh - B} />
              {o.series.map((s, si) => <circle key={si} className="opacity-0 group-hover:opacity-100" cx={x(i)} cy={r2(y(s.data[i]))} r={4} fill={s.color} stroke="var(--panel)" strokeWidth={2} />)}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

export function Cols(o: { labels: string[]; series: Series[]; h?: number; fmt?: (v: number) => string; detail?: (v: number) => string; aria: string; hiLast?: boolean }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const Hh = o.h || 180, L = o.fmt ? 52 : 34, R = 6, Tp = 10, B = 24, n = o.labels.length, fmt = o.fmt || ((v: number) => num(v, 0));
  const tot = o.labels.map((_, i) => o.series.reduce((a, s) => a + s.data[i], 0)), mx = niceMax(Math.max(...tot, 1));
  const step = (W - L - R) / n, bw = Math.max(3, Math.min(32, step * .65)), y = (v: number) => Tp + (Hh - Tp - B) * (1 - v / mx);
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L) / 64))));
  return (
    <div ref={ref} className="w-full">
      {W > 0 && (
        <svg width={W} height={Hh} role="img" aria-label={o.aria} className="block">
          {ticks(0, mx, 4).map((t, i) => <g key={i}><line className="ch-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="ch-ax" x={L - 6} y={y(t) + 3.5} textAnchor="end">{fmt(t)}</text></g>)}
          {o.labels.map((l, i) => {
            const cx = L + step * i + step / 2; let acc = 0;
            return (
              <g key={i} data-tt={tt(l, ...o.series.map((s) => s.name + ": " + (o.detail || fmt)(s.data[i])))} className="hover:opacity-80">
                <rect x={L + step * i} y={Tp} width={step} height={Hh - Tp - B} fill="transparent" />
                {o.series.map((s, si) => { const v = s.data[i]; if (!(v > 0)) return null; const y1 = y(acc + v), hh = y(acc) - y1; acc += v; return <rect key={si} x={cx - bw / 2} y={r2(y1)} width={bw} height={r2(Math.max(0, hh - 1.5))} rx={2} fill={o.hiLast && i === n - 1 && o.series.length === 1 ? "var(--hot-fill)" : s.color} />; })}
                {(i % every === 0 || i === n - 1) && (i === n - 1 || n - 1 - i >= every * 0.6) && <text className="ch-ax" x={cx} y={Hh - 6} textAnchor={i === n - 1 ? "end" : "middle"}>{l}</text>}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

export function Scatter(o: { pts: { x: number; y: number; tt: string; flag: boolean; lab: string }[]; xmax: number; ymin: number; ymax: number; hline?: { v: number; label: string }; band?: { from: number; to: number; label: string }; xl: string; yl: string; fx: (v: number) => string; fy: (v: number) => string; aria: string }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const Hh = 250, L = 46, R = 14, Tp = 22, B = 40;
  const x = (v: number) => L + (W - L - R) * Math.min(1, v / o.xmax), y = (v: number) => Tp + (Hh - Tp - B) * (1 - (Math.max(o.ymin, Math.min(o.ymax, v)) - o.ymin) / (o.ymax - o.ymin));
  return (
    <div ref={ref} className="w-full">
      {W > 0 && (
        <svg width={W} height={Hh} role="img" aria-label={o.aria} className="block">
          {o.band && <g><rect x={x(o.band.from)} y={Tp} width={x(o.band.to) - x(o.band.from)} height={Hh - Tp - B} fill="var(--hot-fill)" opacity={0.08} /><text className="ch-ax" x={x(o.band.to) - 4} y={Tp - 6} textAnchor="end">{o.band.label}</text></g>}
          {ticks(o.ymin, o.ymax, 4).map((t, i) => <g key={i}><line className="ch-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="ch-ax" x={L - 8} y={y(t) + 3.5} textAnchor="end">{o.fy(t)}</text></g>)}
          {ticks(0, o.xmax, W < 420 ? 2 : 4).map((t, i) => <text key={i} className="ch-ax" x={x(t)} y={Hh - B + 16} textAnchor={i === 0 ? "start" : "middle"}>{o.fx(t)}</text>)}
          <text className="ch-ax" x={(L + W - R) / 2} y={Hh - 4} textAnchor="middle">{o.xl}</text>
          <text className="ch-ax" x={L} y={Tp - 8}>{o.yl}</text>
          {o.ymin < 0 && <line className="ch-zero" x1={L} x2={W - R} y1={y(0)} y2={y(0)} />}
          {o.hline && <g><line className="ch-thr" x1={L} x2={W - R} y1={y(o.hline.v)} y2={y(o.hline.v)} /><text className="ch-lab" x={L + 6} y={y(o.hline.v) - 6}>{o.hline.label}</text></g>}
          {o.pts.map((p, i) => (
            <g key={i} data-tt={p.tt}>
              <circle cx={r2(x(p.x))} cy={r2(y(p.y))} r={12} fill="transparent" />
              <circle cx={r2(x(p.x))} cy={r2(y(p.y))} r={p.flag ? 6.5 : 5.5} fill={p.flag ? "var(--hot-fill)" : "var(--s1)"} stroke="var(--panel)" strokeWidth={2} />
              {p.flag && <text className="ch-lab" x={r2(x(p.x) + (x(p.x) > W - 70 ? -10 : 10))} y={r2(y(p.y) + 4)} textAnchor={x(p.x) > W - 70 ? "end" : "start"}>{p.lab}</text>}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

export function Spark({ data, color }: { data: number[]; color?: string }) {
  const W = 120, Hh = 26, mn = Math.min(...data), mx = Math.max(...data), r = mx - mn || 1;
  const pts = data.map((v, i) => r2((W * i) / (data.length - 1)) + "," + r2(3 + (Hh - 6) * (1 - (v - mn) / r))).join(" ");
  return <svg className="my-1 block h-[26px] w-full" viewBox={`0 0 ${W} ${Hh}`} preserveAspectRatio="none" aria-hidden="true"><polyline points={pts} fill="none" stroke={color || "var(--s1)"} strokeWidth={1.6} strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>;
}

export interface HRow { l: string; sub?: string; v: number; txt: string; color?: string; tt?: string }
export function HBars({ rows, max, marks }: { rows: HRow[]; max: number; marks?: { v: number; label: string }[] }) {
  return (
    <div>
      <div className="flex flex-col gap-2.5">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[minmax(84px,36%)_minmax(0,1fr)_auto] items-center gap-3 text-[13px]" data-tt={r.tt || r.l + ": " + r.txt}>
            <div className="leading-tight"><div className="font-medium">{r.l}</div>{r.sub && <div className="truncate text-[12px] text-ink3">{r.sub}</div>}</div>
            <div className="relative h-2 rounded bg-sunk">
              <div className="h-full rounded transition-[width] duration-300" style={{ width: Math.max(0, Math.min(100, (r.v / max) * 100)).toFixed(1) + "%", background: r.color || "var(--s1)" }} />
              {(marks || []).map((m, j) => <i key={j} className="absolute -bottom-1 -top-1 border-l-2 border-ink opacity-50" style={{ left: Math.min(100, (m.v / max) * 100) + "%" }} />)}
            </div>
            <div className="min-w-[44px] text-right font-semibold tabular-nums">{r.txt}</div>
          </div>
        ))}
      </div>
      {marks && marks.length > 0 && <Legend items={marks.map((m) => [m.label, "line"])} />}
    </div>
  );
}

export function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink2">
      {items.map(([l, c], i) => <span key={i} className="inline-flex items-center gap-1.5">{c === "line" ? <i className="h-3 border-l-2 border-ink opacity-60" /> : <i className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />}{l}</span>)}
    </div>
  );
}

export function Meter({ total, med, high, ttl }: { total: number; med: number; high: number; ttl: string }) {
  return (
    <div className="relative mb-4 mt-7 flex h-6 gap-0.5" data-tt={ttl}>
      <div className="grid place-items-center rounded bg-sunk text-[11px] text-ink3" style={{ width: med + "%" }}>{T("baixo", "low", "低")}</div>
      <div className="grid place-items-center rounded bg-warn-soft text-[11px] text-warn" style={{ width: high - med + "%" }}>{T("médio", "medium", "中")}</div>
      <div className="grid flex-1 place-items-center rounded bg-hot-soft text-[11px] text-hot">{T("alto", "high", "高")}</div>
      <i className="absolute -bottom-1 -top-1 border-l-[2.5px] border-ink" style={{ left: total + "%" }}><b className="fig absolute bottom-full left-0 -translate-x-1/2 pb-0.5 text-[13px] font-bold not-italic">{total}</b></i>
    </div>
  );
}

export function Matrix({ reg }: { reg: { n: number; L: number; I: number; t: L3 }[] }) {
  const [selected, setSelected] = React.useState("");
  const chosen = reg.filter(r => Math.min(5,r.L)+"-"+r.I === selected);
  const cells: React.ReactNode[] = [];
  for (let L = 5; L >= 1; L--) for (let I = 1; I <= 5; I++) {
    const s = L * I, q = s >= 15 ? 5 : s >= 10 ? 4 : s >= 6 ? 3 : s >= 3 ? 2 : 1, here = reg.filter((r) => Math.min(5, r.L) === L && r.I === I);
    cells.push(
      <button type="button" key={L + "-" + I} disabled={!here.length}
        aria-label={[L+" × "+I+" = "+s, ...here.map(r=>TA(r.t))].join(", ")}
        aria-pressed={selected === L+"-"+I} onClick={()=>setSelected(selected === L+"-"+I ? "" : L+"-"+I)}
        className="nx-cell flex aspect-[1.5] flex-wrap items-center justify-center gap-0.5 rounded p-0.5" style={{ background: `var(--q${q})` }}
        data-tt={tt(T("P ", "L ", "可能性 ") + L + " × " + T("I ", "I ", "影响 ") + I + " = " + s, ...here.map((r) => r.n + ". " + TA(r.t)))}>
        {here.map((r) => <i key={r.n} className="grid h-[19px] w-[19px] place-items-center rounded-full bg-panel text-[11px] font-bold not-italic text-ink ring-1 ring-line2">{r.n}</i>)}
      </button>
    );
  }
  return (
    <div className="grid max-w-[420px] grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5">
      <div className="text-center text-[11px] text-ink3 [transform:rotate(180deg)] [writing-mode:vertical-rl]">{T("Probabilidade", "Likelihood", "可能性")}</div>
      <div className="grid grid-cols-5 gap-0.5">{cells}</div>
      <div className="col-start-2 text-center text-[11px] text-ink3">{T("Impacto", "Impact", "影响")} →</div>
      <div className="col-span-2 text-[12px] text-ink2" aria-live="polite">
        {chosen.length ? chosen.map(r=><p key={r.n}><b>{r.n} · {r.L} × {r.I}</b> {TA(r.t)}</p>) : T("Selecione uma célula numerada para ver os riscos.","Select a numbered cell to inspect its risks.","选择带编号的单元格查看风险。")}
      </div>
    </div>
  );
}
