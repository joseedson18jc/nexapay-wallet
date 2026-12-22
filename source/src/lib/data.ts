import { FX_REF } from "./fxref";
import { D, H, MIN, r2, r4, ymd, type L3 } from "./i18n";

// ========== TYPES ==========
export type Ccy = "BRL" | "USD" | "CNY" | "ARS";
export type Bal = { BRL: number; USD: number; CNY: number };
export type RoleId = "admin" | "comp" | "kyb" | "pay" | "cs";
export type OpId = "ZW" | "LN" | "WQ" | "LY" | "CJ" | "SL" | "AS";
export type Actor = OpId | "S" | "C" | "AI";
export type Risk = "high" | "medium" | "low";
export type TierK = "std" | "adv" | "key";
export type RouteK = "BRL-USD" | "BRL-CNY" | "USD-CNY" | "USD-USD" | "BRL-PIX" | "USD-ARS";
export type Chan = "cny" | "usd" | "ars" | "pix";

export interface Cust {
  id: string; name: string; cnpj: string; city: string; tier: TierK; st: "active" | "frozen"; bal: Bal; acct: string;
  since: number; payer: string; payerTitle: L3; base: [number, number]; mine?: boolean;
}
export interface Sup {
  id: string; en: string; zh?: string; country: "CN" | "AR"; city: string; st: "verified" | "pending" | "revoked";
  kybAt: number; recv: Chan[]; ccy: Ccy[]; acct: string; usdBal: number; check?: boolean;
}
export type KybStatus = "pending" | "second" | "info" | "approved" | "rejected";
export type DocK = "art" | "poa" | "bo" | "addr" | "lic" | "bank";
export interface Kyb {
  id: string; kind: "buyer" | "seller"; why: "new" | "periodic" | "change"; co: string; zh?: string; reg: string; country: "BR" | "CN"; city: string;
  opened: string; act: L3; sec: number; payer: { n: string; title: L3 }; owners: { n: string; p: number; ent?: boolean; id: "ok" | "pending" }[];
  monthly: number; docs: { k: DocK; st: "ok" | "pending" | "confirm" }[]; sanc: "passed" | "potential"; news: "none" | "hit"; warn?: L3;
  risk: Risk; due: number; at: number; status: KybStatus; info?: L3 | string; hist: { t: number; op: Actor; a: string }[]; first?: OpId; mine?: boolean; sup?: string; cust?: string;
}
export type PayStatus = "processing" | "review" | "docs" | "completed" | "failed" | "timeout" | "refunded" | "cancelled";
export type PDocK = "inv" | "pack" | "contract";
export interface PDoc { k: PDocK; st: "ok" | "pending" | "optional"; ref?: string }
export interface Payment {
  id: string; cust: string; to: string; chan: Chan; ccy: Ccy; amt: number; src: "USD" | "BRL"; prin: number; fee: number; debit: number;
  rate: number; mid: number; margin: number; order: string; docs: PDoc[]; status: PayStatus; stage: number; t: number[]; at: number;
  due?: number; why?: L3; refs: { quo: string; led?: string; ptn?: string }; by?: string; mine?: boolean;
}
export interface Note { t: number; op: Actor; txt: string }
export interface Exc {
  id: string; type: "failed" | "stuck" | "mismatch"; ref: string; why: L3; amt: number; ccy: Ccy; owner?: OpId; status: "open" | "handled";
  at: number; notes: Note[]; by?: Actor; out?: L3; back?: number; asked?: boolean;
}
export interface Pix {
  id: string; payer: string; cnpj: string; cust?: string; brl: number; exp?: number; at: number; status: "matched" | "unmatched" | "mismatch" | "returned";
  conv?: "USD" | "CNY" | null; out?: number; issue?: L3; mine?: boolean;
}
export interface Alert {
  id: string; kind: "tm" | "sanc"; rule: L3; cust?: string; who: string; amt: number; ccy: Ccy; risk: "high" | "med" | "low" | "check";
  det: L3; ref?: string; status: "open" | "cleared" | "case" | "info" | "pending2"; at: number; by?: OpId; score?: number;
}
export interface Case { id: string; who: string; cust?: string; title: L3; status: "open" | "closed"; at: number; by: OpId; ref?: string; notes: Note[] }
export interface InfoReq { id: string; who: string; cust?: string; what: L3; at: number; by: OpId; status: "awaiting" | "received"; ref?: string }
export type ApprKind = "lim" | "tier" | "price" | "refund" | "freeze" | "key" | "xfer" | "esc" | "alert";
export interface Appr {
  id: string; kind: ApprKind; ref: string; what: L3; why?: string; by: OpId; at: number; st: "pending" | "approved" | "rejected"; ok?: OpId; okAt?: number;
  p: { tier?: TierK; perTx?: number; daily?: number; monthly?: number; cust?: string; to?: string; route?: RouteK; mid?: number; spread?: number; fee?: number; on?: boolean; k?: string; amt?: number; side?: "seller" | "buyer" };
}
export type AuditCat = "kyb" | "freeze" | "lim" | "refund" | "sid" | "staff" | "sys" | "pay" | "fx" | "funds" | "comp" | "esc" | "ai" | "radar";
export interface Audit { t: number; op: Actor; cat: AuditCat; a: L3; ref: string; why?: string | L3; eyes?: "none" | "pending" | OpId }
export interface Escrow {
  id: string; cust: string; sid: string; ccy: Ccy; amt: number; cond: "insp" | "bl"; ms: "production" | "transit" | "inspect" | "dispute" | "done";
  status: "locked" | "await" | "dispute" | "done"; due: number; ev?: { name: string; by: string; at: number }; buyerOk: boolean; at: number;
  rel: { side: "seller" | "buyer"; by: Actor; ok?: Actor } | null;
}
export interface Route { k: RouteK; from: Ccy; to: Ccy; mid: number; spread: number; fee: number; feeCcy: Ccy; st: "live" | "soon"; cost: number; dir: "in" | "out" | "none" }
export interface Tier { k: TierK; perTx: number; daily: number; monthly: number }
export interface Rule { k: "r1" | "r2" | "r3"; on: boolean; v: number }
export interface Xfer { id: string; from: "br" | "usd" | "cn"; to: "br" | "usd" | "cn"; amt: number; by: OpId; at: number; st: "pending" | "done" | "rejected"; ok?: OpId }
export interface Diff { id: string; prov: "br" | "usd" | "cn"; ref: string; ccy: Ccy; led: number | null; stm: number | null; kind: "missing" | "amount" | "fee" | "timing" | "unbooked"; status: "open" | "queried" | "resolved"; notes: Note[] }
export interface Thread { id: string; who: string; side: "buyer" | "seller"; subj: L3; ref?: string; msgs: { t: number; from: "c" | Actor; txt: L3 | string }[]; st: "open" | "closed"; unread: boolean }
export interface Act { cust: string; t: number; k: L3; ccy: Ccy; amt: number; ref?: string; st?: string }
export interface Quote { id: string; brl: number; to: "BRL" | "USD" | "CNY"; fee: number; tax: number; net: number; rate: number; mid: number; out: number; margin: number; spread: number; exp: number; at: number }
export interface Reg { name: string; opened: string; act: L3; city: string }
export interface Onb {
  k: number; cnpj: string; reg: Reg | null; owners: { n: string; p: number; id: boolean; payer?: boolean }[]; payer: string; payerTitle: string;
  docs: { art: boolean; addr: boolean; sup: boolean }; monthly: number; decl: boolean; terms: boolean; caseId: string | null;
}
export interface Sess {
  cust: string; step: number; ob: Onb | null; fundAmt: number; fundTo: "BRL" | "USD" | "CNY"; quote: Quote | null; pixExp: number; lastDep: string | null;
  sidIn: string; sup: string | null; saved: string[]; usdPrice: number; payCcy: "USD" | "CNY"; order: string; inv: string; pack: boolean; contract: boolean;
  pq: { exp: number; rate: number; id: string } | null; lastPay: string | null; home: "fund" | "convert" | "withdraw" | null;
}
export interface Base {
  pay: { n: number; usd: number; cny: number; nCny: number; nUsd: number }; yday: { n: number; usd: number }; week: number[];
  flight: { n: number; longest: number }; pix: { n: number; brl: number }; kybDone: number; escDone: number;
  recon: { day: number; matched: number; rate: number };
}
export interface State {
  v: 5; savedAt?: number; op: OpId; seq: Record<string, number>;
  routes: Record<RouteK, Route>; tax: number; quoteSec: number; pixMin: number; psavCap: number;
  tiers: Tier[]; rules: Rule[]; custs: Cust[]; sups: Sup[]; kyb: Kyb[]; payments: Payment[]; exceptions: Exc[]; pix: Pix[];
  rev: { ref: string; route: RouteK; fee: number; fx: number; cost: number; at: number }[];
  partners: { br: { brl: number; client: number }; usd: { usd: number; client: number }; cn: { cny: number; safety: number; rate: number } };
  xfers: Xfer[]; diffs: Diff[]; alerts: Alert[]; cases: Case[]; infos: InfoReq[]; approvals: Appr[]; audit: Audit[]; threads: Thread[]; acts: Act[];
  flags: { br: boolean; ar: boolean; payUSD: boolean; payCNY: boolean; fund: boolean; escrow: boolean; finance: boolean };
  conns: { k: "br" | "cn" | "usd" | "ar"; st: "up" | "integrating" | "off"; hook: "ok" | "delay" | "none"; cred: string; ms: number }[];
  keys: Record<string, number>; staff: Record<OpId, { on: boolean; last: number }>;
  versions: { app: L3; v: string; min: string }[];
  escrows: Escrow[]; base: Base; sess: Sess; share: number; anchor: number;
  riskp: { z: number; volCny: number; volBrl: number; conf: number; h: number; tol: number };
  /** Claude autopilot: goals, its own alerts and tasks, forecast stress and an activity log (see lib/aiops.ts). Optional: older saves have none. */
  ai?: import("./aiops").AiOps;
  /** Prospect radar: pipeline stage, notes, AI account briefs and AI-found prospects (see lib/radar.ts). */
  radar?: import("./radar").RadarState;
}

// ========== PEOPLE AND PERMISSIONS (demo) ==========
export const ROLES: Record<RoleId, L3> = {
  admin: ["Administrador do sistema", "System admin", "系统管理员"],
  comp: ["Líder de compliance", "Compliance lead", "合规主管"],
  kyb: ["Analista de KYB", "KYB reviewer", "KYB 审核员"],
  pay: ["Operações de pagamento", "Payment operations", "付款运营"],
  cs: ["Atendimento", "Customer service", "客服专员"],
};
export const ROLE_ORDER: RoleId[] = ["admin", "comp", "kyb", "pay", "cs"];
export const OPS: { id: OpId; n: string; zh?: string; role: RoleId }[] = [
  { id: "ZW", n: "Zhang Wei", zh: "张伟", role: "kyb" },
  { id: "LN", n: "Li Na", zh: "李娜", role: "pay" },
  { id: "WQ", n: "Wang Qiang", zh: "王强", role: "pay" },
  { id: "LY", n: "Liu Yang", role: "comp" },
  { id: "CJ", n: "Chen Jing", role: "comp" },
  { id: "SL", n: "Sun Li", role: "admin" },
  { id: "AS", n: "Ana Souza", role: "cs" },
];
export type Perm = "kyb" | "kyb2" | "freeze" | "lim" | "refund" | "sid" | "staff" | "keys" | "pay" | "exc" | "fx" | "funds" | "comp" | "esc" | "msg" | "sys";
export const PERMS: Record<Perm, { roles: RoleId[]; lbl: L3; eyes?: boolean; ok?: RoleId[] }> = {
  kyb: { roles: ["comp", "kyb"], lbl: ["Revisar KYB (aprovar / rejeitar / pedir)", "Review KYB (approve / reject / request)", "审核 KYB（通过 / 拒绝 / 补充）"] },
  kyb2: { roles: ["comp"], lbl: ["Segunda revisão de risco alto", "Second review of high risk", "高风险第二审核"] },
  freeze: { roles: ["comp"], lbl: ["Congelar ou descongelar empresa (4 olhos)", "Freeze or unfreeze a business (4-eyes)", "冻结或解冻企业（四眼）"], eyes: true, ok: ["comp", "admin"] },
  lim: { roles: ["comp", "pay"], lbl: ["Ajustar limites (4 olhos)", "Adjust limits (4-eyes)", "调整限额（四眼）"], eyes: true, ok: ["comp", "pay"] },
  refund: { roles: ["comp", "pay"], lbl: ["Estorno (4 olhos)", "Refund (4-eyes)", "退款（四眼）"], eyes: true, ok: ["comp", "pay"] },
  sid: { roles: ["comp", "kyb"], lbl: ["Emitir ou revogar Seller ID", "Issue or revoke Seller ID", "签发或撤销 Seller ID"] },
  staff: { roles: ["admin"], lbl: ["Gerir equipe e papéis", "Manage staff and roles", "管理员工与角色"] },
  keys: { roles: ["admin"], lbl: ["Rotacionar chaves de API (4 olhos)", "Rotate API keys (4-eyes)", "轮换 API 密钥（四眼）"], eyes: true, ok: ["comp"] },
  pay: { roles: ["comp", "pay"], lbl: ["Operar pagamentos e revisões", "Operate payments and reviews", "处理付款与审核"] },
  exc: { roles: ["pay", "comp"], lbl: ["Tratar exceções", "Handle exceptions", "处理异常"] },
  fx: { roles: ["pay"], lbl: ["Propor câmbio e tarifas (4 olhos)", "Propose FX and fees (4-eyes)", "提交汇率与费用变更（四眼）"], eyes: true, ok: ["comp", "pay"] },
  funds: { roles: ["pay"], lbl: ["Fundos, Pix e conciliação", "Funds, Pix and reconciliation", "资金、Pix 与对账"], ok: ["pay", "comp"] },
  comp: { roles: ["comp"], lbl: ["Alertas, casos e regras", "Alerts, cases and rules", "预警、案件与规则"], ok: ["comp"] },
  esc: { roles: ["comp", "pay"], lbl: ["Liberação de escrow (4 olhos)", "Escrow release (4-eyes)", "托管放款（四眼）"], eyes: true, ok: ["comp", "pay"] },
  msg: { roles: ["cs", "pay", "kyb", "comp"], lbl: ["Responder clientes", "Reply to customers", "回复客户"] },
  sys: { roles: ["admin"], lbl: ["Provedores, rotas e chaves de recurso", "Providers, routing and feature switches", "服务商、路由与功能开关"] },
};
/** Which permission decides who may give the second approval of each four-eyes request. */
export const APPR_PERM: Record<ApprKind, Perm> = { lim: "lim", tier: "lim", price: "fx", refund: "refund", freeze: "freeze", key: "keys", xfer: "funds", esc: "esc", alert: "comp" };

// ========== REFERENCE DATA ==========
export const TIER_L: Record<TierK, L3> = { std: ["Padrão", "Standard", "标准"], adv: ["Avançado", "Advanced", "高级"], key: ["Conta-chave", "Key account", "重点客户"] };
export const RULE_L: Record<Rule["k"], [L3, L3]> = {
  r1: [["Mais de 5 pagamentos ao mesmo favorecido em 24 h", "More than 5 payments to the same payee within 24 h", "24 小时内向同一收款方付款超过 5 笔"], ["revisão manual", "manual review", "人工复核"]],
  r2: [["Primeiro pagamento a favorecido novo acima de USD 30.000", "New payee, first payment above USD 30,000", "新收款方首笔付款超过 USD 30,000"], ["revisão manual", "manual review", "人工复核"]],
  r3: [["Um pagador aporta mais de BRL 500.000 em um dia", "One payer funds more than BRL 500,000 in a day", "同一付款方单日入金超过 BRL 500,000"], ["alerta de compliance", "compliance alert", "合规预警"]],
};
export const ROUTE_L: Record<RouteK, { l: L3; chan: L3 }> = {
  "BRL-USD": { l: ["BRL → USD", "BRL → USD", "BRL → USD"], chan: ["Entrada Pix", "Pix in", "Pix 入金"] },
  "BRL-CNY": { l: ["BRL → CNY", "BRL → CNY", "BRL → CNY"], chan: ["Entrada Pix", "Pix in", "Pix 入金"] },
  "USD-CNY": { l: ["USD → CNY", "USD → CNY", "USD → CNY"], chan: ["Parceiro de repasse na China", "China payout partner", "中国付款合作方"] },
  "USD-USD": { l: ["USD → USD", "USD → USD", "USD → USD"], chan: ["Conta nomeada em USD", "USD named account", "USD 实名账户"] },
  "BRL-PIX": { l: ["Saque em BRL", "BRL withdrawal", "BRL 提现"], chan: ["Saída Pix", "Pix out", "Pix 出金"] },
  "USD-ARS": { l: ["USD → ARS", "USD → ARS", "USD → ARS"], chan: ["CBU/CVU", "CBU/CVU", "CBU/CVU"] },
};
export const PARTNER_L: Record<"br" | "usd" | "cn" | "ar", L3> = {
  br: ["PSAV no Brasil (a definir)", "Brazil PSAV (TBC)", "巴西 PSAV（待定）"],
  usd: ["Provedor de contas em USD (a definir)", "USD account provider (TBC)", "USD 账户提供方（待定）"],
  cn: ["Parceiro de repasse na China", "China payout partner", "中国付款合作方"],
  ar: ["PSAV na Argentina (a definir)", "Argentina PSAV (TBC)", "阿根廷 PSAV（待定）"],
};
export const DOC_L: Record<DocK, L3> = {
  art: ["Contrato social", "Articles of association", "公司章程"], poa: ["Procuração", "Power of attorney", "授权书"], bo: ["Declaração de beneficiários finais", "Beneficial-owner declaration", "受益所有人声明"],
  addr: ["Comprovante de endereço", "Proof of address", "地址证明"], lic: ["Licença comercial", "Business licence", "营业执照"], bank: ["Comprovante da conta de recebimento", "Receiving-account proof", "收款账户证明"],
};
export const PDOC_L: Record<PDocK, L3> = { inv: ["Fatura comercial", "Commercial invoice", "商业发票"], pack: ["Romaneio (packing list)", "Packing list", "装箱单"], contract: ["Contrato de compra", "Purchase contract", "采购合同"] };
export const STAGES: L3[] = [["Criado · cotação travada", "Created · quote locked", "已创建 · 报价锁定"], ["Comprador confirmou (biometria)", "Buyer confirmed (biometrics)", "买方已确认（生物识别）"], ["Débito na conta", "Account debited", "账户已扣款"], ["Parceiro aceitou o repasse", "Partner accepted the payout", "合作方已受理付款"], ["Favorecido creditado · recibo", "Payee credited · receipt", "收款方已入账 · 回单"]];
export const KEY_MAX_DAYS = 90;
export const DEMO_REG: Reg = { name: "Horizonte Importações Ltda", opened: "2017-08-21", act: ["Comércio atacadista de máquinas e equipamentos", "Wholesale of machinery and equipment", "机械设备批发"], city: "Campinas/SP" };

export const MODS: [string, L3][] = [
  ["kyb", ["Revisão de empresas", "Business review", "企业审核"]], ["pay", ["Monitor de pagamentos", "Payment monitor", "付款监控"]], ["exc", ["Exceções", "Exceptions", "异常处理"]],
  ["fx", ["Câmbio e tarifas", "FX and fees", "汇率与费用"]], ["limits", ["Limites e regras", "Limits and rules", "限额与规则"]], ["pool", ["Pool de receita", "Revenue pool", "分润池"]],
  ["sup", ["Fornecedores", "Suppliers", "供应商"]], ["funds", ["Fundos e conciliação", "Funds and reconciliation", "资金与对账"]], ["comp", ["Compliance e risco", "Compliance and risk", "合规风控"]],
  ["msg", ["Atendimento e mensagens", "Service and messages", "客服与消息"]], ["sys", ["Sistema", "System settings", "系统设置"]],
];
export const MODPERM: Record<string, Perm> = { kyb: "kyb", pay: "pay", exc: "exc", fx: "fx", limits: "lim", pool: "fx", sup: "sid", funds: "funds", comp: "comp", msg: "msg", sys: "sys" };

export const BSTEPS: [L3, L3, L3, L3][] = [
  [["Verificar empresa", "Verify business", "企业验证"], ["KYB em 9 passos", "9-step KYB", "9 步 KYB"], ["Informa o CNPJ, confirma os dados do cadastro, declara sócios com 25% ou mais, indica o pagador autorizado e envia documentos", "Enters the CNPJ, confirms registry data, declares owners holding 25% or more, names the authorised payer and uploads documents", "输入 CNPJ，确认登记信息，申报持股 25% 及以上的股东，指定授权付款人并上传文件"], ["Só empresas registradas no Brasil; CPF de pessoa física não é aceito. O status muda assim que o console decide", "Brazil-registered companies only; individual CPFs are not supported. Status updates as soon as the console decides", "仅限巴西注册企业，不支持个人 CPF。控制台一经决定，状态立即更新"]],
  [["Conta nomeada em USD", "USD named account", "USD 实名账户"], ["No nome da empresa", "In the company name", "以公司名义开立"], ["Recebe uma conta em USD no nome legal da empresa, com número e dados de recebimento", "Gets a USD account in the company's legal name, with account number and receiving details", "获得以公司法定名称开立的 USD 账户及收款信息"], ["Só aceita entradas e pagamentos em nome da própria empresa; para aportar do Brasil, use Pix", "Only accepts inflows and payments in the company's own name; to fund from Brazil, use Pix", "仅接受以本公司名义的入账和付款；从巴西入金请使用 Pix"]],
  [["Aportar por Pix", "Fund by Pix", "Pix 入金"], ["Valor → cotação → pagar", "Amount → quote → pay", "金额 → 报价 → 付款"], ["Informa o valor em BRL, escolhe manter BRL ou converter para USD ou CNY e paga o QR Pix", "Enters a BRL amount, chooses to keep BRL or convert to USD or CNY, and pays the Pix QR", "输入 BRL 金额，选择保留 BRL 或换成 USD、CNY，然后支付 Pix 二维码"], ["USD creditado = (BRL enviado − tarifa − imposto) ÷ taxa travada. Cotação válida por 60 s; pague o Pix em até 30 min", "USD credited = (BRL sent − fee − tax) ÷ locked rate. Quote valid 60 s; pay the Pix within 30 min", "入账 USD =（汇出 BRL − 费用 − 税费）÷ 锁定汇率。报价有效 60 秒；请在 30 分钟内完成 Pix 付款"]],
  [["Início e saldos", "Home and balances", "首页与余额"], ["BRL, USD e CNY separados", "BRL, USD, CNY apart", "BRL、USD、CNY 分开"], ["Confere saldos, aporta, converte, paga ou saca", "Checks balances, funds, converts, pays or withdraws", "查看余额，入金、换汇、付款或提现"], ["Cada moeda aparece separada, sem total combinado; cada transação tem um status", "Each currency is shown on its own, with no blended total; every transaction has a status", "各币种分开显示，不合并；每笔交易都有状态"]],
  [["Adicionar fornecedor", "Add supplier", "添加供应商"], ["Pelo Seller ID", "By Seller ID", "凭 Seller ID"], ["Digita o Seller ID que o fornecedor enviou", "Types the Seller ID the supplier sent", "输入供应商发来的 Seller ID"], ["Mostra o nome legal em chinês e inglês, o KYB e as contas de recebimento. Verificação não é garantia de entrega", "Shows the legal name in Chinese and English, KYB and receiving accounts. Verification is not a delivery guarantee", "显示中英文法定名称、KYB 和收款账户。验证不代表交付保证"]],
  [["Escolher moeda", "Pick currency", "选择币种"], ["USD ou CNY", "USD or CNY", "USD 或 CNY"], ["Escolhe um de dois preços do mesmo pedido: USD 10.000 ou CNY 70.000", "Picks one of two prices for the same order: USD 10,000 or CNY 70,000", "同一订单两个价格二选一：USD 10,000 或 CNY 70,000"], ["CNY recebido = USD pago × taxa travada; débito = USD pago + tarifa", "CNY received = USD paid × locked rate; debit = USD paid + fee", "收到 CNY = 支付 USD × 锁定汇率；扣款 = 支付 USD + 费用"]],
  [["Revisar e confirmar", "Review and confirm", "核对并确认"], ["Face ID", "Face ID", "面容 ID"], ["Anexa pedido, fatura e romaneio e confirma com biometria", "Attaches order, invoice and packing list, then confirms with biometrics", "附上订单、发票和装箱单，然后用生物识别确认"], ["Favorecido, conta de origem, taxa travada, tarifa e débito total; se a cotação mudar, confira o novo valor", "Payee, source account, locked rate, fee and total debit; if the quote changes, check the updated amount", "收款方、付款账户、锁定汇率、费用和扣款总额；报价变化时请核对新金额"]],
  [["Acompanhar e recibo", "Track and receipt", "跟踪与回单"], ["Status em cada etapa", "Status at every step", "每一步都有状态"], ["Acompanha: em processamento, em revisão, documentos necessários ou concluído", "Follows it: processing, under review, documents needed or completed", "跟踪：处理中、审核中、需补充文件或已完成"], ["Se faltar documento no prazo, o pagamento é cancelado e o valor volta à conta em USD", "If a document is still missing at the deadline, the payment is cancelled and the money returns to the USD account", "若截止时仍缺文件，付款将取消，资金退回 USD 账户"]],
];

// ========== PRICING ==========
export const rateOf = (r: Route) => (r.dir === "in" ? r4(r.mid * (1 + r.spread / 100)) : r.dir === "out" ? r4(r.mid * (1 - r.spread / 100)) : 1);
/** USD (or CNY) credited = (BRL sent − fee − tax) ÷ locked rate. The spread sits inside the rate. */
export function quoteFund(S: State, brl: number, to: "BRL" | "USD" | "CNY", id = ""): Quote {
  const now = Date.now(), exp = now + S.quoteSec * 1e3;
  if (to === "BRL") return { id, brl, to, fee: 0, tax: 0, net: brl, rate: 1, mid: 1, out: brl, margin: 0, spread: 0, exp, at: now };
  const r = S.routes[to === "USD" ? "BRL-USD" : "BRL-CNY"], fee = r.fee, tax = r2((brl * S.tax) / 100), net = r2(brl - fee - tax), rate = rateOf(r);
  const out = r2(net / rate), mBRL = net - out * r.mid;
  return { id, brl, to, fee, tax, net, rate, mid: r.mid, out, margin: r2(mBRL / S.routes["BRL-USD"].mid), spread: r.spread, exp, at: now };
}
/** CNY received = USD paid × locked rate; debit = USD paid + fee. Margin = USD paid − CNY ÷ channel rate. */
export function quotePay(S: State, ccy: Ccy, amt: number) {
  if (ccy === "USD") { const r = S.routes["USD-USD"]; return { ccy, amt, rate: 1, mid: 1, prin: amt, fee: r.fee, debit: r2(amt + r.fee), margin: 0, spread: 0, route: r.k, src: "USD" as const }; }
  if (ccy === "BRL") { const r = S.routes["BRL-PIX"]; return { ccy, amt, rate: 1, mid: 1, prin: amt, fee: r.fee, debit: r2(amt + r.fee), margin: 0, spread: 0, route: r.k, src: "BRL" as const }; }
  const r = S.routes[ccy === "CNY" ? "USD-CNY" : "USD-ARS"], rate = rateOf(r), prin = r2(amt / rate);
  return { ccy, amt, rate, mid: r.mid, prin, fee: r.fee, debit: r2(prin + r.fee), margin: r2(prin - amt / r.mid), spread: r.spread, route: r.k, src: "USD" as const };
}
export const routeOfPay = (p: { chan: Chan }): RouteK => (p.chan === "cny" ? "USD-CNY" : p.chan === "usd" ? "USD-USD" : p.chan === "ars" ? "USD-ARS" : "BRL-PIX");

// ========== SEED ==========
export function seed(): State {
  const n = Date.now(), m = (min: number) => n - min * MIN, d0 = ymd(n), d1 = ymd(n - D), d2 = ymd(n - 2 * D), yr = new Date(n).getFullYear();
  const S: State = {
    v: 5, op: "ZW", anchor: n,
    seq: { kyb: 32, pay: 227, dep: 52, lp: 82, ex: 9, tm: 19, cs: 6, ir: 10, ap: 6, rb: 4, quo: 88214, led: 551903, ptn: 7781204, po: 136, sid: 8, th: 6, cu: 1 },
    routes: {
      "BRL-USD": { k: "BRL-USD", from: "BRL", to: "USD", mid: 5.3984, spread: 0.4, fee: 100, feeCcy: "BRL", st: "live", cost: 6.92, dir: "in" },
      "BRL-CNY": { k: "BRL-CNY", from: "BRL", to: "CNY", mid: 0.7708, spread: 0.45, fee: 100, feeCcy: "BRL", st: "live", cost: 8.33, dir: "in" },
      "USD-CNY": { k: "USD-CNY", from: "USD", to: "CNY", mid: 7.021, spread: 0.299, fee: 25, feeCcy: "USD", st: "live", cost: 8.28, dir: "out" },
      "USD-USD": { k: "USD-USD", from: "USD", to: "USD", mid: 1, spread: 0, fee: 10, feeCcy: "USD", st: "live", cost: 2.12, dir: "none" },
      "BRL-PIX": { k: "BRL-PIX", from: "BRL", to: "BRL", mid: 1, spread: 0, fee: 5, feeCcy: "BRL", st: "live", cost: 0.7, dir: "none" },
      "USD-ARS": { k: "USD-ARS", from: "USD", to: "ARS", mid: 1189.52, spread: 0.8, fee: 15, feeCcy: "USD", st: "soon", cost: 9.5, dir: "out" },
    },
    tax: 0, quoteSec: 60, pixMin: 30, psavCap: 100000,
    tiers: [{ k: "std", perTx: 20000, daily: 50000, monthly: 300000 }, { k: "adv", perTx: 50000, daily: 150000, monthly: 1000000 }, { k: "key", perTx: 100000, daily: 300000, monthly: 3000000 }],
    rules: [{ k: "r1", on: true, v: 5 }, { k: "r2", on: true, v: 30000 }, { k: "r3", on: true, v: 500000 }],
    custs: [
      { id: "shz", name: "Shenzhen Imports Ltda", cnpj: "12.345.678/0001-90", city: "São Paulo/SP", tier: "std", st: "active", bal: { USD: 32500, BRL: 62400, CNY: 86000 }, acct: "0000 1234 0418", since: m(310), payer: "Li Wei", payerTitle: ["Diretor financeiro", "Finance director", "财务总监"], base: [9000, 4000] },
      { id: "rioc", name: "Rio Comércio Ltda", cnpj: "23.456.789/0001-01", city: "Rio de Janeiro/RJ", tier: "adv", st: "active", bal: { USD: 118400, BRL: 96000, CNY: 0 }, acct: "0000 1234 0377", since: n - 140 * D, payer: "Marcos Ribeiro", payerTitle: ["Sócio-administrador", "Managing partner", "管理合伙人"], base: [14000, 5000] },
      { id: "rioe", name: "Rio Eletrônicos SA", cnpj: "34.567.890/0001-12", city: "Rio de Janeiro/RJ", tier: "key", st: "active", bal: { USD: 412000, BRL: 180000, CNY: 120000 }, acct: "0000 1234 0291", since: n - 210 * D, payer: "Fernanda Alves", payerTitle: ["Tesoureira", "Treasurer", "司库"], base: [22000, 8000] },
      { id: "lima", name: "Casa Lima Comércio", cnpj: "56.789.012/0001-34", city: "Belo Horizonte/MG", tier: "std", st: "active", bal: { USD: 21300, BRL: 49380, CNY: 0 }, acct: "0000 1234 0355", since: n - 330 * D, payer: "Paulo Lima", payerTitle: ["Sócio", "Partner", "合伙人"], base: [6000, 2500] },
      { id: "rec", name: "Recife Casa & Decoração", cnpj: "67.890.123/0001-45", city: "Recife/PE", tier: "std", st: "active", bal: { USD: 54000, BRL: 12000, CNY: 30000 }, acct: "0000 1234 0402", since: n - 95 * D, payer: "Juliana Melo", payerTitle: ["Diretora de compras", "Purchasing director", "采购总监"], base: [10000, 4000] },
      { id: "poa", name: "Porto Alegre Eletrônicos", cnpj: "78.901.234/0001-56", city: "Porto Alegre/RS", tier: "adv", st: "frozen", bal: { USD: 66000, BRL: 8000, CNY: 0 }, acct: "0000 1234 0388", since: n - 60 * D, payer: "Rafael Souza", payerTitle: ["Sócio-administrador", "Managing partner", "管理合伙人"], base: [12000, 6000] },
    ],
    sups: [
      { id: "S-001", en: "Guangzhou Textile Co., Ltd.", zh: "广州纺织有限公司", country: "CN", city: "Guangzhou", st: "verified", kybAt: n - 19 * D, recv: ["usd", "cny"], ccy: ["USD", "CNY"], acct: "6218", usdBal: 10000 },
      { id: "S-002", en: "Foshan Ceramics Co., Ltd.", zh: "佛山陶瓷有限公司", country: "CN", city: "Foshan", st: "verified", kybAt: n - 44 * D, recv: ["usd", "cny"], ccy: ["USD", "CNY"], acct: "3307", usdBal: 4200, check: true },
      { id: "S-003", en: "Yiwu Home Goods Co., Ltd.", zh: "义乌家居用品有限公司", country: "CN", city: "Yiwu", st: "verified", kybAt: n - 71 * D, recv: ["cny"], ccy: ["CNY"], acct: "5521", usdBal: 0 },
      { id: "S-004", en: "Ningbo Parts Ltd.", zh: "宁波零件有限公司", country: "CN", city: "Ningbo", st: "verified", kybAt: n - 120 * D, recv: ["usd"], ccy: ["USD"], acct: "0934", usdBal: 61000 },
      { id: "S-005", en: "Distribuidora del Sur S.A.", country: "AR", city: "Buenos Aires", st: "verified", kybAt: n - 30 * D, recv: ["ars"], ccy: ["ARS"], acct: "4410", usdBal: 0 },
      { id: "S-006", en: "Hangzhou Smart Home Co., Ltd.", zh: "杭州智能家居有限公司", country: "CN", city: "Hangzhou", st: "pending", kybAt: 0, recv: ["usd", "cny"], ccy: ["USD", "CNY"], acct: "7702", usdBal: 0 },
      { id: "S-007", en: "Xiamen Packaging Co., Ltd.", zh: "厦门包装有限公司", country: "CN", city: "Xiamen", st: "pending", kybAt: 0, recv: ["cny"], ccy: ["CNY"], acct: "1186", usdBal: 0 },
    ],
    kyb: [], payments: [], exceptions: [], pix: [], rev: [],
    partners: { br: { brl: 2450000, client: 2310000 }, usd: { usd: 1820000, client: 1790000 }, cn: { cny: 1836000, safety: 1000000, rate: 360000 } },
    xfers: [
      { id: "RB-" + d0 + "-03", from: "usd", to: "cn", amt: 300000, by: "WQ", at: m(40), st: "pending" },
      { id: "RB-" + d1 + "-07", from: "br", to: "usd", amt: 500000, by: "LN", at: n - 22 * H, st: "done", ok: "WQ" },
    ],
    diffs: [
      { id: "DF-1", prov: "cn", ref: "PAY-" + d1 + "-0188", ccy: "USD", led: 4515, stm: null, kind: "missing", status: "open", notes: [] },
      { id: "DF-2", prov: "br", ref: "DEP-" + d1 + "-0213", ccy: "BRL", led: 25000, stm: 24990, kind: "amount", status: "open", notes: [] },
      { id: "DF-3", prov: "br", ref: "WD-" + d1 + "-0044", ccy: "BRL", led: 5, stm: 0, kind: "fee", status: "open", notes: [] },
      { id: "DF-4", prov: "cn", ref: "PAY-" + d1 + "-0183", ccy: "CNY", led: 14000, stm: 13988, kind: "fee", status: "open", notes: [] },
      { id: "DF-5", prov: "usd", ref: "PAY-" + d1 + "-0179", ccy: "USD", led: 6210, stm: 6210, kind: "timing", status: "open", notes: [] },
      { id: "DF-6", prov: "br", ref: "DEP-" + d1 + "-0198", ccy: "BRL", led: null, stm: 3000, kind: "unbooked", status: "open", notes: [] },
    ],
    alerts: [], cases: [], infos: [], approvals: [], audit: [], threads: [], acts: [],
    flags: { br: true, ar: false, payUSD: true, payCNY: true, fund: true, escrow: false, finance: false },
    conns: [
      { k: "br", st: "up", hook: "ok", cred: "psav_br_api", ms: 182 },
      { k: "cn", st: "up", hook: "delay", cred: "cny_payout", ms: 347 },
      { k: "usd", st: "integrating", hook: "none", cred: "usd_acct", ms: 0 },
      { k: "ar", st: "off", hook: "none", cred: "", ms: 0 },
    ],
    keys: { psav_br_api: n - 40 * D, cny_payout: n - 9 * D, usd_acct: n - 96 * D, "webhook-prod": n - 9 * D },
    staff: { ZW: { on: true, last: m(2) }, LN: { on: true, last: m(6) }, WQ: { on: true, last: m(25) }, LY: { on: true, last: m(48) }, CJ: { on: true, last: n - 5 * H }, SL: { on: true, last: n - 3 * H }, AS: { on: true, last: m(14) } },
    versions: [{ app: ["App do comprador · iOS", "Buyer app · iOS", "买方应用 · iOS"], v: "1.6.0", min: "1.4.0" }, { app: ["App do comprador · Android", "Buyer app · Android", "买方应用 · Android"], v: "1.6.0", min: "1.4.0" }, { app: ["App do vendedor", "Seller app", "卖方应用"], v: "1.3.2", min: "1.2.0" }, { app: ["Console de operações", "Operations console", "运营控制台"], v: "1.1.0", min: "1.0.0" }],
    escrows: [
      { id: "PO-" + yr + "-121", cust: "shz", sid: "S-001", ccy: "USD", amt: 10000, cond: "insp", ms: "inspect", status: "await", due: n + 11 * D, ev: { name: "Inspection_PO-" + yr + "-121.pdf", by: "SGS", at: m(380) }, buyerOk: false, at: n - 8 * D, rel: null },
      { id: "PO-" + yr + "-130", cust: "rioc", sid: "S-003", ccy: "USD", amt: 22000, cond: "bl", ms: "transit", status: "locked", due: n + 16 * D, buyerOk: false, at: n - 6 * D, rel: null },
      { id: "PO-" + yr + "-117", cust: "lima", sid: "S-002", ccy: "CNY", amt: 80000, cond: "insp", ms: "dispute", status: "dispute", due: n - 1 * D, ev: { name: "Inspection_PO-" + yr + "-117.pdf", by: "SGS", at: n - 4 * D }, buyerOk: false, at: n - 21 * D, rel: null },
      { id: "PO-" + yr + "-133", cust: "rioe", sid: "S-004", ccy: "USD", amt: 18500, cond: "bl", ms: "production", status: "locked", due: n + 24 * D, buyerOk: false, at: n - 3 * D, rel: null },
      { id: "PO-" + yr + "-127", cust: "rec", sid: "S-002", ccy: "CNY", amt: 42000, cond: "insp", ms: "transit", status: "locked", due: n + 13 * D, buyerOk: false, at: n - 9 * D, rel: null },
      { id: "PO-" + yr + "-135", cust: "shz", sid: "S-003", ccy: "USD", amt: 6800, cond: "bl", ms: "production", status: "locked", due: n + 27 * D, buyerOk: false, at: n - 1 * D, rel: null },
      { id: "PO-" + yr + "-102", cust: "rioe", sid: "S-001", ccy: "USD", amt: 27300, cond: "bl", ms: "done", status: "done", due: n - 5 * D, buyerOk: true, at: n - 34 * D, rel: { side: "seller", by: "C", ok: "C" } },
    ],
    base: {
      pay: { n: 0, usd: 0, cny: 0, nCny: 0, nUsd: 0 }, yday: { n: 114, usd: 1188250 }, week: [818400, 946200, 1004900, 1108300, 972600, 1188250],
      flight: { n: 9, longest: 14 }, pix: { n: 0, brl: 0 }, kybDone: 10, escDone: 11, recon: { day: n - D, matched: 1284, rate: 99.5 },
    },
    sess: { cust: "shz", step: 1, ob: null, fundAmt: 50000, fundTo: "USD", quote: null, pixExp: 0, lastDep: null, sidIn: "", sup: null, saved: ["S-001", "S-002"], usdPrice: 10000, payCcy: "CNY", order: "PO-" + yr + "-136", inv: "INV-" + yr + "-0447", pack: true, contract: false, pq: null, lastPay: null, home: null },
    share: 50, riskp: { z: 2.5, volCny: FX_REF.cny.vol, volBrl: FX_REF.brl.vol, conf: 95, h: 1, tol: 8 },
  };

  // ----- KYB cases: 6 open (3 buyers, 3 sellers) and 3 closed -----
  const docs = (...a: [DocK, "ok" | "pending" | "confirm"][]) => a.map(([k, st]) => ({ k, st }));
  S.kyb = [
    { id: "KYB-" + d0 + "-0029", kind: "buyer", why: "new", co: "Fortaleza Utilidades Ltda", reg: "45.112.908/0001-77", country: "BR", city: "Fortaleza/CE", opened: "2024-03-18", act: ["Comércio atacadista de utilidades domésticas", "Wholesale of household goods", "家居用品批发"], sec: 6,
      payer: { n: "Carla Nogueira", title: ["Diretora financeira", "Finance director", "财务总监"] }, owners: [{ n: "Carla Nogueira", p: 55, id: "ok" }, { n: "Atlântico Holdings Ltd. (exterior)", p: 45, ent: true, id: "ok" }], monthly: 90000,
      docs: docs(["art", "ok"], ["poa", "ok"], ["bo", "confirm"], ["addr", "ok"]), sanc: "passed", news: "none", warn: ["Assinatura do segundo sócio ausente na declaração de beneficiários finais.", "Second shareholder's signature missing on the beneficial-owner declaration.", "受益所有人声明缺少第二位股东签名。"],
      risk: "medium", due: n + 20 * H, at: m(230), status: "pending", hist: [] },
    { id: "KYB-" + d1 + "-0026", kind: "buyer", why: "periodic", co: "Casa Lima Comércio", reg: "56.789.012/0001-34", country: "BR", city: "Belo Horizonte/MG", opened: "2015-06-02", act: ["Comércio varejista de ferragens", "Hardware retail", "五金零售"], sec: 4, cust: "lima",
      payer: { n: "Paulo Lima", title: ["Sócio", "Partner", "合伙人"] }, owners: [{ n: "Paulo Lima", p: 70, id: "ok" }, { n: "Rita Lima", p: 30, id: "ok" }], monthly: 60000,
      docs: docs(["art", "ok"], ["bo", "pending"], ["addr", "ok"]), sanc: "passed", news: "none", risk: "medium", due: n + 2 * D, at: n - 26 * H, status: "info",
      info: ["Declaração de beneficiários finais atualizada (revisão periódica)", "Updated beneficial-owner declaration (periodic review)", "更新的受益所有人声明（定期复审）"], hist: [{ t: n - 25 * H, op: "ZW", a: "info" }] },
    { id: "KYB-" + d2 + "-0019", kind: "buyer", why: "new", co: "Curitiba Têxtil", reg: "89.012.345/0001-67", country: "BR", city: "Curitiba/PR", opened: "2019-10-07", act: ["Comércio atacadista de tecidos", "Wholesale of textiles", "纺织品批发"], sec: 4,
      payer: { n: "Bruno Kowalski", title: ["Sócio-administrador", "Managing partner", "管理合伙人"] }, owners: [{ n: "Bruno Kowalski", p: 100, id: "ok" }], monthly: 40000,
      docs: docs(["art", "ok"], ["poa", "ok"], ["bo", "ok"], ["addr", "pending"]), sanc: "passed", news: "none", risk: "low", due: n + 1 * D, at: n - 52 * H, status: "info",
      info: ["Comprovante de endereço legível (o atual está borrado)", "A legible proof of address (the current one is blurry)", "清晰的地址证明（当前文件模糊）"], hist: [{ t: n - 51 * H, op: "ZW", a: "info" }] },
    { id: "KYB-" + d1 + "-0024", kind: "seller", why: "change", co: "Ningbo Parts Ltd.", zh: "宁波零件有限公司", reg: "91330201MA2H4K7X1P", country: "CN", city: "Ningbo", opened: "2012-05-14", act: ["Fabricação de autopeças", "Auto parts manufacturing", "汽车零部件制造"], sec: 3, sup: "S-004",
      payer: { n: "Chen Hao", title: ["Gerente financeiro", "Finance manager", "财务经理"] }, owners: [{ n: "Chen Hao", p: 60, id: "ok" }, { n: "Lin Mei", p: 40, id: "ok" }], monthly: 150000,
      docs: docs(["lic", "ok"], ["bank", "pending"], ["bo", "ok"]), sanc: "passed", news: "none", warn: ["Nova conta de recebimento em CNY: confirmar que o titular é a própria empresa.", "New CNY receiving account: confirm the holder is the company itself.", "新增 CNY 收款账户：请确认账户持有人为本公司。"],
      risk: "low", due: n + 1 * D, at: n - 21 * H, status: "pending", hist: [] },
    { id: "KYB-" + d0 + "-0028", kind: "seller", why: "new", co: "Hangzhou Smart Home Co., Ltd.", zh: "杭州智能家居有限公司", reg: "91330106MA27Y3QX5C", country: "CN", city: "Hangzhou", opened: "2023-11-21", act: ["Fabricação de eletrônicos para casa", "Home electronics manufacturing", "家用电子产品制造"], sec: 8, sup: "S-006",
      payer: { n: "Xu Lei", title: ["Diretor", "Director", "董事"] }, owners: [{ n: "Xu Lei", p: 51, id: "ok" }, { n: "Zhejiang Smart Capital Co.", p: 49, ent: true, id: "pending" }], monthly: 80000,
      docs: docs(["lic", "ok"], ["bank", "ok"], ["bo", "pending"]), sanc: "passed", news: "hit", warn: ["Notícia negativa: disputa de qualidade de produto em 2025 (fonte pública).", "Negative news: product-quality dispute in 2025 (public source).", "负面新闻：2025 年产品质量纠纷（公开来源）。"],
      risk: "high", due: n + 30 * H, at: m(380), status: "pending", hist: [] },
    { id: "KYB-" + d0 + "-0030", kind: "seller", why: "new", co: "Xiamen Packaging Co., Ltd.", zh: "厦门包装有限公司", reg: "91350203MA8RGL2N4T", country: "CN", city: "Xiamen", opened: "2016-04-09", act: ["Fabricação de embalagens", "Packaging manufacturing", "包装制造"], sec: 3, sup: "S-007",
      payer: { n: "Huang Jie", title: ["Gerente geral", "General manager", "总经理"] }, owners: [{ n: "Huang Jie", p: 100, id: "ok" }], monthly: 30000,
      docs: docs(["lic", "ok"], ["bank", "ok"], ["bo", "ok"]), sanc: "passed", news: "none", risk: "low", due: n + 2 * D, at: m(205), status: "pending", hist: [] },
    { id: "KYB-" + d0 + "-0031", kind: "buyer", why: "new", co: "Shenzhen Imports Ltda", reg: "12.345.678/0001-90", country: "BR", city: "São Paulo/SP", opened: "2018-02-12", act: ["Importação de têxteis e cerâmica", "Import of textiles and ceramics", "纺织品与陶瓷进口"], sec: 5, cust: "shz",
      payer: { n: "Li Wei", title: ["Diretor financeiro", "Finance director", "财务总监"] }, owners: [{ n: "Li Wei", p: 60, id: "ok" }, { n: "Wang Fang", p: 40, id: "ok" }], monthly: 120000,
      docs: docs(["art", "ok"], ["poa", "ok"], ["bo", "ok"], ["addr", "ok"]), sanc: "passed", news: "none", risk: "low", due: n + 1 * D, at: m(328), status: "approved", hist: [{ t: m(310), op: "ZW", a: "approved" }] },
    { id: "KYB-" + d0 + "-0027", kind: "seller", why: "periodic", co: "Guangzhou Textile Co., Ltd.", zh: "广州纺织有限公司", reg: "91440101MA5CX8W27Q", country: "CN", city: "Guangzhou", opened: "2010-07-30", act: ["Fabricação de tecidos", "Textile manufacturing", "纺织品制造"], sec: 3, sup: "S-001",
      payer: { n: "Zhou Ping", title: ["Gerente financeira", "Finance manager", "财务经理"] }, owners: [{ n: "Zhou Ping", p: 65, id: "ok" }, { n: "Guo Tao", p: 35, id: "ok" }], monthly: 200000,
      docs: docs(["lic", "ok"], ["bank", "ok"], ["bo", "ok"]), sanc: "passed", news: "none", risk: "low", due: n, at: m(500), status: "approved", hist: [{ t: m(349), op: "ZW", a: "approved" }] },
    { id: "KYB-" + d2 + "-0012", kind: "buyer", why: "new", co: "Sul Ferragens ME", reg: "90.123.456/0001-78", country: "BR", city: "Porto Alegre/RS", opened: "2025-09-30", act: ["Comércio em geral", "General trade", "综合贸易"], sec: 10,
      payer: { n: "Diego Prado", title: ["Titular", "Owner", "业主"] }, owners: [{ n: "Diego Prado", p: 100, id: "pending" }], monthly: 250000,
      docs: docs(["art", "ok"], ["addr", "pending"]), sanc: "potential", news: "none", risk: "high", due: n - 2 * D, at: n - 3 * D, status: "rejected", hist: [{ t: n - 2 * D - 5 * H, op: "LY", a: "rejected" }] },
  ];

  // ----- Payments -----
  const docSet = (inv: string | null, pack: boolean, contract = false): PDoc[] => [{ k: "inv", st: inv ? "ok" : "pending", ref: inv || undefined }, { k: "pack", st: pack ? "ok" : "pending" }, { k: "contract", st: contract ? "ok" : "optional" }];
  const P = (id: string, cust: string, to: string, chan: Chan, amt: number, status: PayStatus, stage: number, min: number, o: Partial<Payment> = {}) => {
    const ccy: Ccy = chan === "cny" ? "CNY" : chan === "usd" ? "USD" : chan === "ars" ? "ARS" : "BRL", q = quotePay(S, ccy, amt), at = m(min);
    const t = [at, at + 53e3, at + 54e3, stage >= 3 ? at + 89e3 : 0, stage >= 4 ? at + 128e3 : 0];
    const p: Payment = { id, cust, to, chan, ccy, amt, src: q.src, prin: q.prin, fee: q.fee, debit: q.debit, rate: q.rate, mid: q.mid, margin: q.margin, order: "PO-" + yr + "-" + (100 + (+id.slice(-3) % 37)), docs: docSet("INV-" + yr + "-0" + id.slice(-3), true), status, stage, t, at,
      refs: { quo: "QUO-" + (88000 + +id.slice(-3)), led: "LED-" + (551700 + +id.slice(-3)), ptn: stage >= 3 ? "CP-" + (7781000 + +id.slice(-3)) : undefined }, ...o };
    S.payments.push(p);
    if (status === "completed") S.rev.push({ ref: id, route: routeOfPay(p), fee: p.src === "BRL" ? p.fee / S.routes["BRL-USD"].mid : p.fee, fx: p.margin, cost: S.routes[routeOfPay(p)].cost, at: p.t[4] || at });
    return p;
  };
  const p219 = P("PAY-" + d0 + "-0219", "shz", "S-001", "cny", 70000, "completed", 4, 110.8, { order: "PO-" + yr + "-118", docs: docSet("INV-" + yr + "-0418", true), by: "Li Wei", refs: { quo: "QUO-88213", led: "LED-551902", ptn: "CP-7781203" } });
  p219.t = [m(110.8), m(109.92), m(109.9), m(109.32), m(108.67)];
  P("PAY-" + d0 + "-0201", "rioe", "S-004", "usd", 31200, "completed", 4, 415);
  P("PAY-" + d0 + "-0204", "rec", "S-002", "cny", 42000, "completed", 4, 370);
  P("PAY-" + d0 + "-0207", "rioe", "S-004", "usd", 9600, "timeout", 3, 320, { why: ["Sem confirmação do parceiro após 2 h", "No partner confirmation after 2 h", "2 小时后仍无合作方确认"] });
  P("PAY-" + d0 + "-0209", "lima", "S-001", "usd", 7400, "docs", 2, 290, { docs: docSet("INV-" + yr + "-0402", false), due: n + 2 * D + 20 * H });
  P("PAY-" + d0 + "-0211", "rioc", "S-001", "usd", 15000, "completed", 4, 270);
  P("PAY-" + d0 + "-0214", "lima", "S-005", "ars", 3540000, "completed", 4, 208);
  P("PAY-" + d0 + "-0216", "rec", "S-003", "cny", 63000, "docs", 2, 190, { docs: docSet(null, true), due: n + 2 * D + 23 * H });
  P("PAY-" + d0 + "-0218", "rioe", "S-004", "usd", 24800, "processing", 2, 18);
  P("PAY-" + d0 + "-0222", "rioc", "S-003", "cny", 140000, "review", 2, 85, { why: ["Alerta TM-" + d0 + "-0015: primeiro pagamento grande a favorecido novo", "Alert TM-" + d0 + "-0015: large first payment to a new payee", "预警 TM-" + d0 + "-0015：新收款方首笔大额付款"] });
  P("PAY-" + d0 + "-0223", "lima", "S-002", "cny", 28000, "processing", 3, 12);
  P("PAY-" + d0 + "-0225", "shz", "S-002", "cny", 56000, "docs", 2, 60, { order: "PO-" + yr + "-119", docs: docSet("INV-" + yr + "-0431", false), due: n + 3 * D, by: "Li Wei" });
  P("PAY-" + d0 + "-0226", "shz", "S-002", "cny", 56000, "failed", 3, 35, { order: "PO-" + yr + "-120", docs: docSet("INV-" + yr + "-0433", true), by: "Li Wei", why: ["Nome do titular da conta diverge do favorecido", "Beneficiary account name mismatch", "收款账户名称不一致"] });
  P("LP-" + d0 + "-0081", "shz", "Loja Maria Ltda", "pix", 12500, "processing", 2, 9, { order: "NF-88412", docs: docSet("NF-88412", true), by: "Li Wei" });
  P("PAY-" + d1 + "-0188", "rec", "S-002", "cny", 31430, "timeout", 3, 26 * 60, { why: ["Tempo esgotado no canal", "Channel timeout", "通道超时"] });
  P("PAY-" + d1 + "-0177", "rioe", "S-003", "cny", 35000, "failed", 3, 20 * 60, { why: ["Conta do favorecido encerrada", "Beneficiary account closed", "收款账户已注销"] });
  P("PAY-" + d1 + "-0170", "rec", "S-001", "cny", 35000, "completed", 4, 22 * 60);
  P("PAY-" + d2 + "-0141", "rec", "S-003", "cny", 21000, "failed", 3, 50 * 60, { why: ["Banco do favorecido recusou", "Beneficiary bank rejected", "收款银行拒绝"] });

  // ----- Exceptions: 3 failed, 2 stuck, 1 amount mismatch -----
  const pb = (id: string) => S.payments.find((p) => p.id === id)!;
  S.exceptions = [
    { id: "EX-" + d0 + "-07", type: "failed", ref: "PAY-" + d0 + "-0226", why: pb("PAY-" + d0 + "-0226").why!, amt: pb("PAY-" + d0 + "-0226").debit, ccy: "USD", owner: "LN", status: "open", at: m(21), notes: [], back: pb("PAY-" + d0 + "-0226").debit },
    { id: "EX-" + d1 + "-05", type: "failed", ref: "PAY-" + d1 + "-0177", why: pb("PAY-" + d1 + "-0177").why!, amt: 35000, ccy: "CNY", status: "open", at: n - 20 * H, notes: [], back: pb("PAY-" + d1 + "-0177").debit },
    { id: "EX-" + d2 + "-02", type: "failed", ref: "PAY-" + d2 + "-0141", why: pb("PAY-" + d2 + "-0141").why!, amt: 21000, ccy: "CNY", owner: "WQ", status: "open", at: n - 50 * H, notes: [{ t: n - 47 * H, op: "WQ", txt: "Bank says the account number has a typo; asked the buyer to confirm with the supplier." }], back: pb("PAY-" + d2 + "-0141").debit },
    { id: "EX-" + d1 + "-04", type: "stuck", ref: "PAY-" + d1 + "-0188", why: pb("PAY-" + d1 + "-0188").why!, amt: pb("PAY-" + d1 + "-0188").debit, ccy: "USD", status: "open", at: n - 25 * H, notes: [] },
    { id: "EX-" + d0 + "-06", type: "stuck", ref: "PAY-" + d0 + "-0207", why: pb("PAY-" + d0 + "-0207").why!, amt: pb("PAY-" + d0 + "-0207").debit, ccy: "USD", status: "open", at: m(198), notes: [] },
    { id: "EX-" + d0 + "-08", type: "mismatch", ref: "DEP-" + d0 + "-0051", why: ["Valor diferente da cotação: esperado BRL 10.000,00, recebido BRL 9.990,00", "Amount differs from the quote: expected BRL 10,000.00, received BRL 9,990.00", "金额与报价不符：应收 BRL 10,000.00，实收 BRL 9,990.00"], amt: 9990, ccy: "BRL", status: "open", at: m(120), notes: [] },
  ];

  // ----- Pix inflows (5 from Casa Lima total BRL 49,500 within 24 h) -----
  const X = (id: string, cust: string | undefined, payer: string, cnpj: string, brl: number, min: number, status: Pix["status"], conv: "USD" | "CNY" | null = null, o: Partial<Pix> = {}) => {
    const x: Pix = { id: "DEP-" + d0 + "-" + id, payer, cnpj, cust, brl, at: m(min), status, conv, ...o };
    if (conv && status === "matched") { const q = quoteFund(S, brl, conv); x.out = q.out; S.rev.push({ ref: x.id, route: conv === "USD" ? "BRL-USD" : "BRL-CNY", fee: q.fee / S.routes["BRL-USD"].mid, fx: q.margin, cost: S.routes[conv === "USD" ? "BRL-USD" : "BRL-CNY"].cost, at: x.at }); }
    S.pix.push(x);
  };
  X("0033", "lima", "Casa Lima Comércio", "56.789.012/0001-34", 9880, 410, "matched");
  X("0036", "lima", "Casa Lima Comércio", "56.789.012/0001-34", 9950, 335, "matched");
  X("0042", "shz", "Shenzhen Imports Ltda", "12.345.678/0001-90", 50000, 255, "matched");
  X("0044", "lima", "Casa Lima Comércio", "56.789.012/0001-34", 9800, 220, "matched");
  X("0047", undefined, "Comercial Silva Ltda", "45.678.901/0001-23", 18300, 162, "unmatched", null, { issue: ["Pagador não é uma empresa cadastrada: devolver à origem, pela regra", "Payer is not a registered business: return to origin, per rule", "付款方不是已注册企业：按规则退回原账户"] });
  X("0048", "lima", "Casa Lima Comércio", "56.789.012/0001-34", 9880, 155, "matched");
  X("0049", "rioc", "Rio Comércio Ltda", "23.456.789/0001-01", 75000, 148, "matched", "USD");
  X("0051", "lima", "Casa Lima Comércio", "56.789.012/0001-34", 9990, 120, "mismatch", null, { exp: 10000, issue: ["Valor diferente da cotação travada", "Amount differs from the locked quote", "金额与锁定报价不符"] });

  // ----- Compliance -----
  S.alerts = [
    { id: "TM-" + d0 + "-0017", kind: "tm", rule: ["Vários pagamentos perto do limite em 24 h", "Several payments near the limit within 24 h", "24 小时内多笔接近限额"], cust: "lima", who: "Casa Lima Comércio", amt: 49500, ccy: "BRL", risk: "high", det: ["5 entradas Pix · cerca de BRL 9.900 cada", "5 Pix inflows · about BRL 9,900 each", "5 笔 Pix 入金 · 每笔约 BRL 9,900"], status: "open", at: m(118) },
    { id: "TM-" + d0 + "-0015", kind: "tm", rule: ["Primeiro pagamento grande a favorecido novo", "New payee, large first payment", "新收款方首笔大额"], cust: "rioc", who: "Rio Comércio Ltda", amt: 20025, ccy: "USD", risk: "med", det: ["Yiwu Home Goods · 1,4× o tíquete usual", "Yiwu Home Goods · 1.4× the usual ticket", "义乌家居用品 · 为通常金额的 1.4 倍"], ref: "PAY-" + d0 + "-0222", status: "open", at: m(85) },
    { id: "TM-" + d0 + "-0014", kind: "tm", rule: ["Pagamento para um país novo", "Payment to a new country", "向新国家付款"], cust: "lima", who: "Casa Lima Comércio", amt: 3540000, ccy: "ARS", risk: "low", det: ["Primeiro pagamento à Argentina (piloto)", "First payment to Argentina (pilot)", "首次向阿根廷付款（试点）"], ref: "PAY-" + d0 + "-0214", status: "open", at: m(207) },
    { id: "TM-" + d0 + "-0013", kind: "tm", rule: ["Entrada e saída rápidas", "Rapid in and out", "快进快出"], cust: "rioe", who: "Rio Eletrônicos SA", amt: 24800, ccy: "USD", risk: "low", det: ["Pago 30 min após o aporte", "Paid out 30 min after funding", "入金 30 分钟后即付出"], ref: "PAY-" + d0 + "-0218", status: "open", at: m(17) },
    { id: "TM-" + d0 + "-0012", kind: "tm", rule: ["Aporte Pix de terceiro", "Pix funding from a third party", "第三方 Pix 入金"], who: "Comercial Silva Ltda", amt: 18300, ccy: "BRL", risk: "med", det: ["CNPJ não cadastrado na NexaPay", "CNPJ not registered with NexaPay", "该 CNPJ 未在 NexaPay 注册"], ref: "DEP-" + d0 + "-0047", status: "open", at: m(161) },
    { id: "TM-" + d0 + "-0011", kind: "tm", rule: ["Um pagador aporta mais de BRL 500.000 em um dia", "One payer funds more than BRL 500,000 in a day", "同一付款方单日入金超过 BRL 500,000"], cust: "rioe", who: "Rio Eletrônicos SA", amt: 520000, ccy: "BRL", risk: "med", det: ["4 entradas Pix desde 07:00", "4 Pix inflows since 07:00", "07:00 以来 4 笔 Pix 入金"], status: "open", at: m(140) },
    { id: "SH-" + d0 + "-0016", kind: "sanc", rule: ["Nome do favorecido parecido com lista de sanções", "Payee name similar to a sanctions list", "收款方名称近似制裁名单"], who: "Foshan Ceramics Co.", amt: 56000, ccy: "CNY", risk: "check", det: ["Similaridade 0,87 com uma entrada de lista", "0.87 similarity to a list entry", "与名单条目相似度 0.87"], ref: "PAY-" + d0 + "-0225", status: "open", at: m(59), score: 0.87 },
  ];
  S.cases = [
    { id: "CASE-" + d0 + "-004", who: "Porto Alegre Eletrônicos", cust: "poa", title: ["Transações atípicas: empresa congelada", "Unusual transactions: business frozen", "异常交易：企业已冻结"], status: "open", at: m(343), by: "LY", notes: [{ t: m(343), op: "LY", txt: "Frozen pending review of 3 split payouts to a new payee." }] },
    { id: "CASE-" + d1 + "-003", who: "Comercial Silva Ltda", title: ["Aportes de terceiros não cadastrados", "Funding from unregistered third parties", "未注册第三方入金"], status: "open", at: n - 23 * H, by: "CJ", notes: [] },
  ];
  S.infos = [
    { id: "IR-" + d0 + "-0009", who: "Rio Comércio Ltda", cust: "rioc", what: ["Origem dos recursos e contrato do PAY-0222", "Source of funds and contract for PAY-0222", "PAY-0222 的资金来源及合同"], at: m(80), by: "LY", status: "awaiting", ref: "PAY-" + d0 + "-0222" },
    { id: "IR-" + d1 + "-0008", who: "Casa Lima Comércio", cust: "lima", what: ["Declaração de beneficiários finais atualizada", "Updated beneficial-owner declaration", "更新的受益所有人声明"], at: n - 25 * H, by: "ZW", status: "awaiting", ref: "KYB-" + d1 + "-0026" },
    { id: "IR-" + d2 + "-0006", who: "Curitiba Têxtil", what: ["Comprovante de endereço legível", "Legible proof of address", "清晰的地址证明"], at: n - 51 * H, by: "ZW", status: "awaiting", ref: "KYB-" + d2 + "-0019" },
  ];

  // ----- Four-eyes requests -----
  S.approvals = [
    { id: "AP-0005", kind: "lim", ref: "adv", what: ["Nível Avançado · teto diário USD 150.000 → 200.000", "Advanced tier · daily cap USD 150,000 → 200,000", "高级 · 每日上限 USD 150,000 → 200,000"], why: "Seasonal purchase growth", by: "LN", at: m(70), st: "pending", p: { tier: "adv", perTx: 50000, daily: 200000, monthly: 1000000 } },
    { id: "AP-0004", kind: "price", ref: "BRL-CNY", what: ["BRL → CNY · spread 0,45% → 0,40%", "BRL → CNY · spread 0.45% → 0.40%", "BRL → CNY · 点差 0.45% → 0.40%"], why: "Pilot pricing for CNY funding", by: "WQ", at: m(180), st: "pending", p: { route: "BRL-CNY", mid: 0.7708, spread: 0.4, fee: 100 } },
    { id: "AP-0003", kind: "xfer", ref: "RB-" + d0 + "-03", what: ["Transferência: provedor de USD → parceiro na China · USD 300.000", "Transfer: USD provider → China partner · USD 300,000", "调拨：USD 账户提供方 → 中国付款合作方 · USD 300,000"], why: "Top up CNY prefund before the afternoon peak", by: "WQ", at: m(40), st: "pending", p: { k: "RB-" + d0 + "-03", amt: 300000 } },
    { id: "AP-0002", kind: "tier", ref: "rec", what: ["Recife Casa & Decoração · Padrão → Avançado", "Recife Casa & Decoração · Standard → Advanced", "Recife Casa & Decoração · 标准 → 高级"], why: "Quarterly purchase peak", by: "CJ", at: n - 21 * H - 15 * MIN, st: "pending", p: { cust: "rec", tier: "adv" } },
    { id: "AP-0001", kind: "key", ref: "webhook-prod", what: ["Rotacionar chave webhook-prod", "Rotate key webhook-prod", "轮换密钥 webhook-prod"], why: "Scheduled rotation", by: "SL", at: n - 28 * H, st: "approved", ok: "LY", okAt: n - 27 * H, p: { k: "webhook-prod" } },
  ];

  // ----- Audit log (append-only) -----
  S.audit = [
    { t: m(21), op: "S", cat: "pay", a: ["Repasse falhou: valores devolvidos à conta em USD", "Payout failed: funds returned to the USD account", "付款失败：资金已退回 USD 账户"], ref: "PAY-" + d0 + "-0226", why: "Beneficiary account name mismatch", eyes: "none" },
    { t: m(70), op: "LN", cat: "lim", a: ["Mudança de limite proposta", "Limit change proposed", "已提出限额变更"], ref: "Advanced", why: "Seasonal purchase growth", eyes: "pending" },
    { t: m(85), op: "S", cat: "pay", a: ["Pagamento retido para revisão de compliance", "Payment held for compliance review", "付款已转入合规审核"], ref: "PAY-" + d0 + "-0222", why: "TM-" + d0 + "-0015", eyes: "none" },
    { t: m(310), op: "ZW", cat: "kyb", a: ["KYB aprovado", "KYB approved", "KYB 审核通过"], ref: "Shenzhen Imports Ltda", why: "Documents complete, checks consistent", eyes: "none" },
    { t: m(343), op: "LY", cat: "freeze", a: ["Empresa congelada", "Business frozen", "冻结企业"], ref: "Porto Alegre Eletrônicos", why: "Suspected unusual transactions", eyes: "SL" },
    { t: m(349), op: "ZW", cat: "kyb", a: ["Revisão periódica aprovada · Seller ID mantido", "Periodic review approved · Seller ID kept", "定期复审通过 · 保留 Seller ID"], ref: "S-001", why: "Licence and account unchanged", eyes: "none" },
    { t: n - 21 * H - 15 * MIN, op: "CJ", cat: "lim", a: ["Mudança de nível proposta", "Tier change proposed", "已提出等级变更"], ref: "Recife Casa & Decoração", why: "Quarterly purchase peak", eyes: "pending" },
    { t: n - 22 * H, op: "WQ", cat: "funds", a: ["Transferência entre parceiros aprovada", "Transfer between partners approved", "合作方间调拨已批准"], ref: "RB-" + d1 + "-07", why: "Requested by Li Na", eyes: "WQ" },
    { t: n - 28 * H, op: "SL", cat: "sys", a: ["Chave de API rotacionada", "API key rotated", "轮换 API 密钥"], ref: "webhook-prod", why: "Scheduled rotation", eyes: "LY" },
    { t: n - 51 * H, op: "ZW", cat: "kyb", a: ["Informação solicitada", "Information requested", "请求补充资料"], ref: "Curitiba Têxtil", why: "Proof of address is blurry", eyes: "none" },
    { t: n - 2 * D - 5 * H, op: "LY", cat: "kyb", a: ["KYB rejeitado", "KYB rejected", "KYB 已拒绝"], ref: "Sul Ferragens ME", why: "Potential sanctions match not cleared", eyes: "none" },
    { t: n - 4 * D, op: "SL", cat: "staff", a: ["Papel atribuído: Atendimento", "Role assigned: Customer service", "已分配角色：客服专员"], ref: "Ana Souza", why: "New hire", eyes: "none" },
    { t: n - 6 * D, op: "LY", cat: "sid", a: ["Seller ID emitido", "Seller ID issued", "签发 Seller ID"], ref: "S-005", why: "KYB passed", eyes: "none" },
  ];

  // ----- Customer service threads -----
  S.threads = [
    { id: "MSG-0005", who: "Shenzhen Imports Ltda", side: "buyer", subj: ["PAY-0225 pede romaneio", "PAY-0225 asks for a packing list", "PAY-0225 需要装箱单"], ref: "PAY-" + d0 + "-0225", st: "open", unread: true, msgs: [{ t: m(52), from: "c", txt: ["Olá, o pagamento PAY-0225 pede o romaneio. Posso enviar um PDF escaneado?", "Hi, payment PAY-0225 asks for a packing list. Can I upload a scanned PDF?", "您好，付款 PAY-0225 需要装箱单。可以上传扫描的 PDF 吗？"] }] },
    { id: "MSG-0004", who: "Casa Lima Comércio", side: "buyer", subj: ["Por que meu Pix de BRL 9.990 ficou pendente?", "Why is my BRL 9,990 Pix on hold?", "为什么我的 BRL 9,990 Pix 被挂起？"], ref: "DEP-" + d0 + "-0051", st: "open", unread: true, msgs: [{ t: m(95), from: "c", txt: ["Mandei BRL 9.990 e o app diz que o valor não confere. O que faço?", "I sent BRL 9,990 and the app says the amount doesn't match. What should I do?", "我汇了 BRL 9,990，应用提示金额不符。该怎么办？"] }] },
    { id: "MSG-0003", who: "Guangzhou Textile Co., Ltd.", side: "seller", subj: ["O PO-" + yr + "-118 já foi pago?", "Has PO-" + yr + "-118 been paid?", "PO-" + yr + "-118 已付款了吗？"], ref: "PAY-" + d0 + "-0219", st: "closed", unread: false, msgs: [{ t: m(104), from: "c", txt: ["Vocês podem confirmar o pagamento do PO-" + yr + "-118?", "Can you confirm payment for PO-" + yr + "-118?", "请确认 PO-" + yr + "-118 是否已付款？"] }, { t: m(100), from: "AS", txt: ["Sim: CNY 70.000,00 creditados às " + "12:41, recibo disponível no app do vendedor.", "Yes: CNY 70,000.00 credited, receipt available in the seller app.", "是的：CNY 70,000.00 已入账，回单可在卖方应用查看。"] }] },
    { id: "MSG-0002", who: "Recife Casa & Decoração", side: "buyer", subj: ["Quando sai o aumento de limite?", "When will the limit increase be approved?", "限额提升什么时候批准？"], st: "open", unread: false, msgs: [{ t: n - 20 * H, from: "c", txt: ["Temos um pico de compras neste trimestre. O aumento já foi aprovado?", "We have a purchase peak this quarter. Has the increase been approved?", "本季度采购高峰，提额批了吗？"] }, { t: n - 19 * H, from: "AS", txt: ["Está em revisão por duas pessoas; avisamos assim que for decidido.", "It is under two-person review; we will tell you as soon as it is decided.", "正在双人复核中，决定后会第一时间通知您。"] }] },
  ];

  // ----- App activity for the buyer (Shenzhen Imports) -----
  S.acts = [
    { cust: "shz", t: m(9), k: ["Pix para Loja Maria Ltda", "Pix to Loja Maria Ltda", "Pix 付款给 Loja Maria Ltda"], ccy: "BRL", amt: -12505, ref: "LP-" + d0 + "-0081" },
    { cust: "shz", t: m(21), k: ["Devolvido: Foshan Ceramics", "Returned: Foshan Ceramics", "退回：佛山陶瓷"], ccy: "USD", amt: 8025, ref: "PAY-" + d0 + "-0226", st: "returned" },
    { cust: "shz", t: m(35), k: ["Foshan Ceramics Co., Ltd.", "Foshan Ceramics Co., Ltd.", "佛山陶瓷有限公司"], ccy: "CNY", amt: -56000, ref: "PAY-" + d0 + "-0226" },
    { cust: "shz", t: m(60), k: ["Foshan Ceramics Co., Ltd.", "Foshan Ceramics Co., Ltd.", "佛山陶瓷有限公司"], ccy: "CNY", amt: -56000, ref: "PAY-" + d0 + "-0225" },
    { cust: "shz", t: m(108.67), k: ["Guangzhou Textile Co., Ltd.", "Guangzhou Textile Co., Ltd.", "广州纺织有限公司"], ccy: "CNY", amt: -70000, ref: "PAY-" + d0 + "-0219" },
    { cust: "shz", t: m(255), k: ["Entrada Pix em BRL", "BRL Pix inflow", "BRL Pix 入账"], ccy: "BRL", amt: 50000, ref: "DEP-" + d0 + "-0042" },
  ];

  // ----- Background volume, so today's figures match the operation shown in the video -----
  const tp = S.payments.filter((p) => n - p.at < D), live = tp.filter((p) => ["failed", "cancelled", "refunded"].indexOf(p.status) < 0);
  const usdP = live.filter((p) => p.src === "USD").reduce((s, p) => s + p.prin, 0), cnyP = live.filter((p) => p.ccy === "CNY").reduce((s, p) => s + p.amt, 0);
  S.base.pay = { n: 128 - tp.length, usd: 1284500 - usdP, cny: 3120000 - cnyP, nCny: 54 - live.filter((p) => p.ccy === "CNY").length, nUsd: 46 - live.filter((p) => p.ccy === "USD").length };
  const tx = S.pix.filter((x) => n - x.at < D);
  S.base.pix = { n: 46 - tx.length, brl: 4862000 - tx.reduce((s, x) => s + x.brl, 0) };
  // References carry the calendar date of their own event (a payment made late yesterday says so in its ID).
  const map: [string, string][] = [], fix = (id: string, at: number) => { const r = /^([A-Z]+)-(\d{8})-(.+)$/.exec(id); if (r && r[2] !== ymd(at)) map.push([id, r[1] + "-" + ymd(at) + "-" + r[3]]); };
  S.payments.forEach((p) => fix(p.id, p.at)); S.pix.forEach((x) => fix(x.id, x.at)); S.kyb.forEach((k) => fix(k.id, k.at)); S.exceptions.forEach((e) => fix(e.id, e.at));
  S.alerts.forEach((a) => fix(a.id, a.at)); S.cases.forEach((c) => fix(c.id, c.at)); S.infos.forEach((r) => fix(r.id, r.at)); S.xfers.forEach((x) => fix(x.id, x.at));
  if (!map.length) return S;
  let j = JSON.stringify(S); map.forEach(([a, b]) => { j = j.split(a).join(b); });
  return JSON.parse(j) as State;
}

/** Moves every timestamp of a saved scenario forward by `delta` ms, so a scenario saved days ago still reads as "today". */
export function rebase(S: State, delta: number) {
  const sh = (v: number) => (v ? v + delta : v), shN = (a: Note[]) => a.forEach((x) => (x.t = sh(x.t)));
  S.anchor = sh(S.anchor);
  S.custs.forEach((c) => (c.since = sh(c.since)));
  S.sups.forEach((s) => (s.kybAt = sh(s.kybAt)));
  S.kyb.forEach((k) => { k.due = sh(k.due); k.at = sh(k.at); k.hist.forEach((h) => (h.t = sh(h.t))); });
  S.payments.forEach((p) => { p.at = sh(p.at); p.t = p.t.map(sh); if (p.due) p.due = sh(p.due); });
  S.exceptions.forEach((e) => { e.at = sh(e.at); shN(e.notes); });
  S.pix.forEach((x) => (x.at = sh(x.at)));
  S.rev.forEach((r) => (r.at = sh(r.at)));
  S.xfers.forEach((x) => (x.at = sh(x.at)));
  S.diffs.forEach((x) => shN(x.notes));
  S.alerts.forEach((a) => (a.at = sh(a.at)));
  S.cases.forEach((c) => { c.at = sh(c.at); shN(c.notes); });
  S.infos.forEach((r) => (r.at = sh(r.at)));
  S.approvals.forEach((a) => { a.at = sh(a.at); if (a.okAt) a.okAt = sh(a.okAt); });
  S.audit.forEach((a) => (a.t = sh(a.t)));
  S.threads.forEach((t) => t.msgs.forEach((x) => (x.t = sh(x.t))));
  S.acts.forEach((a) => (a.t = sh(a.t)));
  Object.keys(S.keys).forEach((k) => (S.keys[k] = sh(S.keys[k])));
  (Object.keys(S.staff) as OpId[]).forEach((k) => (S.staff[k].last = sh(S.staff[k].last)));
  S.escrows.forEach((e) => { e.due = sh(e.due); e.at = sh(e.at); if (e.ev) e.ev.at = sh(e.ev.at); });
  S.base.recon.day = sh(S.base.recon.day);
  if (S.sess.quote) { S.sess.quote.exp = sh(S.sess.quote.exp); S.sess.quote.at = sh(S.sess.quote.at); }
  if (S.sess.pixExp) S.sess.pixExp = sh(S.sess.pixExp);
  if (S.sess.pq) S.sess.pq.exp = sh(S.sess.pq.exp);
}
export { H };
