/** The sales acquisition funnel on the radar page. The figures are internal, so they are not in this public
 *  repository: they come from private/funnel.json, locked with the site key (scripts/lock_private.mjs). */
import { nx } from "./locked";

export type FunnelData = {
  /** Companies in the whole market, and the medium and large ones among them. */
  market: number; midLarge: number;
  /** Ideal customers in each scenario: conservative, base, optimistic. */
  icp: [number, number, number];
  /** Share of the ICP contacted: the plan, and the wider outreach. */
  plan: number; wide: number;
  /** Each rate applies to the stage before it; `vip` and `poc` both apply to online meetings. */
  rates: { reply: number; meet: number; vip: number; poc: number; won: number };
  /** Clients a year: committed, expected, stretch. */
  targets: [number, number, number];
};
export type StageK = "contacted" | "reply" | "meet" | "vip" | "poc" | "won";
export type Counts = Record<StageK, number>;

const whole = (n: number) => Math.round(n + 1e-9);

/** Whole companies at each stage. Rounding happens at the end, never between stages. */
export function counts(d: FunnelData, icp: number, cover: number): Counts {
  const r = d.rates, contacted = icp * cover, reply = contacted * r.reply, meet = reply * r.meet, poc = meet * r.poc;
  return { contacted: whole(contacted), reply: whole(reply), meet: whole(meet), vip: whole(meet * r.vip), poc: whole(poc), won: whole(poc * r.won) };
}

const share = (n: unknown): n is number => typeof n === "number" && n > 0 && n <= 1;
const count = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;
/** The data if it is complete, else null (the section then stays hidden). */
export function readFunnel(text: string): FunnelData | null {
  try {
    const d = JSON.parse(text) as FunnelData, three = (a: unknown) => Array.isArray(a) && a.length === 3 && a.every(count);
    const ok = count(d.market) && count(d.midLarge) && three(d.icp) && three(d.targets) && share(d.plan) && share(d.wide)
      && [d.rates.reply, d.rates.meet, d.rates.vip, d.rates.poc, d.rates.won].every(share);
    return ok ? d : null;
  } catch { return null; }
}
export const loadFunnel = async (): Promise<FunnelData | null> => { const n = nx(); return n ? readFunnel(await n.text("private/funnel.json")) : null; };
