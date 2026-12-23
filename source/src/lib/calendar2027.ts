/**
 * The 2027 calendar page: holidays that apply to José in São Paulo (national, state and city), and the days he is off.
 * Rule: a holiday on a Tuesday also frees the Monday before it; one on a Thursday also frees the Friday after it.
 * Checked on 22 Dec 2026. Holidays: São Paulo city decree 65.814/26 (17 Dec 2026). Optional days: forecast, because the
 * federal ordinance for 2027 was not out yet; when it is, check `optional` and Carnival.
 */
import type { L3 } from "./i18n";

export const YEAR = 2027;
export const CAL_SRC = {
  city: "https://prefeitura.sp.gov.br/w/prefeitura-de-s%C3%A3o-paulo-divulga-calend%C3%A1rio-de-feriados-e-pontos-facultativos-para-2027",
  optional: "https://feriados.net.br/2027/",
};
export type Scope = "nat" | "faith" | "state" | "city" | "custom";
export const SCOPES: Record<Scope, L3> = {
  nat: ["Nacional", "National", "全国"],
  faith: ["Religioso, observado em todo o país", "Religious, observed nationwide", "宗教节日，全国普遍放假"],
  state: ["Estado de São Paulo", "São Paulo state", "圣保罗州"],
  city: ["Cidade de São Paulo", "São Paulo city", "圣保罗市"],
  custom: ["Não é feriado por lei, mas José não trabalha", "Not a holiday by law, but José is off", "非法定假日，但 José 休息"],
};
export interface Holiday { d: string; n: L3; scope: Scope }
/** Days off. Carnival is not a holiday by law, but offices and banks close, so José is off. */
export const HOLIDAYS: Holiday[] = [
  { d: "2027-01-01", scope: "nat", n: ["Ano Novo", "New Year's Day", "元旦"] },
  { d: "2027-01-25", scope: "city", n: ["Aniversário de São Paulo", "São Paulo City Day", "圣保罗建城日"] },
  { d: "2027-02-08", scope: "custom", n: ["Carnaval, segunda", "Carnival Monday", "狂欢节（周一）"] },
  { d: "2027-02-09", scope: "custom", n: ["Carnaval, terça", "Carnival Tuesday", "狂欢节（周二）"] },
  { d: "2027-03-26", scope: "faith", n: ["Sexta-feira Santa", "Good Friday", "耶稣受难日"] },
  { d: "2027-04-21", scope: "nat", n: ["Tiradentes", "Tiradentes Day", "蒂拉登特斯日"] },
  { d: "2027-05-01", scope: "nat", n: ["Dia do Trabalho", "Labour Day", "劳动节"] },
  { d: "2027-05-27", scope: "city", n: ["Corpus Christi", "Corpus Christi", "基督圣体节"] },
  { d: "2027-07-09", scope: "state", n: ["Revolução de 1932", "1932 Revolution Day", "1932 年护宪革命纪念日"] },
  { d: "2027-09-07", scope: "nat", n: ["Independência do Brasil", "Independence Day", "巴西独立日"] },
  { d: "2027-10-12", scope: "nat", n: ["Nossa Senhora Aparecida", "Our Lady of Aparecida", "阿帕雷西达圣母日"] },
  { d: "2027-11-02", scope: "nat", n: ["Finados", "All Souls' Day", "亡灵节"] },
  { d: "2027-11-15", scope: "nat", n: ["Proclamação da República", "Republic Day", "共和国日"] },
  { d: "2027-11-20", scope: "nat", n: ["Consciência Negra", "Black Awareness Day", "黑人觉醒日"] },
  { d: "2027-12-25", scope: "nat", n: ["Natal", "Christmas Day", "圣诞节"] },
];
/** Marked, but José works: half days, or for civil servants only. */
export const OPTIONAL: { d: string; n: L3 }[] = [
  { d: "2027-02-10", n: ["Quarta de Cinzas: órgãos públicos só à tarde", "Ash Wednesday: public offices open in the afternoon only", "圣灰星期三：政府部门仅下午办公"] },
  { d: "2027-10-28", n: ["Dia do Servidor: folga só no setor público", "Civil Servants' Day: only the public sector is off", "公务员日：仅公共部门放假"] },
  { d: "2027-12-24", n: ["Véspera de Natal: órgãos públicos só de manhã", "Christmas Eve: public offices open in the morning only", "平安夜：政府部门仅上午办公"] },
  { d: "2027-12-31", n: ["Véspera de Ano Novo: órgãos públicos só de manhã", "New Year's Eve: public offices open in the morning only", "跨年夜：政府部门仅上午办公"] },
];

const utc = (iso: string) => new Date(iso + "T00:00:00Z");
export const addDays = (iso: string, n: number) => { const x = utc(iso); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/** 0 = Sunday. */
export const weekday = (iso: string) => utc(iso).getUTCDay();
export const isWeekend = (iso: string) => weekday(iso) % 6 === 0;

export interface Bridge { d: string; of: Holiday }
/** The bridge days the rule adds: Monday before a Tuesday holiday, Friday after a Thursday one. */
export function bridges(hs: Holiday[] = HOLIDAYS): Bridge[] {
  const has = new Set(hs.map((h) => h.d));
  return hs.flatMap((h) => { const w = weekday(h.d), d = w === 2 ? addDays(h.d, -1) : w === 4 ? addDays(h.d, 1) : ""; return d && !has.has(d) ? [{ d, of: h }] : []; });
}
export const BRIDGES = bridges();
export const holidayOn = (d: string) => HOLIDAYS.find((h) => h.d === d);
export const bridgeOn = (d: string) => BRIDGES.find((b) => b.d === d);
export const optionalOn = (d: string) => OPTIONAL.find((o) => o.d === d);
export const isOff = (d: string) => !!(holidayOn(d) || bridgeOn(d));

/** Monday-to-Friday days José does not work, in order. */
export const DAYS_OFF = [...HOLIDAYS.map((h) => h.d), ...BRIDGES.map((b) => b.d)].filter((d) => !isWeekend(d)).sort();
export const ALL_DAYS = Array.from({ length: 365 }, (_, i) => addDays(YEAR + "-01-01", i));
export const WORKDAYS = ALL_DAYS.filter((d) => !isWeekend(d) && !isOff(d)).length;

export interface Run { from: string; to: string; days: number; hol: Holiday[] }
/** Long weekends: three or more free days in a row, with at least one weekday off. */
export const RUNS: Run[] = (() => {
  const out: Run[] = []; let cur: string[] = [];
  const close = () => { if (cur.length >= 3 && cur.some((d) => !isWeekend(d))) out.push({ from: cur[0], to: cur[cur.length - 1], days: cur.length, hol: HOLIDAYS.filter((h) => cur.includes(h.d)) }); cur = []; };
  for (const d of ALL_DAYS) if (isWeekend(d) || isOff(d)) cur.push(d); else close();
  close(); return out;
})();
export const runOn = (d: string) => RUNS.find((r) => d >= r.from && d <= r.to);

/** The date in São Paulo. */
export const today = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
export const nextOff = (now = new Date()) => DAYS_OFF.find((d) => d >= today(now));
export const daysUntil = (d: string, now = new Date()) => Math.round((utc(d).getTime() - utc(today(now)).getTime()) / 864e5);
/** Weeks of a month (0-11), Sunday first; null outside the month. */
export function weeks(m: number): (string | null)[][] {
  const ds = ALL_DAYS.filter((d) => Number(d.slice(5, 7)) === m + 1), cells: (string | null)[] = [...Array(weekday(ds[0])).fill(null), ...ds];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}
