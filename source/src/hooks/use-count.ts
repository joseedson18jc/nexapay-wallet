import React from "react";

export const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts up to the new value, so totals visibly move when an assumption changes. */
export function useCount(v: number, ms = 700) {
  const [d, setD] = React.useState(0), from = React.useRef(0);
  React.useEffect(() => {
    if (reduced()) { setD(v); from.current = v; return; }
    const a = from.current, t0 = performance.now(); let raf = 0;
    const step = (t: number) => { const k = Math.min(1, (t - t0) / ms), x = a + (v - a) * (1 - Math.pow(1 - k, 3)); setD(x); from.current = x; if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [v, ms]);
  return d;
}
