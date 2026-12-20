import React from "react";
import { ExternalLink } from "lucide-react";
import { T, TA, getLang, loc } from "@/lib/i18n";
import { go, useApp, type GoTo } from "@/lib/store";
import { Listen } from "./Listen";
import { NAV } from "./nav";
import { nx } from "@/lib/locked";

/** José's first 90 days: the tracker page (jose-90-days.html, next to index.html) shown inside the app.
 *  Here progress stays in the visitor's browser; the live board with the directors' shared targets runs on claude.ai. */
const LIVE = "https://claude.ai/artifact/CM5sz7QvmaZ2Hp5ZtUxEgK";

/** The pages the plan is built on: its goals come from the GTM plan with BS2, FX Intel, the USDT flow, the radar and the risk charts. */
const BASIS: GoTo[] = [{ page: "gtm", sec: "g-plan" }, { page: "fxintel" }, { page: "usdt" }, { page: "radar" }, { page: "risk" }];

/** First day at NexaPay: 4 Jan 2027, the same date as START in jose-90-days.html. */
const START_UTC = Date.UTC(2027, 0, 4);

/** Calendar days from today (São Paulo calendar) to the first day, so the count turns over at Brasília midnight: 16 on 19 Dec 2026. */
function daysLeft(now = new Date()): number {
  let y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  try {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
    const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
    if (g("year") && g("month") && g("day")) { y = g("year"); m = g("month") - 1; d = g("day"); }
  } catch { /* no time-zone support: use the device's own date */ }
  return Math.round((START_UTC - Date.UTC(y, m, d)) / 864e5);
}

/** "Just N days left until José takes office 🥳", N being the whole days still to go before the first day, today not counted
 *  (15 on 19 Dec 2026: 20 Dec to 3 Jan). The day before says "tomorrow", the first day "today". Recounted every minute and
 *  whenever the tab comes back; hidden once the first day has passed. */
function TakesOffice() {
  const [n, setN] = React.useState(daysLeft);
  React.useEffect(() => {
    const tick = () => setN(daysLeft());
    const id = window.setInterval(tick, 60_000);
    const vis = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", vis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", vis); };
  }, []);
  if (n < 0) return null;
  const left = n - 1;
  const msg = n === 0
    ? T("Hoje o José assume o cargo na NexaPay 🥳", "Today José takes office at NexaPay 🥳", "今天 José 正式在 NexaPay 上任 🥳")
    : n === 1
      ? T("Amanhã o José assume o cargo na NexaPay 🥳", "Tomorrow José takes office at NexaPay 🥳", "明天 José 正式在 NexaPay 上任 🥳")
      : left === 1
        ? T("Falta só 1 dia para o José assumir o cargo 🥳", "Just 1 day left until José takes office 🥳", "距离 José 上任仅剩 1 天 🥳")
        : T(`Faltam só ${left} dias para o José assumir o cargo 🥳`, `Just ${left} days left until José takes office 🥳`, `距离 José 上任仅剩 ${left} 天 🥳`);
  const when = new Date(START_UTC).toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <div role="status" aria-live="polite" className="mb-5 flex items-center gap-4 rounded-2xl border-2 border-brand bg-brand-soft px-4 py-3.5 sm:px-5">
      <div className="nxp-pop flex h-16 w-16 flex-none flex-col items-center justify-center rounded-xl bg-brand text-brand-ink sm:h-[72px] sm:w-[72px]">
        {n <= 1
          ? <span className="text-[32px] leading-none">🥳</span>
          : <>
              <span className="font-display text-[30px] font-bold leading-none tabular-nums sm:text-[34px]">{left}</span>
              <span className="mt-1 text-[11px] font-semibold uppercase tracking-wide">{left === 1 ? T("dia", "day", "天") : T("dias", "days", "天")}</span>
            </>}
      </div>
      <div className="min-w-0">
        <p className="font-display text-[18px] font-bold leading-snug text-ink sm:text-[21px]">{msg}</p>
        <p className="mt-0.5 text-[13px] text-ink2">{T("Primeiro dia na NexaPay: ", "First day at NexaPay: ", "NexaPay 入职首日：")}{when} · {T("contagem atualizada todo dia", "count updates every day", "每日自动更新")}</p>
      </div>
    </div>
  );
}

export default function Ninety() {
  useApp();
  const ref = React.useRef<HTMLIFrameElement>(null);
  const [h, setH] = React.useState(1700);
  // The tracker follows the app's language and theme by itself once loaded; this only picks the first language.
  // On the closed site the tracker is decrypted into a same-origin copy first.
  const [src, setSrc] = React.useState(() => (nx() ? "" : "./jose-90-days.html#" + getLang()));
  React.useEffect(() => { const n = nx(); if (n) n.url("jose-90-days.html").then((u) => setSrc(u + "#" + getLang())).catch(() => {}); }, []);
  React.useEffect(() => {
    const f = ref.current;
    if (!f) return;
    let ro: ResizeObserver | null = null;
    const fit = () => {
      try {
        const d = f.contentDocument;
        if (!d?.body) return;
        ro?.disconnect();
        const set = () => setH(Math.max(640, d.documentElement.scrollHeight));
        ro = new ResizeObserver(set);
        ro.observe(d.body);
        set();
      } catch { /* served from another origin: keep the default height */ }
    };
    f.addEventListener("load", fit);
    fit();
    return () => { f.removeEventListener("load", fit); ro?.disconnect(); };
  }, []);
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-bold leading-tight sm:text-[32px]">{T("Os 90 dias do José", "José’s first 90 days", "José 的前 90 天")}</h1>
          <p className="mt-1 max-w-[72ch] text-[14px] text-ink2">{T(
            "Plano de 30-60-90 dias alinhado à Estratégia GTM (plano conjunto com o BS2), ao FX Intel e ao Radar de clientes. Aqui o progresso fica salvo neste navegador; o quadro ao vivo no Claude é o que os diretores compartilham.",
            "30-60-90 day plan in step with the GTM Strategy (the joint plan with BS2), FX Intel and the Prospect radar. Progress here is saved in this browser; the live board on Claude is the one the directors share.",
            "30-60-90 天计划，与“GTM 策略”（与 BS2 的联合计划）、“外汇情报”和“客户雷达”保持一致。此处的进度仅保存在本浏览器；董事共享的是 Claude 上的实时看板。")}</p>
          <Listen k="p-90" className="mt-3" />
          <nav aria-label={T("Páginas em que o plano se baseia", "Pages the plan is built on", "本计划依据的页面")} className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
            <span className="text-ink3">{T("Baseado em:", "Built on:", "依据：")}</span>
            {BASIS.map((b) => {
              const n = NAV.find((x) => x.page === b.page);
              if (!n) return null;
              const I = n.icon;
              return (
                <button key={b.page} type="button" onClick={() => go(b)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line2 bg-panel px-3 font-medium text-ink hover:border-ink">
                  <I className="h-3.5 w-3.5 text-ink3" />{TA(n.l)}
                </button>
              );
            })}
          </nav>
        </div>
        <a href={LIVE} target="_blank" rel="noopener" className="inline-flex h-10 flex-none items-center gap-2 rounded-lg border border-line2 bg-panel px-3.5 text-[13.5px] font-medium text-ink hover:border-ink">
          {T("Quadro ao vivo (Claude)", "Live board (Claude)", "实时看板（Claude）")}<ExternalLink className="h-4 w-4 text-ink3" />
        </a>
      </div>
      <TakesOffice />
      <iframe ref={ref} src={src || undefined} title={T("Os 90 dias do José", "José’s first 90 days", "José 的前 90 天")} loading="eager"
        className="block w-full overflow-hidden rounded-2xl border border-line bg-panel" style={{ height: h }} />
    </div>
  );
}
