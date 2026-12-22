import React from "react";
import { Listen } from "./Listen";
import { ArrowDownRight, ArrowRight, ArrowUpRight, KeyRound, Minus, Play, RotateCcw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { H, T, TA, ago, clock, money, moneyShort, num, pct, signed } from "@/lib/i18n";
import { app, go, setUI, useVersion } from "@/lib/store";
import { NOT_CONFIGURED, aiErr, aiOff, aiReady, aiSource, claudeForecast, getAi, lastView, modelName, useAi, type ClaudeView } from "@/lib/claude";
import { ops, setStress } from "@/lib/aiops";
import { validateWeek, CONF_Q, EXC_TOL, STP_MIN, pTone, runForecast, tempBand, type Forecast, type Opts, type SeriesFc } from "@/lib/forecast";
import { Btn, Chip, Panel, Seg, Table } from "./ui";
import { LineChart, Legend } from "./charts";
import { Count, FanChart, Gauge, Histogram, MiniFan, TempDial, Typewriter } from "./aiviz";

const fmtOf = (s: { unit: SeriesFc["unit"] }) => (v: number) => (s.unit === "n" ? num(v, 0) : s.unit === "pct" ? pct(v, 1) : num(v, 4));
const DIR = { up: ArrowUpRight, down: ArrowDownRight, flat: Minus };

/** One forecast per store version and setting; the work is a few milliseconds. */
export function useForecast(o: Opts) {
  const v = useVersion();
  return React.useMemo(() => runForecast(o), [v, o.h, o.conf, o.vol, o.shift, o.seed]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Odds in whole percent; a small but real chance reads "<1%", not "0%". */
const odds = (p: number) => (p > 0 && p < 0.005 ? "<1%" : Math.round(p * 100) + "%");

function narrative(f: Forecast, o: Opts): string[] {
  const s = (k: string) => f.series.find((x) => x.k === k)!, pay = s("pay"), al = s("alert"), ex = s("exc"), band = tempBand(f.temp);
  const risky = f.events.filter((e) => !e.good).sort((a, b) => b.p * b.impact - a.p * a.impact), top = risky[0];
  const dirW = (d: string) => (d === "up" ? T("em alta", "trending up", "呈上升趋势") : d === "down" ? T("em queda", "trending down", "呈下降趋势") : T("estáveis", "holding steady", "保持平稳"));
  return [
    T("Temperatura de risco " + f.temp + "/100 (" + band[1] + "). Maior risco agora, por chance e impacto: " + TA(top.l) + ", com " + Math.round(top.p * 100) + "% de chance " + TA(top.sub) + ".", "Risk temperature " + f.temp + "/100 (" + band[1] + "). Top risk now, by odds and impact: " + TA(top.l) + ", " + Math.round(top.p * 100) + "% odds " + TA(top.sub) + ".", "风险温度 " + f.temp + "/100（" + band[1] + "）。当前首要风险（概率 × 影响）：" + TA(top.l) + "，概率 " + Math.round(top.p * 100) + "%（" + TA(top.sub) + "）。"),
    T("Pagamentos " + dirW(pay.dir) + ": " + signed(pay.chg) + " na média diária dos próximos " + Math.min(7, o.h) + " dias; faixa de " + o.conf + "% no dia " + o.h + ": " + num(pay.lo, 0) + " a " + num(pay.hi, 0) + ". Chance de uma semana mais movimentada que a anterior: " + Math.round(f.growth.p * 100) + "%.", "Payments are " + dirW(pay.dir) + ": " + signed(pay.chg) + " in the daily average over the next " + Math.min(7, o.h) + " days; " + o.conf + "% range on day " + o.h + ": " + num(pay.lo, 0) + " to " + num(pay.hi, 0) + ". Odds of a busier week than the last: " + Math.round(f.growth.p * 100) + "%.", "付款" + dirW(pay.dir) + "：未来 " + Math.min(7, o.h) + " 天日均 " + signed(pay.chg) + "；第 " + o.h + " 天 " + o.conf + "% 区间：" + num(pay.lo, 0) + " 至 " + num(pay.hi, 0) + "。下周比上周更忙的概率：" + Math.round(f.growth.p * 100) + "%。"),
    T("Alertas: mediana de " + pct(al.end, 1) + " no dia " + o.h + " contra tolerância de " + pct(app.S.riskp.tol, 0) + "; " + Math.round((al.pBreach || 0) * 100) + "% de chance de estourar. Exceções: " + Math.round((ex.pBreach || 0) * 100) + "% de chance de passar de " + EXC_TOL + "%.", "Alerts: median " + pct(al.end, 1) + " on day " + o.h + " against a tolerance of " + pct(app.S.riskp.tol, 0) + "; " + Math.round((al.pBreach || 0) * 100) + "% odds of a breach. Exceptions: " + Math.round((ex.pBreach || 0) * 100) + "% odds of going above " + EXC_TOL + "%.", "预警：第 " + o.h + " 天中位数 " + pct(al.end, 1) + "，容忍度 " + pct(app.S.riskp.tol, 0) + "；超限概率 " + Math.round((al.pBreach || 0) * 100) + "%。异常：超过 " + EXC_TOL + "% 的概率 " + Math.round((ex.pBreach || 0) * 100) + "%。"),
    T("Câmbio: volatilidade diária de " + pct(f.fx.vol, 2) + "; " + odds(f.fx.pLoss) + " de chance de a carteira travada perder dinheiro; VaR " + f.fx.conf + "% em " + f.fx.h + " dia(s) de " + money(f.fx.VaR, "USD") + " (perda média na cauda " + money(f.fx.ES, "USD") + ").", "FX: daily volatility " + pct(f.fx.vol, 2) + "; " + odds(f.fx.pLoss) + " odds the locked book loses money; " + f.fx.h + "-day " + f.fx.conf + "% VaR " + money(f.fx.VaR, "USD") + " (average tail loss " + money(f.fx.ES, "USD") + ").", "汇率：日波动率 " + pct(f.fx.vol, 2) + "；锁定头寸亏损概率 " + odds(f.fx.pLoss) + "；" + f.fx.conf + "% VaR " + money(f.fx.VaR, "USD") + "（尾部平均损失 " + money(f.fx.ES, "USD") + "）。"),
    T("Liquidez: " + Math.round(f.liq.p6 * 100) + "% de chance de o parceiro na China cruzar a linha de segurança em 6 h sem nova transferência" + (f.liq.hrs < 12 ? ", por volta das " + clock(Date.now() + f.liq.hrs * H) : "") + ".", "Liquidity: " + Math.round(f.liq.p6 * 100) + "% odds the China partner crosses its safety line within 6 h without a top-up" + (f.liq.hrs < 12 ? ", around " + clock(Date.now() + f.liq.hrs * H) : "") + ".", "流动性：若不补充资金，中国合作方 6 小时内跌破安全线的概率为 " + Math.round(f.liq.p6 * 100) + "%" + (f.liq.hrs < 12 ? "，约在 " + clock(Date.now() + f.liq.hrs * H) : "") + "。"),
  ];
}
const ACT: Record<string, () => string> = {
  liq: () => T("Transferir para o parceiro na China antes do horário projetado.", "Top up the China partner before the projected time.", "在预计时间前向中国合作方调拨资金。"),
  fx: () => T("Encurtar a validade da cotação ou ajustar o spread USD/CNY enquanto a volatilidade estiver alta.", "Shorten quote validity or adjust the USD/CNY spread while volatility is high.", "波动较高时缩短报价有效期或调整 USD/CNY 点差。"),
  alert: () => T("Reforçar horas de compliance e zerar os alertas abertos primeiro.", "Add compliance reviewer hours and clear open alerts first.", "增加合规审核人手，优先清理未结预警。"),
  exc: () => T("Trabalhar a fila de exceções e cobrar documentos faltantes.", "Work the exceptions queue and chase missing documents.", "处理异常队列，催办缺失文件。"),
  sla: () => T("Limpar a fila de KYB começando pelos casos de risco alto.", "Clear the KYB queue, starting with high-risk cases.", "从高风险案件开始清理 KYB 队列。"),
  stp: () => T("Checar latência dos provedores e regras de nova tentativa.", "Check provider latency and retry rules.", "检查提供方延迟与重试规则。"),
};

export function AiForecast() {
  useVersion();
  // Stress lives in the saved state so Claude's autopilot can tune it too (lib/aiops.ts).
  const stress = ops().stress, vol = stress.vol, shift = stress.shift;
  const setVol = (v: number) => setStress(v, ops().stress.shift), setShift = (v: number) => setStress(ops().stress.vol, v);
  const [h, setH] = React.useState<7 | 14 | 30>(14), [cf, setCf] = React.useState<80 | 90 | 95>(90), [seed, setSeed] = React.useState(7), [live, setLive] = React.useState(false), [sel, setSel] = React.useState("alert");
  const o: Opts = { h, conf: cf, vol, shift, seed };
  const f = useForecast(o), [ql, qh] = CONF_Q[cf];
  React.useEffect(() => { if (!live) return; const t = setInterval(() => { if (!document.hidden) setSeed((s) => s + 1); }, 3500); return () => clearInterval(t); }, [live]);
  const neutral = vol === 1 && shift === 0;
  const base = React.useMemo(() => neutral ? f : runForecast({...o, vol: 1, shift: 0}), [neutral, f]);
  const lines = narrative(f, o), band = tempBand(f.temp);
  const risky = f.events.filter((e) => !e.good).sort((a, b) => b.p * b.impact - a.p * a.impact);
  const s = f.series.find((x) => x.k === sel), isFx = sel === "fx";
  const tabs: [string, string, string][] = [...f.series.map((x) => [x.k, TA(x.name), x.color] as [string, string, string]), ["fx", "USD/CNY", "var(--s6)"]];
  const cards = [...f.series.map((x) => ({ k: x.k, name: TA(x.name), color: x.color, now: fmtOf(x)(x.now), chg: x.chg, dir: x.dir, good: (x.dir === "up") === (x.better === "up") || x.dir === "flat", hist: x.hist, q: x.fan.q, p: x.k === "pay" ? f.growth.p : x.pBreach || 0, pl: x.k === "pay" ? T("semana mais cheia", "busier week", "更忙的一周") : T("chance de estourar", "odds of a breach", "超限概率"), isGood: x.k === "pay" })),
    { k: "fx", name: "USD/CNY", color: "var(--s6)", now: num(f.fx.mid, 4), chg: (f.fx.fan.q[50][h - 1] / f.fx.mid - 1) * 100, dir: (Math.abs(f.fx.fan.q[50][h - 1] / f.fx.mid - 1) < 0.002 ? "flat" : f.fx.fan.q[50][h - 1] > f.fx.mid ? "up" : "down") as "up" | "down" | "flat", good: true, hist: f.fx.fan.hist, q: f.fx.fan.q, p: f.fx.pLoss, pl: T("chance de perda", "odds of a loss", "亏损概率"), isGood: false }];
  const scen: [string, string, string, string, string][] = (() => {
    const g = (k: string) => f.series.find((x) => x.k === k)!, at = (x: SeriesFc, p: number) => x.fan.q[p][h - 1];
    const row = (l: string, lo: number, md: number, hi: number, fmt: (v: number) => string, badHigh: boolean, note: string): [string, string, string, string, string] => [l, fmt(badHigh ? hi : lo), fmt(md), fmt(badHigh ? lo : hi), note];
    const pnl = f.fx.pnl.slice().sort((a, b) => a - b), pq = (p: number) => pnl[Math.floor((pnl.length - 1) * p)];
    return [
      row(T("Pagamentos nos próximos 7 dias", "Payments over the next 7 days", "未来 7 天付款笔数"), f.growth.next7[10], f.growth.next7[50], f.growth.next7[90], (v) => num(v, 0), false, T("últimos 7: ", "last 7: ", "过去 7 天：") + num(f.growth.last7, 0)),
      row(T("Taxa de alertas no dia ", "Alert rate on day ", "第 ") + h + T("", "", " 天预警率"), at(g("alert"), 10), at(g("alert"), 50), at(g("alert"), 90), (v) => pct(v, 1), true, T("tolerância ", "tolerance ", "容忍度 ") + pct(app.S.riskp.tol, 0)),
      row(T("Taxa de exceções no dia ", "Exception rate on day ", "第 ") + h + T("", "", " 天异常率"), at(g("exc"), 10), at(g("exc"), 50), at(g("exc"), 90), (v) => pct(v, 1), true, T("limite ", "limit ", "上限 ") + EXC_TOL + "%"),
      row(T("Processamento direto no dia ", "Straight-through on day ", "第 ") + h + T("", "", " 天直通率"), at(g("stp"), 10), at(g("stp"), 50), at(g("stp"), 90), (v) => pct(v, 1), false, T("mínimo ", "floor ", "下限 ") + STP_MIN + "%"),
      row("USD/CNY " + T("no dia ", "on day ", "第 ") + h + T("", "", " 天"), f.fx.fan.q[10][h - 1], f.fx.fan.q[50][h - 1], f.fx.fan.q[90][h - 1], (v) => num(v, 4), false, T("hoje ", "today ", "今天 ") + num(f.fx.mid, 4)),
      row(T("Resultado da carteira travada", "Locked book result", "锁定头寸损益"), pq(0.1), pq(0.5), pq(0.9), (v) => money(v, "USD"), false, money(f.fx.E, "CNY") + T(" em trânsito", " in flight", " 在途")),
      row(T("Menor saldo CNY na China em 12 h", "Lowest China CNY balance in 12 h", "12 小时内中国 CNY 最低余额"), f.liq.minQ[10], f.liq.minQ[50], f.liq.minQ[90], (v) => moneyShort(v, "CNY"), false, T("linha de segurança ", "safety line ", "安全线 ") + moneyShort(f.liq.safety, "CNY")),
    ];
  })();
  return (
    <section id="s-ai" className="scroll-mt-28">
      <div className="overflow-hidden rounded-2xl border border-line bg-panel">
        <div className="ai-stripe h-1.5" />
        <div className="p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-[720px]">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-s7"><Sparkles className="h-4 w-4" />{T("Previsão com IA · modelo no próprio navegador", "AI forecast · on-device model", "AI 预测 · 浏览器内模型")}</div>
              <h2 className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[24px] font-bold leading-tight">{T("Para onde cada risco está indo", "Where each risk is heading", "各项风险的走向")}<Listen k="r-ai" /></h2>
              <p className="mt-1 text-[14px] leading-relaxed text-ink2">{T("Tendência, chances e cenários calculados a partir dos dados do painel com suavização exponencial e milhares de simulações de Monte Carlo. Mude o horizonte, a confiança ou o estresse para recalcular.", "Trend, odds and scenarios computed from the panel's data with exponential smoothing and thousands of Monte Carlo simulations. Change the horizon, confidence or stress to rerun.", "基于面板数据，通过指数平滑和数千次蒙特卡洛模拟计算趋势、概率与情景。调整预测期、置信度或压力即可重新计算。")}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={live} onClick={() => setLive(!live)} className={cn("inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px] font-semibold transition", live ? "border-transparent bg-hot-soft text-hot" : "border-line2 bg-panel text-ink2 hover:border-ink")}>
                <span className="relative flex h-2.5 w-2.5">{live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-hot-fill opacity-70" />}<span className={cn("relative inline-flex h-2.5 w-2.5 rounded-full", live ? "bg-hot-fill" : "bg-ink3")} /></span>{live ? T("Ao vivo", "Live", "实时") : <><Play className="h-3.5 w-3.5" />{T("Ao vivo", "Live", "实时")}</>}
              </button>
              <Btn sm onClick={() => setSeed(seed + 1)}><RotateCcw className="h-3.5 w-3.5" />{T("Simular de novo", "Run again", "重新模拟")}</Btn>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-3 rounded-xl bg-sunk p-3">
            <label className="flex flex-col gap-1 text-[12px] font-medium text-ink3">{T("Horizonte", "Horizon", "预测期")}<Seg size="sm" value={String(h) as "7" | "14" | "30"} onChange={(v) => setH(+v as 7 | 14 | 30)} options={[["7", T("7 dias", "7 days", "7 天")], ["14", T("14 dias", "14 days", "14 天")], ["30", T("30 dias", "30 days", "30 天")]]} /></label>
            <label className="flex flex-col gap-1 text-[12px] font-medium text-ink3">{T("Confiança", "Confidence", "置信度")}<Seg size="sm" value={String(cf) as "80" | "90" | "95"} onChange={(v) => setCf(+v as 80 | 90 | 95)} options={[["80", "80%"], ["90", "90%"], ["95", "95%"]]} /></label>
            <label className="flex min-w-[170px] flex-1 flex-col gap-1 text-[12px] font-medium text-ink3">{T("Estresse de volatilidade", "Volatility stress", "波动率压力")} · <b className="text-ink">×{num(vol, 2)}</b><input type="range" min={0.5} max={3} step={0.25} value={vol} onChange={(e) => setVol(+e.target.value)} className="accent-[var(--s7)]" /></label>
            <label className="flex min-w-[170px] flex-1 flex-col gap-1 text-[12px] font-medium text-ink3">{T("Choque de volume", "Volume shock", "交易量冲击")} · <b className="text-ink">{shift > 0 ? "+" : ""}{shift}%</b><input type="range" min={-30} max={30} step={5} value={shift} onChange={(e) => setShift(+e.target.value)} className="accent-[var(--s1)]" /></label>
            <div className="flex w-full flex-wrap items-center gap-2 border-t border-line2 pt-3">
              {([[1, 0, T("Base", "Baseline", "基准")], [1, 25, T("Pico de demanda", "Demand surge", "需求激增")], [2, 15, T("Estresse", "Stress", "压力")]] as const).map(([v, d, name]) =>
                <button key={name} type="button" className="nx-pill" aria-pressed={vol === v && shift === d} onClick={() => setStress(v, d)}>{name}</button>)}
              <span className="text-[12px] text-ink2">{T("Simulação local com histórico sintético", "Local simulation with synthetic history", "本地模拟，使用合成历史数据")}</span>
            </div>
            {!neutral && <div className="grid w-full gap-2 text-[13px] sm:grid-cols-3" aria-live="polite">
              {[[T("Pagamentos em 7 dias · P50","7-day payments · P50","7 天付款 · P50"),num(base.growth.next7[50]),num(f.growth.next7[50])],
                [T("Até o limite de caixa","Time to safety line","到达安全线时间"), num(base.liq.hrs,1)+" h",num(f.liq.hrs,1)+" h"],
                ["VaR "+f.fx.conf+"% · USD",num(base.fx.VaR,2),num(f.fx.VaR,2)]].map(([l,a,b]) =>
                <div key={l} className="rounded-lg bg-panel p-3">{l}<div className="text-ink2">{T("Base","Baseline","基准")} {a} → <strong className="text-ink">{b}</strong></div></div>)}
            </div>}
            {stress.by === "AI" && <span className="w-full text-[12px] leading-snug text-s7">✦ {T("Estresse definido pelo Claude", "Stress set by Claude", "压力由 Claude 设定")}{stress.why ? ": " + stress.why : ""}</span>}
          </div>

          {/* Temperature + analyst */}
          <div className="mt-5 grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
            <div className="flex flex-col items-center rounded-xl border border-line p-4 text-center">
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-[12.5px] font-semibold text-ink3">{T("Temperatura de risco", "Risk temperature", "风险温度")}<Listen k="x-temp" label={T("Temperatura de risco", "Risk temperature", "风险温度")} /></div>
              <TempDial t={f.temp} />
              <Chip tone={band[0]}>{band[1]}</Chip>
              <p className="mt-2 text-[12px] leading-snug text-ink3">{T("Média das chances de cada evento ponderada pelo impacto (0 a 100).", "Average of each event's odds weighted by impact (0 to 100).", "各事件概率按影响加权的平均值（0 至 100）。")}</p>
            </div>
            <div className="rounded-xl border border-line p-4">
              <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold"><span className="grid h-6 w-6 place-items-center rounded-md bg-s7-soft text-s7"><Sparkles className="h-3.5 w-3.5" /></span>{T("Leitura do analista de IA", "AI analyst's read", "AI 分析师解读")}</div>
              <ul className="flex flex-col gap-2 text-[13.5px] leading-relaxed">{lines.map((l, i) => <li key={i} className="flex gap-2"><i className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full" style={{ background: ["var(--s7)", "var(--s1)", "var(--s5)", "var(--s6)", "var(--s3)"][i] }} /><Typewriter text={l} /></li>)}</ul>
              <div className="mt-3 border-t border-line pt-3">
                <div className="mb-1.5 text-[12.5px] font-semibold text-ink3">{T("O que fazer primeiro", "What to do first", "优先行动")}</div>
                <ol className="flex flex-col gap-1.5">{risky.slice(0, 3).map((e, i) => <li key={e.k}><button type="button" onClick={() => go(e.go)} className="group flex w-full items-start gap-2 text-left text-[13.5px]"><b className="fig grid h-5 w-5 flex-none place-items-center rounded-full bg-ink text-[11px] text-bg">{i + 1}</b><span className="flex-1">{ACT[e.k]()} <span className="text-ink3">({Math.round(e.p * 100)}%)</span></span><ArrowRight className="mt-0.5 h-3.5 w-3.5 flex-none text-ink3 group-hover:text-ink" /></button></li>)}</ol>
              </div>
            </div>
          </div>

          <ClaudePanel f={f} o={o} apply={(v, sh) => setStress(v, sh)} />

          {/* Trend cards */}
          <h3 className="mb-3 mt-7 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[16px] font-bold">{T("Tendências", "Trends", "趋势")}<Listen k="x-trends" label={T("Tendências", "Trends", "趋势")} /> <span className="text-[12.5px] font-normal text-ink3">{T("· cartões com 14 dias de histórico e previsão de " + h + " dias", "· cards show 14 days of history and a " + h + "-day forecast", "· 卡片显示近 14 天与未来 " + h + " 天预测")}</span></h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {cards.map((c) => { const Ic = DIR[c.dir]; return (
              <button key={c.k} type="button" onClick={() => setSel(c.k)} aria-pressed={sel === c.k} className={cn("rounded-xl border bg-panel p-3 text-left transition hover:-translate-y-0.5", sel === c.k ? "border-ink shadow-pop" : "border-line hover:border-line2")}>
                <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink3"><i className="h-2 w-2 rounded-full" style={{ background: c.color }} />{c.name}</div>
                <div className="mt-0.5 flex items-baseline justify-between gap-1"><b className="fig text-[18px]">{c.now}</b><span className={cn("inline-flex items-center text-[12px] font-semibold", c.dir === "flat" ? "text-ink3" : c.good ? "text-ok" : "text-hot")}><Ic className="h-3.5 w-3.5" />{signed(c.chg, 1)}</span></div>
                <MiniFan hist={c.hist} q={c.q} lo={ql} hi={qh} color={c.color} />
                <div className="mt-1 flex items-center justify-between text-[11.5px]"><span className="text-ink3">{c.pl}</span><Chip tone={pTone(c.p, c.isGood)} icon={false}><Count v={c.p * 100} fmt={(v) => Math.round(v) + "%"} /></Chip></div>
              </button>); })}
          </div>

          {/* Fan chart */}
          <div className="mt-6 rounded-xl border border-line p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="scroll-x no-sb flex gap-1">{tabs.map(([k, l, c]) => <button key={k} type="button" aria-pressed={sel === k} onClick={() => setSel(k)} className={cn("flex flex-none items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition", sel === k ? "bg-ink text-bg" : "bg-sunk text-ink2 hover:text-ink")}><i className="h-2 w-2 rounded-full" style={{ background: c }} />{l}</button>)}</div>
              <span className="text-[12px] text-ink3">{T("Histórico de 30 dias · faixa clara " + cf + "% · escura 50%", "30-day history · light band " + cf + "% · dark band 50%", "30 天历史 · 浅色带 " + cf + "% · 深色带 50%")}</span>
            </div>
            {isFx
              ? <FanChart labels={f.labels} fut={f.fut} hist={f.fx.fan.hist} q={f.fx.fan.q} lo={ql} hi={qh} color="var(--s6)" fmt={(v) => num(v, 3)} aria="USD/CNY forecast" />
              : s && <FanChart labels={f.labels} fut={f.fut} hist={s.hist} q={s.fan.q} lo={ql} hi={qh} color={s.color} fmt={fmtOf(s)} thr={s.thr ? { v: s.thr.v, label: TA(s.thr.label) + " " + fmtOf(s)(s.thr.v) } : undefined} aria={TA(s.name) + " forecast"} />}
            {s && !isFx && <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12.5px] sm:grid-cols-4">
              <span className="text-ink3">{T("Agora", "Now", "当前")} <b className="text-ink">{fmtOf(s)(s.now)}</b></span>
              <span className="text-ink3">{T("Mediana no dia ", "Median on day ", "第 ") + h + T("", "", " 天中位数")} <b className="text-ink">{fmtOf(s)(s.end)}</b></span>
              <span className="text-ink3">{cf}% <b className="text-ink">{fmtOf(s)(s.lo)} – {fmtOf(s)(s.hi)}</b></span>
              {s.pBreach != null ? <span className="text-ink3">{T("Chance de estourar", "Odds of a breach", "超限概率")} <b className="text-ink">{Math.round(s.pBreach * 100)}%</b></span> : <span className="text-ink3">{T("Semana mais cheia", "Busier week", "更忙的一周")} <b className="text-ink">{Math.round(f.growth.p * 100)}%</b></span>}
              <span className="col-span-2 font-mono text-[11.5px] text-ink3 sm:col-span-4">ETS(A,Ad,{s.fit.m > 1 ? "A" : "N"}) · α={num(s.fit.alpha, 2)} β={num(s.fit.beta, 2)}{s.fit.m > 1 ? " γ=" + num(s.fit.gamma, 2) + " m=7" : ""} φ={num(s.fit.phi, 2)} · MAPE ({T("ajuste","in-sample","样本内")}) {pct(s.fit.mape, 1)} · {num(1500)} {T("trajetórias", "paths", "条路径")}</span>
            </div>}
            {s && <ModelCheck series={s} />}
            {isFx && <p className="mt-3 font-mono text-[11.5px] text-ink3">GBM · σ<sub>d</sub>={pct(f.fx.vol, 3)} · {num(4000)} {T("trajetórias", "paths", "条路径")}</p>}
          </div>

          {/* Event gauges */}
          <h3 className="mb-3 mt-7 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[16px] font-bold">{T("Chances dos eventos", "Event odds", "事件概率")}<Listen k="x-odds" /></h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
            {f.events.map((e) => { const tn = pTone(e.p, e.good); return (
              <button key={e.k} type="button" onClick={() => go(e.go)} className="group flex flex-col items-center rounded-xl border border-line p-3 text-center transition hover:border-ink">
                <Gauge p={e.p} tone={tn} label={TA(e.l)} size={120} />
                <b className="mt-1 text-[12.5px] leading-snug">{TA(e.l)}</b>
                <span className="text-[11.5px] leading-snug text-ink3">{TA(e.sub)}</span>
                {!e.good && <span className="mt-1 text-[11px] text-ink3">{T("impacto ", "impact ", "影响 ") + e.impact + "/5"}</span>}
              </button>); })}
          </div>

          {/* Odds over time + Monte Carlo */}
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-line p-4">
              <h4 className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[14.5px] font-bold">{T("Chance acumulada dia a dia", "Cumulative odds, day by day", "逐日累计概率")}<Listen k="x-cum" label={T("Chance acumulada dia a dia", "Cumulative odds, day by day", "逐日累计概率")} /></h4>
              <p className="mb-2 text-[12.5px] text-ink3">{T("Probabilidade de o evento já ter acontecido até cada dia.", "Probability the event has happened by each day.", "截至每天事件已发生的概率。")}</p>
              <LineChart labels={f.fut} min={0} max={100} fmt={(v) => num(v, 0) + "%"} aria="cumulative odds" series={f.series.filter((x) => x.curve).map((x) => ({ name: TA(x.name), color: x.color, data: x.curve! }))} />
              <Legend items={f.series.filter((x) => x.curve).map((x) => [TA(x.name), x.color])} />
            </div>
            <div className="rounded-xl border border-line p-4">
              <h4 className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[14.5px] font-bold">{T("Monte Carlo: carteira travada em CNY", "Monte Carlo: locked CNY book", "蒙特卡洛：锁定 CNY 头寸")}<Listen k="x-mc" label={T("Monte Carlo: carteira travada em CNY", "Monte Carlo: locked CNY book", "蒙特卡洛：锁定 CNY 头寸")} /></h4>
              <p className="mb-2 text-[12.5px] text-ink3">{T("Resultado em USD de 4.000 cenários do USD/CNY em " + Math.max(1, app.S.riskp.h) + " dia(s). Vermelho: perda; azul: ganho. VaR e ES medem a queda a partir do valor de hoje (" + money(f.fx.now, "USD") + "), com a confiança e o prazo do painel de câmbio.", "USD result across 4,000 USD/CNY scenarios over " + Math.max(1, app.S.riskp.h) + " day(s). Red: loss; blue: gain. VaR and ES measure the drop from today's value (" + money(f.fx.now, "USD") + "), at the FX panel's confidence and horizon.", "4,000 个 USD/CNY 情景在 " + Math.max(1, app.S.riskp.h) + " 天内的 USD 损益。红：亏损；蓝：盈利。VaR 与 ES 衡量相对今日价值（" + money(f.fx.now, "USD") + "）的下跌，采用汇率面板的置信度与期限。")}</p>
              {f.fx.E > 0 ? <>
                <Histogram values={f.fx.pnl} fmt={(v) => moneyShort(v, "USD")} marks={[{ v: f.fx.now - f.fx.VaR, label: "VaR " + f.fx.conf + "%" }, { v: f.fx.now - f.fx.ES, label: "ES" }]} aria="P&L distribution" />
                <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[12px]">
                  <div className="rounded-lg bg-sunk p-2"><div className="text-ink3">{T("Chance de perda", "Odds of a loss", "亏损概率")}</div><b className="fig text-[16px]"><Count v={f.fx.pLoss * 100} fmt={(v) => odds(v / 100)} /></b></div>
                  <div className="rounded-lg bg-sunk p-2"><div className="text-ink3">VaR {f.fx.conf}% · {f.fx.h}d</div><b className="fig text-[16px]">{money(f.fx.VaR, "USD")}</b></div>
                  <div className="rounded-lg bg-sunk p-2"><div className="text-ink3">{T("Perda média na cauda", "Average tail loss", "尾部平均损失")}</div><b className="fig text-[16px]">{money(f.fx.ES, "USD")}</b></div>
                </div>
              </> : <p className="py-10 text-center text-ink3">{T("Nenhum pagamento em CNY em trânsito agora.", "No CNY payment in flight right now.", "当前没有在途 CNY 付款。")}</p>}
            </div>
          </div>

          {/* Liquidity */}
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="rounded-xl border border-line p-4">
              <h4 className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[14.5px] font-bold">{T("Parceiro na China: chance de cruzar a linha de segurança", "China partner: odds of crossing the safety line", "中国合作方：跌破安全线的概率")}<Listen k="x-liq" label={T("Parceiro na China: linha de segurança", "China partner: safety line", "中国合作方：安全线")} /></h4>
              <p className="mb-2 text-[12.5px] text-ink3">{T("Projeção de 12 h sem novo aporte. Saída de referência de " + moneyShort(f.liq.rate, "CNY") + "/h com volatilidade de " + pct(30*vol,1) + ".", "Next 12 hours without a top-up. Reference outflow of " + moneyShort(f.liq.rate, "CNY") + "/h with " + pct(30*vol,1) + " volatility.", "未来 12 小时，不补充资金；平均流出 " + moneyShort(f.liq.rate, "CNY") + "/小时，波动率 " + pct(30*vol,1) + "。")}</p>
              <LineChart area labels={f.liq.curve.map((_, i) => "+" + (i + 1) + "h")} series={[{ name: T("Chance acumulada", "Cumulative odds", "累计概率"), color: "var(--s8)", data: f.liq.curve }]} min={0} max={100} fmt={(v) => num(v, 0) + "%"} h={190} aria="liquidity odds" />
            </div>
            <div className="grid grid-cols-3 content-start gap-2 rounded-xl border border-line p-4">
              {([["3 h", f.liq.p3], ["6 h", f.liq.p6], ["12 h", f.liq.p12]] as const).map(([l, p]) => <div key={l} className="flex flex-col items-center"><Gauge p={p} tone={pTone(p)} size={104} label={l} /><span className="text-[12px] text-ink3">{T("em ", "within ", "") + l + T("", "", "内")}</span></div>)}
              <div className="col-span-3 mt-2 text-[12.5px] leading-relaxed text-ink2">{T("Menor saldo provável (P50): ", "Likely lowest balance (P50): ", "可能最低余额（P50）：")}<b className="text-ink">{money(f.liq.minQ[50], "CNY")}</b>{T(" · linha de segurança ", " · safety line ", " · 安全线 ") + money(f.liq.safety, "CNY")}</div>
              <Btn sm className="col-span-3 mt-1" onClick={() => go({ page: "console", mod: "funds", tab: "bal" })}>{T("Abrir saldos e transferências", "Open balances and transfers", "打开头寸与调拨")}<ArrowRight className="h-3.5 w-3.5" /></Btn>
            </div>
          </div>

          {/* Scenarios */}
          <h3 className="mb-3 mt-7 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[16px] font-bold">{T("Cenários", "Scenarios", "情景")}<Listen k="x-scen" label={T("Cenários", "Scenarios", "情景")} /> <span className="text-[12.5px] font-normal text-ink3">{T("· estresse e alta são 1 em 10 (P10/P90)", "· stress and upside are 1 in 10 (P10/P90)", "· 压力与乐观情景各为十分之一（P10/P90）")}</span></h3>
          <Table><thead><tr><th>{T("Indicador", "Measure", "指标")}</th><th className="r"><span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-s8" />{T("Estresse", "Stress", "压力")}</span></th><th className="r"><span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-s1" />{T("Mediano", "Median", "中位")}</span></th><th className="r"><span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-s3" />{T("Alta", "Upside", "乐观")}</span></th><th className="hidden md:table-cell">{T("Referência", "Reference", "参照")}</th></tr></thead>
            <tbody>{scen.map(([l, a, b, c, n]) => <tr key={l}><td><b>{l}</b></td><td className="r">{a}</td><td className="r"><b>{b}</b></td><td className="r">{c}</td><td className="hidden text-ink3 md:table-cell">{n}</td></tr>)}</tbody></Table>

          <details className="mt-5 rounded-xl bg-sunk p-4 text-[13px] leading-relaxed text-ink2">
            <summary className="cursor-pointer font-semibold text-ink">{T("Como o modelo funciona", "How the model works", "模型原理")}</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>{T("Suavização exponencial com tendência amortecida, ETS(A,Ad,A); sazonalidade semanal nos pagamentos. Parâmetros escolhidos por busca em grade, minimizando o erro de um passo.", "Damped-trend exponential smoothing, ETS(A,Ad,A), with weekly seasonality for payments. Parameters chosen by grid search, minimising one-step error.", "带阻尼趋势的指数平滑 ETS(A,Ad,A)，付款序列含周季节性；参数通过网格搜索、最小化一步误差选取。")}</li>
              <li>{T("Intervalos e chances: 1.500 trajetórias por série, reamostrando os resíduos do ajuste (bootstrap).", "Intervals and odds: 1,500 paths per series, resampling the fitted residuals (bootstrap).", "区间与概率：每条序列 1,500 条路径，对拟合残差重采样（自助法）。")}</li>
              <li>{T("Câmbio: movimento browniano geométrico, sem tendência, com a σ diária do painel de risco de mercado; resultado da carteira com as taxas travadas de cada pagamento.", "FX: geometric Brownian motion, no drift, with the daily σ set in the market risk panel; book result uses each payment's locked rate.", "汇率：无漂移的几何布朗运动，日波动率取自市场风险面板的 σ；头寸损益按每笔付款的锁定汇率计算。")}</li>
              <li>{T("Temperatura: média das chances ponderada pelo impacto. Cada evento tem seu próprio prazo (6 h, o prazo do VaR ou qualquer dia do horizonte), então ela compara o estado de hoje com o de outro dia; não é uma probabilidade.", "Temperature: odds averaged by impact. Each event has its own window (6 h, the VaR horizon, or any day of the forecast), so it compares today with another day; it is not a probability.", "温度：按影响加权的概率均值。各事件时间窗不同（6 小时、VaR 期限或预测期内任一天），用于日与日之间的比较，并非概率。")}</li>
              <li>{T("Liquidez: simulação hora a hora das saídas do parceiro na China contra a linha de segurança.", "Liquidity: hour-by-hour simulation of the China partner's outflows against the safety line.", "流动性：逐小时模拟中国合作方资金流出与安全线的关系。")}</li>
              <li>{T("A simulação usa 29 dias sintéticos e as últimas 24 h da demonstração. A análise opcional via Claude usa o serviço configurado. Uso ilustrativo.", "The local simulation uses 29 synthetic days and the latest 24 demo hours. Optional Claude analysis uses the configured provider. For illustration only.", "本地模拟使用 29 天合成数据和最近 24 小时的演示数据。可选的 Claude 分析使用所配置的服务。仅供演示。")}</li>
            </ul>
          </details>
        </div>
      </div>
    </section>
  );
}

/** Compact outlook for the overview. */
export function AiGlance() {
  const f = useForecast({ h: 14, conf: 90, ...ops().stress, seed: 7 });
  const risky = f.events.filter((e) => !e.good).sort((a, b) => b.p * b.impact - a.p * a.impact).slice(0, 3), band = tempBand(f.temp);
  return (
    <Panel className="relative overflow-hidden" pad={false}>
      <div className="ai-stripe h-1" />
      <div className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
        <div className="w-[130px] flex-none text-center"><TempDial t={f.temp} /><Chip tone={band[0]}>{T("risco ", "risk ", "风险") + band[1]}</Chip></div>
        <div className="min-w-[220px] flex-1">
          <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-s7"><Sparkles className="h-3.5 w-3.5" />{T("Previsão com IA · próximos 14 dias", "AI forecast · next 14 days", "AI 预测 · 未来 14 天")}</div>
          <ul className="flex flex-col gap-2">{risky.map((e) => { const tn = pTone(e.p); return (
            <li key={e.k} className="text-[13px]"><div className="flex justify-between gap-2"><span className="leading-snug">{TA(e.l)}</span><b className="fig">{odds(e.p)}</b></div>
              <div className="mt-1 h-1.5 rounded bg-sunk"><div className="h-full rounded transition-[width] duration-700" style={{ width: Math.max(2, e.p * 100) + "%", background: tn === "bad" ? "var(--hot-fill)" : tn === "warn" ? "var(--warn-fill)" : "var(--ok-fill)" }} /></div></li>); })}</ul>
          <Btn sm className="mt-3" onClick={() => go({ page: "risk", sec: "s-ai" })}>{T("Abrir a previsão", "Open the forecast", "打开预测")}<ArrowRight className="h-3.5 w-3.5" /></Btn>
        </div>
      </div>
    </Panel>
  );
}

/** Claude's own read of the forecast: odds, direction, actions and suggested model settings; can refresh and tune itself. */
function ClaudePanel({ f, o, apply }: { f: Forecast; o: Opts; apply: (vol: number, shift: number) => void }) {
  const ai = useAi(), ready = aiReady(ai);
  const [v, setV] = React.useState<ClaudeView | null>(() => lastView()), [busy, setBusy] = React.useState(false), [err, setErr] = React.useState("");
  const fr = React.useRef(f), or = React.useRef(o); fr.current = f; or.current = o;
  const run = React.useCallback(async () => {
    setBusy(true); setErr("");
    try { const r = await claudeForecast(fr.current, or.current); setV(r); if (getAi().autoApply && r.adjust) apply(r.adjust.vol, r.adjust.shift); }
    catch (e) { setErr(aiErr(e).message); }
    setBusy(false);
  }, [apply]);
  React.useEffect(() => {
    if (!ready || !ai.auto) return;
    const ms = ai.every * 60e3, last = lastView();
    if (!last || Date.now() - last.at > ms) run();
    const t = setInterval(run, ms); return () => clearInterval(t);
  }, [ready, ai.auto, ai.every]); // eslint-disable-line react-hooks/exhaustive-deps
  if (aiOff(ai)) return (
    <div className="mt-5 flex items-start gap-3 rounded-xl border border-dashed border-line2 bg-sunk p-4"><span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-panel text-ink3"><Sparkles className="h-4 w-4" /></span><div><b className="text-[14.5px]">{T("Leitura do Claude", "Claude's read", "Claude 的解读")}</b><p className="text-[13px] leading-snug text-ink2">{NOT_CONFIGURED()}</p></div></div>
  );
  if (!ready) return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-s7 bg-s7-soft p-4">
      <div className="flex items-start gap-3"><span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-panel text-s7"><Sparkles className="h-4 w-4" /></span><div><b className="text-[14.5px]">{T("Leitura do Claude", "Claude's read", "Claude 的解读")}</b><p className="text-[13px] leading-snug text-ink2">{T("Adicione sua chave da API da Anthropic para o Claude dar a própria previsão, ajustar o modelo e se atualizar sozinho.", "Add your Anthropic API key so Claude gives its own forecast, tunes the model and refreshes by itself.", "添加 Anthropic API 密钥，Claude 将给出独立预测、调整模型并自动刷新。")}</p></div></div>
      <Btn v="primary" onClick={() => setUI({ dlg: "ai" })}><KeyRound className="h-4 w-4" />{T("Adicionar chave", "Add API key", "添加密钥")}</Btn>
    </div>
  );
  const ev = (k: string) => v?.events.find((x) => x.k === k);
  return (
    <div className="mt-5 rounded-xl border border-s7 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-s7-soft text-s7"><Sparkles className="h-4 w-4" /></span><div><b className="text-[14.5px]">{T("Leitura do Claude", "Claude's read", "Claude 的解读")}</b><div className="text-[12px] text-ink3">{aiSource(ai) === "builtin" ? "claude.ai" : modelName(ai.model)}{v ? " · " + T("atualizado ", "updated ", "更新于 ") + ago(v.at) : ""}{ai.auto ? " · " + T("auto a cada ", "auto every ", "每 ") + ai.every + " min" : ""}</div></div></div>
        <div className="flex gap-2"><Btn sm v="ghost" onClick={() => setUI({ dlg: "ai" })}><KeyRound className="h-3.5 w-3.5" />{T("Configurar", "Settings", "设置")}</Btn><Btn sm v="primary" disabled={busy} onClick={run}><Sparkles className="h-3.5 w-3.5" />{busy ? T("Claude pensando…", "Claude thinking…", "Claude 思考中…") : v ? T("Atualizar", "Refresh", "刷新") : T("Perguntar ao Claude", "Ask Claude", "询问 Claude")}</Btn></div>
      </div>
      {err && <p className="mt-3 rounded-lg bg-hot-soft px-3 py-2 text-[13px] text-hot">{err}</p>}
      {busy && !v && <div className="mt-4 h-2 overflow-hidden rounded bg-sunk"><div className="ai-stripe h-full w-1/3 animate-pulse rounded" /></div>}
      {v && <div className={cn("mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]", busy && "opacity-60")}>
        <div>
          <p className="text-[14px] leading-relaxed"><Typewriter text={v.outlook} /></p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]"><span className="text-ink3">{T("Temperatura", "Temperature", "温度")}</span><Chip tone={tempBand(f.temp)[0]}>{T("modelo ", "model ", "模型 ") + f.temp}</Chip><Chip tone={tempBand(v.temp)[0]}>Claude {Math.round(v.temp)}</Chip></div>
          {v.actions.length > 0 && <ol className="mt-3 flex flex-col gap-1.5 text-[13.5px]">{v.actions.map((a, i) => <li key={i} className="flex gap-2"><b className="fig grid h-5 w-5 flex-none place-items-center rounded-full bg-s7 text-[11px] text-white">{i + 1}</b>{a}</li>)}</ol>}
          {v.adjust && <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-sunk px-3 py-2 text-[12.5px]"><span className="flex-1 text-ink2"><b className="text-ink">{T("Ajuste sugerido: ", "Suggested settings: ", "建议设置：")}</b>{"×" + num(v.adjust.vol, 2) + " · " + (v.adjust.shift > 0 ? "+" : "") + v.adjust.shift + "% · " + v.adjust.why}</span><Btn sm onClick={() => apply(v.adjust!.vol, v.adjust!.shift)}>{T("Aplicar", "Apply", "应用")}</Btn></div>}
        </div>
        <ul className="flex flex-col gap-2.5">
          {f.events.map((e) => { const c = ev(e.k); return (
            <li key={e.k} className="text-[12.5px]" data-tt={c ? TA(e.l) + "|" + c.why : TA(e.l)}>
              <div className="flex justify-between gap-2"><span className="leading-snug">{TA(e.l)}</span><span className="fig whitespace-nowrap"><span className="text-ink3">{odds(e.p)}</span>{c && <b className="ml-1.5 text-s7">{Math.round(c.p * 100)}%</b>}</span></div>
              <div className="mt-1 flex flex-col gap-0.5"><div className="h-1.5 rounded bg-sunk"><div className="h-full rounded bg-ink3 transition-[width] duration-700" style={{ width: Math.max(1, e.p * 100) + "%" }} /></div>{c && <div className="h-1.5 rounded bg-sunk"><div className="h-full rounded bg-s7 transition-[width] duration-700" style={{ width: Math.max(1, c.p * 100) + "%" }} /></div>}</div>
              {c?.why && <div className="mt-0.5 text-[11.5px] leading-snug text-ink3">{c.why}</div>}
            </li>); })}
          <li><Legend items={[[T("modelo estatístico", "statistical model", "统计模型"), "var(--ink3)"], ["Claude", "var(--s7)"]]} /></li>
        </ul>
      </div>}
    </div>
  );
}

function ModelCheck({series}: {series: SeriesFc}) {
  const result = React.useMemo(() => validateWeek(series.hist, series.fit.m, ["stp", "sla"].includes(series.k) ? 100 : Infinity), [series]);
  const unit = series.unit === "pct" ? T(" p.p.", " pp", " 个百分点") : T(" pagamentos", " payments", " 笔");
  return <details className="mt-3 rounded-lg bg-sunk p-3 text-[13px]">
    <summary className="cursor-pointer font-medium">{T("Teste retrospectivo · erro absoluto médio","Backtest · mean absolute error","回测 · 平均绝对误差")} · ETS {num(result.mae,2)}{unit}</summary>
    <p className="mt-2">{T("Mesmo dia da semana anterior","Same weekday last week","上周同一天")} · {num(result.reference,2)}{unit}</p>
    <p className="mt-1 text-ink2">{T("Para cada um dos últimos 7 dias, o modelo usou só os dias anteriores. Quanto menor o erro, melhor. Teste sem choque com dados simulados.","Each of the last 7 days was predicted using only earlier days. Lower is better. This check uses simulated data without stress.","使用此前的数据逐日预测最近 7 天。误差越低越好。测试基于无压力的模拟数据。")}</p>
  </details>;
}
