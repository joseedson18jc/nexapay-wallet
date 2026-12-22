/** The Events page's data: ids, dates, languages, links and photos. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { CONFS, COSTS, EVENTS, GOALS, LEVELS, PHOTOS, TODO, daysTo, evBy, isPast, nextMustGo, sameDays, todo } from "../src/lib/events";
import { hashFor, parseHash } from "../src/lib/store";
import { SECTORS } from "../src/lib/radar";
import { safeHref } from "../src/lib/i18n";

const DIR = join(import.meta.dirname, "../../events");
const full = (x: unknown, where: string) => { assert.ok(Array.isArray(x) && x.length === 3 && x.every((s) => typeof s === "string" && s.trim()), where + " needs Portuguese, English and Chinese"); };

test("every event has text in the three languages, a goal and a safe link", () => {
  assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length);
  for (const e of EVENTS) {
    [e.n, e.city, e.sum].forEach((x) => full(x, e.id)); if (e.when) full(e.when, e.id);
    assert.ok(e.why.length && e.best.length, e.id); assert.equal(new Set(e.why.map(([g]) => g)).size, e.why.length, e.id);
    e.why.forEach(([g, t]) => { assert.ok(GOALS[g], e.id); full(t, e.id); });
    e.best.forEach((g) => assert.ok(e.why.some(([k]) => k === g), e.id + " is best for " + g + " but does not say why"));
    assert.ok(LEVELS[e.lv] && CONFS[e.conf] && COSTS[e.cost], e.id);
    [e.url, e.src].flat().filter(Boolean).forEach((u) => assert.ok(safeHref(u!), e.id + " " + u));
    [e.s, e.part, e.act].filter(Boolean).forEach((x) => full(x, e.id)); if (Array.isArray(e.venue)) full(e.venue, e.id);
    assert.equal(!!e.act, e.lv === 1, e.id + " says how to go only when it is a must");
    (e.sec || []).forEach((k) => assert.ok(SECTORS.some((s) => s.k === k), e.id + " " + k));
  }
});

test("dates are real 2027 days, in order, and events without one say so", () => {
  for (const e of EVENTS) {
    if (!e.from) { assert.equal(e.conf, "tba", e.id); assert.ok(e.when, e.id); continue; }
    assert.notEqual(e.conf, "tba", e.id); assert.ok(e.to && e.to >= e.from, e.id);
    for (const d of [e.from, e.to!]) { assert.match(d, /^2027-\d\d-\d\d$/); assert.equal(new Date(d + "T00:00:00Z").toISOString().slice(0, 10), d, e.id); }
  }
});

test("overlaps go both ways, and the countdown follows the São Paulo calendar", () => {
  for (const e of EVENTS) for (const x of sameDays(e)) assert.ok(sameDays(x).includes(e), e.id + " " + x.id);
  const by = (id: string) => EVENTS.find((e) => e.id === id)!;
  assert.ok(sameDays(by("homelife")).some((x) => x.id === "sibos"));
  assert.ok(sameDays(by("szfair")).some((x) => x.id === "forumecbr"));
  for (const e of EVENTS) for (const id of e.pair || []) { assert.ok(sameDays(e).some((x) => x.id === id), e.id + " cannot be combined with " + id); assert.ok(evBy(id).pair?.includes(e.id), id); }
  TODO.forEach((x) => { assert.ok(evBy(x.id), x.id); full(x.t, x.id); });
  assert.deepEqual(todo(new Date("2026-12-22T15:00:00Z")).map((x) => x.id), TODO.map((x) => x.id)); assert.equal(todo(new Date("2027-03-01T15:00:00Z")).length, 0);
  assert.equal(daysTo("2027-03-18", new Date("2026-12-22T15:00:00Z")), 86);
  assert.equal(daysTo("2026-12-23", new Date("2026-12-23T01:00:00Z")), 1);
  assert.equal(nextMustGo(new Date("2026-12-22T15:00:00Z"))!.id, "fuzhou");
  assert.equal(isPast(by("fuzhou"), new Date("2027-03-20T20:00:00Z")), false);
  assert.equal(isPast(by("fuzhou"), new Date("2027-03-21T15:00:00Z")), true);
});

test("one credited photo per event, and no loose files", () => {
  assert.deepEqual(Object.keys(PHOTOS).sort(), EVENTS.map((e) => e.id).sort());
  for (const [id, p] of Object.entries(PHOTOS)) {
    full(p.what, id); assert.ok(p.by && p.file, id); assert.match(p.lic, /^(CC0|CC BY(-SA)? \d\.\d( BR)?|Attribution|Public domain)$/, id);
    const f = join(DIR, id + ".webp"); assert.ok(existsSync(f), f); assert.ok(statSync(f).size < 120_000, f);
  }
  assert.deepEqual(readdirSync(DIR).sort(), EVENTS.map((e) => e.id + ".webp").sort());
});

test("the page has its own address", () => { assert.equal(hashFor("events"), "events"); assert.deepEqual(parseHash("#events"), { page: "events" }); });
