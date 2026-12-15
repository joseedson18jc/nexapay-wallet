import React from "react";
import { ArrowLeft, ArrowRight, Bell, Check, CircleDollarSign, Clock3, FileCheck2, FileText, Info, Lock, PackageCheck, Paperclip, Receipt, RefreshCw, TrendingUp, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, isoDay, money, when } from "@/lib/i18n";
import { type Escrow } from "@/lib/data";
import { can, go, setSel, useApp, whoCan } from "@/lib/store";
import { custName, opName, supBy, supName } from "@/lib/domain";
import * as A from "@/lib/actions";
import { Btn, Chip, Demo, Field, Msg, Panel, Phone, Rows, SecHead, Select, Table, Logo } from "./ui";
import { PageHead, NextLink } from "./Overview";
import { PhasesInsights } from "./Insights";
import { Approvals, Mini, pickAndShow, rowKey } from "./console/shared";

const COND: Record<string, [string, string, string]> = { insp: ["Laudo de inspeção", "Inspection report", "验货报告"], bl: ["Conhecimento de embarque (B/L)", "Bill of lading", "提单"] };
const MS: Record<Escrow["ms"], ["" | "info" | "warn" | "bad" | "ok", string, string, string]> = { production: ["", "Em produção", "In production", "生产中"], transit: ["info", "Em trânsito", "In transit", "运输中"], inspect: ["warn", "Aguarda confirmação da inspeção", "Awaiting inspection check", "待确认验货"], dispute: ["bad", "Disputa", "Dispute", "争议"], done: ["ok", "Concluído", "Completed", "已完成"] };
const msTxt = (e: Escrow) => T(MS[e.ms][1], MS[e.ms][2], MS[e.ms][3]);

export default function Phases() {
  const { S, UI } = useApp();
  const [filter, setFilter] = React.useState<"all"|Escrow["status"]>("all");
  const cnt = (st: Escrow["status"]) => S.escrows.filter((e) => e.status === st).length;
  const list = S.escrows.filter((e) => filter === "all" ? e.status !== "done" : e.status === filter).sort((a, b) => (a.status === "await" ? 0 : a.status === "dispute" ? 1 : 2) - (b.status === "await" ? 0 : b.status === "dispute" ? 1 : 2));
  const sel = (filter === "all" ? S.escrows : list).find((e) => e.id === UI.sel.esc) || list[0];
  const steps: [React.ComponentType<{ className?: string }>, string, string][] = [
    [FileCheck2, T("Ordem protegida", "Protected order", "保障订单"), T("O comprador define a condição de liberação", "The buyer sets the release condition", "买方设定放款条件")],
    [Lock, T("Depósito", "Deposit", "存入资金"), T("Fundos travados e visíveis ao vendedor", "Funds locked and visible to the seller", "资金锁定且卖方可见")],
    [PackageCheck, T("Embarque e prova", "Ship and prove", "发货举证"), T("O vendedor envia laudo ou B/L", "The seller uploads the report or B/L", "卖方上传报告或提单")],
    [UserCheck, T("Comprador confere", "Buyer checks", "买方核对"), T("Antes do prazo", "Before the deadline", "截止日前")],
  ];
  return (
    <div className="animate-rise">
      <PageHead listen="p-phases" title={T("Fases 2 e 3: Proteger e Financiar", "Phases 2 and 3: Protect and Finance", "阶段二与三：保障与融资")} sub={T("Ainda não são o foco: o escrow está sendo definido com parceiros e o crédito é planejado. Abaixo, a área de trabalho do console e as telas do app.", "Not today's focus: escrow is being defined with partners and credit is planned. Below, the console workspace and the app screens.", "并非当前重点：托管正与合作方敲定，融资尚在规划。下方为控制台工作区与应用界面。")} />
      <PhasesInsights />

      <SecHead listen="ph-escrow" id="s-escrow" title={T("Fase 2, Proteger: escrow", "Phase 2, Protect: escrow", "阶段二 保障：担保交易")} note={T("Primeiro combinar as condições, depois pagar.", "Agree the conditions first, then pay.", "先约定条件，再付款。")} right={<Chip tone={S.flags.escrow ? "ok" : "mute"}>{S.flags.escrow ? T("chave ligada", "switch on", "开关已开") : T("chave desligada · só apresentação no app", "switch off · intro only in the app", "开关关闭 · 应用仅显示介绍")}</Chip>} />
      <Panel>
        <p className="max-w-[80ch] text-[14.5px] leading-relaxed">{T("O escrow tira os dois medos do comércio internacional: pagar sem receber a mercadoria e embarcar sem receber o pagamento.", "Escrow removes the two fears of cross-border trade: paying without receiving goods, and shipping without being paid.", "托管消除跨境贸易的两大顾虑：付了款收不到货，发了货收不到款。")}</p>
        <div className="mt-5 grid gap-3 md:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.15fr)]">
          {steps.map(([Ic, t, s], i) => <div key={i} className="relative flex items-start gap-3 rounded-xl bg-sunk p-3 md:flex-col md:gap-2"><span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-panel ring-1 ring-line2"><Ic className="h-[18px] w-[18px]" /></span><div><div className="text-[14px] font-semibold leading-tight">{t}</div><div className="mt-0.5 text-[12.5px] leading-snug text-ink2">{s}</div></div><ArrowRight className="absolute -right-[15px] top-1/2 z-10 hidden h-4 w-4 -translate-y-1/2 text-ink3 md:block" /></div>)}
          <div className="flex flex-col gap-2"><div className="rounded-xl bg-ok-soft p-3 text-ok"><div className="text-[12px] opacity-80">{T("confirmado", "confirmed", "已确认")}</div><div className="text-[14px] font-semibold">{T("Fundos liberados ao fornecedor", "Funds released to the supplier", "资金放给供应商")}</div></div><div className="rounded-xl border border-line2 p-3"><div className="text-[12px] text-ink3">{T("não confirmado", "not confirmed", "未确认")}</div><div className="text-[14px] font-semibold">{T("Disputa nos termos acordados", "Dispute under agreed terms", "按约定条款处理争议")}</div></div></div>
        </div>
        <p className="mt-4 max-w-[86ch] text-[13.5px] leading-relaxed text-ink2">{T("Fundos com um custodiante licenciado (a confirmar). Liberação com a confirmação do comprador, ou após o prazo pelos termos de disputa. Liberação feita pelas operações exige duas pessoas.", "Funds held by a licensed custodian (to be confirmed). Release on buyer confirmation, or after the deadline under the dispute terms. Any release by operations needs two people.", "资金由持牌托管机构持有（待定）。经买方确认放款，或截止日后按争议条款处理。运营发起的放款需双人复核。")}</p>
      </Panel>

      <SecHead listen="ph-workspace" id="s-escws" title={T("Área de trabalho de escrow", "Escrow workspace", "托管工作区")} note={T("Console de operações · prévia", "Operations console · preview", "运营控制台 · 预览")} right={!can("esc") ? <span className="text-[12.5px] text-ink3">{T("Liberações: ", "Releases: ", "放款：") + whoCan("esc")}</span> : undefined} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Mini l={T("Travadas", "Locked", "锁定中")} v={cnt("locked")} /><Mini l={T("Aguardam liberação", "Awaiting release", "待放款")} v={cnt("await")} tone={cnt("await") ? "brand" : undefined} /><Mini l={T("Em disputa", "In dispute", "争议")} v={cnt("dispute")} tone={cnt("dispute") ? "hot" : undefined} /><Mini l={T("Concluídas", "Completed", "已完成")} v={S.base.escDone + cnt("done")} />
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {([["all",T("Todas as etapas","All stages","所有状态")],["locked",T("Travadas","Locked","锁定中")],["await",T("Aguardando","Awaiting","待放款")],["dispute",T("Em disputa","Disputes","争议中")],["done",T("Concluídas","Completed","已完成")]] as const).map(([k,l])=>
          <button key={k} type="button" aria-pressed={filter===k} className="nx-pill" onClick={()=>setFilter(k)}>{l}</button>)}
      </div>
      <EscBoard filter={filter} />
      {filter!=="all" && !list.length && <p className="mb-3 text-ink2">{T("Nenhum pedido nesta etapa.","No orders at this stage.","本阶段没有订单。")}</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Table><thead><tr><th>{T("Pedido", "Order", "订单")}</th><th>{T("Comprador → vendedor", "Buyer → seller", "买方 → 卖方")}</th><th className="r">{T("Valor travado", "Locked amount", "锁定金额")}</th><th>{T("Marco", "Milestone", "里程碑")}</th></tr></thead>
          <tbody>{list.map((e) => { const g = () => pickAndShow(() => setSel("esc", e.id), "esc-detail"); return (
            <tr key={e.id} className={cn("click", sel?.id === e.id && "sel")} tabIndex={0} onClick={g} onKeyDown={rowKey(g)}><td><b className="mono text-[12.5px]">{e.id}</b></td><td className="min-w-[170px]">{custName(e.cust)}<small>→ {supName(supBy(e.sid))}</small></td><td className="r">{money(e.amt, e.ccy)}</td><td><Chip tone={MS[e.ms][0]}>{msTxt(e)}</Chip></td></tr>); })}</tbody></Table>
        {sel && <EscDetail e={sel} />}
      </div>
      <Approvals kinds={["esc"]} title={T("Liberações aguardando a 2ª pessoa", "Releases awaiting the second person", "等待第二人批准的放款")} empty={T("Nenhuma liberação pendente.", "No release pending.", "没有待批准的放款。")} />
      <NewOrder />

      <SecHead listen="ph-app" title={T("No app do comprador", "In the buyer app", "买方应用中")} note={T("Com a chave desligada, só a apresentação. Ligada, a ordem protegida.", "Switch off: the intro only. Switch on: the protected order.", "开关关闭仅显示介绍；开启后显示保障订单。")} />
      <div className="grid gap-6 md:grid-cols-2">
        <Phone className="max-w-[340px]"><EscIntro /></Phone>
        <Phone className="max-w-[340px]"><EscOrder /></Phone>
      </div>

      <SecHead listen="ph-finance" id="s-finance" title={T("Fase 3, Financiar: trade finance", "Phase 3, Finance: trade finance", "阶段三 融资：贸易融资")} note={T("Planejado", "Planned", "规划中")} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel>
          <p className="max-w-[80ch] text-[14.5px] leading-relaxed">{T("Financiamento que acompanha o comércio: compras e pagamentos verificados viram dados confiáveis, usados por credores parceiros que aprovam o crédito de forma independente.", "Financing that follows your trade: verified purchases and payments become trusted data, used by partner lenders who approve credit independently.", "融资跟随贸易往来：经核验的采购与付款成为可信数据，由合作放款机构独立审批。")}</p>
          <div className="mt-4 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">{[T("Compras verificadas", "Verified purchases", "已核验采购"), T("Dados comerciais confiáveis", "Trusted trade data", "可信贸易数据"), T("Crédito do parceiro", "Partner credit", "合作方授信")].map((x, i) => <React.Fragment key={i}><span className={cn("flex-1 rounded-xl px-3 py-3 text-center text-[13.5px] font-semibold", i === 2 ? "bg-brand text-brand-ink" : "bg-sunk")}>{x}</span>{i < 2 && <ArrowRight className="mx-auto h-4 w-4 rotate-90 text-ink3 sm:rotate-0" />}</React.Fragment>)}</div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {([[CircleDollarSign, ["Crédito comercial", "Trade credit", "贸易信贷"], ["Pague o fornecedor agora e quite no prazo combinado", "Pay the supplier now, repay on agreed terms", "现在付款给供应商，按约定账期还款"]], [Receipt, ["Antecipação de faturas", "Invoice financing", "发票融资"], ["Receba antes com recebíveis elegíveis", "Get paid early on eligible receivables", "以合格应收账款提前回款"]], [TrendingUp, ["Fluxo de caixa", "Cash-flow financing", "现金流融资"], ["Capital de giro com plano pelo fluxo de caixa", "Working capital with a plan based on cash flow", "支持营运资金，按经营现金流制定还款计划"]]] as [React.ComponentType<{ className?: string }>, [string, string, string], [string, string, string]][]).map(([Ic, t, s], i) => <div key={i} className="rounded-xl border border-line p-3.5"><Ic className="h-5 w-5 text-ink2" /><div className="mt-2 text-[15px] font-semibold">{TA(t)}</div><div className="text-[13px] text-ink2">{TA(s)}</div></div>)}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-sunk p-3.5 text-[13.5px]"><b>{T("Histórico neste cenário: ", "Track record in this scenario: ", "本场景中的记录：")}</b><span>{T(S.payments.filter((p) => p.status === "completed").length + " pagamentos verificados · " + S.custs.length + " empresas verificadas", S.payments.filter((p) => p.status === "completed").length + " verified payments · " + S.custs.length + " verified businesses", S.payments.filter((p) => p.status === "completed").length + " 笔已核验付款 · " + S.custs.length + " 家已验证企业")}</span><Chip tone={S.flags.finance ? "warn" : "mute"}>{S.flags.finance ? T("chave ligada · sem credores conectados", "switch on · no lenders connected", "开关已开 · 未接入放款机构") : T("planejado", "planned", "规划中")}</Chip></div>
        </Panel>
        <Phone className="max-w-[340px]"><FinScreen /></Phone>
      </div>
      <Roadmap />
      <NextLink to={{ page: "gtm" }} label={T("Próximo: Estratégia GTM", "Next: GTM Strategy", "下一步：GTM 策略")} />
    </div>
  );
}

function EscDetail({ e }: { e: Escrow }) {
  const { S } = useApp();
  const pend = S.approvals.some((a) => a.kind === "esc" && a.ref === e.id && a.st === "pending"), canE = can("esc"), s = supBy(e.sid);
  return (
    <Panel id="esc-detail" className="scroll-mt-24">
      <div className="mono text-[12.5px] text-ink3">{custName(e.cust)} → {supName(s)}</div><h3 className="mono text-[20px] font-bold">{e.id}</h3>
      <Rows className="mt-2" rows={[[T("Custodiante", "Custodian", "托管机构"), T("Custodiante licenciado (a confirmar)", "Licensed custodian (TBC)", "持牌托管机构（待定）")], [T("Condição de liberação", "Release condition", "放款条件"), TA(COND[e.cond])], [T("Prazo", "Deadline", "截止"), <span className="mono">{isoDay(e.due)}</span>], [T("Evidência", "Evidence", "证据"), e.ev ? <Chip tone="ok">{e.ev.by} · {T("enviada", "uploaded", "已上传")}</Chip> : <Chip tone="mute">{T("ainda não", "not yet", "尚未")}</Chip>], [T("Confirmação do comprador", "Buyer confirmation", "买方确认"), e.buyerOk ? <Chip tone="ok">{T("confirmado", "confirmed", "已确认")}</Chip> : <Chip tone="warn">{T("pendente", "pending", "待确认")}</Chip>], [T("Valor travado", "Locked amount", "锁定金额"), money(e.amt, e.ccy)]]} />
      <Msg tone="warn" className="mt-3">{T("Liberação com a confirmação do comprador, ou após o prazo pelos termos de disputa; liberação pelas operações exige revisão de duas pessoas.", "Release needs buyer confirmation, or after the deadline under the dispute terms; an operations release needs two-person review.", "放款需买方确认，或截止日后按争议条款处理；运营放款需双人复核。")}</Msg>
      <div className="mt-4 flex flex-wrap gap-2">
        {e.status === "locked" && <Btn onClick={() => A.escAct(e.id, "proof")}>{T("Simular: vendedor envia laudo", "Simulate: seller uploads report", "模拟：卖方上传报告")}</Btn>}
        {e.status !== "done" && e.status !== "dispute" && <Btn v="danger" onClick={() => A.escAct(e.id, "dispute")}>{T("Abrir disputa", "Open dispute", "开立争议")}</Btn>}
        {e.status === "dispute" && <Btn disabled={!canE || pend} onClick={() => A.escAct(e.id, "refund")}>{T("Devolver ao comprador (4 olhos)", "Refund buyer (4-eyes)", "退还买方（四眼）")}</Btn>}
        {e.status !== "done" && <Btn v="primary" disabled={!canE || pend} onClick={() => A.escAct(e.id, "release")}>{pend ? T("Liberação pendente", "Release pending", "放款待批") : T("Enviar liberação para aprovação", "Submit release for approval", "提交放款审批")}</Btn>}
      </div>
      {e.rel && <p className="mt-2 text-[12.5px] text-ink3">{(e.rel.side === "buyer" ? T("Devolvido ao comprador", "Refunded to buyer", "已退还买方") : T("Liberado ao fornecedor", "Released to supplier", "已放款给供应商")) + " · " + opName(e.rel.by) + (e.rel.ok && e.rel.ok !== e.rel.by ? " + " + opName(e.rel.ok) : "")}</p>}
      {e.ev && <p className="mt-2 text-[12.5px] text-ink3"><Paperclip className="mr-1 inline h-3.5 w-3.5" />{e.ev.name} · {when(e.ev.at)}</p>}
    </Panel>
  );
}

function NewOrder() {
  const { S } = useApp();
  const ver = S.sups.filter((s) => s.st === "verified" && s.country === "CN");
  const [sid, setSid] = React.useState(ver[0]?.id || ""), [ccy, setCcy] = React.useState<"USD" | "CNY">("USD"), [amt, setAmt] = React.useState(15000), [cond, setCond] = React.useState<"insp" | "bl">("insp"), [cust, setCust] = React.useState("shz");
  return (
    <Panel className="mt-4">
      <div className="mb-3 flex items-center gap-2 text-[15px] font-bold">{T("Nova ordem protegida", "New protected order", "新建保障订单")} <Demo /></div>
      {!S.flags.escrow ? <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-[13.5px] text-ink2">{T("A Fase 2 está fechada. Ligue a chave de escrow em Sistema para criar ordens.", "Phase 2 is closed. Switch escrow on in System settings to create orders.", "阶段二尚未开放。请在系统设置中打开托管开关。")}</p><Btn sm onClick={() => go({ page: "console", mod: "sys", tab: "flags" })}>{T("Abrir chaves de recurso", "Open feature switches", "打开功能开关")}<ArrowRight className="h-3.5 w-3.5" /></Btn></div>
        : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.6fr_0.8fr_1.2fr_auto] lg:items-end">
          <Field label={T("Comprador", "Buyer", "买方")}><Select value={cust} onChange={(e) => setCust(e.target.value)}>{S.custs.filter((c) => c.st === "active").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          <Field label={T("Fornecedor", "Supplier", "供应商")}><Select value={sid} onChange={(e) => setSid(e.target.value)}>{ver.map((s) => <option key={s.id} value={s.id}>{s.id} · {supName(s)}</option>)}</Select></Field>
          <Field label={T("Moeda", "Currency", "币种")}><Select value={ccy} onChange={(e) => setCcy(e.target.value as "USD" | "CNY")}><option>USD</option><option>CNY</option></Select></Field>
          <Field label={T("Valor", "Amount", "金额")}><input type="number" min={1} className="h-10 w-full rounded-lg border border-line2 bg-panel px-3 text-right text-[16px] tabular-nums sm:text-sm" value={amt} onChange={(e) => setAmt(+e.target.value)} /></Field>
          <Field label={T("Condição", "Condition", "条件")}><Select value={cond} onChange={(e) => setCond(e.target.value as "insp" | "bl")}><option value="insp">{TA(COND.insp)}</option><option value="bl">{TA(COND.bl)}</option></Select></Field>
          <Btn v="primary" onClick={() => A.escNew(cust, sid, ccy, amt, cond)}>{T("Criar e travar", "Create and lock", "创建并锁定")}</Btn>
        </div>}
    </Panel>
  );
}

const Steps = ({ items }: { items: [string, "done" | "now" | "todo", string?][] }) => <ul className="flex flex-col gap-3 rounded-2xl bg-sunk p-3.5">{items.map(([l, st, d], i) => <li key={i} className="flex items-start gap-2.5 text-[13px]">{st === "done" ? <span className="grid h-5 w-5 flex-none place-items-center rounded-full border-2 border-ok-fill text-ok"><Check className="h-3 w-3" strokeWidth={3} /></span> : st === "now" ? <Clock3 className="h-5 w-5 flex-none text-warn" /> : <span className="h-5 w-5 flex-none rounded-full border-2 border-line2" />}<span className={cn("flex-1 leading-snug", st === "todo" && "text-ink3")}>{l}</span>{d && <span className="mono text-[11.5px] text-ink3">{d}</span>}</li>)}</ul>;
function EscIntro() {
  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      <ArrowLeft className="h-5 w-5 text-ink2" />
      <div><h3 className="text-[22px] font-bold">{T("Escrow", "Escrow", "担保交易")}</h3><span className="mt-1 inline-block rounded-md bg-info-soft px-2 py-0.5 text-[11.5px] font-medium text-info">{T("Fase 2 · em breve", "Phase 2 · coming soon", "第二阶段 · 即将推出")}</span></div>
      <b className="text-[15px]">{T("Primeiro as condições, depois o pagamento", "Agree conditions first, then pay", "先约定条件，再付款")}</b>
      <p className="text-[13px] leading-relaxed text-ink2">{T("O comprador trava os fundos, o vendedor vê que o dinheiro está lá; a liberação segue a prova combinada.", "The buyer locks the funds, the seller sees the money is there; release follows the agreed proof.", "买方锁定资金，卖方看到资金已到位；按约定凭证放款。")}</p>
      <div className="rounded-2xl bg-brand-soft p-3.5"><div className="flex items-center justify-between text-[12.5px] text-ink2"><span>{T("Pedido PO-2026-121", "Order PO-2026-121", "订单 PO-2026-121")}</span><Chip tone="warn" icon={false}>{T("fundos travados", "funds locked", "资金已锁定")}</Chip></div><div className="fig text-[24px] font-bold">USD 10,000.00</div><div className="text-[11.5px] text-ink3">{T("Condição: laudo de inspeção", "Condition: inspection report", "放款条件：验货报告")}</div></div>
      <Steps items={[[T("Combinar termos: pedido, prazo e prova", "Agree terms: order, deadline and proof", "约定条款：订单、期限与凭证"), "done"], [T("Depositar e travar os fundos", "Deposit and lock the funds", "存入并锁定资金"), "done"], [T("Checar o marco (inspeção ou outra prova)", "Check the milestone (inspection or other proof)", "核验里程碑（验货或其他凭证）"), "now"], [T("Liberar ao fornecedor, ou devolver pelos termos de disputa", "Release to the supplier, or refund under dispute terms", "放款给供应商，或按争议条款退回"), "todo"]]} />
      <div className="flex gap-2 rounded-xl bg-info-soft p-3 text-[12px] leading-snug text-info"><Info className="h-4 w-4 flex-none" />{T("Custodiante, regras de liberação e disputa em definição com parceiros.", "Custodian, release rules and dispute handling are being confirmed with partners.", "托管机构、放款规则与争议处理正与合作方确认。")}</div>
      <Btn className="mt-auto h-12 rounded-xl" onClick={A.escInterest}><Bell className="h-4 w-4" />{T("Quero ser avisado quando abrir", "Interested, notify me", "有兴趣，开通时通知我")}</Btn>
    </div>
  );
}
function EscOrder() {
  const { S } = useApp();
  const e = S.escrows.find((x) => x.cust === "shz" && x.sid === "S-001") || S.escrows[0], s = supBy(e.sid);
  if (!S.flags.escrow) return <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center"><Lock className="h-8 w-8 text-ink3" /><p className="text-[13.5px] text-ink2">{T("Com a chave de escrow desligada o app mostra só a apresentação.", "With the escrow switch off, the app only shows the intro.", "托管开关关闭时，应用仅显示介绍页。")}</p><Btn sm onClick={() => go({ page: "console", mod: "sys", tab: "flags" })}>{T("Ligar em Sistema", "Turn on in System", "在系统设置中开启")}</Btn></div>;
  const done = e.status === "done";
  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      <ArrowLeft className="h-5 w-5 text-ink2" />
      <h3 className="text-[22px] font-bold">{T("Ordem protegida", "Protected order", "担保订单")}</h3>
      <div className="rounded-2xl bg-brand-soft p-3.5"><div className="flex items-center justify-between gap-2 text-[12px] text-ink2"><span className="truncate">{e.id} · <span lang="zh-CN">{s?.zh || s?.en}</span></span><Chip tone={done ? "ok" : "warn"} icon={false}>{done ? T("liberado", "released", "已放款") : T("fundos travados", "funds locked", "资金已锁定")}</Chip></div><div className="fig text-[24px] font-bold">{money(e.amt, e.ccy)}</div><div className="text-[11.5px] text-ink3">{T("Prazo ", "Deadline ", "截止 ") + isoDay(e.due) + " · " + TA(COND[e.cond])}</div></div>
      <Steps items={[[T("Termos combinados", "Terms agreed", "约定条款"), "done", isoDay(e.at).slice(5)], [T("Fundos depositados e travados", "Funds deposited and locked", "存入并锁定资金"), "done", isoDay(e.at).slice(5)], [e.ev ? T("Fornecedor enviou o laudo, aguarda sua confirmação", "Supplier uploaded the report, awaiting your confirmation", "供应商已上传验货报告，待您确认") : T("Aguardando a prova do fornecedor", "Waiting for the supplier's proof", "等待供应商凭证"), done ? "done" : "now", e.ev ? isoDay(e.ev.at).slice(5) : ""], [T("Liberar ao fornecedor", "Release to the supplier", "放款给供应商"), done ? "done" : "todo"]]} />
      {e.ev && <div className="flex items-center gap-2 rounded-xl bg-sunk px-3 py-2.5 text-[12.5px]"><Paperclip className="h-4 w-4 text-ink3" /><span className="min-w-0 flex-1"><b className="block truncate">{e.ev.name}</b><span className="text-ink3">{e.ev.by} · {isoDay(e.ev.at).slice(5)}</span></span><FileText className="h-4 w-4 text-ink3" /></div>}
      {!done && <div className="rounded-xl bg-warn-soft p-3 text-[12px] leading-snug text-warn">{T("A liberação é imediata e não pode ser desfeita. Se discordar, abra disputa antes do prazo.", "Release happens immediately and cannot be undone. If you disagree, raise a dispute before the deadline.", "确认后将立即放款且无法撤回。如有异议，请在截止日前发起争议。")}</div>}
      <div className="mt-auto flex flex-col gap-2">{done ? <Msg tone="ok">{T("Liberado ao fornecedor.", "Released to the supplier.", "已放款给供应商。")}</Msg> : <><Btn v="brand" className="h-12 rounded-xl" disabled={!e.ev || e.status === "dispute"} onClick={() => A.escAct(e.id, "confirm")}>{T("Confirmar e liberar ", "Confirm and release ", "确认并放款 ") + money(e.amt, e.ccy)}</Btn><Btn className="h-11 rounded-xl" disabled={e.status === "dispute"} onClick={() => A.escAct(e.id, "dispute")}>{e.status === "dispute" ? T("Disputa aberta", "Dispute raised", "已发起争议") : T("Abrir disputa", "Raise dispute", "发起争议")}</Btn></>}</div>
    </div>
  );
}
function FinScreen() {
  return (
    <div className="flex flex-1 flex-col gap-3 p-4">
      <div className="flex items-center gap-2"><Logo className="h-7 w-7 text-[14px]" /><b className="font-display">NexaPay</b></div>
      <div><h3 className="text-[22px] font-bold">{T("Financiamento", "Trade finance", "贸易融资")}</h3><span className="mt-1 inline-block rounded-md bg-sunk px-2 py-0.5 text-[11.5px] font-medium text-ink2">{T("Fase 3 · planejado", "Phase 3 · planned", "第三阶段 · 规划中")}</span></div>
      <b className="text-[15px]">{T("Financiamento que acompanha seu comércio", "Financing that follows your trade", "融资跟随您的贸易往来")}</b>
      <p className="text-[13px] leading-relaxed text-ink2">{T("Com base em compras e pagamentos verificados, aprovado separadamente com credores parceiros.", "Based on verified purchase and payment records, approved separately with partner lenders.", "基于已核验的采购与付款记录，与合作放款机构分别审批。")}</p>
      {([[FileText, ["Crédito comercial", "Trade credit", "贸易信贷"], ["Pague agora, quite no prazo combinado", "Pay now, repay on agreed terms", "现在付款，按约定账期还款"]], [Paperclip, ["Antecipação de faturas", "Invoice financing", "发票融资"], ["Receba antes com recebíveis elegíveis", "Get paid early on eligible receivables", "以合格应收账款提前回款"]], [RefreshCw, ["Fluxo de caixa", "Cash-flow financing", "现金流融资"], ["Plano de pagamento pelo fluxo de caixa", "Repayment plan based on cash flow", "按经营现金流制定还款计划"]]] as [React.ComponentType<{ className?: string }>, [string, string, string], [string, string, string]][]).map(([Ic, t, s], i) => <div key={i} className="flex items-start gap-3 rounded-2xl bg-sunk p-3"><Ic className="mt-0.5 h-5 w-5 text-ink2" /><div><b className="block text-[14px]">{TA(t)}</b><span className="text-[12px] text-ink2">{TA(s)}</span></div></div>)}
      <div className="flex gap-2 rounded-xl bg-warn-soft p-3 text-[12px] leading-snug text-warn"><Info className="h-4 w-4 flex-none" />{T("O crédito exige aprovação própria, nos termos do credor parceiro.", "Credit requires separate approval, subject to the partner lender's terms.", "授信需另行审批，以合作放款机构的条件为准。")}</div>
      <Btn className="mt-auto h-12 rounded-xl">{T("Saiba mais", "Learn more", "了解更多")}</Btn>
    </div>
  );
}

/** Escrow board from the original panel: one column per state, with the next action on each card. */
function EscBoard({filter}:{filter:"all"|Escrow["status"]}) {
  const { S } = useApp();
  const canE = can("esc");
  const cols: [Escrow["status"], string, string][] = [
    ["locked", T("Travadas", "Locked", "锁定中"), "var(--s1)"], ["await", T("Aguardam liberação", "Awaiting release", "待放款"), "var(--s4)"],
    ["dispute", T("Em disputa", "In dispute", "争议中"), "var(--s8)"], ["done", T("Concluídas", "Completed", "已完成"), "var(--s3)"],
  ];
  return (
    <div className="scroll-x no-sb -mx-1 mb-5 px-1">
      <div className={filter==="all" ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-4" : "grid gap-3"}>
        {cols.filter(([key])=>filter==="all" || key===filter).map(([st, l, c]) => { const es = S.escrows.filter((e) => e.status === st); return (
          <div key={st} className="flex flex-col gap-2 rounded-xl bg-sunk p-2.5">
            <div className="flex items-center justify-between px-1 pt-0.5"><span className="flex items-center gap-1.5 text-[12.5px] font-semibold"><i className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{l}</span><b className="fig text-[14px]">{es.length}</b></div>
            {es.map((e) => { const pend = S.approvals.some((a) => a.kind === "esc" && a.ref === e.id && a.st === "pending"); return (
              <div key={e.id} className="rounded-lg border border-line bg-panel p-2.5 shadow-[inset_3px_0_0_var(--line2)]" style={{ boxShadow: "inset 3px 0 0 " + c }}>
                <button type="button" onClick={() => pickAndShow(() => setSel("esc", e.id), "esc-detail")} className="block w-full text-left">
                  <div className="flex flex-wrap items-baseline justify-between gap-2"><b className="mono text-[12.5px]">{e.id}</b><b className="fig text-[13.5px]">{money(e.amt, e.ccy)}</b></div>
                  <div className="mt-0.5 truncate text-[12px] text-ink2">{custName(e.cust)} → {e.sid}</div>
                  <div className="mt-1 text-[11.5px] text-ink3">{T("Condição: ", "Condition: ", "条件：") + TA(COND[e.cond])}</div>
                  {st !== "done" && <div className="text-[11.5px] text-ink3">{T("Prazo: ", "Deadline: ", "截止：") + isoDay(e.due)}</div>}
                </button>
                <div className="mt-2 flex flex-wrap gap-1">
                  {st === "locked" && <Btn sm v="quiet" className="h-7 px-2 text-[12px]" onClick={() => A.escAct(e.id, "proof")}>{T("Vendedor envia prova", "Seller uploads proof", "卖方上传凭证")}</Btn>}
                  {st === "await" && <><Btn sm v="quiet" className="h-7 px-2 text-[12px]" onClick={() => A.escAct(e.id, "confirm")}>{T("Comprador confirma", "Buyer confirms", "买方确认")}</Btn><Btn sm v="quiet" className="h-7 px-2 text-[12px]" onClick={() => A.escAct(e.id, "dispute")}>{T("Comprador contesta", "Buyer disputes", "买方争议")}</Btn></>}
                  {st === "dispute" && <><Btn sm v="quiet" className="h-7 px-2 text-[12px]" disabled={!canE || pend} onClick={() => A.escAct(e.id, "release")}>{T("Operações: pagar fornecedor", "Operations: pay supplier", "运营：付给供应商")}</Btn><Btn sm v="quiet" className="h-7 px-2 text-[12px]" disabled={!canE || pend} onClick={() => A.escAct(e.id, "refund")}>{T("Operações: devolver", "Operations: refund buyer", "运营：退还买方")}</Btn></>}
                  {st === "done" && <span className="text-[11.5px] text-ink3">{e.rel ? (e.rel.side === "buyer" ? T("Devolvido ao comprador", "Refunded to buyer", "已退还买方") : T("Pago ao fornecedor", "Paid to the supplier", "已付给供应商")) + " · " + opName(e.rel.by) + (e.rel.ok && e.rel.ok !== e.rel.by ? " + " + opName(e.rel.ok) : "") : T("Pago ao fornecedor", "Paid to the supplier", "已付给供应商")}</span>}
                  {pend && <Chip tone="warn">{T("aguarda 2ª pessoa", "awaiting 2nd person", "待第二人")}</Chip>}
                </div>
              </div>); })}
            {!es.length && <p className="px-1 py-3 text-center text-[12px] text-ink3">—</p>}
          </div>); })}
      </div>
    </div>
  );
}

/** Roadmap table from the original panel. */
function Roadmap() {
  const rows: [string, [string, string, string], [string, string, string], [string, string, string], "ok" | "warn" | "mute", string][] = [
    ["1", ["Pagar", "Pay", "支付"], ["Conta nomeada em USD, aporte por Pix e câmbio, pagamentos em USD e CNY", "USD named account, Pix funding and FX, USD and CNY payouts", "USD 实名账户、Pix 入金与换汇、USD 和 CNY 付款"], ["Foco de hoje, mostrado com o console", "Today's focus, shown with the console", "今日重点，配合控制台展示"], "ok", "var(--s1)"],
    ["2", ["Proteger", "Protect", "保障"], ["Fundos em custódia, liberação por condições, tratamento de disputas", "Funds held in custody, release on conditions, dispute handling", "资金托管、按条件放款、争议处理"], ["Modelo sendo fechado com parceiros", "Model being finalised with partners", "模式正与合作方敲定"], "warn", "var(--s4)"],
    ["3", ["Financiar", "Finance", "融资"], ["Com base no histórico comercial, com credores parceiros, crédito para importadores", "Built on trade records, with partner lenders, credit for importers", "基于交易记录，联合合作放款机构，为进口商提供信贷"], ["Planejado", "Planned", "规划中"], "mute", "var(--s7)"],
  ];
  return (
    <section id="s-roadmap">
      <SecHead listen="ph-roadmap" title={T("Roteiro", "Roadmap", "路线图")} note={T("Três fases", "Three phases", "三个阶段")} />
      <Table><thead><tr><th>{T("Fase", "Phase", "阶段")}</th><th>{T("Nome", "Name", "名称")}</th><th>{T("Conteúdo", "Contents", "内容")}</th><th>{T("Status no vídeo", "Status in the video", "视频中的状态")}</th></tr></thead>
        <tbody>{rows.map(([n, nm, c, st, tone, col]) => <tr key={n}><td><span className="fig grid h-7 w-7 place-items-center rounded-full text-[13px] font-bold text-white" style={{ background: col }}>{n}</span></td><td><b>{TA(nm)}</b></td><td className="min-w-[240px] text-ink2">{TA(c)}</td><td><Chip tone={tone}>{TA(st)}</Chip></td></tr>)}</tbody></Table>
      <p className="mt-2 text-[12px] text-ink3">{T("Fonte: o vídeo da proposta (7 min 47 s), apresentado por Pedro Magalhães. As telas do app e do console no vídeo estão em chinês; este resumo segue a narração e as legendas em inglês.", "Source: the proposal video (7 min 47 s), presented by Pedro Magalhães. App and console screens in the video are in Chinese; this summary follows the English narration and captions.", "来源：提案视频（7 分 47 秒），由 Pedro Magalhães 讲解。视频中的应用与控制台界面为中文；本摘要依据英文旁白与字幕。")}</p>
    </section>
  );
}
