import React from "react";
import { ArrowRight, ArrowUp, Copy, Download, Printer, RotateCcw, Search, Sparkles, Square, Undo2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, esc, fmtD, money, num, dataNote, aiWho } from "@/lib/i18n";
import { ROUTE_L, TIER_L, quoteFund, quotePay } from "@/lib/data";
import { app, go, setUI, useApp } from "@/lib/store";
import { runForecast } from "@/lib/forecast";
import { NOT_CONFIGURED, aiAgent, aiErr, aiOff, aiReady, aiSource, aiWeb, callClaude, chatSystem, mdLite, modelName, useAi } from "@/lib/claude";
import { chatTurn, newChat, type Chat, type Cite } from "@/lib/agent";
import { TOOLS as AI_TOOLS, ops, undo } from "@/lib/aiops";
import { POOL_PREV, actions, alertsOpen, excOpen, kybOpen, opName, overview, pendingAppr, search, cnProjection, riskReg } from "@/lib/domain";
import { prospectHits } from "@/lib/radar";
import { canSave, copyText, deliver, inFrame, saveFile } from "@/lib/files";
import * as A from "@/lib/actions";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DictArea } from "./Dictation";
import { Btn, KV, Msg, SafeLink } from "./ui";
import { LangSwitch, TOOLS, openTool } from "./nav";
export { copyText };

// ========== ASSISTANT (local, rule-based) ==========
const pool = () => POOL_PREV.reduce((a, r) => a + r.fee + r.fx - r.cost, 0);
const KB: [RegExp, () => string][] = [
  [/previs|forecast|tend[eê]n|trend|odds|chances?|probab|cen[aá]rio|scenario|monte carlo|\bia\b|\bai\b|预测|趋势|概率|情景/i, () => { const f = runForecast({ h: 14, conf: 90, vol: 1, shift: 0, seed: 7 }), top = f.events.filter((e) => !e.good).sort((a, b) => b.p * b.impact - a.p * a.impact)[0]; return T("A <b>previsão com IA</b> fica no topo de <b>Análise de risco</b>: tendência de cada indicador, chances dos eventos, Monte Carlo da carteira em CNY e cenários. Agora: temperatura de risco <b>" + f.temp + "/100</b>; evento mais provável: " + TA(top.l).toLowerCase() + " (<b>" + Math.round(top.p * 100) + "%</b>).", "The <b>AI forecast</b> sits at the top of <b>Risk analytics</b>: each measure's trend, event odds, a Monte Carlo of the CNY book and scenarios. Now: risk temperature <b>" + f.temp + "/100</b>; most likely event: " + TA(top.l).toLowerCase() + " (<b>" + Math.round(top.p * 100) + "%</b>).", "<b>AI 预测</b>位于<b>风险分析</b>页面顶部：各指标趋势、事件概率、CNY 头寸蒙特卡洛与情景。当前风险温度 <b>" + f.temp + "/100</b>；最可能的事件：" + TA(top.l) + "（<b>" + Math.round(top.p * 100) + "%</b>）。"); }],
  [/risco|risk|风险|var\b|matri[zx]|gr[áa]fico|chart|f[óo]rmula|formula|kri|图表|公式|矩阵/i, () => { const r = riskReg()[0]; return T("Todos os gráficos, fórmulas e a matriz estão em <b>Análise de risco</b> (menu, tecla 5) e também em cada módulo do console, na opção “Análise de risco”: modelo de KYB, risco de mercado (VaR, sensibilidade, janela de cotação), uso dos limites, risco operacional, liquidez e monitoramento. Maior risco agora: <b>" + TA(r.t) + "</b> (" + r.s + "/25).", "Every chart, formula and the matrix are on the <b>Risk analytics</b> page (menu, key 5) and in each console module under “Risk analytics”: KYB model, market risk (VaR, sensitivity, quote window), limit usage, operational risk, liquidity and monitoring. Top risk now: <b>" + TA(r.t) + "</b> (" + r.s + "/25).", "所有图表、公式和矩阵都在<b>风险分析</b>页面（菜单，按键 5），各控制台模块的“风险分析”中也有：KYB 模型、市场风险（VaR、敏感度、报价窗口）、限额使用、操作风险、流动性与监控。当前最高风险：<b>" + TA(r.t) + "</b>（" + r.s + "/25）。"); }],
  [/mercado|market|corredor|corridor|171|70[.,]9|25[.,]3|cebc|市场|贸易额|通道/i, () => T("O comércio de bens China–Brasil chegou a <b>USD 171 bi</b> em 2025 (+8,2%). O Brasil importou <b>USD 70,9 bi</b> da China, um recorde (+11,5%), e <b>25,3%</b> das importações do Brasil vêm da China, seu maior parceiro. Fonte: CEBC, jan. 2026.", "China–Brazil goods trade reached <b>USD 171 bn</b> in 2025 (+8.2%). Brazil imported a record <b>USD 70.9 bn</b> from China (+11.5%), and <b>25.3%</b> of Brazil's imports come from China, its largest partner. Source: CEBC, Jan 2026.", "2025 年中巴货物贸易额达 <b>1710 亿美元</b>（+8.2%）。巴西自华进口创纪录 <b>709 亿美元</b>（+11.5%），<b>25.3%</b> 的巴西进口来自中国，中国是其最大贸易伙伴。来源：CEBC，2026 年 1 月。")],
  [/problema|problem|wire|correspondent|transfer[êe]ncia|问题|电汇|代理行/i, () => T("Na transferência bancária, BRL vira USD num banco brasileiro, passa por bancos correspondentes e vira CNY num banco chinês. Custo = Σ tarifas + Σ spreads; tempo = Σ atrasos. O comprador pergunta “cadê meu dinheiro?”, o fornecedor “quando chega?”.", "In a bank wire, BRL becomes USD at a Brazilian bank, crosses correspondent banks and becomes CNY at a Chinese bank. Cost = Σ fees + Σ spreads; time = Σ delays. The buyer asks “where is my money?”, the supplier “when will it arrive?”.", "银行电汇中，BRL 在巴西银行换成 USD，经过代理行，再在中国境内银行换成 CNY。成本 = Σ 费用 + Σ 点差；时间 = Σ 延迟。买方问“我的钱到哪了？”，供应商问“什么时候到？”。")],
  [/pix.*(79|35|170)|estat|statistic|banco central|bcb/i, () => T("O Pix teve 79,8 bi de transações em 2025 (+25,7%), movimentou BRL 35,36 tri e é usado por mais de 170 milhões de pessoas, cerca de 80% da população (Banco Central do Brasil).", "Pix handled 79.8 bn transactions in 2025 (+25.7%), moved BRL 35.36 tn and is used by 170 M+ people, about 80% of the population (Banco Central do Brasil).", "2025 年 Pix 交易 798 亿笔（+25.7%），交易额 35.36 万亿雷亚尔，用户超过 1.7 亿，约占人口 80%（巴西中央银行）。")],
  [/escrow|proteg|protect|disput|cust[óo]dia|托管|担保|争议/i, () => { const n = app.S.escrows.filter((e) => e.status !== "done").length; return T("Fase 2, escrow: primeiro as condições, depois o pagamento. O comprador trava os fundos (ex.: PO-2026-121, USD 10.000, condição laudo de inspeção), o vendedor envia a prova (SGS), o comprador confirma e libera. Sem confirmação, disputa nos termos. Liberação pelas operações exige duas pessoas. Em aberto: <b>" + n + "</b>.", "Phase 2, escrow: agree conditions first, then pay. The buyer locks funds (e.g. PO-2026-121, USD 10,000, condition: inspection report), the seller uploads proof (SGS), the buyer confirms and releases. Without confirmation, dispute under the terms. Operations releases need two people. Open: <b>" + n + "</b>.", "阶段二 托管：先约定条件再付款。买方锁定资金（如 PO-2026-121，USD 10,000，条件为验货报告），卖方上传凭证（SGS），买方确认后放款；未确认则按条款处理争议。运营放款需两人。进行中：<b>" + n + "</b>。"); }],
  [/financ|cr[ée]dit|lender|credor|融资|信贷/i, () => T("Fase 3 (planejada): compras verificadas → dados comerciais confiáveis → crédito do parceiro. Crédito comercial, antecipação de faturas e fluxo de caixa, aprovados de forma independente pelos credores.", "Phase 3 (planned): verified purchases → trusted trade data → partner credit. Trade credit, invoice financing and cash-flow financing, approved independently by the lenders.", "阶段三（规划中）：已核验采购 → 可信贸易数据 → 合作方授信。贸易信贷、发票融资和现金流融资，由放款机构独立审批。")],
  [/kyb|verifica|cnpj|onboard|cadastro|审核|验证|开户/i, () => { const o = kybOpen(); return T("KYB em 9 passos: CNPJ (só empresas do Brasil, CPF não), dados do cadastro, sócios com ≥ 25% e seus documentos, pagador autorizado, documentos, atividade e declarações. No console, revisão de uma página; risco alto pede 2º revisor de compliance. Em aberto: <b>" + o.length + "</b>.", "9-step KYB: CNPJ (Brazil companies only, no CPF), registry data, owners with ≥ 25% and their IDs, authorised payer, documents, activity and declarations. In the console, a one-page review; high risk needs a 2nd compliance reviewer. Open: <b>" + o.length + "</b>.", "9 步 KYB：CNPJ（仅限巴西企业，不支持 CPF）、登记信息、持股 ≥ 25% 股东及证件、授权付款人、文件、业务与声明。控制台一页式审核；高风险需第二位合规审核人。待处理：<b>" + o.length + "</b>。"); }],
  [/aporte|fund|cota[çc][ãa]o|quote|入金|报价|pix/i, () => { const q = quoteFund(app.S, 50000, "USD"); return T("USD creditado = (BRL enviado − tarifa − imposto) ÷ taxa travada. Agora: (50.000 − " + q.fee + " − " + q.tax + ") ÷ " + num(q.rate, 4) + " = <b>" + money(q.out, "USD") + "</b>. Cotação vale " + app.S.quoteSec + " s; pague o Pix em até " + app.S.pixMin + " min.", "USD credited = (BRL sent − fee − tax) ÷ locked rate. Now: (50,000 − " + q.fee + " − " + q.tax + ") ÷ " + num(q.rate, 4) + " = <b>" + money(q.out, "USD") + "</b>. Quote valid " + app.S.quoteSec + " s; pay the Pix within " + app.S.pixMin + " min.", "入账 USD =（汇出 BRL − 费用 − 税费）÷ 锁定汇率。当前：(50,000 − " + q.fee + " − " + q.tax + ") ÷ " + num(q.rate, 4) + " = <b>" + money(q.out, "USD") + "</b>。报价有效 " + app.S.quoteSec + " 秒；请在 " + app.S.pixMin + " 分钟内付款。"); }],
  [/spread|tarifa|fee|c[âa]mbio|\bfx\b|taxa|rate|汇率|费用|点差|pre[çc]o|pricing/i, () => { const q = quotePay(app.S, "CNY", 70000); return T("Preço por rota: " + (Object.keys(app.S.routes) as (keyof typeof ROUTE_L)[]).map((k) => TA(ROUTE_L[k].l) + " tarifa " + app.S.routes[k].fee + " " + app.S.routes[k].feeCcy + (app.S.routes[k].spread ? " · spread " + app.S.routes[k].spread + "%" : "")).join("; ") + ". Ex.: CNY 70.000 = USD " + num(q.prin, 2) + " + " + q.fee + " = <b>" + money(q.debit, "USD") + "</b>. Mudanças exigem 4 olhos.", "Pricing per route: " + (Object.keys(app.S.routes) as (keyof typeof ROUTE_L)[]).map((k) => TA(ROUTE_L[k].l) + " fee " + app.S.routes[k].fee + " " + app.S.routes[k].feeCcy + (app.S.routes[k].spread ? " · spread " + app.S.routes[k].spread + "%" : "")).join("; ") + ". E.g. CNY 70,000 = USD " + num(q.prin, 2) + " + " + q.fee + " = <b>" + money(q.debit, "USD") + "</b>. Changes need four eyes.", "按线路定价：" + (Object.keys(app.S.routes) as (keyof typeof ROUTE_L)[]).map((k) => TA(ROUTE_L[k].l) + " 费用 " + app.S.routes[k].fee + " " + app.S.routes[k].feeCcy + (app.S.routes[k].spread ? " · 点差 " + app.S.routes[k].spread + "%" : "")).join("；") + "。例：CNY 70,000 = USD " + num(q.prin, 2) + " + " + q.fee + " = <b>" + money(q.debit, "USD") + "</b>。变更需四眼复核。"); }],
  [/limit|teto|cap|psav|限额|上限|tier|n[íi]vel/i, () => T("Níveis (por pagamento / dia / mês, USD): " + app.S.tiers.map((t) => TA(TIER_L[t.k]) + " " + num(t.perTx) + " / " + num(t.daily) + " / " + num(t.monthly)).join("; ") + ". Regra PSAV: até USD 100.000 por pagamento internacional sem contraparte autorizada em câmbio. Pendentes: <b>" + (pendingAppr("lim").length + pendingAppr("tier").length) + "</b>.", "Tiers (per payment / day / month, USD): " + app.S.tiers.map((t) => TA(TIER_L[t.k]) + " " + num(t.perTx) + " / " + num(t.daily) + " / " + num(t.monthly)).join("; ") + ". PSAV rule: up to USD 100,000 per international payment without an FX-authorised counterparty. Pending: <b>" + (pendingAppr("lim").length + pendingAppr("tier").length) + "</b>.", "等级（单笔 / 每日 / 每月，USD）：" + app.S.tiers.map((t) => TA(TIER_L[t.k]) + " " + num(t.perTx) + " / " + num(t.daily) + " / " + num(t.monthly)).join("；") + "。PSAV 规则：交易对手非外汇授权机构时单笔国际付款最高 USD 100,000。待复核：<b>" + (pendingAppr("lim").length + pendingAppr("tier").length) + "</b>。")],
  [/concilia|reconcil|对账|saldo.*parceiro|partner balance|头寸/i, () => { const o = app.S.diffs.filter((d) => d.status !== "resolved").length, p = cnProjection(); return T("Fundos: entradas Pix, saldos nos três parceiros e conciliação. Diferenças em aberto: <b>" + o + "</b>. " + (p.warn ? "Atenção: CNY do parceiro na China perto da linha de segurança." : "Pré-financiamento acima da linha de segurança."), "Funds: Pix inflows, balances at the three partners and reconciliation. Open differences: <b>" + o + "</b>. " + (p.warn ? "Watch out: the China partner's CNY is near the safety line." : "Prefund above the safety line."), "资金：Pix 入金、三家合作方头寸与对账。未结差异：<b>" + o + "</b>。" + (p.warn ? "注意：中国合作方 CNY 接近安全线。" : "预存高于安全线。")); }],
  [/receita|revenue|pool|principal|收入|分润|分成/i, () => T("Pool = tarifas cobradas + margem de câmbio realizada − custos diretos acordados. Mês passado: 18.420 + 9.860 − 6.130 = <b>" + money(pool(), "USD") + "</b>. O principal do cliente nunca entra.", "Pool = fees collected + realised FX margin − agreed direct costs. Last month: 18,420 + 9,860 − 6,130 = <b>" + money(pool(), "USD") + "</b>. Customer principal is never included.", "分润池 = 已收费用 + 已实现汇差 − 约定直接成本。上月：18,420 + 9,860 − 6,130 = <b>" + money(pool(), "USD") + "</b>。客户本金不计入。")],
  [/exce[çc]|exception|falh|failed|stuck|travad|mismatch|异常|失败|卡单/i, () => T("Exceções: falhas, travados e valores divergentes, com responsável, idade e nota obrigatória. Em aberto: <b>" + excOpen().length + "</b>. Repasse falho devolve os fundos à conta em USD; estorno manual exige 4 olhos.", "Exceptions: failed, stuck and amount mismatch, with owner, age and a required note. Open: <b>" + excOpen().length + "</b>. A failed payout returns funds to the USD account; a manual refund needs four eyes.", "异常：失败、卡单和金额差，含负责人、时长与必填备注。未结：<b>" + excOpen().length + "</b>。付款失败资金退回 USD 账户；人工退款需四眼复核。")],
  [/compliance|audit|auditoria|alert|san[çc]|sanction|合规|审计|预警|制裁/i, () => T("Compliance: monitoramento (" + app.S.alerts.filter((a) => a.kind === "tm" && a.status === "open").length + " alertas), sanções, casos e pedidos de informação. Decisões de risco alto pedem 2º revisor. Trilha de auditoria só aceita novos registros: " + app.S.audit.length + ".", "Compliance: monitoring (" + app.S.alerts.filter((a) => a.kind === "tm" && a.status === "open").length + " alerts), sanctions, cases and info requests. High-risk decisions need a 2nd reviewer. The audit log is append-only: " + app.S.audit.length + " entries.", "合规：交易监控（" + app.S.alerts.filter((a) => a.kind === "tm" && a.status === "open").length + " 条预警）、制裁、案件与资料请求。高风险决定需第二审核人。审计日志只能追加：" + app.S.audit.length + " 条。")],
  [/4 olhos|four.?eyes|aprova|approv|四眼|审批|papel|role|operador|operator|权限/i, () => T("Regra de 4 olhos: quem pede não aprova. Limites, preço, estornos, congelamento, chaves de API, transferências e liberações de escrow passam por duas pessoas. Pendentes: <b>" + pendingAppr().length + "</b>. Troque de operador no topo para testar.", "Four-eyes rule: the requester does not approve. Limits, pricing, refunds, freezes, API keys, transfers and escrow releases go through two people. Pending: <b>" + pendingAppr().length + "</b>. Switch operator at the top to test.", "四眼原则：申请人不能批准。限额、定价、退款、冻结、API 密钥、调拨和托管放款均需两人。待批：<b>" + pendingAppr().length + "</b>。可在顶部切换操作员测试。")],
  [/fornecedor|supplier|seller|vendedor|供应商|卖方/i, () => T("O fornecedor envia o Seller ID (ex.: S-001). O comprador vê nome legal em chinês e inglês, KYB e contas de recebimento (USD nomeada e CNY vinculada). Verificação não é garantia de entrega. O vendedor vê cada crédito com o número do pedido.", "The supplier sends their Seller ID (e.g. S-001). The buyer sees the legal name in Chinese and English, KYB and receiving accounts (USD named and CNY bound). Verification is not a delivery guarantee. The seller sees every credit with the order number.", "供应商发送 Seller ID（如 S-001）。买方可看到中英文法定名称、KYB 及收款账户（USD 实名与 CNY 绑定）。验证不代表交付保证。卖方可看到每笔入账及订单号。")],
  [/documento|document|invoice|fatura|packing|romaneio|prazo|deadline|文件|发票|装箱/i, () => T("Documentos do pagamento: fatura comercial e romaneio obrigatórios, contrato opcional. Se faltar algo, o pagamento fica em “documentos necessários” por 3 dias; depois é cancelado e o valor volta à conta em USD. Pendentes agora: <b>" + overview().docs + "</b>.", "Payment documents: commercial invoice and packing list required, contract optional. If something is missing the payment waits in “documents needed” for 3 days; then it is cancelled and the money returns to the USD account. Pending now: <b>" + overview().docs + "</b>.", "付款文件：商业发票与装箱单必需，合同可选。缺件时付款停在“需补充文件”3 天，逾期取消并退回 USD 账户。当前待补：<b>" + overview().docs + "</b>。")],
  [/hoje|today|vis[ãa]o geral|overview|今日|总览|kpi/i, () => { const o = overview(), a = actions(); return T("Hoje: <b>" + o.n + "</b> pagamentos, " + money(o.usd, "USD") + " pagos e " + money(o.cny, "CNY") + " (" + o.nCny + " pelo parceiro na China); " + o.kyb + " empresas aguardando KYB; " + o.flight + " em processamento. " + a.length + " itens pedem ação.", "Today: <b>" + o.n + "</b> payments, " + money(o.usd, "USD") + " paid and " + money(o.cny, "CNY") + " (" + o.nCny + " via the China partner); " + o.kyb + " businesses awaiting KYB; " + o.flight + " in progress. " + a.length + " items need action.", "今日：<b>" + o.n + "</b> 笔付款，USD 付款额 " + money(o.usd, "USD") + "，CNY " + money(o.cny, "CNY") + "（" + o.nCny + " 笔经中国合作方）；" + o.kyb + " 家企业待审；" + o.flight + " 笔处理中。" + a.length + " 项待处理。"); }],
  [/o que [ée]|what is|produto|product|nexapay|wallet|carteira|是什么|产品|钱包/i, () => T("NexaPay Trading Wallet: uma carteira empresarial para o comércio China–Brasil. Uma conta, três moedas (BRL, USD, CNY), aporte por Pix e um console de operações; custódia, câmbio e pagamento por parceiros licenciados.", "NexaPay Trading Wallet: a business wallet for China–Brazil trade. One account, three currencies (BRL, USD, CNY), Pix funding and an operations console; custody, FX and payment by licensed partners.", "NexaPay Trading Wallet：面向中巴贸易的企业钱包。一个账户、三种货币（BRL、USD、CNY）、Pix 入金与运营控制台；托管、换汇与付款由持牌合作方执行。")],
];
const SUGG: [string, string, string][] = [["Para onde vai o risco?", "Where is risk heading?", "风险走向如何？"], ["Onde estão os gráficos de risco?", "Where are the risk charts?", "风险图表在哪里？"], ["O que pede ação hoje?", "What needs action today?", "今天有哪些待处理事项？"], ["Como é calculado o aporte?", "How is funding calculated?", "入金如何计算？"], ["Quais são os limites?", "What are the limits?", "限额是多少？"], ["Como funciona a regra de 4 olhos?", "How does the four-eyes rule work?", "四眼原则如何运作？"], ["E se faltar um documento?", "What if a document is missing?", "缺少文件怎么办？"]];

type ToolChip = { label: string; ok: boolean; act?: string; msg: string };
type Msg_ = { who: "user" | "bot"; html: string; chips?: boolean; ai?: boolean; wait?: boolean; tools?: ToolChip[]; cites?: Cite[]; q?: string[] };
const hello = (): Msg_ => ({ who: "bot", html: T("Pergunte sobre o produto, as regras ou a operação de hoje. Respondo com o material da proposta e os números atuais.", "Ask about the product, the rules or today's operation. I answer from the proposal material and the current numbers.", "可以询问产品、规则或今日运营。我根据提案资料和当前数据作答。"), chips: true });
const SUGG_AI: [string, string, string][] = [["Defina metas realistas para hoje", "Set realistic goals for today", "为今天设定合理目标"], ["Quem do radar devo procurar primeiro?", "Who on the radar should I approach first?", "雷达上应优先联系谁？"], ["Confira se o VaR está certo", "Check the VaR is right", "检查 VaR 是否正确"]];

export function AssistantSheet() {
  const { UI } = useApp();
  const [log, setLog] = React.useState<Msg_[]>([]), [q, setQ] = React.useState(""), end = React.useRef<HTMLDivElement>(null), open = UI.dlg === "assistant";
  React.useEffect(() => { if (open && !log.length) setLog([hello()]); }, [open, log.length]);
  React.useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [log]);
  const ai = useAi(), [busy, setBusy] = React.useState(false), hist = React.useRef<{ role: "user" | "assistant"; content: string }[]>([]), chat = React.useRef<Chat>(newChat()), ctl = React.useRef<AbortController | null>(null);
  const full = aiAgent(ai);
  const local = (s: string): Msg_ => { const hit = KB.find((k) => k[0].test(s)); return hit ? { who: "bot", html: hit[1]() } : { who: "bot", html: T("Não encontrei isso no material. Tente:", "I couldn't find that in the material. Try:", "资料中未找到相关内容。试试："), chips: true }; };
  const patch = (f: (m: Msg_) => Msg_) => setLog((l) => [...l.slice(0, -1), f(l[l.length - 1])]);
  const ask = async (s: string) => {
    s = s.trim(); if (!s || busy) return; setQ("");
    if (!aiReady(ai)) { setLog((l) => [...l, { who: "user", html: esc(s) }, aiOff(ai) ? { ...local(s), html: "<b>" + esc(NOT_CONFIGURED()) + "</b><br/>" + local(s).html } : local(s)]); return; }
    setLog((l) => [...l, { who: "user", html: esc(s) }, { who: "bot", html: "", ai: true, wait: true, tools: [], q: [] }]); setBusy(true);
    try {
      if (full) {
        // Claude with tools and web search, streamed (lib/agent.ts).
        let txt = ""; ctl.current = new AbortController();
        const r = await chatTurn(chat.current, s, (e) => {
          if (e.type === "text") { txt += e.delta; patch((m) => ({ ...m, wait: false, html: mdLite(txt) })); }
          else if (e.type === "search") patch((m) => ({ ...m, q: [...(m.q || []), e.query] }));
          else patch((m) => ({ ...m, tools: [...(m.tools || []), { label: e.name === "open_page" ? "→ " + String(e.input.page) : AI_TOOLS[e.name]?.sum(e.input) || e.name, ok: e.out.ok, act: e.out.ok && e.name !== "open_page" ? e.out.id : undefined, msg: e.out.msg }] }));
        }, ctl.current.signal);
        patch((m) => ({ ...m, wait: false, html: mdLite(r.text || (m.tools?.length ? T("Feito.", "Done.", "已完成。") : "…")), cites: r.cites }));
      } else {
        const f = runForecast({ h: 14, conf: 90, vol: 1, shift: 0, seed: 7 });
        hist.current = [...hist.current, { role: "user" as const, content: s }];
        const r = await callClaude(chatSystem(f), hist.current, 900);
        hist.current = [...hist.current, { role: "assistant" as const, content: r }];
        patch((m) => ({ ...m, wait: false, html: mdLite(r) }));
      }
    } catch (e) {
      if (!full) hist.current = hist.current.slice(0, -1);
      const er = aiErr(e);
      patch((m) => ({ ...m, ai: m.ai && !!m.html, wait: false, html: (m.html ? m.html + "<br/><br/>" : "") + "<b>" + esc(er.message) + "</b>" + (er.code === "aborted" ? "" : "<br/>" + T("Resposta local:", "Local answer:", "本地回答：") + "<br/>" + local(s).html) }));
    }
    ctl.current = null; setBusy(false);
  };
  const reset = () => { ctl.current?.abort(); hist.current = []; chat.current = newChat(); setLog([hello()]); };
  const src = aiSource(ai) === "builtin" ? "claude.ai" : modelName(ai.model);
  return (
    <Sheet open={open} onOpenChange={(o) => setUI({ dlg: o ? "assistant" : null })}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 border-line bg-panel p-0 sm:max-w-[460px]">
        <SheetHeader className="border-b border-line px-5 pb-3 pt-5 text-left"><SheetTitle className="font-display text-[18px]">{T("Assistente", "Assistant", "助手")}</SheetTitle><SheetDescription className="text-[13px] text-ink2">{full && ai.kind === "openai" && !aiWeb(ai) ? T("IA conectada (" + src + "): responde com os dados ao vivo e pode agir (metas, alertas, tarefas, radar). Este provedor não pesquisa na web. Tudo que ela mudar pode ser desfeito.", "AI connected (" + src + "): answers with the live data and can act (goals, alerts, tasks, radar). This provider does not search the web. Anything it changes can be undone.", "AI 已连接（" + src + "）：基于实时数据回答并可执行操作（目标、预警、任务、雷达）。该服务商不支持联网搜索。所有更改均可撤销。") : full ? T("Claude conectado (" + src + "): responde com os dados ao vivo, pesquisa na web e pode agir (metas, alertas, tarefas, radar). Tudo que ele mudar pode ser desfeito.", "Claude connected (" + src + "): answers with the live data, searches the web and can act (goals, alerts, tasks, radar). Anything it changes can be undone.", "Claude 已连接（" + src + "）：基于实时数据回答、可联网搜索并执行操作（目标、预警、任务、雷达），所有更改均可撤销。") : aiReady(ai) ? T("Claude conectado (" + src + "): responde qualquer pergunta com os dados ao vivo.", "Claude connected (" + src + "): answers any question with the live data.", "Claude 已连接（" + src + "）：基于实时数据回答任何问题。") : aiOff(ai) ? NOT_CONFIGURED() + " " + T("Respostas locais com os números do painel.", "Local answers with the panel's numbers.", "使用面板数据的本地回答。") : <>{T("Respostas locais com os números do painel. Para perguntas livres, ", "Local answers with the panel's numbers. For open questions, ", "使用面板数据的本地回答。如需自由提问，")}<button type="button" onClick={() => setUI({ dlg: "ai" })} className="font-semibold text-s7 underline underline-offset-2">{T("adicione sua chave da API", "add your API key", "请添加 API 密钥")}</button>.</>}</SheetDescription></SheetHeader>
        <div className="flex-1 overflow-y-auto px-5 py-4" aria-live="polite"><div className="flex flex-col gap-3">
          {log.map((m, i) => <div key={i} className={cn("max-w-[94%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed", m.who === "user" ? "self-end rounded-br-md bg-ink text-bg" : "self-start rounded-bl-md bg-sunk")}>
            {m.ai && <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-s7"><Sparkles className="h-3 w-3" />{aiWho()}</div>}
            {m.q && m.q.length > 0 && <div className="mb-1.5 flex flex-wrap gap-1">{m.q.map((x, k) => <span key={k} className="rounded-full bg-info-soft px-2 py-0.5 text-[11.5px] text-info">🔎 {x}</span>)}</div>}
            {m.wait && !m.html ? <span className="inline-flex gap-1 py-1"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink3" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink3 [animation-delay:.15s]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink3 [animation-delay:.3s]" /></span> : <div className="[&_b]:font-semibold" dangerouslySetInnerHTML={{ __html: m.html }} />}
            {m.tools && m.tools.length > 0 && <ul className="mt-2 flex flex-col gap-1">{m.tools.map((t, k) => <li key={k} className={cn("flex items-center gap-2 rounded-lg px-2 py-1 text-[12.5px]", t.ok ? "bg-panel ring-1 ring-line" : "bg-hot-soft text-hot")} title={t.msg}><span className="flex-1">{t.ok ? "✦ " : "✕ "}{t.label}</span>{t.act && <UndoBtn id={t.act} />}</li>)}</ul>}
            {m.cites && m.cites.length > 0 && <ol className="mt-2 flex flex-col gap-0.5 border-t border-line pt-1.5 text-[11.5px]">{m.cites.map((c, k) => <li key={k}><SafeLink href={c.url} className="text-s7 hover:underline">{k + 1}. {c.title}</SafeLink></li>)}</ol>}
            {m.chips && <div className="mt-2.5 flex flex-wrap gap-1.5">{(full ? [...SUGG_AI, ...SUGG.slice(0, 3)] : SUGG).map((s, j) => <button key={j} type="button" onClick={() => ask(TA(s))} className="rounded-full border border-line2 bg-panel px-3 py-1.5 text-left text-[12.5px] font-medium hover:border-ink">{TA(s)}</button>)}</div>}
          </div>)}
          <div ref={end} /></div></div>
        <form className="flex items-end gap-2 border-t border-line px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
          <button type="button" onClick={reset} className="grid h-10 w-10 flex-none place-items-center rounded-full text-ink3 hover:bg-sunk hover:text-ink" aria-label={T("Limpar conversa", "Clear conversation", "清空对话")}><RotateCcw className="h-4 w-4" /></button>
          <DictArea panelTop wrap="flex-1" rows={1} value={q} onText={setQ} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(q); } }} placeholder={T("Pergunte…", "Ask…", "请提问…")} className="max-h-28 min-h-10 resize-none rounded-xl border border-line2 bg-panel px-3 py-2 text-[16px] outline-none focus:border-ink sm:text-sm" aria-label={T("Pergunta", "Question", "问题")} />
          {busy && full ? <button type="button" onClick={() => ctl.current?.abort()} className="grid h-10 w-10 flex-none place-items-center rounded-full bg-ink text-bg" aria-label={T("Parar", "Stop", "停止")}><Square className="h-3.5 w-3.5" /></button>
            : <button type="submit" disabled={!q.trim() || busy} className="grid h-10 w-10 flex-none place-items-center rounded-full bg-ink text-bg disabled:opacity-40" aria-label={T("Enviar", "Send", "发送")}><ArrowUp className="h-4 w-4" /></button>}
        </form>
      </SheetContent>
    </Sheet>
  );
}
/** Undo for one change Claude made from the chat; shows "undone" once reverted. */
function UndoBtn({ id }: { id: string }) {
  useApp();
  const a = ops().log.find((x) => x.id === id);
  if (!a) return null;
  if (a.st !== "applied") return <span className="text-[11px] text-ink3">{a.st === "undone" ? T("desfeito", "undone", "已撤销") : a.st}</span>;
  return <button type="button" onClick={() => undo(id)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-medium text-ink2 hover:bg-sunk hover:text-ink"><Undo2 className="h-3 w-3" />{T("Desfazer", "Undo", "撤销")}</button>;
}

// ========== GLOBAL SEARCH ==========
export function SearchDialog() {
  const { UI } = useApp();
  const open = UI.dlg === "search", [q, setQ] = React.useState(""), [i, setI] = React.useState(0);
  const records = search(q), prospects = prospectHits(q), seen = new Set<string>(), hits: typeof records = [];
  for (const h of [...prospects, ...records]) {
    const key = h.k + "\0" + h.t;
    if (seen.has(key)) continue;
    seen.add(key); hits.push(h);
    if (hits.length >= 30) break;
  }
  React.useEffect(() => { if (open) { setQ(UI.q || ""); setI(0); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (n: number) => { const h = hits[n]; if (h) { setUI({ dlg: null, q: "" }); go(h.go); } };
  return (
    <Dialog open={open} onOpenChange={(o) => setUI({ dlg: o ? "search" : null })}>
      <DialogContent className="top-[12vh] w-[calc(100vw-24px)] max-w-[620px] translate-y-0 gap-0 overflow-hidden rounded-2xl border-line bg-panel p-0">
        <DialogHeader className="sr-only"><DialogTitle>{T("Buscar", "Search", "搜索")}</DialogTitle><DialogDescription>{T("Empresa, Seller ID ou referência", "Business, Seller ID or reference", "企业、Seller ID 或编号")}</DialogDescription></DialogHeader>
        <label className="flex items-center gap-3 border-b border-line px-4"><Search className="h-5 w-5 text-ink3" /><input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI(Math.min(hits.length - 1, i + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI(Math.max(0, i - 1)); } else if (e.key === "Enter") pick(i); }} placeholder={T("Empresa do radar, Seller ID, referência, BS2…", "Radar company, Seller ID, reference, BS2…", "雷达企业、Seller ID、编号、BS2…")} className="h-14 flex-1 bg-transparent text-[16px] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hot-fill)] placeholder:text-ink3" aria-label={T("Buscar", "Search", "搜索")} /></label>
        <div className="max-h-[56vh] overflow-y-auto p-2">
          {q.trim().length < 2 ? <div className="flex flex-wrap gap-1.5 p-2 text-[12.5px] text-ink3">{T("Tente: ", "Try: ", "试试：")}{["MTR", "BS2", "Shenzhen", "S-001", "0225", "PO-2026-121", "Casa Lima", "Foshan"].map((x) => <button key={x} type="button" onClick={() => setQ(x)} className="mono rounded-md bg-sunk px-2 py-1 text-ink2 hover:text-ink">{x}</button>)}</div>
            : hits.length ? <ul role="listbox" aria-label={T("Resultados", "Results", "结果")}>{hits.map((h, n) => <li key={n} role="option" aria-selected={n === i}><button type="button" onMouseEnter={() => setI(n)} onClick={() => pick(n)} className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left", n === i && "bg-sunk")}><span className="w-20 flex-none text-[11.5px] font-medium uppercase tracking-wide text-ink3">{h.k}</span><span className="min-w-0 flex-1"><b className="block truncate text-[14px]">{h.t}</b><span className="block truncate text-[12.5px] text-ink2">{h.d}</span></span><ArrowRight className="h-4 w-4 text-ink3" /></button></li>)}</ul>
            : <p className="p-4 text-center text-[13.5px] text-ink3">{T("Nada encontrado.", "Nothing found.", "未找到。")}</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ========== DAILY BRIEFING ==========
function briefRows() {
  const o = overview();
  return [[T("Pagamentos hoje", "Payments today", "今日付款"), String(o.n)], [T("USD pagos", "USD paid", "USD 付款额"), money(o.usd, "USD")], [T("CNY pagos", "CNY paid", "CNY 付款额"), money(o.cny, "CNY")], [T("Entradas Pix", "Pix inflows", "Pix 入金"), o.pixN + " · " + money(o.pixBrl, "BRL")], [T("Aguardando KYB", "Awaiting KYB", "待审 KYB"), String(o.kyb)], [T("Em processamento", "In progress", "处理中"), String(o.flight)], [T("Documentos pendentes", "Documents pending", "待补文件"), String(o.docs)], [T("Exceções", "Exceptions", "异常"), String(o.exc)], [T("Aguardam 2ª aprovação", "Awaiting 2nd approval", "待第二人批准"), String(o.appr)], [T("Alertas de compliance", "Compliance alerts", "合规预警"), String(alertsOpen().length)]];
}
function briefText() {
  const a = actions();
  return ["NexaPay · " + T("Briefing do dia", "Daily briefing", "每日简报"), fmtD(Date.now()) + " · " + opName(app.S.op) + " · demo", "", T("Itens que pedem ação", "Items needing action", "待处理事项") + " (" + a.length + ")", ...a.slice(0, 12).map((x, i) => i + 1 + ". " + x.t + ": " + x.d), "", ...briefRows().map((x) => "· " + x[0] + ": " + x[1]), "", T("Pool do mês passado", "Last month's pool", "上月分润池") + ": " + money(pool(), "USD")].join("\n");
}
export function BriefDialog() {
  const { UI } = useApp();
  if (UI.dlg !== "brief") return <Dialog open={false} />;
  const a = actions();
  const html = () => "<!DOCTYPE html><html><head><meta charset='utf-8'><title>NexaPay briefing</title><style>body{font:15px/1.55 system-ui,sans-serif;color:#111;max-width:760px;margin:40px auto;padding:0 20px}td{border-bottom:1px solid #eee;padding:6px 4px}table{border-collapse:collapse;width:100%}</style></head><body><h1>NexaPay · " + esc(T("Briefing do dia", "Daily briefing", "每日简报")) + "</h1><p>" + esc(fmtD(Date.now()) + " · " + opName(app.S.op)) + "</p><ol>" + a.slice(0, 12).map((x) => "<li><b>" + esc(x.t) + "</b>: " + esc(x.d) + "</li>").join("") + "</ol><table>" + briefRows().map((x) => "<tr><td>" + esc(x[0]) + "</td><td style='text-align:right'><b>" + esc(x[1]) + "</b></td></tr>").join("") + "</table></body></html>";
  return (
    <Dialog open onOpenChange={(o) => !o && setUI({ dlg: null })}>
      <DialogContent className="max-h-[88vh] w-[calc(100vw-24px)] max-w-[680px] overflow-y-auto rounded-2xl border-line bg-panel p-0">
        <DialogHeader className="border-b border-line px-5 pb-3 pt-5 text-left"><DialogTitle className="font-display text-[20px]">{T("Briefing do dia", "Daily briefing", "每日简报")}</DialogTitle><DialogDescription className="text-[13px] text-ink2">{fmtD(Date.now()) + " · " + opName(app.S.op) + " · " + T("dados de demonstração", "demo data", "演示数据")}</DialogDescription></DialogHeader>
        <div className="px-5 py-4 text-[14px]">
          <h4 className="mb-2 text-[14px] font-bold">{T("Itens que pedem ação", "Items needing action", "待处理事项")} ({a.length})</h4>
          <ol className="list-decimal space-y-1 pl-5">{a.slice(0, 12).map((x, i) => <li key={i}><b className="font-semibold">{x.t}</b>: <span className="text-ink2">{x.d}</span></li>)}</ol>
          <h4 className="mb-2 mt-5 text-[14px] font-bold">{T("Números de hoje", "Today's figures", "今日数据")}</h4>
          <KV rows={briefRows().map((x) => [x[0], <b className="num">{x[1]}</b>] as [string, React.ReactNode])} />
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-sunk px-5 py-3">
          <Btn onClick={() => copyText(briefText(), T("Briefing copiado.", "Briefing copied.", "简报已复制。"))}><Copy className="h-4 w-4" />{T("Copiar texto", "Copy text", "复制文本")}</Btn>
          {canSave() && <Btn onClick={() => deliver("nexapay-briefing.html", html(), "text/html")}><Download className="h-4 w-4" />{T("Baixar .html", "Download .html", "下载 .html")}</Btn>}
          {!inFrame && <Btn v="primary" onClick={() => window.print()}><Printer className="h-4 w-4" />{T("Imprimir", "Print", "打印")}</Btn>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ========== DEMO DATA ==========
export function DataDialog() {
  const { S, UI } = useApp();
  const open = UI.dlg === "data", [msg, setMsg] = React.useState<{ ok: boolean; t: string } | null>(null), [arm, setArm] = React.useState(false), file = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => { if (!open) { setMsg(null); setArm(false); } }, [open]);
  const json = () => JSON.stringify(S, null, 1);
  const exp = async () => { try { const ok = await saveFile("nexapay-demo-data.json", json(), "application/json"); setMsg(ok ? { ok: true, t: T("Arquivo exportado.", "File exported.", "文件已导出。") } : { ok: false, t: T("Este visualizador não permite downloads: use Copiar JSON.", "This viewer blocks downloads: use Copy JSON.", "此查看器不允许下载：请使用“复制 JSON”。") }); } catch { setMsg({ ok: false, t: T("Download cancelado ou bloqueado.", "Download cancelled or blocked.", "下载已取消或被阻止。") }); } };
  const imp = (f: File) => { const r = new FileReader(); r.onload = () => { try { A.importData(JSON.parse(String(r.result))); setMsg({ ok: true, t: T("Cenário importado.", "Scenario imported.", "场景已导入。") }); } catch { setMsg({ ok: false, t: T("Arquivo inválido: use um JSON exportado por este painel.", "Invalid file: use a JSON exported by this panel.", "文件无效：请使用本面板导出的 JSON。") }); } }; r.readAsText(f); };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && setUI({ dlg: null })}>
      <DialogContent className="max-h-[88vh] w-[calc(100vw-24px)] max-w-[560px] overflow-y-auto rounded-2xl border-line bg-panel">
        <DialogHeader className="text-left"><DialogTitle className="font-display text-[20px]">{T("Dados de demonstração", "Demo data", "演示数据")}</DialogTitle><DialogDescription className="text-[13.5px] leading-relaxed text-ink2">{T("O cenário fica salvo neste navegador. Exporte para guardar um cenário, importe para retomar ou restaure o dia inicial.", "The scenario is saved in this browser. Export to keep a scenario, import to resume, or restore the starting day.", "场景保存在本浏览器中。可导出保存场景、导入继续，或恢复初始数据。")}</DialogDescription></DialogHeader>
        <div className="rounded-xl bg-sunk p-3.5"><KV rows={[[T("Clientes", "Customers", "客户"), S.custs.length], [T("Fornecedores", "Suppliers", "供应商"), S.sups.length], [T("Casos de KYB", "KYB cases", "KYB 案件"), S.kyb.length], [T("Pagamentos", "Payments", "付款"), S.payments.length], [T("Entradas Pix", "Pix inflows", "Pix 入金"), S.pix.length], [T("Pedidos de 4 olhos", "Four-eyes requests", "四眼申请"), S.approvals.length], [T("Registros de auditoria", "Audit entries", "审计记录"), S.audit.length]]} /></div>
        <div className="flex flex-wrap gap-2">
          {canSave() && <Btn v="primary" onClick={exp}><Download className="h-4 w-4" />{T("Exportar JSON", "Export JSON", "导出 JSON")}</Btn>}
          <Btn onClick={() => copyText(json(), T("JSON copiado.", "JSON copied.", "JSON 已复制。"))}><Copy className="h-4 w-4" />{T("Copiar JSON", "Copy JSON", "复制 JSON")}</Btn>
          <Btn onClick={() => file.current?.click()}><Upload className="h-4 w-4" />{T("Importar JSON", "Import JSON", "导入 JSON")}</Btn>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) imp(f); e.target.value = ""; }} />
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <Btn v="danger" onClick={() => { if (!arm) { setArm(true); setTimeout(() => setArm(false), 4000); return; } A.resetData(); setArm(false); setMsg({ ok: true, t: T("Dia inicial restaurado.", "Starting day restored.", "已恢复初始数据。") }); }}><RotateCcw className="h-4 w-4" />{arm ? T("Clique de novo para confirmar", "Click again to confirm", "再次点击以确认") : T("Restaurar dia inicial", "Restore starting day", "恢复初始数据")}</Btn>
          <span className="text-[12.5px] text-ink3">{T("Apaga o cenário atual deste navegador.", "Erases the current scenario in this browser.", "将清除本浏览器中的当前场景。")}</span>
        </div>
        {msg && <Msg tone={msg.ok ? "ok" : "bad"}>{msg.t}</Msg>}
      </DialogContent>
    </Dialog>
  );
}

// ========== MOBILE "MORE" SHEET ==========
export function MoreSheet() {
  const { UI } = useApp();
  return (
    <Sheet open={UI.dlg === "more"} onOpenChange={(o) => setUI({ dlg: o ? "more" : null })}>
      <SheetContent side="bottom" className="rounded-t-2xl border-line bg-panel px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-5">
        <SheetHeader className="text-left"><SheetTitle className="font-display">{T("Mais", "More", "更多")}</SheetTitle><SheetDescription className="sr-only">{T("Páginas, ferramentas e idioma", "Pages, tools and language", "页面、工具与语言")}</SheetDescription></SheetHeader>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          <li><button type="button" onClick={() => go({ page: "case" })} className="flex w-full items-center gap-2.5 rounded-xl bg-brand-soft px-3 py-3 text-left text-[14px] font-medium">{T("O caso NexaPay", "The case", "NexaPay 价值")}</button></li>
          <li><button type="button" onClick={() => go({ page: "risk" })} className="flex w-full items-center gap-2.5 rounded-xl bg-brand-soft px-3 py-3 text-left text-[14px] font-medium">{T("Análise de risco", "Risk analytics", "风险分析")}</button></li>
          <li><button type="button" onClick={() => setUI({ dlg: "search" })} className="flex w-full items-center gap-2.5 rounded-xl bg-sunk px-3 py-3 text-left text-[14px] font-medium"><Search className="h-5 w-5 text-ink2" />{T("Buscar", "Search", "搜索")}</button></li>
          {TOOLS.map((t) => <li key={t.k}><button type="button" onClick={() => openTool(t.k)} className="flex w-full items-center gap-2.5 rounded-xl bg-sunk px-3 py-3 text-left text-[14px] font-medium"><t.icon className="h-5 w-5 text-ink2" />{TA(t.l)}</button></li>)}
        </ul>
        <div className="mt-4 flex items-center justify-between gap-3"><span className="text-[13.5px] text-ink2">{T("Idioma", "Language", "语言")}</span><LangSwitch /></div>
        <p className="mt-4 text-[12px] leading-snug text-ink3">{dataNote() + T(" Ambiente digital produzido por JEMC.", " Digital environment produced by JEMC.", "数字环境由 JEMC 制作。")}</p>
      </SheetContent>
    </Sheet>
  );
}
