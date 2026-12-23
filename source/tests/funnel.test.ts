/** The sales funnel's arithmetic, with made-up figures (the real ones are locked). */
import test from "node:test";
import assert from "node:assert/strict";
import { counts, readFunnel, type FunnelData } from "../src/lib/funnel";

const D: FunnelData = { market: 10000, midLarge: 4000, icp: [500, 1000, 2000], plan: 0.5, wide: 0.9, rates: { reply: 0.2, meet: 0.5, vip: 0.1, poc: 0.5, won: 0.5 }, targets: [10, 20, 30] };
test("each rate applies to the stage before it, and VIP is a branch of the meetings", () => {
  assert.deepEqual(counts(D, 1000, 0.5), { contacted: 500, reply: 100, meet: 50, vip: 5, poc: 25, won: 13 });
});
test("rounding happens once, at the end", () => {
  assert.equal(counts(D, 30, 0.5).won, 0); assert.equal(counts(D, 1000, 0.9).won, 23);
});
test("incomplete or broken data hides the section", () => {
  assert.deepEqual(readFunnel(JSON.stringify(D)), D);
  for (const bad of ["", "{}", JSON.stringify({ ...D, plan: 80 }), JSON.stringify({ ...D, icp: [1, 2] }), JSON.stringify({ ...D, rates: {} })]) assert.equal(readFunnel(bad), null);
});
