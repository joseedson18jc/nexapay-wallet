import React from "react";
import { Listen } from "./Listen";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA } from "@/lib/i18n";
import { go, useApp } from "@/lib/store";
import { bandOf, riskReg } from "@/lib/domain";
import { Btn, Chip, Panel, Table } from "./ui";
import { PageHead, NextLink } from "./Overview";
import { kybSel } from "./console/ModKyb";
import { reconLines } from "./console/ModFunds";
import { RiskComp, RiskExc, RiskFunds, RiskFx, RiskKyb, RiskLimits } from "./Risk";
import { AiForecast } from "./AiForecast";
import { RiskVerdict } from "./RiskVerdict";
import { RiskVideo } from "./RiskVideo";
import { RiskRules } from "./RiskRules";
import { HowTo, Insights } from "./Insights";
import { fxBook } from "@/lib/domain";
import { money } from "@/lib/i18n";
export { AiGlance } from "./AiForecast";

/** Every risk chart, formula and the risk matrix on one page; the same panels also sit in each console module. */
const SECS: [string, string, [string, string, string], [string, string, string]][] = [
  ["s-r-comp", "comp", ["Monitoramento e matriz", "Monitoring and matrix", "监控与矩阵"], ["Compliance e risco", "Compliance and risk", "合规风控"]],
  ["s-r-kyb", "kyb", ["Modelo de KYB", "KYB model", "KYB 模型"], ["Revisão de empresas", "Business review", "企业审核"]],
  ["s-r-fx", "fx", ["Risco de mercado", "Market risk", "市场风险"], ["Câmbio e tarifas", "FX and fees", "汇率与费用"]],
  ["s-r-limits", "limits", ["Uso dos limites", "Limit usage", "限额使用"], ["Limites e regras", "Limits and rules", "限额与规则"]],
  ["s-r-exc", "exc", ["Risco operacional", "Operational risk", "操作风险"], ["Exceções", "Exceptions", "异常处理"]],
  ["s-r-funds", "funds", ["Liquidez e liquidação", "Liquidity and settlement", "流动性与结算"], ["Fundos e conciliação", "Funds and reconciliation", "资金与对账"]],
];

const SC: Record<string, string> = { "s-r-comp": "var(--s5)", "s-r-kyb": "var(--s7)", "s-r-fx": "var(--s6)", "s-r-limits": "var(--s1)", "s-r-exc": "var(--s2)", "s-r-funds": "var(--s3)" };

export function RiskGlance({ n = 3 }: { n?: number }) {
  useApp();
  const reg = riskReg().slice(0, n);
  return (
    <ul className="divide-y divide-line">
      {reg.map((r) => { const b = bandOf(r.s); return (
        <li key={r.n}><button type="button" onClick={() => go(r.go)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-sunk sm:px-5">
          <span className={cn("fig grid h-9 w-9 flex-none place-items-center rounded-lg text-[15px] font-bold", b[0] === "bad" ? "bg-hot-soft text-hot" : b[0] === "warn" ? "bg-warn-soft text-warn" : "bg-sunk")}>{r.s}</span>
          <span className="min-w-0 flex-1"><b className="block text-[14px] leading-snug">{TA(r.t)}</b><span className="text-[12.5px] text-ink3">{T("probabilidade ", "likelihood ", "可能性 ") + r.L + " × " + T("impacto ", "impact ", "影响 ") + r.I}</span></span>
          <Chip tone={b[0]}>{b[1]}</Chip>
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
        { tone: bk.VaR > 500 ? "warn" : "ok", t: T("VaR da carteira travada: " + money(bk.VaR, "USD") + " sobre " + money(bk.E, "CNY") + ".", "Locked-book VaR: " + money(bk.VaR, "USD") + " on " + money(bk.E, "CNY") + ".", "锁定头寸 VaR：" + money(bk.VaR, "USD") + "（敞口 " + money(bk.E, "CNY") + "）。"), go: { page: "risk", sec: "s-r-fx" } },
      ]} />

      <RiskVideo />
      <RiskVerdict />
      <RiskRules />

      <nav className="sticky top-14 z-20 -mx-4 mb-6 border-b border-line bg-bg px-4 py-2 sm:-mx-6 sm:px-6" aria-label={T("Seções", "Sections", "章节")}>
        <div className="scroll-x no-sb flex gap-1.5">
          <button type="button" onClick={() => go({ page: "risk", sec: "s-video" })} className="flex-none rounded-full bg-brand-soft px-3 py-1.5 text-[13px] font-semibold hover:brightness-95">{T("Vídeo", "Video", "视频")}</button>
          <button type="button" onClick={() => go({ page: "risk", sec: "s-verdict" })} className="flex-none rounded-full bg-brand-soft px-3 py-1.5 text-[13px] font-semibold hover:brightness-95">{T("Veredito", "Verdict", "结论")}</button>
          <button type="button" onClick={() => go({ page: "risk", sec: "s-bcb" })} className="flex-none rounded-full bg-brand-soft px-3 py-1.5 text-[13px] font-semibold hover:brightness-95">{T("Regras do BCB", "BCB rules", "央行规则")}</button>
          <button type="button" onClick={() => go({ page: "risk", sec: "s-ai" })} className="flex-none rounded-full bg-s7-soft px-3 py-1.5 text-[13px] font-semibold text-s7 hover:brightness-95">✦ {T("Previsão com IA", "AI forecast", "AI 预测")}</button>
          <button type="button" onClick={() => go({ page: "risk", sec: "s-r-reg" })} className="flex-none rounded-full border border-line2 bg-panel px-3 py-1.5 text-[13px] font-medium hover:border-ink">{T("Registro de riscos", "Risk register", "风险登记")}</button>
          {SECS.map(([id, , l]) => <button key={id} type="button" onClick={() => go({ page: "risk", sec: id })} className="flex-none rounded-full border border-line2 bg-panel px-3 py-1.5 text-[13px] font-medium hover:border-ink">{TA(l)}</button>)}
        </div>
      </nav>

      <AiForecast />

      <section id="s-r-reg" className="mt-10 scroll-mt-28">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><div><h2 className="flex flex-wrap items-center gap-x-2.5 text-[19px] font-bold">{T("Registro de riscos", "Risk register", "风险登记")}<Listen k="r-reg" /></h2><p className="text-[13.5px] text-ink2">{T("Pontuação = probabilidade (1–5) × impacto (1–5); a probabilidade sobe enquanto houver item aberto ligado ao risco.", "Score = likelihood (1–5) × impact (1–5); likelihood rises while an open item is linked to the risk.", "评分 = 可能性（1–5）× 影响（1–5）；存在关联未结事项时可能性上调。")}</p></div></div>
        <Table><thead><tr><th>#</th><th>{T("Risco", "Risk", "风险")}</th><th className="r">{T("Prob.", "Likelihood", "可能性")}</th><th className="r">{T("Impacto", "Impact", "影响")}</th><th className="r">{T("Pontuação", "Score", "评分")}</th><th>{T("Faixa", "Band", "等级")}</th><th /></tr></thead>
          <tbody>{reg.map((r) => { const b = bandOf(r.s); return <tr key={r.n}><td className="text-ink3">{r.n}</td><td className="min-w-[220px]"><b>{TA(r.t)}</b></td><td className="r">{r.L}</td><td className="r">{r.I}</td><td className="r"><b>{r.s}</b></td><td><Chip tone={b[0]}>{b[1]}</Chip></td><td className="text-right"><Btn sm v="ghost" onClick={() => go(r.go)}>{T("Abrir", "Open", "打开")}<ArrowRight className="h-3.5 w-3.5" /></Btn></td></tr>; })}</tbody></Table>
      </section>

      {SECS.map(([id, mod, l, m]) => (
        <Panel key={id} id={id} className="mt-8 scroll-mt-28">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <div className="flex items-center gap-2.5"><span className="h-8 w-1.5 rounded-full" style={{ background: SC[id] }} /><div><div className="text-[12.5px] text-ink3">{T("Módulo: ", "Module: ", "模块：") + TA(m)}</div><h2 className="flex flex-wrap items-center gap-x-2.5 text-[19px] font-bold">{TA(l)}<Listen k={id.replace("s-r-", "r-")} /></h2></div></div>
            <Btn sm onClick={() => go({ page: "console", mod })}>{T("Operar no módulo", "Operate in the module", "在模块中操作")}<ArrowRight className="h-3.5 w-3.5" /></Btn>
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
