// From source/ with dependencies installed: npx tsx --test tests/risk.test.ts
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { officialVaR, runForecast, type Opts } from "../src/lib/forecast";
import { alertsOpen, cnProjection, coverage, fxBook, fxHist, hist, inFlight, kybScore, realVol, riskReg, straightThrough, structuringAlerts } from "../src/lib/domain";
import { app, upgradeCash, upgradeRisk } from "../src/lib/store";
import { seed } from "../src/lib/data";
import { FX_REF } from "../src/lib/fxref";

const opts: Opts = { h: 14, conf: 90, shift: 0, vol: 1, seed: 7 };
const near = (x: number, y: number, tol: number) => assert.ok(Math.abs(x - y) <= tol, x + " vs " + y + " ± " + tol);
beforeEach(() => { app.S = seed(); });

test("the simulated 30-day series has exactly the volatility it is given", () => {
  for (const [vol, s] of [[0.11, 77], [1.32, 91], [0.5, 3]]) {
    const h = fxHist(7, vol, s);
    assert.equal(h.length, 30);
    near(h[29], 7, 1e-12);
    near(realVol(h), vol, 1e-9);
  }
});
test("default volatility comes from the market reference file", () => {
  assert.equal(app.S.riskp.volCny, FX_REF.cny.vol);
  assert.equal(app.S.riskp.volBrl, FX_REF.brl.vol);
});
test("a saved scenario still on the old defaults moves to the reference; a chosen value is kept", () => {
  app.S.riskp.volCny = 0.35; app.S.riskp.volBrl = 0.9; upgradeRisk(app.S);
  assert.deepEqual([app.S.riskp.volCny, app.S.riskp.volBrl], [FX_REF.cny.vol, FX_REF.brl.vol]);
  app.S.riskp.volCny = 0.35; app.S.riskp.volBrl = 1.1; upgradeRisk(app.S);
  assert.deepEqual([app.S.riskp.volCny, app.S.riskp.volBrl], [0.35, 1.1]);
});
test("Monte Carlo and formula VaR agree on the same sigma, confidence and horizon", () => {
  for (const [vol, conf, h] of [[0.11, 95, 1], [0.35, 90, 1], [0.35, 99, 5]]) {
    Object.assign(app.S.riskp, { volCny: vol, conf, h });
    const f = runForecast(opts), bk = fxBook();
    near(f.fx.vol, vol, 1e-9);
    near(f.fx.VaR / bk.VaR, 1, 0.08);
    assert.ok(f.fx.ES >= f.fx.VaR);
  }
});
test("the band chosen for the charts does not change VaR", () => {
  assert.equal(runForecast({ ...opts, conf: 80 }).fx.VaR, runForecast({ ...opts, conf: 95 }).fx.VaR);
});
test("the FX forecast has no built-in direction", () => {
  Object.assign(app.S.riskp, { volCny: 0.35, h: 30 });
  const p = runForecast(opts).fx.paths, m = p.reduce((a, b) => a + b, 0) / p.length, mid = app.S.routes["USD-CNY"].mid;
  near(m / mid, 1, 4 * 0.0035 * Math.sqrt(30 / p.length));
});
test("structuring counts only structuring alerts, not every high alert", () => {
  assert.equal(structuringAlerts().length, 1);
  const s = () => riskReg().find((r) => r.t[1].startsWith("Structuring"))!;
  assert.equal(s().L, 3);
  app.S.alerts.find((a) => a.risk === "high")!.status = "cleared";
  app.S.alerts.find((a) => /new country/.test(a.rule[1]))!.risk = "high";
  assert.equal(structuringAlerts().length, 0);
  assert.equal(s().L, 2);
});
test("a potential sanctions match always needs a second reviewer", () => {
  const k = structuredClone(app.S.kyb.find((x) => kybScore(x).tier === "low")!);
  k.sanc = "potential";
  assert.ok(kybScore(k).total < 55);
  assert.equal(kybScore(k).tier, "high");
});
test("a missing or invalid opening date scores as a new company", () => {
  const k = structuredClone(app.S.kyb[0]); k.opened = "";
  const age = kybScore(k).f.find((x) => x.l[1] === "Company age")!;
  assert.equal(age.p, 15);
  assert.ok(!/NaN/.test(age.v.join()));
});
test("today's alert and document counts are flows, like the simulated days", () => {
  const before = hist(), n = app.S.alerts.length;
  assert.equal(before.al.at(-1), n);
  alertsOpen()[0].status = "cleared";
  assert.equal(hist().al.at(-1), n);
  app.S.payments.filter((p) => p.status === "docs")[0].at -= 3 * 864e5;
  assert.equal(hist().doc.at(-1), before.doc.at(-1)! - 1);
});
test("30-day straight-through is weighted by payments", () => {
  assert.equal(straightThrough({ stp: [100, 50], pay: [300, 100] }), 87.5);
  assert.equal(straightThrough({ stp: [], pay: [] }), 0);
});
test("liquidity reserves every unpaid CNY payment, including the ones without confirmation", () => {
  const owed = inFlight().filter((p) => p.ccy === "CNY").reduce((a, p) => a + p.amt, 0);
  assert.equal(cnProjection().pend, owed);
  assert.equal(coverage().find((c) => c.c === "CNY")!.ob, owed);
});
test("the official VaR is the simulation's: one number, untouched by stress or the CNY balance", () => {
  assert.equal(officialVaR(), runForecast(opts).fx.VaR);
  const v = officialVaR();
  app.S.partners.cn.cny *= 2;
  assert.equal(officialVaR(), v);
  app.S.riskp.volCny *= 2;
  assert.ok(officialVaR() > v * 1.8);
});
test("a saved scenario on the old CNY prefund gets the new one; a changed balance is kept", () => {
  app.S.partners.cn.cny = 1836000; upgradeCash(app.S);
  assert.equal(app.S.partners.cn.cny, seed().partners.cn.cny);
  app.S.partners.cn.cny = 1500000; upgradeCash(app.S);
  assert.equal(app.S.partners.cn.cny, 1500000);
});
