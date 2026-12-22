/**
 * Market reference for the risk model. `vol` is the standard deviation, in % per day, of the last 30 daily log changes
 * in the Federal Reserve's H.10 rates. `past` keeps earlier defaults, so saved scenarios still on them can be updated.
 * Refresh with: node scripts/fx_ref.mjs
 */
export const FX_REF = {
  asOf: "2026-12-18",
  cny: { last: 6.703, vol: 0.11, src: "https://fred.stlouisfed.org/series/DEXCHUS" },
  brl: { last: 5.6691, vol: 1.32, src: "https://fred.stlouisfed.org/series/DEXBZUS" },
  past: [[0.35, 0.9]],
};
