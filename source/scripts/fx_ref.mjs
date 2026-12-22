#!/usr/bin/env node
/* Refreshes src/lib/fxref.ts, the market reference behind the risk model: the last USD/CNY and USD/BRL rates and
 * the standard deviation of their last 30 daily log changes (Federal Reserve H.10, published on FRED).
 *
 *   node scripts/fx_ref.mjs                    downloads both series from FRED
 *   node scripts/fx_ref.mjs cny.csv brl.csv    reads FRED CSV files (date,value; holidays blank or ".")
 *
 * The values it replaces go to `past`, so scenarios saved on them move to the new ones (upgradeRisk in lib/store.ts).
 * If a value changes, update the narrations that say it aloud: x-var, x-quote and r-fx in src/lib/narration.ts.
 */
import { readFileSync, writeFileSync } from "node:fs";

const OUT = new URL("../src/lib/fxref.ts", import.meta.url), N = 30, files = process.argv.slice(2);
const get = async (id, file) => {
  if (file) return readFileSync(file, "utf8");
  const r = await fetch("https://fred.stlouisfed.org/graph/fredgraph.csv?id=" + id);
  if (!r.ok) throw new Error(id + ": HTTP " + r.status);
  return r.text();
};
const read = (csv, name, lo, hi) => {
  const obs = csv.trim().split(/\r?\n/).map((l) => l.split(",")).filter(([d, v]) => /^\d{4}-\d\d-\d\d$/.test(d) && +v > 0).map(([d, v]) => [d, +v]);
  if (obs.length < N + 1) throw new Error(name + ": needs at least " + (N + 1) + " daily rates, found " + obs.length);
  const rates = obs.slice(-N - 1), ret = rates.slice(1).map(([, v], i) => Math.log(v / rates[i][1])), mu = ret.reduce((a, b) => a + b, 0) / N;
  const [asOf, last] = rates[N], vol = Math.round(Math.sqrt(ret.reduce((a, x) => a + (x - mu) ** 2, 0) / (N - 1)) * 1e4) / 100;
  if (last < lo || last > hi || !(vol > 0 && vol < 10)) throw new Error(name + ": implausible values, rate " + last + ", volatility " + vol + "%");
  return { asOf, last, vol };
};
const cny = read(await get("DEXCHUS", files[0]), "USD/CNY", 5, 10), brl = read(await get("DEXBZUS", files[1]), "USD/BRL", 2, 15);
if (cny.asOf !== brl.asOf) throw new Error("The series end on different days: " + cny.asOf + " and " + brl.asOf);

const src = readFileSync(OUT, "utf8"), num = (k) => { const m = src.match(new RegExp(k + ": \\{ last: [\\d.]+, vol: ([\\d.]+)")); if (!m) throw new Error("fxref.ts: " + k + " not found"); return +m[1]; };
const old = [num("cny"), num("brl")], past = JSON.parse(src.match(/past: (\[\[.*\]\])/)[1]);
const same = (a, b) => a[0] === b[0] && a[1] === b[1], next = [cny.vol, brl.vol];
const list = [...past, old].filter((p, i, a) => !same(p, next) && a.findIndex((q) => same(p, q)) === i);
writeFileSync(OUT, src
  .replace(/asOf: "[\d-]+"/, `asOf: "${cny.asOf}"`)
  .replace(/cny: \{ last: [\d.]+, vol: [\d.]+/, `cny: { last: ${cny.last}, vol: ${cny.vol}`)
  .replace(/brl: \{ last: [\d.]+, vol: [\d.]+/, `brl: { last: ${brl.last}, vol: ${brl.vol}`)
  .replace(/past: \[\[.*\]\]/, `past: ${JSON.stringify(list).replaceAll(",", ", ")}`));
console.log(cny.asOf, "USD/CNY", cny.last, cny.vol + "%", "| USD/BRL", brl.last, brl.vol + "%", same(old, next) ? "| volatility unchanged" : "| volatility was " + old.join("% / ") + "%");
