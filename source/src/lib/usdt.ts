/**
 * USDT Wallet: the new flow (Pix → GOWD BRL account → BRL→USDT → NexaPay USDT wallet → OwlTing / China rail payout),
 * ported from the "NexaPay Wallet · BR" dashboard. Two kinds of data:
 *  - UW_BASE: real-world reference data (rates, partner fees, rules, KYB and compliance duties, connectors, roadmap).
 *    Each key is a module "Update with Claude" can refresh with sourced patches (lib/claudeUpdate.ts).
 *  - the demo operating state (merchants, KYB cases, payments, Pix inflows…), kept in this browser and fully interactive.
 * Quotes always read the current reference rates, so an applied rates update moves every price on the page.
 */
import { record } from "./audit";
import { useSyncExternalStore } from "react";
import { T, TA, store, type L3 } from "./i18n";
import { dataOf } from "./claudeUpdate";

// ========== reference data (updatable) ==========
type Src = [string, string];
export const UW_BASE = {
  context: {
    cards: [
      { k: ["Modelo", "Model", "模式"], t: ["A NexaPay já opera este modelo na Argentina: a empresa recebe em moeda local, converte para USDT e mantém o saldo em uma carteira da NexaPay até pagar.", "NexaPay already runs this model in Argentina: the company collects in local currency, converts to USDT and holds the balance in a NexaPay wallet until it pays out.", "NexaPay 已在阿根廷运行这一模式：企业以本地货币收款，换成 USDT，并在 NexaPay 钱包中持有余额，直到付款。"] },
      { k: ["Problema", "Problem", "问题"], t: ["Hoje a conversão de BRL é feita à mão, por contrato de câmbio em banco, sem API. Cada pagamento depende de uma pessoa, e o saldo de cada lojista precisa ser controlado fora do sistema.", "Today the BRL conversion is done by hand, through a bank FX contract with no API. Every payment depends on a person, and each merchant's balance has to be tracked outside the system.", "目前 BRL 换汇靠人工通过银行外汇合同完成，没有 API。每笔付款都依赖人工，每个商户的余额也只能在系统外记录。"] },
      { k: ["Trilhos", "Rails", "通道"], t: ["Entrada por Pix em conta no nome da empresa na GOWD; saída em USD pela OwlTing ou em CNY pelo trilho próprio da NexaPay com bancos chineses.", "Money comes in by Pix to an account in the company's name at GOWD; it goes out in USD through OwlTing or in CNY through NexaPay's own rail with Chinese banks.", "资金通过 Pix 进入企业在 GOWD 的同名账户；出金经 OwlTing 以 USD 支付，或经 NexaPay 自有的中国银行通道以 CNY 支付。"] },
      { k: ["Objetivo", "Goal", "目标"], t: ["Aportar, converter e pagar no exterior com a mesma facilidade de um Pix, com cada movimento rastreável.", "Funding, converting and paying abroad should be as easy as Pix, with every movement traceable.", "充值、换汇和跨境付款应当像 Pix 一样简单，且每一笔资金变动都可追溯。"] },
      { k: ["Produto", "Product", "产品"], t: ["Uma conta em BRL no nome da empresa, um saldo em USDT por lojista e um console de operações.", "One BRL account in the company's name, one USDT balance per merchant, one operations console.", "一个企业同名 BRL 账户、每个商户一个 USDT 余额、一个运营控制台。"] },
      { k: ["Mercado", "Market", "市场"], t: ["O Pix processou cerca de 79,8 bilhões de transações e R$ 35 trilhões em 2025: o aporte precisa ser tão simples quanto ele.", "Pix handled about 79.8 billion transactions and BRL 35 trillion in 2025: funding has to feel as simple as that.", "2025 年 Pix 处理约 798 亿笔交易、35 万亿雷亚尔：充值体验需要同样简单。"] },
    ] as { k: L3; t: L3 }[],
  },
  rates: {
    asOf: "2026-12-17", usdBrl: 5.4, usdCny: 7.0, iofPct: 0.38,
    note: ["Valores de demonstração. Use Atualizar com Claude para trazer as cotações e o IOF atuais, com fonte.", "Demo values. Use Update with Claude to bring in current rates and the current IOF, with sources.", "演示数值。点击“用 Claude 更新”可获取带来源的最新汇率和 IOF 税率。"] as L3,
    fees: [
      { id: "owl-usd", n: ["OwlTing · off-ramp em USD", "OwlTing · USD off-ramp", "OwlTing · USD 出金"] as L3, bps: 7, fixUsd: 0 },
      { id: "owl-cn", n: ["OwlTing · para a China", "OwlTing · into China", "OwlTing · 付至中国"] as L3, bps: 22, fixUsd: 2 },
      { id: "rail", n: ["Trilho China NexaPay · CNY", "NexaPay China rail · CNY", "NexaPay 中国通道 · CNY"] as L3, bps: 4, fixUsd: 0 },
      { id: "pix", n: ["GOWD · custo por Pix recebido (BRL)", "GOWD · cost per Pix received (BRL)", "GOWD · 每笔 Pix 入账成本（BRL）"] as L3, bps: 0, fixUsd: 0.6 },
    ],
    src: [] as Src[],
  },
  rails: {
    list: [
      { id: "owl-usd", n: ["OwlTing · USD", "OwlTing · USD", "OwlTing · USD"] as L3, ccy: "USD", d: ["Off-ramp de USDT para USD na conta do fornecedor.", "Off-ramps USDT to USD into the supplier's account.", "将 USDT 出金为 USD 付入供应商账户。"] as L3, docs: ["Número do pedido", "Order number", "订单号"] as L3 },
      { id: "rail", n: ["Trilho China NexaPay", "NexaPay China rail", "NexaPay 中国通道"] as L3, ccy: "CNY", d: ["Converte USDT e paga CNY por bancos chineses.", "Converts USDT and pays CNY through Chinese banks.", "将 USDT 兑换并经中国的银行支付 CNY。"] as L3, docs: ["Contrato de importação e fatura comercial", "Import contract and commercial invoice", "进口合同与商业发票"] as L3 },
      { id: "owl-cn", n: ["OwlTing · China", "OwlTing · China", "OwlTing · 中国"] as L3, ccy: "CNY", d: ["Alternativa para CNY quando o trilho próprio não atende.", "Fallback for CNY when the own rail cannot take the payment.", "自有通道无法处理时的 CNY 备选。"] as L3, docs: ["Fatura comercial", "Commercial invoice", "商业发票"] as L3 },
    ],
  },
  rules: {
    capUsd: 100000,
    cap: ["Resolução BCB 521: pagamento internacional com stablecoin é operação de câmbio; teto de US$ 100.000 por pagamento quando a contraparte não é autorizada em câmbio.", "BCB Resolution 521: an international stablecoin payment is an FX operation; US$100,000 cap per payment when the counterparty is not FX-authorised.", "巴西央行第 521 号决议：稳定币跨境付款属于外汇业务；交易对手未获外汇许可时，单笔上限 10 万美元。"] as L3,
    items: [
      { k: "BCB 519 · 520 · 589", t: ["Só operar com instituições autorizadas pelo Banco Central. Desde 6 nov 2026, pedido protocolado não conta como autorização; em 4 dez, nenhum dos 120 pedidos de prestadoras tinha sido aprovado.", "Deal only with institutions authorised by the Central Bank. Since 6 Nov 2026 a filed request does not count as authorisation; on 4 Dec none of the 120 provider requests had been approved.", "只与获央行授权的机构合作。自 2026 年 11 月 6 日起，已提交申请不等于已获授权；截至 12 月 4 日，120 份服务商申请均未获批。"] as L3 },
      { k: "BCB 561", t: ["A rota com stablecoin não pode ser estruturada como eFX.", "The stablecoin route must not be structured as eFX.", "稳定币通道不得以 eFX 形式搭建。"] as L3 },
      { k: "BCB 575", t: ["Importadores não estão entre os titulares de conta em moeda estrangeira; por isso o saldo fica em USDT.", "Importers are not among the foreign-currency account holders; hence the balance sits in USDT.", "进口商不在外币账户持有人之列，因此余额以 USDT 持有。"] as L3 },
    ],
    src: [["BCB 521 and the US$100,000 limit, Finsiders", "https://finsidersbrasil.com.br/?p=351149"], ["BCB 589 and the 6 Nov 2026 rule, Capital Aberto", "https://capitalaberto.com.br/regulacao/2026/10/prazo-do-bc-aperta-cerco-sobre-ativos-virtuais"], ["Provider requests on 4 Dec 2026, Vault Capital", "https://vaultcapital.com.br/blog/corretoras-cripto-no-banco-central-pedidos-e-autorizacoes"]] as Src[],
  },
  kyb: {
    docs: [["Contrato social", "Articles of association", "公司章程"], ["Documento do pagador autorizado", "Authorised payer ID", "授权付款人身份证件"], ["Comprovante de endereço", "Proof of address", "地址证明"]] as L3[],
    checks: [["CNPJ ativo na Receita Federal", "Active CNPJ at the federal tax registry", "联邦税务登记 CNPJ 有效"], ["Sócios e beneficiários finais declarados", "Owners and beneficial owners declared", "已申报股东和最终受益人"], ["Triagem de sanções por nome", "Name-based sanctions screening", "按名称进行制裁筛查"], ["Pagador autorizado: só aportes da conta da própria empresa", "Authorised payer: funding only from the company's own account", "授权付款人：仅接受企业自身账户充值"]] as L3[],
  },
  comp: {
    duties: [
      { k: ["Informar operações ao BCB", "Report operations to the BCB", "向巴西央行报告业务"] as L3, d: ["Pagamentos internacionais com stablecoin são câmbio e são informados ao Banco Central (BCB 521).", "International stablecoin payments are FX and are reported to the Central Bank (BCB 521).", "稳定币跨境付款属于外汇，须向央行报告（第 521 号决议）。"] as L3 },
      { k: ["Contrapartes autorizadas", "Authorised counterparties", "持牌交易对手"] as L3, d: ["Conferir cada provedor de câmbio na lista do Banco Central antes de enviar BRL (BCB 519 e 520).", "Check each FX provider on the Central Bank's list before sending it BRL (BCB 519 and 520).", "向换汇服务商汇出 BRL 前，先在央行名单上核实（第 519、520 号决议）。"] as L3 },
      { k: ["Comunicar operações suspeitas", "Report suspicious activity", "报告可疑交易"] as L3, d: ["Comunicar ao COAF, a unidade de inteligência financeira do Brasil, quando houver indício de lavagem.", "Report to COAF, Brazil's financial intelligence unit, when there are signs of money laundering.", "发现洗钱迹象时向巴西金融情报机构 COAF 报告。"] as L3 },
      { k: ["Custódia", "Custody", "托管"] as L3, d: ["Qual entidade custodia USDT de lojistas brasileiros, e com qual licença, ainda é questão aberta: ouvir o jurídico.", "Which entity holds USDT for Brazilian merchants, and under which licence, is still open: get counsel's view.", "由哪个主体、依据何种牌照为巴西商户托管 USDT 仍待确定：需征求律师意见。"] as L3 },
    ],
  },
  conns: {
    list: [
      { k: "br", n: ["GOWD · contas em BRL e Pix (BaaS)", "GOWD · BRL accounts and Pix (BaaS)", "GOWD · BRL 账户与 Pix（BaaS）"] as L3, st: "up", ms: 182 },
      { k: "fx", n: ["Câmbio BRL → USDT · Banco BS2, manual; provedor com API a escolher", "FX BRL → USDT · Banco BS2, manual; API provider to choose", "换汇 BRL → USDT · Banco BS2 人工处理；API 服务商待定"] as L3, st: "manual", ms: 0 },
      { k: "cn", n: ["OwlTing · off-ramp em USD (7 bps) e China (22 bps + US$ 2)", "OwlTing · USD off-ramp (7 bps) and China (22 bps + US$2)", "OwlTing · USD 出金（7 个基点）与中国付款（22 个基点 + 2 美元）"] as L3, st: "up", ms: 347 },
      { k: "rail", n: ["Trilho China NexaPay · CNY por bancos chineses (4 bps, exige contrato de importação)", "NexaPay China rail · CNY through Chinese banks (4 bps, needs the import contract)", "NexaPay 中国通道 · 经中国的银行支付 CNY（4 个基点，需进口合同）"] as L3, st: "up", ms: 265 },
      { k: "chain", n: ["Carteira USDT · NexaPay Fintech LLC (on-chain)", "USDT wallet · NexaPay Fintech LLC (on-chain)", "USDT 钱包 · NexaPay Fintech LLC（链上）"] as L3, st: "up", ms: 120 },
      { k: "kyb", n: ["Cadastro de empresas e triagem de sanções", "Company registry and sanctions screening", "企业登记与制裁筛查"] as L3, st: "up", ms: 96 },
      { k: "esc", n: ["Provedor de escrow licenciado", "Licensed escrow provider", "持牌托管服务商"] as L3, st: "planned", ms: 0 },
    ],
  },
  roadmap: {
    phases: [
      { n: "1", t: ["Pagar", "Pay", "支付"] as L3, d: ["Conta na GOWD, conversão BRL → USDT, carteira com saldo por lojista, repasses em USD e CNY", "GOWD account, BRL → USDT conversion, wallet with a balance per merchant, USD and CNY payouts", "GOWD 账户、BRL → USDT 换汇、按商户记账的钱包、USD 和 CNY 付款"] as L3, st: ["Foco de hoje", "Today's focus", "当前重点"] as L3, tone: "ok" },
      { n: "2", t: ["Proteger", "Protect", "保障"] as L3, d: ["Fundos em custódia, liberação por condições, tratamento de disputas", "Funds held in custody, release on conditions, dispute handling", "资金托管、按条件放款、争议处理"] as L3, st: ["Modelo sendo finalizado com parceiros", "Model being finalised with partners", "模式正与合作方敲定"] as L3, tone: "warn" },
      { n: "3", t: ["Financiar", "Finance", "融资"] as L3, d: ["Baseado no histórico comercial, com credores parceiros, crédito para lojistas", "Built on trade records, with partner lenders, credit for merchants", "基于贸易记录，与合作放款机构一起为商户提供信贷"] as L3, st: ["Planejado", "Planned", "规划中"] as L3, tone: "mute" },
    ],
  },
};
export type UwBase = typeof UW_BASE;
export type UwKey = keyof UwBase;
export const ref = <K extends UwKey>(k: K): UwBase[K] => dataOf("uw-" + k, UW_BASE[k]);

// ========== demo operating state ==========
export type OpK = "A" | "B" | "C" | "D";
export const UOPS: { id: OpK; role: L3 }[] = [
  { id: "A", role: ["Analista de KYB e operações", "KYB & operations analyst", "KYB 与运营分析师"] },
  { id: "B", role: ["Compliance", "Compliance officer", "合规官"] },
  { id: "C", role: ["Tesouraria", "Treasury", "资金管理"] },
  { id: "D", role: ["Administrador", "Administrator", "管理员"] },
];
export const UPERMS = {
  kyb: { ops: ["A", "B"], l: ["Revisão de KYB", "KYB review", "KYB 审核"] }, pay: { ops: ["A", "C"], l: ["Pagamentos e exceções", "Payments and exceptions", "付款与异常"] },
  fx: { ops: ["C"], l: ["Câmbio e tarifas", "FX and fees", "汇率与费用"] }, lim: { ops: ["C", "D"], l: ["Limites: propor mudança", "Limits: propose change", "限额：提出修改"] },
  limok: { ops: ["B", "D"], l: ["Limites: revisar mudança", "Limits: review change", "限额：审核修改"] }, recon: { ops: ["C"], l: ["Fundos e conciliação", "Funds and reconciliation", "资金与对账"] },
  comp: { ops: ["B"], l: ["Alertas de compliance", "Compliance alerts", "合规预警"] }, esc: { ops: ["A", "B", "C"], l: ["Escrow: pedir e aprovar liberação", "Escrow: request and approve release", "托管：申请与批准放款"] },
  sys: { ops: ["D"], l: ["Provedores e sistema", "Providers and system", "服务商与系统"] },
} as const;
export type UPerm = keyof typeof UPERMS;
export const SUP = [
  { id: "SZ-88421", en: "Shenzhen Brightway Demo Trading Co., Ltd.", zh: "深圳明途示例贸易有限公司", kyb: "verified", ccy: ["USD", "CNY"] },
  { id: "NB-30517", en: "Ningbo Harbor Demo Import & Export Co., Ltd.", zh: "宁波港湾示例进出口有限公司", kyb: "verified", ccy: ["USD"] },
  { id: "GZ-71290", en: "Guangzhou Pearl Demo Electronics Co., Ltd.", zh: "广州珠江示例电子有限公司", kyb: "pending", ccy: ["USD", "CNY"] },
];
export const SIM_CO = "Horizonte Demo Importações Ltda";
const H = 3600e3, D = 24 * H;
export type Risk = "high" | "medium" | "low";
export interface Kyb { id: string; co: string; cnpj: string; risk: Risk; due: number; status: "pending" | "second" | "info" | "approved" | "rejected"; act: L3; city: string; owners: { n: string; p: number; ubo: boolean }[]; payer: string; docs: boolean[]; sanc: "clear" | "potential"; first?: OpK; mine?: boolean }
export type PSt = "processing" | "review" | "docs" | "timeout" | "completed" | "returned" | "refunded";
export interface Pay { id: string; m: string; sid: string; ccy: "USD" | "CNY"; amt: number; debit: number; rate: number; fee: number; margin: number; order: string; inv: boolean; status: PSt; stage: number; t: number[]; at: number; mine?: boolean }
export interface Exc { id: string; type: "return" | "timeout" | "docs"; pay: string; note: L3; status: "open" | "done"; at: number; how?: string; by?: OpK }
export interface Pix { id: string; payer: string; brl: number; at: number; status: "matched" | "unmatched" | "returned" }
export interface Rev { ref: string; ccy: "BRL" | "USD"; fee: number; fx: number; at: number }
export interface Alert { id: string; sev: "high" | "med"; txt: L3; go: string; status: "open" | "closed" }
export interface Audit { t: number; op: OpK | "S"; a: L3; ref: string }
export interface Esc { id: string; m: string; sid: string; ccy: "USD" | "CNY"; amt: number; cond: "bl" | "insp"; status: "locked" | "await" | "dispute" | "done"; due: number; rel: { by: OpK; ok?: OpK } | null; at: number }
export interface Route { spread: number; fee: number; valid: number }
export interface Quote { brl: number; tax: number; fee: number; net: number; rate: number; usdt: number; margin: number; exp: number }
export interface Sim { step: number; cnpj: string; caseId: string | null; acct: boolean; bal: { BRL: number; USDT: number }; fund: number; quote: Quote | null; sidIn: string; sup: string | null; ccy: "USD" | "CNY"; usdPrice: number; order: string; inv: boolean; last: string | null; txs: { t: number; k: L3; ccy: string; amt: number; st: string }[] }
export interface UState {
  v: 1; op: OpK; routes: { fund: Route; usd: Route; cny: Route }; share: number;
  limits: { tier: string; ccy: "USD" | "CNY"; perTx: number; daily: number }[]; limReq: { id: string; tier: string; ccy: "USD" | "CNY"; perTx: number; daily: number; by: OpK; status: "pending" | "approved" | "rejected"; at: number }[];
  kyb: Kyb[]; payments: Pay[]; exceptions: Exc[]; pix: Pix[]; rev: Rev[]; partners: { br: { brl: number; usdt: number }; cn: { usdt: number; cny: number } };
  alerts: Alert[]; audit: Audit[]; flags: { fund: boolean; payUSD: boolean; payCNY: boolean; escrow: boolean; finance: boolean }; keys: Record<string, number>;
  wallet: { fees: number; merch: { name: string; usdt: number }[] }; escrows: Esc[]; sim: Sim; seq: Record<string, number>;
}

// ========== pricing (always on the current reference rates) ==========
export function quoteFund(S: UState, brl: number): Quote {
  const R = ref("rates"), r = S.routes.fund, tax = (brl * R.iofPct) / 100, fee = (brl * r.fee) / 100, net = brl - tax - fee;
  const rate = R.usdBrl * (1 + r.spread / 100), usdt = net / rate;
  return { brl, tax, fee, net, rate, usdt, margin: net - usdt * R.usdBrl, exp: Date.now() + r.valid * 60e3 };
}
export function quotePay(S: UState, ccy: "USD" | "CNY", amt: number) {
  const R = ref("rates");
  if (ccy === "USD") { const r = S.routes.usd, fee = (amt * r.fee) / 100; return { rate: 1, fee, debit: amt + fee, margin: 0, spread: 0, feePct: r.fee }; }
  const r = S.routes.cny, rate = R.usdCny * (1 - r.spread / 100), fx = amt / rate, fee = (fx * r.fee) / 100;
  return { rate, fee, debit: fx + fee, margin: fx - amt / R.usdCny, spread: r.spread, feePct: r.fee };
}
const feeOf = (id: string) => ref("rates").fees.find((f) => f.id === id);
/** NexaPay's own cost for a payout: OwlTing for USD, the China rail for CNY. */
export const payoutCost = (p: Pay) => { const f = feeOf(p.ccy === "USD" ? "owl-usd" : "rail"); return f ? (p.debit * f.bps) / 1e4 + f.fixUsd : 0; };

// ========== seed ==========
function seed(): UState {
  const n = Date.now();
  const S: UState = {
    v: 1, op: "A", share: 50,
    routes: { fund: { spread: 0.8, fee: 0.5, valid: 15 }, usd: { spread: 0, fee: 0.35, valid: 15 }, cny: { spread: 0.45, fee: 0.35, valid: 15 } },
    limits: [
      { tier: "Starter", ccy: "USD", perTx: 10000, daily: 25000 }, { tier: "Starter", ccy: "CNY", perTx: 70000, daily: 175000 },
      { tier: "Standard", ccy: "USD", perTx: 50000, daily: 150000 }, { tier: "Standard", ccy: "CNY", perTx: 350000, daily: 1050000 },
      { tier: "Plus", ccy: "USD", perTx: 100000, daily: 750000 }, { tier: "Plus", ccy: "CNY", perTx: 700000, daily: 5250000 }],
    limReq: [],
    kyb: [
      { id: "K-1043", co: "TecnoPorto Importações Demo S.A.", cnpj: "22.333.444/0001-55", risk: "high", due: n + 20 * H, status: "pending", act: ["Importação de componentes eletrônicos", "Import of electronic components", "电子元件进口"], city: "Itajaí/SC", owners: [{ n: "Holding demo", p: 55, ubo: false }, { n: "Sócio demo 3", p: 45, ubo: true }], payer: "Pagador autorizado demo 2", docs: [true, true, true], sanc: "potential" },
      { id: "K-1042", co: "Casa Verde Comércio Demo Ltda", cnpj: "11.222.333/0001-44", risk: "low", due: n + 2 * D, status: "pending", act: ["Comércio atacadista de utilidades domésticas", "Wholesale of household goods", "家居用品批发"], city: "Curitiba/PR", owners: [{ n: "Sócio demo 1", p: 60, ubo: true }, { n: "Sócio demo 2", p: 40, ubo: true }], payer: "Pagador autorizado demo 1", docs: [true, true, true], sanc: "clear" },
      { id: "K-1044", co: "Litoral Peças Demo Ltda", cnpj: "33.444.555/0001-66", risk: "medium", due: n + 3 * D, status: "info", act: ["Comércio de autopeças", "Auto parts trade", "汽车配件贸易"], city: "Santos/SP", owners: [{ n: "Sócio demo 4", p: 100, ubo: true }], payer: "Pagador autorizado demo 3", docs: [true, true, false], sanc: "clear" },
      { id: "K-1040", co: "Importadora Aurora Demo Ltda", cnpj: "44.555.666/0001-77", risk: "low", due: n - 6 * D, status: "approved", act: ["Importação de bens de consumo", "Import of consumer goods", "消费品进口"], city: "São Paulo/SP", owners: [{ n: "Sócio demo 5", p: 70, ubo: true }, { n: "Sócio demo 6", p: 30, ubo: true }], payer: "Pagador autorizado demo 4", docs: [true, true, true], sanc: "clear" },
      { id: "K-1041", co: "Delta Sul Trading Demo Ltda", cnpj: "55.666.777/0001-88", risk: "high", due: n - 4 * D, status: "rejected", act: ["Comércio em geral", "General trade", "综合贸易"], city: "Porto Alegre/RS", owners: [{ n: "Sócio demo 7", p: 100, ubo: true }], payer: "Pagador autorizado demo 5", docs: [true, false, false], sanc: "clear" },
    ],
    payments: [], exceptions: [], pix: [], rev: [],
    partners: { br: { brl: 611830, usdt: 240000 }, cn: { usdt: 180000, cny: 950000 } },
    alerts: [
      { id: "A-1", sev: "high", txt: ["Triagem de sanções: possível correspondência por semelhança de nome em TecnoPorto (K-1043).", "Sanctions screening: potential name-similarity match on TecnoPorto (K-1043).", "制裁筛查：TecnoPorto（K-1043）存在名称相似的潜在匹配。"], go: "kyb", status: "open" },
      { id: "A-2", sev: "med", txt: ["P-2303: primeiro pagamento a um fornecedor novo acima do tíquete habitual do cliente.", "P-2303: first payment to a new supplier above the customer's usual ticket.", "P-2303：首次向新供应商付款，金额高于客户通常水平。"], go: "payments", status: "open" },
      { id: "A-3", sev: "med", txt: ["Duas entradas Pix do mesmo pagador pouco abaixo do teto por transação em 1 hora.", "Two Pix inflows from the same payer just below the per-transaction cap within 1 hour.", "同一付款人 1 小时内两笔 Pix 入账，金额略低于单笔上限。"], go: "funds", status: "open" },
    ],
    audit: [
      { t: n - 7 * D, op: "A", a: ["KYB aprovado", "KYB approved", "KYB 已批准"], ref: "K-1040" },
      { t: n - 5 * D, op: "B", a: ["KYB rejeitado", "KYB rejected", "KYB 已拒绝"], ref: "K-1041" },
      { t: n - 20 * H, op: "A", a: ["KYB: informação solicitada", "KYB: information requested", "KYB：已要求补充信息"], ref: "K-1044" },
      { t: n - 12 * D, op: "D", a: ["Chave de API rotacionada", "API key rotated", "API 密钥已轮换"], ref: "kyb" },
    ],
    flags: { fund: true, payUSD: true, payCNY: true, escrow: false, finance: false },
    keys: { br: n - 40 * D, cn: n - 95 * D, rail: n - 20 * D, chain: n - 30 * D, kyb: n - 12 * D },
    wallet: { fees: 1312.4, merch: [{ name: "Importadora Aurora Demo Ltda", usdt: 48200 }, { name: "Mercantil Ipê Demo Ltda", usdt: 21750.5 }] },
    escrows: [
      { id: "S-3001", m: "Importadora Aurora Demo Ltda", sid: "SZ-88421", ccy: "USD", amt: 42000, cond: "bl", status: "locked", due: n + 12 * D, rel: null, at: n - 2 * D },
      { id: "S-3002", m: "Mercantil Ipê Demo Ltda", sid: "NB-30517", ccy: "USD", amt: 15500, cond: "insp", status: "await", due: n + 3 * D, rel: null, at: n - 9 * D },
      { id: "S-2999", m: "Mercantil Ipê Demo Ltda", sid: "SZ-88421", ccy: "CNY", amt: 210000, cond: "insp", status: "dispute", due: n - D, rel: null, at: n - 20 * D },
      { id: "S-3000", m: "Importadora Aurora Demo Ltda", sid: "SZ-88421", ccy: "USD", amt: 27300, cond: "bl", status: "done", due: n - 5 * D, rel: { by: "A", ok: "B" }, at: n - 25 * D },
    ],
    sim: { step: 1, cnpj: "", caseId: null, acct: false, bal: { BRL: 0, USDT: 0 }, fund: 60000, quote: null, sidIn: "", sup: null, ccy: "USD", usdPrice: 10000, order: "", inv: false, last: null, txs: [] },
    seq: { k: 1045, p: 2308, e: 4, x: 5006, l: 1 },
  };
  const P = (id: string, m: string, sid: string, ccy: "USD" | "CNY", amt: number, status: PSt, stage: number, ago: number) => {
    const q = quotePay(S, ccy, amt), at = n - ago * H, t = [at, at + 60e3, stage >= 2 ? at + 20 * 60e3 : 0, stage >= 3 ? at + 95 * 60e3 : 0];
    S.payments.push({ id, m, sid, ccy, amt, debit: q.debit, rate: q.rate, fee: q.fee, margin: q.margin, order: "PO-" + id.slice(2), inv: status !== "docs", status, stage, t, at });
    if (status === "completed") S.rev.push({ ref: id, ccy: "USD", fee: q.fee, fx: q.margin, at: t[3] });
  };
  P("P-2307", "Importadora Aurora Demo Ltda", "NB-30517", "USD", 5400, "timeout", 2, 7);
  P("P-2301", "Importadora Aurora Demo Ltda", "SZ-88421", "USD", 10000, "completed", 3, 5);
  P("P-2304", "Importadora Aurora Demo Ltda", "SZ-88421", "CNY", 182000, "docs", 1, 4);
  P("P-2303", "Mercantil Ipê Demo Ltda", "NB-30517", "USD", 24500, "review", 1, 3);
  P("P-2302", "Importadora Aurora Demo Ltda", "SZ-88421", "CNY", 70000, "processing", 2, 2);
  P("P-2305", "Mercantil Ipê Demo Ltda", "NB-30517", "USD", 8200, "processing", 1, 1);
  P("P-2306", "Mercantil Ipê Demo Ltda", "SZ-88421", "CNY", 35000, "returned", 2, 26);
  P("P-2299", "Importadora Aurora Demo Ltda", "SZ-88421", "CNY", 126000, "completed", 3, 30);
  P("P-2298", "Mercantil Ipê Demo Ltda", "NB-30517", "USD", 18000, "completed", 3, 33);
  S.exceptions = [
    { id: "E-1", type: "return", pay: "P-2306", note: ["Conta do beneficiário recusou o crédito; valor devolvido pelo parceiro.", "Beneficiary account refused the credit; amount returned by the partner.", "收款账户拒收，款项已由合作方退回。"], status: "open", at: n - 22 * H },
    { id: "E-2", type: "timeout", pay: "P-2307", note: ["Sem confirmação do provedor dentro do prazo esperado.", "No confirmation from the provider within the expected time.", "服务商未在预期时间内确认。"], status: "open", at: n - 5 * H },
    { id: "E-3", type: "docs", pay: "P-2304", note: ["Falta: fatura comercial.", "Missing: commercial invoice.", "缺少：商业发票。"], status: "open", at: n - 4 * H },
  ];
  const X = (id: string, payer: string, brl: number, ago: number, status: Pix["status"]) => { S.pix.push({ id, payer, brl, at: n - ago * H, status }); if (status === "matched") { const q = quoteFund(S, brl); S.rev.push({ ref: id, ccy: "BRL", fee: q.fee, fx: q.margin, at: n - ago * H }); } };
  X("X-5005", "Mercantil Ipê Demo Ltda", 44280, 1.2, "matched");
  X("X-5004", "Pagador não identificado (demo)", 1250, 2.5, "unmatched");
  X("X-5003", "Importadora Aurora Demo Ltda", 380000, 4.5, "matched");
  X("X-5002", "Mercantil Ipê Demo Ltda", 132300, 3.4, "matched");
  X("X-5001", "Importadora Aurora Demo Ltda", 54000, 5.5, "matched");
  return S;
}

// ========== store ==========
const KEY = "nxp-usdt-v1";
let S: UState = (() => { try { const o = JSON.parse(store.get(KEY) || "null"); if (o && o.v === 1 && o.sim && Array.isArray(o.payments)) return o; } catch { /* seed */ } return seed(); })();
let ver = 0; const subs = new Set<() => void>();
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function useU() { useSyncExternalStore(sub, () => ver); return S; }
export const getU = () => S;
export function commitU() { store.set(KEY, JSON.stringify(S)); ver++; subs.forEach((f) => f()); }
export function resetU() { S = seed(); commitU(); }
export const can = (p: UPerm) => (UPERMS[p].ops as readonly string[]).includes(S.op);
export const roleOf = (op: string) => { const o = UOPS.find((x) => x.id === op); return o ? TA(o.role) : T("Sistema", "System", "系统"); };
export const opName = (op: string) => (op === "S" ? T("Sistema", "System", "系统") : T("Op. ", "Op. ", "操作员 ") + op + " · " + roleOf(op));
export function log(a: L3, refId: string, sys = false) { S.audit.unshift({ t: Date.now(), op: sys ? "S" : S.op, a, ref: refId }); if (S.audit.length > 300) S.audit.length = 300; if (!sys) record("action", a[0], refId); }
export const nextId = (k: string, pre: string) => pre + "-" + S.seq[k]++;

// ========== derived ==========
const RK: Record<Risk, number> = { high: 0, medium: 1, low: 2 };
const isToday = (ts: number) => new Date(ts).toDateString() === new Date().toDateString();
export const kybOpen = () => S.kyb.filter((k) => ["pending", "second", "info"].includes(k.status)).sort((a, b) => RK[a.risk] - RK[b.risk] || a.due - b.due);
export const inFlight = () => S.payments.filter((p) => ["processing", "review", "docs", "timeout"].includes(p.status));
export const excOpen = () => S.exceptions.filter((e) => e.status === "open");
export const walletRows = (): [string, number][] => [...S.wallet.merch.map((m) => [m.name, m.usdt] as [string, number]), [SIM_CO + " · " + T("simulador", "simulator", "模拟器"), S.sim.bal.USDT], [T("Tarifas NexaPay", "NexaPay fees", "NexaPay 费用"), S.wallet.fees]];
export const walletLedger = () => walletRows().reduce((s, r) => s + r[1], 0);
export function today() {
  const tp = S.payments.filter((p) => isToday(p.at) && !["returned", "refunded"].includes(p.status));
  return {
    brl: S.pix.filter((x) => isToday(x.at) && x.status !== "returned").reduce((s, x) => s + x.brl, 0),
    usd: tp.filter((p) => p.ccy === "USD").reduce((s, p) => s + p.amt, 0), cny: tp.filter((p) => p.ccy === "CNY").reduce((s, p) => s + p.amt, 0),
    kyb: kybOpen().length, flight: inFlight().length, wallet: walletLedger(), diffs: recon().diffs.length,
  };
}
export function limitCheck(m: string, tier: string, ccy: "USD" | "CNY", amt: number): string | null {
  const L = S.limits.find((l) => l.tier === tier && l.ccy === ccy); if (!L) return null;
  const cap = ref("rules").capUsd, usd = ccy === "CNY" ? amt / ref("rates").usdCny : amt;
  if (usd > cap) return TA(ref("rules").cap);
  if (amt > L.perTx) return T("Acima do teto por transação do nível ", "Above the per-transaction cap for tier ", "超过等级单笔上限：") + tier + ": " + L.perTx.toLocaleString() + " " + ccy + ".";
  const used = S.payments.filter((p) => p.m === m && p.ccy === ccy && isToday(p.at) && !["returned", "refunded"].includes(p.status)).reduce((s, p) => s + p.amt, 0);
  if (used + amt > L.daily) return T("Ultrapassa o teto diário do nível ", "Exceeds the daily cap for tier ", "超过等级每日上限：") + tier + ": " + L.daily.toLocaleString() + " " + ccy + ".";
  return null;
}
export function recon() {
  const sum = <X,>(a: X[], f: (x: X) => number) => a.reduce((s, x) => s + f(x), 0);
  const pixL = sum(S.pix.filter((x) => x.status === "matched"), (x) => x.brl), pixP = sum(S.pix.filter((x) => x.status !== "returned"), (x) => x.brl);
  const sent = (c: string) => S.payments.filter((p) => p.ccy === c && p.stage >= 2 && p.status !== "refunded");
  const okP = (c: string) => S.payments.filter((p) => p.ccy === c && p.stage >= 2 && ["completed", "processing", "review", "docs"].includes(p.status));
  const lines = [
    { k: ["Entradas Pix (BRL) · GOWD", "Pix inflows (BRL) · GOWD", "Pix 入账（BRL）· GOWD"] as L3, ccy: "BRL", led: pixL, par: pixP },
    { k: ["Repasses em USD · OwlTing", "USD payouts · OwlTing", "USD 付款 · OwlTing"] as L3, ccy: "USD", led: sum(sent("USD"), (p) => p.amt), par: sum(okP("USD"), (p) => p.amt) },
    { k: ["Repasses em CNY · trilho China", "CNY payouts · China rail", "CNY 付款 · 中国通道"] as L3, ccy: "CNY", led: sum(sent("CNY"), (p) => p.amt), par: sum(okP("CNY"), (p) => p.amt) },
    { k: ["Carteira USDT · razão vs. on-chain", "USDT wallet · ledger vs on-chain", "USDT 钱包 · 账本与链上"] as L3, ccy: "USDT", led: walletLedger(), par: walletLedger() },
  ];
  const diffs: { ref: string; ccy: string; amt: number; txt: L3 }[] = [];
  S.pix.filter((x) => x.status === "unmatched").forEach((x) => diffs.push({ ref: x.id, ccy: "BRL", amt: x.brl, txt: [x.payer + ": entrada Pix sem cliente correspondente.", x.payer + ": Pix inflow with no matching customer.", x.payer + "：Pix 入账没有对应的客户。"] }));
  S.payments.filter((p) => p.stage >= 2 && (p.status === "returned" || p.status === "timeout")).forEach((p) => diffs.push({ ref: p.id, ccy: p.ccy, amt: p.amt, txt: p.status === "returned" ? ["Enviado no razão, devolvido pelo parceiro: estorno ainda não lançado.", "Sent in the ledger, returned by the partner: refund not yet booked.", "账本已记发出，合作方已退回：退款尚未入账。"] : ["Enviado no razão, sem confirmação no extrato do parceiro.", "Sent in the ledger, no confirmation in the partner statement.", "账本已记发出，合作方对账单无确认。"] }));
  return { lines, diffs };
}
export function revPool() {
  const r = { BRL: { fee: 0, fx: 0, cost: 0, n: 0, pool: 0 }, USD: { fee: 0, fx: 0, cost: 0, n: 0, pool: 0 } };
  S.rev.forEach((e) => { const b = r[e.ccy]; b.fee += e.fee; b.fx += e.fx; b.n++; });
  r.BRL.cost = r.BRL.n * (feeOf("pix")?.fixUsd ?? 0.6);
  r.USD.cost = S.rev.filter((e) => e.ccy === "USD").reduce((s, e) => { const p = S.payments.find((x) => x.id === e.ref); return s + (p ? payoutCost(p) : 0); }, 0);
  r.BRL.pool = r.BRL.fee + r.BRL.fx - r.BRL.cost; r.USD.pool = r.USD.fee + r.USD.fx - r.USD.cost;
  return r;
}
export function actions() {
  const a: { pri: number; t: string; d: string; go: string }[] = [];
  kybOpen().forEach((k) => { if (k.status !== "info") a.push({ pri: k.risk === "high" ? 1 : 2, t: (k.status === "second" ? T("KYB aguardando segundo revisor: ", "KYB awaiting second reviewer: ", "KYB 待第二审核人：") : T("Revisar KYB: ", "Review KYB: ", "审核 KYB：")) + k.co, d: k.id + " · " + k.city, go: "kyb" }); });
  excOpen().forEach((e) => a.push({ pri: e.type === "docs" ? 2 : 1, t: T("Exceção ", "Exception ", "异常 ") + e.id + " · " + e.pay, d: TA(e.note), go: "exc" }));
  S.payments.filter((p) => p.status === "review").forEach((p) => a.push({ pri: 2, t: T("Pagamento em revisão: ", "Payment under review: ", "审核中的付款：") + p.id, d: p.m + " · " + p.amt.toLocaleString() + " " + p.ccy, go: "payments" }));
  S.pix.filter((x) => x.status === "unmatched").forEach((x) => a.push({ pri: 2, t: T("Diferença de conciliação: ", "Reconciliation difference: ", "对账差异：") + x.id, d: x.brl.toLocaleString() + " BRL · " + x.payer, go: "funds" }));
  S.limReq.filter((r) => r.status === "pending").forEach((r) => a.push({ pri: 2, t: T("Mudança de limite aguardando revisão", "Limit change awaiting review", "限额修改待审核"), d: r.tier + " · " + r.ccy, go: "limits" }));
  S.alerts.filter((x) => x.status === "open" && x.sev === "high").forEach((x) => a.push({ pri: 1, t: T("Alerta de risco alto", "High-risk alert", "高风险预警"), d: TA(x.txt), go: "comp" }));
  S.escrows.filter((e) => e.status === "dispute" || (e.rel && !e.rel.ok)).forEach((e) => a.push({ pri: e.status === "dispute" ? 1 : 2, t: (e.status === "dispute" ? T("Escrow em disputa: ", "Escrow in dispute: ", "托管争议：") : T("Liberação aguardando 2ª aprovação: ", "Release awaiting 2nd approval: ", "放款待第二次批准：")) + e.id, d: e.m, go: "phases" }));
  Object.entries(S.keys).forEach(([k, t]) => { const d = Math.floor((Date.now() - t) / D); if (d > 90) a.push({ pri: 3, t: T("Rotação de chave vencida", "Key rotation overdue", "密钥轮换已逾期"), d: k + " · " + d + T(" dias", " days", " 天"), go: "sys" }); });
  return a.sort((x, y) => x.pri - y.pri);
}

// ========== actions ==========
export function kybDecide(id: string, what: "approve" | "info" | "reject"): string | null {
  const k = S.kyb.find((x) => x.id === id); if (!k) return null;
  if (what === "approve") {
    if (k.risk === "high" && k.status !== "second") { k.status = "second"; k.first = S.op; log(["KYB: 1ª aprovação, aguarda segundo revisor", "KYB: first approval, awaiting second reviewer", "KYB：第一次批准，待第二审核人"], id); commitU(); return T("Risco alto: precisa de um segundo revisor diferente.", "High risk: a different second reviewer must approve.", "高风险：需另一名审核人第二次批准。"); }
    if (k.status === "second" && k.first === S.op) return T("Regra de duas pessoas: outro revisor precisa aprovar.", "Two-person rule: another reviewer must approve.", "双人规则：须由另一名审核人批准。");
    k.status = "approved"; log(["KYB aprovado", "KYB approved", "KYB 已批准"], id);
  } else if (what === "info") { k.status = "info"; log(["KYB: informação solicitada", "KYB: information requested", "KYB：已要求补充信息"], id); }
  else { k.status = "rejected"; log(["KYB rejeitado", "KYB rejected", "KYB 已拒绝"], id); }
  commitU(); return null;
}
export function payAdvance(id: string) {
  const p = S.payments.find((x) => x.id === id); if (!p) return;
  if (p.status === "review") { p.status = "processing"; log(["Pagamento aprovado na revisão", "Payment approved in review", "付款审核通过"], id); }
  else if (p.status === "docs") { p.inv = true; p.status = "processing"; log(["Documentos recebidos", "Documents received", "已收到单据"], id); const e = S.exceptions.find((x) => x.pay === id && x.status === "open" && x.type === "docs"); if (e) { e.status = "done"; e.how = "docs"; e.by = S.op; } }
  else if (p.status === "processing") {
    p.stage = Math.min(3, p.stage + 1); p.t[p.stage] = Date.now();
    if (p.stage === 3) { p.status = "completed"; S.rev.push({ ref: id, ccy: "USD", fee: p.fee, fx: p.margin, at: Date.now() }); log(["Repasse concluído", "Payout completed", "付款完成"], id, true); }
  }
  syncSim(p); commitU();
}
export function excResolve(id: string, how: "retry" | "refund" | "docs") {
  const e = S.exceptions.find((x) => x.id === id); if (!e) return;
  const p = S.payments.find((x) => x.id === e.pay);
  if (how === "refund" && p) { p.status = "refunded"; const m = S.wallet.merch.find((x) => x.name === p.m); if (p.mine) S.sim.bal.USDT += p.debit; else if (m) m.usdt += p.debit; log(["Exceção resolvida: estorno ao lojista", "Exception resolved: refund to merchant", "异常已处理：退款给商户"], p.id); }
  else if (how === "retry" && p) { p.status = "processing"; p.t[2] = Date.now(); log(["Exceção resolvida: reenvio ao provedor", "Exception resolved: resent to provider", "异常已处理：重新发送至服务商"], p.id); }
  else if (how === "docs" && p) { p.inv = true; p.status = "processing"; log(["Exceção resolvida: documentos recebidos", "Exception resolved: documents received", "异常已处理：已收到单据"], p.id); }
  e.status = "done"; e.how = how; e.by = S.op; if (p) syncSim(p); commitU();
}
function syncSim(p: Pay) { if (p.mine) { const tx = S.sim.txs.find((t) => t.k[1].includes(p.id)); if (tx) tx.st = p.status; } }
export const simCase = () => (S.sim.caseId ? S.kyb.find((k) => k.id === S.sim.caseId) : undefined);
