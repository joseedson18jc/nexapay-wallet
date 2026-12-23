/** The 2027 calendar: right weekdays, movable dates, the Monday/Friday rule and the totals. */
import test from "node:test";
import assert from "node:assert/strict";
import { ALL_DAYS, BRIDGES, DAYS_OFF, HOLIDAYS, OPTIONAL, RUNS, SCOPES, WORKDAYS, addDays, bridges, daysUntil, nextOff, weekday, weeks } from "../src/lib/calendar2027";
import { hashFor, parseHash } from "../src/lib/store";

/** Easter Sunday (Meeus/Jones/Butcher). */
function easter(y: number) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return `${y}-${String(Math.floor(n / 31)).padStart(2, "0")}-${String((n % 31) + 1).padStart(2, "0")}`; }

test("holidays are complete, in order and named in three languages", () => {
  assert.equal(HOLIDAYS.length, 15); assert.deepEqual(HOLIDAYS.map((h) => h.d), HOLIDAYS.map((h) => h.d).sort());
  for (const x of [...HOLIDAYS, ...OPTIONAL]) { assert.ok(ALL_DAYS.includes(x.d), x.d); assert.ok(x.n.length === 3 && x.n.every((s) => s!.trim()), x.d); }
  assert.equal(HOLIDAYS.filter((h) => h.scope !== "custom").length, 13); assert.equal(HOLIDAYS.filter((h) => h.scope === "nat").length, 9); HOLIDAYS.forEach((h) => assert.ok(SCOPES[h.scope]));
  const e = easter(2027), on = (n: number) => HOLIDAYS.find((h) => h.d === addDays(e, n))?.n[1];
  assert.equal(e, "2027-03-28"); assert.deepEqual([on(-48), on(-47), on(-2), on(60)], ["Carnival Monday", "Carnival Tuesday", "Good Friday", "Corpus Christi"]);
});
test("a Tuesday holiday frees the Monday and a Thursday one the Friday", () => {
  assert.deepEqual(BRIDGES.map((b) => b.d), ["2027-05-28", "2027-09-06", "2027-10-11", "2027-11-01"]);
  BRIDGES.forEach((b) => assert.ok((weekday(b.d) === 1 && weekday(b.of.d) === 2) || (weekday(b.d) === 5 && weekday(b.of.d) === 4)));
  const h = (d: string) => ({ d, n: ["a", "b", "c"] as [string, string, string], scope: "nat" as const });
  assert.deepEqual(bridges([h("2027-04-21"), h("2027-07-09"), h("2027-05-01")]), []);
});
test("totals, long weekends and countdown", () => {
  assert.equal(DAYS_OFF.length, 16); assert.equal(WORKDAYS, 245); assert.equal(RUNS.length, 10);
  assert.deepEqual(RUNS.filter((r) => r.days === 4).map((r) => r.from), ["2027-02-06", "2027-05-27", "2027-09-04", "2027-10-09", "2027-10-30"]);
  assert.equal(RUNS.at(-1)!.days, 3); const t = new Date("2026-12-23T01:00:00Z"); assert.equal(nextOff(t), "2027-01-01"); assert.equal(daysUntil("2027-01-01", t), 10); assert.equal(nextOff(new Date("2027-12-01T12:00:00Z")), undefined);
  assert.equal(Array.from({ length: 12 }, (_, m) => weeks(m).flat().filter(Boolean).length).reduce((a, b) => a + b), 365); assert.equal(weeks(0)[0].indexOf("2027-01-01"), 5);
});
test("the page has its own address", () => { assert.equal(hashFor("calendar"), "calendar-2027"); assert.deepEqual(parseHash("#calendar-2027"), { page: "calendar" }); });
