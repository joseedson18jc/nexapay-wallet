/**
 * Prospect radar: the companies that best match NexaPay's ideal customer profile (ICP), and what each could earn us.
 * Every listed company comes with the public sources it was picked from; facts are as reported there and must be checked
 * before any outreach. Payment volumes are ESTIMATES (range, basis and confidence are shown with each one).
 * Fit score (0-100) = weighted sum of six transparent factors. Revenue = volume × share we win × take rate.
 */
import { T, TA, type L3 } from "./i18n";
import { app, commit, log, rerender, save } from "./store";
import type { Actor, Note } from "./data";
import { TOOLS, type ToolImpl } from "./aiops";

// ========== ICP ==========
export const FACTORS: { k: FactorK; l: L3; max: number; d: L3 }[] = [
  { k: "china", l: ["Peso da China", "China share", "中国占比"], max: 25, d: ["Quanto do que compram vem da China (ou, se exportam, quanto do que vendem vai para lá)", "How much of what they buy comes from China (or, for exporters, how much of what they sell goes there)", "采购中来自中国的比例（出口企业则为对华销售占比）"] },
  { k: "freq", l: ["Frequência de pagamento", "Payment frequency", "付款频率"], max: 20, d: ["Muitos fornecedores e pedidos por mês = muitos pagamentos", "Many suppliers and orders a month = many payments", "供应商多、订单多 = 付款笔数多"] },
  { k: "size", l: ["Porte certo", "Size fit", "规模匹配"], max: 20, d: ["Médias empresas sem mesa de câmbio própria pontuam mais; gigantes já têm banco", "Mid-sized firms without their own FX desk score highest; giants already have bank desks", "无自有外汇团队的中型企业得分最高；大型企业已有银行渠道"] },
  { k: "sector", l: ["Setor", "Sector fit", "行业匹配"], max: 15, d: ["Setores com reposição contínua da China", "Sectors that restock from China continuously", "持续从中国补货的行业"] },
  { k: "geo", l: ["Portos e polos", "Ports and hubs", "港口与枢纽"], max: 10, d: ["Perto de Itajaí, Navegantes, Itapoá, Paranaguá, Vitória, Santos ou Suape", "Near Itajaí, Navegantes, Itapoá, Paranaguá, Vitória, Santos or Suape", "靠近伊塔雅伊、纳韦甘蒂斯、伊塔波阿、巴拉那瓜、维多利亚、桑托斯或苏阿普港"] },
  { k: "urgency", l: ["Momento", "Timing", "时机"], max: 10, d: ["Expansão, mudança de fornecedor ou pressão de margem agora", "Expansion, supplier change or margin pressure right now", "正在扩张、更换供应商或面临利润压力"] },
];
export type FactorK = "china" | "freq" | "size" | "sector" | "geo" | "urgency";

/** The ICP in one sentence. */
export const ICP_LINE: L3 = [
  "Empresa brasileira que importa de US$ 2 mi a US$ 100 mi por ano da China, paga dezenas de fornecedores chineses todo mês em USD ou CNY e não tem mesa de câmbio própria.",
  "A Brazilian company that imports US$2M to US$100M a year from China, pays dozens of Chinese suppliers every month in USD or CNY, and has no FX desk of its own.",
  "每年从中国进口 200 万至 1 亿美元、每月以 USD 或 CNY 向数十家中国供应商付款、且没有自有外汇团队的巴西企业。",
];
/** Second profile: exporters that get paid by Chinese buyers (the same corridor, the other way). */
export const ICP_EXP: L3 = [
  "Também: exportadora brasileira que vende de US$ 5 mi a US$ 300 mi por ano para a China (minérios, rochas, carnes, grãos, café, frutas) e recebe em USD ou CNY sem mesa de câmbio própria.",
  "Also: a Brazilian exporter that sells US$5M to US$300M a year to China (ores, stone, meat, grains, coffee, fruit) and gets paid in USD or CNY without an FX desk of its own.",
  "另外：每年向中国出口 500 万至 3 亿美元（矿产、石材、肉类、粮食、咖啡、水果）、以 USD 或 CNY 收款且没有自有外汇团队的巴西出口企业。",
];
/** Must have: all four, or it is not a customer. */
export const MUST: L3[] = [
  ["CNPJ ativo e habilitado para importar (Radar Siscomex)", "Active CNPJ cleared to import (Siscomex Radar)", "有效 CNPJ 且具备进口资质（Siscomex Radar）"],
  ["A China é o maior fornecedor (40% ou mais das compras)", "China is the main supplier (40% or more of purchases)", "中国是最大供应来源（采购占比 40% 以上）"],
  ["Pagamentos recorrentes: 10 ou mais por mês a fornecedores", "Recurring payments: 10 or more a month to suppliers", "经常性付款：每月向供应商付款 10 笔以上"],
  ["US$ 2 mi a 100 mi por ano em importações", "US$2M to 100M a year in imports", "年进口额 200 万至 1 亿美元"],
];
/** Earn points: each makes the deal faster or bigger. */
export const PLUS: L3[] = [
  ["Perto de Itajaí, Navegantes, Itapoá, Paranaguá, Vitória, Santos ou Suape", "Near Itajaí, Navegantes, Itapoá, Paranaguá, Vitória, Santos or Suape", "靠近伊塔雅伊、纳韦甘蒂斯、伊塔波阿、巴拉那瓜、维多利亚、桑托斯或苏阿普港"],
  ["Momento: novo contrato com fabricante chinês, nova fábrica ou CD, expansão", "Timing: a new contract with a Chinese maker, a new plant or warehouse, expansion", "时机：与中国厂商签新合同、新工厂或仓库、扩张"],
  ["Margem apertada: imposto de importação subiu (módulos solares 9,6% → 25%) ou câmbio pesando", "Tight margins: import tax went up (solar modules 9.6% → 25%) or FX is biting", "利润承压：进口税上调（光伏组件 9.6% → 25%）或汇率压力"],
];
/** Out of the ICP, with real examples of why. */
export const OUT: { t: L3; ex?: { name: string; why: L3; src: string; url: string } }[] = [
  { t: ["Pessoa física ou importação eventual", "Individuals or one-off imports", "个人或偶发进口"] },
  { t: ["Em recuperação judicial: risco de crédito e de conformidade", "In court-supervised restructuring: credit and compliance risk", "处于司法重整：信用与合规风险"],
    ex: { name: "Grupo SHC (JAC Motors)", why: ["Pediu nova recuperação judicial em 10/2026", "Filed for court-supervised restructuring again in 10/2026", "2026 年 10 月再次申请司法重整"], src: "AutoData", url: "https://autodata.com.br/noticias/2026/10/07/grupo-shc-representante-da-jac-motors-pede-nova-recuperacao-judicial/137154/" } },
  { t: ["Em recuperação judicial", "In court-supervised restructuring", "处于司法重整"],
    ex: { name: "Voltz", why: ["Entrou em recuperação judicial; o mercado de motos elétricas passou para rivais", "Entered court-supervised restructuring; rivals took over its e-motorcycle market", "进入司法重整，电动摩托市场被对手接手"], src: "Click Petróleo e Gás", url: "https://clickpetroleoegas.com.br/adeus-gasolina-a-moto-eletrica-watts-w125-roda-ate-160-km-com-duas-baterias-chega-a-90-km-h-recarrega-na-tomada-comum-e-custa-a-partir-de-r-15-992-mhbb01/" } },
  { t: ["Grandes exportadoras de commodities: vendem em dólar por mesa de câmbio e ACC no banco, a poucos centésimos de spread", "Large commodity exporters: they sell in dollars through bank FX desks and export advances, at a spread of a few hundredths of a percent", "大宗商品出口巨头：通过银行外汇柜台和出口预付款以美元结算，点差仅万分之几"],
    ex: { name: "Vale, Anglo American, CSN Mineração", why: ["As três maiores pagadoras de royalty de minério de ferro (CFEM) em 2025", "The three largest payers of iron ore royalties (CFEM) in 2025", "2025 年铁矿石资源税（CFEM）缴纳最多的三家企业"], src: "ANM, Sumário Mineral 2026", url: "https://www.gov.br/anm/pt-br/assuntos/economia-mineral/publicacoes/sumario-mineral/sumario-mineral-brasileiro-2026/ferro-versao-final.pdf" } },
  { t: ["Filial de grupo chinês que paga a própria matriz pelo banco do grupo", "A Chinese group's subsidiary paying its own parent through the group's bank", "通过集团银行向母公司付款的中资子公司"] },
];
/** Public market data behind the ICP. */
export const MARKET: { v: string; l: L3; src: string; url: string }[] = [
  { v: "40.059", l: ["empresas brasileiras importaram da China em 2024 (CEBC/Secex)", "Brazilian companies imported from China in 2024 (CEBC/Secex)", "家巴西企业在 2024 年自华进口（CEBC/Secex）"], src: "UFPel / CEBC", url: "https://wp.ufpel.edu.br/labgrima/2025/09/14/apesar-da-china-ser-o-maior-comprador-do-brasil-40-mil-empresas-brasileiras-importam-de-la-contra-menos-de-3-mil-que-exportam-revelando-enorme-desequilibrio-nas-trocas/" },
  { v: "US$ 16,3 bi", l: ["importados por Itajaí em 2025, o maior do país; mais de 60% da China", "imported through Itajaí in 2025, the country's top port; over 60% from China", "2025 年经伊塔雅伊进口，全国第一；超 60% 来自中国"], src: "Mundo Logística", url: "https://mundologistica.com.br/noticias/itajai-lidera-ranking-importacoes-2025" },
  { v: "25%", l: ["imposto de importação de módulos solares desde 11/2024 (era 9,6%); câmbio e custo de pagamento pesam mais", "import tax on solar modules since 11/2024 (was 9.6%); FX and payment costs weigh more", "2024 年 11 月起光伏组件进口税（原 9.6%）；汇率和付款成本更关键"], src: "pv magazine", url: "https://www.pv-magazine.com/2026/03/27/brazil-pv-module-imports-fall-24-to-17-9-gw-in-2025/" },
  { v: "17,9 GW", l: ["de módulos importados em 2025 (−24%): quase tudo da China", "of modules imported in 2025 (−24%): nearly all from China", "2025 年进口组件（−24%），几乎全部来自中国"], src: "pv magazine", url: "https://www.pv-magazine.com/2026/03/27/brazil-pv-module-imports-fall-24-to-17-9-gw-in-2025/" },
  { v: "4º", l: ["módulos fotovoltaicos: 4º produto mais importado da China em 2025", "PV modules: 4th most imported product from China in 2025", "光伏组件：2025 年自华进口第 4 大商品"], src: "Canal Solar", url: "https://canalsolar.com.br/modulos-fotovoltaicos-4o-produto-importado-china/" },
  { v: "77,2%", l: ["do minério exportado por Minas Gerais em 2025 foi para a China", "of the ore Minas Gerais exported in 2025 went to China", "2025 年米纳斯吉拉斯州出口的矿石流向中国"], src: "Diário do Comércio", url: "https://diariodocomercio.com.br/economia/exportacao-industrial-mg-china-aumenta/" },
  { v: "9,76 mi t", l: ["de fertilizantes vieram da China de jan. a out. de 2025: passou a Rússia como maior fornecedora", "of fertilizer came from China in Jan-Oct 2025: it overtook Russia as the top supplier", "2025 年 1-10 月自华进口化肥，中国超过俄罗斯成为最大供应国"], src: "CNA", url: "https://cnabrasil.org.br/noticias/boletim-insumos-cna-aponta-china-na-lideranca-de-vendas-de-fertilizantes-para-o-brasil" },
  { v: "US$ 6 bi", l: ["em defensivos agrícolas importados da China em 2025, de US$ 14,3 bi no total", "in crop chemicals imported from China in 2025, out of US$14.3bn in total", "2025 年自华进口农药（总额 143 亿美元）"], src: "Economic News Brasil", url: "https://economicnewsbrasil.com.br/2026/01/21/importacao-defensivos-agricolas-2025/" },
  { v: "66", l: ["frigoríficos de carne bovina habilitados para exportar à China em 05/2026", "beef plants cleared to export to China in 05/2026", "2026 年 5 月获准对华出口的牛肉加工厂"], src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/agro/china-reabre-tres-frigorificos-brasileiros-de-carne-bovina/" },
  { v: "US$ 260 mi", l: ["em rochas ornamentais exportadas para a China em 2025 (US$ 155 mi em 2021); 55% do Espírito Santo", "in ornamental stone exported to China in 2025 (US$155M in 2021); 55% from Espírito Santo", "2025 年对华出口装饰石材（2021 年为 1.55 亿美元），55% 来自圣埃斯皮里图州"], src: "Fórum Macau", url: "https://forumchinaplp.org.mo/en/economic_trade/view/9600" },
  { v: "19.393", l: ["delas são médias ou grandes; 10.974 micro e 9.692 pequenas (MDIC, 2024)", "of them are mid-sized or large; 10,974 micro and 9,692 small (MDIC, 2024)", "家为中大型企业；微型 10,974 家、小型 9,692 家（MDIC，2024）"], src: "MDIC", url: "https://www.gov.br/mdic/pt-br/centrais-de-conteudo/publicacoes/estudo-brasil-china" },
  { v: "US$ 8 bi", l: ["em e-commerce cross-border no Brasil em 2025, puxado por vendedores chineses", "in cross-border e-commerce in Brazil in 2025, driven by Chinese sellers", "2025 年巴西跨境电商规模，主要由中国卖家带动"], src: "NeoFeed / Mordor", url: "https://neofeed.com.br/negocios/exclusivo-no-e-commerce-uma-nova-invasao-chinesa-esta-a-caminho-do-brasil/" },
  { v: "9 em 10", l: ["PMEs ouvidas na América Latina considerariam trocar de provedor de pagamento internacional (painel qualitativo)", "LatAm SMEs interviewed would consider switching international payment provider (qualitative panel)", "受访拉美中小企业会考虑更换跨境支付服务商（定性调研）"], src: "Mastercard / FXC", url: "https://www.mastercard.com/br/pt/news-and-trends/press/2026/july/cross-border-payments-loyalty-latin-america-caribbean.html" },
  { v: "~27%", l: ["das autopeças importadas vêm da China", "of imported auto parts come from China", "进口汽车零部件来自中国"], src: "Despachante DOK", url: "https://www.despachantedok.com.br/blog/?p=38133" },
];

// ---------- Platforms and marketplaces: they pay sellers in China for sales in Brazil (Brazil→China payouts). ----------
const PLAT_BASIS: L3 = ["Ordem de grandeza: repasses a vendedores na China por vendas a consumidores no Brasil. Não há dado público por plataforma: confirmar com a empresa.", "Order of magnitude: payouts to sellers in China for sales to consumers in Brazil. No public figure per platform: confirm with the company.", "数量级估算：平台就巴西消费者订单向中国卖家的结算。各平台无公开数据，需向企业确认。"];
const PLAT_CAV: L3 = ["Plataforma, não importadora: o fluxo é o repasse aos vendedores. Grandes plataformas já têm parceiros de pagamento; entrar por um país ou categoria.", "A platform, not an importer: the flow is payouts to its sellers. Large platforms already have payment partners; land with one country or category.", "这是平台而非进口商：资金流是对卖家的结算。大型平台已有支付伙伴，宜从单一国家或品类切入。"];
const RC_OPOVO = "https://mais.opovo.com.br/jornal/economia/2023/08/02/shein-e-aliexpress-aderem-ao-remessa-conforme.html";
const RC_MEC = "https://mercadoeconsumo.com.br/22/09/2023/noticias/mercado-livre-e-shopee-aderem-ao-remessa-conforme/";
const rc = (d: string): L3 => ["Certificada no Remessa Conforme da Receita Federal: vende encomendas internacionais a consumidores no Brasil (" + d + ")", "Certified in the Federal Revenue's Remessa Conforme: sells international parcels to consumers in Brazil (" + d + ")", "已获巴西联邦税务局 Remessa Conforme 认证：向巴西消费者销售跨境包裹（" + d + "）"];
// ========== PROSPECTS ==========
export type SectorK = "auto" | "solar" | "electronics" | "tools" | "appliances" | "moto" | "lighting" | "home" | "textiles" | "trading" | "platform" | "mining" | "agri" | "food" | "crops" | "other";
export const SECTORS: { k: SectorK; l: L3; color: string }[] = [
  { k: "solar", l: ["Solar", "Solar", "光伏"], color: "var(--s3)" },
  { k: "auto", l: ["Autopeças", "Auto parts", "汽车零部件"], color: "var(--s1)" },
  { k: "moto", l: ["Motos", "Motorcycles", "摩托车"], color: "var(--s2)" },
  { k: "electronics", l: ["Eletrônicos", "Electronics", "电子"], color: "var(--s7)" },
  { k: "appliances", l: ["Eletrodomésticos", "Appliances", "家电"], color: "var(--s5)" },
  { k: "tools", l: ["Ferramentas", "Tools and hardware", "工具五金"], color: "var(--s4)" },
  { k: "lighting", l: ["Iluminação", "Lighting", "照明"], color: "var(--s6)" },
  { k: "home", l: ["Casa", "Home goods", "家居用品"], color: "var(--s8)" },
  { k: "textiles", l: ["Têxteis", "Textiles", "纺织"], color: "var(--s8)" },
  { k: "trading", l: ["Tradings (canal)", "Trading cos. (channel)", "贸易公司（渠道）"], color: "var(--ink2)" },
  { k: "platform", l: ["Plataformas e marketplaces", "Platforms and marketplaces", "平台与电商市场"], color: "var(--s6)" },
  { k: "mining", l: ["Minérios e rochas", "Ores and stone", "矿产与石材"], color: "var(--q4)" },
  { k: "agri", l: ["Insumos agrícolas", "Farm inputs", "农业投入品"], color: "var(--info-fill)" },
  { k: "food", l: ["Alimentos e perecíveis", "Food and perishables", "食品与生鲜"], color: "var(--ok-fill)" },
  { k: "crops", l: ["Grãos e café", "Grains and coffee", "粮食与咖啡"], color: "var(--warn-fill)" },
  { k: "other", l: ["Outros", "Other", "其他"], color: "var(--ink3)" },
];
export const sectorBy = (k: string) => SECTORS.find((x) => x.k === k) || SECTORS[SECTORS.length - 1];
export type TierK = "core" | "strategic" | "channel" | "platform";
export const TIERS: Record<TierK, L3> = { core: ["ICP central", "Core ICP", "核心 ICP"], strategic: ["Conta estratégica", "Strategic account", "战略客户"], channel: ["Parceiro de canal", "Channel partner", "渠道伙伴"], platform: ["Plataforma de marketplace", "Marketplace platform", "电商平台"] };
/** How each tier makes money. `mult` scales the share of the payment volume we expect to win; `take` scales our rate (platforms buy at wholesale prices). */
export const TIER_INFO: Record<TierK, { mult: number; take?: number; role: L3 }> = {
  core: { mult: 1, role: ["Receita principal: ciclo curto, decide o diretor financeiro, paga todo mês", "Main revenue: short cycle, the CFO decides, pays every month", "主要收入：周期短，财务总监决策，每月付款"] },
  strategic: { mult: 0.4, role: ["Ticket alto e ciclo longo: entrar por um corredor (CNY) e crescer", "Big ticket, long cycle: land with one corridor (CNY) and expand", "大单、周期长：先从一个通道（CNY）切入再扩展"] },
  channel: { mult: 0.6, role: ["Traz muitos importadores de uma vez; receita dividida com o parceiro", "Brings many importers at once; revenue shared with the partner", "一次带来众多进口商；与伙伴分成"] },
  platform: { mult: 0.2, take: 0.45, role: ["Repasse a vendedores chineses em grande volume, a preço de atacado (o mercado cobra até ~0,3%) e com ciclo longo", "Payouts to Chinese sellers at large volume, at wholesale prices (the market charges up to ~0.3%) and a long sales cycle", "向中国卖家大额回款，批发价（市场收费最高约 0.3%），周期长"] },
};
export type Conf = "high" | "med" | "low";
export const CONF: Record<Conf, L3> = { high: ["alta", "high", "高"], med: ["média", "medium", "中"], low: ["baixa", "low", "低"] };
/** `d` = year-month the fact was published, when the source shows it. */
export interface Signal { t: L3 | string; src: string; url: string; d?: string }
export interface Prospect {
  id: string; name: string; sector: SectorK; city: string; uf: string; tier: TierK;
  buys: L3 | string; signals: Signal[]; f: Record<FactorK, number>; caveat?: L3; ai?: { at: number; why: string };
  /** Estimated payments to China, US$ millions a year (low, high). An estimate, not a reported figure. */
  vol?: [number, number]; basis?: L3 | string; conf?: Conf;
  /** "exp" = an exporter: the volume is what it receives from China, not what it pays. */
  flow?: "exp";
}
export const isExp = (p: Prospect) => p.flow === "exp";
type F6 = [number, number, number, number, number, number];
const P = (id: string, name: string, sector: SectorK, city: string, uf: string, tier: TierK, buys: L3, f: F6, vol: [number, number], conf: Conf, basis: L3, signals: Signal[], caveat?: L3): Prospect =>
  ({ id, name, sector, city, uf, tier, buys, signals, caveat, vol, conf, basis, f: { china: f[0], freq: f[1], size: f[2], sector: f[3], geo: f[4], urgency: f[5] } });
const AD = "AutoData", CS = "Canal Solar", TB = "Tecnoblog";
const BIG: L3 = ["Empresa grande: provavelmente já tem mesa de câmbio; entrar pelo corredor CNY ou por fornecedores menores.", "Large company: probably already has an FX desk; land with the CNY corridor or smaller suppliers.", "大型企业，可能已有外汇团队；可从 CNY 通道或小供应商切入。"];
const SIZE_EST: L3 = ["Estimativa por porte: sem volume público", "Estimate by size: no public volume", "按规模估算：无公开数据"];
const W = (mw: string): L3 => [mw + " × US$ 0,08-0,11 por watt (preço do módulo na China)", mw + " × US$0.08-0.11 per watt (module price in China)", mw + " × 每瓦 0.08-0.11 美元（中国组件价格）"];
export const BASE: Prospect[] = [
  // ---------- Solar ----------
  P("mtr", "MTR Solar", "solar", "Barueri", "SP", "strategic", ["Módulos HJT e baterias da Risen Energy", "Risen Energy HJT modules and batteries", "东方日升 HJT 组件与储能电池"], [25, 14, 12, 15, 8, 9], [80, 110], "med", W("1 GW em 12 meses"), [
    { t: ["Contrato de 1 GW em módulos HJT da Risen em 12 meses: cerca de 2 mil contêineres da China", "1 GW contract for Risen HJT modules over 12 months: about 2,000 containers from China", "12 个月内采购东方日升 1 GW HJT 组件：约 2000 个集装箱"], src: CS + " (06/2024)", url: "https://canalsolar.com.br/mrt-risen-acordo-modulos-fotovoltaicos/", d: "2024-06" },
    { t: ["Novo acordo com a Risen para 1 GWh em baterias (BESS)", "New deal with Risen for 1 GWh of battery storage (BESS)", "与东方日升签署 1 GWh 储能（BESS）协议"], src: "ESS News (02/2025)", url: "https://www.ess-news.com/2025/02/06/risen-energy-and-brazils-mtr-solar-group-sign-a-1gw-agreement-for-energy-storage-solutions/", d: "2025-02" },
  ], BIG),
  P("vertys", "Vertys Energy Group", "solar", "", "BR", "core", ["Módulos TOPCon Seraphim; microinversores Tsuness", "Seraphim TOPCon modules; Tsuness microinverters", "Seraphim TOPCon 组件；Tsuness 微型逆变器"], [24, 14, 18, 15, 5, 7], [12, 30], "med", W("300 MW em 1 a 2 anos"), [
    { t: ["Vai importar e distribuir 300 MW de módulos da Seraphim no Brasil", "Will import and distribute 300 MW of Seraphim modules in Brazil", "将在巴西进口并分销 300 MW Seraphim 组件"], src: "PV Tech (08/2024)", url: "https://www.pv-tech.org/industry-updates/seraphim-secures-module-distribution-agreement-with-brazils-vertys-energy-group/", d: "2024-08" },
    { t: ["Renovou a parceria com a chinesa Tsuness (microinversores)", "Renewed its partnership with China's Tsuness (microinverters)", "与中国 Tsuness（微型逆变器）续约合作"], src: CS, url: "https://canalsolar.com.br/en/Tsuness-renews-partnership-with-Vertys-to-strengthen-presence-in-the-Brazilian-PV-market/", d: "2024-02" },
  ]),
  P("belenergy", "BelEnergy (Grupo Belenus)", "solar", "Vinhedo", "SP", "strategic", ["Módulos e inversores chineses; em 2026, parcerias com Sungrow, Sofar, Hyxi e Fox ESS", "Chinese modules and inverters; 2026 partnerships with Sungrow, Sofar, Hyxi and Fox ESS", "中国组件与逆变器；2026 年与阳光电源、首航、Hyxi、Fox ESS 合作"], [24, 15, 14, 15, 8, 8], [40, 90], "low", W("~800 MW vendidos em 2022"), [
    { t: ["Fechou parceria com a Sungrow para solar e baterias (BESS); já trabalha com Sofar, Hyxi e Fox ESS; CDs em Vinhedo, Itupeva e Goiânia", "Partnered with Sungrow for solar and battery storage (BESS); already works with Sofar, Hyxi and Fox ESS; DCs in Vinhedo, Itupeva and Goiânia", "与阳光电源签署光伏与储能（BESS）合作；已与首航、Hyxi、Fox ESS 合作；配送中心位于维涅杜、伊图佩瓦和戈亚尼亚"], src: "Cenário Energia (03/2026)", url: "https://cenarioenergia.com.br/2026/03/17/sungrow-belenergy-parceria-solar-armazenamento-bess-brasil/", d: "2026-03" },
    { t: ["Importadora e distribuidora de equipamentos fotovoltaicos desde 2019", "Importer and distributor of PV equipment since 2019", "2019 年起从事光伏设备进口与分销"], src: CS, url: "https://canalsolar.com.br/distribuidora/belenergy/" },
  ], ["Porte grande (cerca de 800 MW em 2022): ciclo de venda mais longo; marcas de módulos não confirmadas na fonte.", "Large (about 800 MW in 2022): longer sales cycle; module brands not confirmed by the source.", "规模较大（2022 年约 800 MW）：销售周期较长；组件品牌未经来源证实。"]),
  P("phb", "PHB Solar", "solar", "Barueri", "SP", "core", ["Módulos DMEGC; soluções Huawei", "DMEGC modules; Huawei solutions", "横店东磁组件；华为方案"], [23, 15, 17, 15, 8, 7], [10, 40], "low", SIZE_EST, [
    { t: ["Renovou com a DMEGC o fornecimento de módulos para 2026, 3º ano seguido; CD em Alphaville (Barueri)", "Renewed its module supply deal with DMEGC for 2026, the 3rd year running; DC in Alphaville (Barueri)", "与横店东磁续签 2026 年组件供应，连续第三年；配送中心位于巴鲁埃里 Alphaville"], src: CS + " (12/2025)", url: "https://canalsolar.com.br/dmegc-fornecera-modulos-phb/", d: "2025-12" },
  ]),
  P("aldo", "Aldo Solar", "solar", "Maringá", "PR", "strategic", ["Módulos Trina e Phono Solar; inversores Deye", "Trina and Phono Solar modules; Deye inverters", "天合、Phono Solar 组件；德业逆变器"], [23, 16, 14, 15, 7, 6], [15, 50], "low", SIZE_EST, [
    { t: ["Controlada 100% pela Brookfield desde 2021; faturou R$ 1,6 bi em 2020", "Wholly owned by Brookfield since 2021; R$1.6bn revenue in 2020", "2021 年起由 Brookfield 全资控股；2020 年营收 16 亿雷亚尔"], src: "Brazil Journal", url: "https://braziljournal.com/brookfield-compra-aldo-solar-gigante-dos-geradores-solares" },
    { t: ["Distribuidora fundada em 1982, com acordos com Trina Solar e Phono Solar (Sumec)", "Distributor founded in 1982, with deals with Trina Solar and Phono Solar (Sumec)", "成立于 1982 年的分销商，与天合光能、Phono Solar（苏美达）合作"], src: CS, url: "https://canalsolar.com.br/distribuidora/aldo-solar/" },
    { t: ["Parceria com a Deye para microinversores (MLPE) no Brasil", "Partnership with Deye on microinverters (MLPE) in Brazil", "与德业合作推广微型逆变器（MLPE）"], src: CS, url: "https://canalsolar.com.br/en/aldo-and-deye-form-partnership-to-promote-mlpe-market-in-brazil/" },
  ], ["Dono é fundo global (Brookfield): tesouraria profissional e ciclo de compra longo.", "Owned by a global fund (Brookfield): professional treasury and a long buying cycle.", "由全球基金 Brookfield 持有：专业资金团队，采购周期长。"]),
  P("solmais", "Solmais", "solar", "", "BR", "core", ["Módulos ZNShine com grafeno", "ZNShine graphene modules", "中能石墨烯组件"], [22, 13, 15, 15, 6, 9], [3, 15], "low", SIZE_EST, [
    { t: ["Parceria com a ZNShine para ampliar a distribuição de módulos; CDs no Sul e no Nordeste", "Partnership with ZNShine to widen module distribution; DCs in the South and Northeast", "与中能合作扩大组件分销；在南部和东北部设有配送中心"], src: CS + " (07/2026)", url: "https://canalsolar.com.br/znshine-parceria-solmais-ampliar-distribuicao-modulos/", d: "2026-07" },
  ]),
  P("fortlev", "Fortlev Solar", "solar", "", "ES", "core", ["Inversores Fox ESS", "Fox ESS inverters", "Fox ESS 逆变器"], [20, 12, 12, 15, 10, 7], [3, 15], "low", SIZE_EST, [
    { t: ["Parceria de 2024 com a Fox ESS para fornecer inversores importados", "2024 partnership with Fox ESS to supply imported inverters", "2024 年与 Fox ESS 合作供应进口逆变器"], src: CS, url: "https://canalsolar.com.br/en/fox-ess-e-fortlev-anunciam-parceria-para-fornecimento-de-inversores", d: "2024" },
  ]),
  P("fotus", "Fotus Distribuidora Solar", "solar", "Vila Velha", "ES", "strategic", ["Kits fotovoltaicos com módulos e inversores importados", "PV kits with imported modules and inverters", "以进口组件和逆变器组成的光伏套件"], [25, 16, 10, 15, 10, 8], [70, 120], "low", ["Espera faturar mais de R$ 1 bi; fatia paga à China estimada", "Expects more than R$1bn revenue; share paid to China estimated", "预计营收逾 10 亿雷亚尔；对华付款比例为估算"], [
    { t: ["Distribuidora capixaba espera faturar mais de R$ 1 bi", "Espírito Santo distributor expects more than R$1bn revenue", "圣埃斯皮里图分销商预计营收逾 10 亿雷亚尔"], src: "A Gazeta (05/2024)", url: "https://www.agazeta.com.br/colunas/abdo-filho/fotus-distribuidora-capixaba-de-placas-solares-espera-faturar-mais-de-r-1-bi-0524", d: "2024-05" },
    { t: ["Abriu novos centros de distribuição em São Paulo e na Bahia", "Opened new distribution centres in São Paulo and Bahia", "在圣保罗和巴伊亚新开配送中心"], src: "Cenário Energia (11/2025)", url: "https://cenarioenergia.com.br/2025/11/19/fotus-amplia-presenca-nacional-com-novos-centros-de-distribuicao-em-sao-paulo-e-bahia/", d: "2025-11" },
  ], BIG),
  P("adias", "Adias Sol.Ar", "solar", "São Paulo", "SP", "core", ["Módulos Ronma e equipamentos solares importados", "Ronma modules and imported solar equipment", "Ronma 组件与进口光伏设备"], [22, 14, 14, 15, 8, 9], [40, 110], "low", W("Contrato de 600 MW com a Ronma"), [
    { t: ["Mira faturar R$ 1 bi; contrato de 600 MW com a chinesa Ronma e serviços financeiros para instaladores", "Aims for R$1bn revenue; 600 MW contract with China's Ronma and financial services for installers", "目标营收 10 亿雷亚尔；与中国 Ronma 签署 600 MW 合同，并为安装商提供金融服务"], src: "Brazil Economy (05/2025)", url: "https://brazileconomy.com.br/empresas/2025/05/adias-sol-ar-mira-faturamento-de-r-1-bilhao-servicos-financeiros-e-parceria-global/", d: "2025-05" },
  ]),
  P("odex", "Odex (Grupo Oderço)", "solar", "Maringá", "PR", "core", ["Inversores Chint Power e módulos ZNShine", "Chint Power inverters and ZNShine modules", "正泰电源逆变器与中能组件"], [23, 15, 15, 15, 5, 6], [10, 40], "low", SIZE_EST, [
    { t: ["Uma das duas parcerias de distribuição fechadas pela Chint Power no Brasil", "One of two distribution partnerships Chint Power signed in Brazil", "正泰电源在巴西签署的两项分销合作之一"], src: CS + " (05/2024)", url: "https://canalsolar.com.br/chint-power-fecha-duas-parcerias", d: "2024-05" },
    { t: ["Amplia a distribuição de painéis com grafeno da ZNShine", "Widens distribution of ZNShine graphene panels", "扩大中能石墨烯组件分销"], src: CS + " (05/2023)", url: "https://canalsolar.com.br/odex-amplia-distribuicao-de-paineis-com-grafeno-da-znshine/", d: "2023-05" },
  ]),
  // ---------- Motorcycles ----------
  P("avelloz", "Avelloz", "moto", "Paulista", "PE", "core", ["Motos e peças da Loncin para montagem local", "Loncin motorcycles and parts for local assembly", "隆鑫摩托车及零件（本地组装）"], [25, 17, 17, 13, 9, 10], [15, 23], "med", ["33 mil motos emplacadas em 2025 × peças da China de US$ 450-700 por moto", "33,000 motorcycles registered in 2025 × US$450-700 of Chinese parts per bike", "2025 年上牌 3.3 万辆 × 每辆 450-700 美元中国零件"], [
    { t: ["33.095 motos emplacadas em 2025, 5ª marca mais emplacada do país", "33,095 motorcycles registered in 2025, the country's 5th most-registered brand", "2025 年上牌 33,095 辆，全国上牌量第五"], src: "Motoo (01/2026)", url: "https://www.motoo.com.br/avelloz-fecha-2025-como-5-marca-mais-emplacada-no-brasil-e-anuncia-novos-modelos/", d: "2026-01" },
    { t: ["Fábrica em Manaus começa a operar por volta de dezembro de 2026; peças seguem vindo da China", "Manaus plant starts around December 2026; parts still come from China", "马瑙斯工厂约于 2026 年 12 月投产；零件仍来自中国"], src: AD + " (09/2026)", url: "https://www.autodata.com.br/mobility/2026/09/09/avelloz-inicia-producao-de-motos-em-manaus-e-busca-crescer-20/134954/", d: "2026-09" },
    { t: ["Modelos da chinesa Loncin, montados em Paulista (PE); peças levam 2 a 3 meses da China; fábrica própria em Manaus aprovada", "Models from China's Loncin, assembled in Paulista (PE); parts take 2-3 months from China; own Manaus plant approved", "车型来自中国隆鑫，在保利斯塔（PE）组装；零件从中国运抵需 2-3 个月；马瑙斯自有工厂获批"], src: "Movimento Econômico (07/2026)", url: "https://movimentoeconomico.com.br/montadoras/2026/07/24/avelloz-motos-anuncia-fabrica-em-manaus-mas-mantem-montadora-em-pernambuco/", d: "2026-07" },
  ]),
  P("shineray", "Shineray do Brasil", "moto", "Suape", "PE", "strategic", ["Kits e peças de motos da China para montagem local", "Motorcycle kits and parts from China for local assembly", "来自中国的摩托车套件和零件（本地组装）"], [23, 18, 10, 13, 9, 8], [60, 150], "low", ["Faturamento projetado de R$ 1,9 bi; fatia de kits e peças da China estimada", "Projected R$1.9bn revenue; share of Chinese kits and parts estimated", "预计营收 19 亿雷亚尔；中国套件与零件占比为估算"], [
    { t: ["3ª maior marca de motos do Brasil, projeta faturar R$ 1,9 bi", "Brazil's 3rd-largest motorcycle brand, projecting R$1.9bn revenue", "巴西第三大摩托车品牌，预计营收 19 亿雷亚尔"], src: "Forbes Brasil (11/2026)", url: "https://forbes.com.br/forbes-life/forbes-motors/2026/11/terceira-maior-marca-de-motos-do-brasil-projeta-faturar-r-19-bilhao-e-abre-nova-frente-em-quatro-rodas/", d: "2026-11" },
    { t: ["R$ 300 mi de investimento até 2030; capacidade de Suape vai a 250 mil motos/ano depois da ampliação", "R$300M of investment through 2030; Suape capacity reaches 250,000 motorcycles a year after the expansion", "2030 年前投资 3 亿雷亚尔；扩建后苏阿普工厂产能达每年 25 万辆"], src: "Click Petróleo e Gás", url: "https://clickpetroleoegas.com.br/shineray-acelera-no-brasil-com-r-300-milhoes-ate-2030-fabrica-de-suape-recebe-r-77-milhoes-cresce-para-76-mil-m²-e-eleva-producao-a-250-mil-motos-ano-enquanto-laboratorio-de-emiss-ctl01/" },
  ]),
  P("lev", "Lev", "moto", "Rio de Janeiro", "RJ", "core", ["Motos e bicicletas elétricas importadas", "Imported electric motorcycles and bikes", "进口电动摩托车与自行车"], [22, 14, 16, 13, 4, 9], [6, 15], "low", SIZE_EST, [
    { t: ["Quer dobrar a receita neste ano, com a venda pelo Magalu", "Wants to double revenue this year, helped by sales through Magalu", "计划今年收入翻倍，借助 Magalu 渠道销售"], src: "Brazil Journal (01/2026)", url: "https://braziljournal.com/a-lev-quer-dobrar-a-receita-este-ano-e-isso-passa-pelo-magalu", d: "2026-01" },
  ], ["Fatia da China nas compras não confirmada na fonte.", "China share of purchases not confirmed by the source.", "对华采购占比未经来源证实。"]),
  // ---------- Auto parts and tyres ----------
  P("takao", "Takao", "auto", "São Paulo", "SP", "core", ["Peças de motor para reposição", "Aftermarket engine parts", "售后发动机零部件"], [25, 20, 16, 15, 10, 6], [10, 30], "low", ["~23 mil itens de 43 fornecedores chineses; estimativa por porte", "~23,000 parts from 43 Chinese suppliers; estimate by size", "约 2.3 万种零件、43 家中国供应商；按规模估算"], [
    { t: ["Cerca de 23 mil itens, todos importados de 43 fornecedores na China; projeção de crescer 18% em 2025", "About 23,000 parts, all imported from 43 suppliers in China; projected 18% growth for 2025", "约 2.3 万种零件，全部从中国 43 家供应商进口；预计 2025 年增长 18%"], src: AD + " (05/2025)", url: "https://www.autodata.com.br/revistas/flipbook/421-2025-05/31/", d: "2025-05" },
    { t: ["15 anos de marca; a Goop é a distribuidora exclusiva no Brasil", "15 years as a brand; Goop is its exclusive distributor in Brazil", "品牌创立 15 年；Goop 为其巴西独家分销商"], src: "Mecânica Online (04/2025)", url: "https://mecanicaonline.com.br/2025/04/takao-celebra-15-anos-com-maior-participacao-na-automec-2025-e-aposta-em-interatividade-e-lancamentos/", d: "2025-04" },
  ], ["Confirmar se quem importa e paga é a Takao ou a distribuidora Goop.", "Confirm whether Takao or its distributor Goop imports and pays.", "需确认由 Takao 还是分销商 Goop 进口和付款。"]),
  P("volda", "Volda", "auto", "Serra", "ES", "core", ["Suspensão e transmissão", "Suspension and transmission parts", "悬架与传动零件"], [23, 17, 18, 15, 10, 8], [6, 12], "med", ["~15 contêineres/mês, 85% da China × US$ 40-80 mil por contêiner", "~15 containers a month, 85% from China × US$40-80k per container", "每月约 15 个柜，85% 来自中国 × 每柜 4-8 万美元"], [
    { t: ["~15 contêineres por mês; 85% da China (o resto de Turquia e Tailândia)", "~15 containers a month; 85% from China (the rest from Turkey and Thailand)", "每月约 15 个集装箱；85% 来自中国（其余来自土耳其和泰国）"], src: AD + " (04/2025)", url: "https://www.autodata.com.br/noticias/2025/04/23/volda-ve-oportunidades-no-brasil-com-tarifaco-de-trump/87130/", d: "2025-04" },
    { t: ["Quer dobrar a participação no aftermarket, de 2,5% para 5%", "Aims to double its aftermarket share from 2.5% to 5%", "目标将售后市场份额从 2.5% 翻倍至 5%"], src: AD + " (04/2025)", url: "https://www.autodata.com.br/noticias/2025/04/23/volda-ve-oportunidades-no-brasil-com-tarifaco-de-trump/87130/", d: "2025-04" },
  ]),
  P("luporini", "Luporini", "auto", "", "BR", "core", ["Rolamentos, cubos, cilindros de freio e embreagem (marcas próprias)", "Bearings, hubs, brake and clutch cylinders (own brands)", "轴承、轮毂、制动与离合缸（自有品牌）"], [22, 15, 16, 15, 6, 4], [3, 12], "low", SIZE_EST, [
    { t: ["Importadora desde 1923; 5 mil itens em três marcas próprias (ASH, Worx, Kotra) importados de parceiros na China", "Importer since 1923; 5,000 parts under three own brands (ASH, Worx, Kotra) imported from partners in China", "1923 年起从事进口；三个自有品牌（ASH、Worx、Kotra）共 5000 种零件，从中国伙伴进口"], src: "Oficina Brasil", url: "https://oficinabrasil.com.br/noticia/entrevistas/luporini-distribuidora-completa-100-anos-e-se-mantem-firme-no-mercado-de-autopecas" },
  ]),
  P("xbri", "XBRI Pneus (Sunset)", "auto", "", "BR", "strategic", ["Pneus fabricados na China e na Ásia", "Tyres made in China and elsewhere in Asia", "在中国及亚洲生产的轮胎"], [20, 14, 12, 13, 6, 9], [30, 90], "low", SIZE_EST, [
    { t: ["Marca brasileira com pneus feitos na China, Camboja, Vietnã e Tailândia; contra a alta do imposto de importação de 16% para 35%", "Brazilian brand with tyres made in China, Cambodia, Vietnam and Thailand; opposes raising the import tax from 16% to 35%", "巴西品牌，轮胎产自中国、柬埔寨、越南和泰国；反对进口税从 16% 提至 35%"], src: "Motorshow", url: "https://motorshow.com.br/xbri-quer-produzir-pneus-no-brasil-e-investimento-pode-chegar-a-r-85-bilhoes" },
    { t: ["Fábrica em Ponta Grossa (PR) atrasou e a Linglong saiu da parceria: segue importando da Ásia", "Ponta Grossa (PR) plant delayed and Linglong left the partnership: still importing from Asia", "蓬塔格罗萨（PR）工厂延期，玲珑退出合作：继续从亚洲进口"], src: AD + " (06/2026)", url: "https://www.autodata.com.br/noticias/2026/06/18/fabrica-da-xbri-em-ponta-grossa-atrasa-e-linglong-deixa-a-parceria/106550/", d: "2026-06" },
  ], ["Controladora (Sunset) em Hong Kong: confirmar qual CNPJ importa e paga.", "Parent company (Sunset) in Hong Kong: confirm which CNPJ imports and pays.", "母公司 Sunset 在香港：需确认由哪个 CNPJ 进口和付款。"]),
  P("perfect", "Perfect Automotive", "auto", "Itaquaquecetuba", "SP", "core", ["Peças de reposição importadas", "Imported aftermarket parts", "进口售后零部件"], [20, 17, 17, 15, 8, 9], [5, 20], "low", SIZE_EST, [
    { t: ["Pretende unir fábrica e centro de distribuição em Arujá (SP)", "Plans to bring its plant and distribution centre together in Arujá (SP)", "计划将工厂与配送中心合并至阿鲁雅（SP）"], src: AD + " (04/2025)", url: "https://www.autodata.com.br/noticias/2025/04/25/perfect-automotive-pretende-unificar-fabrica-e-centro-de-distribuicao-em-aruja/87331/", d: "2025-04" },
  ], ["A fonte não separa o que vem da China e da Índia.", "The source does not split China from India.", "来源未区分中国与印度的占比。"]),
  // ---------- Electronics ----------
  P("multi", "Multi (Multilaser)", "electronics", "Extrema", "MG", "strategic", ["Eletrônicos, acessórios e motos elétricas Watts", "Electronics, accessories and Watts e-motorcycles", "电子产品、配件与 Watts 电动摩托"], [22, 18, 8, 13, 6, 5], [50, 150], "low", SIZE_EST, [
    { t: ["Fechou 2025 com lucro e receita de R$ 3,92 bi, após reestruturação; laboratório próprio em Shenzhen certifica fornecedores", "Ended 2025 profitable with R$3.92bn revenue after a restructuring; its own Shenzhen lab certifies suppliers", "2025 年在重组后实现盈利，营收 39.2 亿雷亚尔；深圳自有实验室认证供应商"], src: "Times Brasil (03/2026)", url: "https://timesbrasil.com.br/empresas-e-negocios/grupo-multilaser-encerra-2025-com-lucro-e-crescimento-de-receita-apos-processo-de-reestruturacao/", d: "2026-03" },
    { t: ["Comprou a Watts, de motos elétricas, com fábrica em Manaus", "Bought Watts, an e-motorcycle maker with a plant in Manaus", "收购电动摩托品牌 Watts（马瑙斯设厂）"], src: "Garagem 360", url: "https://garagem360.com.br/?p=158681" },
  ], BIG),
  P("intelbras", "Intelbras", "electronics", "São José", "SC", "strategic", ["Eletrônicos e casa inteligente", "Electronics and smart home", "电子与智能家居"], [20, 16, 6, 13, 10, 2], [80, 200], "low", SIZE_EST, [
    { t: ["Escritório em Shenzhen; produtos de casa inteligente white-label da Tuya", "Office in Shenzhen; white-label smart-home products from Tuya", "设有深圳办公室；智能家居产品由涂鸦贴牌供应"], src: TB, url: "https://tecnoblog.net/noticias/intelbras-abre-filial-na-capital-dos-eletronicos-da-china/" },
  ], ["Faz o próprio hedge de câmbio e é grande: encaixe fraco, entrar só por um corredor específico.", "Hedges its own FX and is large: weak fit, land only with a specific corridor.", "自行对冲汇率且规模大：匹配度弱，仅可从特定通道切入。"]),
  P("positivo", "Positivo Tecnologia", "electronics", "Curitiba", "PR", "strategic", ["Eletrônicos e casa inteligente", "Electronics and smart home", "电子与智能家居"], [14, 12, 6, 13, 8, 3], [60, 150], "low", SIZE_EST, [
    { t: ["Também vende produtos de casa inteligente feitos pela Tuya", "Also sells smart-home products made by Tuya", "同样销售涂鸦生产的智能家居产品"], src: TB, url: "https://tecnoblog.net/noticias/intelbras-abre-filial-na-capital-dos-eletronicos-da-china/" },
    { t: ["Fabrica no Brasil e diversifica negócios; compra componentes, não produto pronto", "Manufactures in Brazil and is diversifying; buys components rather than finished goods", "在巴西生产并多元化经营；采购零部件而非成品"], src: "Times Brasil (03/2025)", url: "https://timesbrasil.com.br/brasil/positivo-tecnologia-amplia-diversificacao-e-cresce-em-um-ano-desafiador/", d: "2025-03" },
  ], BIG),
  P("wdc", "WDC Networks", "electronics", "Ilhéus", "BA", "strategic", ["Equipamentos de rede, telecom e energia solar", "Networking, telecom and solar equipment", "网络、电信与光伏设备"], [24, 18, 8, 13, 9, 8], [80, 200], "low", SIZE_EST, [
    { t: ["Anunciou expansão com início de operações na China", "Announced an expansion that starts operations in China", "宣布扩张，开始在中国运营"], src: "Teletime (08/2025)", url: "https://teletime.com.br/29/08/2025/wdc-anuncia-expansao-com-inicio-de-operacoes-na-china/", d: "2025-08" },
    { t: ["Inaugurou centro de distribuição em Santa Catarina", "Opened a distribution centre in Santa Catarina", "在圣卡塔琳娜开设配送中心"], src: "Teletime (03/2025)", url: "https://teletime.com.br/17/03/2025/wdc-networks-inaugura-centro-de-distribuicao-em-santa-catarina/", d: "2025-03" },
  ], BIG),
  // ---------- Appliances and home ----------
  P("britania", "Britânia (Philco)", "appliances", "Joinville", "SC", "strategic", ["Eletroportáteis, TVs e ar-condicionado", "Small appliances, TVs and air conditioners", "小家电、电视与空调"], [12, 14, 8, 13, 10, 5], [50, 150], "low", SIZE_EST, [
    { t: ["Nova fábrica de 110 mil m² em Joinville até 2028; mais de 4 mil dos 10 mil funcionários estão na cidade", "New 110,000 m² plant in Joinville by 2028; over 4,000 of its 10,000 staff are in the city", "2028 年前在若茵维莱建 11 万平方米新厂；1 万名员工中逾 4000 人在当地"], src: "Tribuna PR", url: "https://www.tribunapr.com.br/noticias/parana/nova-fabrica-britania-joinville-empregos-2028/" },
  ], ["No setor eletroeletrônico a China é 45% das importações (ABINEE); a fatia da Britânia não é pública. A Philco cortou 800 vagas em 07/2025.", "China is 45% of the electronics sector's imports (ABINEE); Britânia's own share is not public. Philco cut 800 jobs in 07/2025.", "电子电气行业进口中中国占 45%（ABINEE）；Britânia 自身比例未公开。Philco 于 2025 年 7 月裁员 800 人。"]),
  P("mondial", "Mondial", "appliances", "Conceição do Jacuípe", "BA", "core", ["Eletroportáteis", "Small appliances", "小家电"], [10, 10, 10, 13, 5, 3], [20, 60], "low", SIZE_EST, [
    { t: ["Parte dos itens é feita na China; a empresa vem nacionalizando parte da produção", "Some items are made in China; the company has been moving part of production to Brazil", "部分产品在中国生产；公司正将部分生产转回巴西"], src: "DGABC (2020)", url: "https://www.dgabc.com.br/Noticia/3406548/mondial-investe-na-fabricacao-no-pais", d: "2020" },
    { t: ["Grupo dono da Mondial e da Aiwa vai investir R$ 707 mi em fábrica de fornos em Cruz das Almas (BA), trocando importação por produção local", "The group behind Mondial and Aiwa will invest R$707M in an oven plant in Cruz das Almas (BA), replacing imports with local production", "Mondial 与 Aiwa 所属集团将投资 7.07 亿雷亚尔在克鲁斯达斯阿尔马斯（BA）建烤箱厂，以本地生产替代进口"], src: "Mercado & Consumo (08/2025)", url: "https://mercadoeconsumo.com.br/10/08/2025/economia/grupo-dono-da-mondial-e-aiwa-pretende-investir-r-707-milhoes-em-nova-fabrica-na-bahia/", d: "2025-08" },
  ], ["Está trocando importação por fábrica própria: compras da China tendem a cair.", "Replacing imports with its own plants: China purchases likely to fall.", "正以自建工厂替代进口：对华采购可能下降。"]),
  P("lojasmel", "Lojasmel", "home", "São Paulo", "SP", "core", ["Utilidades e casa, marcas próprias", "Housewares and home, own brands", "家居用品（自有品牌）"], [12, 15, 13, 12, 7, 8], [5, 20], "low", SIZE_EST, [
    { t: ["Cerca de 90% dos produtos de marca própria vêm da China", "About 90% of its own-brand products come from China", "约 90% 的自有品牌产品来自中国"], src: "Central do Varejo (2023)", url: "https://centraldovarejo.com.br/lojasmel-cresce-com-aposta-em-marca-propria-de-produtos-da-china", d: "2023" },
    { t: ["Mais de 2 mil itens de marca própria; projeta crescer forte", "More than 2,000 own-brand items; projects strong growth", "自有品牌逾 2000 种；预计强劲增长"], src: "Mercado & Consumo (02/2025)", url: "https://mercadoeconsumo.com.br/14/02/2025/noticias-varejo/lojasmel-investe-em-marcas-proprias-projetando-crescimento-para-2025/", d: "2025-02" },
    { t: ["Abriu a primeira megaloja de rua, em São Paulo", "Opened its first street megastore, in São Paulo", "在圣保罗开设首家街边大型门店"], src: "Mercado & Consumo (10/2026)", url: "https://mercadoeconsumo.com.br/02/10/2026/noticias-varejo/lojasmel-inaugura-primeira-megaloja-de-rua-em-bairro-de-sao-paulo/", d: "2026-10" },
    { t: ["Plano de chegar a 100 lojas até 2030", "Plans to reach 100 stores by 2030", "计划 2030 年前达到 100 家门店"], src: "Times Brasil", url: "https://timesbrasil.com.br/brasil/lojas-mel-acelera-plano-de-expansao-em-shopping-center-e-projeta-chegar-a-100-unidades-ate-2030/" },
  ], ["Marca própria é cerca de 10% das vendas: a fatia que vem da China é menor do que parece.", "Own brands are about 10% of sales: the China share is smaller than it looks.", "自有品牌约占销售额 10%：来自中国的比例低于表面。"]),
  // ---------- Tools and lighting ----------
  P("worker", "Worker Ferramentas", "tools", "Curitiba", "PR", "core", ["Ferramentas elétricas e manuais", "Power and hand tools", "电动与手动工具"], [25, 15, 17, 14, 8, 4], [5, 20], "low", SIZE_EST, [
    { t: ["Manuais dos produtos: \"Fabricado na China, importado e distribuído por\" a empresa, em Curitiba (PR)", "Product manuals: \"Made in China, imported and distributed by\" the company, in Curitiba (PR)", "产品手册：\"中国制造，由\"位于库里蒂巴（PR）的该公司\"进口并分销\""], src: "Manual Worker (importadora: FNCL)", url: "https://loja.ferramentaskennedy.com.br/manual-furadeira-parafusadeira-280w-worker-127v.pdf/manual" },
  ]),
  P("toyama", "Toyama do Brasil", "tools", "Curitiba", "PR", "core", ["Motores, geradores e motobombas", "Engines, generators and water pumps", "发动机、发电机与水泵"], [25, 15, 17, 13, 8, 5], [10, 30], "low", SIZE_EST, [
    { t: ["Pioneira na importação de motores e geradores a combustão desde 1999", "A pioneer in importing combustion engines and generators since 1999", "自 1999 年起率先进口内燃发动机和发电机"], src: "Toyama", url: "https://toyama.com.br//boletins/Apresentacao-Institucional_2024.pdf" },
    { t: ["Base comercial: 87,75% das operações de importação são com a China (não verificado)", "Trade database: 87.75% of its import transactions are with China (unverified)", "贸易数据库：87.75% 的进口交易来自中国（未核实）"], src: "52wmb", url: "https://en.52wmb.com/company/c674729" },
  ]),
  P("ovd", "Grupo OVD (Vonder)", "tools", "Curitiba", "PR", "core", ["Ferramentas e ferragens (VONDER, DWT, NOVE54)", "Tools and hardware (VONDER, DWT, NOVE54)", "工具与五金（VONDER、DWT、NOVE54）"], [14, 14, 16, 14, 8, 4], [10, 40], "low", SIZE_EST, [
    { t: ["Grupo com mais de 55 anos (VONDER, Osten Ferragens, Dismatal) e equipe própria de importação", "Group over 55 years old (VONDER, Osten Ferragens, Dismatal) with its own import team", "成立逾 55 年的集团（VONDER、Osten Ferragens、Dismatal），设有进口团队"], src: "Vaga pública (2023)", url: "https://unisantacruz.edu.br/wp-content/uploads/2023/11/Vagas-Grupo-OVD-II.pdf" },
  ], ["Participação da China nas compras não confirmada.", "China share of purchases not confirmed.", "对华采购占比未经证实。"]),
  P("taschibra", "Taschibra", "lighting", "Indaial", "SC", "core", ["Lâmpadas e luminárias LED", "LED lamps and fittings", "LED 灯具"], [18, 14, 17, 13, 10, 4], [10, 25], "low", SIZE_EST, [
    { t: ["Cerca de 400 funcionários em Indaial (SC); revende produtos chineses e fabrica LED", "About 400 staff in Indaial (SC); resells Chinese products and makes LED lighting", "在因达亚尔（SC）约 400 名员工；转售中国产品并生产 LED"], src: "Wikipedia", url: "https://en.wikipedia.org/wiki/Taschibra" },
  ]),
  P("blumenau", "Blumenau Iluminação", "lighting", "Blumenau", "SC", "core", ["Luminárias e lâmpadas, parte importada", "Light fittings and lamps, partly imported", "灯具与灯泡（部分进口）"], [22, 18, 18, 15, 10, 7], [15, 35], "low", ["Faturamento de R$ 400 mi; fatia importada estimada", "R$400M revenue; imported share estimated", "营收 4 亿雷亚尔；进口比例为估算"], [
    { t: ["Alcança R$ 400 mi de faturamento; a terceira geração busca marca própria", "Reaches R$400M revenue; the third generation seeks its own brand", "营收达 4 亿雷亚尔；第三代推动自有品牌"], src: "Exame (03/2026)", url: "https://exame.com/negocios/blumenau-iluminacao-alcanca-r-400-mi-e-terceira-geracao-busca-luz-propria/", d: "2026-03" },
    { t: ["Bate R$ 400 mi de receita e já investe mais em 2026", "Hits R$400M revenue and is investing more in 2026", "收入达 4 亿雷亚尔，2026 年加大投资"], src: "NSC Total (03/2026)", url: "https://www.nsctotal.com.br/colunistas/pedro-machado/empresa-de-luminarias-de-sc-bate-r-400-milhoes-de-receita-e-ja-investe-mais-em-2026", d: "2026-03" },
  ], ["A fonte dá a fatia importada, não a fatia só da China.", "The source gives the imported share, not the China-only share.", "来源给出的是进口比例，而非仅来自中国的比例。"]),
  P("ourolux", "Ourolux Solar", "lighting", "", "BR", "core", ["Microinversores Tsuness; linha solar", "Tsuness microinverters; solar line", "Tsuness 微型逆变器；光伏产品线"], [20, 15, 15, 15, 6, 6], [5, 20], "low", SIZE_EST, [
    { t: ["Parceria com a chinesa Tsuness para distribuir microinversores", "Partnership with China's Tsuness to distribute microinverters", "与中国 Tsuness 合作分销微型逆变器"], src: CS + " (07/2025)", url: "https://canalsolar.com.br/tsuness-e-ourolux-solar-firmam-parceria-para-distribuicao-de-microinversores/", d: "2025-07" },
  ], ["A entrada mais fraca da lista: só uma fonte, sem volume.", "The weakest entry on the list: one source, no volume.", "名单中最弱的一项：仅一个来源，无数据。"]),
  // ---------- Channel partners ----------
  P("sertrading", "Sertrading", "trading", "São Paulo", "SP", "channel", ["Importação por conta e ordem para clientes", "Imports on behalf of clients", "为客户代理进口"], [14, 18, 12, 10, 10, 6], [50, 200], "low", ["Volume de importação dos clientes que opera (estimativa)", "Import volume of the clients it serves (estimate)", "其服务客户的进口量（估算）"], [
    { t: ["Opera importações por conta e ordem e por encomenda", "Runs imports on behalf of and to order for clients", "提供代理进口与订单进口服务"], src: "Sertrading", url: "https://www.sertrading.com/en/services-and-solutions/operation-models" },
    { t: ["Matriz em São Paulo e escritório em Itajaí (SC)", "Head office in São Paulo and an office in Itajaí (SC)", "总部在圣保罗，在伊塔雅伊（SC）设有办公室"], src: "Monitor CNPJ", url: "https://monitorcnpj.com.br/cnpj/04780793000160/" },
    { t: ["O BTG Pactual comprou 100% da Sertrading", "BTG Pactual bought 100% of Sertrading", "BTG Pactual 收购 Sertrading 全部股权"], src: "Monitor Mercantil", url: "https://monitormercantil.com.br/btg-pactual-compra-100-da-sertrading/" },
  ], ["Fluxo com a China não comprovado; é forte em importação de aeronaves executivas. Agora é do BTG Pactual, um banco: tende a usar o câmbio do próprio grupo.", "China flows not proven; strong in executive-aircraft imports. Now owned by BTG Pactual, a bank: it will tend to use the group's own FX.", "对华业务未经证实；以公务机进口见长。现归 BTG Pactual（银行）所有，可能使用集团自有外汇。"]),
  P("comexport", "Comexport", "trading", "", "BR", "channel", ["Importação por conta e ordem", "Imports on behalf of clients", "代理进口"], [18, 20, 12, 10, 8, 5], [100, 300], "low", ["Volume de importação dos clientes que opera (estimativa)", "Import volume of the clients it serves (estimate)", "其服务客户的进口量（估算）"], [
    { t: ["Trading fundada em 1973, entre as maiores do país em importação por conta e ordem", "Trading company founded in 1973, among the largest in imports on behalf of clients", "成立于 1973 年的贸易公司，代理进口规模居前"], src: "To Exceed", url: "https://toexceed.com.br/blog/?p=29689" },
    { t: ["Mais de US$ 1 bi em operações por ano, sobretudo com a China; comprou contêineres próprios", "Over US$1bn of flows a year, mainly with China; bought its own containers", "年业务量逾 10 亿美元，主要与中国往来；购置自有集装箱"], src: "Mundo Logística (10/2022)", url: "https://mundologistica.com.br/noticias/comexport-adquire-conteineres-para-facilitar-operacoes-de-comercio-exterior", d: "2022-10" },
  ]),
  P("columbia", "Columbia Trading", "trading", "Itajaí", "SC", "channel", ["Importação por conta e ordem", "Imports on behalf of clients", "代理进口"], [10, 16, 12, 10, 9, 4], [30, 120], "low", ["Volume de importação dos clientes que opera (estimativa)", "Import volume of the clients it serves (estimate)", "其服务客户的进口量（估算）"], [
    { t: ["Trading listada entre as grandes de importação por conta e ordem", "Listed among the large providers of imports on behalf of clients", "代理进口大型贸易公司之一"], src: "To Exceed", url: "https://toexceed.com.br/blog/?p=29689" },
  ], ["Sem evidência pública de fluxo com a China: encaixe fraco. Endereços públicos divergem (Itajaí/SC e Barueri/SP).", "No public evidence of China flows: weak fit. Public addresses differ (Itajaí/SC and Barueri/SP).", "无公开对华业务证据：匹配度弱。公开地址不一致（伊塔雅伊/SC 与巴鲁埃里/SP）。"]),
  P("shopee", "Shopee (vendedores internacionais)", "platform", "São Paulo", "SP", "platform", ["Repasse a vendedores cross-border, sobretudo da China", "Payouts to cross-border sellers, mostly from China", "向跨境卖家回款，主要来自中国"], [18, 20, 6, 10, 6, 8], [700, 1500], "low", ["~13% de mais de R$ 70 bi em vendas vêm de vendedores de fora (estimativa a partir de BTG/Neotrust e da própria Shopee)", "~13% of over R$70bn in sales come from overseas sellers (estimate from BTG/Neotrust and Shopee itself)", "逾 700 亿雷亚尔销售额中约 13% 来自境外卖家（据 BTG/Neotrust 与 Shopee 估算）"], [
    { t: ["Vendas de mais de R$ 70 bi no Brasil em 2025 (BTG/Neotrust)", "Over R$70bn in sales in Brazil in 2025 (BTG/Neotrust)", "2025 年在巴西销售额逾 700 亿雷亚尔（BTG/Neotrust）"], src: "Capital Financeiro (01/2026)", url: "https://capitalfinanceiro.com.br/shopee-fatura-70-bilhoes-shein-15-bilhoes-brasil-2025/", d: "2026-01" },
    { t: ["87% das vendas vinham de vendedores brasileiros; o resto é cross-border", "87% of sales came from Brazilian sellers; the rest is cross-border", "87% 的销售来自巴西卖家，其余为跨境"], src: "O Hoje (04/2022)", url: "https://ohoje.com/2022/04/12/com-87-dos-produtos-vendidos-vindos-do-brasil-e-2-milhoes-de-vendedores-no-pais-shopee-se-define-como-brasileira/", d: "2022-04" },
    { t: rc("09/2023"), src: "Mercado & Consumo", url: RC_MEC, d: "2023-09" },
  ], ["Plataforma: hoje os vendedores chineses recebem por provedores como PingPong, Payoneer ou XTransfer, a até ~0,3–0,4% por repasse. Precisamos de preço de atacado e das licenças. O volume é estimativa.", "Platform: Chinese sellers are paid today by providers such as PingPong, Payoneer or XTransfer, at up to ~0.3–0.4% per payout. We need wholesale pricing and the licences. Volume is an estimate.", "平台：中国卖家目前通过 PingPong、Payoneer 或 XTransfer 等收款，每笔最高约 0.3–0.4%。我们需要批发价与牌照。交易量为估算。"]),
  P("tiktokshop", "TikTok Shop", "platform", "São Paulo", "SP", "platform", ["Repasse a vendedores, muitos com origem ou fornecedores na China", "Payouts to sellers, many Chinese-owned or sourcing from China", "向卖家回款，许多卖家为中资或从中国采购"], [16, 18, 8, 10, 6, 9], [50, 300], "low", ["Pelo menos US$ 1 mi por dia em vendas em 2025; a parte que vai à China é estimativa nossa", "At least US$1M a day in sales in 2025; the part that goes to China is our estimate", "2025 年日销售额至少 100 万美元；流向中国的部分为我们的估算"], [
    { t: ["Vende pelo menos US$ 1 mi por dia no Brasil (BTG/Neotrust)", "Sells at least US$1M a day in Brazil (BTG/Neotrust)", "在巴西日销售额至少 100 万美元（BTG/Neotrust）"], src: "Capital Financeiro (01/2026)", url: "https://capitalfinanceiro.com.br/shopee-fatura-70-bilhoes-shein-15-bilhoes-brasil-2025/", d: "2026-01" },
    { t: ["Lançado no Brasil em 05/2025; pode movimentar R$ 39 bi até 2028 (Santander)", "Launched in Brazil in 05/2025; could reach R$39bn by 2028 (Santander)", "2025 年 5 月在巴西上线；到 2028 年或达 390 亿雷亚尔（桑坦德）"], src: "Mundo Logística (05/2025)", url: "https://mundologistica.com.br/noticias/tiktok-shop-pode-movimentar-39-bilhoes-no-brasil-ate-2028", d: "2025-05" },
    { t: ["Vendedores precisam de CNPJ; repasse em 7 dias", "Sellers need a Brazilian CNPJ; payouts in 7 days", "卖家需巴西 CNPJ；7 天结算"], src: "XTransfer (09/2026)", url: "https://www.xtransfer.com/blog/latam-marketplace-payouts?lng=pt_BR", d: "2026-09" },
  ], ["Plataforma: hoje os vendedores chineses recebem por provedores como PingPong, Payoneer ou XTransfer, a até ~0,3–0,4% por repasse. Precisamos de preço de atacado e das licenças. O volume é estimativa.", "Platform: Chinese sellers are paid today by providers such as PingPong, Payoneer or XTransfer, at up to ~0.3–0.4% per payout. We need wholesale pricing and the licences. Volume is an estimate.", "平台：中国卖家目前通过 PingPong、Payoneer 或 XTransfer 等收款，每笔最高约 0.3–0.4%。我们需要批发价与牌照。交易量为估算。"]),
  P("meli-cbt", "Mercado Livre (vendedores internacionais)", "platform", "Osasco", "SP", "platform", ["Repasse a vendedores cross-border; China e Hong Kong lideram", "Payouts to cross-border sellers; China and Hong Kong lead", "向跨境卖家回款；中国内地与香港领先"], [20, 20, 4, 10, 6, 6], [200, 800], "low", ["China e Hong Kong somam 71,9% do GMV cross-border; o total não é público (estimativa)", "China and Hong Kong are 71.9% of cross-border GMV; the total is not public (estimate)", "中国内地与香港占跨境 GMV 的 71.9%；总额未公开（估算）"], [
    { t: ["China e Hong Kong somam 71,9% do GMV cross-border do Mercado Livre no Brasil; EUA subiram de 8,7% para 25,9% (JoomPulse)", "China and Hong Kong are 71.9% of Mercado Livre's cross-border GMV in Brazil; the US rose from 8.7% to 25.9% (JoomPulse)", "中国内地与香港占美客多巴西跨境 GMV 的 71.9%；美国由 8.7% 升至 25.9%（JoomPulse）"], src: "E-Commerce Brasil (09/2026)", url: "https://www.ecommercebrasil.com.br/noticias/eua-ampliam-participacao-no-cross-border-do-mercado-livre", d: "2026-09" },
    { t: rc("09/2023"), src: "Mercado & Consumo", url: RC_MEC, d: "2023-09" },
  ], ["Plataforma: hoje os vendedores chineses recebem por provedores como PingPong, Payoneer ou XTransfer, a até ~0,3–0,4% por repasse. Precisamos de preço de atacado e das licenças. O volume é estimativa.", "Platform: Chinese sellers are paid today by providers such as PingPong, Payoneer or XTransfer, at up to ~0.3–0.4% per payout. We need wholesale pricing and the licences. Volume is an estimate.", "平台：中国卖家目前通过 PingPong、Payoneer 或 XTransfer 等收款，每笔最高约 0.3–0.4%。我们需要批发价与牌照。交易量为估算。"]),
];

const GROUP_CAV: L3 = [PLAT_CAV[0] + " Nossa leitura: Shein e Temu pagam fornecedores pela tesouraria do grupo, então o espaço para nós pode ser pequeno.", PLAT_CAV[1] + " Our reading: Shein and Temu pay suppliers through the group treasury, so the room for us may be small.", PLAT_CAV[2] + "我们的判断：Shein 与 Temu 通过集团资金部向供应商付款，我们的空间可能有限。"];
const PLATFORMS: Prospect[] = [
  P("aliexpress", "AliExpress", "platform", "São Paulo", "SP", "platform", ["Marketplace cross-border: vendedores chineses", "Cross-border marketplace: Chinese sellers", "跨境电商：中国卖家"], [25, 20, 14, 4, 9, 6], [300, 1200], "low", PLAT_BASIS, [
    { t: rc("08/2023"), src: "O Povo", url: RC_OPOVO, d: "2023-08" },
    { t: ["Certificação vale para vendas em pt.aliexpress.com", "The certification covers sales on pt.aliexpress.com", "认证适用于 pt.aliexpress.com 上的销售"], src: "TecMundo", url: "https://www.tecmundo.com.br/mercado/269247-aliexpress-segunda-empresa-aderir-remessa-conforme.htm" },
  ], PLAT_CAV),
  P("shein", "Shein", "platform", "São Paulo", "SP", "platform", ["Moda: fornecedores e vendedores na China", "Fashion: suppliers and sellers in China", "服装：中国供应商与卖家"], [25, 20, 14, 4, 9, 6], [300, 1200], "low", PLAT_BASIS, [
    { t: rc("08/2023"), src: "O Povo", url: RC_OPOVO, d: "2023-08" },
  ], GROUP_CAV),
  P("temu", "Temu", "platform", "São Paulo", "SP", "platform", ["Marketplace cross-border: fabricantes chineses", "Cross-border marketplace: Chinese manufacturers", "跨境电商：中国制造商"], [25, 20, 14, 4, 9, 7], [200, 800], "low", PLAT_BASIS, [
    { t: ["Listada entre as lojas certificadas no Remessa Conforme", "Listed among the stores certified in Remessa Conforme", "列入 Remessa Conforme 认证商家名单"], src: "Oficina da Net", url: "https://www.oficinadanet.com.br/importacoes/69611-remessa-conforme-lojas-certificadas-compras-ate-50-dolares-sem-imposto" },
  ], ["Confirme a certificação da Temu no portal da Receita Federal. " + GROUP_CAV[0], "Check Temu's certification on the Federal Revenue portal. " + GROUP_CAV[1], "请在联邦税务局门户核实 Temu 的认证。" + GROUP_CAV[2]]),
];

// ---------- Exporters to China and farm-input importers ----------
const EXP_CAV: L3 = ["Exportadora: recebe da China. Exportadores costumam antecipar o câmbio no banco (ACC/ACE); entrar pelo recebimento em CNY ou por embarques menores.", "An exporter: it gets paid by China. Exporters usually pre-sell their FX to a bank (export advances); land with CNY receipts or smaller shipments.", "出口企业：从中国收款。出口商通常通过银行出口预付款（ACC/ACE）提前结汇；可从 CNY 收款或小批量出货切入。"];
const ecav = (a?: L3): L3 => (a ? [a[0] + " " + EXP_CAV[0], (a[1] ?? "") + " " + (EXP_CAV[1] ?? ""), (a[2] ?? "") + (EXP_CAV[2] ?? "")] : EXP_CAV);
const X = (...a: Parameters<typeof P>): Prospect => ({ ...P(...a), flow: "exp" });
const MEC_REHAB = "https://mercadoeconsumo.com.br/20/05/2026/economia/china-reabilita-3-frigorificos-brasileiros-para-exportacao-de-carne-bovina/";
const AVES_REHAB = "https://viva.com.br/noticias/china-reabilita-47-frigorificos-de-aves-do-brasil-para-exportacao.html";
const STONE_BASIS: L3 = ["O Espírito Santo exportou US$ 141,7 mi em rochas para a China em 2025; a parte da empresa é estimada", "Espírito Santo exported US$141.7M of stone to China in 2025; the company's part is an estimate", "2025 年圣埃斯皮里图州对华出口石材 1.417 亿美元；企业份额为估算"];
const STONE_XM = "https://www.stoneworld.com/articles/95544-brazilian-stone-producers-amp-up-for-xiamen-international-stone-fair";
const COFFEE_183 = "https://www.infomoney.com.br/economia/cafe-china-habilita-183-empresas-brasileiras-para-exportacao/";
const INPASA_R = "https://finance.yahoo.com/news/brazils-inpasa-ramps-exports-dried-183516860.html";
const FS_DDG = "https://revistacultivar.com.br/noticias/fs-inicia-venda-de-ddg-de-alta-proteina-do-brasil-para-a-china";
const BIG_EXP: L3 = ["Empresa grande: provavelmente já usa ACC e mesa de câmbio de bancos.", "Large company: probably already uses bank export advances and FX desks.", "大型企业，可能已使用银行出口预付款和外汇柜台。"];
const MORE: Prospect[] = [
  // Ores and stone
  X("lhg", "LHG Mining", "mining", "Corumbá", "MS", "strategic", ["Exporta minério de ferro e manganês; parte vai para a China", "Exports iron ore and manganese; part goes to China", "出口铁矿石和锰矿，部分销往中国"], [20, 8, 8, 8, 4, 8], [150, 450], "low",
    ["Produção de ferro e manganês passou de 4,5 para 8 mi t por ano, embarcada pelo Uruguai para a China e a Europa; a fatia da China não é divulgada", "Iron and manganese output went from 4.5 to 8 Mt a year, shipped via Uruguay to China and Europe; China's share is not disclosed", "铁锰矿产量由每年 450 万吨增至 800 万吨，经乌拉圭运往中国和欧洲；对华比例未披露"], [
    { t: ["Primeiro transbordo de minério para a China num só navio de 175 mil t, em Nueva Palmira (Uruguai)", "First iron ore transshipment to China on a single 175,000 t ship, at Nueva Palmira (Uruguay)", "首次在乌拉圭新帕尔米拉港将 17.5 万吨铁矿石整船转运至中国"], src: "Semadesc MS", url: "https://www.semadesc.ms.gov.br/hidrovia-viabiliza-exportacao-de-minerio-conecta-ms-ao-uruguai-e-garante-desenvolvimento-regional", d: "2023-03" },
    { t: ["Plano de R$ 1,9 bi para modernizar o terminal Gregório Curvo, em Porto Esperança", "R$1.9bn plan to modernize the Gregório Curvo terminal at Porto Esperança", "计划投资 19 亿雷亚尔改造 Porto Esperança 的 Gregório Curvo 码头"], src: "Correio do Estado", url: "https://correiodoestado.com.br/cidades/mineradora-planeja-expansao-de-r-19-bilhao-no-pantanal-em-meio-a/472779/" },
  ], ecav(["Grupo J&F: provavelmente já tem banco e mesa de câmbio; entrar por fretes ou pelo recebimento em CNY.", "J&F group: probably already has a bank and an FX desk; land with freight payments or CNY receipts.", "J&F 集团：可能已有银行和外汇团队；可从运费付款或 CNY 收款切入。"])),
  X("sigma", "Sigma Lithium", "mining", "Itinga", "MG", "strategic", ["Exporta concentrado de lítio", "Exports lithium concentrate", "出口锂精矿"], [18, 8, 12, 8, 5, 9], [60, 200], "low",
    ["Contratos de US$ 146 mi com entregas a partir de 2026, mais vendas de finos de lítio; a fatia da China é estimada", "US$146M of contracts delivering from 2026, plus sales of lithium fines; China's share is an estimate", "1.46 亿美元合同自 2026 年起交货，另有锂粉销售；对华比例为估算"], [
    { t: ["Fecha US$ 146 mi em contratos de venda antecipada, com entregas a partir de 2026, e reduz a dívida em 35%", "Signs US$146M of prepaid sales contracts, delivering from 2026, and cuts debt by 35%", "签订 1.46 亿美元预付款销售合同，自 2026 年起交货，债务削减 35%"], src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/infra/sigma-lithium-fecha-us-146-milhoes-em-acordos-e-reduz-divida/", d: "2026-03" },
    { t: ["Primeiro embarque de rejeito de lítio para a chinesa Yahua, num contrato de três anos", "First shipment of lithium tailings to China's Yahua under a three-year offtake", "根据三年期包销协议向中国雅化首次发运锂尾矿"], src: "Mining.com", url: "https://www.mining.com/sigma-lithium-sells-first-green-tailings-to-chinas-yahua" },
  ], ecav(["Os compradores dos contratos de 2026 não foram divulgados: confirmar quanto vai para a China.", "The 2026 contracts' buyers were not disclosed: confirm how much goes to China.", "2026 年合同买方未披露：需确认对华比例。"])),
  X("verzu", "Verzu (Zucchi e Vermont)", "mining", "", "ES", "core", ["Exporta blocos de granito e quartzito para a China", "Exports granite and quartzite blocks to China", "向中国出口花岗岩和石英岩荒料"], [22, 12, 17, 10, 9, 9], [5, 30], "low",
    ["O Espírito Santo exportou US$ 141,7 mi em rochas para a China em 2025; a parte da empresa é estimada", "Espírito Santo exported US$141.7M of stone to China in 2025; the company's part is an estimate", "2025 年圣埃斯皮里图州对华出口石材 1.417 亿美元；企业份额为估算"], [
    { t: ["Zucchi e Vermont (dona do Taj Mahal) criam empresa para exportar blocos de granito para a China", "Zucchi and Vermont (owner of Taj Mahal) set up a company to export granite blocks to China", "Zucchi 与 Vermont（Taj Mahal 石材所有者）成立公司向中国出口花岗岩荒料"], src: "Folha Vitória", url: "https://www.folhavitoria.com.br/folha-business/zucchi-e-vermont-dona-do-taj-mahal-criam-empresa-para-exportar-blocos-de-granito-para-china/" },
    { t: ["Espírito Santo lidera as exportações de rochas para a China: US$ 141,7 mi em 2025, 54,6% do total", "Espírito Santo leads stone exports to China: US$141.7M in 2025, 54.6% of the total", "圣埃斯皮里图州领跑对华石材出口：2025 年 1.417 亿美元，占 54.6%"], src: "Fórum Macau", url: "https://forumchinaplp.org.mo/en/economic_trade/view/9600" },
  ], ecav(["Empresa nova: confirmar CNPJ e volumes na primeira conversa.", "A new company: confirm its CNPJ and volumes on the first call.", "新成立公司：首次沟通时确认 CNPJ 和出货量。"])),
  X("magban", "Magban", "mining", "Cachoeiro de Itapemirim", "ES", "core", ["Exporta blocos e chapas de granito e quartzito", "Exports granite and quartzite blocks and slabs", "出口花岗岩和石英岩荒料及板材"], [18, 12, 17, 10, 9, 7], [3, 20], "low",
    STONE_BASIS, [
    { t: ["Grupo de rochas com pedreiras e fábrica em Cachoeiro de Itapemirim (ES), vendendo para vários países", "A stone group with quarries and a plant in Cachoeiro de Itapemirim (ES), selling to many countries", "在圣埃斯皮里图州卡舒埃鲁迪伊塔佩米林拥有矿山和工厂的石材集团，销往多国"], src: "Stone World", url: "https://www.stoneworld.com/articles/85778-an-international-force-in-brazilian-stone" },
    { t: ["No pavilhão brasileiro da feira internacional de pedras de Xiamen (China) de 2026", "On the Brazilian pavilion at the 2026 Xiamen International Stone Fair (China)", "参展 2026 年中国厦门国际石材展巴西馆"], src: "Stone World", url: STONE_XM, d: "2026" },
  ], ecav(["Confirmar quanto das vendas vai para a China.", "Confirm how much of its sales go to China.", "需确认对华销售占比。"])),
  X("decolores", "Decolores", "mining", "", "ES", "core", ["Exporta blocos e chapas de rochas ornamentais", "Exports ornamental stone blocks and slabs", "出口装饰石材荒料及板材"], [18, 12, 17, 10, 9, 7], [3, 20], "low",
    STONE_BASIS, [
    { t: ["No pavilhão brasileiro da feira internacional de pedras de Xiamen (China) de 2026", "On the Brazilian pavilion at the 2026 Xiamen International Stone Fair (China)", "参展 2026 年中国厦门国际石材展巴西馆"], src: "Stone World", url: STONE_XM, d: "2026" },
  ], ecav(["Confirmar cidade, CNPJ e quanto das vendas vai para a China.", "Confirm city, CNPJ and how much of its sales go to China.", "需确认所在城市、CNPJ 及对华销售占比。"])),
  // Food and perishables
  X("frisa", "Frisa", "food", "Colatina", "ES", "core", ["Exporta carne bovina; a China era o principal destino", "Exports beef; China was its main market", "出口牛肉，中国曾是主要市场"], [20, 12, 14, 10, 7, 10], [60, 200], "low",
    ["A China era o principal destino da carne bovina; volume estimado pelo porte, sem dado público", "China was the main market for its beef; volume estimated from size, no public figure", "中国曾是其牛肉主要市场；按规模估算，无公开数据"], [
    { t: ["China reabilita a planta de Nanuque (MG), suspensa desde 03/2025", "China clears the Nanuque (MG) plant again, suspended since 03/2025", "中国恢复其米纳斯州纳努克工厂资质（自 2025 年 3 月暂停）"], src: "Mercado & Consumo", url: MEC_REHAB, d: "2026-05" },
    { t: ["Prejuízo de R$ 264,6 mi em 2025, atribuído em boa parte à suspensão das vendas para a China", "R$264.6M loss in 2025, largely blamed on the suspension of sales to China", "2025 年亏损 2.646 亿雷亚尔，主要归因于对华销售暂停"], src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/agro/frisa-registra-prejuizo-de-r-2646-milhoes-em-2025/" },
  ], ecav(["Teve prejuízo em 2025: checar o crédito antes de qualquer antecipação.", "Lost money in 2025: check credit before any advance.", "2025 年亏损：任何预付前须核查信用。"])),
  X("bonmart", "Bon-Mart Frigorífico", "food", "Presidente Prudente", "SP", "core", ["Exporta carne bovina para a China", "Exports beef to China", "向中国出口牛肉"], [18, 12, 17, 10, 4, 10], [15, 60], "low",
    ["Estimativa por porte: frigorífico médio habilitado para a China, sem volume público", "Estimate by size: a mid-sized plant cleared for China, no public volume", "按规模估算：获准对华出口的中型工厂，无公开数据"], [
    { t: ["China reabilita a planta de Presidente Prudente, suspensa desde 03/2025", "China clears the Presidente Prudente plant again, suspended since 03/2025", "中国恢复其普雷西登特普鲁登特工厂资质（自 2025 年 3 月暂停）"], src: "Mercado & Consumo", url: MEC_REHAB, d: "2026-05" },
    { t: ["Desde 12/2024 o Grupo Ramax opera a planta de Presidente Prudente e vende a carne com a marca Ramax; a Bon-Mart fica com parte da receita", "Since 12/2024 the Ramax Group runs the Presidente Prudente plant and sells the beef under the Ramax brand; Bon-Mart keeps a share of revenue", "自 2024 年 12 月起由 Ramax 集团运营该工厂并以 Ramax 品牌销售牛肉，Bon-Mart 分享部分收入"], src: "DatamarNews", url: "https://datamarnews.com/noticias/ramax-takes-over-operations-of-bon-mart-slaughterhouse/" },
  ], ecav(["Quem vende para a China hoje é o Grupo Ramax, que opera a planta: a conversa é com a Ramax.", "The Ramax Group, which runs the plant, is the one selling to China today: talk to Ramax.", "目前对华销售方为运营该工厂的 Ramax 集团：应与 Ramax 洽谈。"])),
  X("frigol", "Frigol", "food", "Lençóis Paulista", "SP", "strategic", ["Exporta carne bovina; quer ser a 4ª maior exportadora para a China", "Exports beef; aims to be the 4th largest exporter to China", "出口牛肉，目标成为对华第四大出口商"], [20, 14, 9, 10, 5, 9], [250, 550], "low",
    ["Abate de 650 mil para mais de 1 mi de cabeças em 2026, com duas plantas habilitadas para a China; a fatia da China é estimada", "Slaughter from 650,000 to over 1M head in 2026, with two plants cleared for China; China's share is an estimate", "2026 年屠宰量由 65 万头增至逾 100 万头，两家工厂获准对华出口；对华比例为估算"], [
    { t: ["Prevê elevar a produção em 60% em 2026 com dois frigoríficos de Rondônia habilitados para exportar", "Plans a 60% output jump in 2026 with two export-cleared plants in Rondônia", "计划借助朗多尼亚州两家获准出口的工厂，2026 年产量提升 60%"], src: "Forbes Brasil", url: "https://forbes.com.br/forbes-agro/2026/03/frigol-preve-elevar-producao-de-carne-bovina-em-60-em-2026/", d: "2026-03" },
    { t: ["Mira receita acima de R$ 7,5 bi a partir de 2027, com exportações além da China", "Targets revenue above R$7.5bn from 2027, with exports beyond China", "目标自 2027 年起营收超 75 亿雷亚尔，出口拓展至中国以外"], src: "Bloomberg Línea", url: "https://www.bloomberglinea.com.br/agro/frigol-mira-receita-acima-de-r-75-bi-em-2027-com-exportacoes-alem-da-china-diz-ceo/" },
  ], ecav(["Cota chinesa com tarifa extra de 55% acima do limite: empurra a diversificação. " + BIG_EXP[0], "China's quota adds a 55% tariff above the limit, pushing diversification. " + BIG_EXP[1], "中方配额外加征 55% 关税，推动市场多元化。" + BIG_EXP[2]])),
  X("cvale", "C.Vale", "food", "Palotina", "PR", "strategic", ["Exporta carne de frango; planta de Palotina habilitada para a China", "Exports chicken; its Palotina plant is cleared for China", "出口鸡肉，帕洛蒂纳工厂获准对华出口"], [10, 14, 6, 10, 7, 6], [50, 200], "low",
    ["Estimativa: parte das exportações de frango da cooperativa vai para a China; sem dado público", "Estimate: part of the co-op's chicken exports goes to China; no public figure", "估算：合作社部分鸡肉出口销往中国；无公开数据"], [
    { t: ["China reabilita 47 frigoríficos de aves; a planta da C.Vale em Palotina está na lista", "China clears 47 poultry plants again; C.Vale's Palotina plant is on the list", "中国恢复 47 家禽类工厂资质，C.Vale 帕洛蒂纳工厂在列"], src: "Viva", url: AVES_REHAB, d: "2025-11" },
    { t: ["Também tem planta de tilápia habilitada para a China", "Also has a tilapia plant cleared for China", "另有罗非鱼工厂获准对华出口"], src: "Notícias Agrícolas / Peixe BR", url: "https://www.noticiasagricolas.com.br/noticia/256314" },
  ], ecav(BIG_EXP)),
  X("lar", "Lar Cooperativa Agroindustrial", "food", "Medianeira", "PR", "strategic", ["Exporta carne de frango", "Exports chicken", "出口鸡肉"], [10, 14, 6, 10, 7, 7], [30, 150], "low",
    ["Estimativa: parte das exportações de frango vai para a China; sem dado público", "Estimate: part of its chicken exports goes to China; no public figure", "估算：部分鸡肉出口销往中国；无公开数据"], [
    { t: ["China reabilita unidades da Lar; a de Rolândia (PR) ficou para depois", "China clears Lar plants again; the Rolândia (PR) plant is still pending", "中国恢复 Lar 多家工厂资质，罗兰迪亚工厂仍待恢复"], src: "Viva", url: AVES_REHAB, d: "2025-11" },
    { t: ["China suspende 51 frigoríficos de frango após caso de gripe aviária, entre eles unidades da Lar", "China suspends 51 chicken plants after a bird flu case, including Lar units", "禽流感病例后中国暂停 51 家鸡肉工厂，含 Lar 旗下工厂"], src: "Folha de Pernambuco", url: "https://www.folhape.com.br/noticias/china-suspende-habilitacao-de-51-frigorificos-de-frango-brasileiros/412029/", d: "2025-05" },
  ], ecav(BIG_EXP)),
  X("famosa", "Agrícola Famosa", "food", "Icapuí", "CE", "core", ["Exporta melão e melancia; começando na China", "Exports melon and watermelon; starting in China", "出口甜瓜和西瓜，正开拓中国市场"], [4, 10, 12, 8, 6, 6], [1, 8], "low",
    ["Cerca de 10 mil contêineres por ano, quase todos para a Europa; a China ainda é pequena (estimativa)", "About 10,000 containers a year, nearly all to Europe; China is still small (estimate)", "每年约 1 万个集装箱，几乎全部销往欧洲；对华量仍小（估算）"], [
    { t: ["Maior produtora de melão do Brasil, cerca de 10 mil contêineres por ano; diz já estar com 'o pé dentro da China'", "Brazil's largest melon grower, about 10,000 containers a year; says it already has 'a foot in China'", "巴西最大甜瓜生产商，每年约 1 万个集装箱；称已'踏入中国市场'"], src: "Gazeta do Povo", url: "https://www.gazetadopovo.com.br/brasil/fazenda-brasileira-meloes-abastece-europa/" },
    { t: ["Protocolo fitossanitário de 2019 abriu a China ao melão brasileiro", "A 2019 plant-health protocol opened China to Brazilian melons", "2019 年植物检疫议定书向巴西甜瓜开放中国市场"], src: "Mapa", url: "https://www.gov.br/agricultura/pt-br/assuntos/relacoes-internacionais/adidos-agricolas/china/copy_of_CHINAABERTURADOMERCADOCHINSPARAASEXPORTAESBRASILEIRASDEMELESOPORTUNIDADESPARAAINDSTRIA.pdf", d: "2019" },
  ], ecav(["Recebe quase tudo em euros e libras hoje: o ganho com a China é a abertura do mercado.", "Gets paid mostly in euros and pounds today: the China upside is the market opening.", "目前主要以欧元和英镑收款：对华收益在于新市场开拓。"])),
  // Grains and coffee
  X("expocacer", "Expocacer", "crops", "Patrocínio", "MG", "core", ["Exporta café do Cerrado Mineiro; começa a vender para a China", "Exports Cerrado Mineiro coffee; starting to sell to China", "出口米纳斯塞拉多咖啡，开始对华销售"], [12, 12, 17, 11, 5, 9], [1, 6], "low",
    ["Estimativa: a China ainda é pequena nas vendas da cooperativa; sem dado público", "Estimate: China is still small in the co-op's sales; no public figure", "估算：对华销售在该合作社中占比仍小；无公开数据"], [
    { t: ["Parceria leva cafés produzidos por mulheres do Cerrado Mineiro para a China", "A partnership takes coffee grown by women in Cerrado Mineiro to China", "合作项目将米纳斯塞拉多女性种植的咖啡销往中国"], src: "Canal Rural", url: "https://www.canalrural.com.br/agricultura/parceria-leva-cafes-produzidos-por-mulheres-do-cerrado-mineiro-para-a-china/", d: "2026-07" },
    { t: ["China habilita 183 empresas brasileiras para exportar café", "China clears 183 Brazilian companies to export coffee", "中国批准 183 家巴西企业出口咖啡"], src: "InfoMoney", url: COFFEE_183, d: "2025-08" },
  ], ecav(["Embarques pequenos para a China: bom piloto para recebimento em CNY.", "Small shipments to China: a good pilot for CNY receipts.", "对华出货量小：适合作为 CNY 收款试点。"])),
  X("cooxupe", "Cooxupé", "crops", "Guaxupé", "MG", "strategic", ["Maior cooperativa de café do mundo; exporta para cerca de 50 países, a China entre eles", "The world's largest coffee co-op; exports to about 50 countries, China among them", "全球最大咖啡合作社，出口约 50 个国家，含中国"], [8, 14, 6, 11, 5, 7], [10, 60], "low",
    ["Estimativa: pequena parte das exportações vai para a China; sem dado público por país", "Estimate: a small part of exports goes to China; no public figure by country", "估算：出口中对华部分较小；无分国别公开数据"], [
    { t: ["Faturamento recorde de R$ 16,99 bi em 2025", "Record revenue of R$16.99bn in 2025", "2025 年营收创纪录，达 169.9 亿雷亚尔"], src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/agro/cooxupe-tem-faturamento-de-r-1699-bilhoes-em-2025/" },
    { t: ["Prevê exportar menos café em 2026 (cerca de 4,4 mi de sacas)", "Expects to export less coffee in 2026 (about 4.4M bags)", "预计 2026 年咖啡出口减少（约 440 万袋）"], src: "Forbes Brasil", url: "https://forbes.com.br/forbes-agro/2026/03/exportacao-de-cafe-da-cooxupe-devera-recuar-em-2026-preve-superintendente/", d: "2026-03" },
  ], ecav(BIG_EXP)),
  X("inpasa", "Inpasa", "crops", "", "MT", "strategic", ["Etanol de milho; fez a primeira exportação brasileira de DDGS para a China", "Corn ethanol; made Brazil's first DDGS export to China", "玉米乙醇企业，完成巴西首单对华 DDGS 出口"], [16, 10, 8, 11, 4, 10], [15, 80], "low",
    ["Diz ter contratos de mais 250 mil t de DDGS para a China em 2026 e que a China pode levar 40% a 50% das exportações; o valor em US$ é estimado", "Says it has contracts for another 250,000 t of DDGS to China in 2026 and China could take 40-50% of exports; the US$ value is an estimate", "称 2026 年另有 25 万吨对华 DDGS 合同，中国或占其出口 40%-50%；美元金额为估算"], [
    { t: ["Primeira carga brasileira de DDGS para a China, cerca de 62 mil t, sai de Imbituba (SC)", "Brazil's first DDGS cargo to China, about 62,000 t, leaves Imbituba (SC)", "巴西首船对华 DDGS（约 6.2 万吨）自圣卡塔琳娜州因比图巴港启航"], src: "The Poultry Site", url: "https://www.thepoultrysite.com/news/2026/02/brazil-ships-first-ddgs-cargo-to-china-via-inpasa", d: "2026-02" },
    { t: ["Acelera as exportações para a China: mais 250 mil t contratadas", "Ramps up exports to China: another 250,000 t contracted", "加快对华出口：另签 25 万吨合同"], src: "Reuters via Yahoo", url: INPASA_R },
  ], ecav(BIG_EXP)),
  X("fs", "FS", "crops", "", "MT", "strategic", ["Etanol de milho; começou a vender DDG de alta proteína para a China", "Corn ethanol; started selling high-protein DDG to China", "玉米乙醇企业，开始对华销售高蛋白 DDG"], [12, 8, 8, 11, 4, 10], [2, 20], "low",
    ["Primeiro contrato de 3 mil t para a China; já exporta DDG para mais de 11 países; volume futuro estimado", "First 3,000 t contract to China; already exports DDG to over 11 countries; future volume estimated", "首份对华合同 3000 吨；已向 11 个以上国家出口 DDG；未来量为估算"], [
    { t: ["Inicia a venda de DDG de alta proteína para a China: contrato de 3 mil t, embarque por Santos", "Starts selling high-protein DDG to China: a 3,000 t contract, shipped via Santos", "开始对华销售高蛋白 DDG：3000 吨合同，经桑托斯港发运"], src: "Revista Cultivar", url: FS_DDG, d: "2026-02" },
  ], ecav(BIG_EXP)),
  // Farm inputs (imports)
  P("nortox", "Nortox", "agri", "Arapongas", "PR", "strategic", ["Importa ingredientes ativos para formular defensivos", "Imports active ingredients to formulate crop chemicals", "进口原药用于农药制剂"], [20, 16, 10, 12, 7, 9], [120, 260], "low",
    ["Receita de R$ 2,9 bi em 2025; boa parte do custo são ingredientes ativos importados, sobretudo da China (estimativa)", "R$2.9bn revenue in 2025; much of its cost is imported active ingredients, mostly from China (estimate)", "2025 年营收 29 亿雷亚尔；成本中大部分为进口原药，主要来自中国（估算）"], [
    { t: ["Receita de R$ 2,9 bi em 2025 (+11,5%); meta de R$ 6 bi até 2030, com uma aquisição no radar", "R$2.9bn revenue in 2025 (+11.5%); targets R$6bn by 2030, with an acquisition in view", "2025 年营收 29 亿雷亚尔（+11.5%）；目标 2030 年达 60 亿，正考虑收购"], src: "AgFeed", url: "https://agfeed.com.br/negocios/com-aquisicao-no-radar-nortox-avanca-em-busca-dos-r-6-bi-de-receita", d: "2026-09" },
    { t: ["Tem parcerias com fornecedores chineses que desenvolvem moléculas, com registro previsto para 2028-2029", "Partners with Chinese suppliers developing molecules, with registration expected in 2028-2029", "与研发新分子的中国供应商合作，预计 2028-2029 年登记"], src: "AgFeed", url: "https://agfeed.com.br/negocios/com-aquisicao-no-radar-nortox-avanca-em-busca-dos-r-6-bi-de-receita", d: "2026-09" },
  ], ["Proposta de tarifa de até 35% sobre defensivos importados está em discussão na Camex: pode mudar o volume vindo da China.", "A proposed tariff of up to 35% on imported crop chemicals is under discussion: it could change the volume from China.", "进口农药最高 35% 关税提案仍在讨论，可能改变自华进口量。"]),
  P("agriconnection", "AgriConnection Fertilizers", "agri", "", "BR", "core", ["Fertilizantes: sulfato de amônio da China, MAP do Marrocos, potássio do Canadá", "Fertilizer: ammonium sulfate from China, MAP from Morocco, potash from Canada", "化肥：中国硫酸铵、摩洛哥磷酸一铵、加拿大钾肥"], [14, 12, 18, 12, 5, 9], [10, 30], "low",
    ["Negociou 130 mil t (cerca de R$ 250 mi) em 2025 e espera crescer ~30% em 2026; a parte vinda da China é estimada", "Traded 130,000 t (about R$250M) in 2025 and expects ~30% growth in 2026; the part from China is an estimate", "2025 年交易 13 万吨（约 2.5 亿雷亚尔），预计 2026 年增长约 30%；来自中国部分为估算"], [
    { t: ["Passou a trabalhar com sulfato de amônio de origem chinesa; negociou 130 mil t em 2025, o primeiro ano completo", "Started sourcing ammonium sulfate from China; traded 130,000 t in 2025, its first full year", "开始采购中国硫酸铵；2025 年（首个完整年度）交易 13 万吨"], src: "Revista Cultivar", url: "https://revistacultivar.com.br/noticias/crise-dos-fertilizantes-amplia-risco-de-abastecimento-no-brasil" },
    { t: ["Amplia a operação de fertilizantes no Brasil e espera crescer cerca de 30% em 2026", "Expands its fertilizer business in Brazil and expects about 30% growth in 2026", "扩大在巴西的化肥业务，预计 2026 年增长约 30%"], src: "Revista Cultivar", url: "https://revistacultivar.com.br/index.php/noticias/agriconnection-amplia-operacao-de-fertilizantes-no-brasil" },
  ], ["Mais de 80% do volume em back to back: o pagamento ao fornecedor acompanha cada venda. Confirmar sede, CNPJ e a parte vinda da China.", "Over 80% of volume is back to back: each supplier payment follows a sale. Confirm head office, CNPJ and the part from China.", "逾 80% 业务为背对背交易：每笔供应商付款对应一笔销售。需确认总部、CNPJ 及来自中国的比例。"]),
  // ---------- Round 2: every ICP segment with a sourced account ----------
  // Proteins: pork, beef, fish
  X("aurora", "Aurora Coop", "food", "Chapecó", "SC", "strategic", ["Exporta carne suína e de frango; tem escritório próprio em Xangai", "Exports pork and chicken; has its own office in Shanghai", "出口猪肉和鸡肉，在上海设有自有办事处"], [14, 14, 6, 10, 8, 8], [100, 250], "low",
    ["Cerca de 19,7% da carne suína exportada pelo Brasil em 2025; a China foi perto de 11% das exportações da cooperativa: o valor é estimado", "About 19.7% of Brazil's pork exports in 2025; China was about 11% of the co-op's exports: the value is an estimate", "2025 年约占巴西猪肉出口的 19.7%；中国约占该合作社出口的 11%：金额为估算"], [
    { t: ["Abre a primeira unidade fora do país, em Xangai, para vender carne suína e de frango à China", "Opens its first unit abroad, in Shanghai, to sell pork and chicken to China", "在上海开设首个海外机构，向中国销售猪肉和鸡肉"], src: "Giro News", url: "https://gironews.com/informacoes-de-fornecedores/aurora-coop-amplia-presenca-no-comercio-mundial-com-1a-unidade-em-xangai/", d: "2025-05" },
    { t: ["Unidade de Xangai completa um ano", "The Shanghai unit turns one", "上海机构成立一周年"], src: "Notícias Agrícolas", url: "https://www.noticiasagricolas.com.br/noticia/421481", d: "2026-05" },
    { t: ["Faturou R$ 26,9 bi em 2025", "Revenue of R$26.9bn in 2025", "2025 年营收 269 亿雷亚尔"], src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/agro/aurora-coop-fatura-r-269-bilhoes-em-2025/" },
  ], ecav(["O presidente diz que a China tem comprado menos, mas segue relevante. " + BIG_EXP[0], "Its president says China has been buying less but remains relevant. " + BIG_EXP[1], "总裁称中国采购减少但仍重要。" + BIG_EXP[2]])),
  X("minerva", "Minerva Foods", "food", "Barretos", "SP", "strategic", ["Exporta carne bovina; a China é o principal destino", "Exports beef; China is its main market", "出口牛肉，中国是主要市场"], [16, 14, 4, 10, 6, 9], [150, 500], "low",
    ["A China tem pesado de 10% a 18% da receita de exportação nos trimestres recentes; parte sai de plantas fora do Brasil: o fluxo a partir do Brasil é estimado", "China has been 10-18% of export revenue in recent quarters; part ships from plants outside Brazil: the flow from Brazil is an estimate", "近几个季度中国占出口收入的 10%-18%；部分来自巴西以外工厂：巴西部分为估算"], [
    { t: ["Espera manter em 2026 o volume vendido à China, apesar da cota, com carne da Argentina, do Uruguai e da Colômbia", "Expects to keep its 2026 China volume despite the quota, using beef from Argentina, Uruguay and Colombia", "尽管有配额，预计 2026 年对华销量持平，以阿根廷、乌拉圭和哥伦比亚牛肉补足"], src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/agro/minerva-projeta-maior-rentabilidade-com-china-apesar-das-cotas/", d: "2026-05" },
    { t: ["Usa a América do Sul para não perder a fatia na China", "Uses South America to keep its share in China", "借助南美业务保住在华份额"], src: "NeoFeed", url: "https://neofeed.com.br/negocios/a-saida-pela-america-do-sul-da-minerva-foods-para-nao-perder-sua-fatia-na-china/" },
  ], ecav(["Cota chinesa com tarifa extra de 55% acima do limite. " + BIG_EXP[0], "China's quota adds a 55% tariff above the limit. " + BIG_EXP[1], "中方配额外加征 55% 关税。" + BIG_EXP[2]])),
  X("copacol", "Copacol", "food", "Cafelândia", "PR", "strategic", ["Tilápia e frango; as duas plantas de peixe estão habilitadas para a China", "Tilapia and chicken; both of its fish plants are cleared for China", "罗非鱼和鸡肉；两家鱼类工厂均获准对华出口"], [10, 12, 6, 10, 7, 8], [5, 40], "low",
    ["Estimativa por porte: maior produtora de tilápia do país (cerca de 210 mil peixes por dia); as vendas de peixe à China ainda são pequenas", "Estimate by size: Brazil's largest tilapia producer (about 210,000 fish a day); fish sales to China are still small", "按规模估算：巴西最大罗非鱼生产商（日加工约 21 万条）；对华鱼类销售仍小"], [
    { t: ["Na lista de plantas de tilápia habilitadas para a China, com C.Vale, Netuno e outras", "On the list of tilapia plants cleared for China, with C.Vale, Netuno and others", "与 C.Vale、Netuno 等同列获准对华出口的罗非鱼工厂名单"], src: "Notícias Agrícolas / Peixe BR", url: "https://www.noticiasagricolas.com.br/noticia/256314" },
    { t: ["Quer processar 300 mil peixes por dia em 2027; as plantas já podem exportar, faltam os mercados", "Aims to process 300,000 fish a day by 2027; its plants can already export, the markets are next", "目标 2027 年日加工 30 万条；工厂已可出口，待开拓市场"], src: "Compre Rural", url: "https://www.comprerural.com/trends/?p=5708" },
    { t: ["Faturou R$ 11,1 bi em 2025", "Revenue of R$11.1bn in 2025", "2025 年营收 111 亿雷亚尔"], src: "Times Brasil", url: "https://timesbrasil.com.br/empresas-e-negocios/copacol-registra-faturamento-de-r-111-bilhoes-em-2025/", d: "2026-02" },
  ], ecav(["Peixe à China ainda é pequeno: bom piloto de recebimento em CNY; o frango vai a 85 países.", "Fish to China is still small: a good CNY-receipt pilot; its chicken goes to 85 countries.", "对华鱼类出口仍小：适合 CNY 收款试点；鸡肉出口 85 国。"])),
  X("netuno", "Netuno", "food", "", "BA", "core", ["Pescados; planta de tilápia habilitada para a China", "Seafood; its tilapia plant is cleared for China", "水产品，罗非鱼工厂获准对华出口"], [16, 12, 17, 10, 6, 9], [3, 20], "low", SIZE_EST, [
    { t: ["Na lista de plantas de tilápia habilitadas para a China", "On the list of tilapia plants cleared for China", "列入获准对华出口的罗非鱼工厂名单"], src: "Notícias Agrícolas / Peixe BR", url: "https://www.noticiasagricolas.com.br/noticia/256314" },
    { t: ["A China importou cerca de US$ 17 bi em pescado em 2025", "China imported about US$17bn of seafood in 2025", "2025 年中国进口水产品约 170 亿美元"], src: "Mapa", url: "https://www.gov.br/agricultura/pt-br/assuntos/relacoes-internacionais/adidos-agricolas/china/CHINABRASILORIGEMESABOR_PROMOODOPESCADOEXTRATIVOBRASILEIRONACHINA.pdf" },
  ], ecav(["Confirmar cidade, CNPJ e se já embarca para a China.", "Confirm city, CNPJ and whether it already ships to China.", "需确认所在城市、CNPJ 及是否已对华出货。"])),
  // Grains, sugar, cotton, tobacco
  X("amaggi", "Amaggi", "crops", "Cuiabá", "MT", "strategic", ["Exporta soja, milho e sorgo; vendeu cerca de 270 mil t de sorgo à China", "Exports soy, corn and sorghum; sold about 270,000 t of sorghum to China", "出口大豆、玉米和高粱，向中国出售约 27 万吨高粱"], [18, 10, 3, 9, 6, 8], [60, 300], "low",
    ["270 mil t de sorgo a cerca de US$ 220 por t dão ~US$ 60 mi; a soja vendida à China não é divulgada: estimativa", "270,000 t of sorghum at about US$220 a tonne is ~US$60M; soy sold to China is not disclosed: an estimate", "27 万吨高粱按每吨约 220 美元计约 6000 万美元；对华大豆销售未披露：估算"], [
    { t: ["Vendeu cerca de 270 mil t de sorgo para embarque a portos chineses", "Sold about 270,000 t of sorghum for shipment to Chinese ports", "出售约 27 万吨高粱运往中国港口"], src: "DatamarNews", url: "https://datamarnews.com/?p=72382" },
    { t: ["Comprou 40% da FS (etanol de milho e DDG) e investe US$ 100 mi", "Bought 40% of FS (corn ethanol and DDG) and invests US$100M", "收购 FS（玉米乙醇与 DDG）40% 股权，投资 1 亿美元"], src: "AgFeed", url: "https://agfeed.com.br/tag/judiney-carvalho-de-souza/", d: "2025" },
  ], ecav(["Grande trading com tesouraria própria: entrar por fretes, sorgo e lotes menores. " + BIG_EXP[0], "A large trader with its own treasury: land with freight, sorghum and smaller lots. " + BIG_EXP[1], "大型贸易商自有资金部：可从运费、高粱及小批量切入。" + BIG_EXP[2]])),
  X("tereos", "Tereos Açúcar & Energia Brasil", "crops", "", "SP", "strategic", ["Exporta açúcar VHP; recorde de 75 mil t num navio para a China", "Exports VHP sugar; a record 75,000 t on one ship to China", "出口 VHP 原糖，单船 7.5 万吨运往中国创纪录"], [16, 6, 8, 9, 7, 8], [25, 120], "low",
    ["Um navio de 75 mil t a US$ 330-400 por t vale US$ 25-30 mi; supõe de 1 a 4 navios por ano para a China", "A 75,000 t ship at US$330-400 a tonne is worth US$25-30M; assumes 1 to 4 ships a year to China", "7.5 万吨一船按每吨 330-400 美元约 2500-3000 万美元；假设每年 1 至 4 船对华"], [
    { t: ["Embarque recorde de 75 mil t de açúcar VHP num só navio para a China, pelo terminal da VLI", "Record 75,000 t of VHP sugar on a single ship to China, via VLI's terminal", "经 VLI 码头单船装运 7.5 万吨 VHP 原糖运往中国，创纪录"], src: "Canal Rural", url: "https://www.canalrural.com.br/economia/tereos-registra-embarque-recorde-de-acucar-vhp-para-a-china/", d: "2026-06" },
    { t: ["Passa as vendas de açúcar do Brasil para o time local", "Moves Brazil's sugar sales to the local team", "巴西食糖销售改由本地团队负责"], src: "Forbes Agro", url: "https://forbes.com.br/forbes-agro/2026/12/tereos-nomeia-andre-lacerda-como-diretor-presidente-das-operacoes-no-brasil/", d: "2026-12" },
  ], ecav(["Novo diretor-presidente e vendas trazidas para o Brasil: bom momento para a conversa. " + BIG_EXP[0], "A new CEO and sales moved to Brazil: a good moment to talk. " + BIG_EXP[1], "新任总裁且销售转回巴西：洽谈良机。" + BIG_EXP[2]])),
  X("slc", "SLC Agrícola", "crops", "Porto Alegre", "RS", "strategic", ["Produz e exporta algodão, soja e milho", "Grows and exports cotton, soy and corn", "种植并出口棉花、大豆和玉米"], [14, 6, 8, 9, 6, 7], [40, 150], "low",
    ["A China levou cerca de 23% do algodão exportado na safra 2025/26; a parte da SLC é estimada", "China took about 23% of cotton exports in the 2025/26 season; SLC's part is an estimate", "2025/26 年度中国约占棉花出口的 23%；SLC 份额为估算"], [
    { t: ["O CEO diz que o Brasil logo poderá atender toda a importação de algodão da China", "Its CEO says Brazil may soon meet all of China's cotton imports", "CEO 称巴西很快可满足中国全部棉花进口"], src: "Forbes Agro", url: "https://forbes.com.br/forbesagro/2025/03/para-ceo-da-slc-guerra-comercial-cria-cenario-positivo-para-graos-do-brasil/", d: "2025-03" },
  ], ecav(BIG_EXP)),
  X("cbt", "China Brasil Tabacos", "crops", "Venâncio Aires", "RS", "strategic", ["Exporta folha de tabaco para a China", "Exports leaf tobacco to China", "向中国出口烟叶"], [24, 6, 10, 8, 6, 5], [50, 200], "low",
    ["O Brasil vendeu US$ 577 mi em tabaco à China em 2025; a parte da empresa é estimada", "Brazil sold US$577M of tobacco to China in 2025; the company's part is an estimate", "2025 年巴西对华销售烟草 5.77 亿美元；企业份额为估算"], [
    { t: ["Sociedade da China Tobacco (51%) com a Alliance One (49%) para levar folha à China", "A China Tobacco (51%) and Alliance One (49%) venture that ships leaf to China", "中国烟草（51%）与 Alliance One（49%）合资，向中国供应烟叶"], src: "Tobacco Reporter", url: "https://www.tobaccoreporter.com/2014/04/brazil-j-v-delivering-leaf-tobacco-to-china/", d: "2014-04" },
    { t: ["A pré-inspeção da safra 2025/26 para a China foi concluída", "Pre-inspection of the 2025/26 crop for China is complete", "2025/26 年度对华烟叶预检完成"], src: "Canal Rural", url: "https://www.canalrural.com.br/economia/pre-inspecao-da-safra-2025-26-de-tabaco-avanca-exportacao-brasileira-para-a-china/" },
  ], ["Sócia controladora chinesa: o pagamento é entre empresas do mesmo grupo. KYC reforçado: reportagens da OCCRP e do Intercept levantaram questões trabalhistas nessa cadeia.", "Chinese controlling partner: payments are within the same group. Enhanced KYC: OCCRP and The Intercept reporting raised labour concerns in this chain.", "中方控股：付款属集团内部。加强 KYC：OCCRP 与 The Intercept 报道指出该链条存在劳工问题。"]),
  // Leather and rare earths
  X("jbscouros", "JBS Couros", "other", "", "SP", "strategic", ["Exporta couro; tem escritórios em Dongguan e Hong Kong", "Exports leather; has offices in Dongguan and Hong Kong", "出口皮革，在东莞和香港设有办事处"], [18, 12, 3, 8, 6, 5], [80, 300], "low",
    ["China e Hong Kong levaram 31,2% do couro exportado de jan. a jul. de 2025 (US$ 206 mi); a parte da JBS Couros é estimada", "China and Hong Kong took 31.2% of leather exports in Jan-Jul 2025 (US$206M); JBS Couros' part is an estimate", "2025 年 1-7 月中国内地及香港占皮革出口 31.2%（2.06 亿美元）；JBS Couros 份额为估算"], [
    { t: ["Mantém escritórios em Dongguan e Hong Kong para vender couro à China", "Keeps offices in Dongguan and Hong Kong to sell leather to China", "在东莞和香港设办事处向中国销售皮革"], src: "Dialogue Earth", url: "https://dialogue.earth/pt-br/negocios/9138-empresa-brasileira-envolvida-em-corrupcao-e-parceira-da-china/" },
    { t: ["China e Hong Kong são o principal destino do couro brasileiro em 2025", "China and Hong Kong are the top market for Brazilian leather in 2025", "2025 年中国内地及香港为巴西皮革第一大市场"], src: "Economic News Brasil", url: "https://economicnewsbrasil.com.br/2025/08/22/exportacao-couro-brasil-2025", d: "2025-08" },
  ], ecav(["Grupo J&F: provavelmente já tem banco e mesa de câmbio; entrar por fretes ou pelo recebimento em CNY.", "J&F group: probably already has a bank and an FX desk; land with freight payments or CNY receipts.", "J&F 集团：可能已有银行和外汇团队；可从运费付款或 CNY 收款切入。"])),
  X("serraverde", "Serra Verde", "mining", "Minaçu", "GO", "strategic", ["Produz concentrado de terras raras; vendeu cerca de 678 t à China em 2025", "Produces rare-earth concentrate; sold about 678 t to China in 2025", "生产稀土精矿，2025 年对华销售约 678 吨"], [18, 4, 12, 8, 4, 8], [10, 40], "low",
    ["Cerca de 678 t vendidas à China em 2025; o preço do concentrado varia muito: valor estimado", "About 678 t sold to China in 2025; concentrate prices vary widely: value estimated", "2025 年对华销售约 678 吨；精矿价格波动大：金额为估算"], [
    { t: ["Vendeu cerca de 678 t de terras raras à China em 2025, e só 51 kg aos EUA", "Sold about 678 t of rare earths to China in 2025, and only 51 kg to the US", "2025 年对华销售约 678 吨稀土，对美仅 51 公斤"], src: "Agência Pública", url: "https://apublica.org/2026/04/terras-raras-mineradora-em-goias-vira-negocio-bilionario/", d: "2026-04" },
    { t: ["Comprada pela USA Rare Earth; contrato de 15 anos leva aos EUA 100% da 1ª fase", "Bought by USA Rare Earth; a 15-year contract sends 100% of phase 1 to the US", "被 USA Rare Earth 收购；15 年合同将一期产量 100% 供美"], src: "Jornal Opção", url: "https://www.jornalopcao.com.br/ultimas-noticias/em-entrevista-exclusiva-presidente-da-serra-verde-detalha-venda-e-futuro-da-producao-de-terras-raras-fora-da-china-818449/", d: "2026-04" },
  ], ecav(["As vendas à China tendem a acabar com o contrato americano: a conversa vale para a 2ª fase e para os pagamentos de insumos.", "China sales will likely end under the US contract: the conversation is about phase 2 and input payments.", "受美方合同影响对华销售可能终止：可洽谈二期及原料付款。"])),
  // Imports: drones and pharma
  P("gohobby", "GoHobby", "other", "", "BR", "core", ["Importa e distribui drones DJI", "Imports and distributes DJI drones", "进口并分销大疆无人机"], [24, 14, 16, 12, 6, 9], [20, 80], "low", SIZE_EST, [
    { t: ["Diz ser o maior importador e distribuidor de drones do Brasil e da América Latina; quer levar mais drones chineses ao campo", "Says it is the largest drone importer and distributor in Brazil and Latin America; wants more Chinese drones on farms", "自称巴西及拉美最大的无人机进口分销商，计划推广更多中国农业无人机"], src: "Monitor Mercantil", url: "https://monitormercantil.com.br/empresario-brasileiro-pretende-expandir-uso-de-drones-chineses-na-producao-agricola-do-brasil/" },
    { t: ["Leva os drones da DJI ao Norte do país e investe R$ 20 mi para dobrar a receita", "Brings DJI drones to Brazil's North and is investing R$20M to double revenue", "将大疆无人机引入巴西北部，投资 2000 万雷亚尔力争收入翻番"], src: "AgFeed", url: "https://agfeed.com.br/negocios/gohobby-aterrissa-drones-da-dji-no-norte-do-pais-e-investe-r-20-milhoes-para-dobrar-receita" },
  ], ["Confirmar sede, CNPJ e volume importado.", "Confirm head office, CNPJ and import volume.", "需确认总部、CNPJ 及进口量。"]),
  P("geoag", "GeoAG Technologies", "other", "", "BR", "core", ["Distribuidora oficial da DJI Agriculture no Brasil", "Official DJI Agriculture distributor in Brazil", "大疆农业巴西官方经销商"], [24, 14, 16, 12, 5, 9], [15, 60], "low", SIZE_EST, [
    { t: ["Distribuidora oficial da DJI Agriculture; o Agras T100 sai por R$ 130 mil", "Official DJI Agriculture distributor; the Agras T100 sells for R$130,000", "大疆农业官方经销商；Agras T100 售价 13 万雷亚尔"], src: "PickDrones", url: "https://pickdrones.com/pt/dji-agras-t55-t100-preco-brasil/", d: "2026" },
    { t: ["84% dos drones de pulverização no Brasil são da DJI", "84% of spraying drones in Brazil are DJI", "巴西 84% 的植保无人机为大疆产品"], src: "Fórum Macau", url: "https://forumchinaplp.org.mo/en/economic_trade/view/9988" },
  ], ["Confirmar sede, CNPJ e volume importado.", "Confirm head office, CNPJ and import volume.", "需确认总部、CNPJ 及进口量。"]),
  P("biomm", "Biomm", "other", "Nova Lima", "MG", "core", ["Importa da chinesa Gan & Lee o insumo da insulina glargina que envasa para o SUS", "Imports from China's Gan & Lee the insulin glargine ingredient it fills for SUS", "从中国甘李药业进口甘精胰岛素原料，为巴西公立医疗体系灌装"], [22, 10, 16, 10, 7, 9], [10, 50], "low",
    ["Meta inicial de 20 mi de frascos para o SUS com insumo importado da China: valor estimado", "Initial target of 20M vials for SUS with ingredient imported from China: value estimated", "初期目标为公立体系供应 2000 万支，原料自华进口：金额为估算"], [
    { t: ["Acordo com a Gan & Lee: envase em Nova Lima com insumo importado da China; depois, o insumo passa a ser feito pela Fiocruz", "Gan & Lee deal: filling in Nova Lima with ingredient imported from China; later Fiocruz will make the ingredient", "与甘李药业合作：在新利马用自华进口原料灌装，之后由 Fiocruz 生产原料"], src: "Agência Brasil", url: "https://agenciabrasil.ebc.com.br/saude/noticia/2025-10/governo-acerta-com-empresa-chinesa-para-producao-de-insulina-no-brasil", d: "2025-10" },
    { t: ["Atinge Ebitda de R$ 90 mi e mira R$ 100 mi em 2026", "Hits R$90M EBITDA and targets R$100M in 2026", "EBITDA 达 9000 万雷亚尔，目标 2026 年 1 亿"], src: "Diário do Comércio", url: "https://diariodocomercio.com.br/negocios/biomm-piso-meta-anual-ebitda/", d: "2026" },
  ], ["Contrato público (PDP) com o Ministério da Saúde: a compra na China é de transição até o insumo ser feito no Brasil.", "A public contract (PDP) with the Health Ministry: buying from China lasts until the ingredient is made in Brazil.", "与卫生部的公共合同（PDP）：自华采购为过渡，直至原料在巴西生产。"]),
];
export const PITCH: Record<SectorK, L3> = {
  mining: ["Poucos embarques grandes por ano: receber da China em USD ou CNY com câmbio travado no embarque, sem depender só do ACC do banco; quem também compra peças e serviços na China paga pela mesma conta.", "A few large shipments a year: get paid by China in USD or CNY with FX locked at shipment, without relying only on the bank's export advance; those who also buy parts and services in China pay from the same account.", "每年出货少而大：以 USD 或 CNY 收取中国货款并在装船时锁汇，不再只依赖银行出口预付款；若也从中国采购零件和服务，可用同一账户付款。"],
  food: ["Embarques refrigerados toda semana e cota chinesa: receber em CNY ou USD por contêiner, conciliado por embarque, com câmbio travado na venda.", "Weekly reefer shipments and a Chinese quota: get paid in CNY or USD per container, reconciled per shipment, with FX locked at sale.", "每周冷链出货、受中方配额约束：按集装箱以 CNY 或 USD 收款，按批次对账并在成交时锁汇。"],
  crops: ["Navios e contêineres de grãos, DDG e café vendidos em USD: receber da China em USD ou CNY por embarque, com câmbio travado na venda e conciliação por contrato.", "Grain, DDG and coffee shipments sold in USD: get paid by China in USD or CNY per shipment, with FX locked at sale and reconciliation per contract.", "粮食、DDG 与咖啡以美元成交：按船次以 USD 或 CNY 收取中国货款，成交时锁汇、按合同对账。"],
  agri: ["Ingredientes ativos e fertilizantes da China comprados antes da safra: travar o câmbio na compra e pagar o fornecedor em CNY, com os documentos de cada embarque.", "Active ingredients and fertilizer from China bought ahead of the season: lock FX at purchase and pay the supplier in CNY, with each shipment's documents.", "在农季前从中国采购原药和化肥：采购时锁汇，以 CNY 向供应商付款，并附每批货的单据。"],
  platform: ["Plataformas pagam todo dia a milhares de vendedores na China pelo que vendem no Brasil: repasse em CNY com câmbio travado, conciliação por pedido e um parceiro licenciado no Brasil, para um país ou uma categoria por vez.", "Platforms pay thousands of sellers in China every day for what they sell in Brazil: CNY payouts at a locked rate, per-order reconciliation and a licensed partner in Brazil, one country or category at a time.", "平台每天为数千家中国卖家结算其在巴西的销售：以锁定汇率用 CNY 付款、按订单对账，并由巴西持牌伙伴承接，可按国家或品类逐步切入。"],
  auto: ["Dezenas de fornecedores chineses e reposição contínua: pagar em CNY direto ao fornecedor, com a taxa travada na cotação e o status de cada pedido, em vez de transferência SWIFT com bancos intermediários.", "Dozens of Chinese suppliers and constant restocking: pay suppliers directly in CNY, with the rate locked at quote time and a status for each order, instead of SWIFT wires through correspondent banks.", "供应商众多、持续补货：直接以 CNY 付款给供应商，报价时锁定汇率并按订单追踪状态，替代经代理行的 SWIFT 电汇。"],
  solar: ["Compras grandes e sazonais de módulos, inversores e baterias, com imposto de 25% apertando a margem: travar o câmbio na cotação e pagar o fabricante em CNY ou USD no mesmo dia, com os documentos do pedido anexados.", "Large, seasonal buys of modules, inverters and batteries, with a 25% import tax squeezing margins: lock FX at quote time and pay the manufacturer in CNY or USD the same day, with the order documents attached.", "组件、逆变器和电池采购量大且季节性强，25% 进口税压缩利润：报价时锁汇，当天以 CNY 或 USD 付款给厂商，并附订单文件。"],
  electronics: ["Muitos SKUs e fornecedores em Shenzhen: Seller IDs verificados, pagamentos em CNY e conciliação por pedido.", "Many SKUs and suppliers in Shenzhen: verified Seller IDs, CNY payouts and reconciliation per order.", "SKU 多、深圳供应商多：已验证的 Seller ID、CNY 付款、按订单对账。"],
  tools: ["Linha ampla com vários fabricantes chineses: um só lugar para aportar por Pix, converter e pagar cada fornecedor em CNY.", "Broad range from several Chinese makers: one place to fund by Pix, convert and pay each supplier in CNY.", "多家中国厂商、品类广：一个平台完成 Pix 入金、换汇并以 CNY 付款。"],
  appliances: ["Itens montados na China e componentes para a fábrica: pagamentos programados em CNY com taxa travada.", "Finished goods from China and components for the plant: scheduled CNY payments at a locked rate.", "中国成品与工厂零部件：按计划以锁定汇率进行 CNY 付款。"],
  moto: ["Kits e peças com cronograma de produção e 2 a 3 meses de trânsito: pagamentos programados e, na Fase 2, escrow por marco para reduzir o risco de fornecedor.", "Kits and parts on a production schedule with 2-3 months in transit: scheduled payments and, in Phase 2, milestone escrow to cut supplier risk.", "按生产计划采购套件和零件、在途 2-3 个月：计划付款，第二阶段可用按里程碑托管降低供应商风险。"],
  lighting: ["Muitos pedidos pequenos de fornecedores chineses: tarifa fixa baixa por pagamento e rastreio por pedido.", "Many small orders from Chinese suppliers: low flat fee per payment and tracking per order.", "大量中国小额订单：每笔低固定费用、按订单追踪。"],
  home: ["Milhares de itens de marca própria e muitos fornecedores pequenos na China: pagar cada um em CNY, com taxa travada e conciliação por pedido.", "Thousands of own-brand items and many small Chinese suppliers: pay each in CNY, at a locked rate, reconciled per order.", "数千种自有品牌商品、众多中国小供应商：逐一以 CNY 付款，锁定汇率并按订单对账。"],
  textiles: ["Coleções com prazos curtos: pagar o fornecedor em CNY no mesmo dia e travar o câmbio na cotação.", "Collections on tight deadlines: pay the supplier in CNY the same day and lock FX at quote time.", "季节性系列交期紧：当天以 CNY 付款并在报价时锁汇。"],
  trading: ["Parceiro de canal: operar as importações dos clientes numa só carteira, com divisão de receita (pool) e trilha de auditoria por cliente.", "Channel partner: run clients' imports in one wallet, with revenue sharing (pool) and an audit trail per client.", "渠道伙伴：在一个钱包中处理客户进口，含分润池与按客户审计记录。"],
  other: ["Pagamentos a fornecedores chineses com taxa travada e rastreio por pedido.", "Payments to Chinese suppliers at a locked rate with tracking per order.", "以锁定汇率向中国供应商付款，并按订单追踪。"],
};
/** Exporters outside the mining, food and grain sectors (leather, for one) get the receiving pitch, not the paying one. */
const EXP_PITCH: L3 = ["Vendas à China em USD ou CNY: receber por embarque, com câmbio travado na venda e conciliação por contrato, sem depender só do ACC do banco.", "Sales to China in USD or CNY: get paid per shipment, with FX locked at sale and reconciliation per contract, without relying only on bank export advances.", "对华销售以美元或人民币结算：按批收款，销售时锁汇、按合同对账，不只依赖银行出口预付款。"];
export const pitchOf = (p: Prospect): L3 => (isExp(p) && !["mining", "food", "crops"].includes(p.sector) ? EXP_PITCH : PITCH[p.sector]);
export const ROLES: Record<TierK, L3> = {
  core: ["Diretor financeiro (CFO), gerente de comércio exterior, tesouraria", "CFO, foreign-trade manager, treasury", "财务总监、外贸经理、资金部"],
  strategic: ["Tesouraria corporativa, diretoria de compras internacionais", "Corporate treasury, head of international purchasing", "集团资金部、国际采购负责人"],
  channel: ["Diretoria comercial e de parcerias", "Head of sales and partnerships", "商务与合作负责人"],
  platform: ["Diretoria de cross-border e de pagamentos a vendedores", "Head of cross-border and seller payouts", "跨境与卖家回款负责人"],
};

// ========== GLOBAL ICP MAP ==========
/** Every Brazil⇄China trade segment that fits NexaPay, with a sourced size figure. `ids`/`secs` say which radar companies belong to it. */
/** A real company in a segment, with the public source that ties it to China. `big`: a giant that is a reference, not a direct target. */
export interface SegCo { n: string; d: L3; src: string; url: string; big?: boolean }
export interface Segment { k: string; flow: "imp" | "exp"; l: L3; v: string; vl: L3; src: string; url: string; how: L3; secs?: SectorK[]; ids?: string[]; ex?: { t: L3; src: string; url: string }; cos?: SegCo[]; lead?: L3 }
export const SEGMENTS: Segment[] = [
  // Brazil pays China (imports)
  { k: "solar", flow: "imp", l: ["Solar: módulos, inversores, baterias", "Solar: modules, inverters, batteries", "光伏：组件、逆变器、电池"], v: "17,9 GW", vl: ["de módulos importados em 2025, quase tudo da China", "of modules imported in 2025, nearly all from China", "2025 年进口组件，几乎全部来自中国"], src: "pv magazine", url: "https://www.pv-magazine.com/2026/03/27/brazil-pv-module-imports-fall-24-to-17-9-gw-in-2025/",
    how: ["Distribuidores e integradores médios: compras grandes e sazonais, com imposto de 25% apertando a margem.", "Mid-sized distributors and integrators: large, seasonal buys, with a 25% import tax squeezing margins.", "中型分销商与集成商：大额季节性采购，25% 进口税挤压利润。"], secs: ["solar"] },
  { k: "elec", flow: "imp", l: ["Eletroeletrônicos, eletrodomésticos e iluminação", "Electronics, appliances and lighting", "电子、家电与照明"], v: "US$ 16,1 bi", vl: ["em máquinas e equipamentos elétricos e eletrônicos vindos da China", "of electrical and electronic equipment from China", "自华进口电气与电子设备"], src: "Trading Economics", url: "https://tradingeconomics.com/brazil/imports/china",
    how: ["Marcas próprias e distribuidores com muitos SKUs e fornecedores em Shenzhen e Guangdong.", "Own brands and distributors with many SKUs and suppliers in Shenzhen and Guangdong.", "自有品牌与分销商，SKU 与深圳、广东供应商众多。"], secs: ["electronics", "appliances", "lighting"] },
  { k: "mach", flow: "imp", l: ["Máquinas e ferramentas", "Machinery and tools", "机械与工具"], v: "US$ 13,3 bi", vl: ["em máquinas e equipamentos mecânicos vindos da China", "of machinery and mechanical equipment from China", "自华进口机械设备"], src: "Trading Economics", url: "https://tradingeconomics.com/brazil/imports/china",
    how: ["Ferramentas, compressores e máquinas: linhas amplas com vários fabricantes chineses.", "Tools, compressors and machines: broad ranges from several Chinese makers.", "工具、压缩机与机械：品类广，多家中国厂商。"], secs: ["tools"] },
  { k: "veh", flow: "imp", l: ["Autopeças e motos", "Auto parts and motorcycles", "汽车零部件与摩托车"], v: "US$ 6,9 bi", vl: ["em veículos e peças vindos da China", "of vehicles and parts from China", "自华进口车辆及零部件"], src: "Trading Economics", url: "https://tradingeconomics.com/brazil/imports/china",
    how: ["Reposição de autopeças e motos montadas no Brasil com kits da China.", "Aftermarket auto parts and motorcycles assembled in Brazil from Chinese kits.", "汽车售后零部件，以及用中国套件在巴西组装的摩托车。"], secs: ["auto", "moto"] },
  { k: "home", flow: "imp", l: ["Casa, utilidades e têxteis", "Home goods and textiles", "家居用品与纺织"], v: "US$ 301 mi", vl: ["em têxteis para casa importados de jan. a jul. de 2025 (+16,2%), a China na frente", "of home textiles imported in Jan-Jul 2025 (+16.2%), China in the lead", "2025 年 1-7 月进口家纺（+16.2%），中国居首"], src: "fibre2fashion", url: "https://www.fibre2fashion.com/news/textile-news/brazil-s-home-textile-imports-surge-16-as-china-expands-lead-304995-newsdetails.htm",
    how: ["Varejo de utilidades e marcas próprias com muitos fornecedores pequenos.", "Home-goods retail and own brands with many small suppliers.", "家居零售与自有品牌，小供应商众多。"], secs: ["home"] },
  { k: "apparel", flow: "imp", l: ["Vestuário e tecidos", "Apparel and fabrics", "服装与面料"], v: "US$ 6,81 bi", vl: ["em importações têxteis e de confecção em 2025, lideradas por China, Índia, Bangladesh e Vietnã", "of textile and apparel imports in 2025, led by China, India, Bangladesh and Vietnam", "2025 年纺织服装进口额，中国、印度、孟加拉国和越南居前"], src: "Times Brasil", url: "https://timesbrasil.com.br/empresas-e-negocios/industria-textil-confeccao-avanca-2025-pressao-importacoes-2026/",
    how: ["Atacadistas de tecidos e marcas de moda com coleções curtas: pagam o fornecedor no mesmo dia e precisam travar o câmbio na cotação.", "Fabric wholesalers and fashion brands on short collections: they pay the supplier the same day and need FX locked at quote time.", "面料批发商与快时尚品牌：当天付款，需在报价时锁汇。"], secs: ["textiles"],
    lead: ["Ainda sem empresa com fonte pública de compra na China. Onde procurar: a lista de empresas importadoras do MDIC (capítulos 50 a 63 da NCM) e os expositores da Febratex.", "No company with a public China purchase source yet. Where to look: MDIC's list of importing companies (NCM chapters 50-63) and Febratex exhibitors.", "尚无公开来源证实自华采购的企业。线索：MDIC 进口企业名单（NCM 第 50-63 章）及 Febratex 展商。"] },
  { k: "inputs", flow: "imp", l: ["Fertilizantes e defensivos", "Fertilizer and crop chemicals", "化肥与农药"], v: "9,76 mi t", vl: ["de fertilizantes vieram da China de jan. a out. de 2025, mais US$ 6 bi em defensivos", "of fertilizer came from China in Jan-Oct 2025, plus US$6bn of crop chemicals", "2025 年 1-10 月自华进口化肥，另有 60 亿美元农药"], src: "CNA", url: "https://cnabrasil.org.br/noticias/boletim-insumos-cna-aponta-china-na-lideranca-de-vendas-de-fertilizantes-para-o-brasil",
    how: ["Formuladoras e importadoras médias que compram antes da safra.", "Mid-sized formulators and importers buying ahead of the season.", "在播种季前采购的中型制剂商与进口商。"], secs: ["agri"] },
  { k: "steel", flow: "imp", l: ["Aço", "Steel", "钢材"], v: "61,9%", vl: ["do aço laminado importado em 2025 veio da China (4,0 mi t)", "of rolled steel imported in 2025 came from China (4.0 Mt)", "2025 年进口轧材来自中国（400 万吨）"], src: "Diário do Comércio", url: "https://diariodocomercio.com.br/economia/importacao-aco-brasil-2025/",
    how: ["Distribuidores e centros de serviço de aço: cotas e antidumping mudam a conta de cada pedido.", "Steel distributors and service centres: quotas and anti-dumping change the maths of every order.", "钢材分销商与加工中心：配额与反倾销影响每笔订单的成本。"],
    lead: ["Ainda sem importador com fonte pública. Onde procurar: a lista de empresas importadoras do MDIC (capítulo 72 da NCM) e os importadores citados nos atos antidumping da Secex.", "No importer with a public source yet. Where to look: MDIC's list of importing companies (NCM chapter 72) and the importers named in Secex anti-dumping acts.", "尚无公开来源的进口商。线索：MDIC 进口企业名单（NCM 第 72 章）及 Secex 反倾销公告中列出的进口商。"],
    ex: { t: ["Antidumping sobre o aço laminado a quente chinês: US$ 221 a US$ 530 por tonelada, além dos impostos de importação", "Anti-dumping on Chinese hot-rolled steel: US$221 to US$530 a tonne, on top of import taxes", "对中国热轧钢征收反倾销税：每吨 221 至 530 美元，另加进口税"], src: "CNN Brasil", url: "https://cnnbrasil.com.br/infra/brasil-impoe-sobretaxa-de-ate-us-530-por-tonelada-ao-aco-chines" } },
  { k: "pharma", flow: "imp", l: ["Insumos farmacêuticos e químicos", "Pharma ingredients and chemicals", "医药原料与化工"], v: "~95%", vl: ["dos insumos farmacêuticos ativos usados no Brasil são importados, sobretudo da China e da Índia", "of the active pharmaceutical ingredients used in Brazil are imported, mostly from China and India", "巴西所用原料药大多进口，主要来自中国和印度"], src: "Abiquifi via ICTQ", url: "https://ictq.com.br/industria-farmaceutica/brasil-produz-apenas-5-dos-ifas-que-necessita",
    how: ["Farmacêuticas médias, genéricos e distribuidores químicos: compras recorrentes de insumos.", "Mid-sized drug makers, generics and chemical distributors: recurring buys of ingredients.", "中型药企、仿制药与化工分销商：经常性采购原料。"], ids: ["biomm"],
    lead: ["Mais contas: procurar entre associadas da Abiquifi e a lista de empresas importadoras do MDIC (capítulos 28 a 30 da NCM).", "More accounts: look among Abiquifi members and MDIC's list of importing companies (NCM chapters 28-30).", "更多客户：可在 Abiquifi 会员及 MDIC 进口企业名单（NCM 第 28-30 章）。"],
    ex: { t: ["Químicos: as importações vindas da China cresceram 153% de 2022 a 2024, segundo a Abiquim", "Chemicals: imports from China grew 153% from 2022 to 2024, per Abiquim", "化工：据 Abiquim，2022 至 2024 年自华进口增长 153%"], src: "Brazil Economy", url: "https://brazileconomy.com.br/entrevista/2025/12/sem-apoio-do-governo-a-industria-quimica-brasileira-nao-sobrevive-diz-ceo-abiquim/" } },
  { k: "drones", flow: "imp", l: ["Drones e máquinas agrícolas", "Farm drones and machinery", "农业无人机与机械"], v: "84%", vl: ["dos drones de pulverização no Brasil são da DJI", "of spraying drones in Brazil are DJI", "巴西植保无人机为大疆产品"], src: "Fórum Macau", url: "https://forumchinaplp.org.mo/en/economic_trade/view/9988",
    how: ["Revendas de drones e máquinas que fazem estoque antes da safra.", "Drone and machinery dealers stocking up before the season.", "在播种季前备货的无人机与农机经销商。"], ids: ["gohobby", "geoag"], },
  { k: "ecom", flow: "imp", l: ["E-commerce cross-border", "Cross-border e-commerce", "跨境电商"], v: "US$ 8 bi", vl: ["em vendas cross-border no Brasil em 2025, puxadas por vendedores chineses", "of cross-border sales in Brazil in 2025, driven by Chinese sellers", "2025 年巴西跨境电商规模，由中国卖家带动"], src: "NeoFeed", url: "https://neofeed.com.br/negocios/exclusivo-no-e-commerce-uma-nova-invasao-chinesa-esta-a-caminho-do-brasil/",
    how: ["Plataformas que repassam a vendedores na China, a preço de atacado.", "Platforms paying out to sellers in China, at wholesale prices.", "向中国卖家结算的平台，按批发价。"], secs: ["platform"] },
  { k: "trade", flow: "imp", l: ["Tradings (canal)", "Trading companies (channel)", "贸易公司（渠道）"], v: "40.059", vl: ["empresas importaram da China em 2024: cada trading traz muitas de uma vez", "companies imported from China in 2024: each trading company brings many at once", "家企业在 2024 年自华进口：每家贸易公司可一次带来多家"], src: "UFPel / CEBC", url: "https://wp.ufpel.edu.br/labgrima/2025/09/14/apesar-da-china-ser-o-maior-comprador-do-brasil-40-mil-empresas-brasileiras-importam-de-la-contra-menos-de-3-mil-que-exportam-revelando-enorme-desequilibrio-nas-trocas/",
    how: ["Importação por conta e ordem: um contrato, muitos importadores, receita dividida.", "Imports on behalf of clients: one contract, many importers, shared revenue.", "代理进口：一份合同、众多进口商、收入分成。"], secs: ["trading"] },
  // China pays Brazil (exports)
  { k: "iron", flow: "exp", l: ["Minério de ferro", "Iron ore", "铁矿石"], v: "US$ 27,1 bi", vl: ["vendidos à China em 2025; as três gigantes ficam fora, as médias entram", "sold to China in 2025; the three giants are out, mid-sized miners are in", "2025 年对华销售额；三大巨头除外，中型矿企是目标"], src: "Fazcomex", url: "https://www.fazcomex.com.br/comex/dados-das-exportacoes-para-a-china-em-2025/",
    how: ["Mineradoras médias que vendem por trading ou direto e recebem em USD.", "Mid-sized miners selling through traders or directly and paid in USD.", "通过贸易商或直销、以美元收款的中型矿企。"], ids: ["lhg"] },
  { k: "metals", flow: "exp", l: ["Manganês, níquel e lítio", "Manganese, nickel and lithium", "锰、镍与锂"], v: "26,5%", vl: ["do manganês exportado em 2025 foi para a China (US$ 204 mi no total); do níquel, 29,2% de US$ 1,02 bi", "of manganese exported in 2025 went to China (US$204M in all); of nickel, 29.2% of US$1.02bn", "2025 年锰出口流向中国（总额 2.04 亿美元）；镍为 10.2 亿美元中的 29.2%"], src: "ANM", url: "https://www.gov.br/anm/pt-br/assuntos/economia-mineral/publicacoes/sumario-mineral/sumario-mineral-brasileiro-2026/manganes-final.pdf",
    how: ["Poucos embarques grandes por ano, contratos de longo prazo com compradores chineses.", "A few large shipments a year, long-term contracts with Chinese buyers.", "每年少量大宗出货，与中国买家签长期合同。"], ids: ["sigma"],
    ex: { t: ["A Buritirama, que vendia manganês à China por contrato de 10 anos, teve falência decretada: fora até se confirmar o contrário", "Buritirama, which sold manganese to China on a 10-year contract, was declared bankrupt: out unless that changes", "曾以十年合同对华销售锰矿的 Buritirama 已被宣告破产：除非情况变化，否则排除"], src: "Diário do Comércio", url: "https://diariodocomercio.com.br/economia/justica-decreta-falencia-da-buritirama-mineracao/" } },
  { k: "ree", flow: "exp", l: ["Terras raras", "Rare earths", "稀土"], v: "~678 t", vl: ["vendidas à China em 2025, da mina de Minaçu (GO)", "sold to China in 2025, from the Minaçu (GO) mine", "2025 年自戈亚斯州米纳苏矿对华销售"], src: "Agência Pública", url: "https://apublica.org/2026/04/terras-raras-mineradora-em-goias-vira-negocio-bilionario/",
    how: ["Mercado pequeno e concentrado em poucas minas: poucos embarques, contratos longos em USD.", "A small market held by a few mines: few shipments, long contracts in USD.", "市场小且集中于少数矿山：出货少、以美元签长期合同。"], ids: ["serraverde"], },
  { k: "stone", flow: "exp", l: ["Rochas ornamentais", "Ornamental stone", "装饰石材"], v: "US$ 260 mi", vl: ["em rochas exportadas para a China em 2025; 55% do Espírito Santo", "of stone exported to China in 2025; 55% from Espírito Santo", "2025 年对华出口石材；55% 来自圣埃斯皮里图州"], src: "Fórum Macau", url: "https://forumchinaplp.org.mo/en/economic_trade/view/9600",
    how: ["Pedreiras e serrarias médias do ES e de MG: muitos embarques de blocos por ano.", "Mid-sized quarries and sawmills in ES and MG: many block shipments a year.", "圣埃斯皮里图州与米纳斯州的中型石矿与加工厂：每年多批荒料出货。"], ids: ["verzu", "magban", "decolores"] },
  { k: "gems", flow: "exp", l: ["Pedras preciosas e joias", "Gemstones and jewellery", "宝石与珠宝"], v: "28", vl: ["empresas de gemas na missão Precious Brazil (IBGM e ApexBrasil) para vender na Ásia", "gem companies on the Precious Brazil mission (IBGM and ApexBrasil) to sell in Asia", "家宝石企业参加 Precious Brazil 团（IBGM 与 ApexBrasil）开拓亚洲"], src: "Diário do Comércio", url: "https://diariodocomercio.com.br/negocios/empreserios-joias-pedras-preciosas-oportunidade-mercado-asiatico/",
    how: ["Lotes pequenos e frequentes, muito via Hong Kong.", "Small, frequent lots, much of it via Hong Kong.", "小批量、高频次，多经香港。"],
    lead: ["Ainda sem empresa com fonte pública de venda à China. Onde procurar: os expositores do pavilhão Brasil na feira de Hong Kong (IBGM e ApexBrasil) e a feira FIPP, em Teófilo Otoni.", "No company with a public China sales source yet. Where to look: the Brazil pavilion exhibitors at the Hong Kong fair (IBGM and ApexBrasil) and the FIPP fair in Teófilo Otoni.", "尚无公开来源证实对华销售的企业。线索：香港展巴西馆展商（IBGM 与 ApexBrasil）及特奥菲洛奥托尼 FIPP 展。"],
    ex: { t: ["Teófilo Otoni (MG) exporta águas-marinhas, turmalinas e alexandritas para EUA, Alemanha, China, Japão e mais 26 países", "Teófilo Otoni (MG) exports aquamarines, tourmalines and alexandrites to the US, Germany, China, Japan and 26 more countries", "特奥菲洛奥托尼（米纳斯州）向美、德、中、日等 30 个国家出口海蓝宝、碧玺和变石"], src: "Estado de Minas", url: "https://www.em.com.br/emfoco/2026/07/27/capital-mundial-das-pedras-preciosas-exporta-aguas-marinhas-turmalinas-e-alexandritas-para-os-estados-unidos-alemanha-china-japao-e-outros-26-paises-e-concentra-o-maior-polo-de-lapidacao-da-americ/" } },
  { k: "beef", flow: "exp", l: ["Carne bovina", "Beef", "牛肉"], v: "66", vl: ["frigoríficos habilitados para a China em 05/2026", "plants cleared for China in 05/2026", "2026 年 5 月获准对华出口的工厂"], src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/agro/china-reabre-tres-frigorificos-brasileiros-de-carne-bovina/",
    how: ["Frigoríficos médios habilitados: embarques semanais e cota chinesa.", "Mid-sized cleared plants: weekly shipments and a Chinese quota.", "获准的中型肉厂：每周出货，受中方配额约束。"], ids: ["frisa", "bonmart", "frigol", "minerva"] },
  { k: "poultry", flow: "exp", l: ["Frango e suínos", "Chicken and pork", "鸡肉与猪肉"], v: "47", vl: ["frigoríficos de aves reabilitados pela China em 11/2025", "poultry plants cleared again by China in 11/2025", "2025 年 11 月中国恢复资质的禽肉工厂"], src: "Viva", url: "https://viva.com.br/noticias/china-reabilita-47-frigorificos-de-aves-do-brasil-para-exportacao.html",
    how: ["Cooperativas e frigoríficos do Sul. A China cortou 33,9% das compras de carne suína em 2025.", "Co-ops and plants in the South. China cut pork purchases by 33.9% in 2025.", "南部合作社与肉厂。2025 年中国猪肉采购减少 33.9%。"], ids: ["cvale", "lar", "aurora"] },
  { k: "fish", flow: "exp", l: ["Pescados", "Fish and seafood", "水产品"], v: "US$ 17 bi", vl: ["em pescado importado pela China em 2025 (4,4 mi t); um protocolo de 04/2025 abriu a China a todo pescado de captura do Brasil", "of seafood imported by China in 2025 (4.4 Mt); a 04/2025 protocol opened China to all of Brazil's wild-caught fish", "2025 年中国进口水产品（440 万吨）；2025 年 4 月议定书向巴西全部捕捞水产品开放中国市场"], src: "Mapa (adido em Pequim)", url: "https://www.gov.br/agricultura/pt-br/assuntos/relacoes-internacionais/adidos-agricolas/china/CHINABRASILORIGEMESABOR_PROMOODOPESCADOEXTRATIVOBRASILEIRONACHINA.pdf",
    how: ["Pesqueiras do Nordeste, do Norte e do Sul habilitando plantas: contêineres congelados, em USD.", "Fisheries in the Northeast, North and South getting plants cleared: frozen containers, in USD.", "东北部、北部与南部渔业企业正在申请工厂资质：冷冻集装箱出货，以美元结算。"], ids: ["copacol", "netuno", "cvale"],
    lead: ["Mais contas: os estabelecimentos habilitados para a China na lista do Mapa e as associadas da Abipesca.", "More accounts: the plants cleared for China on Mapa's list and Abipesca members.", "更多客户：农业部对华注册企业名单及 Abipesca 会员。"],
    ex: { t: ["A Abipesca quer ampliar a lista de pescados vendidos à China, com peixes da Bacia Amazônica, e projeta alta de 20% nas exportações", "Abipesca wants to widen the list of fish sold to China, with Amazon-basin species, and projects 20% export growth", "Abipesca 希望扩大对华水产品种类（含亚马孙流域鱼类），预计出口增长 20%"], src: "Times Brasil", url: "https://timesbrasil.com.br/brasil/brasil-se-prepara-para-vender-mais-pescado-a-china-e-projeta-alta-de-20-nas-exportacoes-diz-presidente-da-abipesca/" } },
  { k: "soy", flow: "exp", l: ["Soja", "Soybeans", "大豆"], v: "US$ 34,5 bi", vl: ["em soja vendida à China em 2025 (85,5 mi t): 73,6% de toda a soja que a China importou", "of soy sold to China in 2025 (85.5 Mt): 73.6% of all the soy China imported", "2025 年对华大豆销售（8550 万吨）：占中国大豆进口的 73.6%"], src: "Forbes Agro", url: "https://forbes.com.br/forbesagro/2026/01/brasil-detem-736-do-mercado-de-soja-na-china-em-ano-de-recorde-historico/",
    how: ["As grandes tradings embarcam quase tudo e têm tesouraria própria: são referência. O alvo são cooperativas e exportadoras médias que vendem lotes à China em USD.", "The big traders ship almost all of it and run their own treasury: they are a reference. The target is co-ops and mid-sized exporters selling lots to China in USD.", "大型贸易商几乎包揽出口并自有资金部：作为参照。目标是以美元向中国销售的合作社与中型出口商。"], ids: ["amaggi"],
    cos: [{ n: "COFCO International", d: ["trading chinesa que compra soja direto no Brasil e embarca à China", "Chinese trader that buys soy directly in Brazil and ships it to China", "在巴西直接采购大豆并运往中国的中资贸易商"], src: "Monitor Mercantil", url: "https://monitormercantil.com.br/china-recebe-primeiro-lote-de-soja-livre-de-desmatamento-do-brasil/", big: true }],
    lead: ["Cooperativas e exportadoras médias: a lista de empresas exportadoras do MDIC (capítulo 12 da NCM) e os line-ups dos portos de Paranaguá e Santos.", "Co-ops and mid-sized exporters: MDIC's list of exporting companies (NCM chapter 12) and the Paranaguá and Santos port line-ups.", "合作社与中型出口商：MDIC 出口企业名单（NCM 第 12 章）及巴拉那瓜、桑托斯港船期表。"] },
  { k: "grain", flow: "exp", l: ["Milho (DDG), sorgo e gergelim", "Corn DDG, sorghum and sesame", "玉米 DDG、高粱与芝麻"], v: "879 mil t", vl: ["de DDG exportados em 2025; a China abriu em 05/2025 e recebeu a 1ª carga em 02/2026", "of DDG exported in 2025; China opened in 05/2025 and got the first cargo in 02/2026", "2025 年 DDG 出口量；中国于 2025 年 5 月开放，2026 年 2 月首船抵华"], src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/agro/brasil-envia-primeira-carga-de-ddg-para-a-china/",
    how: ["Usinas de etanol de milho (DDG), exportadoras de sorgo, gergelim e grãos especiais: cargas frequentes, em USD.", "Corn-ethanol plants (DDG) and exporters of sorghum, sesame and specialty grains: frequent cargoes, in USD.", "玉米乙醇厂（DDG）及高粱、芝麻与特种粮出口商：出货频繁，以美元结算。"], ids: ["inpasa", "fs", "amaggi"],
    cos: [{ n: "COFCO International", d: ["fez o primeiro embarque de sorgo do Brasil para a China", "made the first sorghum shipment from Brazil to China", "完成巴西对华首船高粱出口"], src: "Notícias Agrícolas", url: "https://www.noticiasagricolas.com.br/noticia/426737", big: true }],
    ex: { t: ["Gergelim: 249 mil t embarcadas pelo terminal TCP de jan. a set. de 2025 (+184%), a China como principal destino", "Sesame: 249,000 t shipped through the TCP terminal in Jan-Sep 2025 (+184%), China the main market", "芝麻：2025 年 1-9 月经 TCP 码头出运 24.9 万吨（+184%），中国为主要目的地"], src: "Revista Cultivar", url: "https://revistacultivar.com.br/noticias/tcp-lidera-embarques-de-gergelim-e-feijao-no-brasil" } },
  { k: "sugar", flow: "exp", l: ["Açúcar", "Sugar", "食糖"], v: "4,74 mi t", vl: ["de açúcar foram para a China em 2025 (+56,9%): o maior destino", "of sugar went to China in 2025 (+56.9%): the top market", "2025 年对华出口食糖（+56.9%）：第一大目的地"], src: "Band", url: "https://www.band.com.br/agro/noticias/exportacao-de-acucar-em-2025-e-a-2-maior-da-historia-202601151621",
    how: ["Usinas e grupos médios do Centro-Sul que vendem açúcar VHP: poucos navios grandes por ano, em USD.", "Mid-sized mills and groups in the Centre-South selling VHP sugar: a few large ships a year, in USD.", "中南部销售 VHP 原糖的中型糖厂与集团：每年少量大船，以美元结算。"], ids: ["tereos"],
    cos: [{ n: "COFCO International", d: ["comprou duas usinas de açúcar da Bunge no Brasil em 09/2026", "bought two of Bunge's sugar mills in Brazil in 09/2026", "2026 年 9 月收购邦吉在巴西的两家糖厂"], src: "Novacana", url: "https://www.novacana.com/noticias/cofco-acerta-compra-duas-usinas-acucar-bunge-brasil-010926", big: true }], },
  { k: "cotton", flow: "exp", l: ["Algodão", "Cotton", "棉花"], v: "770,5 mil t", vl: ["de algodão foram para a China na safra 2025/26 (cerca de 23%): o maior destino", "of cotton went to China in the 2025/26 season (about 23%): the top market", "2025/26 年度对华出口棉花（约 23%）：第一大目的地"], src: "Revista Cultivar / Abrapa", url: "https://revistacultivar.com.br/noticias/abrapa-aponta-exportacoes-recordes-no-algodao-2025-26",
    how: ["Produtores e algodoeiras do MT, da BA e de GO com contratos em USD: poucas cargas grandes por safra.", "Growers and gins in MT, BA and GO with USD contracts: a few large cargoes per season.", "马托格罗索、巴伊亚、戈亚斯州的种植商与轧花厂，以美元签约：每季少量大批出货。"], ids: ["slc"], },
  { k: "coffee", flow: "exp", l: ["Café", "Coffee", "咖啡"], v: "183", vl: ["empresas brasileiras habilitadas pela China para exportar café", "Brazilian companies cleared by China to export coffee", "家巴西企业获中国批准出口咖啡"], src: "InfoMoney", url: "https://www.infomoney.com.br/economia/cafe-china-habilita-183-empresas-brasileiras-para-exportacao/",
    how: ["Cooperativas e exportadoras de cafés especiais abrindo a China.", "Co-ops and specialty-coffee exporters opening up China.", "正在开拓中国市场的合作社与精品咖啡出口商。"], ids: ["expocacer", "cooxupe"] },
  { k: "fruit", flow: "exp", l: ["Frutas", "Fruit", "水果"], v: "US$ 484 mi", vl: ["em uvas frescas importadas pela China em 2023; a uva brasileira entrou em 11/2024, o melão em 2019", "of fresh grapes imported by China in 2023; Brazilian grapes got in in 11/2024, melons in 2019", "2023 年中国进口鲜葡萄；巴西葡萄 2024 年 11 月准入，甜瓜 2019 年准入"], src: "Mapa", url: "https://www.gov.br/agricultura/pt-br/assuntos/relacoes-internacionais/adidos-agricolas/china/CHINAABERTURADOMERCADOCHINSPARAASEXPORTAESBRASILEIRASDEUVASFRESCASOPORTUNIDADESPARAAINDSTRIA.pdf",
    how: ["Produtores do Vale do São Francisco e do Nordeste: contêineres refrigerados toda semana.", "Growers in the São Francisco Valley and the Northeast: reefer containers every week.", "圣弗朗西斯科河谷与东北部种植商：每周冷柜出货。"], ids: ["famosa"] },
  { k: "tobacco", flow: "exp", l: ["Tabaco", "Tobacco", "烟草"], v: "US$ 577 mi", vl: ["em tabaco vendido à China em 2025, o 2º destino; 7 empresas do SindiTabaco exportam para lá", "of tobacco sold to China in 2025, the No. 2 market; 7 SindiTabaco companies export there", "2025 年对华烟草销售，第二大目的地；7 家 SindiTabaco 企业对华出口"], src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/agro/tabaco-brasileiro-reforca-acoes-para-exportacao-a-china/",
    how: ["Exportadoras de folha do RS e de SC: uma safra por ano e embarques em USD.", "Leaf exporters in RS and SC: one crop a year and shipments in USD.", "南里奥格兰德与圣卡塔琳娜州的烟叶出口商：每年一季，以美元出货。"], ids: ["cbt"],
    ex: { t: ["KYC reforçado: reportagens da OCCRP e do Intercept levantaram questões trabalhistas nessa cadeia", "Enhanced KYC: OCCRP and The Intercept reporting raised labour concerns in this chain", "加强 KYC：OCCRP 与 The Intercept 的报道指出该链条存在劳工问题"], src: "OCCRP", url: "https://www.occrp.org/en/project/china-tobacco-goes-global/china-tobacco-very-discreetly-becomes-leaf-buying-powerhouse-in-brazil" } },
  { k: "leather", flow: "exp", l: ["Couro", "Leather", "皮革"], v: "US$ 206 mi", vl: ["em couro vendidos à China e Hong Kong de jan. a jul. de 2025 (31,2% do total)", "of leather sold to China and Hong Kong in Jan-Jul 2025 (31.2% of the total)", "2025 年 1-7 月对中国内地及香港销售皮革（占 31.2%）"], src: "Economic News Brasil", url: "https://economicnewsbrasil.com.br/2025/08/22/exportacao-couro-brasil-2025",
    how: ["Curtumes médios do RS, SP e GO: embarques frequentes em USD.", "Mid-sized tanneries in RS, SP and GO: frequent shipments in USD.", "南里奥格兰德、圣保罗、戈亚斯州的中型制革厂：频繁以美元出货。"], ids: ["jbscouros"],
    lead: ["Curtumes médios: a lista de empresas exportadoras do MDIC (capítulo 41 da NCM), por estado.", "Mid-sized tanneries: MDIC's list of exporting companies (NCM chapter 41), by state.", "中型制革厂：MDIC 出口企业名单（NCM 第 41 章），按州筛选。"] },
  { k: "pulp", flow: "exp", l: ["Celulose", "Pulp", "纸浆"], v: "US$ 3,3 bi", vl: ["em celulose vendida à China em 2025: o maior destino", "of pulp sold to China in 2025: the top market", "2025 年对华纸浆销售：第一大目的地"], src: "Fazcomex", url: "https://www.fazcomex.com.br/comex/exportacao-de-celulose/",
    how: ["Poucas produtoras grandes, com tesouraria própria: fit baixo para conta direta, útil como referência de volume e preço.", "A few large producers with their own treasury: a weak fit as direct accounts, useful as a volume and price reference.", "少数大型生产商、自有资金部：作为直接客户匹配度低，可作量价参照。"],
    cos: [{ n: "Suzano", d: ["cerca de 40% das vendas vão para a China", "about 40% of its sales go to China", "约 40% 的销售流向中国"], src: "Bloomberg Línea", url: "https://www.bloomberglinea.com.br/negocios/suzano-aposta-em-diversificacao-para-enfrentar-guerra-comercial-entre-eua-e-china/", big: true }] },
];
/** Brazil⇄China trade we leave out on purpose: giants with their own FX desks. */
export const SEG_OUT: { t: L3; src?: string; url?: string }[] = [
  { t: ["Petróleo bruto: US$ 15,1 bi vendidos à China no 1º semestre de 2026 (+62%), 54% do petróleo exportado. Petrobras e petroleiras globais têm mesa de câmbio própria.", "Crude oil: US$15.1bn sold to China in H1 2026 (+62%), 54% of oil exports. Petrobras and the global oil majors run their own FX desks.", "原油：2026 年上半年对华销售 151 亿美元（+62%），占石油出口 54%。巴西国家石油公司与国际石油公司自有外汇团队。"], src: "Canal Rural", url: "https://www.canalrural.com.br/economia/exportacoes-de-petroleo-do-brasil-para-a-china-batem-recorde-no-primeiro-semestre/" },
  { t: ["As três gigantes do minério de ferro, a COFCO e as produtoras de celulose aparecem acima só como referência. Grandes brasileiras com fluxo comprovado com a China (Amaggi, Minerva, Aurora, Tereos, SLC) entram como contas estratégicas, com a nota de que têm mesa de câmbio própria: o alvo principal continua sendo a empresa média.", "The three iron-ore giants, COFCO and the pulp producers appear above only as a reference. Large Brazilian firms with proven China flows (Amaggi, Minerva, Aurora, Tereos, SLC) are strategic accounts, flagged as having their own FX desks: the main target is still the mid-sized firm.", "三大铁矿巨头、中粮国际及纸浆生产商仅作参照列出。与中国有实证往来的巴西大型企业（Amaggi、Minerva、Aurora、Tereos、SLC）列为战略客户，并标注其自有外汇团队：主要目标仍是中型企业。"] },
];
export const inSeg = (p: Prospect, g: Segment) => !!(g.ids?.includes(p.id) || g.secs?.includes(p.sector));
export const segOf = (p: Prospect) => SEGMENTS.find((g) => inSeg(p, g));

// ========== DECISION MAKERS ==========
/** People named in public news, with the source and its date. Titles change: confirm on LinkedIn before any contact. Professional information only (LGPD). */
export interface Person { n: string; r: L3; src: string; url: string; d?: string }
const ce = (pt: string, en: string, zh: string): L3 => [pt, en, zh];
export const PEOPLE: Record<string, Person[]> = {
  fotus: [{ n: "José João Cunha Filho", r: ce("Fundador e CEO", "Founder and CEO", "创始人兼 CEO"), src: "Folha Vitória", url: "https://www.folhavitoria.com.br/entrevistas/jose-joao-cunha-filho-a-fotus-se-tornou-muito-maior-do-que-esperava/" }],
  takao: [{ n: "Fátima Soares", r: ce("CEO e fundadora (outra fonte cita outro nome: confirmar)", "CEO and founder (another source names someone else: confirm)", "CEO 兼创始人（另有来源称他人：需确认）"), src: "Mecânica Online", url: "https://mecanicaonline.com.br/2025/04/takao-celebra-15-anos-com-maior-participacao-na-automec-2025-e-aposta-em-interatividade-e-lancamentos/", d: "2025-04" }],
  adias: [{ n: "Bruno Dias, Rafael Dias", r: ce("Família fundadora", "Founding family", "创始家族"), src: "Brazil Economy", url: "https://brazileconomy.com.br/empresas/2025/05/adias-sol-ar-mira-faturamento-de-r-1-bilhao-servicos-financeiros-e-parceria-global/", d: "2025-05" },
    { n: "Eduardo Klepacz", r: ce("Sócio", "Partner", "合伙人"), src: "Brazil Economy", url: "https://brazileconomy.com.br/empresas/2025/05/adias-sol-ar-mira-faturamento-de-r-1-bilhao-servicos-financeiros-e-parceria-global/", d: "2025-05" }],
  aldo: [{ n: "Antonio Nuno Verças", r: ce("CEO (anúncio de 2023: confirmar)", "CEO (announced in 2023: confirm)", "CEO（2023 年公布：需确认）"), src: "TI Inside", url: "https://tiinside.com.br/en/03/05/2023/aldo-solar-anuncia-antonio-nuno-vercas-como-o-novo-ceo-da-empresa/", d: "2023-05" }],
  lojasmel: [{ n: "Manuel Cruz, Maria Elena", r: ce("Casal fundador; a rede é gerida pela família", "Founding couple; the family runs the chain", "创始夫妇；家族经营"), src: "Mercado & Consumo", url: "https://mercadoeconsumo.com.br/07/08/2022/noticias-varejo/o-avanco-da-lojas-mel-que-vende-de-tudo-no-metro-de-sp-e-ja-chegou-a-56-lojas/", d: "2022-08" }],
  intelbras: [{ n: "Henrique Fernandez", r: ce("CEO desde 04/2025", "CEO since 04/2025", "2025 年 4 月起任 CEO"), src: "Intelbras RI", url: "https://ri.intelbras.com.br/en/corporate-governance/board-of-directors-and-executive-board" }],
  positivo: [{ n: "Hélio Rotenberg", r: ce("Fundador e CEO", "Founder and CEO", "创始人兼 CEO"), src: "Positivo RI", url: "https://ri.positivotecnologia.com.br/en/corporate-governance/administration/" },
    { n: "Fabio Faigle", r: ce("Diretor financeiro (CFO)", "CFO", "首席财务官"), src: "Acionista", url: "https://acionista.com.br/positivo-posi3-antecipa-entrevista-sobre-resultados-para-18h30/", d: "2026-11" }],
  multi: [{ n: "André Poroger", r: ce("CEO", "CEO", "CEO"), src: "Acionista", url: "https://acionista.com.br/grupo-multi-mlas3-define-novo-comando-financeiro-andre-poroger-segue-como-ceo/", d: "2026-02" }],
  britania: [{ n: "Sergio Pacheco", r: ce("Diretor financeiro e de TI", "Finance and IT director", "财务与 IT 总监"), src: "Baguete", url: "https://www.baguete.com.br/noticias/britania-adota-s-4-hana-na-nuvem-privada", d: "2026-10" }],
  sertrading: [{ n: "Alfredo de Goeye", r: ce("Fundador e CEO", "Founder and CEO", "创始人兼 CEO"), src: "Monitor Mercantil", url: "https://monitormercantil.com.br/btg-pactual-compra-100-da-sertrading/" }],
  shein: [{ n: "Felipe Feistler", r: ce("Presidente no Brasil", "Head of Brazil", "巴西区总裁"), src: "Times Brasil", url: "https://timesbrasil.com.br/brasil/shein-apoia-fim-da-taxa-das-blusinhas-e-ve-medida-como-grande-vitoria-para-o-consumidor/", d: "2026-05" }],
  sigma: [{ n: "Ana Cabral", r: ce("Copresidente do conselho e CEO", "Co-chair and CEO", "联席董事长兼 CEO"), src: "Barchart", url: "https://www.barchart.com/story/news/370371/sigma-lithium-co-chairperson-and-ceo-to-present-at-2026-bmo-global-metals-mining-conference-provides-production-guidance", d: "2026-02" }],
  frigol: [{ n: "Luciano Pascon", r: ce("CEO (voltou em 01/2025)", "CEO (back since 01/2025)", "CEO（2025 年 1 月回任）"), src: "Bloomberg Línea", url: "https://www.bloomberglinea.com.br/agro/frigol-mira-receita-acima-de-r-75-bi-em-2027-com-exportacoes-alem-da-china-diz-ceo/" }],
  cvale: [{ n: "Alfredo Lang", r: ce("Presidente", "President", "总裁"), src: "Canal Rural", url: "https://www.canalrural.com.br/nacional/c-vale-marca-data-para-pagamento-de-r-2744-milhoes-em-sobras-aos-associados/" },
    { n: "Edio José Schreiner", r: ce("CEO", "CEO", "CEO"), src: "O Presente Rural", url: "https://opresenterural.com.br/c-vale-anuncia-novo-ceo/" }],
  lar: [{ n: "Irineo da Costa Rodrigues", r: ce("Diretor-presidente", "Chief executive", "总裁"), src: "Revista Lar", url: "https://www.lar.ind.br/wp-content/uploads/2026/01/REVISTA-LAR-ED-103-compactado.pdf", d: "2026-01" }],
  nortox: [{ n: "Romeu Stanguerlin", r: ce("Diretor-presidente desde 01/2026", "Chief executive since 01/2026", "2026 年 1 月起任总裁"), src: "Revista Cultivar", url: "https://revistacultivar.com.br/noticias/nortox-anuncia-romeu-stanguerlin-como-diretor-presidente", d: "2026-01" },
    { n: "Humberto Amaral", r: ce("Fundador, presidente do conselho", "Founder, board chair", "创始人、董事长"), src: "Revista Cultivar", url: "https://revistacultivar.com.br/noticias/nortox-anuncia-romeu-stanguerlin-como-diretor-presidente", d: "2026-01" }],
  agriconnection: [{ n: "Rafael Almeida", r: ce("Diretor", "Director", "总监"), src: "Revista Cultivar", url: "https://revistacultivar.com.br/index.php/noticias/agriconnection-amplia-operacao-de-fertilizantes-no-brasil" }],
  cooxupe: [{ n: "Carlos Augusto Rodrigues de Melo", r: ce("Presidente", "President", "总裁"), src: "Forbes Brasil", url: "https://forbes.com.br/forbes-agro/2026/03/cooxupe-preve-elevar-recebimentos-de-cafe-em-2026/", d: "2026-03" }],
  inpasa: [{ n: "Gustavo Mariano Oliveira", r: ce("Vice-presidente de trading", "VP of trading", "贸易副总裁"), src: "Reuters via Yahoo", url: INPASA_R }],
  fs: [{ n: "Victor Trenti", r: ce("Diretor comercial", "Commercial director", "商务总监"), src: "Revista Cultivar", url: FS_DDG, d: "2026-02" }],
  aurora: [{ n: "Neivor Canton", r: ce("Presidente", "President", "总裁"), src: "Giro News", url: "https://gironews.com/informacoes-de-fornecedores/canton-na-presidencia-61593/", d: "2025-05" }],
  minerva: [{ n: "Fernando Queiroz", r: ce("CEO", "CEO", "首席执行官"), src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/agro/minerva-projeta-maior-rentabilidade-com-china-apesar-das-cotas/", d: "2026-05" },
    { n: "Edison Ticle", r: ce("CFO", "CFO", "首席财务官"), src: "CNN Brasil", url: "https://www.cnnbrasil.com.br/agro/minerva-projeta-maior-rentabilidade-com-china-apesar-das-cotas/", d: "2026-05" }],
  copacol: [{ n: "Valter Pitol", r: ce("Diretor-presidente", "CEO", "总裁"), src: "Times Brasil", url: "https://timesbrasil.com.br/empresas-e-negocios/copacol-registra-faturamento-de-r-111-bilhoes-em-2025/", d: "2026-02" }],
  tereos: [{ n: "André Lacerda", r: ce("Diretor-presidente no Brasil (desde 12/2026)", "CEO, Brazil (since 12/2026)", "巴西业务总裁（2026 年 12 月起）"), src: "Forbes Agro", url: "https://forbes.com.br/forbes-agro/2026/12/tereos-nomeia-andre-lacerda-como-diretor-presidente-das-operacoes-no-brasil/", d: "2026-12" }],
  slc: [{ n: "Aurélio Pavinato", r: ce("CEO", "CEO", "首席执行官"), src: "Forbes Agro", url: "https://forbes.com.br/forbesagro/2025/03/para-ceo-da-slc-guerra-comercial-cria-cenario-positivo-para-graos-do-brasil/", d: "2025-03" }],
  amaggi: [{ n: "Judiney Carvalho", r: ce("CEO", "CEO", "首席执行官"), src: "AgFeed", url: "https://agfeed.com.br/tag/judiney-carvalho-de-souza/", d: "2025" }],
  serraverde: [{ n: "Ricardo Grossi", r: ce("Presidente da operação no Brasil", "President, Brazil operation", "巴西业务总裁"), src: "Jornal Opção", url: "https://www.jornalopcao.com.br/ultimas-noticias/apos-empresa-dos-eua-comprar-serra-verde-presidente-diz-que-trabalho-na-mina-em-goias-ainda-tera-lideranca-local-817925/", d: "2026-04" },
    { n: "Thras Moraitis", r: ce("CEO do grupo", "Group CEO", "集团首席执行官"), src: "Jornal Opção", url: "https://www.jornalopcao.com.br/ultimas-noticias/apos-empresa-dos-eua-comprar-serra-verde-presidente-diz-que-trabalho-na-mina-em-goias-ainda-tera-lideranca-local-817925/", d: "2026-04" }],
  biomm: [{ n: "Guilherme Maradei", r: ce("Presidente (desde 01/2026)", "CEO (since 01/2026)", "总裁（2026 年 1 月起）"), src: "Diário do Comércio", url: "https://diariodocomercio.com.br/negocios/biomm-novo-presidente-2026/" }],
  gohobby: [{ n: "Adriano Buzaid", r: ce("CEO", "CEO", "首席执行官"), src: "Monitor Mercantil", url: "https://monitormercantil.com.br/empresario-brasileiro-pretende-expandir-uso-de-drones-chineses-na-producao-agricola-do-brasil/" }],
};
/** Roles to look for on LinkedIn, by account type. */
export const ROLE_Q: Record<"imp" | "exp" | "channel" | "platform", L3[]> = {
  imp: [ce("Diretor financeiro", "CFO", "财务总监"), ce("Comércio exterior", "Foreign trade", "外贸"), ce("Importação", "Imports", "进口"), ce("Tesouraria", "Treasury", "资金")],
  exp: [ce("Diretor financeiro", "CFO", "财务总监"), ce("Exportação", "Exports", "出口"), ce("Câmbio", "FX", "外汇"), ce("Trading", "Trading", "贸易")],
  channel: [ce("Diretor comercial", "Head of sales", "商务总监"), ce("Parcerias", "Partnerships", "合作"), ce("Câmbio", "FX", "外汇")],
  platform: [ce("Cross-border", "Cross-border", "跨境"), ce("Pagamentos", "Payments", "支付"), ce("Seller", "Seller", "卖家")],
};
export const roleKey = (p: Prospect) => (p.tier === "channel" ? "channel" : p.tier === "platform" ? "platform" : isExp(p) ? "exp" : "imp");
/** LinkedIn people search: opens in the user's own browser and session. We never fetch or store LinkedIn data. */
export const liSearch = (company: string, role: string) => "https://www.linkedin.com/search/results/people/?keywords=" + encodeURIComponent(role + " " + company);

// ========== HOW WE CALCULATE ==========
/** Long-tail conversion: the % of off-radar importers we capture (the "cap" slider). */
export const monthly = (yearly: number) => yearly / 12;

// ========== STATE ==========
export type Stage = "new" | "research" | "contacted" | "meeting" | "pilot" | "won" | "lost";
export const STAGES: { k: Stage; l: L3; p: number }[] = [
  { k: "new", l: ["Novo", "New", "新线索"], p: 0.05 }, { k: "research", l: ["Pesquisar", "Research", "调研中"], p: 0.1 }, { k: "contacted", l: ["Contatado", "Contacted", "已联系"], p: 0.15 },
  { k: "meeting", l: ["Reunião", "Meeting", "会议"], p: 0.3 }, { k: "pilot", l: ["Piloto", "Pilot", "试点"], p: 0.6 }, { k: "won", l: ["Ganho", "Won", "已签约"], p: 1 }, { k: "lost", l: ["Perdido", "Lost", "已流失"], p: 0 },
];
export type Pri = "high" | "normal" | "low";
export interface Brief { at: number; md: string; src: { url: string; title: string }[]; model: string }
/** Revenue assumptions and ICP weights the team can tune on the page. take = % per payment (null = the console's BRL→USD + USD→CNY spreads); ticket = average payment, US$ thousands. */
/** vpos: where in each volume range we count (0 low, 0.5 middle, 1 high). tail/cap: long-tail importers off the radar (% of Brazil's China imports) and the % of that we capture. */
export interface Model { take: number | null; share: number; ticket: number; w: Record<FactorK, number>; vpos: number; tail: number; cap: number }
export interface RadarState { st: Record<string, Stage>; pri: Record<string, { v: Pri; by: Actor; at: number; why?: string }>; notes: Record<string, Note[]>; added: Prospect[]; briefs: Record<string, Brief>; ppl?: Record<string, Brief>; lastScan?: number; m?: Partial<Model> }
export function radar(): RadarState {
  if (!app.S.radar) app.S.radar = { st: {}, pri: {}, notes: {}, added: [], briefs: {} };
  return app.S.radar;
}
export const W1: Record<FactorK, number> = { china: 1, freq: 1, size: 1, sector: 1, geo: 1, urgency: 1 };
export const DEF_SHARE = 25, DEF_TICKET = 50, DEF_VPOS = 0.5, DEF_TAIL = 15, DEF_CAP = 3;
export function model(): Model { const m = radar().m || {}; return { take: m.take ?? null, share: m.share ?? DEF_SHARE, ticket: m.ticket ?? DEF_TICKET, w: { ...W1, ...(m.w || {}) }, vpos: m.vpos ?? DEF_VPOS, tail: m.tail ?? DEF_TAIL, cap: m.cap ?? DEF_CAP }; }
let saveT: ReturnType<typeof setTimeout> | undefined;
/** Live while dragging: re-render now, save shortly after. */
export function setModel(p: Partial<Model>) { const r = radar(); r.m = { ...model(), ...p }; rerender(); clearTimeout(saveT); saveT = setTimeout(save, 400); }
export const resetWeights = () => setModel({ w: { ...W1 } });
/** A payment to China runs BRL → USD, then USD → CNY, so both spreads apply (as in the console's quote). */
export const consoleTake = () => app.S.routes["BRL-USD"].spread + app.S.routes["USD-CNY"].spread;
export const takeRate = () => model().take ?? consoleTake();
export const usdBrl = () => app.S.routes["BRL-USD"].mid;
const feeIn = (k: "BRL-USD" | "USD-CNY") => { const r = app.S.routes[k]; return r.feeCcy === "BRL" ? r.fee : r.feeCcy === "USD" ? r.fee * usdBrl() : (r.fee / app.S.routes["USD-CNY"].mid) * usdBrl(); };
/** Fixed fees per payment to China in BRL: the console's BRL→USD fee plus its USD→CNY fee. */
export const feePerPay = () => feeIn("BRL-USD") + feeIn("USD-CNY");

export const all = (): Prospect[] => [...BASE, ...MORE, ...PLATFORMS, ...radar().added];
export const byId = (id: string | null | undefined) => all().find((p) => p.id === id);
/** Fit 0-100 = weighted share of the six factors' points. With all weights at 1 it is the plain sum. */
export const fit = (p: Prospect) => { const w = model().w; let a = 0, b = 0; FACTORS.forEach((f) => { a += w[f.k] * Math.min(f.max, Math.max(0, p.f[f.k] || 0)); b += w[f.k] * f.max; }); return b ? Math.min(100, Math.round((100 * a) / b)) : 0; };
const SIZE_VOL: Record<string, [number, number]> = { small: [1, 3], mid: [3, 20], large: [20, 80], enterprise: [50, 200] };
export const volOf = (p: Prospect): [number, number] => p.vol || (p.tier === "platform" ? [100, 500] : p.tier === "channel" || p.tier === "strategic" ? [20, 80] : [3, 20]);
/** The volume we count for an account: the point of its range the team picked (middle of the range by default). */
export const volMid = (p: Prospect) => { const v = volOf(p); return v[0] + (v[1] - v[0]) * model().vpos; };
/** Brazil's imports from China in 2025, US$ bn (MDIC, record year). */
export const CHINA_IMPORTS_BN = 70.9;
export const CHINA_IMPORTS_SRC = { t: "MDIC via Band (01/2026)", url: "https://www.band.com.br/economia/com-tarifaco-de-trump-exportacoes-para-eua-caem-66-em-2025" };
/** Long tail: mid-sized importers that are not on the radar. China imports × their share × the share we capture × take rate, in BRL. */
export const tailRev = () => { const m = model(); return CHINA_IMPORTS_BN * 1e9 * (m.tail / 100) * (m.cap / 100) * (takeRate() / 100) * usdBrl(); };
export const shareOf = (p: Prospect) => (model().share * TIER_INFO[p.tier].mult) / 100;
export const takeOf = (p: Prospect) => takeRate() * (TIER_INFO[p.tier].take ?? 1);
/** Payments a year in the share we win (platforms are priced on the rate alone, so no fixed fees). */
export const paysOf = (p: Prospect) => (p.tier === "platform" ? 0 : (volMid(p) * 1e6 * shareOf(p)) / (model().ticket * 1e3));
export const feeRev = (p: Prospect) => paysOf(p) * feePerPay();
/** Yearly revenue if we win the account: US$ volume × share we capture × our rate, in BRL, plus fixed fees per payment. */
export const revBrl = (p: Prospect) => volMid(p) * 1e6 * shareOf(p) * (takeOf(p) / 100) * usdBrl() + feeRev(p);
export const stageOf = (id: string): Stage => radar().st[id] || "new";
export const stageP = (id: string) => STAGES.find((s) => s.k === stageOf(id))!.p;
/** Revenue weighted by how far the deal is (stage probability). */
export const weighted = (p: Prospect) => revBrl(p) * stageP(p.id);
export const priOf = (id: string): Pri => radar().pri[id]?.v || "normal";
export type SortK = "fit" | "rev";
/** Ranking: AI or operator priority first, then fit (or revenue). */
export const ranked = (by: SortK = "fit") => all().slice().sort((a, b) => (priOf(b.id) === "high" ? 1 : 0) - (priOf(a.id) === "high" ? 1 : 0) || (priOf(a.id) === "low" ? 1 : 0) - (priOf(b.id) === "low" ? 1 : 0) || (by === "rev" ? revBrl(b) - revBrl(a) : fit(b) - fit(a) || revBrl(b) - revBrl(a)));
export const sigTxt = (s: Signal) => (typeof s.t === "string" ? s.t : TA(s.t));
export const txt = (v: L3 | string | undefined) => (v == null ? "" : typeof v === "string" ? v : TA(v));
/** Dated signals, newest first, for the live ticker. */
export const recentSignals = (n = 14) => all().flatMap((p) => p.signals.filter((s) => s.d || p.ai).map((s) => ({ p, s, d: s.d || new Date(p.ai!.at).toISOString().slice(0, 7) }))).sort((a, b) => b.d.localeCompare(a.d)).slice(0, n);

export function setStage(id: string, st: Stage) {
  const p = byId(id); if (!p) return; const was = stageOf(id); if (was === st) return;
  radar().st[id] = st;
  const l = STAGES.find((x) => x.k === st)!.l;
  log("radar", ["Radar: " + p.name + " → " + l[0], "Radar: " + p.name + " → " + l[1], "雷达：" + p.name + " → " + l[2]], id);
  commit();
}
export function setPri(id: string, v: Pri) { const p = byId(id); if (!p) return; radar().pri[id] = { v, by: app.S.op, at: Date.now() }; log("radar", ["Radar: prioridade de " + p.name + " = " + v, "Radar: " + p.name + " priority = " + v, "雷达：" + p.name + " 优先级 = " + v], id); commit(); }
export function addNote(id: string, txt: string, op: Actor = app.S.op) { const t = txt.trim(); if (!t) return false; const n = radar().notes; (n[id] = n[id] || []).push({ t: Date.now(), op, txt: t.slice(0, 1000) }); commit(); return true; }
export function removeAdded(id: string) { const r = radar(); const p = r.added.find((x) => x.id === id); if (!p) return; r.added = r.added.filter((x) => x.id !== id); log("radar", ["Radar: removido " + p.name, "Radar: removed " + p.name, "雷达：已移除 " + p.name], id); commit(); }

// ========== AI TOOLS (registered with the autopilot's tool set) ==========
const CHINA = { confirmed_high: 22, likely: 15, unknown: 8 } as Record<string, number>;
const FREQ = { many_suppliers: 17, some: 12, unknown: 7 } as Record<string, number>;
const SIZE = { mid: 18, large: 13, small: 8, enterprise: 7 } as Record<string, number>;
const GEO1 = ["SC", "PR", "ES", "SP"], GEO2 = ["PE", "MG", "AM", "RJ", "BA", "RS", "GO", "CE"];
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\b(ltda|s\.?a\.?|grupo|do brasil|brasil|eireli|me)\b/g, "").replace(/[^a-z0-9]/g, "");
const str = (x: unknown, n = 300) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const isUrl = (u: unknown) => { try { const x = new URL(String(u)); return x.protocol === "https:" || x.protocol === "http:"; } catch { return false; } };

const updateProspect: ToolImpl = {
  check: (i) => { if (!byId(String(i.prospect_id))) return "no prospect with id " + i.prospect_id + "; use an id from the radar list"; if (!["high", "normal", "low"].includes(String(i.priority))) return "priority must be high, normal or low"; if (!str(i.note)) return "note is required"; return null; },
  run: (i) => { const r = radar(), id = String(i.prospect_id), prev = r.pri[id] ? { ...r.pri[id] } : null; r.pri[id] = { v: String(i.priority) as Pri, by: "AI", at: Date.now(), why: str(i.note, 600) }; (r.notes[id] = r.notes[id] || []).push({ t: Date.now(), op: "AI", txt: str(i.note, 600) }); return prev; },
  undo: (u, a) => { const r = radar(), id = String(a.input.prospect_id); if (u) r.pri[id] = u as RadarState["pri"][string]; else delete r.pri[id]; const n = r.notes[id]; if (n) { const k = n.map((x) => x.op === "AI" && x.txt === str(a.input.note, 600)).lastIndexOf(true); if (k >= 0) n.splice(k, 1); } },
  sum: (i) => T("Radar: ", "Radar: ", "雷达：") + (byId(String(i.prospect_id))?.name || String(i.prospect_id)) + " · " + T("prioridade ", "priority ", "优先级 ") + i.priority,
  audit: (i) => { const n = byId(String(i.prospect_id))?.name || String(i.prospect_id); return ["Claude marcou " + n + " com prioridade " + i.priority, "Claude marked " + n + " as " + i.priority + " priority", "Claude 将 " + n + " 标为 " + i.priority + " 优先级"]; },
  ref: (i) => String(i.prospect_id),
};
const addProspect: ToolImpl = {
  check: (i) => {
    const name = str(i.name, 80); if (name.length < 2) return "name is required";
    if (all().some((p) => norm(p.name) === norm(name) || (norm(name).length > 4 && (norm(p.name).includes(norm(name)) || norm(name).includes(norm(p.name)))))) return name + " is already on the radar";
    if (!SECTORS.some((s) => s.k === i.sector)) return "sector must be one of " + SECTORS.map((s) => s.k).join(", ");
    if (!/^[A-Z]{2}$/.test(String(i.state))) return "state must be a 2-letter Brazilian UF such as SC";
    if (!isUrl(i.source_url)) return "source_url must be the http(s) URL of the page that supports the fit";
    if (!str(i.evidence)) return "evidence is required";
    if (radar().added.length >= 30) return "the radar already holds 30 AI-found prospects; mark weak ones low priority instead";
    return null;
  },
  run: (i) => {
    const st = String(i.state), sec = String(i.sector) as SectorK, size = String(i.size);
    const p: Prospect = {
      id: "ai-" + norm(str(i.name, 80)).slice(0, 24) + "-" + Date.now().toString(36).slice(-4), name: str(i.name, 80), sector: sec, city: str(i.city, 60), uf: st,
      tier: sec === "trading" ? "channel" : sec === "platform" ? "platform" : size === "enterprise" ? "strategic" : "core", buys: str(i.buys, 120), ...(i.direction === "export" ? { flow: "exp" as const } : {}),
      signals: [{ t: str(i.evidence, 400), src: str(i.source_title, 80) || new URL(String(i.source_url)).hostname, url: String(i.source_url) }],
      f: { china: CHINA[String(i.china_signal)] ?? 8, freq: FREQ[String(i.payment_frequency)] ?? 7, size: SIZE[size] ?? 8, sector: sec === "trading" || sec === "platform" ? 10 : sec === "other" ? 8 : sec === "mining" || sec === "food" || sec === "crops" ? 9 : 14, geo: GEO1.includes(st) ? 9 : GEO2.includes(st) ? 6 : 4, urgency: i.timing_trigger ? 7 : 3 },
      vol: SIZE_VOL[size] || [3, 20], conf: "low", basis: SIZE_EST,
      caveat: i.via === "claude.ai" ? ["Sugerido pelo Claude no claude.ai, sem pesquisa na web: confirme a empresa e a fonte antes de contatar.", "Suggested by Claude on claude.ai without web search: check the company and the source before reaching out.", "由 Claude 在 claude.ai 上建议（未联网检索）：联系前请核实公司及来源。"]
        : ["Encontrado pelo Claude na web: confirme a fonte antes de contatar.", "Found by Claude on the web: check the source before reaching out.", "由 Claude 在网上找到：联系前请核实来源。"],
      ai: { at: Date.now(), why: str(i.why_fit, 400) },
    };
    radar().added.unshift(p); return p.id;
  },
  undo: (u) => { const r = radar(); r.added = r.added.filter((p) => p.id !== u); },
  sum: (i) => T("Radar: novo prospect ", "Radar: new prospect ", "雷达：新潜在客户 ") + str(i.name, 80) + " (" + str(i.state, 2) + ")",
  audit: (i) => ["Claude adicionou ao radar: " + str(i.name, 80), "Claude added to the radar: " + str(i.name, 80), "Claude 加入雷达：" + str(i.name, 80)],
  ref: (_i, u) => String(u || ""),
};
TOOLS.update_prospect = updateProspect;
TOOLS.add_prospect = addProspect;

/** The radar as the model sees it. Revenue figures are estimates from the page's assumptions. */
export function radarBrief() {
  return ranked().map((p) => ({ id: p.id, name: p.name, sector: p.sector, city: p.city, state: p.uf, tier: p.tier, fit: fit(p), stage: stageOf(p.id), priority: priOf(p.id), aiFound: !!p.ai, direction: isExp(p) ? "export" : "import", buys: txt(p.buys),
    estChinaFlowUSDm: volOf(p), estBasis: txt(p.basis) || undefined, confidence: p.conf || "low", estRevenueBRLperYear: Math.round(revBrl(p)),
    evidence: p.signals.map((s) => (typeof s.t === "string" ? s.t : s.t[1]) + " [" + s.src + "]") }));
}
export const icpText = () => ICP_LINE[1] + "\n" + ICP_EXP[1] + "\nMust have (importers): " + MUST.map((x) => x[1]).join("; ") + ".\nEarns points: " + PLUS.map((x) => x[1]).join("; ") + ".\nOut: " + OUT.map((x) => x.t[1]).join("; ") + ".\nFit score factors (max points): " + FACTORS.map((f) => f.l[1] + " " + f.max).join(", ") + ".\nSegments (" + "imports: Brazil pays China; exports: China pays Brazil): " + SEGMENTS.map((g) => g.l[1] + " [" + (g.flow === "imp" ? "import" : "export") + "; " + g.v + " " + g.vl[1] + (g.cos?.length ? "; already cited: " + g.cos.map((c) => c.n + (c.big ? " (giant, reference only)" : "")).join(", ") : "") + "]").join("; ") + ".";
export const revenueAssumptions = () => ({ takeRatePct: takeRate(), shareOfWalletPct: model().share, tierShareMultiplier: Object.fromEntries(Object.entries(TIER_INFO).map(([k, v]) => [k, v.mult])), platformTakeMultiplier: TIER_INFO.platform.take, volumePointInRange: model().vpos, longTail: { chinaImportsUSDbn2025: CHINA_IMPORTS_BN, longTailSharePct: model().tail, captureSharePct: model().cap, revenueBRLperYear: Math.round(tailRev()) }, avgPaymentUSD: model().ticket * 1e3, fixedFeesBRLperPayment: Math.round(feePerPay()), usdBrl: usdBrl(), market: sizing() });

// ========== MARKET SIZE ==========
/** Public inputs (sourced) and our own assumptions (labelled as such). */
export const SZ = {
  importsUSDbn: 63, importers: 40059, midLarge: 19393,
  /** Our assumption: share of China import value held by mid-market firms with no FX desk or group treasury. */
  samShare: 0.35,
  ecomUSDbn: 8,
  /** Our assumption: share of mid/large importers buying US$2M+ a year from China. */
  icpBand: [0.1, 0.2] as [number, number],
  poolUSDbn: 23, poolBr: 0.19, chinaShare: 0.253,
  som: [0.01, 0.03, 0.05],
};
export const SZ_SRC = {
  mdic: "https://www.gov.br/mdic/pt-br/centrais-de-conteudo/publicacoes/estudo-brasil-china",
  ecom: "https://neofeed.com.br/negocios/exclusivo-no-e-commerce-uma-nova-invasao-chinesa-esta-a-caminho-do-brasil/",
  pool: "https://www.bloomberglinea.com.br/negocios/ma-experiencia-com-pagamentos-internacionais-pode-afastar-pmes-de-bancos-diz-pesquisa/",
  bcb: "https://www.bcb.gov.br/conteudo/relatorioinflacao/EstudosEspeciais/EE048_Spread_no_mercado_de_cambio.pdf",
};
/** Yearly revenue pools in BRL at today's rate (take × FX), from the public inputs above. */
export function sizing() {
  const fx = usdBrl(), t = takeRate() / 100, tp = t * (TIER_INFO.platform.take ?? 1);
  const tam = SZ.importsUSDbn * 1e9 * t * fx, sam = tam * SZ.samShare, ecom = SZ.ecomUSDbn * 1e9 * tp * fx;
  const pool = SZ.poolUSDbn * 1e9 * SZ.poolBr * SZ.chinaShare * fx;
  const icp: [number, number] = [Math.round((SZ.midLarge * SZ.icpBand[0]) / 100) * 100, Math.round((SZ.midLarge * SZ.icpBand[1]) / 100) * 100];
  return { tam, sam, ecom, pool, icp, som: SZ.som.map((k) => sam * k) };
}
