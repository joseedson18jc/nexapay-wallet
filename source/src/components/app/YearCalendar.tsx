/** "2027 year calendar": the whole year on one page, with the holidays and the days José does not work. Data and rule: lib/calendar2027.ts. */
import React from "react";
import { cn } from "@/lib/utils";
import { T, TA, loc } from "@/lib/i18n";
import { BRIDGES, CAL_SRC, DAYS_OFF, HOLIDAYS, OPTIONAL, RUNS, SCOPES, WORKDAYS, YEAR, bridgeOn, daysUntil, holidayOn, isWeekend, nextOff, optionalOn, runOn, today, weekday, weeks } from "@/lib/calendar2027";
import { Panel, SafeLink, SecHead } from "./ui";

const HOL = "bg-[#ffc414] text-[#0b0b0b]", BRI = "bg-[#ff6a13] text-[#0b0b0b]", RUN = "bg-[color-mix(in_srgb,#ffc414_24%,var(--panel))]", OPT = "border-2 border-dashed border-[color:var(--ink3)]";
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc(), { ...o, timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
const wd = (d: string) => fmt(d, { weekday: "short" }).replace(".", "");
const dm = (d: string) => fmt(d, { day: "numeric", month: "short" }).replace(".", "");
const num = (d: string) => Number(d.slice(8));
const bridgeName = (d: string) => T("Emenda: ", "Bridge day: ", "桥假：") + TA(bridgeOn(d)!.of.n);

function describe(d: string): string {
  const h = holidayOn(d), o = optionalOn(d);
  return fmt(d, { weekday: "long", day: "numeric", month: "long" }) + (h ? ": " + TA(h.n) + T(", José não trabalha", ", José is off", "，José 休息") : bridgeOn(d) ? ": " + bridgeName(d) + T(", José não trabalha", ", José is off", "，José 休息") : o ? ": " + TA(o.n) : "");
}

function Month({ m, now }: { m: number; now: string }) {
  const first = `${YEAR}-${String(m + 1).padStart(2, "0")}-01`, name = fmt(first, { month: "long" }), ws = weeks(m), pre = first.slice(0, 7);
  const notes = [...HOLIDAYS.map((h) => ({ d: h.d, t: TA(h.n), c: HOL, s: h.scope === "nat" ? "" : TA(SCOPES[h.scope]) })), ...BRIDGES.map((b) => ({ d: b.d, t: bridgeName(b.d), c: BRI, s: "" })), ...OPTIONAL.map((o) => ({ d: o.d, t: TA(o.n), c: OPT, s: "" }))].filter((x) => x.d.startsWith(pre)).sort((a, b) => a.d.localeCompare(b.d));
  return <section data-testid="cal-month" className="flex flex-col rounded-[16px] border border-line bg-panel p-4">
    <h3 className="font-display text-[19px] font-bold leading-tight first-letter:uppercase">{name}</h3>
    <table className="mt-2.5 w-full table-fixed border-separate border-spacing-x-0 border-spacing-y-[3px] text-center tabular-nums">
      <caption className="sr-only">{name} {YEAR}</caption>
      <thead><tr>{[3, 4, 5, 6, 7, 8, 9].map((i) => { const d = `${YEAR}-01-0${i}`; return <th key={i} scope="col" abbr={fmt(d, { weekday: "long" })} className="pb-1 text-[11.5px] font-semibold text-ink3">{fmt(d, { weekday: "narrow" })}</th>; })}</tr></thead>
      <tbody>{ws.map((w, i) => <tr key={i}>{w.map((d, c) => {
        if (!d) return <td key={c} />;
        const h = holidayOn(d), b = bridgeOn(d), o = optionalOn(d), run = runOn(d);
        return <td key={c} data-date={d} data-off={h ? "holiday" : b ? "bridge" : undefined} className={cn("p-0", run && RUN, run && (run.from === d || c === 0 || num(d) === 1) && "rounded-l-[10px]", run && (run.to === d || c === 6 || w[c + 1] === null) && "rounded-r-[10px]")}>
          <span title={h || b || o ? describe(d) : undefined} aria-label={h || b || o ? describe(d) : undefined} role={h || b || o ? "img" : undefined}
            className={cn("mx-auto grid h-9 w-9 max-w-full place-items-center rounded-[10px] text-[14px]", h ? cn(HOL, "text-[15px] font-extrabold") : b ? cn(BRI, "text-[15px] font-extrabold") : cn(isWeekend(d) ? "text-ink3" : "font-medium text-ink", o && OPT), d === now && "outline outline-2 outline-offset-1 outline-[color:var(--ink)]")}>{num(d)}</span>
        </td>; })}</tr>)}</tbody>
    </table>
    <ul className="mt-auto grid gap-1.5 border-t border-line pt-3 text-[13px] leading-snug">
      {notes.length ? notes.map((x) => <li key={x.d} className="flex items-start gap-2"><span aria-hidden className={cn("mt-[3px] h-3 w-3 flex-none rounded-[4px]", x.c)} /><span><b className="font-semibold tabular-nums">{num(x.d)} {wd(x.d)}</b> <span className="text-ink2">{x.t}</span>{x.s && <span className="block text-[12px] text-ink3">{x.s}</span>}</span></li>)
        : <li className="text-ink3">{T("Sem feriados", "No holidays", "无节假日")}</li>}
    </ul>
  </section>;
}

export default function YearCalendar() {
  const now = today(), nx = nextOff(), left = nx ? daysUntil(nx) : 0, nxName = nx ? (holidayOn(nx) ? TA(holidayOn(nx)!.n) : bridgeName(nx)) : "";
  const hols = DAYS_OFF.filter((d) => holidayOn(d)).length;
  const facts: [React.ReactNode, string][] = [
    [DAYS_OFF.length, T(`dias úteis de folga: ${hols} de feriado e ${BRIDGES.length} de emenda`, `weekdays off: ${hols} holidays and ${BRIDGES.length} bridge days`, `个工作日休息：${hols} 天节假日、${BRIDGES.length} 天桥假`)],
    [RUNS.length, T("fins de semana prolongados", "long weekends", "个长周末")],
    [WORKDAYS, T("dias de trabalho no ano", "working days in the year", "个全年工作日")],
    [nx ? left : "–", nx ? (left === 0 ? T("Hoje é folga: ", "Off today: ", "今天休息：") + nxName : T(`dias até a próxima folga de 2027: ${nxName}, ${dm(nx)}`, `days to the next day off in 2027: ${nxName}, ${dm(nx)}`, `天后为 2027 年下一个休息日：${nxName}，${dm(nx)}`)) : T("sem mais folgas no ano", "no more days off this year", "今年已无休息日")],
  ];
  const legend: [string, string][] = [[HOL, T("Feriado: José não trabalha", "Holiday: José is off", "节假日：José 休息")], [BRI, T("Emenda: José não trabalha", "Bridge day: José is off", "桥假：José 休息")], [RUN, T("Fim de semana prolongado", "Long weekend", "长周末")], [OPT, T("Folga só em órgãos públicos: José trabalha", "Public offices only: José works", "仅政府部门放假：José 上班")]];
  return <div>
    <h1 className="font-display text-[28px] font-bold leading-tight sm:text-[32px]">{T("Calendário 2027", "2027 year calendar", "2027 年日历")}</h1>
    <p className="mt-1.5 max-w-[74ch] text-[15px] leading-relaxed text-ink2">{T(
      "Os feriados do Brasil, do estado e da cidade de São Paulo, e os dias em que o José não trabalha. Feriado na terça libera a segunda; feriado na quinta libera a sexta.",
      "Holidays in Brazil, São Paulo state and São Paulo city, and the days José does not work. A Tuesday holiday also frees the Monday; a Thursday holiday also frees the Friday.",
      "巴西全国、圣保罗州及圣保罗市的节假日，以及 José 不上班的日子。周二放假则周一同休；周四放假则周五同休。")}</p>

    <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 rounded-[18px] bg-[#0b0b0b] p-5 text-white sm:p-6 lg:grid-cols-4" data-testid="cal-facts">
      {facts.map(([v, t], i) => <div key={i} className="flex flex-col-reverse justify-end"><dt className="mt-1 text-[13px] leading-snug text-white/80">{t}</dt><dd className="fig text-[38px] font-extrabold leading-none text-[#ffc414]">{v}</dd></div>)}
    </dl>

    <h2 className="sr-only">{T("O ano, mês a mês", "The year, month by month", "全年各月")}</h2>
    <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px]" aria-label={T("Legenda", "Legend", "图例")}>{legend.map(([c, t]) => <li key={t} className="flex items-center gap-2"><span aria-hidden className={cn("h-4 w-4 rounded-[5px]", c)} />{t}</li>)}</ul>
    <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 12 }, (_, m) => <Month key={m} m={m} now={now} />)}</div>

    <SecHead title={T("Fins de semana prolongados", "Long weekends", "长周末")} note={T("Bons para descansar; ruins para marcar reunião no Brasil.", "Good for rest; bad for booking meetings in Brazil.", "适合休息，不宜在巴西安排会议。")} />
    <Panel className="!py-1.5" data-testid="cal-runs"><ul className="lg:columns-2 lg:gap-10">{RUNS.map((r) => <li key={r.from} className="grid break-inside-avoid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-line py-2.5 text-[13.5px]">
      <span><b className="font-semibold">{wd(r.from)} {dm(r.from)} {T("a", "to", "至")} {wd(r.to)} {dm(r.to)}</b><span className="block text-ink2">{weekday(r.hol[0].d) === 1 && r.hol.length > 1 ? T("Carnaval", "Carnival", "狂欢节") : TA(r.hol[0].n)}</span></span>
      <span className={cn("rounded-full px-2.5 py-0.5 text-[12.5px] font-bold", r.days > 3 ? HOL : "bg-sunk text-ink2")}>{r.days} {T("dias", "days", "天")}</span></li>)}</ul></Panel>

    <div className="mt-8 max-w-[90ch] text-[12.5px] leading-relaxed text-ink3">
      <p>{T("Feriados conforme o ", "Holidays follow ", "节假日依据")}<SafeLink href={CAL_SRC.city} className="underline underline-offset-2">{T("Decreto 65.814/26 da cidade de São Paulo", "São Paulo city decree 65.814/26", "圣保罗市第 65.814/26 号法令")}</SafeLink>{T(
        `, de 17 dez 2026. O Carnaval não é feriado por lei; aqui conta como folga. Os `, `, of 17 Dec 2026. Carnival is not a holiday by law; here it counts as days off. The `, `（2026 年 12 月 17 日）。狂欢节并非法定假日，此处按休息日计算。`)}<SafeLink href={CAL_SRC.optional} className="underline underline-offset-2">{T("pontos facultativos", "optional days", "可选假日")}</SafeLink>{T(
        ` são previsão: a portaria federal de 2027 ainda não tinha saído em 22 dez 2026. Três feriados caem no sábado e não dão folga extra.`,
        ` are a forecast: the federal ordinance for 2027 was not out on 22 Dec 2026. Three holidays fall on a Saturday and give no extra day off.`,
        `为预测：截至 2026 年 12 月 22 日，2027 年联邦条例尚未公布。另有三个节假日逢周六，不另补休。`)}</p>
    </div>
  </div>;
}
