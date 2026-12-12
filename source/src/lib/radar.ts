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
  { k: "china", l: ["Compras da China", "China share of purchases", "对华采购占比"], max: 25, d: ["Quanto do que compram vem da China", "How much of what they buy comes from China", "采购中来自中国的比例"] },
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
  { t: ["Filial de grupo chinês que paga a própria matriz pelo banco do grupo", "A Chinese group's subsidiary paying its own parent through the group's bank", "通过集团银行向母公司付款的中资子公司"] },
];
/** Public market data behind the ICP. */
export const MARKET: { v: string; l: L3; src: string; url: string }[] = [
  { v: "40.059", l: ["empresas brasileiras importaram da China em 2024 (CEBC/Secex)", "Brazilian companies imported from China in 2024 (CEBC/Secex)", "家巴西企业在 2024 年自华进口（CEBC/Secex）"], src: "UFPel / CEBC", url: "https://wp.ufpel.edu.br/labgrima/2025/09/14/apesar-da-china-ser-o-maior-comprador-do-brasil-40-mil-empresas-brasileiras-importam-de-la-contra-menos-de-3-mil-que-exportam-revelando-enorme-desequilibrio-nas-trocas/" },
  { v: "US$ 16,3 bi", l: ["importados por Itajaí em 2025, o maior do país; mais de 60% da China", "imported through Itajaí in 2025, the country's top port; over 60% from China", "2025 年经伊塔雅伊进口，全国第一；超 60% 来自中国"], src: "Mundo Logística", url: "https://mundologistica.com.br/noticias/itajai-lidera-ranking-importacoes-2025" },
  { v: "25%", l: ["imposto de importação de módulos solares desde 11/2024 (era 9,6%); câmbio e custo de pagamento pesam mais", "import tax on solar modules since 11/2024 (was 9.6%); FX and payment costs weigh more", "2024 年 11 月起光伏组件进口税（原 9.6%）；汇率和付款成本更关键"], src: "pv magazine", url: "https://www.pv-magazine.com/2026/03/27/brazil-pv-module-imports-fall-24-to-17-9-gw-in-2025/" },
  { v: "17,9 GW", l: ["de módulos importados em 2025 (−24%): quase tudo da China", "of modules imported in 2025 (−24%): nearly all from China", "2025 年进口组件（−24%），几乎全部来自中国"], src: "pv magazine", url: "https://www.pv-magazine.com/2026/03/27/brazil-pv-module-imports-fall-24-to-17-9-gw-in-2025/" },
  { v: "4º", l: ["módulos fotovoltaicos: 4º produto mais importado da China em 2025", "PV modules: 4th most imported product from China in 2025", "光伏组件：2025 年自华进口第 4 大商品"], src: "Canal Solar", url: "https://canalsolar.com.br/modulos-fotovoltaicos-4o-produto-importado-china/" },
  { v: "~27%", l: ["das autopeças importadas vêm da China", "of imported auto parts come from China", "进口汽车零部件来自中国"], src: "Despachante DOK", url: "https://www.despachantedok.com.br/blog/?p=38133" },
];

// ========== PROSPECTS ==========
export type SectorK = "auto" | "solar" | "electronics" | "tools" | "appliances" | "moto" | "lighting" | "home" | "textiles" | "trading" | "platform" | "other";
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
  { k: "other", l: ["Outros", "Other", "其他"], color: "var(--ink3)" },
];
export const sectorBy = (k: string) => SECTORS.find((x) => x.k === k) || SECTORS[SECTORS.length - 1];
export type TierK = "core" | "strategic" | "channel";
export const TIERS: Record<TierK, L3> = { core: ["ICP central", "Core ICP", "核心 ICP"], strategic: ["Conta estratégica", "Strategic account", "战略客户"], channel: ["Parceiro de canal", "Channel partner", "渠道伙伴"] };
/** How each tier makes money. `mult` scales the share of the payment volume we expect to win. */
export const TIER_INFO: Record<TierK, { mult: number; role: L3 }> = {
  core: { mult: 1, role: ["Receita principal: ciclo curto, decide o diretor financeiro, paga todo mês", "Main revenue: short cycle, the CFO decides, pays every month", "主要收入：周期短，财务总监决策，每月付款"] },
  strategic: { mult: 0.4, role: ["Ticket alto e ciclo longo: entrar por um corredor (CNY) e crescer", "Big ticket, long cycle: land with one corridor (CNY) and expand", "大单、周期长：先从一个通道（CNY）切入再扩展"] },
  channel: { mult: 0.6, role: ["Traz muitos importadores de uma vez; receita dividida com o parceiro", "Brings many importers at once; revenue shared with the partner", "一次带来众多进口商；与伙伴分成"] },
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
}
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
    { t: ["Renovou a parceria com a chinesa Tsuness (microinversores)", "Renewed its partnership with China's Tsuness (microinverters)", "与中国 Tsuness（微型逆变器）续约合作"], src: CS, url: "https://canalsolar.com.br/en/Tsuness-renews-partnership-with-Vertys-to-strengthen-presence-in-the-Brazilian-PV-market/" },
  ]),
  P("belenergy", "BelEnergy (Grupo Belenus)", "solar", "Vinhedo", "SP", "core", ["Módulos JA Solar, ZNShine e LONGi", "JA Solar, ZNShine and LONGi modules", "晶澳、中能和隆基组件"], [24, 15, 18, 15, 8, 6], [5, 25], "low", SIZE_EST, [
    { t: ["Importadora e distribuidora de equipamentos fotovoltaicos desde 2019, com CD em Itupeva (SP)", "Importer and distributor of PV equipment since 2019, with a DC in Itupeva (SP)", "2019 年起从事光伏设备进口与分销，配送中心位于伊图佩瓦（SP）"], src: CS, url: "https://canalsolar.com.br/distribuidora/belenergy/" },
  ]),
  P("phb", "PHB Solar", "solar", "Barueri", "SP", "core", ["Módulos DMEGC; soluções Huawei", "DMEGC modules; Huawei solutions", "横店东磁组件；华为方案"], [23, 15, 17, 15, 8, 7], [10, 40], "low", SIZE_EST, [
    { t: ["Renovou com a DMEGC o fornecimento de módulos para 2026, 3º ano seguido; CD em Alphaville (Barueri)", "Renewed its module supply deal with DMEGC for 2026, the 3rd year running; DC in Alphaville (Barueri)", "与横店东磁续签 2026 年组件供应，连续第三年；配送中心位于巴鲁埃里 Alphaville"], src: CS + " (12/2025)", url: "https://canalsolar.com.br/dmegc-fornecera-modulos-phb/", d: "2025-12" },
  ]),
  P("aldo", "Aldo Solar", "solar", "Maringá", "PR", "core", ["Módulos Trina e Phono Solar; inversores Deye", "Trina and Phono Solar modules; Deye inverters", "天合、Phono Solar 组件；德业逆变器"], [23, 16, 14, 15, 7, 6], [15, 50], "low", SIZE_EST, [
    { t: ["Distribuidora fundada em 1982, com acordos com Trina Solar e Phono Solar (Sumec)", "Distributor founded in 1982, with deals with Trina Solar and Phono Solar (Sumec)", "成立于 1982 年的分销商，与天合光能、Phono Solar（苏美达）合作"], src: CS, url: "https://canalsolar.com.br/distribuidora/aldo-solar/" },
    { t: ["Parceria com a Deye para microinversores (MLPE) no Brasil", "Partnership with Deye on microinverters (MLPE) in Brazil", "与德业合作推广微型逆变器（MLPE）"], src: CS, url: "https://canalsolar.com.br/en/aldo-and-deye-form-partnership-to-promote-mlpe-market-in-brazil/" },
  ]),
  P("solmais", "Solmais", "solar", "", "BR", "core", ["Módulos ZNShine com grafeno", "ZNShine graphene modules", "中能石墨烯组件"], [22, 13, 15, 15, 6, 9], [3, 15], "low", SIZE_EST, [
    { t: ["Parceria com a ZNShine para ampliar a distribuição de módulos; CDs no Sul e no Nordeste", "Partnership with ZNShine to widen module distribution; DCs in the South and Northeast", "与中能合作扩大组件分销；在南部和东北部设有配送中心"], src: CS + " (07/2026)", url: "https://canalsolar.com.br/znshine-parceria-solmais-ampliar-distribuicao-modulos/", d: "2026-07" },
  ]),
  P("renovigi", "Renovigi (Intelbras)", "solar", "Chapecó", "SC", "strategic", ["Kits solares com componentes chineses", "Solar kits built from Chinese components", "以中国部件组装的光伏套件"], [22, 16, 10, 15, 10, 5], [15, 50], "low", SIZE_EST, [
    { t: ["Unidade em Shenzhen para compras e controle de qualidade", "Unit in Shenzhen for sourcing and quality control", "在深圳设有采购与质控部门"], src: CS, url: "https://canalsolar.com.br/en/unidade-asia-renovigi-investe-em-qualidade-controle-de-producao" },
    { t: ["Comprada pela Intelbras (R$ 334 mi); montagem de kits também em Itajaí (SC) e Louveira (SP)", "Bought by Intelbras (R$334M); kit assembly also in Itajaí (SC) and Louveira (SP)", "被 Intelbras 以 3.34 亿雷亚尔收购；在伊塔雅伊（SC）和洛韦拉（SP）也有组装"], src: "NSC Total", url: "https://www.nsctotal.com.br/?p=5479113" },
  ], ["Decisões de tesouraria podem estar na Intelbras.", "Treasury decisions may sit with Intelbras.", "资金决策可能在 Intelbras 集团层面。"]),
  P("reenergisa", "(re)energisa", "solar", "", "MT", "strategic", ["Módulos JA Solar para usinas de geração distribuída", "JA Solar modules for distributed-generation plants", "用于分布式电站的晶澳组件"], [22, 10, 8, 15, 3, 5], [15, 40], "low", W("Acordo de mais de 400 MW, em vários anos"), [
    { t: ["Acordo de mais de 400 MW com a JA Solar; parceria desde 2018", "Deal for more than 400 MW with JA Solar; partners since 2018", "与晶澳签署逾 400 MW 协议；2018 年起合作"], src: CS + " (2023)", url: "https://canalsolar.com.br/ja-solar-e-reenergisa-firmam-acordo-de-mais-de-400-mw/", d: "2023" },
    { t: ["140 MW entregues pela JA Solar para usinas em MT e MS", "140 MW delivered by JA Solar for plants in MT and MS", "晶澳为 MT 和 MS 州电站交付 140 MW"], src: CS, url: "https://canalsolar.com.br/ja-solar-entrega-140-mw-para-projetos-da-reenergisa/" },
  ], ["Braço do Grupo Energisa (listado): tesouraria corporativa e bancos próprios.", "Arm of the listed Energisa group: corporate treasury with its own banks.", "上市集团 Energisa 旗下：集团资金部及合作银行。"]),
  P("fortlev", "Fortlev Solar", "solar", "", "ES", "core", ["Inversores Fox ESS", "Fox ESS inverters", "Fox ESS 逆变器"], [20, 12, 12, 15, 10, 7], [3, 15], "low", SIZE_EST, [
    { t: ["Parceria de 2024 com a Fox ESS para fornecer inversores importados", "2024 partnership with Fox ESS to supply imported inverters", "2024 年与 Fox ESS 合作供应进口逆变器"], src: CS, url: "https://canalsolar.com.br/en/fox-ess-e-fortlev-anunciam-parceria-para-fornecimento-de-inversores", d: "2024" },
  ]),
  P("dufrio", "Dufrio", "appliances", "", "BR", "strategic", ["Climatização, refrigeração e módulos ZNShine", "Air conditioning, refrigeration and ZNShine modules", "空调、制冷设备与中能组件"], [15, 16, 12, 12, 5, 6], [20, 60], "low", SIZE_EST, [
    { t: ["Fechou parceria com a ZNShine para vender módulos fotovoltaicos; mais de 2.200 funcionários", "Partnered with ZNShine to sell PV modules; more than 2,200 employees", "与中能合作销售光伏组件；员工逾 2200 人"], src: CS, url: "https://canalsolar.com.br/en/znshine-and-dufrio-form-partnership-to-promote-sales-of-PV-modules/" },
  ], ["Fatia da China nas compras e sede não confirmadas.", "China share of purchases and head office not confirmed.", "对华采购占比和总部未经证实。"]),
  // ---------- Motorcycles ----------
  P("avelloz", "Avelloz", "moto", "Paulista", "PE", "core", ["Motos e peças da Loncin para montagem local", "Loncin motorcycles and parts for local assembly", "隆鑫摩托车及零件（本地组装）"], [25, 17, 18, 13, 9, 10], [23, 36], "med", ["52 mil motos em 2025 × peças da China de US$ 450-700 por moto", "52,000 motorcycles in 2025 × US$450-700 of Chinese parts per bike", "2025 年 5.2 万辆 × 每辆 450-700 美元中国零件"], [
    { t: ["Mais de 52 mil motos vendidas em 2025 (+63%), 5ª marca do país; começa a produzir em Manaus", "Over 52,000 motorcycles sold in 2025 (+63%), the country's 5th brand; starts production in Manaus", "2025 年销量逾 5.2 万辆（+63%），全国第五；开始在马瑙斯生产"], src: AD + " (09/2026)", url: "https://www.autodata.com.br/mobility/2026/09/09/avelloz-inicia-producao-de-motos-em-manaus-e-busca-crescer-20/134954/", d: "2026-09" },
    { t: ["Modelos da chinesa Loncin, montados em Paulista (PE); peças levam 2 a 3 meses da China; fábrica própria em Manaus aprovada", "Models from China's Loncin, assembled in Paulista (PE); parts take 2-3 months from China; own Manaus plant approved", "车型来自中国隆鑫，在保利斯塔（PE）组装；零件从中国运抵需 2-3 个月；马瑙斯自有工厂获批"], src: "Movimento Econômico (07/2026)", url: "https://movimentoeconomico.com.br/montadoras/2026/07/24/avelloz-motos-anuncia-fabrica-em-manaus-mas-mantem-montadora-em-pernambuco/", d: "2026-07" },
  ]),
  P("shineray", "Shineray do Brasil", "moto", "Suape", "PE", "strategic", ["Kits e peças de motos da China para montagem local", "Motorcycle kits and parts from China for local assembly", "来自中国的摩托车套件和零件（本地组装）"], [23, 18, 10, 13, 9, 8], [60, 150], "low", ["Faturamento projetado de R$ 1,9 bi; fatia de kits e peças da China estimada", "Projected R$1.9bn revenue; share of Chinese kits and parts estimated", "预计营收 19 亿雷亚尔；中国套件与零件占比为估算"], [
    { t: ["3ª maior marca de motos do Brasil, projeta faturar R$ 1,9 bi", "Brazil's 3rd-largest motorcycle brand, projecting R$1.9bn revenue", "巴西第三大摩托车品牌，预计营收 19 亿雷亚尔"], src: "Forbes Brasil (11/2026)", url: "https://forbes.com.br/forbes-life/forbes-motors/2026/11/terceira-maior-marca-de-motos-do-brasil-projeta-faturar-r-19-bilhao-e-abre-nova-frente-em-quatro-rodas/", d: "2026-11" },
    { t: ["R$ 300 mi de investimento até 2030; fábrica de Suape vai a 250 mil motos/ano", "R$300M of investment through 2030; the Suape plant grows to 250,000 motorcycles a year", "2030 年前投资 3 亿雷亚尔；苏阿普工厂产能增至每年 25 万辆"], src: "Click Petróleo e Gás", url: "https://clickpetroleoegas.com.br/shineray-acelera-no-brasil-com-r-300-milhoes-ate-2030-fabrica-de-suape-recebe-r-77-milhoes-cresce-para-76-mil-m²-e-eleva-producao-a-250-mil-motos-ano-enquanto-laboratorio-de-emiss-ctl01/" },
  ]),
  // ---------- Auto parts and tyres ----------
  P("takao", "Takao (Goop)", "auto", "São Paulo", "SP", "core", ["Peças de motor para reposição", "Aftermarket engine parts", "售后发动机零部件"], [25, 20, 16, 15, 10, 6], [10, 30], "low", ["~23 mil itens de 43 fornecedores chineses; estimativa por porte", "~23,000 parts from 43 Chinese suppliers; estimate by size", "约 2.3 万种零件、43 家中国供应商；按规模估算"], [
    { t: ["Cerca de 23 mil itens, todos importados de 43 fornecedores na China; projeção de crescer 18% em 2025", "About 23,000 parts, all imported from 43 suppliers in China; projected 18% growth for 2025", "约 2.3 万种零件，全部从中国 43 家供应商进口；预计 2025 年增长 18%"], src: AD + " (05/2025)", url: "https://www.autodata.com.br/revistas/flipbook/421-2025-05/31/", d: "2025-05" },
    { t: ["CD nacional de 18 mil m² no Espírito Santo, por onde entram os importados", "18,000 m² national DC in Espírito Santo, where the imports come in", "圣埃斯皮里图州 1.8 万平方米全国配送中心（进口货物入口）"], src: "Oficina Brasil", url: "https://oficinabrasil.com.br/noticia/entrevistas/takao-conta-como-encara-os-desafios-do-mercado-aftermarket-e-um-pouco-de-sua-trajetoria" },
  ]),
  P("volda", "Volda", "auto", "Serra", "ES", "core", ["Suspensão e transmissão", "Suspension and transmission parts", "悬架与传动零件"], [23, 17, 18, 15, 10, 8], [6, 12], "med", ["~15 contêineres/mês, 85% da China × US$ 40-80 mil por contêiner", "~15 containers a month, 85% from China × US$40-80k per container", "每月约 15 个柜，85% 来自中国 × 每柜 4-8 万美元"], [
    { t: ["~15 contêineres por mês; 85% da China (o resto de Turquia e Tailândia)", "~15 containers a month; 85% from China (the rest from Turkey and Thailand)", "每月约 15 个集装箱；85% 来自中国（其余来自土耳其和泰国）"], src: AD + " (04/2025)", url: "https://www.autodata.com.br/noticias/2025/04/23/volda-ve-oportunidades-no-brasil-com-tarifaco-de-trump/87130/", d: "2025-04" },
    { t: ["Quer dobrar a participação no aftermarket, de 2,5% para 5%", "Aims to double its aftermarket share from 2.5% to 5%", "目标将售后市场份额从 2.5% 翻倍至 5%"], src: AD + " (04/2025)", url: "https://www.autodata.com.br/noticias/2025/04/23/volda-ve-oportunidades-no-brasil-com-tarifaco-de-trump/87130/", d: "2025-04" },
  ]),
  P("luporini", "Luporini", "auto", "", "BR", "core", ["Rolamentos, cubos, cilindros de freio e embreagem (marcas próprias)", "Bearings, hubs, brake and clutch cylinders (own brands)", "轴承、轮毂、制动与离合缸（自有品牌）"], [22, 15, 16, 15, 6, 4], [3, 12], "low", SIZE_EST, [
    { t: ["Importadora desde 1923; 5 mil itens em três marcas próprias (ASH, Worx, Kotra) importados de parceiros na China", "Importer since 1923; 5,000 parts under three own brands (ASH, Worx, Kotra) imported from partners in China", "1923 年起从事进口；三个自有品牌（ASH、Worx、Kotra）共 5000 种零件，从中国伙伴进口"], src: "Oficina Brasil", url: "https://oficinabrasil.com.br/noticia/entrevistas/luporini-distribuidora-completa-100-anos-e-se-mantem-firme-no-mercado-de-autopecas" },
  ]),
  P("xbri", "XBRI Pneus (Sunset)", "auto", "", "BR", "strategic", ["Pneus fabricados na China e na Ásia", "Tyres made in China and elsewhere in Asia", "在中国及亚洲生产的轮胎"], [20, 14, 12, 13, 6, 9], [30, 90], "low", SIZE_EST, [
    { t: ["Marca brasileira com pneus feitos na China, Camboja, Vietnã e Tailândia; contra a alta do imposto de importação de 16% para 35%", "Brazilian brand with tyres made in China, Cambodia, Vietnam and Thailand; opposes raising the import tax from 16% to 35%", "巴西品牌，轮胎产自中国、柬埔寨、越南和泰国；反对进口税从 16% 提至 35%"], src: "Motorshow", url: "https://motorshow.com.br/xbri-quer-produzir-pneus-no-brasil-e-investimento-pode-chegar-a-r-85-bilhoes" },
    { t: ["Promete começar a produzir pneus no Brasil", "Promises to start producing tyres in Brazil", "承诺在巴西开始生产轮胎"], src: AD + " (12/2024)", url: "https://www.autodata.com.br/noticias/2024/12/09/xbri-promete-iniciar-producao-de-pneus-no-brasil-em-2026/81664/", d: "2024-12" },
  ], ["Holding no exterior: confirmar qual CNPJ importa e paga.", "Holding company abroad: confirm which CNPJ imports and pays.", "控股公司在境外：需确认由哪个 CNPJ 进口和付款。"]),
  // ---------- Electronics ----------
  P("multi", "Multi (Multilaser)", "electronics", "Extrema", "MG", "strategic", ["Eletrônicos, acessórios e motos elétricas Watts", "Electronics, accessories and Watts e-motorcycles", "电子产品、配件与 Watts 电动摩托"], [22, 18, 8, 13, 6, 5], [50, 150], "low", SIZE_EST, [
    { t: ["Fornecedores internacionais certificados pelo próprio laboratório em Shenzhen", "International suppliers certified by its own lab in Shenzhen", "国际供应商由其深圳自有实验室认证"], src: "Multi RI", url: "https://ri.multilaser.com.br/en/the-company/corporate-profile/" },
    { t: ["Comprou a Watts, de motos elétricas, com fábrica em Manaus", "Bought Watts, an e-motorcycle maker with a plant in Manaus", "收购电动摩托品牌 Watts（马瑙斯设厂）"], src: "Garagem 360", url: "https://garagem360.com.br/?p=158681" },
  ], BIG),
  P("intelbras", "Intelbras", "electronics", "São José", "SC", "strategic", ["Eletrônicos e casa inteligente", "Electronics and smart home", "电子与智能家居"], [20, 16, 6, 13, 10, 4], [80, 200], "low", SIZE_EST, [
    { t: ["Escritório em Shenzhen; produtos de casa inteligente white-label da Tuya", "Office in Shenzhen; white-label smart-home products from Tuya", "设有深圳办公室；智能家居产品由涂鸦贴牌供应"], src: TB, url: "https://tecnoblog.net/noticias/intelbras-abre-filial-na-capital-dos-eletronicos-da-china/" },
  ], BIG),
  P("positivo", "Positivo Tecnologia", "electronics", "Curitiba", "PR", "strategic", ["Eletrônicos e casa inteligente", "Electronics and smart home", "电子与智能家居"], [18, 14, 6, 13, 8, 4], [60, 150], "low", SIZE_EST, [
    { t: ["Também vende produtos de casa inteligente feitos pela Tuya", "Also sells smart-home products made by Tuya", "同样销售涂鸦生产的智能家居产品"], src: TB, url: "https://tecnoblog.net/noticias/intelbras-abre-filial-na-capital-dos-eletronicos-da-china/" },
  ], BIG),
  P("i2go", "i2GO (Vivo)", "electronics", "", "SP", "strategic", ["Cabos, carregadores e fones", "Cables, chargers and earphones", "数据线、充电器与耳机"], [22, 16, 8, 13, 7, 4], [4, 8], "med", ["Faturamento de ~R$ 65 mi, boa parte importada da China", "~R$65M revenue, much of it imported from China", "营收约 6500 万雷亚尔，大部分从中国进口"], [
    { t: ["Comprada pela Vivo; importa boa parte dos produtos da China, onde os fundadores têm relacionamento", "Bought by Vivo; imports much of its range from China, where its founders have long relationships", "被 Vivo 收购；大部分产品从中国进口，创始人在当地关系深厚"], src: "Brazil Journal", url: "https://braziljournal.com/vivo-compra-i2go-para-crescer-em-acessorios-e-eletronicos/" },
  ], ["Agora parte da Vivo: a tesouraria pode ser a do grupo.", "Now part of Vivo: treasury may be the group's.", "现属 Vivo：资金管理可能在集团层面。"]),
  // ---------- Appliances and home ----------
  P("britania", "Britânia (Philco)", "appliances", "Joinville", "SC", "strategic", ["Eletroportáteis, TVs e ar-condicionado", "Small appliances, TVs and air conditioners", "小家电、电视与空调"], [16, 16, 8, 13, 10, 7], [50, 150], "low", SIZE_EST, [
    { t: ["Nova fábrica de 110 mil m² em Joinville até 2028; mais de 4 mil dos 10 mil funcionários estão na cidade", "New 110,000 m² plant in Joinville by 2028; over 4,000 of its 10,000 staff are in the city", "2028 年前在若茵维莱建 11 万平方米新厂；1 万名员工中逾 4000 人在当地"], src: "Tribuna PR", url: "https://www.tribunapr.com.br/noticias/parana/nova-fabrica-britania-joinville-empregos-2028/" },
  ], ["No setor eletroeletrônico a China é 45% das importações (ABINEE); a fatia da Britânia não é pública.", "China is 45% of the electronics sector's imports (ABINEE); Britânia's own share is not public.", "电子电气行业进口中中国占 45%（ABINEE）；Britânia 自身比例未公开。"]),
  P("mondial", "Mondial", "appliances", "Conceição do Jacuípe", "BA", "core", ["Eletroportáteis", "Small appliances", "小家电"], [14, 12, 10, 13, 5, 3], [20, 60], "low", SIZE_EST, [
    { t: ["Parte dos itens é feita na China; a empresa vem nacionalizando parte da produção", "Some items are made in China; the company has been moving part of production to Brazil", "部分产品在中国生产；公司正将部分生产转回巴西"], src: "DGABC (2020)", url: "https://www.dgabc.com.br/Noticia/3406548/mondial-investe-na-fabricacao-no-pais", d: "2020" },
  ], ["Fonte antiga (2020): confirmar o volume atual de importação.", "Old source (2020): confirm current import volume.", "来源较旧（2020 年），需确认当前进口量。"]),
  P("cadence", "Cadence", "appliances", "", "BR", "core", ["Eletroportáteis", "Small appliances", "小家电"], [23, 14, 16, 13, 5, 3], [10, 25], "low", ["Faturamento de R$ 215 mi com 80% importado da China (dado antigo)", "R$215M revenue with 80% imported from China (old figure)", "营收 2.15 亿雷亚尔，80% 从中国进口（旧数据）"], [
    { t: ["Fabricante e importadora: 80% do que vendia vinha da China; faturamento de R$ 215 mi", "Maker and importer: 80% of what it sold came from China; revenue of R$215M", "制造兼进口商：销售的 80% 来自中国；营收 2.15 亿雷亚尔"], src: "IstoÉ Dinheiro", url: "https://istoedinheiro.com.br/o-ganha-pao-da-cadence-2" },
  ], ["Reportagem antiga: confirmar números atuais.", "Old article: confirm current figures.", "报道较旧，需确认当前数据。"]),
  P("lojasmel", "Lojasmel", "home", "São Paulo", "SP", "core", ["Utilidades e casa, marcas próprias", "Housewares and home, own brands", "家居用品（自有品牌）"], [23, 17, 15, 12, 7, 8], [5, 20], "low", SIZE_EST, [
    { t: ["Cerca de 90% dos produtos de marca própria vêm da China", "About 90% of its own-brand products come from China", "约 90% 的自有品牌产品来自中国"], src: "Central do Varejo (2023)", url: "https://centraldovarejo.com.br/lojasmel-cresce-com-aposta-em-marca-propria-de-produtos-da-china", d: "2023" },
    { t: ["Mais de 2 mil itens de marca própria; projeta crescer forte", "More than 2,000 own-brand items; projects strong growth", "自有品牌逾 2000 种；预计强劲增长"], src: "Mercado & Consumo (02/2025)", url: "https://mercadoeconsumo.com.br/14/02/2025/noticias-varejo/lojasmel-investe-em-marcas-proprias-projetando-crescimento-para-2025/", d: "2025-02" },
    { t: ["Plano de chegar a 100 lojas até 2030", "Plans to reach 100 stores by 2030", "计划 2030 年前达到 100 家门店"], src: "Times Brasil", url: "https://timesbrasil.com.br/brasil/lojas-mel-acelera-plano-de-expansao-em-shopping-center-e-projeta-chegar-a-100-unidades-ate-2030/" },
  ]),
  P("plasvale", "Plasvale", "home", "Gaspar", "SC", "core", ["Utilidades domésticas importadas", "Imported housewares", "进口家居用品"], [14, 12, 16, 12, 10, 8], [2, 10], "low", SIZE_EST, [
    { t: ["Linha de importados cresceu 52% ao ano entre 2019 e 2023", "Its imported line grew 52% a year between 2019 and 2023", "进口产品线 2019-2023 年每年增长 52%"], src: "GiroNews", url: "https://gironews.com/tag/lince/" },
    { t: ["Fica em Gaspar (SC), perto de Itajaí; projeta crescer 15%", "Based in Gaspar (SC), near Itajaí; projects 15% growth", "位于加斯帕尔（SC），靠近伊塔雅伊；预计增长 15%"], src: "NSC Total", url: "https://www.nsctotal.com.br/?p=7098716" },
  ], ["Fatia da China nas compras não confirmada.", "China share of purchases not confirmed.", "对华采购占比未经证实。"]),
  // ---------- Tools and lighting ----------
  P("worker", "Worker Ferramentas", "tools", "Curitiba", "PR", "core", ["Ferramentas elétricas e manuais", "Power and hand tools", "电动与手动工具"], [25, 15, 17, 14, 8, 4], [5, 20], "low", SIZE_EST, [
    { t: ["Manuais dos produtos: \"Fabricado na China, importado e distribuído por\" a empresa, em Curitiba (PR)", "Product manuals: \"Made in China, imported and distributed by\" the company, in Curitiba (PR)", "产品手册：\"中国制造，由\"位于库里蒂巴（PR）的该公司\"进口并分销\""], src: "Manual Worker", url: "https://loja.ferramentaskennedy.com.br/manual-furadeira-parafusadeira-280w-worker-127v.pdf/manual" },
  ]),
  P("toyama", "Toyama do Brasil", "tools", "Curitiba", "PR", "core", ["Motores, geradores e motobombas", "Engines, generators and water pumps", "发动机、发电机与水泵"], [23, 15, 17, 13, 8, 5], [10, 30], "low", SIZE_EST, [
    { t: ["Pioneira na importação de motores e geradores a combustão desde 1999", "A pioneer in importing combustion engines and generators since 1999", "自 1999 年起率先进口内燃发动机和发电机"], src: "Toyama", url: "https://toyama.com.br//boletins/Apresentacao-Institucional_2024.pdf" },
    { t: ["Base comercial aponta mais de 87% das compras na Ásia, sobretudo China (não verificado)", "A trade database puts over 87% of its purchasing in Asia, mostly China (unverified)", "贸易数据库称其逾 87% 采购来自亚洲，主要是中国（未核实）"], src: "52wmb", url: "https://en.52wmb.com/company/c674729" },
  ]),
  P("ovd", "Grupo OVD (Vonder)", "tools", "Curitiba", "PR", "core", ["Ferramentas e ferragens", "Tools and hardware", "工具与五金"], [14, 14, 16, 14, 8, 4], [10, 40], "low", SIZE_EST, [
    { t: ["Grupo com mais de 55 anos (VONDER, Osten Ferragens, Dismatal) e equipe própria de importação", "Group over 55 years old (VONDER, Osten Ferragens, Dismatal) with its own import team", "成立逾 55 年的集团（VONDER、Osten Ferragens、Dismatal），设有进口团队"], src: "Vaga pública (2023)", url: "https://unisantacruz.edu.br/wp-content/uploads/2023/11/Vagas-Grupo-OVD-II.pdf" },
  ], ["Participação da China nas compras não confirmada.", "China share of purchases not confirmed.", "对华采购占比未经证实。"]),
  P("taschibra", "Taschibra", "lighting", "Indaial", "SC", "core", ["Lâmpadas e luminárias LED", "LED lamps and fittings", "LED 灯具"], [18, 14, 17, 13, 10, 4], [10, 25], "low", SIZE_EST, [
    { t: ["Cerca de 400 funcionários em Indaial (SC); revende produtos chineses e fabrica LED", "About 400 staff in Indaial (SC); resells Chinese products and makes LED lighting", "在因达亚尔（SC）约 400 名员工；转售中国产品并生产 LED"], src: "Wikipedia", url: "https://en.wikipedia.org/wiki/Taschibra" },
  ]),
  // ---------- Channel partners ----------
  P("sertrading", "Sertrading", "trading", "São Paulo", "SP", "channel", ["Importação por conta e ordem para clientes", "Imports on behalf of clients", "为客户代理进口"], [20, 20, 12, 10, 10, 6], [50, 200], "low", ["Volume de importação dos clientes que opera (estimativa)", "Import volume of the clients it serves (estimate)", "其服务客户的进口量（估算）"], [
    { t: ["Opera importações por conta e ordem e por encomenda", "Runs imports on behalf of and to order for clients", "提供代理进口与订单进口服务"], src: "Sertrading", url: "https://www.sertrading.com/en/services-and-solutions/operation-models" },
    { t: ["Matriz em São Paulo e escritório em Itajaí (SC)", "Head office in São Paulo and an office in Itajaí (SC)", "总部在圣保罗，在伊塔雅伊（SC）设有办公室"], src: "Monitor CNPJ", url: "https://monitorcnpj.com.br/cnpj/04780793000160/" },
  ]),
  P("comexport", "Comexport", "trading", "", "BR", "channel", ["Importação por conta e ordem", "Imports on behalf of clients", "代理进口"], [18, 20, 12, 10, 8, 5], [100, 300], "low", ["Volume de importação dos clientes que opera (estimativa)", "Import volume of the clients it serves (estimate)", "其服务客户的进口量（估算）"], [
    { t: ["Trading fundada em 1973, entre as maiores do país em importação por conta e ordem", "Trading company founded in 1973, among the largest in imports on behalf of clients", "成立于 1973 年的贸易公司，代理进口规模居前"], src: "To Exceed", url: "https://toexceed.com.br/blog/?p=29689" },
  ]),
  P("columbia", "Columbia Trading", "trading", "Itajaí", "SC", "channel", ["Importação por conta e ordem", "Imports on behalf of clients", "代理进口"], [16, 18, 12, 10, 9, 4], [30, 120], "low", ["Volume de importação dos clientes que opera (estimativa)", "Import volume of the clients it serves (estimate)", "其服务客户的进口量（估算）"], [
    { t: ["Trading listada entre as grandes de importação por conta e ordem", "Listed among the large providers of imports on behalf of clients", "代理进口大型贸易公司之一"], src: "To Exceed", url: "https://toexceed.com.br/blog/?p=29689" },
  ], ["Endereços públicos divergem (Itajaí/SC e Barueri/SP).", "Public addresses differ (Itajaí/SC and Barueri/SP).", "公开地址不一致（伊塔雅伊/SC 与巴鲁埃里/SP）。"]),
];

// ---------- Platforms and marketplaces: they pay sellers in China for sales in Brazil (Brazil→China payouts). ----------
const PLAT_BASIS: L3 = ["Ordem de grandeza: repasses a vendedores na China por vendas a consumidores no Brasil. Não há dado público por plataforma: confirmar com a empresa.", "Order of magnitude: payouts to sellers in China for sales to consumers in Brazil. No public figure per platform: confirm with the company.", "数量级估算：平台就巴西消费者订单向中国卖家的结算。各平台无公开数据，需向企业确认。"];
const PLAT_CAV: L3 = ["Plataforma, não importadora: o fluxo é o repasse aos vendedores. Grandes plataformas já têm parceiros de pagamento; entrar por um país ou categoria.", "A platform, not an importer: the flow is payouts to its sellers. Large platforms already have payment partners; land with one country or category.", "这是平台而非进口商：资金流是对卖家的结算。大型平台已有支付伙伴，宜从单一国家或品类切入。"];
const RC_OPOVO = "https://mais.opovo.com.br/jornal/economia/2023/08/02/shein-e-aliexpress-aderem-ao-remessa-conforme.html";
const RC_MEC = "https://mercadoeconsumo.com.br/22/09/2023/noticias/mercado-livre-e-shopee-aderem-ao-remessa-conforme/";
const rc = (d: string): L3 => ["Certificada no Remessa Conforme da Receita Federal: vende encomendas internacionais a consumidores no Brasil (" + d + ")", "Certified in the Federal Revenue's Remessa Conforme: sells international parcels to consumers in Brazil (" + d + ")", "已获巴西联邦税务局 Remessa Conforme 认证：向巴西消费者销售跨境包裹（" + d + "）"];
const PLATFORMS: Prospect[] = [
  P("aliexpress", "AliExpress", "platform", "São Paulo", "SP", "channel", ["Marketplace cross-border: vendedores chineses", "Cross-border marketplace: Chinese sellers", "跨境电商：中国卖家"], [25, 20, 14, 4, 9, 6], [300, 1200], "low", PLAT_BASIS, [
    { t: rc("08/2023"), src: "O Povo", url: RC_OPOVO, d: "08/2023" },
    { t: ["Certificação vale para vendas em pt.aliexpress.com", "The certification covers sales on pt.aliexpress.com", "认证适用于 pt.aliexpress.com 上的销售"], src: "TecMundo", url: "https://www.tecmundo.com.br/mercado/269247-aliexpress-segunda-empresa-aderir-remessa-conforme.htm" },
  ], PLAT_CAV),
  P("shein", "Shein", "platform", "São Paulo", "SP", "channel", ["Moda: fornecedores e vendedores na China", "Fashion: suppliers and sellers in China", "服装：中国供应商与卖家"], [25, 20, 14, 4, 9, 6], [300, 1200], "low", PLAT_BASIS, [
    { t: rc("08/2023"), src: "O Povo", url: RC_OPOVO, d: "08/2023" },
  ], PLAT_CAV),
  P("temu", "Temu", "platform", "São Paulo", "SP", "channel", ["Marketplace cross-border: fabricantes chineses", "Cross-border marketplace: Chinese manufacturers", "跨境电商：中国制造商"], [25, 20, 14, 4, 9, 7], [200, 800], "low", PLAT_BASIS, [
    { t: ["Listada entre as lojas certificadas no Remessa Conforme", "Listed among the stores certified in Remessa Conforme", "列入 Remessa Conforme 认证商家名单"], src: "Oficina da Net", url: "https://www.oficinadanet.com.br/importacoes/69611-remessa-conforme-lojas-certificadas-compras-ate-50-dolares-sem-imposto" },
  ], ["Confirme a certificação da Temu no portal da Receita Federal. " + PLAT_CAV[0], "Check Temu's certification on the Federal Revenue portal. " + PLAT_CAV[1], "请在联邦税务局门户核实 Temu 的认证。" + PLAT_CAV[2]]),
  P("shopee", "Shopee", "platform", "São Paulo", "SP", "channel", ["Marketplace: parte das vendas de vendedores internacionais", "Marketplace: part of its sales from international sellers", "电商平台：部分销售来自跨境卖家"], [18, 20, 14, 4, 9, 5], [100, 600], "low", PLAT_BASIS, [
    { t: rc("09/2023"), src: "Mercado & Consumo", url: RC_MEC, d: "09/2023" },
  ], ["A maior parte das vendas da Shopee no Brasil é de vendedores locais; o alvo é a parte cross-border. " + PLAT_CAV[0], "Most Shopee sales in Brazil come from local sellers; the target is the cross-border part. " + PLAT_CAV[1], "Shopee 在巴西的销售多来自本地卖家，目标是跨境部分。" + PLAT_CAV[2]]),
  P("mercadolivre", "Mercado Livre (cross-border)", "platform", "Osasco", "SP", "channel", ["Vendas internacionais (CBT) de vendedores asiáticos", "International (CBT) sales by Asian sellers", "亚洲卖家的跨境（CBT）销售"], [15, 20, 14, 4, 9, 4], [50, 300], "low", PLAT_BASIS, [
    { t: rc("09/2023"), src: "Mercado & Consumo", url: RC_MEC, d: "09/2023" },
  ], PLAT_CAV),
  P("tiktokshop", "TikTok Shop", "platform", "São Paulo", "SP", "channel", ["Social commerce com vendedores locais", "Social commerce with local sellers", "本地卖家社交电商"], [12, 20, 12, 4, 9, 10], [10, 100], "low", PLAT_BASIS, [
    { t: ["TikTok Shop chega ao Brasil, com foco em vendedores locais", "TikTok Shop launches in Brazil, focused on local sellers", "TikTok Shop 登陆巴西，聚焦本地卖家"], src: "TikTok Newsroom", url: "https://newsroom.tiktok.com/tiktok-shop-chega-ao-brasil?lang=pt-BR", d: "05/2025" },
    { t: ["Estimativa de até R$ 39 bi em vendas no Brasil até 2028 (5% a 9% do e-commerce)", "Estimated up to R$39bn in sales in Brazil by 2028 (5-9% of e-commerce)", "预计到 2028 年在巴西销售额最高达 390 亿雷亚尔（占电商 5%-9%）"], src: "Propmark", url: "https://propmark.com.br/digital/tiktok-shop-estreia-no-brasil-com-expectativa-de-conquistar-ate-9-do-e-commerce-do-pais/", d: "05/2025" },
  ], ["Vendedores do TikTok Shop no Brasil têm CNPJ: o alvo são os que importam da China, via parceria com a plataforma.", "TikTok Shop sellers in Brazil have a CNPJ: the target is those who import from China, through a partnership with the platform.", "TikTok Shop 巴西卖家持有 CNPJ：目标是其中从中国进口的卖家，通过与平台合作触达。"]),
];
export const PITCH: Record<SectorK, L3> = {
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
export const ROLES: Record<TierK, L3> = {
  core: ["Diretor financeiro (CFO), gerente de comércio exterior, tesouraria", "CFO, foreign-trade manager, treasury", "财务总监、外贸经理、资金部"],
  strategic: ["Tesouraria corporativa, diretoria de compras internacionais", "Corporate treasury, head of international purchasing", "集团资金部、国际采购负责人"],
  channel: ["Diretoria comercial e de parcerias", "Head of sales and partnerships", "商务与合作负责人"],
};

// ========== STATE ==========
export type Stage = "new" | "research" | "contacted" | "meeting" | "pilot" | "won" | "lost";
export const STAGES: { k: Stage; l: L3; p: number }[] = [
  { k: "new", l: ["Novo", "New", "新线索"], p: 0.05 }, { k: "research", l: ["Pesquisar", "Research", "调研中"], p: 0.1 }, { k: "contacted", l: ["Contatado", "Contacted", "已联系"], p: 0.15 },
  { k: "meeting", l: ["Reunião", "Meeting", "会议"], p: 0.3 }, { k: "pilot", l: ["Piloto", "Pilot", "试点"], p: 0.6 }, { k: "won", l: ["Ganho", "Won", "已签约"], p: 1 }, { k: "lost", l: ["Perdido", "Lost", "已流失"], p: 0 },
];
export type Pri = "high" | "normal" | "low";
export interface Brief { at: number; md: string; src: { url: string; title: string }[]; model: string }
/** Revenue assumptions and ICP weights the team can tune on the page. take = % per payment (null = the console's BRL→CNY spread). */
/** vpos: where in each volume range we count (0 low, 0.5 middle, 1 high). tail/cap: long-tail importers off the radar (% of Brazil's China imports) and the % of that we capture. */
export interface Model { take: number | null; share: number; w: Record<FactorK, number>; vpos: number; tail: number; cap: number }
export interface RadarState { st: Record<string, Stage>; pri: Record<string, { v: Pri; by: Actor; at: number; why?: string }>; notes: Record<string, Note[]>; added: Prospect[]; briefs: Record<string, Brief>; lastScan?: number; m?: Partial<Model> }
export function radar(): RadarState {
  if (!app.S.radar) app.S.radar = { st: {}, pri: {}, notes: {}, added: [], briefs: {} };
  return app.S.radar;
}
export const W1: Record<FactorK, number> = { china: 1, freq: 1, size: 1, sector: 1, geo: 1, urgency: 1 };
export const DEF_SHARE = 60, DEF_TAKE = 0.9, DEF_VPOS = 1, DEF_TAIL = 15, DEF_CAP = 3;
export function model(): Model { const m = radar().m || {}; return { take: m.take ?? null, share: m.share ?? DEF_SHARE, w: { ...W1, ...(m.w || {}) }, vpos: m.vpos ?? DEF_VPOS, tail: m.tail ?? DEF_TAIL, cap: m.cap ?? DEF_CAP }; }
let saveT: ReturnType<typeof setTimeout> | undefined;
/** Live while dragging: re-render now, save shortly after. */
export function setModel(p: Partial<Model>) { const r = radar(); r.m = { ...model(), ...p }; rerender(); clearTimeout(saveT); saveT = setTimeout(save, 400); }
export const resetWeights = () => setModel({ w: { ...W1 } });
export const consoleTake = () => app.S.routes["BRL-CNY"].spread;
export const takeRate = () => model().take ?? DEF_TAKE;
export const usdBrl = () => app.S.routes["BRL-USD"].mid;

export const all = (): Prospect[] => [...BASE, ...PLATFORMS, ...radar().added];
export const byId = (id: string | null | undefined) => all().find((p) => p.id === id);
/** Fit 0-100 = weighted share of the six factors' points. With all weights at 1 it is the plain sum. */
export const fit = (p: Prospect) => { const w = model().w; let a = 0, b = 0; FACTORS.forEach((f) => { a += w[f.k] * Math.min(f.max, Math.max(0, p.f[f.k] || 0)); b += w[f.k] * f.max; }); return b ? Math.min(100, Math.round((100 * a) / b)) : 0; };
const SIZE_VOL: Record<string, [number, number]> = { small: [1, 3], mid: [3, 20], large: [20, 80], enterprise: [50, 200] };
export const volOf = (p: Prospect): [number, number] => p.vol || (p.tier === "channel" ? [20, 80] : p.tier === "strategic" ? [20, 80] : [3, 20]);
/** The volume we count for an account: the point of its range the team picked (top of the range by default). */
export const volMid = (p: Prospect) => { const v = volOf(p); return v[0] + (v[1] - v[0]) * model().vpos; };
/** Brazil's imports from China in 2025, US$ bn (MDIC, record year). */
export const CHINA_IMPORTS_BN = 70.9;
export const CHINA_IMPORTS_SRC = { t: "MDIC via Band (01/2026)", url: "https://www.band.com.br/economia/com-tarifaco-de-trump-exportacoes-para-eua-caem-66-em-2025" };
/** Long tail: mid-sized importers that are not on the radar. China imports × their share × the share we capture × take rate, in BRL. */
export const tailRev = () => { const m = model(); return CHINA_IMPORTS_BN * 1e9 * (m.tail / 100) * (m.cap / 100) * (takeRate() / 100) * usdBrl(); };
export const shareOf = (p: Prospect) => (model().share * TIER_INFO[p.tier].mult) / 100;
/** Yearly revenue if we win the account: US$ volume × share of it we capture × our take rate, in BRL. */
export const revBrl = (p: Prospect) => volMid(p) * 1e6 * shareOf(p) * (takeRate() / 100) * usdBrl();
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
      tier: sec === "trading" ? "channel" : size === "enterprise" ? "strategic" : "core", buys: str(i.buys, 120),
      signals: [{ t: str(i.evidence, 400), src: str(i.source_title, 80) || new URL(String(i.source_url)).hostname, url: String(i.source_url) }],
      f: { china: CHINA[String(i.china_signal)] ?? 8, freq: FREQ[String(i.payment_frequency)] ?? 7, size: SIZE[size] ?? 8, sector: sec === "trading" ? 10 : sec === "other" ? 8 : 14, geo: GEO1.includes(st) ? 9 : GEO2.includes(st) ? 6 : 4, urgency: i.timing_trigger ? 7 : 3 },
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
  return ranked().map((p) => ({ id: p.id, name: p.name, sector: p.sector, city: p.city, state: p.uf, tier: p.tier, fit: fit(p), stage: stageOf(p.id), priority: priOf(p.id), aiFound: !!p.ai, buys: txt(p.buys),
    estChinaPaymentsUSDm: volOf(p), estBasis: txt(p.basis) || undefined, confidence: p.conf || "low", estRevenueBRLperYear: Math.round(revBrl(p)),
    evidence: p.signals.map((s) => (typeof s.t === "string" ? s.t : s.t[1]) + " [" + s.src + "]") }));
}
export const icpText = () => ICP_LINE[1] + "\nMust have: " + MUST.map((x) => x[1]).join("; ") + ".\nEarns points: " + PLUS.map((x) => x[1]).join("; ") + ".\nOut: " + OUT.map((x) => x.t[1]).join("; ") + ".\nFit score factors (max points): " + FACTORS.map((f) => f.l[1] + " " + f.max).join(", ") + ".";
export const revenueAssumptions = () => ({ takeRatePct: takeRate(), shareOfWalletPct: model().share, volumePointInRange: model().vpos, longTail: { chinaImportsUSDbn2025: CHINA_IMPORTS_BN, longTailSharePct: model().tail, captureSharePct: model().cap, revenueBRLperYear: Math.round(tailRev()) }, tierShareMultiplier: { core: 1, strategic: 0.4, channel: 0.6 }, usdBrl: usdBrl() });
