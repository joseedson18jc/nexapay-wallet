/** Sales acquisition funnel: from every importer to signed clients, with the outreach and ICP size to play with. */
import React from "react";
import { CornerDownRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, loc, num } from "@/lib/i18n";
import { nx } from "@/lib/locked";
import { counts, loadFunnel, type FunnelData, type StageK } from "@/lib/funnel";
import { useCount } from "@/hooks/use-count";
import { Panel, SecHead, Seg } from "./ui";

const N = ({ v }: { v: number }) => <>{num(Math.round(useCount(v)))}</>;
const pc = (n: number, d = 0) => new Intl.NumberFormat(loc(), { style: "percent", maximumFractionDigits: d }).format(n);
/** Averages: whole when large, one or two decimals when small. */
const avg = (n: number) => new Intl.NumberFormat(loc(), { maximumFractionDigits: n >= 20 ? 0 : n >= 2 ? 1 : 2 }).format(n);
const signed = (n: number) => (n > 0 ? "+" : "−") + num(Math.abs(n));

/** A lighter brand yellow that holds up on the light and the dark panel. */
const SOFT = "color-mix(in srgb, var(--brand) 45%, var(--panel))";
const ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 md:grid-cols-[236px_minmax(0,1fr)_124px_172px]";

/** One stage. `w` and `was` are shares of the full bar; the part beyond `was` is what the wider outreach adds. */
function Row({ label, n, w, was, delta, rate, tone = "var(--brand)", sub, strong }: { label: string; n: number; w: number; was?: number; delta?: number; rate: string; tone?: string; sub?: boolean; strong?: boolean }) {
  const base = was == null ? w : Math.min(w, was), more = was == null ? 0 : Math.max(0, w - was), less = was != null && was > w;
  const grow = "h-full transition-[width] duration-700 ease-out motion-reduce:transition-none";
  return (
    <li className={cn(ROW, "py-2")}>
      <span className={cn("flex items-center gap-1.5 text-[14px] leading-tight", sub ? "pl-1 text-ink2" : "font-semibold")}>{sub && <CornerDownRight aria-hidden className="h-4 w-4 flex-none text-ink3" />}{label}</span>
      <span className="flex items-baseline justify-end gap-2 md:order-3">
        {!!delta && <span className="text-[12.5px] font-semibold tabular-nums text-hot">{signed(delta)}</span>}
        <b className={cn("fig", strong ? "text-[26px] leading-none" : sub ? "text-[17px] text-ink2" : "text-[19px]")}><N v={n} /></b>
      </span>
      <span aria-hidden className={cn("relative col-span-2 flex gap-[2px] md:order-2 md:col-span-1", sub ? "h-3" : "h-7")}>
        {less && <span className="absolute inset-y-0 left-0 rounded-r-[4px] border border-dashed border-line2" style={{ width: was! * 100 + "%" }} />}
        <span className={cn(grow, "relative min-w-[3px]", !more && "rounded-r-[4px]")} style={{ width: base * 100 + "%", background: tone }} />
        {more > 0 && <span className={cn(grow, "min-w-[3px] rounded-r-[4px]")} style={{ width: more * 100 + "%", background: "var(--s2)", opacity: sub ? 0.6 : 1 }} />}
      </span>
      <span className="col-span-2 text-[12.5px] leading-tight text-ink2 md:order-4 md:col-span-1">{rate}</span>
    </li>
  );
}

function View({ d }: { d: FunnelData }) {
  const [cover, setCover] = React.useState(d.wide), [sc, setSc] = React.useState(1), id = React.useId();
  // The bars start empty and fill once, when the section first shows.
  const [on, setOn] = React.useState(false);
  React.useEffect(() => { const r = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(r); }, []);
  // The conversion indicators do not depend on the outreach: read them once, from the base plan.
  const b = counts(d, d.icp[1], d.plan);
  const icp = d.icp[sc], full = counts(d, icp, 1).won, c = counts(d, icp, cover), p = counts(d, icp, d.plan), same = Math.abs(cover - d.plan) < 1e-9, growth = cover / d.plan - 1;
  const names = [T("Conservador", "Conservative", "保守"), T("Base", "Base", "基准"), T("Otimista", "Optimistic", "乐观")];
  const f = (x: number) => (on ? x : 0);
  const step = (k: StageK, label: string, rate: string, more: { sub?: boolean; strong?: boolean; tone?: string } = {}) =>
    <Row key={k} label={label} n={c[k]} w={f(c[k] / icp)} was={same ? undefined : f(p[k] / icp)} delta={c[k] - p[k]} rate={rate} {...more} />;
  const of = (r: number, pt: string, en: string, zh: string, dg = 0) => T(pc(r, dg) + " " + pt, pc(r, dg) + " " + en, zh + " " + pc(r, dg));
  const kpis: [string, string][] = [
    [T("Penetração no mercado total", "Share of the total market", "总市场渗透率"), pc(c.won / d.market, 2)],
    [T("Penetração nas médias e grandes", "Share of medium and large companies", "大中型企业渗透率"), pc(c.won / d.midLarge, 2)],
    [T("Penetração no ICP", "Share of the ICP", "ICP 渗透率"), pc(c.won / icp, 2)],
    [T("Conversão de contato em cliente", "Contact to client", "联系到客户转化率"), pc(b.won / b.contacted, 2)],
    [T("Conversão de reunião em cliente", "Meeting to client", "会议到客户转化率"), pc(b.won / b.meet, 2)],
    [T("Empresas contatadas por cliente", "Companies contacted per client", "每个客户所需联系企业数"), num(b.contacted / b.won, 1)],
  ];
  const pace: [string, number][] = [
    [T("Novas empresas contatadas", "New companies contacted", "新联系企业"), c.contacted], [T("Respostas", "Replies", "回复"), c.reply], [T("Reuniões online", "Online meetings", "线上会议"), c.meet],
    [T("Reuniões presenciais", "In-person meetings", "线下会议"), c.vip], [T("Negociações / PoC", "Negotiations / PoC", "谈判 / PoC"), c.poc], [T("Novos clientes", "New clients", "新客户"), c.won],
  ];
  const goals = [T("Meta comprometida", "Committed target", "承诺目标"), T("Meta esperada", "Expected target", "预期目标"), T("Meta stretch", "Stretch target", "挑战目标")];
  const th = "pb-2 pl-2 text-right align-bottom text-[12.5px] leading-tight font-medium text-ink3", td = "border-t border-line py-2 text-right tabular-nums";
  return (
    <Panel pad={false} data-testid="funnel">
      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-end">
        <div>
          <div className="flex items-end gap-3"><b className="fig text-[clamp(64px,9vw,104px)] font-bold leading-[.85] tracking-tight" data-testid="fn-won"><N v={c.won} /></b><span className="text-[17px] font-semibold leading-tight">{T("clientes", "clients", "家客户")}<br />{T("em 12 meses", "in 12 months", "12 个月内")}</span></div>
          <p className="mt-4 text-[14px] text-ink2">{same ? T("É o plano: contatar " + pc(d.plan) + " do ICP.", "This is the plan: contact " + pc(d.plan) + " of the ICP.", "这是原计划：联系 " + pc(d.plan) + " 的 ICP 企业。")
            : <><b className="text-hot">{signed(c.won - p.won)}</b> {T("em relação ao plano de " + pc(d.plan) + ", que traz " + num(p.won) + ". Crescimento na aquisição: ", "against the " + pc(d.plan) + " plan, which brings " + num(p.won) + ". Acquisition growth: ", "家，对比 " + pc(d.plan) + " 计划的 " + num(p.won) + " 家。获客变化：")}<b className="text-ink">{(growth > 0 ? "+" : "−") + pc(Math.abs(growth), 2)}</b></>}</p>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <div className="flex items-baseline justify-between gap-3"><label htmlFor={id} className="text-[13.5px] font-semibold">{T("Quanto do ICP contatamos", "How much of the ICP we contact", "联系 ICP 企业的比例")}</label><b className="fig text-[22px] leading-none">{pc(cover)}</b></div>
            <input id={id} type="range" min={50} max={100} step={1} value={Math.round(cover * 100)} aria-valuetext={pc(cover)} onChange={(e) => setCover(+e.target.value / 100)} className="fn-range mt-2" style={{ "--p": (cover - 0.5) * 200 + "%" } as React.CSSProperties} />
            <Seg size="sm" value={String(cover)} onChange={(v) => setCover(+v)} options={[[String(d.plan), T("Plano ", "Plan ", "计划 ") + pc(d.plan)], [String(d.wide), T("Ampliado ", "Wider ", "扩大 ") + pc(d.wide)]]} />
          </div>
          <div><span className="text-[13.5px] font-semibold">{T("Tamanho do ICP, o cliente ideal", "Size of the ICP, our ideal customer", "ICP（理想客户）规模")}</span>
            <div role="group" className="mt-2 grid grid-cols-3 gap-0.5 rounded-lg bg-sunk p-0.5">{d.icp.map((n, i) => <button key={i} type="button" aria-pressed={sc === i} onClick={() => setSc(i)} className={cn("rounded-md px-2 py-1.5 text-center text-[12.5px] leading-tight transition", sc === i ? "bg-panel text-ink shadow-[0_1px_2px_rgba(0,0,0,.08)] ring-1 ring-line" : "text-ink2 hover:text-ink")}>{names[i]}<b className="fig block text-[15px]">{num(n)}</b></button>)}</div></div>
        </div>
      </div>

      <div className="border-t border-line px-5 py-4 sm:px-7">
        <ol>
          <Row label={T("Importadores brasileiros da China", "Brazilian importers from China", "从中国进口的巴西企业")} n={d.market} w={f(1)} rate={T("100% (MDIC, 2024)", "100% (MDIC, 2024)", "100%（MDIC，2024）")} tone="var(--line2)" />
          <Row label={T("Médias e grandes empresas", "Medium and large companies", "大中型企业")} n={d.midLarge} w={f(d.midLarge / d.market)} rate={of(d.midLarge / d.market, "dos importadores", "of importers", "占进口企业", 2)} tone={SOFT} />
          <Row label={T("ICP ideal", "Ideal ICP", "理想 ICP")} n={icp} w={f(icp / d.market)} rate={of(icp / d.midLarge, "das médias e grandes", "of medium and large", "占大中型企业", 2)} />
        </ol>
        {/* The scale changes here: the thin ICP bar above opens out to the full width below. */}
        <div className={cn(ROW, "-mt-1")}>
          <svg aria-hidden viewBox="0 0 100 40" preserveAspectRatio="none" className="col-span-2 block h-10 w-full md:order-2 md:col-span-1 md:col-start-2"><polygon points={`0,0 ${(icp / d.market) * 100},0 100,40 0,40`} fill="color-mix(in srgb, var(--brand) 18%, var(--panel))" /></svg>
          <span className="col-span-2 text-[12.5px] leading-tight text-ink3 md:order-4 md:col-span-2 md:col-start-3">{T("Daqui em diante, a barra cheia vale os " + num(icp) + " do ICP.", "From here on, a full bar is the " + num(icp) + " in the ICP.", "以下满格代表 " + num(icp) + " 家 ICP 企业。")}</span>
        </div>
        <ol>
          {step("contacted", T("Empresas contatadas", "Companies contacted", "已联系企业"), of(cover, "do ICP", "of the ICP", "占 ICP"))}
          {step("reply", T("Respondem ao contato", "Reply", "回复联系"), of(d.rates.reply, "das contatadas", "of those contacted", "占已联系"))}
          {step("meet", T("Agendam reunião online", "Book an online meeting", "预约线上会议"), of(d.rates.meet, "das respostas", "of replies", "占回复"))}
          {step("vip", T("Reuniões presenciais / VIP", "In-person / VIP meetings", "线下 / VIP 会议"), of(d.rates.vip, "das reuniões online", "of online meetings", "占线上会议"), { sub: true, tone: SOFT })}
          {step("poc", T("Negociação avançada / PoC", "Advanced negotiation / PoC", "深入谈判 / PoC"), of(d.rates.poc, "das reuniões online", "of online meetings", "占线上会议"))}
          {step("won", T("Clientes fechados", "Closed won / clients", "成交客户"), of(d.rates.won, "das negociações", "of negotiations", "占谈判"), { strong: true })}
        </ol>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-ink2">
          {cover > d.plan && !same && <><span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-[2px] bg-brand" />{T("Plano de ", "Plan at ", "计划 ") + pc(d.plan)}</span><span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-[2px]" style={{ background: "var(--s2)" }} />{T("Ganho com " + pc(cover), "Gain at " + pc(cover), pc(cover) + " 时的增量")}</span></>}
          {cover < d.plan && !same && <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-[2px] border border-dashed border-ink3" />{T("Plano de ", "Plan at ", "计划 ") + pc(d.plan)}</span>}
          <span>{T("As reuniões presenciais saem das online, com foco nas contas de maior valor.", "In-person meetings are a branch of the online ones, for the highest-value accounts.", "线下会议是线上会议的分支，重点面向高价值客户。")}</span>
        </div>
      </div>

      <div className="grid border-t border-line sm:grid-cols-3">{d.targets.map((t, i) => { const gap = t - c.won; return <div key={i} className={cn("px-5 py-4 sm:px-7", i > 0 && "border-t border-line sm:border-l sm:border-t-0")}>
        <div className="flex items-baseline justify-between gap-2"><span className="text-[13.5px] font-semibold">{goals[i]}</span><b className="fig text-[22px] leading-none">{num(t)}</b></div>
        <div aria-hidden className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-sunk"><div className="h-full rounded-full bg-brand transition-[width] duration-700 motion-reduce:transition-none" style={{ width: f(Math.min(1, c.won / t)) * 100 + "%" }} /></div>
        <div className={cn("mt-1.5 text-[12.5px]", gap <= 0 ? "font-semibold text-ok" : "text-ink2")}>{gap <= 0 ? T("Alcançada nesta projeção", "Reached in this projection", "本预测可达成") : T((gap === 1 ? "Falta " : "Faltam ") + num(gap), num(gap) + " short", "还差 " + num(gap)) + (full < t ? T(". Contatar 100% do ICP traria " + num(full), ". Contacting 100% of the ICP would bring " + num(full), "。联系全部 ICP 企业可获 " + num(full) + " 家") : "")}</div>
      </div>; })}</div>

      <div className="grid gap-x-10 gap-y-7 border-t border-line p-5 sm:p-7 lg:grid-cols-3">
        <div><h3 className="mb-2 text-[14.5px] font-bold">{T("Indicadores estratégicos", "Strategic indicators", "战略指标")}</h3>
          <dl className="text-[13.5px]">{kpis.map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-3 border-t border-line py-2"><dt className="text-ink2">{k}</dt><dd className="m-0 font-semibold tabular-nums">{v}</dd></div>)}</dl></div>
        <div><h3 className="mb-2 text-[14.5px] font-bold">{T("Ritmo para cumprir em 12 meses", "Pace to get there in 12 months", "12 个月达成所需节奏")}</h3>
          <table className="w-full border-collapse text-[13.5px]"><thead><tr><th className={cn(th, "pl-0 text-left")}>{T("Atividade", "Activity", "活动")}</th><th className={th}>{T("Por mês", "Monthly", "每月")}</th><th className={th}>{T("Por semana", "Weekly", "每周")}</th></tr></thead>
            <tbody>{pace.map(([k, v]) => <tr key={k}><td className={cn(td, "text-left text-ink2")}>{k}</td><td className={cn(td, "font-semibold")}>{avg(v / 12)}</td><td className={cn(td, "font-semibold")}>{avg(v / 52)}</td></tr>)}</tbody></table></div>
        <div><h3 className="mb-2 text-[14.5px] font-bold">{T("Clientes por cenário", "Clients by scenario", "各情景客户数")}</h3>
          <table className="w-full border-collapse text-[13.5px]"><thead><tr><th className={cn(th, "pl-0 text-left")}>ICP</th><th className={th}>{T("Clientes, ", "Clients, ", "客户，") + pc(d.plan)}</th><th className={th}>{T("Contatadas, ", "Contacted, ", "联系数，") + pc(d.wide)}</th><th className={th}>{T("Clientes, ", "Clients, ", "客户，") + pc(d.wide)}</th></tr></thead>
            <tbody>{d.icp.map((n, i) => { const w = counts(d, n, d.wide); return <tr key={i} className={i === sc ? "bg-brand-soft" : undefined}><td className={cn(td, "pl-1.5 text-left text-ink2")}>{names[i]}<br /><span className="text-[12.5px]">{num(n)}</span></td><td className={cn(td, "font-semibold")}>{num(counts(d, n, d.plan).won)}</td><td className={td}>{num(w.contacted)}</td><td className={cn(td, "pr-1.5 font-semibold")}>{num(w.won)}</td></tr>; })}</tbody></table>
          <p className="mt-3 text-[12.5px] leading-snug text-ink2">{T("Acompanhar junto: volume transacionado (TPV), margem cambial e recorrência.", "Track alongside: transacted volume (TPV), FX margin and recurrence.", "同时跟踪：交易额（TPV）、汇差利润与复购率。")}</p></div>
      </div>
      <p className="border-t border-line px-5 py-3.5 text-[12.5px] leading-snug text-ink2 sm:px-7">{T("São hipóteses de planejamento, calibradas para a meta comprometida e ainda sem validação no histórico da NexaPay. Contatar mais empresas supõe a mesma qualidade de lead e as mesmas conversões.", "These are planning assumptions, calibrated to the committed target and not yet validated against NexaPay's history. Contacting more companies assumes the same lead quality and conversion rates.", "以上为规划假设，按承诺目标校准，尚未经 NexaPay 历史数据验证。扩大联系范围时，假设线索质量与转化率不变。")}</p>
    </Panel>
  );
}

export function Funnel() {
  const [d, setD] = React.useState<FunnelData | null | undefined>(undefined);
  React.useEffect(() => { let live = true; loadFunnel().catch(() => null).then((x) => { if (live) setD(x); }); return () => { live = false; }; }, []);
  if (d === null || (d === undefined && !nx())) return null;
  return (
    <section id="rd-funnel" className="mb-12 scroll-mt-20">
      <SecHead className="mt-0" title={T("Funil de aquisição de clientes", "Sales acquisition funnel", "获客漏斗")} note={T("NexaPay Brasil: de todos os importadores aos clientes fechados em 12 meses. Mude o contato e veja o efeito em cada etapa.", "NexaPay Brasil: from every importer to clients signed in 12 months. Change the outreach and see the effect at each stage.", "NexaPay 巴西：从全部进口企业到 12 个月内的成交客户。调整联系比例，查看各阶段变化。")} />
      {d ? <View d={d} /> : <div className="h-[1950px] md:h-[1240px] rounded-[14px] border border-line bg-panel" />}
    </section>
  );
}
