/**
 * "Events": the 2027 conferences, fairs and dinners worth NexaPay's time, each with a summary, a photo and what we go for
 * (sales, partnerships, networking, return). Data, sources and photo credits: lib/events.ts.
 */
import React from "react";
import { CalendarDays, ExternalLink, Link2, MapPin, Plane, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, getLang, loc, num } from "@/lib/i18n";
import { go } from "@/lib/store";
import { assetUrl } from "@/lib/locked";
import { all, ranked, revBrl } from "@/lib/radar";
import { BEST, CHECKED, CONFS, COSTS, EVENTS, GOALS, LEVELS, PHOTOS, dated, daysTo, isPast, nextMustGo, photoPage, sameDays, todo, evBy, type Ev, type Goal, type Level } from "@/lib/events";
import { Chip, Panel, Pills, SafeLink, SecHead, Seg } from "./ui";
import { EventPlan, usePlan } from "./EventPlan";
import { nextPlanned, planned, type EventPlan as Plan } from "@/lib/eventplan";

const LV: Level[] = [1, 2, 3, 4];
const GK = Object.keys(GOALS) as Goal[];
const FILTERS = GK.filter((g) => EVENTS.some((e) => e.best.includes(g)));
const utc = (iso: string) => new Date(iso + "T00:00:00Z");
const MON = { pt: "jan fev mar abr mai jun jul ago set out nov dez".split(" "), en: "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ") };
/** "21 a 23 set 2027", "21–23 Sep 2027" or "2027年9月21日至23日", as the texts on the page write dates. */
export function range(e: Pick<Ev, "from" | "to">): string {
  if (!e.from) return "";
  const [y, m, d] = e.from.split("-").map(Number), [y2, m2, d2] = (e.to || e.from).split("-").map(Number), one = e.from === (e.to || e.from), l = getLang();
  if (l === "zh") return `${y}年${m}月${d}日` + (one ? "" : "至" + (m2 === m ? "" : m2 + "月") + d2 + "日");
  const M = MON[l];
  return one ? `${d} ${M[m - 1]} ${y}` : m2 === m ? `${d}${l === "pt" ? " a " : "–"}${d2} ${M[m - 1]} ${y}` : `${d} ${M[m - 1]} ${l === "pt" ? "a" : "–"} ${d2} ${M[m2 - 1]} ${y2}`;
}
const monthOf = (iso: string) => new Intl.DateTimeFormat(loc(), { month: "long", year: "numeric", timeZone: "UTC" }).format(utc(iso));
const listOf = (xs: string[]) => new Intl.ListFormat(loc(), { style: "long", type: "conjunction" }).format(xs);
const short = (e: Ev) => TA(e.s || e.n);
const stop = () => T(".", ".", "。");
/** With a plan open (signed in), which cards are in it; the others are marked as reference. Without one, the page shows the levels. */
const PlanCtx = React.createContext<{ d: Plan; ids: Set<string> } | null>(null);
const useRole = (e: Ev): "plan" | "ref" | null => { const p = React.useContext(PlanCtx); return p ? (p.ids.has(e.id) ? "plan" : "ref") : null; };
const REF = () => T("Referência", "Reference", "参考"), INPLAN = () => T("No plano", "In the plan", "计划内");
const rankOf = (e: Ev) => EVENTS.filter((x) => x.lv === e.lv).indexOf(e) + 1;

/** The event's photo. The file is only fetched (and, on the closed site, decrypted) when the card comes near the screen. */
function Photo({ e, className }: { e: Ev; className?: string }) {
  const role = useRole(e), [src, setSrc] = React.useState(""), ref = React.useRef<HTMLDivElement>(null), p = PHOTOS[e.id];
  React.useEffect(() => {
    let on = true;
    const load = () => { assetUrl("events/" + e.id + ".webp").then((u) => { if (on) setSrc(u); }).catch(() => { /* the caption stays */ }); };
    if (typeof IntersectionObserver === "undefined" || !ref.current) { load(); return () => { on = false; }; }
    const io = new IntersectionObserver((x) => { if (x.some((i) => i.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: "600px" });
    io.observe(ref.current);
    return () => { on = false; io.disconnect(); };
  }, [e.id]);
  return <div ref={ref} className={cn("relative aspect-video overflow-hidden bg-[#0b0b0b]", className)}>
    {src && <img src={src} alt={TA(p.what)} width={720} height={405} className="absolute inset-0 h-full w-full object-cover" onError={() => setSrc("")} />}
    <span aria-hidden={!!src} className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-7 text-[11.5px] leading-snug text-white">{TA(p.what)}</span>
    {role && <span className={cn("absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[12px] font-bold leading-4", role === "plan" ? "bg-[#ffc414] text-[#0b0b0b]" : "bg-black/75 text-white")} data-testid={"event-role-" + role}>{role === "plan" ? INPLAN() : REF()}</span>}
    {!role && e.lv === 1 && <span className="absolute left-2.5 top-2.5 grid h-7 min-w-7 place-items-center rounded-full bg-[#ffc414] px-2 font-display text-[14px] font-extrabold text-[#0b0b0b]" title={T("Ordem de prioridade", "Priority order", "优先顺序")}>{rankOf(e)}</span>}
  </div>;
}

function Facts({ e, className }: { e: Ev; className?: string }) {
  const li = "flex items-start gap-1.5", ic = "mt-[3px] h-3.5 w-3.5 flex-none text-ink3";
  return <ul className={cn("grid gap-1 text-[13px] leading-snug text-ink2", className)}>
    <li className={li}><CalendarDays className={ic} /><span>{e.from && <b className="font-semibold text-ink">{range(e)}</b>}{e.from && e.when && " · "}{e.when && TA(e.when)}</span></li>
    <li className={li}><MapPin className={ic} /><span>{TA(e.city)}{e.venue && " · " + TA(e.venue)}</span></li>
    <li className={li}><Plane className={ic} /><span>{TA(COSTS[e.cost])}</span></li>
  </ul>;
}

/** Accounts of our radar in the sectors this event gathers. Nobody has confirmed they attend. */
function Accounts({ e }: { e: Ev }) {
  if (!e.sec) return null;
  const ps = ranked().filter((p) => e.sec!.includes(p.sector)); if (!ps.length) return null;
  const top = ps.slice(0, 3), more = ps.length - top.length;
  return <p className="text-[12.5px] leading-relaxed text-ink2" data-testid="event-accounts">
    {T("Contas do radar nesses setores: ", "Radar accounts in these sectors: ", "雷达中该行业的客户：")}
    {top.map((p, i) => <React.Fragment key={p.id}>{i > 0 && T(", ", ", ", "、")}<button type="button" onClick={() => go({ page: "radar", sel: p.id })} className="font-semibold text-ink underline decoration-[color:var(--line2)] underline-offset-2 hover:decoration-current">{p.name}</button></React.Fragment>)}
    {more > 0 && T(` e mais ${more}`, ` and ${more} more`, ` 等，另有 ${more} 家`)}{stop()}
  </p>;
}

function Links({ e }: { e: Ev }) {
  const a = "inline-flex items-center gap-1 rounded-full border border-line2 px-3 py-1 text-[12.5px] font-semibold hover:border-ink";
  const srcs = e.src ? [e.src].flat() : [];
  return <div className="flex flex-wrap items-center gap-1.5">
    <SafeLink href={e.url} className={a}><ExternalLink className="h-3.5 w-3.5" />{e.off === false ? T("Página de referência", "Reference page", "参考页面") : T("Site oficial", "Official site", "官网")}</SafeLink>
    {srcs.map((u, i) => <SafeLink key={u} href={u} className="px-1.5 text-[12.5px] font-semibold text-ink2 underline decoration-[color:var(--line2)] underline-offset-2">{T("Fonte", "Source", "来源")}{srcs.length > 1 && " " + (i + 1)}</SafeLink>)}
  </div>;
}

function DateChip({ e }: { e: Ev }) {
  const past = isPast(e);
  return <Chip tone={past ? "mute" : e.part ? "warn" : e.conf === "site" ? "ok" : e.conf === "org" ? "info" : e.conf === "sec" ? "warn" : "mute"}>{past ? T("Já aconteceu", "Already held", "已结束") : TA(e.part || CONFS[e.conf])}</Chip>;
}

/** Events on the same days: the ones that go together, and the ones that compete. */
function SameDays({ e }: { e: Ev }) {
  const xs = sameDays(e), good = xs.filter((x) => e.pair?.includes(x.id)), bad = xs.filter((x) => !e.pair?.includes(x.id)), p = "flex items-start gap-1.5 text-[12.5px] leading-snug text-ink2", i = "mt-[2px] h-3.5 w-3.5 flex-none";
  return <>
    {good.length > 0 && <span className={p}><Link2 className={cn(i, "text-ok")} /><span>{T("Dá para juntar: ", "Can be combined with ", "可一并参加：")}{listOf(good.map(short))}{stop()}</span></span>}
    {bad.length > 0 && <span className={p}><TriangleAlert className={cn(i, "text-warn")} /><span>{T("Mesmos dias: ", "Same days as ", "日期重叠：")}{listOf(bad.map(short))}{stop()}</span></span>}
  </>;
}

const Why = ({ e, two }: { e: Ev; two?: boolean }) => <dl className={cn("grid gap-x-6 gap-y-2.5 border-t border-line pt-3", two && "sm:grid-cols-2")}>
  {e.why.map(([g, t]) => <div key={g}><dt className="text-[12.5px] font-bold">{TA(GOALS[g])}</dt><dd className="mt-0.5 text-[13px] leading-relaxed text-ink2">{TA(t)}</dd></div>)}
</dl>;

const Head = ({ e, big }: { e: Ev; big?: boolean }) => { const role = useRole(e); return <div>
  <h3 className={cn("font-bold leading-tight", big ? "text-[18px]" : "text-[16px]")}>{TA(e.n)}{!role && e.pick && <span className="ml-2 inline-block rounded-full bg-[#ffc414] px-2 py-0.5 align-middle text-[11.5px] font-bold leading-4 text-[#0b0b0b]">{T("Sugestão", "Our pick", "推荐")}</span>}</h3>
  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink2">{TA(e.sum)}</p>
</div>; };

/** Must-go events: photo, date and links on the left; what we gain and how to go on the right. */
function Wide({ e }: { e: Ev }) {
  const role = useRole(e);
  const foot = (c: string) => <div className={cn("flex flex-wrap items-center justify-between gap-2", c)}><Links e={e} /><DateChip e={e} /></div>;
  return <article id={"ev-" + e.id} data-testid="event-card" className="scroll-mt-20 overflow-hidden rounded-[14px] border border-line bg-panel md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
    <div><Photo e={e} /><div className="hidden gap-4 p-5 md:grid"><Facts e={e} />{foot("")}</div></div>
    <div className="flex min-w-0 flex-col gap-3 p-4 sm:p-5">
      <Head e={e} big /><Facts e={e} className="md:hidden" /><Why e={e} two />
      {e.act && <p className="rounded-[10px] bg-sunk px-3 py-2.5 text-[13px] leading-relaxed"><b>{role === "ref" ? T("Se formos: ", "If we go: ", "如参加：") : T("Como ir: ", "How to go: ", "参加方式：")}</b>{TA(e.act)}</p>}
      <SameDays e={e} /><Accounts e={e} />{foot("md:hidden")}
    </div>
  </article>;
}

function Card({ e }: { e: Ev }) {
  return <article id={"ev-" + e.id} data-testid="event-card" className="flex scroll-mt-20 flex-col overflow-hidden rounded-[14px] border border-line bg-panel">
    <Photo e={e} />
    <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
      <Head e={e} /><Facts e={e} /><Why e={e} /><SameDays e={e} /><Accounts e={e} />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1"><Links e={e} /><DateChip e={e} /></div>
    </div>
  </article>;
}

function Calendar({ list, open }: { list: Ev[]; open: (id: string) => void }) {
  const plan = React.useContext(PlanCtx), strong = (e: Ev) => (plan ? plan.ids.has(e.id) : e.lv === 1 || !!e.pick);
  const ds = dated().filter((e) => list.includes(e)), months = [...new Set(ds.map((e) => e.from!.slice(0, 7)))], none = list.filter((e) => !e.from);
  const row = (e: Ev) => <li key={e.id} className="grid gap-x-4 gap-y-0.5 border-t border-line py-2.5 first:border-t-0 sm:grid-cols-[170px_minmax(0,1fr)_auto] sm:items-center">
      <span className="text-[13px] font-semibold tabular-nums">{range(e) || (e.when ? TA(e.when) : "")}</span>
      <span className="min-w-0 text-[13.5px]"><button type="button" onClick={() => open(e.id)} className="text-left font-semibold underline decoration-[color:var(--line2)] underline-offset-2 hover:decoration-current">{TA(e.n)}</button> <span className="text-ink2">· {TA(e.city)}</span>
        {e.from && e.when && <span className="block text-[12.5px] text-ink2">{TA(e.when)}</span>}
        {sameDays(e).length > 0 && <span className="mt-0.5 grid gap-0.5"><SameDays e={e} /></span>}</span>
      <span className={cn("w-fit whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold", strong(e) ? "bg-[#ffc414] text-[#0b0b0b]" : "bg-sunk text-ink2")}>{plan ? (strong(e) ? INPLAN() : REF()) : e.pick ? T("Sugestão", "Our pick", "推荐") : TA(LEVELS[e.lv].s)}</span>
    </li>;
  return <div className="mt-6 grid gap-6" data-testid="event-calendar">
    {months.map((m) => <section key={m}><h2 className="mb-2 text-[17px] font-bold first-letter:uppercase">{monthOf(m + "-01")}</h2><Panel className="!py-1.5"><ul>{ds.filter((e) => e.from!.startsWith(m)).map(row)}</ul></Panel></section>)}
    {none.length > 0 && <section><h2 className="mb-2 text-[17px] font-bold">{T("Sem data de 2027 anunciada", "No 2027 date announced yet", "2027 年日期未公布")}</h2><Panel className="!py-1.5"><ul>{none.map(row)}</ul></Panel></section>}
  </div>;
}

/** Yearly revenue of the middle account of our core ICP, with the radar's current assumptions. */
export function clientWorth(): number {
  const v = all().filter((p) => p.tier === "core").map(revBrl).sort((a, b) => a - b);
  return v.length ? v[Math.floor(v.length / 2)] : 0;
}

export default function Events() {
  const [view, setView] = React.useState<"pri" | "cal">("pri"), [goal, setGoal] = React.useState<Goal | "all">("all"), [to, setTo] = React.useState<string | null>(null);
  const list = EVENTS.filter((e) => goal === "all" || e.best.includes(goal)), next = nextMustGo(), left = next ? daysTo(next.from!) : 0, worth = Math.round(clientWorth() / 1e4) * 10;
  const plan = usePlan(), ctx = React.useMemo(() => (plan ? { d: plan, ids: planned(plan) } : null), [plan]);
  const now = todo().filter((x) => !ctx || ctx.ids.has(x.id)), first = plan && nextPlanned(plan, new Date().toISOString().slice(0, 10));
  const open = (id: string) => { setGoal("all"); setView("pri"); setTo(id); };
  React.useEffect(() => { if (view === "pri" && to) { document.getElementById("ev-" + to)?.scrollIntoView({ block: "start" }); setTo(null); } }, [view, to]);
  const tiles: [string, string][] = [
    [String(EVENTS.length), T("eventos nesta lista", "events on this list", "场活动入选")],
    plan ? [String(plan.groups[0].items.length), plan.approved ? T("no plano", "in the plan", "场在计划内") : T("no plano, à espera de autorização", "in the plan, awaiting authorisation", "场在计划内，待批准")]
      : [String(EVENTS.filter((e) => e.lv === 1).length), T("a que devemos ir com certeza", "we must go to", "场必须参加")],
    [String(EVENTS.filter((e) => e.cost === 1).length), T("em São Paulo, sem voo", "in São Paulo, no flight", "场在圣保罗，无需机票")],
    first ? [String(daysTo(first.on!)), T("dias até " + first.n[0], "days until " + first.n[1], "天后：" + first.n[2])]
      : [next ? String(left) : "–", next ? T("dias até " + (next.s ? "a " : "") + (next.s || next.n)[0], "days until " + (next.s || next.n)[1], "天后：" + (next.s || next.n)[2]) : T("nenhum com data à frente", "none dated ahead", "暂无后续日期")],
  ];
  const pays = (c: string) => worth > 0 && <Panel className={c} data-testid="event-worth"><h2 className="text-[15px] font-bold">{T("Quando a ida se paga", "When a trip pays for itself", "何时回本")}</h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink2">{T(
          `Uma conta do ICP central vale cerca de R$ ${num(worth)} mil de receita por ano. Compare com o custo da viagem ou do estande. É a mediana do radar, com as premissas de lá; não é resultado real.`,
          `One core-ICP account is worth about R$${num(worth)}K in revenue a year. Weigh that against the cost of the trip or booth. It is the radar's median under its own assumptions, not an actual result.`,
          `一家核心理想客户（ICP）每年约带来 ${num(worth / 10)} 万雷亚尔收入，可与差旅或展位成本对比。该数为雷达按其假设得出的中位数，并非实际业绩。`)}</p></Panel>;
  return <PlanCtx.Provider value={ctx}><div>
    <h1 className="font-display text-[28px] font-bold leading-tight sm:text-[32px]">{T("Eventos de 2027", "2027 events", "2027 年活动")}</h1>
    <p className="mt-1.5 max-w-[74ch] text-[15px] leading-relaxed text-ink2">{T(
      "Conferências, feiras e jantares em que a NexaPay encontra quem importa da Ásia, quem vende para a América Latina e os parceiros do pagamento. Em cada um, o que ganhamos ao ir.",
      "Conferences, fairs and dinners where NexaPay meets those who import from Asia, those who sell to Latin America and the partners behind the payment. For each one, what we gain by going.",
      "NexaPay 可在这些会议、展会与晚宴上结识自亚洲进口的企业、面向拉美销售的卖家以及支付合作方。每场活动均说明参加的收益。")}</p>

    {plan && <EventPlan d={plan} />}

    <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="event-tiles">
      {tiles.map(([v, t], i) => <div key={i} className={cn("rounded-[14px] border p-3.5", i === 1 ? "border-transparent bg-[#0b0b0b] text-white" : "border-line bg-panel")}>
        <b className={cn("fig block text-[26px] leading-tight", i === 1 && "text-[#ffc414]")}>{v}</b><span className={cn("text-[12.5px] leading-snug", i === 1 ? "text-white/80" : "text-ink2")}>{t}</span></div>)}
    </div>

    <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      {now.length > 0 && <Panel className="!border-[color:var(--brand)]" data-testid="event-todo"><h2 className="text-[15px] font-bold">{T("Fazer agora", "Do now", "现在要做")}</h2>
        <ul className="mt-2 grid gap-2">{now.map((x) => <li key={x.id} className="text-[13.5px] leading-relaxed"><button type="button" onClick={() => open(x.id)} className="text-left font-semibold underline decoration-[color:var(--line2)] underline-offset-2 hover:decoration-current">{TA(evBy(x.id).n)}</button><span className="block text-ink2">{TA(x.t)}{plan && !plan.approved && T(" Só depois da autorização.", " Only after the authorisation.", "须待批准后进行。")}</span></li>)}</ul></Panel>}
      {pays("hidden lg:block")}
    </div>

    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <Pills value={goal} onChange={(v) => setGoal(v as Goal | "all")} items={[["all", T("Todos", "All", "全部"), EVENTS.length], ...FILTERS.map((g) => [g, TA(BEST[g]), EVENTS.filter((e) => e.best.includes(g)).length] as [string, string, number])]} />
      <Seg value={view} onChange={setView} options={[["pri", T("Por prioridade", "By priority", "按优先级")], ["cal", T("Por data", "By date", "按日期")]]} />
    </div>

    {view === "cal" ? <Calendar list={list} open={open} />
      : ctx ? ([true, false] as const).map((inPlan, i) => {
        const xs = list.filter((e) => ctx.ids.has(e.id) === inPlan).sort((a, b) => (inPlan ? a.from!.localeCompare(b.from!) : 0)), big = xs.filter((e) => inPlan || e.lv === 1), small = xs.filter((e) => !big.includes(e));
        const title = inPlan ? (plan!.approved ? INPLAN() : T("No plano, à espera de autorização", "In the plan, awaiting authorisation", "计划内，待批准")) : T("Referência, fora do plano", "Reference, outside the plan", "参考，计划外");
        return xs.length > 0 && <section key={String(inPlan)} aria-label={title} data-testid={inPlan ? "events-plan" : "events-reference"}>
          <SecHead title={title} note={inPlan ? plan!.cards && TA(plan!.cards) : T("Ficam aqui para consulta. Não há ida prevista a nenhum deles.", "Kept here to look up. We do not plan to attend any of them.", "仅供查阅，目前没有参加计划。")} className={i === 0 ? "mt-8" : undefined} />
          <div className="grid gap-4">{big.map((e) => <Wide key={e.id} e={e} />)}</div>
          {small.length > 0 && <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-3", big.length > 0 && "mt-4")}>{small.map((e) => <Card key={e.id} e={e} />)}</div>}
        </section>;
      })
      : LV.filter((l) => list.some((e) => e.lv === l)).map((l, i) => <section key={l} aria-label={TA(LEVELS[l].l)}>
        <SecHead title={TA(LEVELS[l].l)} note={TA(LEVELS[l].note)} className={i === 0 ? "mt-8" : undefined} />
        <div className={cn("grid gap-4", l > 1 && "sm:grid-cols-2 xl:grid-cols-3")}>{list.filter((e) => e.lv === l).map((e) => l === 1 ? <Wide key={e.id} e={e} /> : <Card key={e.id} e={e} />)}</div>
      </section>)}

    {pays("mt-10 lg:hidden")}
    <div className="mt-10 text-[12.5px] leading-relaxed text-ink3">
      <p className="max-w-[90ch]">{T(
        `Fontes públicas consultadas em ${range({ from: CHECKED })}. Os níveis e motivos são leitura nossa; os números de público são dos organizadores ou da imprensa. Nenhum organizador ou empresa foi contatado, e nada está inscrito ou pago. Confirme a data no site oficial antes de comprar.`,
        `Public sources checked on ${range({ from: CHECKED })}. Levels and reasons are our own reading; audience figures come from organizers or the press. No organizer or company was contacted, and nothing is booked or paid. Confirm the date on the official site before buying.`,
        `公开来源查阅于 ${range({ from: CHECKED })}。级别与理由为我们的判断；人数数据来自主办方或媒体。未联系任何主办方或企业，亦未报名或付款。购票前请在官网确认日期。`)}</p>
      <details className="mt-3" data-testid="photo-credits"><summary className="cursor-pointer font-semibold text-ink2">{T("Créditos das fotos", "Photo credits", "图片来源")}</summary>
        <p className="mt-2">{T("As fotos mostram o local, a cidade ou o tema, não a edição de 2027. Vêm do Wikimedia Commons, recortadas e reduzidas.", "The photos show the venue, the city or the subject, not the 2027 edition. They come from Wikimedia Commons, cropped and resized.", "图片展示场馆、城市或主题，并非 2027 年活动现场。均来自 Wikimedia Commons，经裁剪与缩小。")}</p>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">{EVENTS.map((e) => { const p = PHOTOS[e.id]; return <li key={e.id}>{TA(p.what)}: <SafeLink href={photoPage(p)} className="underline underline-offset-2">{p.by}</SafeLink>, {p.lic}</li>; })}</ul></details>
    </div>
  </div></PlanCtx.Provider>;
}
