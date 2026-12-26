import React from "react";
import { cn } from "@/lib/utils";
import { esc, num, T, TA } from "@/lib/i18n";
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
export const tt = (...lines: string[]) => lines.join("|");

export interface Series { name: string; color: string; data: number[]; dash?: boolean }
export function LineChart(o: { labels: string[]; series: Series[]; h?: number; fmt?: (v: number) => string; detail?: (v: number) => string; thr?: { v: number; label: string }; min?: number; max?: number; area?: boolean; aria: string; /** the last point is today: yellow dot */ today?: boolean; /** where things stand now on a curve that is not a time series */ mark?: { i: number; v: number }; /** name each line at its end; the hot ones past a limit */ direct?: { name: string; hot?: boolean }[] }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const Hh = o.h || 200, L = 50, R = o.direct ? 118 : 12, Tp = 14, B = 24, n = o.labels.length;
  const all = o.series.flatMap((s) => s.data);
  let mn = o.min != null ? o.min : Math.min(0, ...all), mx = o.max != null ? o.max : Math.max(...all, ...(o.thr ? [o.thr.v] : []));
  if (o.min == null && mn >= 0) { mn = 0; mx = niceMax(mx); } else if (o.max == null && o.min == null) { const a = niceMax(Math.max(Math.abs(mn), Math.abs(mx))); mn = mn < 0 ? -a : 0; mx = a; }
  if (mx === mn) mx = mn + 1;
  const fmt = o.fmt || ((v: number) => num(v, 0));
  const x = (i: number) => L + (W - L - R) * (n > 1 ? i / (n - 1) : 0.5), y = (v: number) => Tp + (Hh - Tp - B) * (1 - (v - mn) / (mx - mn));
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L - R) / 70))));
  const bw = (W - L - R) / Math.max(1, n - 1);
  // End labels keep 16 px between them, in the order of the lines.
  const ends = (o.direct || []).map((d, i) => ({ ...d, y: y(o.series[i].data[n - 1]) + 4 })).sort((a, b) => a.y - b.y);
  ends.forEach((e, i) => { if (i) e.y = Math.max(e.y, ends[i - 1].y + 16); });
  const over = ends.length ? ends[ends.length - 1].y - (Hh - B + 4) : 0; if (over > 0) ends.forEach((e) => { e.y -= over; });
  return (
    <div ref={ref} className="w-full">
      {W > 0 && (
        <svg width={W} height={Hh} role="img" aria-label={o.aria} className="block overflow-visible">
          {ticks(mn, mx, 4).map((t, i) => <g key={i}><line className="ch-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="ch-ax" x={L - 8} y={y(t) + 3.5} textAnchor="end">{fmt(t)}</text></g>)}
          {o.labels.map((l, i) => (i % every === 0 || i === n - 1) && (i === n - 1 || (n - 1 - i) * bw >= 80) ? <text key={i} className="ch-ax" x={x(i)} y={Hh - 6} textAnchor={i === n - 1 ? "end" : i === 0 ? "start" : "middle"}>{l}</text> : null)}
          {mn < 0 && <line className="ch-zero" x1={L} x2={W - R} y1={y(0)} y2={y(0)} />}
          {o.series.map((s, si) => {
            const pts = s.data.map((v, i) => x(i) + "," + r2(y(v))).join(" ");
            return <g key={si}>
              {o.area && <polygon points={x(0) + "," + y(Math.max(mn, 0)) + " " + pts + " " + x(n - 1) + "," + y(Math.max(mn, 0))} fill={s.color} opacity={0.1} />}
              <polyline points={pts} fill="none" stroke={s.color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash ? "5 4" : undefined} />
              {o.today ? <circle className="ch-now" cx={x(n - 1)} cy={y(s.data[n - 1])} r={5} /> : <circle cx={x(n - 1)} cy={y(s.data[n - 1])} r={3.5} fill={s.color} />}
            </g>;
          })}
          {o.thr && <g><line className="ch-thr" x1={L} x2={W - R} y1={y(o.thr.v)} y2={y(o.thr.v)} /><text className="ch-lab" x={L + 6} y={y(o.thr.v) - 6}>{o.thr.label}</text></g>}
          {o.mark && <circle className="ch-now" cx={x(o.mark.i)} cy={y(o.mark.v)} r={6} />}
          {ends.map((e) => <text key={e.name} className="ch-lab" x={W - R + 8} y={e.y} style={e.hot ? { fill: "var(--hot)" } : undefined}>{e.name}</text>)}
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

export function Cols(o: { labels: string[]; series: Series[]; h?: number; fmt?: (v: number) => string; detail?: (v: number) => string; aria: string; hiLast?: boolean; /** fixed top of the scale, so small multiples compare */ max?: number; ticks?: number }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const Hh = o.h || 180, L = o.fmt ? 52 : 34, R = 6, Tp = 10, B = 24, n = o.labels.length, fmt = o.fmt || ((v: number) => num(v, 0));
  const tot = o.labels.map((_, i) => o.series.reduce((a, s) => a + s.data[i], 0)), mx = o.max || niceMax(Math.max(...tot, 1));
  const step = (W - L - R) / n, bw = Math.max(3, Math.min(32, step * .65)), y = (v: number) => Tp + (Hh - Tp - B) * (1 - v / mx);
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L) / 64))));
  return (
    <div ref={ref} className="w-full">
      {W > 0 && (
        <svg width={W} height={Hh} role="img" aria-label={o.aria} className="block">
          {ticks(0, mx, o.ticks || 4).map((t, i) => <g key={i}><line className="ch-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="ch-ax" x={L - 6} y={y(t) + 3.5} textAnchor="end">{fmt(t)}</text></g>)}
          {o.labels.map((l, i) => {
            const cx = L + step * i + step / 2; let acc = 0;
            return (
              <g key={i} data-tt={tt(l, ...o.series.map((s) => s.name + ": " + (o.detail || fmt)(s.data[i])))} className="hover:opacity-80">
                <rect x={L + step * i} y={Tp} width={step} height={Hh - Tp - B} fill="transparent" />
                {o.series.map((s, si) => { const v = s.data[i]; if (!(v > 0)) return null; const y1 = y(acc + v), hh = y(acc) - y1; acc += v; return <rect key={si} x={cx - bw / 2} y={r2(y1)} width={bw} height={r2(Math.max(0, hh - 1.5))} rx={2} fill={o.hiLast && i === n - 1 && o.series.length === 1 ? "var(--ink)" : s.color} />; })}
                {(i % every === 0 || i === n - 1) && (i === n - 1 || (n - 1 - i) * step >= 50) && <text className="ch-ax" x={cx} y={Hh - 6} textAnchor={i === n - 1 ? "end" : "middle"}>{l}</text>}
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

export interface HRow { l: string; sub?: string; v: number; txt: string; color?: string; tt?: string; /** this row's own maximum, drawn as its track */ of?: number }
export function HBars({ rows, max, marks }: { rows: HRow[]; max: number; marks?: { v: number; label: string }[] }) {
  return (
    <div>
      <div className="flex flex-col gap-2.5">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[minmax(84px,40%)_minmax(0,1fr)_64px] items-center gap-3 text-[13px]" data-tt={r.tt || r.l + ": " + r.txt}>
            <div className="leading-tight"><div className="font-medium">{r.l}</div>{r.sub && <div className="text-[12.5px] leading-snug text-ink2">{r.sub}</div>}</div>
            <div className="relative h-2.5">
              <div className="absolute inset-y-0 left-0 rounded-full bg-line" style={{ width: (r.of != null ? Math.min(100, (r.of / max) * 100) : 100) + "%" }} />
              <div className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300" style={{ width: Math.max(0, Math.min(100, (r.v / max) * 100)).toFixed(1) + "%", background: r.color || "var(--s1)" }} />
              {(marks || []).map((m, j) => <i key={j} className="absolute -bottom-1 -top-1 border-l-2 border-ink" style={{ left: Math.min(100, (m.v / max) * 100) + "%" }} />)}
            </div>
            <div className="text-right fig text-[16px] font-bold">{r.txt}</div>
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
      <div className="grid place-items-center rounded bg-line text-[12px] text-ink" style={{ width: med + "%" }}>{T("baixo", "low", "低")}</div>
      <div className="grid place-items-center rounded text-[12px] text-ink" style={{ width: high - med + "%", background: "var(--hot-mid)" }}>{T("médio", "medium", "中")}</div>
      <div className="grid flex-1 place-items-center rounded bg-hot-fill text-[12px] font-semibold text-black">{T("alto", "high", "高")}</div>
      <i className="absolute -bottom-1 -top-1 border-l-[2.5px] border-ink" style={{ left: total + "%" }}><b className="fig absolute bottom-full left-0 -translate-x-1/2 pb-0.5 text-[13px] font-bold not-italic">{total}</b></i>
    </div>
  );
}

export function Matrix({ reg }: { reg: { n: number; L: number; I: number; t: L3 }[] }) {
  const [selected, setSelected] = React.useState("");
  const chosen = reg.filter(r => Math.min(5,r.L)+"-"+r.I === selected);
  const cells: React.ReactNode[] = [];
  for (let L = 5; L >= 1; L--) for (let I = 1; I <= 5; I++) {
    const s = L * I, q = s >= 15 ? 5 : s >= 8 ? 4 : 1, here = reg.filter((r) => Math.min(5, r.L) === L && r.I === I);
    cells.push(
      <button type="button" key={L + "-" + I} disabled={!here.length}
        aria-label={[L+" × "+I+" = "+s, ...here.map(r=>TA(r.t))].join(", ")}
        aria-pressed={selected === L+"-"+I} onClick={()=>setSelected(selected === L+"-"+I ? "" : L+"-"+I)}
        className="nx-cell flex min-h-[52px] flex-wrap items-center justify-center gap-0.5 rounded p-0.5" style={{ background: `var(--q${q})` }}
        data-tt={tt(T("P ", "L ", "可能性 ") + L + " × " + T("I ", "I ", "影响 ") + I + " = " + s, ...here.map((r) => r.n + ". " + TA(r.t)))}>
        {here.length ? here.map((r) => <i key={r.n} className="fig grid h-6 w-6 place-items-center rounded-full bg-black text-[13px] font-bold not-italic text-white ring-1 ring-white/20">{r.n}</i>) : <span className={cn("text-[12px]", q === 5 ? "text-black" : "text-ink2")}>{s}</span>}
      </button>
    );
  }
  return (
    <div className="grid max-w-[520px] grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5">
      <div className="text-center text-[11px] text-ink3 [transform:rotate(180deg)] [writing-mode:vertical-rl]">{T("Probabilidade", "Likelihood", "可能性")}</div>
      <div className="grid grid-cols-5 gap-0.5">{cells}</div>
      <div className="col-start-2 text-center text-[11px] text-ink3">{T("Impacto", "Impact", "影响")} →</div>
      <div className="col-span-2 text-[12px] text-ink2" aria-live="polite">
        {chosen.length ? chosen.map(r=><p key={r.n}><b>{r.n} · {r.L} × {r.I}</b> {TA(r.t)}</p>) : T("Selecione uma célula numerada para ver os riscos.","Select a numbered cell to inspect its risks.","选择带编号的单元格查看风险。")}
      </div>
    </div>
  );
}

/** One floating tooltip for every element carrying data-tt (lines split by "|"). */
export function TooltipLayer() {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = ref.current!;
    const show = (t: Element, ev: PointerEvent) => {
      el.innerHTML = (t.getAttribute("data-tt") || "").split("|").map((l, i) => (i ? '<span class="block text-ink2">' : '<b class="block font-semibold">') + esc(l) + (i ? "</span>" : "</b>")).join("");
      el.hidden = false;
      const w = el.offsetWidth, h = el.offsetHeight; let x = ev.clientX + 14, y = ev.clientY - h - 12;
      if (x + w > innerWidth - 8) x = ev.clientX - w - 14; if (x < 8) x = 8; if (y < 8) y = ev.clientY + 16;
      el.style.left = x + "px"; el.style.top = Math.max(8,Math.min(innerHeight-h-8,y)) + "px";
    };
    const mv = (ev: PointerEvent) => { const t = (ev.target as Element)?.closest?.("[data-tt]"); if (t) show(t, ev); else el.hidden = true; };
    const hide = () => { el.hidden = true; };
    const dismiss = (e:KeyboardEvent) => {if(e.key === "Escape") hide();};
    document.addEventListener("keydown",dismiss);
    document.addEventListener("pointercancel",hide);
    document.addEventListener("pointerleave",hide);
    document.addEventListener("pointermove", mv); document.addEventListener("pointerdown", mv); addEventListener("scroll", hide, { passive: true });
    return () => { document.removeEventListener("keydown",dismiss); document.removeEventListener("pointerleave",hide); document.removeEventListener("pointercancel",hide); document.removeEventListener("pointermove", mv); document.removeEventListener("pointerdown", mv); removeEventListener("scroll", hide); };
  }, []);
  return <div ref={ref} hidden className="pointer-events-none fixed z-[500] max-w-[280px] rounded-lg border border-line2 bg-panel px-2.5 py-1.5 text-[12.5px] leading-snug text-ink shadow-pop" />;
}

/** Two-to-four part donut with the share in the middle. */
export function Donut({ parts, center, sub, size = 132 }: { parts: { l: string; v: number; color: string }[]; center: string; sub?: string; size?: number }) {
  const [active,setActive] = React.useState(-1);
  const selected = parts[active];
  const tot = parts.reduce((a, p) => a + p.v, 0) || 1, R = 52, C = 2 * Math.PI * R; let acc = 0;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 132 132" width={size} height={size} role="img" aria-label={parts.map((p) => p.l + " " + Math.round((p.v / tot) * 100) + "%").join(", ")} className="flex-none -rotate-90">
        <circle cx="66" cy="66" r={R} fill="none" stroke="var(--sunk)" strokeWidth="16" />
        {parts.map((p, i) => { const len = (p.v / tot) * C, el = <circle key={i} cx="66" cy="66" r={R} fill="none" stroke={p.color} strokeWidth={active===i ? 20 : 16} opacity={active<0 || active===i ? 1 : .4} style={{cursor:"pointer"}} onClick={()=>setActive(active===i ? -1 : i)} strokeDasharray={Math.max(0, len - 2) + " " + C} strokeDashoffset={-acc} data-tt={tt(p.l, num((p.v / tot) * 100, 0) + "%")} />; acc += len; return el; })}
        <g className="rotate-90" style={{ transformOrigin: "66px 66px" }}><text x="66" y={sub ? 64 : 71} textAnchor="middle" className="fig" style={{ font: "700 22px 'Schibsted Grotesk', system-ui", fill: "var(--ink)" }}>{selected ? num(selected.v/tot*100,1)+"%" : center}</text>{sub && <text x="66" y="82" textAnchor="middle" className="ch-ax">{selected?.l || sub}</text>}</g>
      </svg>
      <ul className="flex flex-col gap-2 text-[13px]">{parts.map((p, i) => <li key={i}><button type="button" aria-pressed={active===i} onClick={()=>setActive(active===i ? -1 : i)} className="flex w-full items-center gap-2 rounded-lg p-2 hover:bg-sunk aria-pressed:bg-sunk"><i className="h-2.5 w-2.5 rounded-[3px]" style={{ background: p.color }} /><span className="text-ink2">{p.l}</span><b className="num ml-auto pl-3">{num((p.v / tot) * 100, 0)}%</b></button></li>)}</ul>
    </div>
  );
}

/** Waterfall: fees + FX margin − direct costs = pool. */
export function Waterfall({ steps, fmt, h = 220, aria }: { steps: { l: string; v: number; kind: "add" | "sub" | "total" }[]; fmt: (v: number) => string; h?: number; aria: string }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const L = 8, R = 8, Tp = 22, B = 26, n = steps.length; let run = 0;
  const bars = steps.map((s) => { const from = s.kind === "total" ? 0 : s.kind === "add" ? run : run - s.v, to = s.kind === "total" ? s.v : s.kind === "add" ? run + s.v : run; if (s.kind === "add") run += s.v; else if (s.kind === "sub") run -= s.v; return { ...s, lo: Math.min(from, to), hi: Math.max(from, to) }; });
  const mx = niceMax(Math.max(...bars.map((b) => b.hi), 1)), step = (W - L - R) / n, bw = Math.min(86, step * 0.62), y = (v: number) => Tp + (h - Tp - B) * (1 - v / mx);
  return (
    <div ref={ref} className="w-full">
      {W > 0 && <svg width={W} height={h} role="img" aria-label={aria} className="block">
        <line className="ch-grid" x1={L} x2={W - R} y1={y(0)} y2={y(0)} />
        {bars.map((b, i) => { const cx = L + step * i + step / 2, col = b.kind === "total" ? "var(--brand)" : b.kind === "sub" ? "var(--bar)" : "var(--ink)"; return (
          <g key={i} data-tt={tt(b.l, (b.kind === "sub" ? "− " : "") + fmt(b.v))}>
            <rect x={cx - bw / 2} y={r2(y(b.hi))} width={bw} height={Math.max(1.5, r2(y(b.lo) - y(b.hi)))} rx={3} fill={col} stroke={b.kind === "total" ? "var(--ink)" : "none"} strokeWidth={b.kind === "total" ? 1 : 0} />
            {i < n - 1 && <line x1={cx + bw / 2} x2={cx + step - bw / 2} y1={r2(y(b.kind === "sub" ? b.lo : b.hi))} y2={r2(y(b.kind === "sub" ? b.lo : b.hi))} stroke="var(--line2)" strokeDasharray="3 3" />}
            <text className="ch-lab" x={cx} y={r2(y(b.hi)) - 6} textAnchor="middle">{(b.kind === "sub" ? "− " : "") + fmt(b.v)}</text>
            <text className="ch-ax" x={cx} y={h - 7} textAnchor="middle">{b.l}</text>
          </g>); })}
      </svg>}
    </div>
  );
}

/** Values that differ by orders of magnitude, on a log scale: a dot per row and a target line. */
export function LogDots({ rows, max, target, aria }: { rows: { l: string; v: number; txt: string; hot?: boolean }[]; max: number; target: { v: number; label: string }; aria: string }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const L = 48, R = 64, top = Math.ceil(Math.log10(Math.max(10, max))), h = rows.length * 38 + 50, base = h - 26;
  const x = (v: number) => L + (W - L - R) * (Math.log10(Math.max(1, v)) / top);
  return (
    <div ref={ref} className="w-full">
      {W > 0 && <svg width={W} height={h} role="img" aria-label={aria} className="block">
        {Array.from({ length: top + 1 }, (_, i) => Math.pow(10, i)).map((t) => <g key={t}><line className="ch-grid" x1={x(t)} x2={x(t)} y1={8} y2={base} /><text className="ch-ax" x={x(t)} y={h - 8} textAnchor="middle">{num(t)}×</text></g>)}
        <line className="ch-thr" x1={x(target.v)} x2={x(target.v)} y1={8} y2={base} /><text className="ch-lab" x={x(target.v) + 6} y={16}>{target.label}</text>
        {rows.map((r, i) => { const y = 40 + i * 38; return <g key={r.l} data-tt={tt(r.l, r.txt)}><rect x={0} y={y - 16} width={W} height={32} fill="transparent" /><text className="ch-lab" x={0} y={y + 4}>{r.l}</text><line x1={x(1)} x2={x(r.v)} y1={y} y2={y} stroke="var(--bar)" strokeWidth={3} /><circle cx={x(r.v)} cy={y} r={7} fill={r.hot ? "var(--hot-fill)" : "var(--ink)"} /><text className="ch-lab" x={x(r.v) + 13} y={y + 4}>{r.txt}</text></g>; })}
      </svg>}
    </div>
  );
}
