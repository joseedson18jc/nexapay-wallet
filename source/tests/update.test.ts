// From source/ with dependencies installed: npx tsx --test tests/*.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyPatches, checkPatches, sig } from "../src/lib/claudeUpdate";
import { AVC, FX_BASE, K, PRE } from "../src/lib/fxdata";
import { UW_BASE, getU, quoteFund, quotePay } from "../src/lib/usdt";
import { FXI_MODS, UW_MODS } from "../src/lib/menus";
import { parseHash } from "../src/lib/store";
import { PAGES } from "../src/lib/agent";

const src = "https://example.com/source";

test("Claude patches: type, shape, ids, sources and ranges are checked before anyone can apply them", () => {
  const data = { rows: [{ id: "a", n: "Alpha", s: { brl: 3 } }], list: [{ id: "x", t: ["pt", "en", "zh"], m: [["1", "one"]] }] };
  const ints = (segs: string[], v: unknown) => (segs.includes("s") && !(Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 5) ? "1 to 5" : null);
  const out = checkPatches(data, [
    { op: "replace", path: "/rows/0/s/brl", value: 4, why: "", source: src },
    { op: "replace", path: "/rows/0/s/brl", value: 9, why: "", source: src },
    { op: "replace", path: "/rows/0/s/brl", value: "4", why: "", source: src },
    { op: "replace", path: "/rows/0/id", value: "b", why: "", source: src },
    { op: "replace", path: "/rows/0/n", value: "Beta", why: "", source: "" },
    { op: "replace", path: "/list/0/t", value: ["a", "b", "c"], why: "", source: src },
    { op: "replace", path: "/list/0/t", value: "flat", why: "", source: src },
    { op: "add", path: "/list/-", value: { id: "y", t: ["1", "2", "3"], m: [] }, why: "", source: src },
    { op: "add", path: "/list/-", value: { id: "x", t: ["1", "2", "3"], m: [] }, why: "", source: src },
    { op: "add", path: "/list/0", value: { id: "z", t: ["1", "2", "3"], m: [] }, why: "", source: src },
    { op: "replace", path: "/nope/0", value: 1, why: "", source: src },
  ], ints);
  assert.deepEqual(out.map((p) => p.ok), [true, false, false, false, false, true, false, true, false, false, false]);
  assert.equal(out[0].label, "Alpha › s › brl");
  const next = applyPatches(data, out.filter((p) => p.ok));
  assert.equal(next.rows[0].s.brl, 4);
  assert.deepEqual(next.list[0].t, ["a", "b", "c"]);
  assert.equal(next.list.length, 2);
  assert.equal(data.rows[0].s.brl, 3, "the published copy is never mutated");
  assert.notEqual(sig(data), sig(next));
});

test("removes run last and from the end, so indices stay valid", () => {
  const d = { list: [{ id: "a" }, { id: "b" }, { id: "c" }] };
  const ps = checkPatches(d, [{ op: "remove", path: "/list/0", why: "", source: src }, { op: "remove", path: "/list/2", why: "", source: src }]);
  assert.deepEqual(applyPatches(d, ps).list.map((x) => x.id), ["b"]);
});

test("FX Intel data matches the report: Bitso leads both lenses, every chart row is well formed", () => {
  const fit = (s: Record<string, number>, w: Record<string, number>) => { const t = K.reduce((a, c) => a + w[c.k], 0); return Math.round(K.reduce((a, c) => a + w[c.k] * s[c.k], 0) / t / 5 * 100); };
  const rank = (w: Record<string, number>) => FX_BASE.scores.rows.map((r) => ({ id: r.id, v: fit(r.s, w) })).sort((a, b) => b.v - a.v);
  assert.deepEqual(rank(PRE.balanced.w)[0], { id: "bitso", v: 92 });
  assert.deepEqual(rank(PRE.latam.w)[0], { id: "bitso", v: 94 });
  for (const r of FX_BASE.scores.rows) {
    assert.ok(FX_BASE.providers.list.some((p) => p.id === r.id), r.id + " has a profile");
    assert.match(FX_BASE.charts.av[r.id], new RegExp("^[ypun]{" + AVC.length + "}$"));
  }
  for (const t of FX_BASE.countries.tiers) for (const c of t.c) assert.equal(c.t.length, 3);
  for (const r of FX_BASE.rules.list) for (const f of [r.when, r.text, r.so]) assert.equal(f.length, 3);
});

test("USDT quotes: funding nets IOF and fees before the spread; payouts add the fee on top", () => {
  const S = getU(), R = UW_BASE.rates;
  const q = quoteFund(S, 60000);
  assert.ok(Math.abs(q.tax - 60000 * R.iofPct / 100) < 1e-9);
  assert.ok(Math.abs(q.usdt - (60000 - q.tax - q.fee) / (R.usdBrl * (1 + S.routes.fund.spread / 100))) < 1e-9);
  const u = quotePay(S, "USD", 10000);
  assert.equal(u.debit, 10000 + 10000 * S.routes.usd.fee / 100);
  const c = quotePay(S, "CNY", 70000);
  assert.ok(c.debit > 70000 / R.usdCny, "CNY payout costs more USDT than the mid rate");
});

test("every sub-menu has a hash route, and the assistant can open the new pages", () => {
  for (const [k] of FXI_MODS) assert.deepEqual(parseHash("#fx-intel-" + k), { page: "fxintel", tab: k });
  for (const [k] of UW_MODS) assert.deepEqual(parseHash("#usdt-" + k), { page: "usdt", tab: k });
  assert.deepEqual(parseHash("#fx-intel"), { page: "fxintel" });
  assert.equal(parseHash("#usdt-nope"), null);
  assert.ok((PAGES as readonly string[]).includes("fxintel") && (PAGES as readonly string[]).includes("usdt"));
});

test("update, translation and intel requests pass the site proxy's checks", async () => {
  const { clean } = await import("../../api/guard.js");
  const { CONTEXT } = await import("../src/lib/claudeUpdate");
  const research = clean({ model: "claude-opus-5-5", max_tokens: 8000, system: CONTEXT + "\n\nYou keep one section of NexaPay's intel center current.", messages: [{ role: "user", content: "x" }], tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 6 }], thinking: { type: "adaptive" }, output_config: { effort: "medium" }, stream: true });
  assert.equal(typeof research, "object", String(research));
  const draft = clean({ model: "claude-opus-5-5", max_tokens: 16000, system: "You turn research notes into precise edits of one data section of NexaPay's intel center.", messages: [{ role: "user", content: "x" }], thinking: { type: "adaptive" }, output_config: { effort: "medium", format: { type: "json_schema", schema: { type: "object", properties: {} } } }, stream: true });
  assert.equal(typeof draft, "object", String(draft));
  const tooMany = clean({ model: "claude-opus-5-5", max_tokens: 100, system: "NexaPay", messages: [{ role: "user", content: "x" }], tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 8 }] });
  assert.equal(typeof tooMany, "string", "more than 6 searches is refused, so the page caps it at 6");
});

test("the platform opens in Chinese by default", async () => {
  const { DEFAULT_LANG, getLang } = await import("../src/lib/i18n");
  assert.equal(DEFAULT_LANG, "zh");
  assert.ok(["zh", "pt", "en"].includes(getLang()));
});
