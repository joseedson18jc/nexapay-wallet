/**
 * On-device forecasting for the risk page: nothing leaves the browser.
 *  - Damped-trend exponential smoothing with optional weekly seasonality, ETS(A,Ad,A), fitted by grid search.
 *  - Bootstrapped residual Monte Carlo for intervals and event odds.
 *  - Geometric Brownian motion for the USD/CNY rate and the locked CNY book.
 *  - Hour-by-hour simulation of the China partner's CNY prefund against its safety line.
 * Inputs are the panel's own series: 29 simulated days plus today's scenario data.
 */
import { T, dayLbl, type L3 } from "./i18n";
import { app } from "./store";
import { ZC, cnProjection, fxBook, fxHist, hist, last30, rng } from "./domain";

export interface Fit { alpha: number; beta: number; gamma: number; phi: number; m: number; l: number; b: number; s: number[]; res: number[]; fitted: number[]; mape: number }

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

/** ETS(A,Ad,A) in error-correction form; m = 1 means no seasonality. */
export function fitETS(y: number[], m: number, phi = 0.9): Fit {
  const n = y.length, seas = m > 1 && n >= 2 * m;
  const A = [0.1, 0.2, 0.35, 0.5, 0.7], B = [0, 0.02, 0.05, 0.1, 0.2], G = seas ? [0, 0.05, 0.15, 0.3] : [0];
  const init = () => {
    if (!seas) return { l: y[0], b: n > 3 ? (mean(y.slice(-Math.min(7, n - 1))) - mean(y.slice(0, Math.min(7, n - 1)))) / Math.max(1, n - Math.min(7, n - 1)) : 0, s: [0] };
    const a = mean(y.slice(0, m)), c = mean(y.slice(m, 2 * m));
    return { l: a, b: (c - a) / m, s: y.slice(0, m).map((v) => v - a) };
  };
  let best: Fit | null = null;
  for (const alpha of A) for (const beta of B) { if (beta > alpha) continue; for (const gamma of G) {
    let { l, b, s } = init(); s = s.slice(); const res: number[] = [], fitted: number[] = []; let sse = 0, ape = 0, k = 0;
    for (let t = 0; t < n; t++) {
      const si = seas ? t % m : 0, yh = l + phi * b + (seas ? s[si] : 0), e = y[t] - yh;
      fitted.push(yh); if (t >= (seas ? m : 1)) { res.push(e); sse += e * e; if (y[t]) { ape += Math.abs(e / y[t]); k++; } }
      l = l + phi * b + alpha * e; b = phi * b + beta * e; if (seas) s[si] = s[si] + gamma * e;
    }
    if (!best || sse < (best as Fit & { sse: number }).sse) best = Object.assign({ alpha, beta, gamma, phi, m: seas ? m : 1, l, b, s, res, fitted, mape: k ? (ape / k) * 100 : 0 }, { sse });
  } }
  return best as Fit;
}

export interface Fan { mean: number[]; q: Record<string, number[]>; paths: number[][] }
const QS = [2.5, 5, 10, 25, 50, 75, 90, 95, 97.5];
const quant = (sorted: number[], p: number) => { const i = (sorted.length - 1) * (p / 100), lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); };

/** Simulates h steps ahead N times by bootstrapping the fitted residuals; vol scales the shocks, shift moves the level (%). */
export function simulate(f: Fit, n0: number, h: number, N: number, r: () => number, o: { vol?: number; shift?: number; floor?: number; ceil?: number } = {}): Fan {
  const vol = o.vol ?? 1, shift = 1 + (o.shift ?? 0) / 100, bias = mean(f.res), res = f.res.length ? f.res.map(e => e - bias) : [0];
  const det: number[] = []; { let l = f.l, b = f.b; const s = f.s.slice(); for (let k = 0; k < h; k++) { const si = (n0 + k) % f.m; const yh = (l + f.phi * b + (f.m > 1 ? s[si] : 0)) * shift; det.push(clamp(yh, o)); l = l + f.phi * b; b = f.phi * b; } }
  const paths: number[][] = [];
  for (let i = 0; i < N; i++) {
    let l = f.l, b = f.b; const s = f.s.slice(), p: number[] = [];
    for (let k = 0; k < h; k++) {
      const si = (n0 + k) % f.m, e = res[Math.floor(r() * res.length)] * vol, yh = l + f.phi * b + (f.m > 1 ? s[si] : 0);
      p.push(clamp((yh + e) * shift, o));
      l = l + f.phi * b + f.alpha * e; b = f.phi * b + f.beta * e; if (f.m > 1) s[si] = s[si] + f.gamma * e;
    }
    paths.push(p);
  }
  const q: Record<string, number[]> = {}; QS.forEach((x) => (q[x] = []));
  for (let k = 0; k < h; k++) { const col = paths.map((p) => p[k]).sort((a, b) => a - b); QS.forEach((x) => q[x].push(quant(col, x))); }
  return { mean: det, q, paths };
}
function clamp(v: number, o: { floor?: number; ceil?: number }) { if (o.floor != null && v < o.floor) v = o.floor; if (o.ceil != null && v > o.ceil) v = o.ceil; return v; }

export const pAny = (paths: number[][], f: (v: number) => boolean, upto?: number) => paths.filter((p) => p.slice(0, upto ?? p.length).some(f)).length / Math.max(1, paths.length);
/** Probability that the event has happened by each step: a cumulative curve. */
export const pCurve = (paths: number[][], f: (v: number) => boolean) => {
  const first = Array<number>(paths[0]?.length || 0).fill(0);
  for (const path of paths) {
    const hit = path.findIndex(f);
    if (hit >= 0) first[hit]++;
  }
  let seen = 0;
  return first.map(n => (seen += n) / paths.length * 100);
};

/** Seven rolling one-step forecasts. Neither fit nor initialization sees the target.
 * Compare against the same weekday one week earlier, in the original units. */
export function validateWeek(history: number[], period: number, ceiling = Infinity) {
  const errors: number[] = [], naive: number[] = [];
  for (let i = Math.max(7, 2 * period, history.length - 7); i < history.length; i++) {
    const f = fitETS(history.slice(0, i), period);
    const next = clamp(f.l + f.phi * f.b + f.s[i % f.m], {floor: 0, ceil: ceiling});
    errors.push(Math.abs(history[i] - next));
    naive.push(Math.abs(history[i] - history[i - 7]));
  }
  return { n: errors.length, mae: mean(errors), reference: mean(naive) };
}

export interface Opts { h: number; conf: 80 | 90 | 95; vol: number; shift: number; seed: number }
export interface SeriesFc {
  k: string; name: L3; unit: "n" | "pct" | "rate"; color: string; hist: number[]; fit: Fit; fan: Fan;
  thr?: { v: number; dir: "above" | "below"; label: L3 }; pBreach?: number; curve?: number[]; better: "up" | "down";
  now: number; end: number; chg: number; dir: "up" | "down" | "flat"; lo: number; hi: number;
}
export const CONF_Q: Record<number, [number, number]> = { 80: [10, 90], 90: [5, 95], 95: [2.5, 97.5] };
export const EXC_TOL = 6, STP_MIN = 85, SLA_MIN = 90;

function mk(k: string, name: L3, unit: SeriesFc["unit"], color: string, y: number[], m: number, o: Opts, r: () => number, better: "up" | "down", lim: { floor?: number; ceil?: number }, thr?: SeriesFc["thr"], shift = 0): SeriesFc {
  const fit = fitETS(y, m), fan = simulate(fit, y.length, o.h, 1500, r, { vol: o.vol, shift, ...lim }), [ql, qh] = CONF_Q[o.conf];
  const now = y[y.length - 1], base = mean(y.slice(-7)), end = fan.q[50][o.h - 1], chg = base ? (mean(fan.q[50].slice(0, 7)) / base - 1) * 100 : 0;
  const s: SeriesFc = { k, name, unit, color, hist: y, fit, fan, better, now, end, chg, dir: Math.abs(chg) < 1.5 ? "flat" : chg > 0 ? "up" : "down", lo: fan.q[ql][o.h - 1], hi: fan.q[qh][o.h - 1], thr };
  if (thr) { const f = (v: number) => (thr.dir === "above" ? v > thr.v : v < thr.v); s.pBreach = pAny(fan.paths, f); s.curve = pCurve(fan.paths, f); }
  return s;
}

export interface Forecast {
  series: SeriesFc[]; labels: string[]; fut: string[];
  fx: { mid: number; vol: number; paths: number[]; pLoss: number; pnl: number[]; now: number; conf: number; h: number; VaR: number; ES: number; be: number; E: number; pWindow: number; fan: { q: Record<string, number[]>; hist: number[] } };
  liq: { bal: number; safety: number; rate: number; pend: number; p3: number; p6: number; p12: number; hrs: number; curve: number[]; minQ: Record<string, number> };
  growth: { p: number; next7: Record<string, number>; last7: number };
  events: { k: string; l: L3; sub: L3; p: number; impact: number; go: { page: "console" | "risk" | "phases"; mod?: string; tab?: string; sec?: string }; good?: boolean }[];
  temp: number; mape: number;
}

/** Runs every model on the current data. */
export function runForecast(o: Opts): Forecast {
  const S = app.S, r = rng(o.seed), hs = hist(), labels = last30(), D = 864e5;
  const fut: string[] = []; for (let k = 1; k <= o.h; k++) { const d = new Date(Date.now() + k * D); fut.push(dayLbl(d.getTime())); }
  const excR = hs.pay.map((p, i) => (p ? ((hs.fail[i] + hs.stuck[i] + hs.doc[i]) / p) * 100 : 0));
  const series: SeriesFc[] = [
    mk("pay", ["Pagamentos por dia", "Payments per day", "每日付款笔数"], "n", "var(--s1)", hs.pay, 7, o, r, "up", { floor: 0 }, undefined, o.shift),
    mk("alert", ["Taxa de alertas", "Alert rate", "预警率"], "pct", "var(--s5)", hs.rate, 1, o, r, "down", { floor: 0 }, { v: S.riskp.tol, dir: "above", label: ["tolerância", "tolerance", "容忍度"] }),
    mk("exc", ["Taxa de exceções", "Exception rate", "异常率"], "pct", "var(--s2)", excR, 1, o, r, "down", { floor: 0 }, { v: EXC_TOL, dir: "above", label: ["limite", "limit", "上限"] }),
    mk("stp", ["Processamento direto", "Straight-through rate", "直通处理率"], "pct", "var(--s3)", hs.stp, 1, o, r, "up", { floor: 0, ceil: 100 }, { v: STP_MIN, dir: "below", label: ["mínimo", "floor", "下限"] }),
    mk("sla", ["Prazo de KYB cumprido", "KYB within deadline", "KYB 按期率"], "pct", "var(--s7)", hs.sla, 1, o, r, "up", { floor: 0, ceil: 100 }, { v: SLA_MIN, dir: "below", label: ["mínimo", "floor", "下限"] }),
  ];

  // ----- FX: GBM on USD/CNY, P&L of the locked CNY book -----
  const rp = S.riskp, mid = S.routes["USD-CNY"].mid, hc = fxHist(mid, rp.volCny, 77), vol = (rp.volCny / 100) * o.vol;
  const fxDays = Math.min(365, Math.max(1, Math.round(rp.h) || 1)), bk = fxBook(), N = 4000, gauss = () => { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const fxPaths: number[][] = [], endMid: number[] = [], pnl: number[] = [];
  for (let i = 0; i < N; i++) {
    let m = mid; const p: number[] = [];
    for (let k = 0; k < Math.max(o.h, fxDays); k++) { m = m * Math.exp(-(vol * vol) / 2 + vol * gauss()); p.push(m); }
    fxPaths.push(p);
    const mh = p[fxDays - 1]; endMid.push(mh); pnl.push(bk.pnl(mh / mid - 1));
  }
  const fq: Record<string, number[]> = {}; QS.forEach((x) => (fq[x] = []));
  for (let k = 0; k < o.h; k++) { const col = fxPaths.map((p) => p[k]).sort((a, b) => a - b); QS.forEach((x) => fq[x].push(quant(col, x))); }
  // VaR and ES: loss against today's value, at the risk panel's confidence and horizon, so they compare with fxBook().VaR.
  const ps = pnl.slice().sort((a, b) => a - b), cut = Math.round(ps.length * (100 - (ZC[rp.conf] ? rp.conf : 95)) / 100), now = bk.pnl(0), VaR = Math.max(0, now - ps[cut]), ES = Math.max(0, now - mean(ps.slice(0, Math.max(1, cut))));
  const pLoss = bk.fl.length ? pnl.filter((x) => x < 0).length / N : 0;
  const win = (S.quoteSec / 60 + S.pixMin) / 1440;
  const margin = Math.log1p(bk.be / 100) + (vol * vol / 2) * win;
  const pWindow = !bk.fl.length ? 0 : vol && win ? ncdf(margin / (vol * Math.sqrt(win))) : Number(margin > 0);

  // ----- Liquidity: China partner CNY prefund, hour by hour, no top-up -----
  const cn = S.partners.cn, rate = cn.rate * (1 + o.shift / 100), pj = cnProjection(), HRS = 12, liqPaths: number[][] = [];
  for (let i = 0; i < 2000; i++) { let b = cn.cny - pj.pend; const p: number[] = []; for (let k = 0; k < HRS; k++) { b = Math.max(0, b - Math.max(0, rate * (1 + 0.3 * o.vol * gauss()))); p.push(b); } liqPaths.push(p); }
  const below = (v: number) => v < cn.safety, lc = pCurve(liqPaths, below), mins = liqPaths.map((p) => Math.min(...p)).sort((a, b) => a - b);
  const minQ: Record<string, number> = {}; [10, 50, 90].forEach((x) => (minQ[x] = quant(mins, x)));

  // ----- Growth: next 7 days vs last 7 -----
  const pay = series[0], last7 = hs.pay.slice(-7).reduce((a, b) => a + b, 0), sums = pay.fan.paths.map((p) => p.slice(0, Math.min(7, o.h)).reduce((a, b) => a + b, 0) * (7 / Math.min(7, o.h))).sort((a, b) => a - b);
  const next7: Record<string, number> = {}; [10, 50, 90].forEach((x) => (next7[x] = quant(sums, x)));
  const pGrow = sums.filter((x) => x > last7).length / sums.length;

  const sv = (k: string) => series.find((s) => s.k === k)!;
  const events: Forecast["events"] = [
    { k: "liq", l: ["Parceiro na China abaixo da linha de segurança em 6 h", "China partner below the safety line within 6 h", "中国合作方 6 小时内低于安全线"], sub: ["sem nova transferência", "without a new top-up", "若不补充资金"], p: lc[5] / 100, impact: 4, go: { page: "console", mod: "funds", tab: "bal" } },
    { k: "fx", l: ["Carteira travada em CNY perde dinheiro", "Locked CNY book loses money", "锁定 CNY 头寸亏损"], sub: ["em " + fxDays + " dia(s), cotações abertas", "over " + fxDays + " day(s) on open quotes", fxDays + " 天内（未结报价）"], p: pLoss, impact: 2, go: { page: "console", mod: "fx" } },
    { k: "alert", l: ["Taxa de alertas acima da tolerância", "Alert rate above tolerance", "预警率超出容忍度"], sub: ["em algum dia dos próximos " + o.h, "on any day in the next " + o.h, "未来 " + o.h + " 天内任一天"], p: sv("alert").pBreach || 0, impact: 4, go: { page: "console", mod: "comp" } },
    { k: "exc", l: ["Taxa de exceções acima de " + EXC_TOL + "%", "Exception rate above " + EXC_TOL + "%", "异常率高于 " + EXC_TOL + "%"], sub: ["em algum dia dos próximos " + o.h, "on any day in the next " + o.h, "未来 " + o.h + " 天内任一天"], p: sv("exc").pBreach || 0, impact: 3, go: { page: "console", mod: "exc" } },
    { k: "sla", l: ["KYB no prazo abaixo de " + SLA_MIN + "%", "KYB on time below " + SLA_MIN + "%", "KYB 按期率低于 " + SLA_MIN + "%"], sub: ["em algum dia dos próximos " + o.h, "on any day in the next " + o.h, "未来 " + o.h + " 天内任一天"], p: sv("sla").pBreach || 0, impact: 3, go: { page: "console", mod: "kyb" } },
    { k: "stp", l: ["Processamento direto abaixo de " + STP_MIN + "%", "Straight-through below " + STP_MIN + "%", "直通率低于 " + STP_MIN + "%"], sub: ["em algum dia dos próximos " + o.h, "on any day in the next " + o.h, "未来 " + o.h + " 天内任一天"], p: sv("stp").pBreach || 0, impact: 2, go: { page: "console", mod: "pay" } },
    { k: "grow", l: ["Próximos 7 dias acima dos últimos 7", "Next 7 days busier than the last 7", "未来 7 天高于过去 7 天"], sub: ["em número de pagamentos", "by number of payments", "按付款笔数"], p: pGrow, impact: 0, go: { page: "console", mod: "pay" }, good: true },
  ];
  const risky = events.filter((e) => !e.good), temp = Math.round((risky.reduce((a, e) => a + e.p * e.impact, 0) / risky.reduce((a, e) => a + e.impact, 0)) * 100);
  return {
    series, labels, fut,
    fx: { mid, vol: vol * 100, paths: endMid, pLoss, pnl, now, conf: rp.conf, h: fxDays, VaR, ES, be: bk.be, E: bk.E, pWindow, fan: { q: fq, hist: hc } },
    liq: { bal: cn.cny, safety: cn.safety, rate, pend: pj.pend, p3: lc[2] / 100, p6: lc[5] / 100, p12: lc[11] / 100, hrs: Math.max(0, cn.cny - pj.pend - cn.safety) / Math.max(1, rate), curve: lc, minQ },
    growth: { p: pGrow, next7, last7 }, events, temp, mape: mean(series.map((s) => s.fit.mape)),
  };
}
function ncdf(z: number) { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp((-z * z) / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }

export const tempBand = (t: number): ["ok" | "warn" | "bad", string] => (t >= 45 ? ["bad", T("alto", "high", "高")] : t >= 25 ? ["warn", T("atenção", "watch", "关注")] : ["ok", T("calmo", "calm", "平稳")]);
export const pTone = (p: number, good?: boolean): "ok" | "warn" | "bad" | "info" => (good ? "info" : p >= 0.5 ? "bad" : p >= 0.2 ? "warn" : "ok");

let varKey = "", varVal = 0;
/** The official VaR (USD): the simulation with no stress, 14 days ahead and a fixed seed, so every screen shows one number. fxBook().VaR is the formula's cross-check. */
export function officialVaR(): number {
  const bk = fxBook(), key = JSON.stringify([app.S.riskp, app.S.routes["USD-CNY"].mid, bk.fl.map((p) => [p.id, p.amt, p.rate])]);
  if (key !== varKey) { varVal = runForecast({ h: 14, conf: 90, vol: 1, shift: 0, seed: 7 }).fx.VaR; varKey = key; }
  return varVal;
}
