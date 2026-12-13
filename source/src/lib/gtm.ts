/**
 * GTM strategy: how NexaPay enters the Brazilian market, and the study of a partnership with Banco BS2.
 * Facts carry a public source; numbers marked as our assumption are inputs for managers to challenge.
 * The partnership is an internal study: no agreement exists and Banco BS2 has not reviewed it.
 */
import type { L3 } from "./i18n";
import { store } from "./i18n";
import { all, isExp, revBrl, stageOf, takeRate, usdBrl, volMid, shareOf, weighted, fit, type Prospect } from "./radar";

/** Banco BS2's icon, from its own site (trademark of Banco BS2 S.A.; shown only to identify the bank). */
export const BS2_LOGO = "data:image/webp;base64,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";

export const SRC = {
  ifrs: "https://www.bancobs2.com.br/wp-content/uploads/2026/03/Demonstracoes-Financeiras-Consolidadas-em-IFRS-de-2025.pdf",
  ceo: "https://www.bloomberglinea.com.br/negocios/na-disputa-do-cliente-pj-bs2-enxerga-um-mercado-ainda-inexplorado-diz-ceo/",
  ceo21: "https://finsidersbrasil.com.br/gente-em-fintechs/marcos-magalhaes-ex-itau-assume-presidencia-do-banco-digital-bs2-em-maio-no-lugar-de-gabriel-pentagna-guimaraes",
  chair: "https://finsidersbrasil.com.br/noticias-sobre-fintechs/marcos-grodetsky-ex-cfo-da-cielo-e-o-novo-presidente-do-board-do-bs2/",
  mid: "https://neofeed.com.br/negocios/no-banco-bs2-as-minis-ficaram-para-tras-o-foco-agora-e-no-middle-market",
  easy: "https://prnewswire.com/news-releases/bs2-launches-solution-that-allows-international-payments-and-receipts-in-real-time-at-a-more-attractive-cost-301977198.html",
  easyPage: "https://www.bancobs2.com.br/bs2-easy-pay/",
  pixqr: "https://tools.prnewswire.com/en-us/live/20823/release/20251119EN25154",
  voucher: "https://finsidersbrasil.com.br/reportagem-exclusiva-fintechs/bs2-compra-plataforma-de-fintech-para-avancar-com-pix-internacional/",
  mgram: "https://bancobs2.com.br/wp-content/uploads/2024/10/Parceria-BS2-e-MoneyGram_vfinal.pdf",
  abrao: "https://finsidersbrasil.com.br/reportagem-exclusiva-fintechs/bs2-amplia-parceria-com-abrao-filho-e-pode-virar-socio-da-fintech-de-cambio",
  portal: "https://www.letsmoney.com.br/noticias/bs2-lanca-portal-digital-parceiros-cambio/",
  efxMM: "https://www.machadomeyer.com.br/pt/inteligencia-juridica/publicacoes-ij/bancario-seguros-e-financeiro-ij/banco-central-altera-regras-do-efx",
  efxLef: "https://lefosse.com/en/news/alerts/central-bank-of-brazil-enacts-resolution-updating-international-payment-or-transfer-services-efx/",
  efxFin: "https://finsidersbrasil.com.br/regulamentacao/bc-novas-regras-efx-pagamentos-internacionais-2026/",
  efxLeg: "https://www.legisweb.com.br/legislacao/?id=495246",
  icbc: "https://www.cnnbrasil.com.br/economia/operacoes-comerciais-entre-brasil-e-china-sem-uso-de-dolar-devem-ter-inicio-em-julho/",
  cips: "https://www.suno.com.br/noticias/?p=382984",
  awx: "https://fxnewsgroup.com/forex-news/payments/airwallex-secures-payment-institution-license-in-brazil/",
  awx2: "https://www.airwallex.com/newsroom/airwallex-invests-in-latin-america-growth-with-brazil-and-mexico-entries",
  xt: "https://forbes.com.br/forbes-money/2026/06/do-pix-ao-yuan-como-a-gigante-xtransfer-quer-aproximar-brasil-e-china/",
  bexs: "https://finsidersbrasil.com.br/negocios-em-fintechs/fintech-inglesa-ebury-controlada-pelo-santander-compra-o-brasileiro-bexs",
  ebanx: "https://business.ebanx.com/en/press-room/press-releases/press-room/press-releases/ebanx-acquires-global-remittances-platform-remessa-online",
  mdic: "https://www.gov.br/mdic/pt-br/centrais-de-conteudo/publicacoes/estudo-brasil-china",
  bcb: "https://www.bcb.gov.br/conteudo/relatorioinflacao/EstudosEspeciais/EE048_Spread_no_mercado_de_cambio.pdf",
};
export interface Src { s: string; u: string }
const s = (name: string, url: string): Src => ({ s: name, u: url });

// ========== SECTIONS (notes on the managers' board point at one of these) ==========
export type SecK = "thesis" | "market" | "reg" | "bs2" | "models" | "econ" | "plan" | "channels" | "comp" | "risks" | "kpis" | "general";
export const SECS: { k: SecK; l: L3 }[] = [
  { k: "thesis", l: ["Tese e insights", "Thesis and insights", "核心论点与洞察"] },
  { k: "market", l: ["Mercado e ICP", "Market and ICP", "市场与 ICP"] },
  { k: "reg", l: ["Regulação", "Regulation", "监管"] },
  { k: "bs2", l: ["Estudo BS2", "BS2 study", "BS2 研究"] },
  { k: "models", l: ["Modelos de parceria", "Partnership models", "合作模式"] },
  { k: "econ", l: ["Economia", "Economics", "经济测算"] },
  { k: "plan", l: ["Plano por fases", "Phased plan", "分阶段计划"] },
  { k: "channels", l: ["Canais", "Channels", "渠道"] },
  { k: "comp", l: ["Concorrência", "Competition", "竞争"] },
  { k: "risks", l: ["Riscos", "Risks", "风险"] },
  { k: "kpis", l: ["Metas e KPIs", "Targets and KPIs", "目标与 KPI"] },
  { k: "general", l: ["Geral", "General", "综合"] },
];
export const secL = (k: string) => SECS.find((x) => x.k === k)?.l || SECS[SECS.length - 1].l;

// ========== THESIS ==========
export const RECO: L3 = [
  "Entrar agora por um banco parceiro autorizado (o BS2 primeiro), com 10 importadores-piloto do radar, e preparar em paralelo a nossa própria autorização como instituição de pagamento.",
  "Enter now through an authorized partner bank (BS2 first), with 10 pilot importers from the radar, and prepare our own authorization as a payment institution in parallel.",
  "现在通过获授权的合作银行（首选 BS2）进入市场，从雷达中选 10 家试点进口商；同时并行准备我们自己的支付机构牌照申请。",
];
export const INSIGHTS: { t: L3; d: L3; src: Src[] }[] = [
  { t: ["A janela regulatória é agora", "The regulatory window is now", "监管窗口就在当下"],
    d: ["A Resolução BCB 561 (em vigor desde 01/10/2026) reserva o eFX a instituições autorizadas pelo Banco Central. Quem opera sem autorização tem até 31/05/2027 para pedir. Muitos estrangeiros vão procurar um banco brasileiro: precisamos chegar cedo ao BS2 com o que ele não tem, o lado chinês.",
      "Resolution BCB 561 (in force since 01/10/2026) reserves eFX for institutions authorized by the Central Bank. Providers without authorization have until 31/05/2027 to apply. Many foreign players will look for a Brazilian bank: we need to reach BS2 early with what it lacks, the China side.",
      "巴西央行第 561 号决议（2026 年 10 月 1 日起生效）规定 eFX 仅限央行授权机构经营，未获授权者须在 2027 年 5 月 31 日前申请。许多外国机构会寻找巴西银行合作：我们要尽早接触 BS2，带去它所缺少的中国端能力。"],
    src: [s("Machado Meyer", SRC.efxMM), s("Lefosse", SRC.efxLef)] },
  { t: ["A demanda é grande e mal atendida", "Demand is large and underserved", "需求巨大且服务不足"],
    d: ["40.059 empresas brasileiras importaram da China em 2024, 19.393 delas médias ou grandes. Contratos de câmbio pequenos pagam cerca de 4× o spread dos grandes: é aí que um preço justo ganha clientes.",
      "40,059 Brazilian companies imported from China in 2024, 19,393 of them mid-sized or large. Small FX contracts pay about 4× the spread of large ones: that is where a fair price wins clients.",
      "2024 年有 40,059 家巴西企业自华进口，其中 19,393 家为中大型企业。小额外汇合同的点差约为大额的 4 倍：合理定价正是赢得客户之处。"],
    src: [s("MDIC", SRC.mdic), s("BCB", SRC.bcb)] },
  { t: ["O BS2 quer o mesmo cliente que nós", "BS2 wants the same client we do", "BS2 与我们瞄准同一类客户"],
    d: ["O BS2 é um banco digital para empresas e mira o middle market (faturamento de R$ 1 a 50 milhões por ano, segundo o CEO). Já montou trilhos internacionais: Easy Pay, API de Pix para instituições estrangeiras e portal de parceiros de câmbio. Nós trazemos importadores e o pagamento na China.",
      "BS2 is a digital bank for companies aiming at the middle market (R$1 to 50 million revenue a year, per its CEO). It has already built cross-border rails: Easy Pay, a Pix API for foreign institutions and an FX partner portal. We bring importers and the payout in China.",
      "BS2 是面向企业的数字银行，主攻中型市场（据其 CEO，年营收 100 万至 5000 万雷亚尔）。它已搭建跨境通道：Easy Pay、面向境外机构的 Pix API 以及外汇合作伙伴门户。我们带来进口商和中国端付款能力。"],
    src: [s("Bloomberg Línea", SRC.ceo), s("NeoFeed", SRC.mid), s("PR Newswire", SRC.easy)] },
  { t: ["O trilho real→yuan já existe", "The real→yuan rail already exists", "雷亚尔→人民币通道已具备"],
    d: ["O ICBC do Brasil é o banco de compensação do yuan no país desde 2023, e o Bocom BBM foi o primeiro no Brasil ligado ao CIPS. Pagar em CNY sem passar pelo dólar é possível e reduz uma conversão.",
      "ICBC do Brasil has been the country's yuan clearing bank since 2023, and Bocom BBM was the first in Brazil on CIPS. Paying in CNY without going through the dollar is possible and removes one conversion.",
      "中国工商银行（巴西）自 2023 年起担任巴西人民币清算行，交银 BBM 是巴西首家接入 CIPS 的银行。不经美元直接以人民币付款已可行，可省去一次换汇。"],
    src: [s("CNN Brasil", SRC.icbc), s("Suno", SRC.cips)] },
  { t: ["A concorrência chinesa está chegando", "Chinese competition is arriving", "中国竞争者正在进入"],
    d: ["A XTransfer abriu escritório em São Paulo (05/2026) com o Ouribank, e a Airwallex tem licença de instituição de pagamento no Brasil. Velocidade para os 10 primeiros clientes vale mais do que um produto perfeito.",
      "XTransfer opened a São Paulo office (05/2026) with Ouribank, and Airwallex holds a Brazilian payment-institution licence. Speed to the first 10 clients matters more than a perfect product.",
      "XTransfer 于 2026 年 5 月在圣保罗设立办公室并与 Ouribank 合作，Airwallex 已获巴西支付机构牌照。尽快拿下前 10 家客户比完美的产品更重要。"],
    src: [s("Forbes Brasil", SRC.xt), s("FX News Group", SRC.awx)] },
];

// ========== REGULATION ==========
export const REG: { t: L3; d: L3 }[] = [
  { t: ["Quem pode", "Who may", "谁可以经营"],
    d: ["Só instituições autorizadas pelo Banco Central (bancos, corretoras de câmbio, instituições de pagamento autorizadas…) podem prestar eFX; elas não precisam de autorização de câmbio separada só para o eFX.",
      "Only institutions authorized by the Central Bank (banks, FX brokers, authorized payment institutions…) may offer eFX; they do not need a separate FX authorization just for eFX.",
      "仅央行授权机构（银行、外汇经纪商、获授权支付机构等）可提供 eFX；它们无需仅为 eFX 另行申请外汇授权。"] },
  { t: ["Como liquidar", "How to settle", "如何结算"],
    d: ["Liquidação só por operação de câmbio ou por conta em reais de não residente. Stablecoins e ativos virtuais não podem ser usados para liquidar.",
      "Settlement only through an FX operation or a non-resident BRL account. Stablecoins and virtual assets may not be used to settle.",
      "只能通过外汇交易或非居民雷亚尔账户结算，不得使用稳定币或虚拟资产结算。"] },
  { t: ["Prazos", "Deadlines", "时间节点"],
    d: ["Em vigor em 01/10/2026. Instituições já autorizadas registram a modalidade eFX no Unicad até 30/10/2026. Prestadores sem autorização pedem a de instituição de pagamento até 31/05/2027.",
      "In force on 01/10/2026. Institutions already authorized register the eFX modality in Unicad by 30/10/2026. Providers without authorization apply as a payment institution by 31/05/2027.",
      "2026 年 10 月 1 日生效。已获授权机构须于 2026 年 10 月 30 日前在 Unicad 登记 eFX 业务；未获授权者须于 2027 年 5 月 31 日前申请支付机构牌照。"] },
  { t: ["Controles", "Controls", "合规控制"],
    d: ["Contas segregadas, envio mensal de dados ao Banco Central (Sistema Câmbio, até o dia 10) e guarda de registros por 10 anos.",
      "Segregated accounts, monthly reporting to the Central Bank (Sistema Câmbio, by the 10th) and records kept for 10 years.",
      "资金隔离账户、每月向央行报送数据（Sistema Câmbio，每月 10 日前）、记录保存 10 年。"] },
  { t: ["Limite de US$ 10 mil", "US$10k cap", "1 万美元上限"],
    d: ["Há limite de US$ 10 mil por operação para alguns usos (investimentos, transferências unilaterais, saques). Não confirmamos se alcança pagamento de mercadorias: checar com o jurídico.",
      "There is a US$10k per operation cap for some uses (investments, unilateral transfers, withdrawals). We have not confirmed whether it reaches goods payments: check with counsel.",
      "部分用途（投资、单方面转账、取现）每笔上限 1 万美元。是否适用于货物贸易付款尚未确认，需与法律顾问核实。"] },
  { t: ["Zona cinzenta", "Grey zone", "灰色地带"],
    d: ["O BaaS para eFX não está regulado de forma explícita. Preferir modelos em que o banco é a contraparte de câmbio oficial.",
      "BaaS for eFX is not explicitly regulated. Prefer models where the bank is the FX counterparty of record.",
      "eFX 的银行即服务（BaaS）尚无明确监管。应优先选择由银行作为正式外汇交易对手的模式。"] },
];
export const REG_SRC: Src[] = [s("Machado Meyer", SRC.efxMM), s("Lefosse", SRC.efxLef), s("Finsiders", SRC.efxFin), s("LegisWeb (texto)", SRC.efxLeg)];
export const REG_READING: L3 = [
  "Nossa leitura, a confirmar com o jurídico: pagamentos grandes de importação são contratos de câmbio e precisam de um banco autorizado como contraparte. Na primeira fase, o BS2 fecha o câmbio e a NexaPay faz cadastro, documentos, cotação e o pagamento na China. Isto não é parecer jurídico.",
  "Our reading, to confirm with counsel: large import payments are FX contracts and need an authorized bank as counterparty. In the first phase, BS2 contracts the FX and NexaPay handles onboarding, documents, quotes and the payout in China. This is not legal advice.",
  "我们的理解（需法律顾问确认）：大额进口付款属于外汇合同，需由获授权银行作为交易对手。第一阶段由 BS2 签订外汇合同，NexaPay 负责开户、单据、报价及中国端付款。本内容不构成法律意见。",
];
export const PATHS: { k: string; t: L3; time: L3; cost: L3; dep: L3; reco?: boolean }[] = [
  { k: "A", t: ["Banco parceiro: o BS2 fecha o câmbio, a NexaPay origina e opera", "Partner bank: BS2 contracts the FX, NexaPay originates and operates", "合作银行：BS2 签外汇合同，NexaPay 获客并运营"], time: ["2–4 meses", "2–4 months", "2–4 个月"], cost: ["baixo", "low", "低"], dep: ["alta", "high", "高"] },
  { k: "B", t: ["Autorização própria de instituição de pagamento com eFX", "Own payment-institution authorization with eFX", "自行申请含 eFX 的支付机构牌照"], time: ["12–24 meses", "12–24 months", "12–24 个月"], cost: ["alto: capital e time de compliance", "high: capital and a compliance team", "高：资本金与合规团队"], dep: ["baixa", "low", "低"] },
  { k: "A+B", t: ["A agora e B em paralelo", "A now and B in parallel", "先 A，同时并行推进 B"], time: ["receita em 2–4 meses", "revenue in 2–4 months", "2–4 个月产生收入"], cost: ["médio", "medium", "中"], dep: ["cai com o tempo", "falls over time", "逐步降低"], reco: true },
];
export const PATH_NOTE: L3 = ["Prazos e custos são estimativa nossa.", "Times and costs are our estimate.", "时间与成本为我们的估算。"];

// ========== BANCO BS2 ==========
export const BS2_PROFILE: { k: L3; v: L3 | string; src: Src }[] = [
  { k: ["Razão social", "Legal name", "公司名称"], v: ["Banco BS2 S.A. (antigo Banco Bonsucesso), fundado em 1992", "Banco BS2 S.A. (formerly Banco Bonsucesso), founded in 1992", "Banco BS2 S.A.（原 Banco Bonsucesso），成立于 1992 年"], src: s("BS2, IFRS 2025", SRC.ifrs) },
  { k: ["CNPJ", "CNPJ", "企业税号"], v: "71.027.866/0001-34", src: s("BS2, IFRS 2025", SRC.ifrs) },
  { k: ["Sede", "Head office", "总部"], v: ["Belo Horizonte (MG)", "Belo Horizonte (MG)", "贝洛奥里藏特（米纳斯吉拉斯州）"], src: s("BS2, IFRS 2025", SRC.ifrs) },
  { k: ["Foco", "Focus", "定位"], v: ["Banco digital para empresas; crescimento no middle market, faturamento de R$ 1 a 50 milhões por ano", "Digital bank for companies; growth in the middle market, R$1 to 50 million revenue a year", "面向企业的数字银行；重点拓展年营收 100 万至 5000 万雷亚尔的中型企业"], src: s("Bloomberg Línea, 04/2024", SRC.ceo) },
  { k: ["CEO", "CEO", "首席执行官"], v: ["Marcos Magalhães, desde 2021 (ex-Itaú Unibanco e Rede)", "Marcos Magalhães, since 2021 (ex-Itaú Unibanco and Rede)", "Marcos Magalhães，2021 年起（曾任职伊塔乌联合银行及 Rede）"], src: s("Finsiders", SRC.ceo21) },
  { k: ["Presidente do conselho", "Board chair", "董事会主席"], v: ["Marcos Grodetzky (ex-CFO da Cielo)", "Marcos Grodetzky (former Cielo CFO)", "Marcos Grodetzky（Cielo 前首席财务官）"], src: s("Finsiders", SRC.chair) },
  { k: ["Reguladores", "Regulators", "监管机构"], v: ["Banco Central do Brasil; Cayman Islands Monetary Authority (unidade internacional)", "Central Bank of Brazil; Cayman Islands Monetary Authority (international unit)", "巴西中央银行；开曼群岛金融管理局（国际业务单元）"], src: s("BS2, IFRS 2025", SRC.ifrs) },
  { k: ["2025 (IFRS)", "2025 (IFRS)", "2025 年（IFRS）"], v: ["Patrimônio líquido ≈ R$ 1,0 bi (+3%); índice de Basileia 14,12%", "Equity ≈ R$1.0bn (+3%); Basel ratio 14.12%", "净资产约 10 亿雷亚尔（+3%）；巴塞尔比率 14.12%"], src: s("BS2, IFRS 2025", SRC.ifrs) },
  { k: ["Ponto de atenção", "Watch point", "关注点"], v: ["A BS2 Payments (ex-Adiq) tirou R$ 22,5 mi do lucro de 2025; sem ela, R$ 94,5 mi. O banco espera R$ 30–40 mi de sinergias em 2026", "BS2 Payments (ex-Adiq) took R$22.5M off 2025 net income; without it, R$94.5M. The bank expects R$30–40M of synergies in 2026", "BS2 Payments（原 Adiq）使 2025 年净利润减少 2250 万雷亚尔；剔除后为 9450 万。银行预计 2026 年协同效应 3000–4000 万雷亚尔"], src: s("BS2, IFRS 2025", SRC.ifrs) },
];
export const BS2_RAILS: { d: string; t: L3; x: L3; src: Src }[] = [
  { d: "11/2023", t: ["BS2 Easy Pay", "BS2 Easy Pay", "BS2 Easy Pay"], x: ["Pagamentos e recebimentos internacionais em tempo real, 24×7, com contas em reais para não residentes; feito para fintechs de câmbio, e-commerce, marketplaces e carteiras", "Real-time international payments and receipts, 24×7, with BRL accounts for non-residents; built for FX fintechs, e-commerce, marketplaces and wallets", "实时跨境收付款，7×24 小时，为非居民提供雷亚尔账户；面向外汇金融科技、电商、平台和钱包"], src: s("PR Newswire", SRC.easy) },
  { d: "08/2024", t: ["MoneyGram", "MoneyGram", "MoneyGram"], x: ["Parceria para pagar por Pix no Brasil através do Easy Pay", "Partnership to pay out by Pix in Brazil through Easy Pay", "合作通过 Easy Pay 以 Pix 在巴西付款"], src: s("BS2", SRC.mgram) },
  { d: "—", t: ["Abrão Filho", "Abrão Filho", "Abrão Filho"], x: ["Parceria exclusiva de câmbio: primeiro usuário da plataforma white-label de câmbio do BS2, que pode virar sócio; o banco tinha 24 agentes autônomos de câmbio", "Exclusive FX partnership: first user of BS2's white-label FX platform, which may become a shareholder; the bank had 24 independent FX agents", "独家外汇合作：BS2 白标外汇平台的首个用户，BS2 可能入股；该行当时有 24 名独立外汇代理"], src: s("Finsiders", SRC.abrao) },
  { d: "—", t: ["VoucherPay", "VoucherPay", "VoucherPay"], x: ["Comprou a plataforma da Brapago (Intergiro) para avançar no Pix internacional", "Bought the platform from Brapago (Intergiro) to push into international Pix", "从 Brapago（Intergiro 旗下）收购平台，推进国际 Pix"], src: s("Finsiders", SRC.voucher) },
  { d: "11/2025", t: ["API Pix QR", "Pix QR API", "Pix 二维码 API"], x: ["Permite que instituições estrangeiras reguladas ofereçam Pix por QR code", "Lets regulated foreign institutions offer Pix by QR code", "允许受监管的境外机构提供 Pix 二维码支付"], src: s("PR Newswire", SRC.pixqr) },
  { d: "03/2026", t: ["Portal de Parceiros de Câmbio", "FX Partner Portal", "外汇合作伙伴门户"], x: ["Painel, contratos e confirmações SWIFT para parceiros que trazem clientes de câmbio", "Dashboard, contracts and SWIFT confirmations for partners who bring FX clients", "为带来外汇客户的合作伙伴提供看板、合同与 SWIFT 确认"], src: s("Let's Money", SRC.portal) },
];
export const FIT_NX: L3[] = [
  ["Importadores com fluxo para a China já mapeados no radar, com decisores", "Importers with China flows already mapped in the radar, with decision makers", "雷达中已梳理有对华资金流的进口商及其决策人"],
  ["Lado chinês: cadastro de fornecedores e pagamento em CNY", "The China side: supplier onboarding and CNY payouts", "中国端：供应商开户与人民币付款"],
  ["Operação em português e chinês", "Operations in Portuguese and Chinese", "葡语与中文双语运营"],
  ["Checagem de documentos de comércio (fatura, B/L) e rastreio do pagamento", "Trade-document checks (invoice, B/L) and payment tracking", "贸易单据审核（发票、提单）与付款追踪"],
  ["Roteiro de escrow e crédito ao importador", "Roadmap for escrow and importer credit", "托管与进口商融资路线图"],
];
export const FIT_BS2: L3[] = [
  ["Autorização e contratos de câmbio", "FX authorization and FX contracts", "外汇牌照与外汇合同"],
  ["Pix e contas em reais, inclusive de não residente (Easy Pay)", "Pix and BRL accounts, non-resident ones included (Easy Pay)", "Pix 与雷亚尔账户（含非居民账户，Easy Pay）"],
  ["Portal de parceiros e câmbio white-label já em uso", "Partner portal and white-label FX already in use", "合作伙伴门户与白标外汇已在运行"],
  ["Compliance e prevenção à lavagem de dinheiro de banco", "Bank-grade compliance and anti-money-laundering", "银行级合规与反洗钱"],
  ["Balanço para financiar o importador mais tarde", "A balance sheet to finance importers later", "日后为进口商提供融资的资产负债表"],
];
export const FIT_GAPS: L3[] = [
  ["Parceiro licenciado na China para pagar em CNY", "A licensed partner in China for CNY payouts", "中国境内持牌人民币付款合作方"],
  ["Quem faz o KYC do fornecedor chinês", "Who runs KYC on the Chinese supplier", "由谁负责中国供应商的 KYC"],
  ["Divisão de receita e quem é dono do cliente", "Revenue split and who owns the client", "收入分成及客户归属"],
  ["Exclusividade: escopo e prazo", "Exclusivity: scope and term", "排他性：范围与期限"],
];

export interface PModel { k: string; t: L3; d: L3; effort: L3; time: L3; share: [number, number]; split: number; note: L3; src?: Src }
export const MODELS: PModel[] = [
  { k: "ref", t: ["1. Indicação", "1. Referral", "1. 客户推荐"], d: ["A NexaPay indica importadores; o BS2 fecha o câmbio e atende o cliente; a NexaPay recebe parte do spread.", "NexaPay refers importers; BS2 contracts the FX and serves the client; NexaPay gets a share of the spread.", "NexaPay 推荐进口商，BS2 签外汇合同并服务客户，NexaPay 分得部分点差。"],
    effort: ["baixo", "low", "低"], time: ["semanas", "weeks", "数周"], share: [15, 25], split: 20, note: ["Bom primeiro passo para provar volume; o cliente fica com o BS2.", "A good first step to prove volume; the client stays with BS2.", "适合作为证明业务量的第一步；客户归 BS2。"] },
  { k: "partner", t: ["2. Parceiro de câmbio (portal)", "2. FX partner (portal)", "2. 外汇合作伙伴（门户）"], d: ["A NexaPay origina, prepara contrato e documentos; o cliente fecha o câmbio com o BS2; a NexaPay vê contratos e confirmações SWIFT no portal.", "NexaPay originates and prepares contracts and documents; the client signs the FX with BS2; NexaPay sees contracts and SWIFT confirmations in the portal.", "NexaPay 获客并准备合同与单据，客户与 BS2 签订外汇合同，NexaPay 可在门户中查看合同与 SWIFT 确认。"],
    effort: ["médio", "medium", "中"], time: ["1–3 meses", "1–3 months", "1–3 个月"], share: [35, 50], split: 40, note: ["Checar se as regras de correspondente (Res. CMN 4.935) se aplicam e quais limites.", "Check whether correspondent rules (Res. CMN 4.935) apply and with which limits.", "需核实是否适用代理行规则（CMN 第 4.935 号决议）及其限制。"], src: s("Let's Money", SRC.portal) },
  { k: "wl", t: ["3. Câmbio white-label", "3. White-label FX", "3. 白标外汇"], d: ["Marca NexaPay por cima da plataforma e da autorização de câmbio do BS2, como no caso Abrão Filho.", "NexaPay's brand on top of BS2's FX platform and authorization, as in the Abrão Filho case.", "以 NexaPay 品牌运营，底层使用 BS2 的外汇平台与牌照，参照 Abrão Filho 案例。"],
    effort: ["médio-alto", "medium-high", "中高"], time: ["3–6 meses", "3–6 months", "3–6 个月"], share: [50, 65], split: 55, note: ["Precedente público no próprio BS2.", "Public precedent at BS2 itself.", "BS2 已有公开先例。"], src: s("Finsiders", SRC.abrao) },
  { k: "easy", t: ["4. Easy Pay para o lado chinês", "4. Easy Pay for the China side", "4. 中国端使用 Easy Pay"], d: ["Fornecedores chineses (ou a entidade chinesa da NexaPay) têm conta em reais de não residente no BS2 e recebem por Pix na hora; a conversão para CNY acontece fora do Brasil.", "Chinese suppliers (or NexaPay's Chinese entity) hold non-resident BRL accounts at BS2 and receive by Pix instantly; conversion to CNY happens outside Brazil.", "中国供应商（或 NexaPay 中国实体）在 BS2 开立非居民雷亚尔账户，通过 Pix 即时收款，人民币兑换在巴西境外完成。"],
    effort: ["alto", "high", "高"], time: ["4–8 meses", "4–8 months", "4–8 个月"], share: [60, 75], split: 65, note: ["A Res. 561 aceita liquidação por conta de não residente; o BaaS para eFX não está regulado de forma explícita.", "Res. 561 accepts settlement through a non-resident account; BaaS for eFX is not explicitly regulated.", "561 号决议允许通过非居民账户结算；eFX 的 BaaS 尚无明确监管。"], src: s("PR Newswire", SRC.easy) },
  { k: "strat", t: ["5. Aliança estratégica", "5. Strategic alliance", "5. 战略联盟"], d: ["Oferta conjunta para o comércio Brasil-China, com possível participação societária, como o BS2 discutiu com a Abrão Filho.", "A joint offer for Brazil-China trade, with a possible equity stake, as BS2 discussed with Abrão Filho.", "联合推出中巴贸易方案，可能涉及股权合作，参照 BS2 与 Abrão Filho 的洽谈。"],
    effort: ["alto", "high", "高"], time: ["6–12 meses", "6–12 months", "6–12 个月"], share: [40, 60], split: 50, note: ["Só depois de provar volume nos modelos 1–3.", "Only after proving volume in models 1–3.", "须先在模式 1–3 中验证业务量。"] },
];
export const MODEL_NOTE: L3 = ["Fatias da NexaPay no spread e prazos são hipóteses nossas para a negociação, não números do BS2.", "NexaPay's share of the spread and the times are our assumptions for the negotiation, not BS2 figures.", "NexaPay 的点差分成与时间均为我们的谈判假设，并非 BS2 数据。"];
export const MODEL_RECO: L3 = [
  "Recomendação: começar por 1 → 2 em 90 dias para provar volume com 10 importadores, negociar 3 como alvo e estudar 4 para exportadores e vendedores chineses. Manter um segundo banco para CNY (ICBC do Brasil ou Bocom BBM) como alternativa.",
  "Recommendation: start with 1 → 2 within 90 days to prove volume with 10 importers, negotiate 3 as the target and study 4 for exporters and Chinese sellers. Keep a second bank for CNY (ICBC do Brasil or Bocom BBM) as a fallback.",
  "建议：90 天内从模式 1 过渡到 2，以 10 家进口商验证业务量；以模式 3 为谈判目标；针对出口商和中国卖家研究模式 4。同时保留第二家人民币银行（工银巴西或交银 BBM）作为备选。",
];
export const DD: L3[] = [
  ["O BS2 fecha câmbio de importação paga à China direto em CNY (compensação do ICBC, CIPS) ou só em USD? Qual spread típico e ticket mínimo?", "Does BS2 contract FX for imports paid to China directly in CNY (ICBC clearing, CIPS) or only in USD? What is the typical spread and minimum ticket?", "BS2 能否直接以人民币（经工银清算或 CIPS）办理对华进口付款，还是只能用美元？典型点差和最低金额是多少？"],
  ["O portal de parceiros ou o white-label atende um terceiro que traz clientes (a NexaPay)? Como se divide a receita?", "Can the partner portal or the white-label serve a third party that brings clients (NexaPay)? How is revenue split?", "合作伙伴门户或白标方案能否服务于带来客户的第三方（NexaPay）？收入如何分配？"],
  ["Quem faz o KYC/KYB do importador e do beneficiário chinês? O banco pode se apoiar no cadastro da NexaPay?", "Who runs KYC/KYB on the importer and the Chinese beneficiary? Can the bank rely on NexaPay's onboarding?", "进口商与中国收款人的 KYC/KYB 由谁负责？银行能否依赖 NexaPay 的开户审核？"],
  ["Easy Pay: um fornecedor chinês (não residente) abre conta em reais a distância? Com que documentos e em quanto tempo?", "Easy Pay: can a Chinese supplier (non-resident) open a BRL account remotely? With which documents and how fast?", "Easy Pay：中国供应商（非居民）能否远程开立雷亚尔账户？需要哪些文件、多长时间？"],
  ["API Pix QR para instituições estrangeiras: o nosso parceiro na China ou em Hong Kong é elegível?", "Pix QR API for foreign institutions: is our partner in China or Hong Kong eligible?", "面向境外机构的 Pix 二维码 API：我们在中国内地或香港的合作方是否符合条件？"],
  ["Pela Res. BCB 561, qual papel a NexaPay assume (prestador de eFX, correspondente, fornecedor de tecnologia)? O limite de US$ 10 mil afeta algo?", "Under Res. BCB 561, which role does NexaPay take (eFX provider, correspondent, tech provider)? Does the US$10k cap affect anything?", "按 561 号决议，NexaPay 的角色是什么（eFX 提供方、代理行还是技术服务商）？1 万美元上限是否有影响？"],
  ["Prazos: horário de corte, liquidação no mesmo dia, confirmações SWIFT/CIPS por API?", "Timing: cut-off times, same-day settlement, SWIFT/CIPS confirmations by API?", "时效：截止时间、当日结算、能否通过 API 获取 SWIFT/CIPS 确认？"],
  ["Exclusividade, prazo, rescisão, dono dos dados e do cliente, marketing conjunto.", "Exclusivity, term, termination, ownership of data and client, joint marketing.", "排他性、期限、终止条款、数据与客户归属、联合营销。"],
  ["Apetite para financiar importação com o histórico de pagamentos (fase 3).", "Appetite to finance imports using the payment history (phase 3).", "是否愿意基于付款记录提供进口融资（第三阶段）？"],
  ["Técnico: documentação de API, sandbox, webhooks e prazo de integração.", "Technical: API documentation, sandbox, webhooks and integration timeline.", "技术：API 文档、沙盒、Webhook 与集成周期。"],
];

// ========== ECONOMICS ==========
export interface Econ { vol: number; spread: number; nx: number; ticket: number; cost: number; fixed: number }
const EK = "nxp-gtm-econ-v1";
export const econDefaults = (): Econ => ({ vol: 10, spread: Math.round(takeRate() * 100) / 100, nx: 40, ticket: 50, cost: 8, fixed: 250 });
export function loadEcon(): Econ { try { const o = JSON.parse(store.get(EK) || "null"); if (o && typeof o.vol === "number") return { ...econDefaults(), ...o }; } catch { /* default */ } return econDefaults(); }
export const saveEcon = (e: Econ) => store.set(EK, JSON.stringify(e));
/** Yearly figures in BRL. vol: US$ M/month; spread: % all-in; nx: NexaPay share of the spread (%); ticket: US$ k; cost: US$ per payment (payout in China); fixed: R$ k/month. */
export function econ(e: Econ) {
  const fx = usdBrl(), volY = e.vol * 1e6 * 12, gross = volY * (e.spread / 100) * fx;
  const nx = gross * (e.nx / 100), bank = gross - nx, pays = e.ticket > 0 ? volY / (e.ticket * 1e3) : 0, payout = pays * e.cost * fx;
  const contrib = nx - payout, fixedY = e.fixed * 1e3 * 12, net = contrib - fixedY;
  const perUsd = (e.spread / 100) * (e.nx / 100) * fx - (e.ticket > 0 ? (e.cost * fx) / (e.ticket * 1e3) : 0);
  const beVol = perUsd > 0 ? fixedY / 12 / perUsd / 1e6 : Infinity;
  return { fx, volY, gross, nx, bank, pays, payout, contrib, fixedY, net, beVol };
}
/** Monthly US$ volume the radar expects us to win (each account's estimated China flow × our share of it), importers and exporters. */
export function radarVolume() {
  return all().filter((p) => p.tier !== "platform").reduce((a, p) => a + volMid(p) * shareOf(p), 0) / 12;
}

// ========== PLAN ==========
export const PLAN: { k: string; when: L3; t: L3; items: L3[] }[] = [
  { k: "p0", when: ["0–90 dias · dez/2026–mar/2027", "0–90 days · Dec 2026–Mar 2027", "0–90 天 · 2026 年 12 月至 2027 年 3 月"], t: ["Preparar e abrir a conversa", "Prepare and open the talks", "准备并启动洽谈"], items: [
    ["Parecer jurídico sobre a Res. BCB 561 e o modelo de parceria", "Legal opinion on Res. BCB 561 and the partnership model", "就 561 号决议与合作模式取得法律意见"],
    ["Primeira reunião com o BS2: lista de diligência, NDA, term sheet de indicação → parceiro", "First meeting with BS2: due-diligence list, NDA, term sheet for referral → partner", "与 BS2 首次会谈：尽调清单、保密协议、从推荐到合作伙伴的条款书"],
    ["Escolher 10 importadores-piloto no radar (ICP central, aderência alta)", "Pick 10 pilot importers from the radar (core ICP, high fit)", "从雷达中选出 10 家试点进口商（核心 ICP、高匹配度）"],
    ["Parceiro licenciado na China para CNY; testar 5 pagamentos de ponta a ponta", "Licensed CNY partner in China; test 5 payments end to end", "确定中国持牌人民币合作方；端到端测试 5 笔付款"],
    ["Tabela de preço: spread total contra o banco, por faixa de ticket", "Price list: all-in spread against the bank, by ticket band", "价格表：按金额档位对比银行的综合点差"],
  ] },
  { k: "p1", when: ["3–6 meses", "3–6 months", "3–6 个月"], t: ["Piloto com o BS2", "Pilot with BS2", "与 BS2 试点"], items: [
    ["10 importadores ativos; primeiros US$ 5 mi por mês", "10 active importers; first US$5M a month", "10 家活跃进口商；首批每月 500 万美元"],
    ["Pagamento no mesmo dia; caso de sucesso com o BS2", "Same-day payment; a case study with BS2", "当日到账；与 BS2 共同打造成功案例"],
    ["Acordos com 2 tradings e 3 despachantes aduaneiros", "Deals with 2 trading companies and 3 customs brokers", "与 2 家贸易公司及 3 家报关行达成合作"],
    ["Começar o dossiê de autorização como instituição de pagamento", "Start the payment-institution authorization file", "启动支付机构牌照申请材料"],
  ] },
  { k: "p2", when: ["6–12 meses", "6–12 months", "6–12 个月"], t: ["Escalar", "Scale", "规模化"], items: [
    ["50 importadores ativos; US$ 25 mi por mês", "50 active importers; US$25M a month", "50 家活跃进口商；每月 2500 万美元"],
    ["Modelo white-label (3) com o BS2", "White-label model (3) with BS2", "与 BS2 推进白标模式（3）"],
    ["Exportadores para a China (recebimentos) via Easy Pay", "Exporters to China (receipts) via Easy Pay", "通过 Easy Pay 服务对华出口商（收款）"],
    ["Piloto de escrow (fase 2)", "Escrow pilot (phase 2)", "托管试点（第二阶段）"],
  ] },
  { k: "p3", when: ["12–24 meses", "12–24 months", "12–24 个月"], t: ["Independência e crédito", "Independence and credit", "独立与融资"], items: [
    ["Autorização própria com eFX", "Own authorization with eFX", "取得含 eFX 的自有牌照"],
    ["Segundo banco para redundância", "A second bank for redundancy", "引入第二家银行作冗余"],
    ["Crédito à importação com o BS2 (fase 3)", "Import credit with BS2 (phase 3)", "与 BS2 合作进口融资（第三阶段）"],
    ["Marketplaces e plataformas", "Marketplaces and platforms", "电商平台与市场"],
  ] },
];
export const PLAN_NOTE: L3 = ["Metas de volume e de clientes são propostas para os gestores definirem.", "Volume and client targets are proposals for managers to set.", "业务量与客户目标为建议值，由管理层最终确定。"];

// ========== CHANNELS ==========
export const CHANNELS: { t: L3; d: L3; how: L3 }[] = [
  { t: ["Tradings e importação por conta e ordem", "Trading companies and import service firms", "贸易公司与代理进口商"], d: ["Comexport, Sertrading e Columbia já estão no radar como parceiros de canal.", "Comexport, Sertrading and Columbia are already in the radar as channel partners.", "Comexport、Sertrading 和 Columbia 已作为渠道伙伴列入雷达。"], how: ["divisão de receita", "revenue share", "收入分成"] },
  { t: ["Despachantes aduaneiros e agentes de carga", "Customs brokers and freight forwarders", "报关行与货代"], d: ["Veem cada embarque de importação e o momento de pagar.", "They see every import shipment and the moment to pay.", "掌握每批进口货物及付款时点。"], how: ["comissão por cliente ativo", "fee per active client", "按活跃客户付佣金"] },
  { t: ["Contadores de PMEs importadoras", "Accountants of SME importers", "中小进口企业的会计师"], d: ["Influenciam a escolha do banco e do câmbio.", "They influence the choice of bank and FX.", "影响企业对银行和外汇服务的选择。"], how: ["indicação", "referral", "推荐"] },
  { t: ["Câmaras Brasil-China e eventos", "Brazil-China chambers and events", "中巴商会与活动"], d: ["CCIBC e câmaras chinesas; Feira de Cantão (Guangzhou, abril e outubro); Intersolar South America (São Paulo, agosto) para o solar.", "CCIBC and Chinese chambers; Canton Fair (Guangzhou, April and October); Intersolar South America (São Paulo, August) for solar.", "中巴工商会（CCIBC）及中国商会；广交会（广州，4 月和 10 月）；南美国际太阳能展（圣保罗，8 月）面向光伏行业。"], how: ["presença e palestras", "presence and talks", "参展与演讲"] },
  { t: ["Abordagem direta às contas do radar", "Direct outreach to radar accounts", "直接拓展雷达客户"], d: ["Decisores e mensagens prontas já estão no radar.", "Decision makers and ready messages are already in the radar.", "雷达中已有决策人和现成话术。"], how: ["vendas internas", "inside sales", "内部销售"] },
  { t: ["Base de clientes do BS2", "BS2's client base", "BS2 的客户群"], d: ["Empresas do middle market do BS2 que importam da China.", "BS2's middle-market companies that import from China.", "BS2 的中型企业客户中自华进口者。"], how: ["marketing conjunto", "joint marketing", "联合营销"] },
  { t: ["Fornecedores chineses", "Chinese suppliers", "中国供应商"], d: ["O fornecedor pede ao comprador para pagar pela NexaPay porque recebe mais rápido.", "The supplier asks the buyer to pay through NexaPay because it gets paid faster.", "供应商因收款更快而主动请买方通过 NexaPay 付款。"], how: ["indicação do lado chinês", "referrals from the China side", "中国端推荐"] },
];

// ========== COMPETITION ==========
export const COMP: { n: string; t: L3; d: L3; us: L3; src: Src[] }[] = [
  { n: "Itaú, Bradesco, BB, Santander", t: ["Mesas de câmbio dos grandes bancos", "Big banks' FX desks", "大型银行外汇柜台"], d: ["O padrão de hoje; lentas para PMEs e caras em tickets pequenos.", "Today's default; slow for SMEs and expensive on small tickets.", "目前的默认选择；对中小企业慢，小额业务成本高。"], us: ["Preço e prazo para o ticket do middle market.", "Price and speed for middle-market tickets.", "以中型企业的金额档位提供价格与时效优势。"], src: [s("BCB", SRC.bcb)] },
  { n: "ICBC do Brasil, Bocom BBM", t: ["Bancos chineses no Brasil", "Chinese banks in Brazil", "在巴中资银行"], d: ["Trilhos de CNY; atendem sobretudo grandes empresas.", "CNY rails; mostly serve large companies.", "具备人民币通道；主要服务大企业。"], us: ["Mais parceiros do que rivais: segundo banco para CNY.", "More partners than rivals: a second bank for CNY.", "更像合作方而非对手：可作为第二家人民币银行。"], src: [s("CNN Brasil", SRC.icbc), s("Suno", SRC.cips)] },
  { n: "XTransfer + Ouribank", t: ["Gigante chinesa de pagamentos B2B", "Chinese B2B payments giant", "中国 B2B 跨境支付巨头"], d: ["Escritório em São Paulo desde 05/2026, do Pix ao yuan.", "São Paulo office since 05/2026, from Pix to yuan.", "2026 年 5 月起设立圣保罗办公室，打通 Pix 到人民币。"], us: ["Foco no importador brasileiro do middle market e em atendimento local.", "Focus on the Brazilian middle-market importer and local service.", "专注巴西中型进口商与本地化服务。"], src: [s("Forbes Brasil", SRC.xt)] },
  { n: "Airwallex", t: ["Contas globais multimoeda", "Global multicurrency accounts", "全球多币种账户"], d: ["Licença de instituição de pagamento no Brasil; forte em tecnologia e e-commerce.", "Brazilian payment-institution licence; strong in tech and e-commerce.", "持有巴西支付机构牌照；在科技与电商领域较强。"], us: ["Corredor China dedicado, documentos de comércio e escrow.", "A dedicated China corridor, trade documents and escrow.", "专注中国通道、贸易单据与托管。"], src: [s("FX News Group", SRC.awx), s("Airwallex", SRC.awx2)] },
  { n: "Ebury + Bexs", t: ["Câmbio para PMEs (grupo Santander)", "SME FX (Santander group)", "中小企业外汇（桑坦德集团）"], d: ["A Ebury, controlada pelo Santander, comprou o Bexs Banco e o Bexs Pay.", "Ebury, controlled by Santander, bought Bexs Banco and Bexs Pay.", "桑坦德控股的 Ebury 收购了 Bexs Banco 与 Bexs Pay。"], us: ["Rede do lado chinês e pagamento em CNY.", "China-side network and CNY payouts.", "中国端网络与人民币付款。"], src: [s("Finsiders", SRC.bexs)] },
  { n: "Ebanx + Remessa Online", t: ["Remessas e câmbio digital", "Digital remittances and FX", "数字汇款与外汇"], d: ["A Ebanx comprou a Remessa Online em 2021 por US$ 229 mi.", "Ebanx bought Remessa Online in 2021 for US$229M.", "Ebanx 于 2021 年以 2.29 亿美元收购 Remessa Online。"], us: ["B2B de importação com documentos, não remessa avulsa.", "Import B2B with documents, not one-off remittances.", "面向有单据的 B2B 进口，而非零散汇款。"], src: [s("Ebanx", SRC.ebanx)] },
];

// ========== RISKS ==========
export const RISKS: { t: L3; p: 1 | 2 | 3; i: 1 | 2 | 3; m: L3 }[] = [
  { t: ["O BS2 diz não ou demora", "BS2 says no or moves slowly", "BS2 拒绝或推进缓慢"], p: 2, i: 3, m: ["Conversa paralela com um segundo banco; o modelo de indicação pede pouca integração.", "Parallel talks with a second bank; the referral model needs little integration.", "同时与第二家银行洽谈；推荐模式所需集成很少。"] },
  { t: ["O BS2 compete direto (o Easy Pay já atende fintechs)", "BS2 competes directly (Easy Pay already serves fintechs)", "BS2 直接竞争（Easy Pay 已服务金融科技公司）"], p: 2, i: 3, m: ["Trazer o que falta ao BS2: rede chinesa e importadores; contrato com não aliciamento e dono do cliente.", "Bring what BS2 lacks: the Chinese network and importers; a contract with non-solicitation and client ownership.", "带去 BS2 缺少的中国网络与进口商；合同中约定禁止挖客与客户归属。"] },
  { t: ["Leitura regulatória errada (Res. 561, correspondente, limite de US$ 10 mil)", "Wrong regulatory reading (Res. 561, correspondent rules, US$10k cap)", "监管理解有误（561 号决议、代理行规则、1 万美元上限）"], p: 2, i: 3, m: ["Parecer jurídico antes do term sheet; banco como contraparte oficial do câmbio.", "Legal opinion before the term sheet; the bank as FX counterparty of record.", "签条款书前取得法律意见；由银行作为正式外汇交易对手。"] },
  { t: ["Dependência de um banco só", "Dependence on a single bank", "依赖单一银行"], p: 3, i: 2, m: ["Segundo banco até o mês 12; autorização própria.", "A second bank by month 12; our own authorization.", "第 12 个月前引入第二家银行；申请自有牌照。"] },
  { t: ["Lavagem de dinheiro via comércio e sanções", "Trade-based money laundering and sanctions", "贸易洗钱与制裁"], p: 2, i: 3, m: ["Fatura e B/L em todo pagamento, triagem dos beneficiários chineses, PLD do banco.", "Invoice and B/L on every payment, screening of Chinese beneficiaries, the bank's AML.", "每笔付款核验发票与提单，筛查中国收款人，配合银行反洗钱。"] },
  { t: ["Guerra de preço (XTransfer, Airwallex)", "Price war (XTransfer, Airwallex)", "价格战（XTransfer、Airwallex）"], p: 2, i: 2, m: ["Competir em serviço e velocidade em CNY; valor extra com escrow e crédito.", "Compete on service and CNY speed; extra value with escrow and credit.", "以服务和人民币到账速度竞争；以托管与融资增加价值。"] },
  { t: ["Pressão financeira no BS2 (BS2 Payments em 2025)", "Financial strain at BS2 (BS2 Payments in 2025)", "BS2 财务压力（2025 年 BS2 Payments 拖累）"], p: 1, i: 2, m: ["Acompanhar os balanços; Basileia de 14,12% hoje é confortável.", "Follow the quarterly results; a 14.12% Basel ratio is comfortable today.", "跟踪季度财报；当前 14.12% 的巴塞尔比率较为稳健。"] },
  { t: ["Volatilidade do câmbio e liquidez em CNY", "FX volatility and CNY liquidity", "汇率波动与人民币流动性"], p: 2, i: 2, m: ["Cotação travada por pouco tempo; linhas de liquidez com o parceiro na China.", "Short quote locks; liquidity lines with the partner in China.", "短时锁定报价；与中国合作方建立流动性额度。"] },
];
export const LVL: Record<1 | 2 | 3, L3> = { 1: ["baixa", "low", "低"], 2: ["média", "medium", "中"], 3: ["alta", "high", "高"] };

// ========== KPIs ==========
export const KPIS: { k: L3; q: L3; y: L3 }[] = [
  { k: ["Parceria com banco", "Bank partnership", "银行合作"], q: ["term sheet assinado", "term sheet signed", "签署条款书"], y: ["contrato e white-label", "contract and white-label", "正式合同与白标"] },
  { k: ["Importadores ativos", "Active importers", "活跃进口商"], q: ["10", "10", "10"], y: ["50", "50", "50"] },
  { k: ["Volume mensal", "Monthly volume", "月业务量"], q: ["US$ 5 mi", "US$5M", "500 万美元"], y: ["US$ 25 mi", "US$25M", "2500 万美元"] },
  { k: ["Do Pix ao crédito do fornecedor", "From Pix to supplier credit", "从 Pix 到供应商入账"], q: ["< 24 h", "< 24 h", "< 24 小时"], y: ["mesmo dia (< 4 h)", "same day (< 4 h)", "当日（< 4 小时）"] },
  { k: ["Aprovação do cadastro (KYB)", "Onboarding approval (KYB)", "开户审核（KYB）"], q: ["< 3 dias", "< 3 days", "< 3 天"], y: ["< 1 dia", "< 1 day", "< 1 天"] },
  { k: ["Parte paga em CNY", "Share paid in CNY", "人民币付款占比"], q: ["30%", "30%", "30%"], y: ["50%", "50%", "50%"] },
  { k: ["Economia do cliente contra o banco", "Client saving against the bank", "客户相对银行的节省"], q: ["medir por cliente", "measure per client", "按客户测量"], y: ["publicar casos", "publish cases", "发布案例"] },
];

// ========== LIVE RADAR SUMMARY ==========
export function radarSummary() {
  const ps = all();
  const tiers = new Map<string, { n: number; rev: number; w: number }>();
  ps.forEach((p) => { const t = tiers.get(p.tier) || { n: 0, rev: 0, w: 0 }; t.n++; t.rev += revBrl(p); t.w += weighted(p); tiers.set(p.tier, t); });
  const rev = ps.reduce((a, p) => a + revBrl(p), 0), w = ps.reduce((a, p) => a + weighted(p), 0);
  const pilots = ps.filter((p) => p.tier === "core" && !isExp(p)).sort((a, b) => fit(b) - fit(a) || revBrl(b) - revBrl(a)).slice(0, 10);
  const open = ps.filter((p) => !["won", "lost"].includes(stageOf(p.id))).length;
  return { n: ps.length, exp: ps.filter(isExp).length, rev, w, tiers, pilots, open };
}
/** Facts for Claude, in English: the study as the model sees it. */
export function gtmBrief(sum = radarSummary()) {
  const t = (a: L3) => a[1];
  const top = (p: Prospect) => p.name + " (" + p.sector + ", " + p.tier + ", fit " + fit(p) + ", est. R$ " + Math.round(revBrl(p) / 1e3) + "k/yr)";
  return [
    "NEXAPAY GTM STUDY (internal; no agreement with Banco BS2 exists).",
    "Recommendation: " + t(RECO),
    "Insights: " + INSIGHTS.map((i) => t(i.t) + ": " + t(i.d)).join(" | "),
    "Regulation (Res. BCB 561): " + REG.map((r) => t(r.t) + ": " + t(r.d)).join(" | ") + " Our reading: " + t(REG_READING),
    "Banco BS2: " + BS2_PROFILE.map((r) => t(r.k) + ": " + (typeof r.v === "string" ? r.v : t(r.v))).join("; "),
    "BS2 cross-border rails: " + BS2_RAILS.map((r) => r.d + " " + t(r.t) + ": " + t(r.x)).join("; "),
    "Partnership models (NexaPay share of spread is our assumption): " + MODELS.map((m) => t(m.t) + " — " + t(m.d) + " effort " + t(m.effort) + ", time " + t(m.time) + ", share " + m.share.join("-") + "%").join(" | "),
    "Competitors: " + COMP.map((c) => c.n + ": " + t(c.d)).join(" | "),
    "Risks: " + RISKS.map((r) => t(r.t)).join("; "),
    "Radar now: " + sum.n + " accounts (" + sum.exp + " exporters), potential R$ " + Math.round(sum.rev / 1e6) + "M/yr, weighted pipeline R$ " + Math.round(sum.w / 1e6) + "M/yr at take rate " + takeRate() + "% and USD/BRL " + usdBrl() + ".",
    "Top pilot candidates (core importers by fit): " + sum.pilots.map(top).join("; "),
  ].join("\n");
}
