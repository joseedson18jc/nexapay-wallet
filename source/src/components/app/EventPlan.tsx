/** The events plan: what we would attend and what it costs, with a notice while it waits for authorisation. Signed in only. */
import React from "react";
import { Clock3 } from "lucide-react";
import { T, TA, num } from "@/lib/i18n";
import { loadPlan, type EventPlan as Plan, type PlanItem } from "@/lib/eventplan";
import { Panel } from "./ui";

const brl = (n: number) => "R$\u00a0" + num(n, 0);
const ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-0.5 border-t border-line py-2.5 md:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)_110px]";

const Item = ({ i }: { i: PlanItem }) => <li className={ROW}>
  <span className="text-[13px] font-semibold tabular-nums">{TA(i.when)}</span>
  <b className="fig text-right text-[14.5px] md:order-4">{brl(i.brl)}</b>
  <span className="col-span-2 text-[14px] md:order-2 md:col-span-1"><b className="font-semibold">{TA(i.n)}</b> <span className="text-ink2">· {TA(i.where)}</span></span>
  <span className="col-span-2 text-[13px] leading-snug text-ink2 md:order-3 md:col-span-1">{TA(i.who)}</span>
</li>;

/** The plan for someone signed in; null while it opens and where it cannot be opened. */
export function usePlan(): Plan | null {
  const [d, setD] = React.useState<Plan | null>(null);
  React.useEffect(() => { let live = true; loadPlan().catch(() => null).then((x) => { if (live) setD(x); }); return () => { live = false; }; }, []);
  return d;
}

export function EventPlan({ d }: { d: Plan }) {
  return <Panel className="mt-5 !border-[color:var(--brand)]" data-testid="event-plan">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <h2 className="text-[18px] font-bold leading-tight">{TA(d.title)}</h2>
      {!d.approved && <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#ffc414] px-3 py-1 text-[12.5px] font-bold leading-4 text-[#0b0b0b]" data-testid="event-plan-pending"><Clock3 aria-hidden className="h-3.5 w-3.5 flex-none" />{TA(d.badge)}</span>}
    </div>
    {!d.approved && <p className="mt-2 max-w-[84ch] text-[14px] leading-relaxed">{TA(d.notice)}</p>}
    {d.groups.map((g, k) => <section key={k} className="mt-4"><h3 className="mb-1.5 text-[13px] font-bold text-ink2">{TA(g.t)}</h3><ul>{g.items.map((i, j) => <Item key={j} i={i} />)}</ul></section>)}
    <dl className="mt-3 border-t-2 border-[color:var(--ink)] pt-3">
      <div className="flex items-baseline justify-between gap-4 text-[13.5px] text-ink2"><dt>{TA(d.reserve.t)}</dt><dd className="fig">{brl(d.reserve.brl)}</dd></div>
      <div className="mt-1.5 flex items-baseline justify-between gap-4"><dt className="text-[14.5px] font-bold">{TA(d.total.t)}</dt><dd className="fig text-[22px] font-bold leading-none">{brl(d.total.brl)}</dd></div>
    </dl>
    <p className="mt-3 max-w-[90ch] text-[12.5px] leading-relaxed text-ink2">{TA(d.note)} {T("Atualizado em ", "Updated on ", "更新于 ")}{d.asOf.split("-").reverse().join("/")}{T(".", ".", "。")}</p>
  </Panel>;
}
