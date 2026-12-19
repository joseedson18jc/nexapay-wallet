// Subtitles: the narration split into short lines that can be read at a glance.
/** Split into sentences, then halve any line too long to read at a glance, at the punctuation nearest its middle. */
export function capLines(text: string): string[] {
  const out: string[] = [];
  const cut = (s: string) => {
    s = s.trim(); if (!s) return;
    if (s.length <= 150) { out.push(s); return; }
    const mid = s.length / 2; let best = -1;
    for (let i = 0; i < s.length; i++) if (/[;:,，；：、]/.test(s[i]) && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    if (best < 20 || best > s.length - 20) { out.push(s); return; }
    cut(s.slice(0, best + 1)); cut(s.slice(best + 1));
  };
  sentences(text).forEach(cut);
  return out.length ? out : [text];
}
const END = ".!?。！？", CLOSE = "\"'”’」』)）", JOIN = ",，、;；:：";
const ABBR = /\b(?:Ms|Mr|Mrs|Dr|Sr|Sra|Prof|vs|e\.g|i\.e)\.$/i;
/** Sentence ends: not inside a number (5.42), after a title (Ms.), or before a comma that follows a quote ("…?", you…). */
export function sentences(t: string): string[] {
  const out: string[] = []; let start = 0;
  for (let i = 0; i < t.length; i++) {
    if (!END.includes(t[i])) continue;
    let j = i; while (j + 1 < t.length && (END + CLOSE).includes(t[j + 1])) j++;
    const next = t[j + 1], cjk = "。！？".includes(t[i]);
    const stop = next === undefined || (!JOIN.includes(next) && (cjk || /\s/.test(next)) && !(t[i] === "." && ABBR.test(t.slice(start, i + 1))));
    if (stop) { out.push(t.slice(start, j + 1)); start = j + 1; }
    i = j;
  }
  if (start < t.length) out.push(t.slice(start));
  return out;
}
