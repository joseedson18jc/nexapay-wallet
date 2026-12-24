/** The events plan on the Events page. Names, dates, people and amounts are internal, so none of them is in this public
 *  repository: they come from private/event-plan.json, locked with the site key (scripts/lock_private.mjs). */
import type { L3 } from "./i18n";
import { nx } from "./locked";

export type PlanItem = { n: L3; when: L3; where: L3; who: L3; brl: number };
export type EventPlan = {
  /** False until the founders authorise it: the notice stays on the page. */
  approved: boolean;
  /** The day the plan was last written, ISO. */
  asOf: string;
  title: L3; badge: L3; notice: L3; note: L3;
  groups: { t: L3; items: PlanItem[] }[];
  reserve: { t: L3; brl: number };
  /** The total asked for; it has to match the items plus the reserve. */
  total: { t: L3; brl: number };
};

export const planSum = (d: Pick<EventPlan, "groups" | "reserve">) => d.groups.reduce((s, g) => s + g.items.reduce((a, i) => a + i.brl, 0), 0) + d.reserve.brl;

const text = (a: unknown): a is L3 => Array.isArray(a) && a.length === 3 && a.every((s) => typeof s === "string" && s.trim() !== "");
const brl = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
/** The plan if it is complete and adds up, else null (the section then stays hidden). */
export function readPlan(raw: string): EventPlan | null {
  try {
    const d = JSON.parse(raw) as EventPlan;
    const ok = typeof d.approved === "boolean" && /^\d{4}-\d{2}-\d{2}$/.test(d.asOf) && [d.title, d.badge, d.notice, d.note, d.reserve.t, d.total.t].every(text)
      && brl(d.reserve.brl) && brl(d.total.brl) && d.groups.length > 0
      && d.groups.every((g) => text(g.t) && g.items.length > 0 && g.items.every((i) => [i.n, i.when, i.where, i.who].every(text) && brl(i.brl)))
      && planSum(d) === d.total.brl;
    return ok ? d : null;
  } catch { return null; }
}
export const loadPlan = async (): Promise<EventPlan | null> => { const n = nx(); return n ? readPlan(await n.text("private/event-plan.json")) : null; };
