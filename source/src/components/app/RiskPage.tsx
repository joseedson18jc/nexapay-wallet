import React from "react";
import { Listen } from "./Listen";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { H, T, TA, clock, pct } from "@/lib/i18n";
import { go, useApp } from "@/lib/store";
import { bandOf, cnProjection, coverage, excOpen, kybScore, riskLbl, riskReg } from "@/lib/domain";
import { Btn, Panel } from "./ui";
import { PageHead, NextLink } from "./Overview";
import { kybSel } from "./console/ModKyb";
import { reconLines } from "./console/ModFunds";
import { RiskComp, RiskExc, RiskFunds, RiskFx, RiskKyb, RiskLimits, limitRows } from "./Risk";
import { AiForecast } from "./AiForecast";
import { RiskVerdict } from "./RiskVerdict";
import { RiskVideo } from "./RiskVideo";
import { RiskRules } from "./RiskRules";
import { HowTo, Insights } from "./Insights";
import { fxBook } from "@/lib/domain";
import { officialVaR } from "@/lib/forecast";
import { money } from "@/lib/i18n";
export { AiGlance } from "./AiForecast";

/** Every risk chart, formula and the risk matrix on one page; the same panels also sit in each console module. */
const SECS: [string, string, [string, string, string]][] = [
  ["s-r-comp", "comp", ["Monitoramento e matriz", "Monitoring and matrix", "监控与矩阵"]],
  ["s-r-kyb", "kyb", ["Modelo de KYB", "KYB model", "KYB 模型"]],
  ["s-r-fx", "fx", ["Risco de mercado", "Market risk", "市场风险"]],
  ["s-r-limits", "limits", ["Uso dos limites", "Limit usage", "限额使用"]],
  ["s-r-exc", "exc", ["Risco operacional", "Operational risk", "操作风险"]],
  ["s-r-funds", "funds", ["Liquidez e liquidação", "Liquidity and settlement", "流动性与结算"]],
];

/** What each module shows right now, in one sentence: it is the module's title. */
function says(k: string): string {
  if (k === "comp") { const r = riskReg()[0]; return T(TA(r.t) + " é o maior risco: " + r.s + " de 25", TA(r.t) + " is the top risk: " + r.s + " of 25", "最高风险：" + TA(r.t) + "，" + r.s + "/25"); }
  if (k === "kyb") { const c = kybSel(); if (!c) return T("Nenhum caso de KYB aberto", "No open KYB case", "无未结 KYB 案件"); const s = kybScore(c); return T(c.co + " soma " + s.total + " de 100, risco " + riskLbl(s.tier), c.co + " scores " + s.total + " of 100, " + riskLbl(s.tier) + " risk", (c.zh || c.co) + " 得分 " + s.total + "/100，风险" + riskLbl(s.tier)); }
  if (k === "fx") { const b = fxBook(); return b.fl.length ? T("Um choque de " + pct(b.be, 2) + " no USD/CNY zera a margem travada", "A " + pct(b.be, 2) + " move in USD/CNY wipes the locked margin", "USD/CNY 变动 " + pct(b.be, 2) + " 将使锁定收益归零") : T("Sem CNY em trânsito: carteira zerada", "No CNY in flight: the book is flat", "无在途 CNY：头寸为零"); }
  if (k === "limits") { const top = limitRows().map((r) => ({ n: r.c.name, v: Math.max(r.ud, r.um, r.tk) })).sort((a, b) => b.v - a.v)[0], p = pct(top.v, 0); return T("Tetos de pagamento: o maior uso é " + p + ", de " + top.n, "Payment caps: the highest use is " + p + ", by " + top.n, "付款上限：最高使用率 " + p + "（" + top.n + "）"); }
  if (k === "exc") { const n = excOpen().filter((e) => Date.now() - e.at >= 24 * H).length; return n ? T(n + (n === 1 ? " exceção aberta há mais de 24 h" : " exceções abertas há mais de 24 h"), n + (n === 1 ? " exception open for over 24 h" : " exceptions open for over 24 h"), n + " 项异常超过 24 小时未结") : T("Nenhuma exceção passa de 24 h", "No exception is over 24 h old", "无超过 24 小时的异常"); }
  const cv = coverage().filter((x) => x.ob).map((x) => ({ c: x.c, r: x.bal / x.ob })).sort((a, b) => a.r - b.r)[0], br = reconLines().filter((l) => l.led !== l.par).map((l) => l.ccy);
  const pj = cnProjection(), at = clock(pj.at);
  if (pj.warn && !(cv && cv.r < 1)) return T("O saldo em CNY cobre os repasses pendentes, mas cruza a linha de segurança por volta das " + at, "The CNY balance covers pending payouts but crosses its safety line around " + at, "CNY 余额可覆盖待付款项，但约 " + at + " 将跌破安全线");
  return (!cv ? T("Sem repasses pendentes", "No pending payouts", "无待付款项") : cv.r < 1 ? T("O saldo em " + cv.c + " não cobre os repasses pendentes", "The " + cv.c + " balance does not cover pending payouts", cv.c + " 余额不足以覆盖待付款项") : T("Os saldos cobrem os repasses", "Balances cover the payouts", "余额可覆盖待付款项")) + (br.length ? T(". Há diferença na conciliação em ", ". Reconciliation differs in ", "。对账存在差异：") + br.join(T(" e ", " and ", "、")) : "");
}

export function RiskGlance({ n = 3 }: { n?: number }) {
  useApp();
  const reg = riskReg().slice(0, n);
  return (
    <ul>
      {reg.map((r) => { const b = bandOf(r.s); return (
        <li key={r.n}><button type="button" onClick={() => go(r.go)} className="flex w-full items-center gap-4 border-t border-line py-3 text-left hover:bg-sunk">
          <b className={cn("fig w-8 flex-none text-[22px] font-bold", b[0] === "bad" && "text-hot")}>{r.s}</b>
          <span className="min-w-0 flex-1"><b className="block text-[16px] font-semibold leading-snug">{TA(r.t)}</b><span className="text-[14px] text-ink2">{b[1] + ": " + T("probabilidade ", "likelihood ", "可能性 ") + r.L + " × " + T("impacto ", "impact ", "影响 ") + r.I}</span></span>
        </button></li>); })}
    </ul>
  );
}

export default function RiskPage() {
  useApp();
  const reg = riskReg(), bk = fxBook();
  return (
    <div className="animate-rise">
      <PageHead listen="p-risk" title={T("Análise de risco", "Risk analytics", "风险分析")} sub={T("Previsão com IA, todos os gráficos, fórmulas e a matriz de risco num só lugar, calculados com os dados atuais. Os mesmos painéis aparecem em cada módulo do console, logo abaixo da operação.", "AI forecast, every risk chart, formula and the risk matrix in one place, computed from the current data. The same panels sit in each console module, right below its operations.", "AI 预测、所有风险图表、公式和风险矩阵集中于此，基于当前数据计算。各控制台模块操作区下方也有相同面板。")} />
      <HowTo id="risk">{T("Comece pela previsão com IA para ver para onde cada risco vai, depois use o registro e os painéis por módulo. Mude horizonte, confiança ou estresse para simular de novo; “Ao vivo” refaz a simulação sozinho.", "Start with the AI forecast to see where each risk is heading, then use the register and the module panels. Change horizon, confidence or stress to rerun; “Live” reruns the simulation by itself.", "先看 AI 预测了解各项风险走向，再查看风险登记和各模块面板。调整预测期、置信度或压力即可重新模拟；“实时”会自动重复模拟。")}</HowTo>
      <Insights items={[
        { tone: bandOf(reg[0].s)[0] === "bad" ? "bad" : "warn", t: T("Maior risco: " + TA(reg[0].t) + " (" + reg[0].s + "/25).", "Top risk: " + TA(reg[0].t) + " (" + reg[0].s + "/25).", "最高风险：" + TA(reg[0].t) + "（" + reg[0].s + "/25）。"), go: reg[0].go },
        { tone: "info", t: T("Previsão com IA: tendência, chances e cenários para os próximos dias.", "AI forecast: trend, odds and scenarios for the coming days.", "AI 预测：未来数日的趋势、概率与情景。"), go: { page: "risk", sec: "s-ai" } },
        { tone: officialVaR() > 500 ? "warn" : "ok", t: T("VaR da carteira travada: " + money(officialVaR(), "USD") + " sobre " + money(bk.E, "CNY") + ".", "Locked-book VaR: " + money(officialVaR(), "USD") + " on " + money(bk.E, "CNY") + ".", "锁定头寸 VaR：" + money(officialVaR(), "USD") + "（敞口 " + money(bk.E, "CNY") + "）。"), go: { page: "risk", sec: "s-r-fx" } },
      ]} />

      <RiskVideo />
      <RiskVerdict />
      <RiskRules />

      <nav className="sticky top-16 z-20 -mx-4 mb-6 border-b border-line bg-bg px-4 py-2 sm:-mx-6 sm:px-6" aria-label={T("Seções", "Sections", "章节")}>
        <div className="scroll-x no-sb flex gap-1.5">
          <button type="button" onClick={() => go({ page: "risk", sec: "s-video" })} className="flex-none rounded-full border border-line2 bg-panel px-3.5 py-2.5 text-[14px] font-medium hover:bg-sunk">{T("Vídeo", "Video", "视频")}</button>
          <button type="button" onClick={() => go({ page: "risk", sec: "s-verdict" })} className="flex-none rounded-full border border-line2 bg-panel px-3.5 py-2.5 text-[14px] font-medium hover:bg-sunk">{T("Veredito", "Verdict", "结论")}</button>
          <button type="button" onClick={() => go({ page: "risk", sec: "s-bcb" })} className="flex-none rounded-full border border-line2 bg-panel px-3.5 py-2.5 text-[14px] font-medium hover:bg-sunk">{T("Regras do BCB", "BCB rules", "央行规则")}</button>
          <button type="button" onClick={() => go({ page: "risk", sec: "s-ai" })} className="flex-none rounded-full border border-line2 bg-panel px-3.5 py-2.5 text-[14px] font-medium hover:bg-sunk">{T("Previsão com IA", "AI forecast", "AI 预测")}</button>
          <button type="button" onClick={() => go({ page: "risk", sec: "s-r-reg" })} className="flex-none rounded-full border border-line2 bg-panel px-3.5 py-2.5 text-[14px] font-medium hover:bg-sunk">{T("Registro de riscos", "Risk register", "风险登记")}</button>
          {SECS.map(([id, , l]) => <button key={id} type="button" onClick={() => go({ page: "risk", sec: id })} className="flex-none rounded-full border border-line2 bg-panel px-3.5 py-2.5 text-[14px] font-medium hover:bg-sunk">{TA(l)}</button>)}
        </div>
      </nav>

      <AiForecast />

      {SECS.map(([id, mod, l]) => (
        <Panel key={id} id={id} className="mt-8 rounded-[28px] scroll-mt-28 sm:p-7">
          <div className="mb-7 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div className="min-w-0 flex-1 basis-[420px]"><p className="text-[14px] text-ink2">{TA(l)}</p><h2 data-nav={TA(l)} className="text-[26px] font-bold leading-[1.25] [text-wrap:balance]">{says(mod)}</h2></div>
            <div className="flex flex-wrap items-center gap-2"><Listen k={id.replace("s-r-", "r-")} label={TA(l)} />
            <Btn sm onClick={() => go({ page: "console", mod })}>{T("Operar no módulo", "Operate in the module", "在模块中操作")}<ArrowRight className="h-3.5 w-3.5" /></Btn></div>
          </div>
          <Body k={mod} />
        </Panel>
      ))}
      <NextLink to={{ page: "phases" }} label={T("Próximo: Fases 2 e 3", "Next: Phases 2 and 3", "下一步：阶段二与三")} />
    </div>
  );
}
function Body({ k }: { k: string }): React.ReactElement | null {
  if (k === "comp") return <RiskComp />;
  if (k === "kyb") return <RiskKyb sel={kybSel()} />;
  if (k === "fx") return <RiskFx />;
  if (k === "limits") return <RiskLimits />;
  if (k === "exc") return <RiskExc />;
  if (k === "funds") return <RiskFunds lines={reconLines()} />;
  return null;
}
