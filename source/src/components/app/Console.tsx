import React from "react";
import { Listen } from "./Listen";
import { cn } from "@/lib/utils";
import { T, TA } from "@/lib/i18n";
import { MODPERM, MODS } from "@/lib/data";
import { can, go, me, useApp, whoCan } from "@/lib/store";
import { modCounts, opName } from "@/lib/domain";
import { ArrowDown, ArrowRight, Activity } from "lucide-react";
import { PageHead, NextLink } from "./Overview";
import { PermPill } from "./console/shared";
import { ConsoleInsights } from "./Insights";
import ModKyb, { kybSel } from "./console/ModKyb";
import ModPay from "./console/ModPay";
import ModExc from "./console/ModExc";
import { ModFx, ModLimits } from "./console/ModRules";
import ModPool from "./console/ModPool";
import ModSup, { ModMsg } from "./console/ModSup";
import ModFunds, { reconLines } from "./console/ModFunds";
import ModComp from "./console/ModComp";
import ModSys from "./console/ModSys";
import { RiskComp, RiskExc, RiskFunds, RiskFx, RiskKyb, RiskLimits } from "./Risk";

const RISKY = ["kyb", "exc", "fx", "limits", "funds", "comp"];
const Q: Record<string, [string, string, string]> = {
  kyb: ["O primeiro portão: compradores e vendedores numa revisão de uma página. Aprovar, pedir informação ou rejeitar; risco alto exige 2º revisor de compliance.", "The first gate: buyers and sellers in a one-page review. Approve, request information or reject; high risk needs a second compliance reviewer.", "第一道关口：买方与卖方一页式审核。可通过、请求补充或拒绝；高风险需第二位合规审核人。"],
  pay: ["Todo pagamento, com filtros por status, canal e moeda, e a linha do tempo completa com referências de cotação, razão e parceiro.", "Every payment, filtered by status, channel and currency, with the full timeline and quote, ledger and partner references.", "所有付款，可按状态、通道和币种筛选，附完整时间线及报价、账本和合作方编号。"],
  exc: ["Falhas, travados e valores divergentes, com responsável, idade e nota obrigatória antes de marcar como tratado.", "Failed, stuck and amount-mismatch items, with owner, age and a required note before marking handled.", "失败、卡单和金额差，含负责人、时长，标记已处理前须填写备注。"],
  fx: ["Taxa ao cliente, spread e tarifa fixa por rota. Mudanças passam por duas pessoas; cotações travadas não mudam.", "Customer rate, spread and fixed fee per route. Changes go through two people; locked quotes do not change.", "按线路设置客户汇率、点差和固定费用。变更需双人复核；已锁定报价不变。"],
  limits: ["Tetos por nível (por pagamento, diário, mensal), a regra PSAV de USD 100.000 e as regras de risco que mandam pagamentos para revisão.", "Caps by tier (per payment, daily, monthly), the USD 100,000 PSAV rule and the risk rules that send payments to review.", "按等级设置上限（单笔、每日、每月）、PSAV USD 100,000 规则，以及将付款转入审核的风控规则。"],
  pool: ["Tarifas + margem de câmbio realizada − custos diretos acordados = pool de receita, liquidado todo mês. O principal do cliente nunca entra.", "Fees + realised FX margin − agreed direct costs = revenue pool, settled every month. Customer principal is never included.", "费用 + 已实现汇差 − 约定直接成本 = 分润池，每月结算。客户本金永不计入。"],
  sup: ["O diretório de fornecedores com Seller ID: nome legal em chinês e inglês, KYB, contas de recebimento e o que já receberam.", "The supplier directory by Seller ID: legal name in Chinese and English, KYB, receiving accounts and what they have received.", "按 Seller ID 的供应商目录：中英文法定名称、KYB、收款账户及已收款项。"],
  funds: ["Entradas Pix, saldos nos três parceiros com a linha de segurança, transferências entre parceiros e a conciliação do dia.", "Pix inflows, balances at the three partners with the safety line, transfers between partners and the day's reconciliation.", "Pix 入金、三家合作方头寸与安全线、合作方间调拨及日终对账。"],
  comp: ["Monitoramento de transações, triagem de sanções, casos e pedidos de informação, com exportação regulatória.", "Transaction monitoring, sanctions screening, cases and information requests, with a regulatory export.", "交易监控、制裁筛查、案件与资料请求，并可导出报送数据。"],
  msg: ["Conversas com compradores e vendedores, ligadas ao pagamento, ao Pix ou ao caso de que falam.", "Conversations with buyers and sellers, linked to the payment, Pix or case they are about.", "与买方、卖方的会话，并关联到相应的付款、Pix 或案件。"],
  sys: ["Equipe, papéis e a trilha de auditoria; provedores e rotas; chaves de recurso por país, moeda e produto; chaves de API.", "Staff, roles and the audit log; providers and routing; feature switches by country, currency and product; API keys.", "员工、角色与审计日志；提供方与路由；按国家、币种和产品的功能开关；API 密钥。"],
};
const OPS_VIEW: Record<string, () => React.ReactElement> = { kyb: ModKyb, pay: ModPay, exc: ModExc, fx: ModFx, limits: ModLimits, pool: ModPool, sup: ModSup, funds: ModFunds, comp: ModComp, msg: ModMsg, sys: ModSys };
function RiskView({ k }: { k: string }) {
  if (k === "kyb") return <RiskKyb sel={kybSel()} />;
  if (k === "exc") return <RiskExc />;
  if (k === "fx") return <RiskFx />;
  if (k === "limits") return <RiskLimits />;
  if (k === "funds") return <RiskFunds lines={reconLines()} />;
  if (k === "comp") return <RiskComp />;
  return null;
}

/** Risk analytics rendered right under the module's operations, always visible (as in the original panel). */
function RiskSection({ k }: { k: string }) {
  if (!RISKY.includes(k)) return null;
  return (
    <section id={"mod-risk-" + k} className="mt-10 scroll-mt-28 rounded-2xl border border-line bg-panel p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-s1-soft text-s1"><Activity className="h-4 w-4" /></span><div><div className="text-[12.5px] text-ink3">{T("Análise de risco deste módulo", "Risk analytics for this module", "本模块风险分析")}</div><h3 className="flex flex-wrap items-center gap-x-2.5 text-[17px] font-bold leading-tight">{T("Gráficos, fórmulas e indicadores", "Charts, formulas and indicators", "图表、公式与指标")}<Listen k={"r-" + k} /></h3></div></div>
        <button type="button" onClick={() => go({ page: "risk" })} className="inline-flex items-center gap-1 text-[13px] font-medium text-ink2 hover:text-ink">{T("Previsão com IA e todos os painéis", "AI forecast and every panel", "AI 预测与全部面板")}<ArrowRight className="h-3.5 w-3.5" /></button>
      </div>
      <RiskView k={k} />
    </section>
  );
}
function ModHead({ k, n }: { k: string; n: number }) {
  const { S } = useApp();
  const perm = MODPERM[k], ok = can(perm) || (k === "limits" && can("comp")) || (k === "exc" && can("refund"));
  return (
    <>
      <div className="mb-5 grid items-start gap-x-6 gap-y-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0 max-w-[780px]">
          <div className="text-[13px] text-ink3">{T("Módulo " + (n + 1) + " de " + MODS.length, "Module " + (n + 1) + " of " + MODS.length, "模块 " + (n + 1) + " / " + MODS.length)}</div>
          <h2 className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[24px] font-bold leading-tight">{TA(MODS[n][1])}<Listen k={"m-" + k} /></h2>
          <p className="mt-1 text-[14px] leading-relaxed text-ink2">{TA(Q[k])}</p>
        </div>
        <div className="flex flex-col items-start gap-2 lg:items-end">
          {k !== "pool" && <PermPill ok={ok} who={whoCan(perm)} />}
          {RISKY.includes(k) && <button type="button" onClick={() => document.getElementById("mod-risk-" + k)?.scrollIntoView({ behavior: "smooth", block: "start" })} className="inline-flex items-center gap-1.5 rounded-full bg-s1-soft px-3 py-1.5 text-[12.5px] font-semibold text-s1 hover:brightness-95">{T("Análise de risco abaixo", "Risk analytics below", "风险分析见下方")}<ArrowDown className="h-3.5 w-3.5" /></button>}
        </div>
      </div>
      {!ok && k !== "pool" && <p className="-mt-2 mb-4 text-[13px] text-ink3">{T("Você está como ", "You are acting as ", "当前身份：") + opName(S.op) + " (" + TA({ admin: ["admin", "admin", "管理员"], comp: ["compliance", "compliance", "合规"], kyb: ["KYB", "KYB", "KYB"], pay: ["pagamentos", "payments", "付款"], cs: ["atendimento", "service", "客服"] }[me().role]) + "). " + T("Troque de operador no topo para agir aqui.", "Switch operator at the top to act here.", "在顶部切换操作员即可在此操作。")}</p>}
    </>
  );
}

export default function Console() {
  const { UI } = useApp();
  const all = UI.mod === "all";
  const k = all ? "all" : MODS.some((m) => m[0] === UI.mod) ? UI.mod : "kyb";
  React.useLayoutEffect(()=>{
    const row = document.querySelector<HTMLElement>("#mod-tabs [role=tablist]");
    const active = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if(row && active) row.scrollLeft = active.offsetLeft - (row.clientWidth-active.offsetWidth)/2;
  },[k]);
  const cnt = modCounts();
  const tab = (m: string, l: React.ReactNode, c?: number) => (
    <button key={m} type="button" role="tab" aria-selected={k === m} onClick={() => go({ page: "console", mod: m })}
      className={cn("relative flex flex-none items-center gap-1.5 whitespace-nowrap px-3 py-3 text-[13.5px] font-medium transition", k === m ? "text-ink" : "text-ink2 hover:text-ink")}>
      {l}{c ? <span className="rounded-full bg-hot-soft px-1.5 text-[11.5px] font-bold leading-[18px] text-hot">{c}</span> : null}
      {k === m && <span className="absolute inset-x-2 -bottom-px h-[3px] rounded-t bg-brand" />}
    </button>
  );
  return (
    <div className="animate-rise">
      <PageHead listen="p-console" title={T("Console de operações", "Operations console", "运营控制台")} sub={T("Onde o time da NexaPay opera todos os dias. Cada decisão muda os mesmos dados que a visão geral e o app usam, e entra na trilha de auditoria.", "Where the NexaPay team works every day. Every decision changes the same data the overview and the app use, and goes into the audit log.", "NexaPay 团队每天工作的地方。每个决定都会改变总览和应用使用的同一份数据，并记入审计日志。")} />
      <ConsoleInsights />
      <div id="mod-tabs" className="sticky top-14 z-20 -mx-4 scroll-mt-14 border-b border-line bg-bg px-4 sm:-mx-6 sm:px-6">
        <div className="scroll-x no-sb flex gap-1" role="tablist">
          {MODS.map(([m, l]) => tab(m, TA(l), cnt[m]))}
          {tab("all", T("Todos", "All", "全部"))}
        </div>
      </div>
      {all ? (
        <div className="pt-6">
          <p className="mb-6 text-[14px] text-ink2">{T("Todos os " + MODS.length + " módulos numa só página, cada um com a sua análise de risco.", "All " + MODS.length + " modules on one page, each with its risk analytics.", "全部 " + MODS.length + " 个模块集中在一页，各附风险分析。")}</p>
          {MODS.map(([m], n) => { const B = OPS_VIEW[m]; return (
            <section key={m} id={"mod-all-" + m} className="mb-14 border-t-2 border-ink pt-6 first:border-t-0 first:pt-0">
              <ModHead k={m} n={n} /><B /><RiskSection k={m} />
            </section>); })}
        </div>
      ) : (
        <section className="pt-6" aria-labelledby="mod-title">
          <ModHead k={k} n={MODS.findIndex((m) => m[0] === k)} />
          <div key={k} className="animate-rise">{React.createElement(OPS_VIEW[k])}</div>
          <RiskSection k={k} />
        </section>
      )}
      <NextLink to={{ page: "risk" }} label={T("Próximo: análise de risco", "Next: risk analytics", "下一步：风险分析")} />
    </div>
  );
}
