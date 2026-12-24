import React from "react";
import { ArrowRight, Check, Fingerprint, KeyRound, QrCode, RotateCcw, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, money, num, pct, when, type L3 } from "@/lib/i18n";
import { go, subOf, toast, useApp } from "@/lib/store";
import { UW_MODS } from "@/lib/menus";
import { record } from "@/lib/audit";
import { useData, useUpdates, type UpdSpec } from "@/lib/claudeUpdate";
import {
  SIM_CO, SUP, UOPS, UPERMS, UW_BASE, actions, can, commitU, excOpen, excResolve, getU, inFlight, kybDecide, kybOpen, limitCheck, log, nextId, opName, payAdvance, payoutCost,
  quoteFund, quotePay, recon, ref, resetU, revPool, roleOf, simCase, today, useU, walletLedger, walletRows, type OpK, type PSt, type Pay, type UPerm, type UwBase,
} from "@/lib/usdt";
import { UpdateAll, UpdateBar } from "./ClaudeUpdate";
import { SubNav } from "./SubNav";
import { PageHead } from "./Overview";
import { Btn, Chip, Empty, Input, KV, Msg, NumIn, Panel, Pills, SecHead, Select, Stat, Table, Toggle } from "./ui";

// ========== reference modules and their Claude briefs ==========
const L3R = "Text fields are [pt, en, zh]: rewrite all three languages (Brazilian Portuguese, English, Simplified Chinese).";
const rateCheck = (s: string[], v: unknown) => {
  const k = s[s.length - 1], n = typeof v === "number" ? v : NaN;
  if (k === "usdBrl" && !(n > 3 && n < 9)) return "USD/BRL out of range";
  if (k === "usdCny" && !(n > 5 && n < 9)) return "USD/CNY out of range";
  if (k === "iofPct" && !(n >= 0 && n <= 10)) return "IOF out of range";
  if (k === "asOf" && !(typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v))) return "asOf must be YYYY-MM-DD";
  return null;
};
export const UW_SPECS: Record<keyof UwBase, UpdSpec> = {
  context: { id: "uw-context", title: "USDT Wallet overview: market context cards", base: UW_BASE.context, brief: "Latest Pix figures (transactions and value for the most recent full year), NexaPay's Argentina model with Vita, and the way Brazilian importers pay Chinese suppliers today.", rules: L3R + " Keep six cards; update numbers only with a source." },
  rates: { id: "uw-rates", title: "Rates and fees used by every quote", base: UW_BASE.rates, check: rateCheck, maxSearch: 6, brief: "Current USD/BRL and USD/CNY mid-market rates (with the time), the IOF tax rate that applies to FX for import payments by Brazilian companies, and OwlTing's fees for USD off-ramp and payouts into China.", rules: "usdBrl and usdCny are units of BRL or CNY per 1 USD, at most 4 decimals; set asOf to the rates' date (YYYY-MM-DD). iofPct is a percent. bps are basis points and fixUsd a fixed fee: change partner fees only with a source. note is [pt, en, zh]." },
  rails: { id: "uw-rails", title: "Payout rails: OwlTing USD, NexaPay China rail, OwlTing China", base: UW_BASE.rails, brief: "OwlTing / OwlPay Harbor payout coverage and requirements for USD and China; documents Chinese banks ask for when receiving CNY trade payments from abroad.", rules: L3R },
  rules: { id: "uw-rules", title: "Central Bank of Brazil limits for the route", base: UW_BASE.rules, maxSearch: 6, brief: "BCB Resolution 521 limit for stablecoin payments (US$100,000 per payment), BCB 519, 520 and 589 counterparties (a pending request is not an authorisation), BCB 561 (eFX) and BCB 575: current status and changes.", rules: "capUsd is a number in US dollars. cap and items[].t are [pt, en, zh]: rewrite all three. Keep k codes." },
  kyb: { id: "uw-kyb", title: "KYB documents and checks for merchants", base: UW_BASE.kyb, brief: "KYB documents and checks Brazilian payment institutions and virtual asset providers must run on corporate clients under current Central Bank and COAF rules.", rules: L3R + " Keep the list short (at most 6 items each)." },
  comp: { id: "uw-comp", title: "Compliance duties for the USDT wallet", base: UW_BASE.comp, brief: "Brazilian reporting and anti-money-laundering duties for a business wallet doing stablecoin FX: Central Bank reporting, COAF, travel rule, sanctions screening, custody.", rules: L3R },
  conns: { id: "uw-conns", title: "Providers and connectors", base: UW_BASE.conns, brief: "Status of GOWD (BRL accounts, Pix), OwlTing (OwlPay Harbor), Banco BS2's FX desk, and whether NexaPay has chosen an FX API provider; OwlTing's fees.", rules: "n is [pt, en, zh]. st is up, manual or planned. Never change ms (demo latency)." },
  roadmap: { id: "uw-roadmap", title: "Phases 2 and 3: escrow and trade finance", base: UW_BASE.roadmap, brief: "Licensed escrow options in Brazil for B2B trade payments and trade-finance options with partner lenders for importers. Change a phase status only on a sourced NexaPay announcement.", rules: L3R + " tone is ok, warn or mute." },
};

// ========== helpers ==========
const fmt = (n: number, c: string) => (c === "USDT" ? num(n, 2) + " USDT" : money(n, c));
const STL: Record<PSt, [L3, "" | "ok" | "warn" | "bad" | "info" | "mute"]> = {
  processing: [["Em processamento", "Processing", "处理中"], "info"], review: [["Em revisão", "Under review", "审核中"], "warn"], docs: [["Documentos necessários", "Documents needed", "需补充单据"], "warn"],
  timeout: [["Tempo esgotado", "Timed out", "超时"], "bad"], completed: [["Concluído", "Completed", "已完成"], "ok"], returned: [["Devolvido", "Returned", "已退回"], "bad"], refunded: [["Estornado", "Refunded", "已退款"], "mute"],
};
const PSt_ = ({ s }: { s: string }) => { const x = STL[s as PSt]; return x ? <Chip tone={x[1]}>{TA(x[0])}</Chip> : <Chip>{s}</Chip>; };
const STAGES: L3[] = [["Cotação travada", "Quote locked", "报价已锁定"], ["USDT debitado", "USDT debited", "USDT 已扣款"], ["Enviado ao provedor", "Sent to provider", "已发送至服务商"], ["Repasse concluído", "Payout completed", "付款完成"]];
const riskTone = (r: string) => (r === "high" ? "bad" : r === "medium" ? "warn" : "ok") as "bad" | "warn" | "ok";
const riskL = (r: string) => (r === "high" ? T("alto", "high", "高") : r === "medium" ? T("médio", "medium", "中") : T("baixo", "low", "低"));
const KST: Record<string, [L3, "" | "ok" | "warn" | "bad" | "info"]> = { pending: [["Na fila", "In queue", "排队中"], ""], second: [["Aguarda 2º revisor", "Awaiting 2nd reviewer", "待第二审核人"], "warn"], info: [["Informação pedida", "Info requested", "已要求补充"], "info"], approved: [["Aprovado", "Approved", "已批准"], "ok"], rejected: [["Rejeitado", "Rejected", "已拒绝"], "bad"] };
const need = (p: UPerm) => { if (can(p)) return true; toast(T("Seu papel (", "Your role (", "您的角色（") + roleOf(getU().op) + T(") não tem a permissão “", ") lacks the “", "）没有“") + TA(UPERMS[p].l as unknown as L3) + T("”. Troque de operador no topo da página.", "” permission. Switch operator at the top of the page.", "”权限。请在页面顶部切换操作员。"), true); return false; };
const goTab = (k: string) => go({ page: "usdt", tab: k });
const ModHead = ({ title, note, spec }: { title: string; note?: React.ReactNode; spec?: UpdSpec }) => (<><SecHead className="mt-0" title={title} note={note} listen={"uw-" + subOf("usdt")} />{spec && <UpdateBar spec={spec} className="mb-5" />}</>);

export default function UsdtWallet() {
  useApp(); useUpdates(); const S = useU();
  const mod = subOf("usdt");
  return (
    <>
      <PageHead
        title={T("Carteira USDT · Brasil", "USDT Wallet · Brazil", "USDT 钱包 · 巴西")}
        sub={T("O novo fluxo: Pix → conta em BRL na GOWD → BRL para USDT → um saldo em USDT por lojista → repasse em USD (OwlTing) ou CNY (trilho China). Dados de operação de demonstração; cotações, regras e provedores se atualizam com o Claude.", "The new flow: Pix → BRL account at GOWD → BRL to USDT → one USDT balance per merchant → payout in USD (OwlTing) or CNY (China rail). Demo operating data; rates, rules and providers update with Claude.", "新流程：Pix → GOWD 的 BRL 账户 → BRL 换 USDT → 每个商户一个 USDT 余额 → 以 USD（OwlTing）或 CNY（中国通道）付款。运营数据为演示；汇率、规则和服务商可用 Claude 更新。")}
        listen="p-usdt"
        right={<div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-[12.5px] text-ink2">{T("Operando como", "Acting as", "当前身份")}
            <Select value={S.op} onChange={(e) => { S.op = e.target.value as OpK; commitU(); }} className="h-9 w-auto">{UOPS.map((o) => <option key={o.id} value={o.id}>{o.id} · {TA(o.role)}</option>)}</Select></label>
          <UpdateAll specs={Object.values(UW_SPECS)} label={T("Atualizar dados de referência", "Update reference data", "更新参考数据")} />
        </div>}
      />
      <SubNav page="usdt" items={UW_MODS} />
      {mod === "overview" && <Overview />}
      {mod === "pay" && <PaySim />}
      {mod === "kyb" && <KybMod />}
      {mod === "payments" && <Payments />}
      {mod === "exc" && <Exceptions />}
      {mod === "fx" && <Fx />}
      {mod === "limits" && <Limits />}
      {mod === "funds" && <Funds />}
      {mod === "comp" && <Comp />}
      {mod === "pool" && <Pool />}
      {mod === "sys" && <Sys />}
      {mod === "phases" && <Phases />}
      <div className="mt-10 flex justify-end"><Btn sm v="ghost" onClick={() => { resetU(); toast(T("Dados de demonstração restaurados.", "Demo data reset.", "演示数据已重置。")); }}><RotateCcw className="h-3.5 w-3.5" />{T("Restaurar dados de demonstração", "Reset demo data", "重置演示数据")}</Btn></div>
    </>
  );
}

// ----- Overview -----
function Overview() {
  const ctx = useData(UW_SPECS.context.id, UW_BASE.context); const n = today(); const acts = actions();
  const node = (t: string, d: string, hi?: boolean) => <div className={cn("min-w-[130px] flex-1 rounded-xl border bg-panel p-3", hi ? "border-[var(--brand)] ring-2 ring-brand-soft" : "border-line")}><b className="block text-[13.5px]">{t}</b><span className="text-[12px] text-ink3">{d}</span></div>;
  const arrow = (t: string) => <div className="flex flex-none flex-col items-center justify-center px-1 text-[11px] font-semibold text-ink3"><ArrowRight className="h-4 w-4" />{t}</div>;
  return (
    <>
      <ModHead title={T("Itens que pedem ação", "Items needing action", "待处理事项")} note={T("Em ordem de prioridade. Cada atalho abre o módulo certo.", "In priority order. Each shortcut opens the right module.", "按优先级排序。每个快捷入口打开对应模块。")} />
      <Panel pad={false}><ul className="divide-y divide-line">{acts.slice(0, 7).map((a, i) => (
        <li key={i}><button type="button" onClick={() => goTab(a.go)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-sunk/60"><span className={cn("h-2 w-2 flex-none rounded-full", a.pri === 1 ? "bg-hot-fill" : a.pri === 2 ? "bg-warn-fill" : "bg-line2")} /><span className="min-w-0 flex-1"><b className="block truncate text-[13.5px]">{a.t}</b><span className="block truncate text-[12px] text-ink3">{a.d}</span></span><ArrowRight className="h-4 w-4 flex-none text-ink3" /></button></li>))}
        {!acts.length && <Empty>{T("Nada pendente.", "Nothing pending.", "没有待办。")}</Empty>}</ul></Panel>
      <SecHead title={T("Números de hoje", "Today's numbers", "今日数据")} note={T("Dados de demonstração, ligados ao console e ao simulador.", "Demo data, linked to the console and the simulator.", "演示数据，与控制台和模拟器联动。")} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat l={T("Entradas Pix hoje", "Pix inflows today", "今日 Pix 入账")} v={fmt(n.brl, "BRL")} onClick={() => goTab("funds")} />
        <Stat l={T("Repasses USD hoje", "USD payouts today", "今日 USD 付款")} v={fmt(n.usd, "USD")} onClick={() => goTab("payments")} />
        <Stat l={T("Repasses CNY hoje", "CNY payouts today", "今日 CNY 付款")} v={fmt(n.cny, "CNY")} onClick={() => goTab("payments")} />
        <Stat l={T("Saldo na carteira USDT", "USDT wallet balance", "USDT 钱包余额")} v={fmt(n.wallet, "USDT")} sub={T("Soma dos saldos por lojista", "Sum of merchant balances", "各商户余额合计")} tone="brand" onClick={() => goTab("funds")} />
        <Stat l={T("KYB em aberto", "Open KYB", "待审 KYB")} v={n.kyb} onClick={() => goTab("kyb")} />
        <Stat l={T("Pagamentos em trânsito", "Payments in flight", "在途付款")} v={n.flight} onClick={() => goTab("payments")} />
        <Stat l={T("Exceções abertas", "Open exceptions", "未结异常")} v={excOpen().length} tone={excOpen().length ? "hot" : undefined} onClick={() => goTab("exc")} />
        <Stat l={T("Diferenças de conciliação", "Reconciliation differences", "对账差异")} v={n.diffs} onClick={() => goTab("funds")} />
      </div>
      <SecHead title={T("Em um minuto", "In one minute", "一分钟了解")} />
      <UpdateBar spec={UW_SPECS.context} className="mb-4" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{ctx.cards.map((c, i) => <Panel key={i} className="!p-4"><b className="text-[12px] font-semibold uppercase tracking-wide text-ink3">{TA(c.k)}</b><p className="mt-1 text-[13.5px] leading-snug">{TA(c.t)}</p></Panel>)}</div>
      <SecHead title={T("Quem participa", "Who is involved", "参与方")} />
      <Panel>
        <div className="scroll-x flex items-stretch gap-1 pb-1">
          {node(T("Lojista", "Merchant", "商户"), T("Aporta, converte e paga no app", "Funds, converts, pays in the app", "在应用内充值、换汇、付款"))}{arrow("Pix (BRL)")}
          {node("GOWD", T("Conta em BRL no nome da empresa", "BRL account in the company's name", "企业同名 BRL 账户"))}{arrow("BRL → USDT")}
          {node(T("Carteira USDT NexaPay", "NexaPay USDT wallet", "NexaPay USDT 钱包"), T("Um saldo por lojista", "One balance per merchant", "每个商户一个余额"), true)}{arrow(T("repasse", "payout", "付款"))}
          {node("OwlTing · " + T("trilho China", "China rail", "中国通道"), T("USD pela OwlTing, CNY pelo trilho", "USD via OwlTing, CNY via the rail", "USD 经 OwlTing，CNY 经中国通道"))}{arrow("USD · CNY")}
          {node(T("Fornecedor na China", "Supplier in China", "中国供应商"), T("Acompanha pedidos pelo Seller ID", "Tracks orders by Seller ID", "通过 Seller ID 跟踪订单"))}
        </div>
        <p className="mt-3 text-[13px] text-ink2">{T("O câmbio BRL → USDT ainda é manual no Banco BS2: veja o FX Intel para o provedor com API. O time da NexaPay supervisiona todas as partes pelo console.", "BRL → USDT is still done by hand at Banco BS2: see FX Intel for the API provider. The NexaPay team oversees every party from the console.", "BRL → USDT 目前仍在 Banco BS2 人工处理：API 服务商见“外汇情报”。NexaPay 团队通过控制台监督各方。")} <button type="button" className="font-semibold underline underline-offset-2" onClick={() => go({ page: "fxintel", tab: "summary" })}>FX Intel →</button></p>
      </Panel>
    </>
  );
}

// ----- Phase 1 · Pay: the merchant journey and an app simulator -----
const BSTEPS: [L3, L3][] = [
  [["Verificar empresa (KYB)", "Verify business (KYB)", "企业验证（KYB）"], ["CNPJ, sócios, pagador autorizado e documentos", "CNPJ, owners, authorised payer and documents", "CNPJ、股东、授权付款人和文件"]],
  [["Conta e carteira", "Account and wallet", "账户与钱包"], ["BRL na GOWD, saldo em USDT", "BRL at GOWD, USDT balance", "GOWD 的 BRL 账户，USDT 余额"]],
  [["Aportar por Pix", "Fund by Pix", "通过 Pix 充值"], ["BRL entra, cotação travada, vira USDT", "BRL in, locked quote, becomes USDT", "BRL 入账、锁定报价、换成 USDT"]],
  [["Ver saldos", "See balances", "查看余额"], ["BRL, USDT e CNY separados", "BRL, USDT, CNY apart", "BRL、USDT、CNY 分开显示"]],
  [["Adicionar fornecedor", "Add supplier", "添加供应商"], ["Seller ID, KYB visível", "Seller ID, KYB shown", "Seller ID，显示 KYB"]],
  [["Escolher moeda", "Pick currency", "选择币种"], ["Pagar em USD ou CNY", "Pay in USD or CNY", "用 USD 或 CNY 支付"]],
  [["Revisar e confirmar", "Review and confirm", "核对并确认"], ["Aprovação biométrica", "Biometric approval", "生物识别确认"]],
  [["Status e recibo", "Status and receipt", "状态与回单"], ["Status em cada etapa", "Status at every step", "每一步都有状态"]],
];
function PaySim() {
  const S = useU(); const b = S.sim; const c = simCase();
  const max = !c || c.status !== "approved" ? 1 : !b.acct ? 2 : 8;
  const set = (p: Partial<typeof b>) => { Object.assign(b, p); commitU(); };
  const step = Math.min(b.step, max);
  return (
    <>
      <ModHead title={T("Fase 1, Pagar: o fluxo do lojista", "Phase 1, Pay: the merchant workflow", "阶段一 支付：商户流程")} note={T("Oito passos, da verificação da empresa ao recibo. O envio do KYB cria um caso de verdade na fila: aprove-o em Revisão de KYB e a carteira é liberada.", "Eight steps, from business verification to receipt. Submitting KYB creates a real case in the queue: approve it in KYB review and the wallet unlocks.", "从企业验证到回单共八步。提交 KYB 会在队列中生成真实案件：在“KYB 审核”中批准后钱包即开通。")} spec={UW_SPECS.rates} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <Panel pad={false}><ol className="divide-y divide-line">{BSTEPS.map(([t, d], i) => (
          <li key={i}><button type="button" disabled={i + 1 > max} onClick={() => set({ step: i + 1 })} className={cn("flex w-full items-center gap-3 px-4 py-3 text-left disabled:opacity-45", step === i + 1 && "bg-brand-soft")}>
            <span className={cn("grid h-7 w-7 flex-none place-items-center rounded-full text-[12.5px] font-bold", i + 1 < step ? "bg-ok-fill text-white" : step === i + 1 ? "bg-brand text-brand-ink" : "bg-sunk")}>{i + 1 < step ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
            <span className="min-w-0"><b className="block text-[14px]">{TA(t)}</b><span className="text-[12.5px] text-ink3">{TA(d)}</span></span></button></li>))}</ol></Panel>
        <div className="mx-auto w-full max-w-[400px] rounded-[30px] border-[6px] border-[#111] bg-panel p-4 shadow-pop">
          <div className="mb-3 flex items-center justify-between text-[11.5px] text-ink3"><b className="text-ink">NexaPay</b><span>{SIM_CO.split(" ")[0]} · {T("passo", "step", "步骤")} {step}/8</span></div>
          <SimScreen step={step} set={set} />
          <div className="mt-4 flex justify-between gap-2 border-t border-line pt-3">
            <Btn sm v="ghost" disabled={step <= 1} onClick={() => set({ step: step - 1 })}>{T("Voltar", "Back", "返回")}</Btn>
            <Btn sm v="primary" disabled={step >= max || step >= 8} onClick={() => set({ step: step + 1 })}>{T("Continuar", "Continue", "继续")}<ArrowRight className="h-3.5 w-3.5" /></Btn>
          </div>
        </div>
      </div>
    </>
  );
}
function SimScreen({ step, set }: { step: number; set: (p: Partial<ReturnType<typeof getU>["sim"]>) => void }) {
  const S = useU(); const b = S.sim; const c = simCase(); const R = ref("rates");
  const kyb = ref("kyb");
  const [docs, setDocs] = React.useState([true, true, true]);
  if (step === 1) return (
    <div className="space-y-3">
      <h4 className="text-[16px] font-bold">{T("Verificar empresa", "Verify business", "企业验证")}</h4>
      {!c ? <>
        <Input value={b.cnpj} placeholder="12.345.678/0001-90" onChange={(e) => set({ cnpj: e.target.value })} aria-label="CNPJ" />
        <p className="text-[12.5px] text-ink3">{SIM_CO} · São Paulo/SP</p>
        {kyb.docs.map((d, i) => <label key={i} className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={docs[i] ?? false} onChange={(e) => setDocs(docs.map((x, j) => (j === i ? e.target.checked : x)))} />{TA(d)}</label>)}
        <Btn v="brand" className="w-full" disabled={!docs.every(Boolean)} onClick={() => {
          const id = nextId("k", "K"); S.kyb.unshift({ id, co: SIM_CO, cnpj: b.cnpj || "12.345.678/0001-90", risk: "low", due: Date.now() + 2 * 3600e3 * 24, status: "pending", act: ["Comércio atacadista de máquinas", "Wholesale of machinery", "机械批发"], city: "São Paulo/SP", owners: [{ n: "Sócio demo 8", p: 100, ubo: true }], payer: "Pagador autorizado demo 6", docs: [true, true, true], sanc: "clear", mine: true });
          b.caseId = id; log(["KYB enviado pelo app", "KYB submitted from the app", "已从应用提交 KYB"], id, true); commitU(); toast(T("Caso " + id + " criado na fila de KYB.", "Case " + id + " created in the KYB queue.", "已在 KYB 队列创建案件 " + id + "。"));
        }}>{T("Enviar para verificação", "Submit for verification", "提交验证")}</Btn>
      </> : <>
        <KV rows={[[T("Caso", "Case", "案件"), c.id], ["Status", <Chip key="s" tone={KST[c.status][1]}>{TA(KST[c.status][0])}</Chip>]]} />
        {c.status !== "approved" && <><Msg tone="warn">{T("Aguardando o console. Aprove o caso em Revisão de KYB.", "Waiting on the console. Approve the case in KYB review.", "等待控制台处理。请在“KYB 审核”中批准该案件。")}</Msg><Btn sm onClick={() => goTab("kyb")}>{T("Abrir Revisão de KYB", "Open KYB review", "打开 KYB 审核")}<ArrowRight className="h-3.5 w-3.5" /></Btn></>}
        {c.status === "approved" && <Msg tone="ok">{T("Empresa verificada: carteira USDT liberada.", "Business verified: USDT wallet unlocked.", "企业已验证：USDT 钱包已开通。")}</Msg>}
      </>}
    </div>
  );
  if (step === 2) return (
    <div className="space-y-3">
      <h4 className="text-[16px] font-bold">{T("Sua carteira USDT", "Your USDT wallet", "您的 USDT 钱包")}</h4>
      {!b.acct ? <Btn v="brand" className="w-full" onClick={() => { b.acct = true; log(["Carteira USDT aberta", "USDT wallet opened", "USDT 钱包已开立"], b.caseId || "", true); commitU(); }}>{T("Abrir carteira USDT", "Open USDT wallet", "开立 USDT 钱包")}</Btn>
        : <><KV rows={[[T("Titular", "Holder", "持有人"), SIM_CO], [T("Instituição", "Institution", "机构"), "NexaPay Fintech LLC · GOWD"], [T("Saldo", "Balance", "余额"), <b key="b">{fmt(b.bal.USDT, "USDT")}</b>]]} />
          <Btn sm v="quiet" onClick={() => { b.bal.USDT += 2000; b.txs.unshift({ t: Date.now(), k: ["Recebido de cliente no exterior", "Received from overseas customer", "收到海外客户款项"], ccy: "USDT", amt: 2000, st: "completed" }); commitU(); }}>{T("Simular depósito de 2.000 USDT do exterior", "Simulate a 2,000 USDT deposit from abroad", "模拟海外存入 2,000 USDT")}</Btn></>}
    </div>
  );
  if (step === 3) {
    const q = b.quote, exp = q && q.exp < Date.now();
    return (
      <div className="space-y-3">
        <h4 className="text-[16px] font-bold">{T("Aportar por Pix", "Fund by Pix", "通过 Pix 充值")}</h4>
        {!S.flags.fund && <Msg tone="bad">{T("A rota de aporte está desligada em Provedores e sistema.", "The funding route is switched off in Providers and system.", "充值通道已在“服务商与系统”中关闭。")}</Msg>}
        <div className="flex items-end gap-2"><label className="flex-1 text-[12.5px] text-ink2">BRL<NumIn value={b.fund} min={100} step={100} onCommit={(v) => set({ fund: v, quote: null })} className="w-full" /></label><Btn disabled={!S.flags.fund} onClick={() => set({ quote: quoteFund(S, b.fund) })}>{q ? T("Nova cotação", "New quote", "重新报价") : T("Travar cotação", "Lock quote", "锁定报价")}</Btn></div>
        {q && <><KV rows={[[T("Você envia", "You send", "您发送"), fmt(q.brl, "BRL")], ["IOF " + pct(R.iofPct), "− " + fmt(q.tax, "BRL")], [T("Tarifa ", "Fee ", "服务费 ") + pct(S.routes.fund.fee), "− " + fmt(q.fee, "BRL")], [T("Taxa (com spread de ", "Rate (incl. ", "汇率（含 ") + pct(S.routes.fund.spread) + T(")", " spread)", " 点差）"), "1 USDT = " + num(q.rate, 4) + " BRL"], [T("Você recebe", "You receive", "您将收到"), <b key="u">{fmt(q.usdt, "USDT")}</b>, true], [T("Validade", "Valid until", "有效期至"), exp ? T("expirada", "expired", "已过期") : when(q.exp)]]} />
          <div className="grid place-items-center rounded-xl bg-sunk py-4"><QrCode className="h-16 w-16" /><span className="mt-1 text-[11.5px] text-ink3">Pix · {T("demonstração", "demo", "演示")}</span></div>
          <Btn v="brand" className="w-full" disabled={!!exp} onClick={() => {
            const id = nextId("x", "X"); S.pix.unshift({ id, payer: SIM_CO, brl: q.brl, at: Date.now(), status: "matched" }); S.rev.push({ ref: id, ccy: "BRL", fee: q.fee, fx: q.margin, at: Date.now() });
            b.bal.USDT += q.usdt; S.partners.br.brl += q.net; S.partners.br.usdt -= q.usdt; b.txs.unshift({ t: Date.now(), k: ["Pix " + id + " convertido em USDT", "Pix " + id + " converted to USDT", "Pix " + id + " 已换成 USDT"], ccy: "USDT", amt: q.usdt, st: "completed" });
            b.quote = null; b.step = 4; log(["Entrada Pix casada e convertida", "Pix inflow matched and converted", "Pix 入账已匹配并换汇"], id, true); commitU(); record("payment", "Pix convertido em USDT", [fmt(q.brl, "BRL"), fmt(q.usdt, "USDT"), id].join(" · "));
          }}>{T("Pagar com Pix (simular)", "Pay by Pix (simulate)", "用 Pix 付款（模拟）")}</Btn></>}
      </div>
    );
  }
  if (step === 4) return (
    <div className="space-y-3">
      <h4 className="text-[16px] font-bold">{T("Saldos", "Balances", "余额")}</h4>
      <div className="grid grid-cols-3 gap-2">{[["BRL", b.bal.BRL], ["USDT", b.bal.USDT], ["CNY", 0]].map(([k, v]) => <div key={k as string} className="rounded-xl bg-sunk p-2.5"><span className="text-[11px] text-ink3">{k}</span><b className="block text-[14px] tabular-nums">{num(v as number, 2)}</b></div>)}</div>
      <ul className="max-h-48 space-y-1.5 overflow-auto">{b.txs.map((t, i) => <li key={i} className="flex items-center justify-between gap-2 text-[12.5px]"><span className="min-w-0 truncate">{TA(t.k)}</span><span className={cn("flex-none tabular-nums", t.amt < 0 ? "text-hot" : "text-ok")}>{t.amt > 0 ? "+" : ""}{num(t.amt, 2)}</span></li>)}{!b.txs.length && <li className="text-[12.5px] text-ink3">—</li>}</ul>
    </div>
  );
  if (step === 5) { const s = SUP.find((x) => x.id === b.sidIn.trim().toUpperCase());
    return (
      <div className="space-y-3">
        <h4 className="text-[16px] font-bold">{T("Adicionar fornecedor", "Add supplier", "添加供应商")}</h4>
        <Input value={b.sidIn} placeholder="SZ-88421" onChange={(e) => set({ sidIn: e.target.value })} aria-label="Seller ID" />
        <div className="flex flex-wrap gap-1">{SUP.map((x) => <button key={x.id} type="button" onClick={() => set({ sidIn: x.id })} className="rounded-full border border-line2 px-2 py-0.5 text-[11.5px]">{x.id}</button>)}</div>
        {s ? <Panel className="!p-3"><b className="block text-[13.5px]">{s.zh}</b><span className="block text-[12.5px] text-ink2">{s.en}</span><div className="mt-2 flex gap-1.5"><Chip tone={s.kyb === "verified" ? "ok" : "warn"}>KYB {s.kyb === "verified" ? T("verificado", "verified", "已验证") : T("pendente", "pending", "待定")}</Chip>{s.ccy.map((c2) => <Chip key={c2} icon={false}>{c2}</Chip>)}</div>
          <Btn sm v="brand" className="mt-3" disabled={s.kyb !== "verified"} onClick={() => set({ sup: s.id, step: 6 })}>{T("Usar este fornecedor", "Use this supplier", "使用该供应商")}</Btn></Panel>
          : b.sidIn ? <Msg tone="warn">{T("Seller ID não encontrado.", "Seller ID not found.", "未找到该 Seller ID。")}</Msg> : null}
      </div>
    );
  }
  if (step === 6) { const s = SUP.find((x) => x.id === b.sup); const cny = Math.round(b.usdPrice * R.usdCny); const qu = quotePay(S, "USD", b.usdPrice), qc = quotePay(S, "CNY", cny);
    const okU = !!s && s.ccy.includes("USD") && S.flags.payUSD, okC = !!s && s.ccy.includes("CNY") && S.flags.payCNY;
    return (
      <div className="space-y-3">
        <h4 className="text-[16px] font-bold">{T("Escolher moeda", "Pick currency", "选择币种")}</h4>
        {!s && <Msg tone="warn">{T("Escolha um fornecedor no passo 5.", "Pick a supplier in step 5.", "请在第 5 步选择供应商。")}</Msg>}
        <label className="text-[12.5px] text-ink2">{T("Preço do pedido (USD)", "Order price (USD)", "订单价格（USD）")}<NumIn value={b.usdPrice} min={100} step={100} onCommit={(v) => set({ usdPrice: v })} className="w-full" /></label>
        {([["USD", b.usdPrice, qu, okU, T("Repasse em dólar pela OwlTing.", "Dollar payout through OwlTing.", "经 OwlTing 以美元付款。")], ["CNY", cny, qc, okC, T("O trilho China converte e paga em CNY.", "The China rail converts and pays in CNY.", "中国通道换汇并以人民币付款。")]] as const).map(([k, amt, q, ok, d]) => (
          <button key={k} type="button" disabled={!ok} onClick={() => set({ ccy: k })} aria-pressed={b.ccy === k} className={cn("w-full rounded-xl border p-3 text-left disabled:opacity-40", b.ccy === k ? "border-ink ring-1 ring-ink" : "border-line2")}><b className="block text-[15px]">{fmt(amt, k)}</b><span className="text-[12px] text-ink2">{d} {T("Débito total: ", "Total debit: ", "扣款总额：")}{fmt(q.debit, "USDT")}</span></button>))}
      </div>
    );
  }
  if (step === 7) { const s = SUP.find((x) => x.id === b.sup); const amt = b.ccy === "USD" ? b.usdPrice : Math.round(b.usdPrice * R.usdCny); const q = quotePay(S, b.ccy, amt);
    const lim = limitCheck(SIM_CO, "Standard", b.ccy, amt), short = q.debit > b.bal.USDT;
    return (
      <div className="space-y-3">
        <h4 className="text-[16px] font-bold">{T("Revisar e confirmar", "Review and confirm", "核对并确认")}</h4>
        <KV rows={[["1 · " + T("Favorecido", "Recipient", "收款方"), s ? s.en : "—"], ["2 · " + T("Taxa travada", "Locked rate", "锁定汇率"), b.ccy === "USD" ? "1.0000" : "1 USD = " + num(q.rate, 4) + " CNY"], ["3 · " + T("Tarifas", "Fees", "费用"), fmt(q.fee, "USDT")], ["4 · " + T("Débito total", "Total debit", "扣款总额"), <b key="d">{fmt(q.debit, "USDT")}</b>, true], [T("O fornecedor recebe", "Supplier receives", "供应商收到"), fmt(amt, b.ccy)], [T("Saldo USDT", "USDT balance", "USDT 余额"), fmt(b.bal.USDT, "USDT")]]} />
        <Input value={b.order} placeholder={T("Número do pedido", "Order number", "订单号")} onChange={(e) => set({ order: e.target.value })} />
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={b.inv} onChange={(e) => set({ inv: e.target.checked })} />{T("Fatura comercial anexada", "Commercial invoice attached", "已附商业发票")}</label>
        {lim && <Msg tone="bad">{lim}</Msg>}{short && <Msg tone="bad">{T("Saldo USDT insuficiente: aporte por Pix no passo 3.", "Insufficient USDT balance: fund by Pix in step 3.", "USDT 余额不足：请在第 3 步通过 Pix 充值。")}</Msg>}
        <Btn v="primary" className="w-full" disabled={!s || !!lim || short || !b.order.trim()} onClick={() => {
          const id = nextId("p", "P"), now = Date.now();
          const p: Pay = { id, m: SIM_CO, sid: s!.id, ccy: b.ccy, amt, debit: q.debit, rate: q.rate, fee: q.fee, margin: q.margin, order: b.order.trim(), inv: b.inv, status: b.inv ? "processing" : "docs", stage: 1, t: [now, now, 0, 0], at: now, mine: true };
          S.payments.unshift(p); b.bal.USDT -= q.debit; b.last = id; b.step = 8;
          b.txs.unshift({ t: now, k: ["Pagamento " + id, "Payment " + id, "付款 " + id], ccy: "USDT", amt: -q.debit, st: p.status });
          if (!b.inv) S.exceptions.unshift({ id: nextId("e", "E"), type: "docs", pay: id, note: ["Falta: fatura comercial.", "Missing: commercial invoice.", "缺少：商业发票。"], status: "open", at: now });
          log(["Pagamento autorizado por biometria", "Payment authorised with biometrics", "付款已通过生物识别授权"], id, true); commitU(); record("payment", "Pagamento em USDT a fornecedor", [fmt(amt, b.ccy), "débito " + fmt(q.debit, "USDT"), "fornecedor " + p.sid, "pedido " + p.order, id].join(" · "));
        }}><Fingerprint className="h-4 w-4" />{T("Confirmar com biometria", "Confirm with biometrics", "生物识别确认")}</Btn>
      </div>
    );
  }
  const p = S.payments.find((x) => x.id === b.last);
  return (
    <div className="space-y-3">
      <h4 className="text-[16px] font-bold">{T("Status e recibo", "Status and receipt", "状态与回单")}</h4>
      {!p ? <p className="text-[13px] text-ink3">{T("Nenhum pagamento ainda.", "No payment yet.", "暂无付款。")}</p> : <>
        <div className="flex items-center justify-between"><b>{p.id}</b><PSt_ s={p.status} /></div>
        <Timeline p={p} />
        {p.status === "docs" && <Msg tone="warn">{T("Falta: fatura comercial.", "Missing: commercial invoice.", "缺少：商业发票。")}</Msg>}
        {["processing", "review", "docs"].includes(p.status) && <Btn sm onClick={() => payAdvance(p.id)}>{T("Simular avanço do provedor", "Simulate provider progress", "模拟服务商进度")}</Btn>}
        {p.status === "completed" && <Panel className="!p-3 text-[12.5px]"><b className="flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-ok" />{T("Recibo", "Receipt", "回单")}</b><KV className="mt-2" rows={[[T("Pedido", "Order", "订单"), p.order], [T("Valor pago", "Amount paid", "付款金额"), fmt(p.amt, p.ccy)], [T("Débito total", "Total debit", "扣款总额"), fmt(p.debit, "USDT")], [T("Concluído", "Completed", "完成"), when(p.t[3])]]} /><p className="mt-2 text-[11px] text-ink3">{T("Recibo de demonstração.", "Demo receipt.", "演示回单。")}</p></Panel>}
      </>}
      <Btn sm v="ghost" onClick={() => set({ step: 5, sup: null, sidIn: "", order: "", inv: false })}>{T("Novo pagamento", "New payment", "新付款")}</Btn>
    </div>
  );
}
function Timeline({ p }: { p: Pay }) {
  return <ol className="space-y-1.5">{STAGES.map((s, i) => { const done = p.t[i] > 0 && i <= p.stage; return <li key={i} className="flex items-center gap-2 text-[12.5px]"><span className={cn("h-2.5 w-2.5 rounded-full", done ? "bg-ok-fill" : "bg-line2")} /><span className={cn("flex-1", !done && "text-ink3")}>{TA(s)}</span><span className="tabular-nums text-ink3">{done ? when(p.t[i]) : ""}</span></li>; })}</ol>;
}

// ----- KYB review -----
function KybMod() {
  const S = useU(); const kyb = useData(UW_SPECS.kyb.id, UW_BASE.kyb);
  const open = kybOpen(), done = S.kyb.filter((k) => !open.includes(k));
  const [sel, setSel] = React.useState<string | null>(open[0]?.id || null);
  const k = S.kyb.find((x) => x.id === sel);
  const act = (w: "approve" | "info" | "reject") => { if (!k || !need("kyb")) return; const m = kybDecide(k.id, w); if (m) toast(m, true); else toast(T("Decisão registrada na auditoria.", "Decision recorded in the audit log.", "决定已记入审计日志。")); };
  const row = (x: typeof S.kyb[number]) => (
    <tr key={x.id} className={cn("click", sel === x.id && "sel")} onClick={() => setSel(x.id)}><td><b>{x.id}</b>{x.mine && <small className="block text-s7">{T("do simulador", "from simulator", "来自模拟器")}</small>}</td><td>{x.co}<small className="block text-ink3">{x.city}</small></td><td><Chip tone={riskTone(x.risk)}>{riskL(x.risk)}</Chip></td><td><Chip tone={KST[x.status][1]}>{TA(KST[x.status][0])}</Chip></td><td className="text-[12.5px] text-ink3">{when(x.due)}</td></tr>
  );
  return (
    <>
      <ModHead title={T("Revisão de KYB", "KYB review", "KYB 审核")} note={T("Casos de risco alto precisam de dois revisores diferentes. Os documentos e checagens vêm da referência abaixo.", "High-risk cases need two different reviewers. Documents and checks come from the reference below.", "高风险案件需两名不同审核人。文件和核查项来自下方参考。")} spec={UW_SPECS.kyb} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Table minW={560}><thead><tr><th>ID</th><th>{T("Empresa", "Business", "企业")}</th><th>{T("Risco", "Risk", "风险")}</th><th>Status</th><th>{T("Prazo", "Due", "期限")}</th></tr></thead><tbody>{open.map(row)}{done.map(row)}</tbody></Table>
        {k ? <Panel>
          <div className="flex items-start justify-between gap-2"><div><b className="text-[16px]">{k.co}</b><span className="block text-[12.5px] text-ink3">{k.id} · {k.cnpj}</span></div><Chip tone={riskTone(k.risk)}>{T("Risco ", "Risk ", "风险 ")}{riskL(k.risk)}</Chip></div>
          <KV className="mt-3" rows={[[T("Atividade", "Activity", "业务"), TA(k.act)], [T("Cidade", "City", "城市"), k.city], [T("Pagador autorizado", "Authorised payer", "授权付款人"), k.payer], [T("Sanções", "Sanctions", "制裁"), k.sanc === "potential" ? <Chip key="s" tone="bad">{T("possível correspondência", "potential match", "潜在匹配")}</Chip> : <Chip key="s" tone="ok">{T("sem ocorrência", "clear", "无命中")}</Chip>]]} />
          <h4 className="mb-1 mt-3 text-[13px] font-bold">{T("Sócios", "Owners", "股东")}</h4><ul className="text-[13px]">{k.owners.map((o, i) => <li key={i}>{o.n} · {o.p}%{o.ubo ? " · UBO" : ""}</li>)}</ul>
          <h4 className="mb-1 mt-3 text-[13px] font-bold">{T("Documentos", "Documents", "文件")}</h4><ul className="space-y-0.5 text-[13px]">{kyb.docs.map((d, i) => <li key={i} className="flex items-center gap-1.5">{k.docs[i] ? <Check className="h-3.5 w-3.5 text-ok" /> : <span className="h-3.5 w-3.5 rounded-full border-2 border-hot-fill" />}{TA(d)}</li>)}</ul>
          {k.status === "second" && <Msg tone="warn" className="mt-3">{T("1ª aprovação por ", "First approval by ", "第一次批准：")}{opName(k.first || "")}. {T("Outro revisor precisa aprovar.", "Another reviewer must approve.", "须由另一名审核人批准。")}</Msg>}
          {["pending", "second", "info"].includes(k.status) && <div className="mt-4 flex flex-wrap gap-2"><Btn sm v="primary" onClick={() => act("approve")}>{T("Aprovar", "Approve", "批准")}</Btn><Btn sm onClick={() => act("info")}>{T("Pedir informação", "Request info", "要求补充")}</Btn><Btn sm v="danger" onClick={() => act("reject")}>{T("Rejeitar", "Reject", "拒绝")}</Btn></div>}
        </Panel> : <Panel><Empty>{T("Selecione um caso.", "Select a case.", "请选择案件。")}</Empty></Panel>}
      </div>
      <SecHead title={T("Checagens exigidas", "Required checks", "必查项目")} />
      <ul className="grid gap-2 sm:grid-cols-2">{kyb.checks.map((c, i) => <li key={i} className="flex items-start gap-2 rounded-lg bg-sunk px-3 py-2 text-[13px]"><ShieldCheck className="mt-0.5 h-4 w-4 flex-none text-ok" />{TA(c)}</li>)}</ul>
    </>
  );
}

// ----- Payment monitor -----
function Payments() {
  const S = useU(); const rails = useData(UW_SPECS.rails.id, UW_BASE.rails);
  const [f, setF] = React.useState("all"); const [sel, setSel] = React.useState<string | null>(null);
  const list = S.payments.filter((p) => f === "all" || (f === "flight" ? inFlight().includes(p) : p.status === f));
  const p = S.payments.find((x) => x.id === sel);
  return (
    <>
      <ModHead title={T("Monitor de pagamentos", "Payment monitor", "付款监控")} note={T("Cada pagamento com a taxa travada, o débito em USDT e o status em cada etapa.", "Every payment with its locked rate, USDT debit and status at each step.", "每笔付款的锁定汇率、USDT 扣款和各环节状态。")} spec={UW_SPECS.rails} />
      <Pills className="mb-3" value={f} onChange={setF} items={[["all", T("Todos", "All", "全部"), S.payments.length], ["flight", T("Em trânsito", "In flight", "在途"), inFlight().length], ["review", TA(STL.review[0])], ["docs", TA(STL.docs[0])], ["completed", TA(STL.completed[0])], ["returned", TA(STL.returned[0])]]} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Table minW={640}><thead><tr><th>ID</th><th>{T("Lojista → fornecedor", "Merchant → supplier", "商户 → 供应商")}</th><th className="text-right">{T("Valor", "Amount", "金额")}</th><th className="text-right">{T("Débito USDT", "USDT debit", "USDT 扣款")}</th><th>Status</th></tr></thead>
          <tbody>{list.map((x) => <tr key={x.id} className={cn("click", sel === x.id && "sel")} onClick={() => setSel(x.id)}><td><b>{x.id}</b></td><td className="text-[12.5px]">{x.m}<small className="block text-ink3">{x.sid}</small></td><td className="text-right tabular-nums">{fmt(x.amt, x.ccy)}</td><td className="text-right tabular-nums">{num(x.debit, 2)}</td><td><PSt_ s={x.status} /></td></tr>)}</tbody></Table>
        {p ? <Panel>
          <div className="flex items-center justify-between"><b className="text-[16px]">{p.id}</b><PSt_ s={p.status} /></div>
          <KV className="mt-3" rows={[[T("Lojista", "Merchant", "商户"), p.m], ["Seller ID", p.sid], [T("Pedido", "Order", "订单"), p.order], [T("Fatura", "Invoice", "发票"), p.inv ? T("anexada", "attached", "已附") : T("ausente", "missing", "缺失")], [T("Taxa travada", "Locked rate", "锁定汇率"), p.ccy === "USD" ? "1.0000" : "1 USD = " + num(p.rate, 4) + " CNY"], [T("Tarifas", "Fees", "费用"), fmt(p.fee, "USDT")], [T("Débito total", "Total debit", "扣款总额"), fmt(p.debit, "USDT"), true]]} />
          <div className="mt-3"><Timeline p={p} /></div>
          <p className="mt-2 text-[12px] text-ink3">{T("Trilho: ", "Rail: ", "通道：")}{TA(rails.list.find((r) => r.ccy === p.ccy)?.n || ["—", "—", "—"])} · {T("documentos: ", "documents: ", "单据：")}{TA(rails.list.find((r) => r.ccy === p.ccy)?.docs || ["—", "—", "—"])}</p>
          {["review", "docs", "processing"].includes(p.status) && <Btn sm v="primary" className="mt-3" onClick={() => { if (need("pay")) payAdvance(p.id); }}>{p.status === "review" ? T("Aprovar na revisão", "Approve review", "审核通过") : p.status === "docs" ? T("Documentos recebidos", "Documents received", "已收到单据") : T("Avançar etapa (simular provedor)", "Advance step (simulate provider)", "推进环节（模拟服务商）")}</Btn>}
        </Panel> : <Panel><Empty>{T("Selecione um pagamento.", "Select a payment.", "请选择付款。")}</Empty></Panel>}
      </div>
    </>
  );
}

// ----- Exceptions -----
function Exceptions() {
  const S = useU();
  const L: Record<string, L3> = { return: ["Devolução", "Return", "退回"], timeout: ["Tempo esgotado", "Timeout", "超时"], docs: ["Documentos", "Documents", "单据"] };
  const res = (id: string, how: "retry" | "refund" | "docs") => { if (need("pay")) { excResolve(id, how); toast(T("Exceção resolvida.", "Exception resolved.", "异常已处理。")); } };
  return (
    <>
      <ModHead title={T("Fila de exceções", "Exceptions queue", "异常队列")} note={T("Devoluções, tempos esgotados e documentos faltando. Cada solução fica na auditoria.", "Returns, timeouts and missing documents. Every fix goes into the audit log.", "退回、超时和缺失单据。每次处理都记入审计日志。")} spec={UW_SPECS.rails} />
      <div className="space-y-2.5">{S.exceptions.map((e) => { const p = S.payments.find((x) => x.id === e.pay); return (
        <Panel key={e.id} className={cn("!p-4", e.status === "done" && "opacity-60")}>
          <div className="flex flex-wrap items-center gap-2"><b>{e.id}</b><Chip tone={e.type === "docs" ? "warn" : "bad"}>{TA(L[e.type])}</Chip><span className="text-[12.5px] text-ink3">{e.pay} · {p ? fmt(p.amt, p.ccy) + " · " + p.m : ""}</span><span className="ml-auto text-[12px] text-ink3">{when(e.at)}</span></div>
          <p className="mt-1.5 text-[13px]">{TA(e.note)}</p>
          {e.status === "open" ? <div className="mt-2.5 flex flex-wrap gap-1.5">
            {e.type !== "docs" && <Btn sm onClick={() => res(e.id, "retry")}>{T("Reenviar", "Retry", "重新发送")}</Btn>}
            {e.type !== "docs" && <Btn sm v="danger" onClick={() => res(e.id, "refund")}>{T("Estornar ao lojista", "Refund merchant", "退款给商户")}</Btn>}
            {e.type === "docs" && <Btn sm v="primary" onClick={() => res(e.id, "docs")}>{T("Documentos recebidos", "Documents received", "已收到单据")}</Btn>}
          </div> : <p className="mt-1.5 text-[12px] text-ink3">{T("Resolvida por ", "Resolved by ", "处理人：")}{opName(e.by || "S")} · {e.how}</p>}
        </Panel>); })}</div>
    </>
  );
}

// ----- FX and fees -----
function Fx() {
  const S = useU(); const R = useData(UW_SPECS.rates.id, UW_BASE.rates); const dis = !can("fx");
  const setR = (k: "fund" | "usd" | "cny", f: "spread" | "fee" | "valid", v: number) => { if (!need("fx")) return; S.routes[k][f] = v; log(["Parâmetro de rota alterado: " + k + " " + f + " = " + v, "Route parameter changed: " + k + " " + f + " = " + v, "通道参数已修改：" + k + " " + f + " = " + v], k); commitU(); };
  const qf = quoteFund(S, 60000), qu = quotePay(S, "USD", 10000), qc = quotePay(S, "CNY", 70000);
  const RN: Record<string, L3> = { fund: ["Aporte · BRL → USDT", "Funding · BRL → USDT", "充值 · BRL → USDT"], usd: ["Repasse USD · OwlTing", "USD payout · OwlTing", "USD 付款 · OwlTing"], cny: ["Repasse CNY · USDT → CNY", "CNY payout · USDT → CNY", "CNY 付款 · USDT → CNY"] };
  return (
    <>
      <ModHead title={T("Câmbio e tarifas", "FX and fees", "汇率与费用")} note={T("As cotações de referência e as tarifas de parceiros alimentam todas as cotações da página. Atualize-as com o Claude para usar valores atuais.", "Reference rates and partner fees feed every quote on the page. Update them with Claude to use current values.", "参考汇率和合作方费用用于本页所有报价。用 Claude 更新即可使用最新数值。")} spec={UW_SPECS.rates} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat l="USD/BRL" v={num(R.usdBrl, 4)} sub={T("em ", "as of ", "日期 ") + R.asOf} /><Stat l="USD/CNY" v={num(R.usdCny, 4)} sub={T("em ", "as of ", "日期 ") + R.asOf} />
        <Stat l="IOF" v={pct(R.iofPct)} sub={T("sobre o aporte", "on funding", "充值时")} /><Stat l={T("Receita por US$10.000 em USD", "Revenue per US$10,000 in USD", "每 1 万美元 USD 收入")} v={fmt(qu.fee, "USDT")} />
      </div>
      <Msg tone="info" className="mt-3">{TA(R.note)}</Msg>
      <SecHead title={T("Parâmetros por rota", "Parameters per route", "各通道参数")} note={dis ? T("Só Tesouraria edita. Troque de operador no topo.", "Only Treasury edits. Switch operator at the top.", "仅资金管理可编辑。请在顶部切换操作员。") : undefined} />
      <Table minW={560}><thead><tr><th>{T("Rota", "Route", "通道")}</th><th>Spread %</th><th>{T("Tarifa %", "Fee %", "服务费 %")}</th><th>{T("Validade (min)", "Validity (min)", "有效期（分钟）")}</th></tr></thead>
        <tbody>{(["fund", "usd", "cny"] as const).map((k) => <tr key={k}><td><b>{TA(RN[k])}</b></td><td>{k === "usd" ? "—" : <NumIn value={S.routes[k].spread} step={0.05} disabled={dis} onCommit={(v) => setR(k, "spread", v)} label="spread" />}</td><td><NumIn value={S.routes[k].fee} step={0.05} disabled={dis} onCommit={(v) => setR(k, "fee", v)} label="fee" /></td><td><NumIn value={S.routes[k].valid} step={1} min={1} disabled={dis} onCommit={(v) => setR(k, "valid", v)} label="valid" /></td></tr>)}</tbody></Table>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Panel className="!p-4"><span className="text-[12px] text-ink3">{T("Exemplo · aporte", "Example · funding", "示例 · 充值")}</span><b className="mt-1 block">{fmt(60000, "BRL")} → {fmt(qf.usdt, "USDT")}</b><p className="text-[12.5px] text-ink2">{T("Taxa ", "Rate ", "汇率 ")}{num(qf.rate, 4)} · IOF {fmt(qf.tax, "BRL")} · {T("tarifa ", "fee ", "服务费 ")}{fmt(qf.fee, "BRL")}</p></Panel>
        <Panel className="!p-4"><span className="text-[12px] text-ink3">{T("Exemplo · repasse USD", "Example · USD payout", "示例 · USD 付款")}</span><b className="mt-1 block">{fmt(10000, "USD")}</b><p className="text-[12.5px] text-ink2">{T("Débito ", "Debit ", "扣款 ")}{fmt(qu.debit, "USDT")} · {T("tarifa ", "fee ", "服务费 ")}{fmt(qu.fee, "USDT")}</p></Panel>
        <Panel className="!p-4"><span className="text-[12px] text-ink3">{T("Exemplo · repasse CNY", "Example · CNY payout", "示例 · CNY 付款")}</span><b className="mt-1 block">{fmt(70000, "CNY")}</b><p className="text-[12.5px] text-ink2">{T("Débito ", "Debit ", "扣款 ")}{fmt(qc.debit, "USDT")} · {T("taxa ", "rate ", "汇率 ")}{num(qc.rate, 4)}</p></Panel>
      </div>
      <SecHead title={T("Custos dos parceiros para a NexaPay", "Partner costs to NexaPay", "合作方对 NexaPay 的成本")} />
      <Table><thead><tr><th>{T("Parceiro", "Partner", "合作方")}</th><th className="text-right">bps</th><th className="text-right">{T("Fixo", "Fixed", "固定")}</th></tr></thead><tbody>{R.fees.map((f) => <tr key={f.id}><td>{TA(f.n)}</td><td className="text-right tabular-nums">{f.bps}</td><td className="text-right tabular-nums">{f.id === "pix" ? fmt(f.fixUsd, "BRL") : fmt(f.fixUsd, "USD")}</td></tr>)}</tbody></Table>
    </>
  );
}

// ----- Limits and rules -----
function Limits() {
  const S = useU(); const rules = useData(UW_SPECS.rules.id, UW_BASE.rules);
  const [d, setD] = React.useState({ tier: "Standard", ccy: "USD" as "USD" | "CNY", perTx: 60000, daily: 180000 });
  const [tst, setTst] = React.useState({ ccy: "USD" as "USD" | "CNY", amt: 120000 });
  const res = limitCheck("Teste", "Plus", tst.ccy, tst.amt);
  const review = (id: string, ok: boolean) => { const r = S.limReq.find((x) => x.id === id); if (!r || !need("limok")) return; if (r.by === S.op) { toast(T("Regra de duas pessoas: quem propôs não revisa.", "Two-person rule: the proposer cannot review.", "双人规则：提议人不能审核。"), true); return; }
    r.status = ok ? "approved" : "rejected"; if (ok) { const L = S.limits.find((l) => l.tier === r.tier && l.ccy === r.ccy); if (L) { L.perTx = r.perTx; L.daily = r.daily; } } log([ok ? "Limite aprovado" : "Limite rejeitado", ok ? "Limit approved" : "Limit rejected", ok ? "限额已批准" : "限额已拒绝"], r.id); commitU(); };
  return (
    <>
      <ModHead title={T("Limites e regras", "Limits and rules", "限额与规则")} note={TA(rules.cap)} spec={UW_SPECS.rules} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Table><thead><tr><th>{T("Nível", "Tier", "等级")}</th><th>{T("Moeda", "Currency", "币种")}</th><th className="text-right">{T("Por transação", "Per transaction", "单笔")}</th><th className="text-right">{T("Diário", "Daily", "每日")}</th></tr></thead><tbody>{S.limits.map((l, i) => <tr key={i}><td>{l.tier}</td><td>{l.ccy}</td><td className="text-right tabular-nums">{num(l.perTx)}</td><td className="text-right tabular-nums">{num(l.daily)}</td></tr>)}</tbody></Table>
        <Panel>
          <h3 className="mb-2 text-[14px] font-bold">{T("Propor mudança", "Propose a change", "提出修改")}</h3>
          <div className="grid grid-cols-2 gap-2">
            <Select value={d.tier} onChange={(e) => setD({ ...d, tier: e.target.value })}>{["Starter", "Standard", "Plus"].map((t) => <option key={t}>{t}</option>)}</Select>
            <Select value={d.ccy} onChange={(e) => setD({ ...d, ccy: e.target.value as "USD" | "CNY" })}><option>USD</option><option>CNY</option></Select>
            <label className="text-[12px] text-ink3">{T("Por transação", "Per transaction", "单笔")}<NumIn value={d.perTx} step={1000} onCommit={(v) => setD({ ...d, perTx: v })} className="w-full" /></label>
            <label className="text-[12px] text-ink3">{T("Diário", "Daily", "每日")}<NumIn value={d.daily} step={1000} onCommit={(v) => setD({ ...d, daily: v })} className="w-full" /></label>
          </div>
          <Btn sm className="mt-3" onClick={() => { if (!need("lim")) return; const id = nextId("l", "LR"); S.limReq.unshift({ id, ...d, by: S.op, status: "pending", at: Date.now() }); log(["Mudança de limite proposta", "Limit change proposed", "已提出限额修改"], id); commitU(); }}>{T("Enviar para revisão", "Send for review", "提交审核")}</Btn>
          <ul className="mt-3 space-y-2">{S.limReq.map((r) => <li key={r.id} className="rounded-lg bg-sunk p-2.5 text-[12.5px]"><b>{r.id}</b> · {r.tier} {r.ccy} · {num(r.perTx)} / {num(r.daily)} · {opName(r.by)} <Chip tone={r.status === "approved" ? "ok" : r.status === "rejected" ? "bad" : "warn"}>{r.status}</Chip>
            {r.status === "pending" && <span className="mt-1.5 flex gap-1.5"><Btn sm v="primary" onClick={() => review(r.id, true)}>{T("Aprovar", "Approve", "批准")}</Btn><Btn sm v="danger" onClick={() => review(r.id, false)}>{T("Rejeitar", "Reject", "拒绝")}</Btn></span>}</li>)}</ul>
        </Panel>
      </div>
      <SecHead title={T("Testar um pagamento contra os limites", "Test a payment against the limits", "按限额测试一笔付款")} note={T("Nível Plus; o teto do BCB 521 vale para todos.", "Plus tier; the BCB 521 cap applies to everyone.", "Plus 等级；第 521 号决议上限适用于所有人。")} />
      <Panel className="flex flex-wrap items-end gap-3"><Select value={tst.ccy} onChange={(e) => setTst({ ...tst, ccy: e.target.value as "USD" | "CNY" })} className="w-28"><option>USD</option><option>CNY</option></Select><NumIn value={tst.amt} step={1000} onCommit={(v) => setTst({ ...tst, amt: v })} label="amount" className="w-40" /><span className="min-w-[200px] flex-1">{res ? <Msg tone="bad">{res}</Msg> : <Msg tone="ok">{T("Dentro dos limites.", "Within the limits.", "在限额之内。")}</Msg>}</span></Panel>
      <SecHead title={T("Regras do Banco Central", "Central Bank rules", "央行规则")} />
      <div className="grid gap-3 md:grid-cols-3">{rules.items.map((r) => <Panel key={r.k} className="!p-4"><b>{r.k}</b><p className="mt-1 text-[13px] text-ink2">{TA(r.t)}</p></Panel>)}</div>
    </>
  );
}

// ----- Funds and reconciliation -----
function Funds() {
  const S = useU(); const [rc, setRc] = React.useState<ReturnType<typeof recon> | null>(null);
  const pix = (id: string, how: "match" | "return") => { if (!need("recon")) return; const x = S.pix.find((y) => y.id === id); if (!x) return; if (how === "match") { x.status = "matched"; x.payer = S.wallet.merch[1].name; const q = quoteFund(S, x.brl); S.wallet.merch[1].usdt += q.usdt; S.rev.push({ ref: id, ccy: "BRL", fee: q.fee, fx: q.margin, at: Date.now() }); } else x.status = "returned"; log([how === "match" ? "Entrada Pix casada manualmente" : "Entrada Pix devolvida ao pagador", how === "match" ? "Pix inflow matched by hand" : "Pix inflow returned to payer", how === "match" ? "Pix 入账已人工匹配" : "Pix 入账已退回付款人"], id); commitU(); };
  return (
    <>
      <ModHead title={T("Fundos e conciliação", "Funds and reconciliation", "资金与对账")} note={T("Cada entrada Pix, o saldo de cada lojista na carteira USDT e de cada provedor, conciliação diária e diferenças isoladas.", "Every Pix inflow, each merchant's balance in the USDT wallet and each provider's float, daily reconciliation and isolated differences.", "每笔 Pix 入账、每个商户在 USDT 钱包中的余额和各服务商头寸，每日对账并隔离差异。")} spec={UW_SPECS.conns} />
      <div className="grid gap-3 md:grid-cols-2">
        <Panel className="!p-4"><span className="text-[12px] text-ink3">{T("GOWD e provedor de câmbio", "GOWD and FX provider", "GOWD 与换汇服务商")}</span><div className="mt-1 flex gap-6"><b>{fmt(S.partners.br.brl, "BRL")}</b><b>{fmt(S.partners.br.usdt, "USDT")}</b></div></Panel>
        <Panel className="!p-4"><span className="text-[12px] text-ink3">{T("OwlTing e trilho China", "OwlTing and China rail", "OwlTing 与中国通道")}</span><div className="mt-1 flex gap-6"><b>{fmt(S.partners.cn.usdt, "USDT")}</b><b>{fmt(S.partners.cn.cny, "CNY")}</b></div></Panel>
      </div>
      <SecHead title={T("Saldos por lojista na carteira USDT", "Merchant balances in the USDT wallet", "USDT 钱包中的商户余额")} note={T("A soma precisa bater com o saldo on-chain.", "The total must equal the on-chain balance.", "合计须与链上余额一致。")} />
      <Table><thead><tr><th>{T("Titular", "Holder", "持有人")}</th><th className="text-right">USDT</th></tr></thead><tbody>{walletRows().map(([n, v]) => <tr key={n}><td>{n}</td><td className="text-right tabular-nums">{num(v, 2)}</td></tr>)}<tr><td><b>{T("Total no razão", "Ledger total", "账本合计")}</b></td><td className="text-right font-bold tabular-nums">{num(walletLedger(), 2)}</td></tr><tr><td><b>{T("Saldo on-chain · NexaPay Fintech LLC", "On-chain balance · NexaPay Fintech LLC", "链上余额 · NexaPay Fintech LLC")}</b></td><td className="text-right font-bold tabular-nums">{num(walletLedger(), 2)}</td></tr></tbody></Table>
      <SecHead title={T("Entradas Pix", "Pix inflows", "Pix 入账")} right={<Btn sm v="brand" onClick={() => { if (need("recon")) { setRc(recon()); log(["Conciliação executada", "Reconciliation run", "已执行对账"], "recon"); commitU(); } }}>{T("Rodar conciliação", "Run reconciliation", "执行对账")}</Btn>} />
      <Table minW={560}><thead><tr><th>ID</th><th>{T("Pagador", "Payer", "付款人")}</th><th className="text-right">BRL</th><th>Status</th><th /></tr></thead><tbody>{S.pix.map((x) => <tr key={x.id}><td><b>{x.id}</b></td><td>{x.payer}</td><td className="text-right tabular-nums">{num(x.brl, 2)}</td><td><Chip tone={x.status === "matched" ? "ok" : x.status === "unmatched" ? "bad" : "mute"}>{x.status === "matched" ? T("casada", "matched", "已匹配") : x.status === "unmatched" ? T("sem cliente", "unmatched", "未匹配") : T("devolvida", "returned", "已退回")}</Chip></td><td>{x.status === "unmatched" && <span className="flex gap-1"><Btn sm onClick={() => pix(x.id, "match")}>{T("Casar", "Match", "匹配")}</Btn><Btn sm v="ghost" onClick={() => pix(x.id, "return")}>{T("Devolver", "Return", "退回")}</Btn></span>}</td></tr>)}</tbody></Table>
      {rc && <Panel className="mt-4"><h3 className="mb-2 text-[14px] font-bold">{T("Resultado da conciliação", "Reconciliation result", "对账结果")}</h3>
        <Table><thead><tr><th>{T("Linha", "Line", "项目")}</th><th className="text-right">{T("Razão", "Ledger", "账本")}</th><th className="text-right">{T("Parceiro", "Partner", "合作方")}</th><th className="text-right">Δ</th></tr></thead><tbody>{rc.lines.map((l, i) => <tr key={i}><td>{TA(l.k)}</td><td className="text-right tabular-nums">{num(l.led, 2)}</td><td className="text-right tabular-nums">{num(l.par, 2)}</td><td className={cn("text-right tabular-nums", Math.abs(l.led - l.par) > 0.005 && "font-bold text-hot")}>{num(l.led - l.par, 2)}</td></tr>)}</tbody></Table>
        <ul className="mt-3 space-y-1 text-[13px]">{rc.diffs.map((x) => <li key={x.ref}><b>{x.ref}</b> · {fmt(x.amt, x.ccy)} · {TA(x.txt)}</li>)}{!rc.diffs.length && <li className="text-ok">{T("Sem diferenças.", "No differences.", "无差异。")}</li>}</ul></Panel>}
    </>
  );
}

// ----- Compliance and audit -----
function Comp() {
  const S = useU(); const comp = useData(UW_SPECS.comp.id, UW_BASE.comp); const [q, setQ] = React.useState("");
  const close = (id: string, esc: boolean) => { if (!need("comp")) return; const a = S.alerts.find((x) => x.id === id); if (!a) return; a.status = "closed"; log([esc ? "Alerta escalado ao COAF (simulado)" : "Alerta resolvido", esc ? "Alert escalated to COAF (simulated)" : "Alert resolved", esc ? "预警已上报 COAF（模拟）" : "预警已处理"], id); commitU(); };
  const aud = S.audit.filter((a) => !q || (a.ref + " " + TA(a.a) + " " + a.op).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <ModHead title={T("Compliance e auditoria", "Compliance and audit", "合规与审计")} note={T("Alertas de risco, obrigações do produto e a trilha de auditoria de cada decisão.", "Risk alerts, the product's duties and the audit log of every decision.", "风险预警、产品合规义务以及每项决定的审计日志。")} spec={UW_SPECS.comp} />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">{S.alerts.map((a) => <Panel key={a.id} className={cn("!p-4", a.status === "closed" && "opacity-55")}><div className="flex items-center gap-2"><b>{a.id}</b><Chip tone={a.sev === "high" ? "bad" : "warn"}>{a.sev === "high" ? T("alto", "high", "高") : T("médio", "medium", "中")}</Chip>{a.status === "closed" && <Chip tone="mute">{T("fechado", "closed", "已关闭")}</Chip>}</div><p className="mt-1.5 text-[13px]">{TA(a.txt)}</p>
          {a.status === "open" && <div className="mt-2 flex gap-1.5"><Btn sm onClick={() => close(a.id, false)}>{T("Resolver", "Resolve", "处理")}</Btn><Btn sm v="danger" onClick={() => close(a.id, true)}>{T("Escalar", "Escalate", "上报")}</Btn><Btn sm v="ghost" onClick={() => goTab(a.go)}>{T("Abrir", "Open", "打开")}<ArrowRight className="h-3.5 w-3.5" /></Btn></div>}</Panel>)}</div>
        <div className="space-y-2">{comp.duties.map((d, i) => <Panel key={i} className="!p-4"><b className="text-[14px]">{TA(d.k)}</b><p className="mt-1 text-[13px] text-ink2">{TA(d.d)}</p></Panel>)}</div>
      </div>
      <SecHead title={T("Trilha de auditoria", "Audit log", "审计日志")} right={<Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T("Filtrar", "Filter", "筛选")} className="h-9 w-48" />} />
      <Table maxH={420}><thead><tr><th>{T("Quando", "When", "时间")}</th><th>{T("Quem", "Who", "操作人")}</th><th>{T("O quê", "What", "事项")}</th><th>Ref</th></tr></thead><tbody>{aud.map((a, i) => <tr key={i}><td className="whitespace-nowrap text-[12.5px] text-ink3">{when(a.t)}</td><td className="text-[12.5px]">{opName(a.op)}</td><td>{TA(a.a)}</td><td className="text-[12.5px]">{a.ref}</td></tr>)}</tbody></Table>
    </>
  );
}

// ----- Revenue-share pool -----
function Pool() {
  const S = useU(); useData(UW_SPECS.rates.id, UW_BASE.rates); const r = revPool();
  const rows: [L3, number, number][] = [[["Tarifas cobradas", "Fees collected", "已收费用"], r.BRL.fee, r.USD.fee], [["Margem de câmbio realizada", "Realised FX margin", "已实现汇差"], r.BRL.fx, r.USD.fx], [["− Custos diretos acordados", "− Agreed direct costs", "− 约定直接成本"], -r.BRL.cost, -r.USD.cost]];
  return (
    <>
      <ModHead title={T("Pool de receita", "Revenue-share pool", "收入分成池")} note={T("Pool = tarifas + margem de câmbio realizada − custos diretos (Pix na GOWD, OwlTing e trilho China, das tarifas de referência). O principal do cliente nunca entra.", "Pool = fees + realised FX margin − direct costs (Pix at GOWD, OwlTing and the China rail, from the reference fees). Customer principal is never included.", "分成池 = 费用 + 已实现汇差 − 直接成本（GOWD 的 Pix、OwlTing 与中国通道，取自参考费率）。客户本金永不计入。")} spec={UW_SPECS.rates} />
      <Table><thead><tr><th /><th className="text-right">BRL</th><th className="text-right">USD(T)</th></tr></thead><tbody>{rows.map(([l, a, b], i) => <tr key={i}><td>{TA(l)}</td><td className="text-right tabular-nums">{num(a, 2)}</td><td className="text-right tabular-nums">{num(b, 2)}</td></tr>)}<tr><td><b>{T("Pool", "Pool", "分成池")}</b></td><td className="text-right font-bold tabular-nums">{fmt(r.BRL.pool, "BRL")}</td><td className="text-right font-bold tabular-nums">{fmt(r.USD.pool, "USDT")}</td></tr></tbody></Table>
      <Panel className="mt-4"><label className="flex flex-wrap items-center gap-3 text-[13.5px]"><b>{T("Parte da NexaPay", "NexaPay share", "NexaPay 份额")}: {S.share}%</b><input type="range" min={0} max={100} step={5} value={S.share} onChange={(e) => { if (!need("fx")) return; S.share = +e.target.value; commitU(); }} className="flex-1 accent-[var(--brand)]" /></label>
        <KV className="mt-3" rows={[["NexaPay", fmt(r.BRL.pool * S.share / 100, "BRL") + " · " + fmt(r.USD.pool * S.share / 100, "USDT")], [T("Parceiro", "Partner", "合作方"), fmt(r.BRL.pool * (100 - S.share) / 100, "BRL") + " · " + fmt(r.USD.pool * (100 - S.share) / 100, "USDT")]]} />
        <p className="mt-2 text-[12px] text-ink3">{T("Custo médio por repasse em USD(T): ", "Average cost per payout in USD(T): ", "每笔付款平均成本（USD/USDT）：")}{num(S.payments.filter((p) => p.status === "completed").reduce((s, p) => s + payoutCost(p), 0) / Math.max(1, S.payments.filter((p) => p.status === "completed").length), 2)}</p></Panel>
    </>
  );
}

// ----- Providers and system -----
function Sys() {
  const S = useU(); const conns = useData(UW_SPECS.conns.id, UW_BASE.conns);
  const FL: [keyof typeof S.flags, L3, L3][] = [["fund", ["Rota de aporte · Pix BRL → USDT", "Funding route · Pix BRL → USDT", "充值通道 · Pix BRL → USDT"], ["Fase 1", "Phase 1", "阶段一"]], ["payUSD", ["Repasse em USD", "USD payout", "USD 付款"], ["Fase 1", "Phase 1", "阶段一"]], ["payCNY", ["Repasse em CNY", "CNY payout", "CNY 付款"], ["Fase 1", "Phase 1", "阶段一"]], ["escrow", ["Escrow", "Escrow", "托管"], ["Fase 2", "Phase 2", "阶段二"]], ["finance", ["Trade finance", "Trade finance", "贸易融资"], ["Fase 3", "Phase 3", "阶段三"]]];
  return (
    <>
      <ModHead title={T("Provedores e sistema", "Providers and system", "服务商与系统")} note={T("Conectores, idade das chaves de API e as chaves de cada rota. Só o Administrador altera.", "Connectors, API key age and the switch for each route. Only the Administrator changes them.", "接口、API 密钥使用时长及各通道开关。仅管理员可修改。")} spec={UW_SPECS.conns} />
      <Table minW={620}><thead><tr><th>{T("Conector", "Connector", "接口")}</th><th>Status</th><th className="text-right">ms</th><th>{T("Chave", "Key", "密钥")}</th></tr></thead>
        <tbody>{conns.list.map((c) => { const age = S.keys[c.k] ? Math.floor((Date.now() - S.keys[c.k]) / 864e5) : null; return <tr key={c.k}><td>{TA(c.n)}</td><td><Chip tone={c.st === "up" ? "ok" : c.st === "manual" ? "warn" : "mute"}>{c.st === "up" ? T("ativo", "up", "正常") : c.st === "manual" ? T("manual", "manual", "人工") : T("planejado", "planned", "规划中")}</Chip></td><td className="text-right tabular-nums">{c.ms || "—"}</td><td>{age != null ? <span className="flex items-center gap-2"><span className={cn("text-[12.5px] tabular-nums", age > 90 && "font-bold text-hot")}>{age} {T("dias", "days", "天")}</span><Btn sm v="ghost" onClick={() => { if (!need("sys")) return; S.keys[c.k] = Date.now(); log(["Chave de API rotacionada", "API key rotated", "API 密钥已轮换"], c.k); commitU(); }}><KeyRound className="h-3.5 w-3.5" />{T("Rotacionar", "Rotate", "轮换")}</Btn></span> : "—"}</td></tr>; })}</tbody></Table>
      <SecHead title={T("Rotas ligadas", "Routes switched on", "已开启的通道")} />
      <Panel pad={false}><ul className="divide-y divide-line">{FL.map(([k, l, ph]) => <li key={k} className="flex items-center gap-3 px-4 py-3"><span className="flex-1"><b className="block text-[14px]">{TA(l)}</b><span className="text-[12px] text-ink3">{TA(ph)}</span></span><Toggle on={S.flags[k]} label={TA(l)} onClick={() => { if (!need("sys")) return; S.flags[k] = !S.flags[k]; log([(S.flags[k] ? "Ligado: " : "Desligado: ") + TA(l), (S.flags[k] ? "Switched on: " : "Switched off: ") + TA(l), (S.flags[k] ? "已开启：" : "已关闭：") + TA(l)], k); commitU(); }} /></li>)}</ul></Panel>
    </>
  );
}

// ----- Phases 2 and 3 -----
function Phases() {
  const S = useU(); const rm = useData(UW_SPECS.roadmap.id, UW_BASE.roadmap);
  const COND: Record<string, L3> = { insp: ["Laudo de inspeção de terceiro", "Third-party inspection report", "第三方检验报告"], bl: ["Conhecimento de embarque", "Bill of lading", "提单"] };
  const EST: Record<string, [L3, "ok" | "warn" | "bad" | "mute"]> = { locked: [["Travado", "Locked", "已锁定"], "warn"], await: [["Aguardando liberação", "Awaiting release", "等待放款"], "warn"], dispute: [["Em disputa", "In dispute", "争议中"], "bad"], done: [["Liberado", "Released", "已放款"], "ok"] };
  const act = (id: string, w: "req" | "ok" | "rel" | "ref") => { if (!need("esc")) return; const e = S.escrows.find((x) => x.id === id); if (!e) return;
    if (w === "req") { e.rel = { by: S.op }; log(["Liberação de escrow pedida", "Escrow release requested", "已申请托管放款"], id); }
    else if (w === "ok") { if (e.rel?.by === S.op) { toast(T("Regra de duas pessoas: outro operador aprova.", "Two-person rule: another operator approves.", "双人规则：须由另一名操作员批准。"), true); return; } e.rel = { ...(e.rel as { by: OpK }), ok: S.op }; e.status = "done"; log(["Liberação de escrow aprovada", "Escrow release approved", "托管放款已批准"], id); }
    else { e.status = w === "rel" ? "done" : "done"; e.rel = { by: S.op, ok: S.op }; log([w === "rel" ? "Disputa resolvida: liberado ao fornecedor" : "Disputa resolvida: devolvido ao lojista", w === "rel" ? "Dispute resolved: released to supplier" : "Dispute resolved: returned to merchant", w === "rel" ? "争议已解决：放款给供应商" : "争议已解决：退回商户"], id); }
    commitU(); };
  return (
    <>
      <ModHead title={T("Proteger, Financiar e roadmap", "Protect, Finance and roadmap", "保障、融资与路线图")} note={T("As fases 2 e 3 não são o foco de hoje: o modelo de escrow está sendo finalizado com parceiros e o crédito é planejado. A área abaixo é uma prévia funcional.", "Phases 2 and 3 are not today's focus: the escrow model is being finalised with partners and credit is planned. The area below is a working preview.", "阶段二和阶段三并非当前重点：托管模式正在与合作方敲定，融资尚在规划。下方为可操作的预览。")} spec={UW_SPECS.roadmap} />
      <div className="grid gap-3 md:grid-cols-3">{rm.phases.map((p) => <Panel key={p.n}><span className="grid h-8 w-8 place-items-center rounded-full bg-sunk font-bold">{p.n}</span><b className="mt-2 block text-[17px]">{TA(p.t)}</b><p className="mt-1 text-[13px] text-ink2">{TA(p.d)}</p><Chip tone={p.tone as "ok" | "warn" | "mute"} className="mt-2">{TA(p.st)}</Chip></Panel>)}</div>
      <SecHead title={T("Área de trabalho de escrow", "Escrow workspace", "托管工作区")} note={S.flags.escrow ? undefined : T("A rota de escrow está desligada em Provedores e sistema; a área é uma prévia.", "The escrow route is switched off in Providers and system; this area is a preview.", "托管通道已在“服务商与系统”中关闭；此处为预览。")} />
      <div className="grid gap-3 md:grid-cols-2">{S.escrows.map((e) => <Panel key={e.id} className="!p-4">
        <div className="flex items-center gap-2"><b>{e.id}</b><Chip tone={EST[e.status][1]}>{TA(EST[e.status][0])}</Chip><span className="ml-auto font-semibold tabular-nums">{fmt(e.amt, e.ccy)}</span></div>
        <p className="mt-1 text-[12.5px] text-ink2">{e.m} → {e.sid} · {T("condição: ", "condition: ", "条件：")}{TA(COND[e.cond])} · {T("prazo ", "due ", "期限 ")}{when(e.due)}</p>
        {e.rel && !e.rel.ok && <p className="mt-1 text-[12px] text-warn">{T("Pedido por ", "Requested by ", "申请人：")}{opName(e.rel.by)}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(e.status === "locked" || e.status === "await") && !e.rel && <Btn sm onClick={() => act(e.id, "req")}>{T("Pedir liberação", "Request release", "申请放款")}</Btn>}
          {e.rel && !e.rel.ok && <Btn sm v="primary" onClick={() => act(e.id, "ok")}>{T("Aprovar (2ª pessoa)", "Approve (2nd person)", "批准（第二人）")}</Btn>}
          {e.status === "dispute" && <><Btn sm onClick={() => act(e.id, "rel")}>{T("Liberar ao fornecedor", "Release to supplier", "放款给供应商")}</Btn><Btn sm v="danger" onClick={() => act(e.id, "ref")}>{T("Devolver ao lojista", "Return to merchant", "退回商户")}</Btn></>}
        </div></Panel>)}</div>
    </>
  );
}
