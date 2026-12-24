/** The events plan's checks, with made-up figures (the real ones are locked). */
import test from "node:test";
import assert from "node:assert/strict";
import { planSum, readPlan, type EventPlan } from "../src/lib/eventplan";

const x = (s: string): [string, string, string] => [s, s, s];
const D: EventPlan = { approved: false, asOf: "2027-01-01", title: x("t"), badge: x("b"), notice: x("n"), note: x("o"), groups: [{ t: x("g"), items: [{ n: x("a"), when: x("w"), where: x("c"), who: x("p"), brl: 10 }, { n: x("b"), when: x("w"), where: x("c"), who: x("p"), brl: 20 }] }], reserve: { t: x("r"), brl: 5 }, total: { t: x("s"), brl: 35 } };
test("a complete plan opens and adds up", () => { assert.equal(planSum(D), 35); assert.deepEqual(readPlan(JSON.stringify(D)), D); });
test("a broken plan, or one that does not add up, stays hidden", () => {
  for (const bad of ["", "{}", JSON.stringify({ ...D, total: { t: x("s"), brl: 36 } }), JSON.stringify({ ...D, badge: ["só pt"] }), JSON.stringify({ ...D, approved: "no" }), JSON.stringify({ ...D, groups: [] })]) assert.equal(readPlan(bad), null);
});
