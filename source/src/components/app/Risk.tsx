import React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { H, T, TA, money, num, pct } from "@/lib/i18n";
import { type Kyb } from "@/lib/data";
import { app, can, go, useApp } from "@/lib/store";
import { TIER_HIGH, TIER_MED, ZC, bandOf, coverage, custName, excOpen, fxBook, fxHist, hist, kybOpen, kybScore, last30, monPts, perTxCap, riskReg, straightThrough, structuringAlerts, tierOf, usage, usdOf } from "@/lib/domain";
import { TIER_L } from "@/lib/data";
import { FX_REF } from "@/lib/fxref";
import { officialVaR } from "@/lib/forecast";
import * as A from "@/lib/actions";
import { Btn, Chip, FigNote, Field, Formula, NumIn, Table } from "./ui";
import { Listen } from "./Listen";
import { Cols, HBars, Legend, LineChart, LogDots, Matrix, Meter, Scatter, Spark, tt } from "./charts";

export const RB = ({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) => (
  <section className="rb mt-8 border-t border-line pt-6 first:mt-0 first:border-t-0 first:pt-0">
    <div className="rb-head mb-4 flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-[16px] font-bold">{title}</h3>{sub && <span className="text-[12.5px] text-ink3">{sub}</span>}</div>
    {children}
  </section>
);
export const Grid2 = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={cn("grid items-start gap-x-8 gap-y-7 lg:grid-cols-2", className)}>{children}</div>;
const Sub = ({ children, className, listen, label }: { children: React.ReactNode; className?: string; listen?: string; label?: string }) => <div className={cn("mb-2 text-[13px] font-semibold", listen && "flex flex-wrap items-center gap-x-2.5 gap-y-1.5", className)}>{children}{listen && <Listen k={listen} label={label} />}</div>;

export function KRIs({ items }: { items: { l: string; v: string; sub: string; data?: number[]; st?: [string, string] }[] }) {
  return (
    <div className="mb-7 grid grid-cols-2 overflow-hidden rounded-[20px] bg-sunk sm:grid-cols-[repeat(auto-fit,minmax(170px,1fr))]">
      {items.map((k, i) => (
        <div key={i} className="flex min-w-0 flex-col gap-0.5 p-4">
          <span className="text-[13px] text-ink2">{k.l}</span>
          <b className="fig text-[24px] font-bold leading-tight [overflow-wrap:anywhere]">{k.v}</b>
          {k.st && <span className={cn("text-[12px] font-semibold", k.st[0] === "bad" ? "text-hot" : "text-ink")}>{(k.st[0] === "ok" ? "✓ " : k.st[0] === "bad" ? "▲ " : "● ") + k.st[1]}</span>}
          {k.data && <Spark data={k.data} />}
          <small className="text-[12px] leading-snug text-ink2">{k.sub}</small>
        </div>
      ))}
    </div>
  );
}
const SIM = () => T("Série simulada para a demonstração; o último ponto usa os dados atuais do painel.", "Simulated series for the demo; the last point uses the panel's current data.", "演示用模拟序列；最后一个点使用面板当前数据。");

// ----- KYB -----
export function RiskKyb({ sel }: { sel?: Kyb }) {
  useApp();
  if (!sel) return null;
  const sc = kybScore(sel), open = kybOpen(), cnt = (t: string) => app.S.kyb.filter((k) => k.risk === t).length;
  const tc: Record<string, string> = { high: "var(--hot-fill)", medium: "var(--ink)", low: "var(--bar)" };
  return (
    <RB title={T("Modelo de risco do KYB", "KYB risk model", "KYB 风险模型")} sub={T("Pesos ilustrativos · caso selecionado: ", "Illustrative weights · selected case: ", "示意权重 · 所选案件：") + sel.id}>
      <Grid2>
        <div>
          <Formula label={T("Pontuação de risco", "Risk score", "风险评分")} listen="x-kyb-score" code="S = min(100, Σ p<sub>i</sub>)" note={T("Baixo: S &lt; " + TIER_MED + " · Médio: " + TIER_MED + " a " + (TIER_HIGH - 1) + " · Alto: S ≥ " + TIER_HIGH + " (exige segundo revisor). Possível correspondência em sanções: sempre Alto.", "Low: S &lt; " + TIER_MED + " · Medium: " + TIER_MED + " to " + (TIER_HIGH - 1) + " · High: S ≥ " + TIER_HIGH + " (needs a second reviewer). A potential sanctions match is always High.", "低：S &lt; " + TIER_MED + " · 中：" + TIER_MED + " 至 " + (TIER_HIGH - 1) + " · 高：S ≥ " + TIER_HIGH + "（需第二位审核人）。疑似命中制裁名单一律为高。")} />
          <Meter total={sc.total} med={TIER_MED} high={TIER_HIGH} ttl={tt(sel.co, "S = " + sc.total)} />
          <HBars rows={sc.f.slice().sort((a, b) => b.p - a.p).map((x) => ({ l: TA(x.l), sub: TA(x.v), v: x.p, of: x.max, txt: x.p + " / " + x.max, color: x.p >= x.max ? "var(--hot-fill)" : "var(--ink)" }))} max={35} />
        </div>
        <div>
          <Sub listen="x-kyb-queue" label={T("Fila por nível", "Queue by tier", "按等级统计的队列")}>{T("Fila por nível", "Queue by tier", "按等级统计的队列")}</Sub>
          <HBars rows={([["high", T("Alto", "High", "高")], ["medium", T("Médio", "Medium", "中")], ["low", T("Baixo", "Low", "低")]] as const).map((t) => ({ l: t[1], v: cnt(t[0]), txt: String(cnt(t[0])), color: tc[t[0]] }))} max={Math.max(1, app.S.kyb.length)} />
          <Sub listen="x-kyb-due" label={T("Horas até o prazo", "Hours to deadline", "距期限小时数")} className="mt-6">{T("Horas até o prazo (casos abertos)", "Hours to deadline (open cases)", "距期限小时数（未结案件）")}</Sub>
          {open.length ? <HBars rows={open.slice().sort((a, b) => a.due - b.due).map((k) => { const hrs = Math.max(0, (k.due - Date.now()) / H); return { l: k.id, sub: k.co, v: hrs, txt: num(hrs, 0) + " h", color: hrs < 24 ? "var(--hot-fill)" : "var(--s1)" }; })} max={96} marks={[{ v: 24, label: T("limite de atenção: 24 h", "attention threshold: 24 h", "关注阈值：24 小时") }]} /> : <p className="text-ink3">—</p>}
        </div>
      </Grid2>
    </RB>
  );
}

// ----- Limits -----
/** Each customer against the three caps: day, largest payment, month (in %). */
export function limitRows() {
  const S = app.S;
  return S.custs.map((c) => { const t = tierOf(c), u = usage(c.id), mx = S.payments.filter((p) => p.cust === c.id && p.chan !== "pix" && Date.now() - p.at < 24 * H && ["failed", "refunded", "cancelled"].indexOf(p.status) < 0).reduce((a, p) => Math.max(a, usdOf(p)), 0); return { c, t, u, mx, ud: (u.day / t.daily) * 100, um: (u.month / t.monthly) * 100, tk: (mx / perTxCap(t)) * 100 }; });
}
export function RiskLimits() {
  const { S } = useApp();
  const rows = limitRows();
  const col = (v: number) => (v >= 90 ? "var(--hot-fill)" : "var(--s1)");
  const byDay = rows.slice().sort((a, b) => b.ud - a.ud);
  const tiers = S.tiers.map((t) => { const cs = rows.filter((r) => r.c.tier === t.k), day = cs.reduce((a, r) => a + r.u.day, 0), mx = cs.reduce((a, r) => Math.max(a, r.mx), 0); return { t, n: cs.length, day, mx, u: (day / (t.daily * Math.max(1, cs.length))) * 100, r: (mx / perTxCap(t)) * 100 }; });
  return (
    <RB title={T("Uso dos limites", "Limit usage", "限额使用情况")} sub={T("Por cliente, em USD, sobre os pagamentos válidos", "Per customer, in USD, over valid payments", "按客户，以 USD 计，基于有效付款")}>
      <Grid2>
        <div>
          <Formula label={T("Utilização do teto diário", "Daily cap utilisation", "每日上限使用率")} listen="x-lim-day" code={"U<sub>c</sub> = Σ " + T("pagamentos de hoje", "today's payments", "今日付款") + "<sub>c</sub> ÷ " + T("teto diário do nível", "tier daily cap", "等级每日上限")} />
          <HBars rows={byDay.map((r) => ({ l: r.c.name, sub: TA(TIER_L[r.c.tier]) + " · " + money(r.u.day, "USD") + " / " + money(r.t.daily, "USD"), v: r.ud, txt: pct(r.ud, 1), color: col(r.ud) }))} max={100} marks={[{ v: 70, label: T("atenção 70%", "attention 70%", "关注 70%") }, { v: 90, label: T("crítico 90%", "critical 90%", "严重 90%") }]} />
        </div>
        <div>
          <Formula label={T("Maior pagamento vs. teto por pagamento", "Largest payment vs per-payment cap", "最大单笔 vs 单笔上限")} listen="x-lim-tick" code={"R<sub>c</sub> = max(" + T("pagamento", "payment", "单笔") + "<sub>c</sub>) ÷ min(" + T("teto do nível", "tier cap", "等级上限") + ", PSAV 100k)"} note={T("Pagamentos entre 90% e 100% do teto alimentam o monitoramento de fracionamento.", "Payments between 90% and 100% of the cap feed structuring monitoring.", "处于上限 90% 至 100% 的付款会进入拆分监控。")} />
          <HBars rows={rows.slice().sort((a, b) => b.tk - a.tk).map((r) => ({ l: r.c.name, sub: money(r.mx, "USD") + " / " + money(perTxCap(r.t), "USD"), v: r.tk, txt: pct(r.tk, 1), color: col(r.tk) }))} max={100} marks={[{ v: 90, label: T("faixa ≥ 90%", "band ≥ 90%", "区间 ≥ 90%") }]} />
          <div className="mt-6"><Formula label={T("Utilização mensal", "Monthly utilisation", "每月使用率")} listen="x-lim-month" code={"M<sub>c</sub> = Σ " + T("pagamentos do mês", "month's payments", "本月付款") + " ÷ " + T("teto mensal", "monthly cap", "每月上限")} />
          <HBars rows={byDay.map((r) => ({ l: r.c.name, v: r.um, txt: pct(r.um, 1), color: col(r.um) }))} max={100} /></div>
        </div>
      </Grid2>
      <div className="mt-8 border-t border-line pt-6">
        <Sub listen="x-lim-tier" label={T("Uso dos limites hoje, por nível", "Limit usage today, by tier", "今日限额使用（按等级）")}>{T("Uso dos limites hoje, por nível", "Limit usage today, by tier", "今日限额使用（按等级）")}</Sub>
        <Grid2>
          <div>
            <Formula label={T("Utilização diária do nível", "Tier daily utilisation", "等级每日使用率")} code={"U<sub>t</sub> = Σ " + T("pagamentos de hoje", "today's payments", "今日付款") + "<sub>t</sub> ÷ (" + T("teto diário", "daily cap", "每日上限") + "<sub>t</sub> × n<sub>t</sub>)"} note={T("n<sub>t</sub>: clientes no nível t; valores em USD.", "n<sub>t</sub>: customers in tier t; amounts in USD.", "n<sub>t</sub>：等级 t 的客户数；金额以 USD 计。")} />
            <HBars rows={tiers.map((x) => ({ l: TA(TIER_L[x.t.k]), sub: money(x.day, "USD") + " / " + money(x.t.daily * Math.max(1, x.n), "USD") + " · " + x.n + (x.n === 1 ? T(" cliente", " customer", " 个客户") : T(" clientes", " customers", " 个客户")), v: x.u, txt: pct(x.u, 1), color: col(x.u) }))} max={100} marks={[{ v: 90, label: T("crítico 90%", "critical 90%", "严重 90%") }]} />
          </div>
          <div>
            <Formula label={T("Maior pagamento de hoje vs. teto por pagamento", "Largest ticket today vs per-transaction cap", "今日最大单笔 vs 单笔上限")} code={"R<sub>t</sub> = max(" + T("pagamento", "ticket", "单笔") + "<sub>t</sub>) ÷ " + T("teto por pagamento", "per-transaction cap", "单笔上限") + "<sub>t</sub>"} note={T("Pagamentos na faixa de 90% a 100% do teto alimentam a regra de fracionamento.", "Tickets in the 90% to 100% band of the cap feed the structuring rule.", "处于上限 90% 至 100% 区间的单笔会触发拆分规则。")} />
            <HBars rows={tiers.map((x) => ({ l: TA(TIER_L[x.t.k]), sub: money(x.mx, "USD") + " / " + money(perTxCap(x.t), "USD"), v: x.r, txt: pct(x.r, 1), color: col(x.r) }))} max={100} marks={[{ v: 90, label: T("faixa de fracionamento ≥ 90%", "structuring band ≥ 90%", "拆分区间 ≥ 90%") }]} />
          </div>
        </Grid2>
      </div>
    </RB>
  );
}

// ----- FX -----
export function RiskFx() {
  const { S } = useApp();
  const bk = fxBook(), rp = S.riskp, dis = !can("fx"), mid = S.routes["USD-CNY"].mid, sh: number[] = []; for (let s = -3; s <= 3.001; s += 0.25) sh.push(Math.round(s * 100) / 100);
  const hc = fxHist(mid, rp.volCny, 77), hb = fxHist(S.routes["BRL-USD"].mid, rp.volBrl, 91), labs = last30();
  const rB = { spread: S.routes["BRL-USD"].spread, valid: S.quoteSec / 60 + S.pixMin }, adv = (m: number) => ZC[rp.conf] * rp.volBrl * Math.sqrt(m / 1440), mins: number[] = []; for (let m = 5; m <= 180; m += 5) mins.push(m);
  const maxV = Math.pow(rB.spread / (ZC[rp.conf] * rp.volBrl), 2) * 1440, buf = rB.spread / adv(rB.valid);
  const setRp = (k: keyof typeof rp, v: number) => A.setParam("fx", () => { (S.riskp[k] as number) = k === "h" ? Math.min(30, Math.round(v)) : v; }, ["Parâmetro de risco alterado: " + k + " = " + v, "Risk parameter changed: " + k + " = " + v, "风险参数已修改：" + k + " = " + v], k);
  return (
    <RB title={T("Risco de mercado", "Market risk", "市场风险")} sub={T("Exposição, sensibilidade, VaR e janela de cotação", "Exposure, sensitivity, VaR and quote window", "敞口、敏感度、VaR 与报价窗口")}>
      <KRIs items={[
        { l: T("Exposição aberta", "Open exposure", "未结敞口"), v: money(bk.E, "CNY"), sub: T(bk.fl.length + " pagamentos em trânsito", bk.fl.length + " payments in flight", bk.fl.length + " 笔在途付款") },
        { l: "VaR " + rp.conf + "% · " + rp.h + "d", v: money(officialVaR(), "USD"), sub: T("valor oficial, por simulação", "official value, by simulation", "官方数值（模拟法）") },
        { l: T("Choque de equilíbrio", "Break-even shock", "盈亏平衡冲击"), v: bk.fl.length ? pct(bk.be, 2) : "—", sub: T("variação do USD/CNY que zera a margem", "USD/CNY move that wipes the margin", "使收益归零的 USD/CNY 变动") },
        { l: T("Folga da cotação Pix", "Pix quote buffer", "Pix 报价缓冲"), v: num(buf, 1) + "×", sub: T("spread ÷ movimento adverso na validade", "spread ÷ adverse move within validity", "点差 ÷ 有效期内不利波动"), st: buf >= 2 ? ["ok", T("coberto", "covered", "已覆盖")] : buf >= 1 ? ["warn", T("justo", "tight", "偏紧")] : ["bad", T("descoberto", "uncovered", "未覆盖")] },
      ]} />
      <Grid2>
        <div>
          <Formula label={T("Sensibilidade da carteira travada", "Sensitivity of the locked book", "锁定头寸的敏感度")} listen="x-fx-sens" code="ΔP&amp;L(s) = Σ<sub>i</sub> [ A<sub>i</sub> ÷ r<sub>i</sub> − A<sub>i</sub> ÷ (m · (1 + s)) ]" note={T("A<sub>i</sub>: CNY a entregar · r<sub>i</sub>: taxa travada com o cliente · m: taxa média · s: choque no USD/CNY", "A<sub>i</sub>: CNY to deliver · r<sub>i</sub>: rate locked with the customer · m: mid rate · s: shock to USD/CNY", "A<sub>i</sub>：待交付 CNY · r<sub>i</sub>：与客户锁定的汇率 · m：中间价 · s：USD/CNY 冲击")} />
          {bk.fl.length ? <LineChart labels={sh.map((s) => (s > 0 ? "+" : "") + num(s, 2) + "%")} series={[{ name: "ΔP&L (USD)", color: "var(--s1)", data: sh.map((s) => bk.pnl(s / 100)) }]} fmt={(v) => num(v, 0)} h={210} mark={{ i: (bk.be + 3) / 0.25, v: 0 }} aria="P&L vs shock" /> : <p className="text-ink3">{T("Sem CNY em trânsito: carteira zerada.", "No CNY in flight: the book is flat.", "无在途 CNY：头寸为零。")}</p>}
          <FigNote>{T("Eixo x: choque percentual no USD/CNY. O ponto amarelo é o choque que zera a margem; abaixo de zero, ela vira perda.", "X axis: percentage shock to USD/CNY. The yellow dot is the shock that wipes the margin; below zero it turns into a loss.", "横轴：USD/CNY 的百分比冲击。黄点为使收益归零的冲击；低于零时转为亏损。")}</FigNote>
        </div>
        <div>
          <Formula label="Value at Risk" listen="x-var" code="VaR<sub>α,h</sub> = z<sub>α</sub> · σ<sub>d</sub> · √h · E<sub>USD</sub>" note={"z<sub>" + rp.conf + "%</sub> = " + num(bk.z, 3) + " · σ<sub>d</sub> = " + pct(rp.volCny, 2) + " · h = " + rp.h + " · E<sub>USD</sub> = " + money(bk.Eusd, "USD") + " → " + money(bk.VaR, "USD") + T(" pela fórmula, para conferência. Oficial, por simulação: <b>", " by the formula, as a cross-check. Official, by simulation: <b>", "（公式法，供核对）。官方数值（模拟法）：<b>") + money(officialVaR(), "USD") + "</b>"} />
          <div className="my-3 flex flex-wrap gap-3">
            <Field label="σ USD/CNY %"><NumIn value={rp.volCny} min={0.01} step={0.01} disabled={dis} className="w-24" onCommit={(v) => setRp("volCny", v)} /></Field>
            <Field label="σ USD/BRL %"><NumIn value={rp.volBrl} min={0.01} step={0.01} disabled={dis} className="w-24" onCommit={(v) => setRp("volBrl", v)} /></Field>
            <Field label="α"><select disabled={dis} value={rp.conf} onChange={(e) => setRp("conf", +e.target.value)} className="h-10 rounded-lg border border-line2 bg-panel px-3 text-[16px] sm:text-sm disabled:opacity-50">{[90, 95, 99].map((c) => <option key={c} value={c}>{c}%</option>)}</select></Field>
            <Field label={"h (" + T("dias", "days", "天") + ")"}><NumIn value={rp.h} min={1} max={30} disabled={dis} className="w-20" onCommit={(v) => setRp("h", v)} /></Field>
          </div>
          <FigNote>
            {T("Referência de mercado em " + FX_REF.asOf + ": σ de 30 dias úteis de ", "Market reference at " + FX_REF.asOf + ": 30-trading-day σ of ", "市场参考（" + FX_REF.asOf + "）：30 个交易日 σ ")}
            <b>{pct(FX_REF.cny.vol, 2)}</b> USD/CNY ({num(FX_REF.cny.last, 4)}) · <b>{pct(FX_REF.brl.vol, 2)}</b> USD/BRL ({num(FX_REF.brl.last, 4)}).{" "}
            {T("Fonte: Federal Reserve H.10, ", "Source: Federal Reserve H.10, ", "来源：美联储 H.10，")}<a className="underline" href={FX_REF.cny.src} target="_blank" rel="noopener noreferrer">DEXCHUS</a>, <a className="underline" href={FX_REF.brl.src} target="_blank" rel="noopener noreferrer">DEXBZUS</a>.{" "}
            {T("As taxas médias do painel (", "The panel's mid rates (", "面板中间价（") + num(mid, 4) + " · " + num(S.routes["BRL-USD"].mid, 4) + T(") são de demonstração.", ") are demo values.", "）为演示值。")}
          </FigNote>
        </div>
      </Grid2>
      <Grid2 className="mt-7">
        <div><Sub listen="x-series" label={T("Câmbio nos últimos 30 dias", "Exchange rates over 30 days", "近 30 天汇率")}>USD/CNY · {T("30 dias", "30 days", "30 天")}</Sub><LineChart labels={labs} series={[{ name: "USD/CNY", color: "var(--s1)", data: hc }]} today min={Math.min(...hc) * 0.998} max={Math.max(...hc) * 1.002} fmt={(v) => num(v, 3)} h={170} aria="USD/CNY" /></div>
        <div><Sub>USD/BRL · {T("30 dias", "30 days", "30 天")}</Sub><LineChart labels={labs} series={[{ name: "USD/BRL", color: "var(--s1)", data: hb }]} today min={Math.min(...hb) * 0.998} max={Math.max(...hb) * 1.002} fmt={(v) => num(v, 3)} h={170} aria="USD/BRL" /></div>
      </Grid2>
      <FigNote>{T("Séries simuladas para a demonstração: terminam nas taxas médias do painel e usam as σ escolhidas acima; não são cotações de mercado.", "Simulated series for the demo: they end at the panel's mid rates and use the σ set above; they are not market quotes.", "演示用模拟序列：终点为面板中间价，并采用上方设定的 σ；并非市场报价。")}</FigNote>
      <Grid2 className="mt-7">
        <div>
          <Formula label={T("Risco na janela de validade da cotação Pix", "Risk inside the Pix quote validity window", "Pix 报价有效期内的风险")} listen="x-quote" code="M(T) = z<sub>α</sub> · σ<sub>d</sub> · √(T ÷ 1440)" note={T("T = validade da cotação + janela do Pix. Coberta enquanto M(T) ≤ spread. Máximo coberto: ", "T = quote validity + Pix window. Covered while M(T) ≤ spread. Longest covered: ", "T = 报价有效期 + Pix 时限。M(T) ≤ 点差时即被覆盖。可覆盖最长：") + "T* = (spread ÷ (z<sub>α</sub> · σ<sub>d</sub>))² · 1440 = <b>" + num(maxV, 0) + " min</b> · " + T("atual: ", "now: ", "当前：") + num(rB.valid, 0) + " min"} />
          <LineChart labels={mins.map((m) => m + " min")} series={[{ name: T("Movimento adverso M(T) %", "Adverse move M(T) %", "不利波动 M(T) %"), color: "var(--s1)", data: mins.map(adv) }]} thr={{ v: rB.spread, label: "spread " + pct(rB.spread, 2) }} fmt={(v) => num(v, 2) + "%"} h={200} area mark={{ i: Math.min(mins.length - 1, (rB.valid - 5) / 5), v: adv(rB.valid) }} aria="quote window risk" />
          <FigNote>{T("Coberta até " + num(maxV, 0) + " min. O ponto amarelo é a validade atual, " + num(rB.valid, 0) + " min.", "Covered up to " + num(maxV, 0) + " min. The yellow dot is today's validity, " + num(rB.valid, 0) + " min.", "可覆盖至 " + num(maxV, 0) + " 分钟。黄点为当前有效期 " + num(rB.valid, 0) + " 分钟。")}</FigNote>
        </div>
        <div>
          <Sub>{T("Pagamentos em CNY em trânsito (carteira travada)", "CNY payments in flight (locked book)", "在途 CNY 付款（锁定头寸）")}</Sub>
          {bk.fl.length ? <Table><thead><tr><th>{T("Pagamento", "Payment", "付款")}</th><th className="r">A<sub>i</sub></th><th className="r">r<sub>i</sub></th><th className="r">{T("Margem a m", "Margin at m", "按 m 计收益")}</th></tr></thead>
            <tbody>{bk.fl.map((p) => <tr key={p.id}><td><b className="mono">{p.id}</b></td><td className="r">{money(p.amt, "CNY")}</td><td className="r">{num(p.rate, 4)}</td><td className="r">{money(p.amt / p.rate - p.amt / mid, "USD")}</td></tr>)}</tbody></Table> : <p className="text-ink3">—</p>}
        </div>
      </Grid2>
    </RB>
  );
}

// ----- Exceptions -----
export function RiskExc() {
  useApp();
  const hs = hist(), open = excOpen(), age = (e: { at: number }) => (Date.now() - e.at) / H, sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const b: [string, (e: { at: number }) => boolean][] = [[T("até 4 h", "up to 4 h", "4 小时内"), (e) => age(e) < 4], [T("4 a 24 h", "4 to 24 h", "4 至 24 小时"), (e) => age(e) >= 4 && age(e) < 24], [T("mais de 24 h", "over 24 h", "超过 24 小时"), (e) => age(e) >= 24]];
  const tot = sum(hs.fail) + sum(hs.stuck) + sum(hs.doc), er = (tot / Math.max(1, sum(hs.pay))) * 100;
  return (
    <RB title={T("Risco operacional", "Operational risk", "操作风险")} sub={T("Frequência por tipo e envelhecimento", "Frequency by type and ageing", "按类型的频率与账龄")}>
      <Grid2>
        <div>
          <Formula label={T("Taxa de exceções, 30 dias: ", "Exception rate, 30 days: ", "异常率（30 天）：") + pct(er, 1)} listen="x-exc-type" code={T("taxa", "rate", "比率") + " = " + T("exceções", "exceptions", "异常数") + " ÷ " + T("pagamentos", "payments", "付款数") + " = " + tot + " ÷ " + sum(hs.pay) + " = <b>" + pct(er, 1) + "</b>"} />
          <div className="mt-3 flex flex-col gap-4">{([[T("Documentos", "Documents", "补件"), hs.doc], [T("Falhas", "Failed", "失败"), hs.fail], [T("Travados", "Stuck", "卡单"), hs.stuck]] as [string, number[]][]).map(([l, d]) => (
            <div key={l} className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-3"><div><b className="block text-[14px]">{l}</b><span className="text-[13px] text-ink2">{sum(d) + T(" em 30 dias", " in 30 days", " 笔 / 30 天")}</span></div>
              <Cols labels={hs.lab} series={[{ name: l, color: "var(--bar)", data: d }]} h={92} max={Math.max(...hs.fail, ...hs.stuck, ...hs.doc)} ticks={1} aria={l + ", 30d"} hiLast /></div>))}</div>
          <FigNote>{SIM()}</FigNote>
        </div>
        <div>
          <Sub listen="x-exc-age" label={T("Idade das exceções abertas", "Ageing of open exceptions", "未结异常的账龄")}>{T("Idade das exceções abertas", "Ageing of open exceptions", "未结异常的账龄")}</Sub>
          <HBars rows={b.map((x, i) => { const c = open.filter(x[1]).length; return { l: x[0], v: c, txt: String(c), color: i === 2 && c ? "var(--hot-fill)" : "var(--s1)" }; })} max={Math.max(1, open.length)} />
          <div className="mt-5"><Formula label={T("Idade média em aberto: ", "Mean open age: ", "平均未结时长：") + (open.length ? num(sum(open.map(age)) / open.length, 1) + " h" : "—")} code={"Σ (" + T("agora", "now", "当前") + " − t<sub>" + T("abertura", "opened", "发生") + "</sub>) ÷ n = <b>" + (open.length ? num(sum(open.map(age)) / open.length, 1) + " h" : "—") + "</b>"} /></div>
        </div>
      </Grid2>
    </RB>
  );
}

// ----- Funds -----
export function RiskFunds({ lines }: { lines: { k: [string, string, string?]; ccy: string; led: number; par: number }[] }) {
  useApp();
  const cv = coverage(), rate = (x: { ob: number; bal: number }) => (x.ob ? x.bal / x.ob : Infinity);
  const br = lines.map((l) => (l.led ? (Math.abs(l.led - l.par) / l.led) * 100 : 0));
  return (
    <RB title={T("Risco de liquidez e liquidação", "Liquidity and settlement risk", "流动性与结算风险")} sub={T("Cobertura no parceiro e quebras", "Partner coverage and breaks", "合作方覆盖率与差异")}>
      <Grid2>
        <div>
          <Formula label={T("Cobertura de pré-financiamento", "Prefunding coverage", "预存资金覆盖率")} listen="x-cover" code={"C<sub>c</sub> = " + T("saldo no parceiro", "partner balance", "合作方余额") + "<sub>c</sub> ÷ " + T("repasses pendentes", "pending payouts", "待付款项") + "<sub>c</sub>"} note={T("Abaixo de 1,0× o parceiro não consegue liquidar tudo o que está em trânsito.", "Below 1.0× the partner cannot settle everything in flight.", "低于 1.0× 时，合作方无法结清全部在途款项。")} />
          <LogDots rows={cv.slice().sort((a, b) => rate(a) - rate(b)).map((x) => { const v = rate(x); return { l: x.c, v: isFinite(v) ? v : 1000, txt: isFinite(v) ? num(v, v < 100 ? 1 : 0) + "×" : "∞", hot: v < 1.5 }; })} max={Math.max(...cv.map(rate).filter(isFinite), 10)} target={{ v: 1.5, label: T("alvo 1,5×", "target 1.5×", "目标 1.5×") }} aria={T("Cobertura por moeda, em escala logarítmica", "Coverage by currency, log scale", "各币种覆盖率（对数刻度）")} />
          <FigNote>{T("Cada passo da escala multiplica por 10. O mínimo é 1,0×.", "Each step of the scale multiplies by 10. The minimum is 1.0×.", "刻度每格乘以 10。最低为 1.0×。")}</FigNote>
          <Table className="mt-3"><thead><tr><th>{T("Moeda", "Currency", "币种")}</th><th className="r">{T("Saldo", "Balance", "余额")}</th><th className="r">{T("Pendente", "Pending", "待付")}</th></tr></thead><tbody>{cv.map((x) => <tr key={x.c}><td><b>{x.c}</b></td><td className="r">{money(x.bal, x.c)}</td><td className="r">{money(x.ob, x.c)}</td></tr>)}</tbody></Table>
        </div>
        <div>
          <Formula label={T("Taxa de quebra na conciliação", "Reconciliation break rate", "对账差异率")} listen="x-break" code={"B = |" + T("razão", "ledger", "账本") + " − " + T("extrato", "statement", "对账单") + "| ÷ " + T("razão", "ledger", "账本")} />
          <HBars rows={lines.map((l, i) => ({ l: l.ccy, sub: TA(l.k), v: br[i], txt: pct(br[i], 2), color: br[i] > 0 ? "var(--hot-fill)" : "var(--s1)" }))} max={Math.max(1, Math.max(...br) * 1.2)} />
        </div>
      </Grid2>
    </RB>
  );
}

// ----- Compliance -----
export function RiskComp() {
  const { S } = useApp();
  const hs = hist(), rp = S.riskp, pts = monPts(), fl = pts.filter((x) => x.flag), sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const ar = (sum(hs.al) / Math.max(1, sum(hs.pay))) * 100, exs = hs.fail.map((v, i) => v + hs.stuck[i] + hs.doc[i]), er = (sum(exs) / Math.max(1, sum(hs.pay))) * 100, stp = straightThrough(hs), reg = riskReg(), top = reg[0], dis = !can("comp");
  const setRp = (k: "z" | "tol", v: number) => A.setParam("comp", () => { S.riskp[k] = v; }, ["Parâmetro de risco alterado: " + k + " = " + v, "Risk parameter changed: " + k + " = " + v, "风险参数已修改：" + k + " = " + v], k);
  const al = (f: (a: (typeof S.alerts)[number]) => boolean) => S.alerts.filter((a) => (a.status === "open" || a.status === "pending2") && f(a)).length;
  const rv = (k: string) => S.rules.find((r) => r.k === k)!.v;
  const RULES: [[string, string, string], string, number][] = [
    [["Valor atípico", "Amount outlier", "金额异常"], "z = (x − μ<sub>c</sub>) ÷ σ<sub>c</sub> &gt; " + num(rp.z, 1), pts.filter((x) => x.z > rp.z).length],
    [["Vários perto do limite em 24 h", "Several near the limit in 24 h", "24 小时内多笔接近限额"], T("≥ 3 entradas Pix entre 90% e 100% de BRL 10.000 em 24 h", "≥ 3 Pix inflows between 90% and 100% of BRL 10,000 within 24 h", "24 小时内 ≥ 3 笔 Pix 入金处于 BRL 10,000 的 90% 至 100%"), structuringAlerts().length],
    [["R1 · mesmo favorecido", "R1 · same payee", "R1 · 同一收款方"], T("&gt; " + rv("r1") + " pagamentos ao mesmo favorecido em 24 h", "&gt; " + rv("r1") + " payments to the same payee in 24 h", "24 小时内同一收款方 &gt; " + rv("r1") + " 笔"), S.payments.filter((p) => p.why && p.why[1].startsWith("Rule R1")).length],
    [["R2 · favorecido novo", "R2 · new payee", "R2 · 新收款方"], T("1º pagamento &gt; ", "1st payment &gt; ", "首笔 &gt; ") + money(rv("r2"), "USD"), S.payments.filter((p) => p.why && p.why[1].startsWith("Rule R2")).length + al((a) => /new payee/i.test(a.rule[1]) && a.ccy === "USD" && a.amt > rv("r2"))],
    [["R3 · aporte diário", "R3 · daily funding", "R3 · 单日入金"], "&gt; " + money(rv("r3"), "BRL") + T(" por pagador em um dia", " per payer in a day", "（单一付款方单日）"), al((a) => /^One payer funds/.test(a.rule[1]))],
    [["Sanções", "Sanctions", "制裁"], T("similaridade de nome ≥ 0,85", "name similarity ≥ 0.85", "名称相似度 ≥ 0.85"), al((a) => a.kind === "sanc")],
    [["Uso do teto por pagamento", "Per-payment cap usage", "单笔上限占用"], "x ÷ " + T("teto", "cap", "上限") + "<sub>c</sub> ≥ 90%", pts.filter((x) => x.cap >= 90).length],
  ];
  return (
    <RB title={T("Monitoramento de risco", "Risk monitoring", "风险监控")} sub={T("Indicadores, regras e matriz", "Indicators, rules and matrix", "指标、规则与矩阵")}>
      <KRIs items={[
        { l: T("Taxa de alertas · 30d", "Alert rate · 30d", "预警率 · 30 天"), v: pct(ar, 1), sub: T("alertas ÷ pagamentos", "alerts ÷ payments", "预警数 ÷ 付款数"), data: hs.rate, st: ar > rp.tol ? ["bad", T("acima da tolerância", "above tolerance", "超出容忍度")] : ["ok", T("dentro da tolerância", "within tolerance", "在容忍度内")] },
        { l: T("Processamento direto · 30d", "Straight-through · 30d", "直通处理率 · 30 天"), v: pct(stp, 1), sub: T("sem toque manual ÷ total", "no manual touch ÷ total", "无人工干预 ÷ 总数"), data: hs.stp },
        { l: T("Taxa de exceções · 30d", "Exception rate · 30d", "异常率 · 30 天"), v: pct(er, 1), sub: T("exceções ÷ pagamentos", "exceptions ÷ payments", "异常数 ÷ 付款数"), data: exs },
        { l: T("Sinalizados agora", "Flagged now", "当前标记"), v: String(fl.length), sub: T("de " + pts.length + " pagamentos monitorados", "of " + pts.length + " monitored payments", "共监控 " + pts.length + " 笔付款"), st: fl.length ? ["warn", T("revisar", "review", "待复核")] : ["ok", T("limpo", "clear", "正常")] },
        { l: T("Maior risco residual", "Top residual risk", "最高剩余风险"), v: top.s + " / 25", sub: TA(top.t), st: bandOf(top.s) },
      ]} />
      <Grid2 className="mb-8">
        <div>
          <Formula label={T("Matriz de risco", "Risk matrix", "风险矩阵")} listen="x-matrix" code={T("Pontuação", "Score", "评分") + " = " + T("probabilidade", "likelihood", "可能性") + " (1–5) × " + T("impacto", "impact", "影响") + " (1–5)"} note={T("≥ 15 crítico · 8 a 14 elevado · &lt; 8 monitorar. A probabilidade sobe quando há um item aberto ligado ao risco.", "≥ 15 critical · 8 to 14 elevated · &lt; 8 monitor. Likelihood rises while an open item is linked to the risk.", "≥ 15 严重 · 8 至 14 较高 · &lt; 8 监控。存在关联的未结事项时，可能性上调。")} />
          <Matrix reg={reg} />
        </div>
        <div id="s-r-reg" className="scroll-mt-28">
          <Sub listen="r-reg" label={T("Registro de riscos", "Risk register", "风险登记")}>{T("Registro de riscos", "Risk register", "风险登记")}</Sub>
          <Table><thead><tr><th>#</th><th>{T("Risco", "Risk", "风险")}</th><th className="r">P × I</th><th className="r">{T("Pontuação", "Score", "评分")}</th><th /></tr></thead>
            <tbody>{reg.map((r) => { const b = bandOf(r.s); return <tr key={r.n}><td>{r.n}</td><td><b>{TA(r.t)}</b></td><td className="r">{r.L} × {r.I}</td><td className="r"><b className={cn("fig text-[17px]", b[0] === "bad" && "text-hot")}>{r.s}</b><small>{b[1]}</small></td><td className="text-right"><Btn sm v="ghost" className="px-2" onClick={() => go(r.go)} aria-label={T("Abrir", "Open", "打开") + ": " + TA(r.t)}><ArrowRight className="h-4 w-4" /></Btn></td></tr>; })}</tbody></Table>
          <FigNote>{T("Registro de riscos ilustrativo: impactos fixos de demonstração, probabilidades ligadas aos dados do painel.", "Illustrative risk register: fixed demo impacts, likelihoods wired to the panel's data.", "示意性风险登记册：影响值为固定演示值，可能性与面板数据联动。")}</FigNote>
        </div>
      </Grid2>
      <Grid2>
        <div>
          <Formula label={T("Valor atípico por cliente", "Outlier per customer", "按客户的异常值")} listen="x-outlier" code="z = (x − μ<sub>c</sub>) ÷ σ<sub>c</sub>" note={T("Sinaliza quando z &gt; z* ou quando o tíquete usa ≥ 90% do teto por transação. μ<sub>c</sub> e σ<sub>c</sub>: média e desvio dos pagamentos do cliente, em USD.", "Flags when z &gt; z* or when the ticket uses ≥ 90% of the per-transaction cap. μ<sub>c</sub> and σ<sub>c</sub>: mean and deviation of the customer's payments, in USD.", "当 z &gt; z* 或单笔金额占用单笔上限 ≥ 90% 时标记。μ<sub>c</sub> 和 σ<sub>c</sub>：该客户历史付款（折合 USD）的均值与标准差。")} />
          <div className="my-3 flex flex-wrap gap-3">
            <Field label="z*"><NumIn value={rp.z} min={0.5} max={6} step={0.1} disabled={dis} className="w-24" onCommit={(v) => setRp("z", v)} /></Field>
            <Field label={T("Tolerância de alertas %", "Alert-rate tolerance %", "预警率容忍度 %")}><NumIn value={rp.tol} min={0.5} max={50} step={0.5} disabled={dis} className="w-24" onCommit={(v) => setRp("tol", v)} /></Field>
          </div>
          <Scatter pts={pts.map((x) => ({ x: x.cap, y: x.z, flag: x.flag, lab: x.p.id.replace(/^PAY-\d{8}-/, ""), tt: tt(x.p.id, custName(x.p.cust), money(x.p.amt, x.p.ccy), "z = " + num(x.z, 2) + " · " + pct(x.cap, 1) + T(" do teto", " of cap", " 上限占用")) }))} xmax={100} ymin={-2} ymax={5} hline={{ v: rp.z, label: "z* = " + num(rp.z, 1) }} band={{ from: 90, to: 100, label: "≥ 90%" }} xl={T("Tíquete como % do teto por transação", "Ticket as % of the per-transaction cap", "单笔金额占单笔上限的百分比")} yl="z" fx={(v) => num(v, 0) + "%"} fy={(v) => num(v, 1)} aria="monitoring scatter" />
          <Legend items={[[T("Dentro do padrão", "Within pattern", "正常范围"), "var(--s1)"], [T("Sinalizado", "Flagged", "已标记"), "var(--hot-fill)"]]} />
          <FigNote>{T("Cada ponto é um pagamento das últimas 24 h ou em trânsito. As bases por cliente são de demonstração.", "Each dot is a payment from the last 24 h or in flight. Customer baselines are demo values.", "每个点代表一笔最近 24 小时内或在途的付款。客户基线为演示数值。")}</FigNote>
        </div>
        <div>
          <Formula label={T("Taxa de alertas diária", "Daily alert rate", "每日预警率")} listen="x-alert" code={T("taxa", "rate", "比率") + "<sub>d</sub> = " + T("alertas", "alerts", "预警数") + "<sub>d</sub> ÷ " + T("pagamentos", "payments", "付款数") + "<sub>d</sub>"} />
          <LineChart today labels={hs.lab} series={[{ name: T("Taxa de alertas %", "Alert rate %", "预警率 %"), color: "var(--s1)", data: hs.rate }]} thr={{ v: rp.tol, label: T("tolerância ", "tolerance ", "容忍度 ") + pct(rp.tol, 1) }} fmt={(v) => num(v, 1) + "%"} area h={200} aria="alert rate" />
          <FigNote>{SIM()}</FigNote>
          <Sub listen="x-payday" label={T("Pagamentos por dia", "Payments per day", "每日付款笔数")} className="mt-5">{T("Pagamentos por dia", "Payments per day", "每日付款笔数")}</Sub>
          <Cols labels={hs.lab} series={[{ name: T("Pagamentos", "Payments", "付款"), color: "var(--bar)", data: hs.pay }]} h={150} aria="payments per day" hiLast />
        </div>
      </Grid2>
      <div className="mt-8">
          <Sub>{T("Regras de monitoramento", "Monitoring rules", "监控规则")}</Sub>
          <Table><thead><tr><th>{T("Regra", "Rule", "规则")}</th><th>{T("Condição", "Condition", "条件")}</th><th className="r">{T("Ocorrências", "Hits", "命中")}</th></tr></thead>
            <tbody>{RULES.map((r, i) => <tr key={i}><td><b>{TA(r[0])}</b></td><td><code className="fml-code text-[11.5px]" dangerouslySetInnerHTML={{ __html: r[1] }} /></td><td className="r">{r[2] ? <Chip tone="bad">{String(r[2])}</Chip> : <Chip>0</Chip>}</td></tr>)}</tbody></Table>
      </div>
    </RB>
  );
}
