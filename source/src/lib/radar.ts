/**
 * Prospect radar: the companies that best match NexaPay's ideal customer profile (ICP).
 * Every listed company comes with the public sources it was picked from. Facts are as reported by those sources
 * (company size and payment volumes are NOT estimated here) and must be checked before any outreach.
 * Fit score (0-100) = sum of six transparent factors; the weights are below.
 */
import { T, TA, type L3 } from "./i18n";
import { app, commit, log } from "./store";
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
export const ICP: L3[] = [
  ["Empresa registrada no Brasil (CNPJ). Pessoa física não é atendida.", "Brazil-registered company (CNPJ). Individuals are not served.", "巴西注册企业（CNPJ），不服务个人。"],
  ["Importa da China e paga fornecedores em USD ou CNY.", "Imports from China and pays suppliers in USD or CNY.", "从中国进口，并以 USD 或 CNY 向供应商付款。"],
  ["Pagamentos recorrentes: vários fornecedores e pedidos todo mês.", "Recurring payments: several suppliers and orders every month.", "经常性付款：每月多个供应商、多笔订单。"],
  ["Porte médio a grande, sem mesa de câmbio própria (proposta: ~US$ 1 mi a 50 mi por ano em importações).", "Mid to large size, without an in-house FX desk (proposed: ~US$1M to 50M a year in imports).", "中到大型企业，无自有外汇团队（建议：年进口约 100 万至 5000 万美元）。"],
  ["Setores: autopeças, solar, eletrônicos, ferramentas, eletrodomésticos, iluminação, motos e têxteis. Tradings entram como parceiras de canal.", "Sectors: auto parts, solar, electronics, tools, appliances, lighting, motorcycles and textiles. Trading companies come in as channel partners.", "行业：汽车零部件、光伏、电子、工具、家电、照明、摩托车和纺织。贸易公司作为渠道伙伴。"],
  ["Dor: transferência internacional pelo banco, com bancos intermediários: lenta, cara e sem rastreio por pedido.", "Pain: bank wires through correspondent banks: slow, expensive and not traceable per order.", "痛点：经代理行的银行电汇：慢、贵，且无法按订单追踪。"],
];
/** Public market data behind the ICP. */
export const MARKET: { v: string; l: L3; src: string; url: string }[] = [
  { v: "40.059", l: ["empresas brasileiras importaram da China em 2024 (CEBC/Secex)", "Brazilian companies imported from China in 2024 (CEBC/Secex)", "家巴西企业在 2024 年自华进口（CEBC/Secex）"], src: "UFPel / CEBC", url: "https://wp.ufpel.edu.br/labgrima/2025/09/14/apesar-da-china-ser-o-maior-comprador-do-brasil-40-mil-empresas-brasileiras-importam-de-la-contra-menos-de-3-mil-que-exportam-revelando-enorme-desequilibrio-nas-trocas/" },
  { v: "US$ 16,3 bi", l: ["importados por Itajaí em 2025, o maior do país; mais de 60% da China", "imported through Itajaí in 2025, the country's top port; over 60% from China", "2025 年经伊塔雅伊进口，全国第一；超 60% 来自中国"], src: "Mundo Logística", url: "https://mundologistica.com.br/noticias/itajai-lidera-ranking-importacoes-2025" },
  { v: "4º", l: ["módulos fotovoltaicos: 4º produto mais importado da China em 2025", "PV modules: 4th most imported product from China in 2025", "光伏组件：2025 年自华进口第 4 大商品"], src: "Canal Solar", url: "https://canalsolar.com.br/modulos-fotovoltaicos-4o-produto-importado-china/" },
  { v: "−24%", l: ["importação de módulos em 2025 (17,9 GW): margem apertada, câmbio pesa mais", "PV module imports in 2025 (17.9 GW): tighter margins make FX costs matter more", "2025 年组件进口（17.9 GW）：利润收窄，汇率成本更关键"], src: "pv magazine", url: "https://www.pv-magazine.com/2026/03/27/brazil-pv-module-imports-fall-24-to-17-9-gw-in-2025/" },
  { v: "~27%", l: ["das autopeças importadas vêm da China", "of imported auto parts come from China", "进口汽车零部件来自中国"], src: "Despachante DOK", url: "https://www.despachantedok.com.br/blog/?p=38133" },
];

// ========== PROSPECTS ==========
export type SectorK = "auto" | "solar" | "electronics" | "tools" | "appliances" | "moto" | "lighting" | "textiles" | "trading" | "other";
export const SECTORS: { k: SectorK; l: L3; color: string }[] = [
  { k: "auto", l: ["Autopeças", "Auto parts", "汽车零部件"], color: "var(--s1)" },
  { k: "solar", l: ["Solar", "Solar", "光伏"], color: "var(--s3)" },
  { k: "electronics", l: ["Eletrônicos", "Electronics", "电子"], color: "var(--s7)" },
  { k: "tools", l: ["Ferramentas", "Tools and hardware", "工具五金"], color: "var(--s4)" },
  { k: "appliances", l: ["Eletrodomésticos", "Appliances", "家电"], color: "var(--s5)" },
  { k: "moto", l: ["Motos", "Motorcycles", "摩托车"], color: "var(--s2)" },
  { k: "lighting", l: ["Iluminação", "Lighting", "照明"], color: "var(--s6)" },
  { k: "textiles", l: ["Têxteis", "Textiles", "纺织"], color: "var(--s8)" },
  { k: "trading", l: ["Tradings (canal)", "Trading cos. (channel)", "贸易公司（渠道）"], color: "var(--ink2)" },
  { k: "other", l: ["Outros", "Other", "其他"], color: "var(--ink3)" },
];
export const sectorBy = (k: string) => SECTORS.find((x) => x.k === k) || SECTORS[SECTORS.length - 1];
export type TierK = "core" | "strategic" | "channel";
export const TIERS: Record<TierK, L3> = { core: ["ICP central", "Core ICP", "核心 ICP"], strategic: ["Conta estratégica", "Strategic account", "战略客户"], channel: ["Parceiro de canal", "Channel partner", "渠道伙伴"] };
export interface Signal { t: L3 | string; src: string; url: string }
export interface Prospect {
  id: string; name: string; sector: SectorK; city: string; uf: string; tier: TierK;
  buys: L3 | string; signals: Signal[]; f: Record<FactorK, number>; caveat?: L3; ai?: { at: number; why: string };
}
const P = (id: string, name: string, sector: SectorK, city: string, uf: string, tier: TierK, buys: L3, f: [number, number, number, number, number, number], signals: Signal[], caveat?: L3): Prospect =>
  ({ id, name, sector, city, uf, tier, buys, signals, caveat, f: { china: f[0], freq: f[1], size: f[2], sector: f[3], geo: f[4], urgency: f[5] } });
const AD = "AutoData", CS = "Canal Solar", TB = "Tecnoblog";
export const BASE: Prospect[] = [
  P("takao", "Takao (Goop)", "auto", "São Paulo", "SP", "core", ["Peças de motor para reposição", "Aftermarket engine parts", "售后发动机零部件"], [25, 20, 16, 15, 10, 6], [
    { t: ["Cerca de 23 mil itens, todos importados de 43 fornecedores na China; projeção de crescer 18% em 2025", "About 23,000 parts, all imported from 43 suppliers in China; projected 18% growth for 2025", "约 2.3 万种零件，全部从中国 43 家供应商进口；预计 2025 年增长 18%"], src: AD + " (05/2025)", url: "https://www.autodata.com.br/revistas/flipbook/421-2025-05/31/" },
    { t: ["CD nacional de 18 mil m² no Espírito Santo, por onde entram os importados, e rede de CDs regionais", "18,000 m² national DC in Espírito Santo, where the imports come in, plus regional DCs", "圣埃斯皮里图州 1.8 万平方米全国配送中心（进口货物入口）及区域配送网络"], src: "Oficina Brasil", url: "https://oficinabrasil.com.br/noticia/entrevistas/takao-conta-como-encara-os-desafios-do-mercado-aftermarket-e-um-pouco-de-sua-trajetoria" },
  ]),
  P("volda", "Volda", "auto", "Serra", "ES", "core", ["Suspensão e transmissão", "Suspension and transmission parts", "悬架与传动零件"], [23, 17, 18, 15, 10, 8], [
    { t: ["~15 contêineres por mês; 85% da China (o resto de Turquia e Tailândia)", "~15 containers a month; 85% from China (the rest from Turkey and Thailand)", "每月约 15 个集装箱；85% 来自中国（其余来自土耳其和泰国）"], src: AD + " (04/2025)", url: "https://www.autodata.com.br/noticias/2025/04/23/volda-ve-oportunidades-no-brasil-com-tarifaco-de-trump/87130/" },
    { t: ["Quer dobrar a participação no aftermarket, de 2,5% para 5%; distribuição em Serra (ES), perto do porto de Vitória", "Aims to double its aftermarket share from 2.5% to 5%; distribution in Serra (ES), near the port of Vitória", "目标将售后市场份额从 2.5% 翻倍至 5%；配送中心位于塞拉（ES），靠近维多利亚港"], src: AD + " (04/2025)", url: "https://www.autodata.com.br/noticias/2025/04/23/volda-ve-oportunidades-no-brasil-com-tarifaco-de-trump/87130/" },
  ]),
  P("belenergy", "BelEnergy (Grupo Belenus)", "solar", "Vinhedo", "SP", "core", ["Módulos JA Solar, ZNShine e LONGi", "JA Solar, ZNShine and LONGi modules", "晶澳、中能和隆基组件"], [24, 15, 18, 15, 8, 6], [
    { t: ["Importadora e distribuidora de equipamentos fotovoltaicos desde 2019, com CD em Itupeva (SP)", "Importer and distributor of PV equipment since 2019, with a DC in Itupeva (SP)", "2019 年起从事光伏设备进口与分销，配送中心位于伊图佩瓦（SP）"], src: CS, url: "https://canalsolar.com.br/distribuidora/belenergy/" },
  ]),
  P("aldo", "Aldo Solar", "solar", "Maringá", "PR", "core", ["Módulos Trina e Phono Solar; inversores Deye", "Trina and Phono Solar modules; Deye inverters", "天合、Phono Solar 组件；德业逆变器"], [23, 16, 14, 15, 7, 6], [
    { t: ["Distribuidora fundada em 1982, com acordos com Trina Solar e Phono Solar (Sumec)", "Distributor founded in 1982, with deals with Trina Solar and Phono Solar (Sumec)", "成立于 1982 年的分销商，与天合光能、Phono Solar（苏美达）合作"], src: CS, url: "https://canalsolar.com.br/distribuidora/aldo-solar/" },
    { t: ["Parceria com a Deye para microinversores (MLPE) no Brasil", "Partnership with Deye on microinverters (MLPE) in Brazil", "与德业合作推广微型逆变器（MLPE）"], src: CS, url: "https://canalsolar.com.br/en/aldo-and-deye-form-partnership-to-promote-mlpe-market-in-brazil/" },
  ]),
  P("shineray", "Shineray do Brasil", "moto", "Suape", "PE", "strategic", ["Kits e peças de motos da China para montagem local", "Motorcycle kits and parts from China for local assembly", "来自中国的摩托车套件和零件（本地组装）"], [23, 18, 10, 13, 9, 8], [
    { t: ["R$ 300 mi de investimento até 2030; fábrica de Suape recebe R$ 77 mi e vai a 250 mil motos/ano", "R$300M of investment through 2030; the Suape plant gets R$77M and grows to 250,000 motorcycles a year", "2030 年前投资 3 亿雷亚尔；苏阿普工厂获 7700 万，产能增至每年 25 万辆"], src: "Click Petróleo e Gás", url: "https://clickpetroleoegas.com.br/shineray-acelera-no-brasil-com-r-300-milhoes-ate-2030-fabrica-de-suape-recebe-r-77-milhoes-cresce-para-76-mil-m²-e-eleva-producao-a-250-mil-motos-ano-enquanto-laboratorio-de-emiss-ctl01/" },
    { t: ["3ª maior marca de motos do Brasil, projeta faturar R$ 1,9 bi", "Brazil's 3rd-largest motorcycle brand, projecting R$1.9bn revenue", "巴西第三大摩托车品牌，预计营收 19 亿雷亚尔"], src: "Forbes Brasil (11/2026)", url: "https://forbes.com.br/forbes-life/forbes-motors/2026/11/terceira-maior-marca-de-motos-do-brasil-projeta-faturar-r-19-bilhao-e-abre-nova-frente-em-quatro-rodas/" },
  ]),
  P("renovigi", "Renovigi (Intelbras)", "solar", "Chapecó", "SC", "strategic", ["Kits solares com componentes chineses", "Solar kits built from Chinese components", "以中国部件组装的光伏套件"], [22, 16, 10, 15, 10, 5], [
    { t: ["Unidade em Shenzhen para compras e controle de qualidade", "Unit in Shenzhen for sourcing and quality control", "在深圳设有采购与质控部门"], src: CS, url: "https://canalsolar.com.br/en/unidade-asia-renovigi-investe-em-qualidade-controle-de-producao" },
    { t: ["Comprada pela Intelbras (R$ 334 mi); montagem de kits também em Itajaí (SC) e Louveira (SP)", "Bought by Intelbras (R$334M); kit assembly also in Itajaí (SC) and Louveira (SP)", "被 Intelbras 以 3.34 亿雷亚尔收购；在伊塔雅伊（SC）和洛韦拉（SP）也有组装"], src: "NSC Total", url: "https://www.nsctotal.com.br/?p=5479113" },
  ], ["Decisões de tesouraria podem estar na Intelbras.", "Treasury decisions may sit with Intelbras.", "资金决策可能在 Intelbras 集团层面。"]),
  P("sertrading", "Sertrading", "trading", "São Paulo", "SP", "channel", ["Importação por conta e ordem para clientes", "Imports on behalf of clients", "为客户代理进口"], [20, 20, 12, 10, 10, 6], [
    { t: ["Opera importações por conta e ordem e por encomenda", "Runs imports on behalf of and to order for clients", "提供代理进口与订单进口服务"], src: "Sertrading", url: "https://www.sertrading.com/en/services-and-solutions/operation-models" },
    { t: ["Matriz em São Paulo e escritório em Itajaí (SC), segundo o registro do CNPJ", "Head office in São Paulo and an office in Itajaí (SC), per its CNPJ records", "据 CNPJ 登记，总部在圣保罗，在伊塔雅伊（SC）设有办公室"], src: "Monitor CNPJ", url: "https://monitorcnpj.com.br/cnpj/04780793000160/" },
  ]),
  P("fortlev", "Fortlev Solar", "solar", "", "ES", "core", ["Inversores Fox ESS", "Fox ESS inverters", "Fox ESS 逆变器"], [20, 12, 12, 15, 10, 7], [
    { t: ["Parceria de 2024 com a Fox ESS para fornecer inversores importados", "2024 partnership with Fox ESS to supply imported inverters", "2024 年与 Fox ESS 合作供应进口逆变器"], src: CS, url: "https://canalsolar.com.br/en/fox-ess-e-fortlev-anunciam-parceria-para-fornecimento-de-inversores" },
  ]),
  P("comexport", "Comexport", "trading", "", "BR", "channel", ["Importação por conta e ordem", "Imports on behalf of clients", "代理进口"], [18, 20, 12, 10, 8, 5], [
    { t: ["Trading fundada em 1973, entre as maiores do país em importação por conta e ordem", "Trading company founded in 1973, among the largest in imports on behalf of clients", "成立于 1973 年的贸易公司，代理进口规模居前"], src: "To Exceed", url: "https://toexceed.com.br/blog/?p=29689" },
  ]),
  P("multi", "Multi (Multilaser)", "electronics", "Extrema", "MG", "strategic", ["Eletrônicos e acessórios", "Electronics and accessories", "电子产品与配件"], [22, 18, 8, 13, 6, 5], [
    { t: ["Base de fornecedores internacionais certificada pelo próprio laboratório em Shenzhen", "International supplier base certified by its own lab in Shenzhen", "国际供应商由其深圳自有实验室认证"], src: "Multi RI", url: "https://ri.multilaser.com.br/en/the-company/corporate-profile/" },
  ], ["Empresa listada e grande: provavelmente já tem banco de câmbio; foco em fornecedores menores ou CNY.", "Large listed company: probably already has an FX bank; pitch smaller suppliers or CNY payouts.", "大型上市公司，可能已有外汇银行；可主推小供应商或 CNY 付款。"]),
  P("ovd", "Grupo OVD (Vonder)", "tools", "Curitiba", "PR", "core", ["Ferramentas e ferragens", "Tools and hardware", "工具与五金"], [14, 14, 16, 14, 8, 4], [
    { t: ["Grupo com mais de 55 anos (VONDER, Osten Ferragens, Dismatal) e equipe própria de processos de importação", "Group over 55 years old (VONDER, Osten Ferragens, Dismatal) with its own import-process team", "成立逾 55 年的集团（VONDER、Osten Ferragens、Dismatal），设有进口流程团队"], src: "Vaga pública (2023)", url: "https://unisantacruz.edu.br/wp-content/uploads/2023/11/Vagas-Grupo-OVD-II.pdf" },
  ], ["Participação da China nas compras não confirmada.", "China share of purchases not confirmed.", "对华采购占比未经证实。"]),
  P("intelbras", "Intelbras", "electronics", "São José", "SC", "strategic", ["Eletrônicos e casa inteligente", "Electronics and smart home", "电子与智能家居"], [20, 16, 6, 13, 10, 4], [
    { t: ["Escritório em Shenzhen; produtos de casa inteligente white-label da Tuya", "Office in Shenzhen; white-label smart-home products from Tuya", "设有深圳办公室；智能家居产品由涂鸦贴牌供应"], src: TB, url: "https://tecnoblog.net/noticias/intelbras-abre-filial-na-capital-dos-eletronicos-da-china/" },
  ], ["Empresa grande: provavelmente já tem mesa de câmbio.", "Large company: probably has an FX desk already.", "大型企业，可能已有外汇团队。"]),
  P("columbia", "Columbia Trading", "trading", "Itajaí", "SC", "channel", ["Importação por conta e ordem", "Imports on behalf of clients", "代理进口"], [16, 18, 12, 10, 9, 4], [
    { t: ["Trading listada entre as grandes de importação por conta e ordem", "Trading company listed among the large providers of imports on behalf of clients", "代理进口大型贸易公司之一"], src: "To Exceed", url: "https://toexceed.com.br/blog/?p=29689" },
  ], ["Endereços públicos divergem (Itajaí/SC e Barueri/SP).", "Public addresses differ (Itajaí/SC and Barueri/SP).", "公开地址不一致（伊塔雅伊/SC 与巴鲁埃里/SP）。"]),
  P("positivo", "Positivo Tecnologia", "electronics", "Curitiba", "PR", "strategic", ["Eletrônicos e casa inteligente", "Electronics and smart home", "电子与智能家居"], [18, 14, 6, 13, 8, 4], [
    { t: ["Também vende produtos de casa inteligente feitos pela Tuya", "Also sells smart-home products made by Tuya", "同样销售涂鸦生产的智能家居产品"], src: TB, url: "https://tecnoblog.net/noticias/intelbras-abre-filial-na-capital-dos-eletronicos-da-china/" },
  ], ["Empresa grande: provavelmente já tem mesa de câmbio.", "Large company: probably has an FX desk already.", "大型企业，可能已有外汇团队。"]),
  P("mondial", "Mondial", "appliances", "Conceição do Jacuípe", "BA", "core", ["Eletroportáteis", "Small appliances", "小家电"], [14, 12, 10, 13, 5, 3], [
    { t: ["Parte dos itens é feita na China; a empresa vem nacionalizando parte da produção", "Some items are made in China; the company has been moving part of production to Brazil", "部分产品在中国生产；公司正将部分生产转回巴西"], src: "DGABC (2020)", url: "https://www.dgabc.com.br/Noticia/3406548/mondial-investe-na-fabricacao-no-pais" },
  ], ["Fonte antiga (2020): confirmar o volume atual de importação.", "Old source (2020): confirm current import volume.", "来源较旧（2020 年），需确认当前进口量。"]),
];
export const PITCH: Record<SectorK, L3> = {
  auto: ["Dezenas de fornecedores chineses e reposição contínua: pagar em CNY direto ao fornecedor, com a taxa travada na cotação e o status de cada pedido, em vez de transferência SWIFT com bancos intermediários.", "Dozens of Chinese suppliers and constant restocking: pay suppliers directly in CNY, with the rate locked at quote time and a status for each order, instead of SWIFT wires through correspondent banks.", "供应商众多、持续补货：直接以 CNY 付款给供应商，报价时锁定汇率并按订单追踪状态，替代经代理行的 SWIFT 电汇。"],
  solar: ["Compras grandes e sazonais de módulos e inversores: travar o câmbio na cotação e pagar o fabricante em CNY ou USD no mesmo dia, com os documentos do pedido anexados.", "Large, seasonal buys of modules and inverters: lock FX at quote time and pay the manufacturer in CNY or USD the same day, with the order documents attached.", "组件和逆变器采购量大且季节性强：报价时锁汇，当天以 CNY 或 USD 付款给厂商，并附订单文件。"],
  electronics: ["Muitos SKUs e fornecedores em Shenzhen: Seller IDs verificados, pagamentos em CNY e conciliação por pedido.", "Many SKUs and suppliers in Shenzhen: verified Seller IDs, CNY payouts and reconciliation per order.", "SKU 多、深圳供应商多：已验证的 Seller ID、CNY 付款、按订单对账。"],
  tools: ["Linha ampla com vários fabricantes chineses: um só lugar para aportar por Pix, converter e pagar cada fornecedor em CNY.", "Broad range from several Chinese makers: one place to fund by Pix, convert and pay each supplier in CNY.", "多家中国厂商、品类广：一个平台完成 Pix 入金、换汇并以 CNY 付款。"],
  appliances: ["Itens montados na China e componentes para a fábrica: pagamentos programados em CNY com taxa travada.", "Finished goods from China and components for the plant: scheduled CNY payments at a locked rate.", "中国成品与工厂零部件：按计划以锁定汇率进行 CNY 付款。"],
  moto: ["Kits e peças com cronograma de produção: pagamentos programados e, na Fase 2, escrow por marco para reduzir o risco de fornecedor.", "Kits and parts on a production schedule: scheduled payments and, in Phase 2, milestone escrow to cut supplier risk.", "按生产计划采购套件和零件：计划付款，第二阶段可用按里程碑托管降低供应商风险。"],
  lighting: ["Muitos pedidos pequenos de fornecedores chineses: tarifa fixa baixa por pagamento e rastreio por pedido.", "Many small orders from Chinese suppliers: low flat fee per payment and tracking per order.", "大量中国小额订单：每笔低固定费用、按订单追踪。"],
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
export const STAGES: { k: Stage; l: L3 }[] = [
  { k: "new", l: ["Novo", "New", "新线索"] }, { k: "research", l: ["Pesquisar", "Research", "调研中"] }, { k: "contacted", l: ["Contatado", "Contacted", "已联系"] },
  { k: "meeting", l: ["Reunião", "Meeting", "会议"] }, { k: "pilot", l: ["Piloto", "Pilot", "试点"] }, { k: "won", l: ["Ganho", "Won", "已签约"] }, { k: "lost", l: ["Perdido", "Lost", "已流失"] },
];
export type Pri = "high" | "normal" | "low";
export interface Brief { at: number; md: string; src: { url: string; title: string }[]; model: string }
export interface RadarState { st: Record<string, Stage>; pri: Record<string, { v: Pri; by: Actor; at: number; why?: string }>; notes: Record<string, Note[]>; added: Prospect[]; briefs: Record<string, Brief>; lastScan?: number }
export function radar(): RadarState {
  if (!app.S.radar) app.S.radar = { st: {}, pri: {}, notes: {}, added: [], briefs: {} };
  return app.S.radar;
}
export const all = (): Prospect[] => [...BASE, ...radar().added];
export const byId = (id: string | null | undefined) => all().find((p) => p.id === id);
export const fit = (p: Prospect) => Math.min(100, Math.round(FACTORS.reduce((a, f) => a + Math.min(f.max, Math.max(0, p.f[f.k] || 0)), 0)));
export const stageOf = (id: string): Stage => radar().st[id] || "new";
export const priOf = (id: string): Pri => radar().pri[id]?.v || "normal";
/** Ranking: AI or operator priority first, then fit. */
export const ranked = () => all().slice().sort((a, b) => (priOf(b.id) === "high" ? 1 : 0) - (priOf(a.id) === "high" ? 1 : 0) || (priOf(a.id) === "low" ? 1 : 0) - (priOf(b.id) === "low" ? 1 : 0) || fit(b) - fit(a));
export const sigTxt = (s: Signal) => (typeof s.t === "string" ? s.t : TA(s.t));
export const txt = (v: L3 | string) => (typeof v === "string" ? v : TA(v));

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
    const st = String(i.state), sec = String(i.sector) as SectorK;
    const p: Prospect = {
      id: "ai-" + norm(str(i.name, 80)).slice(0, 24) + "-" + Date.now().toString(36).slice(-4), name: str(i.name, 80), sector: sec, city: str(i.city, 60), uf: st,
      tier: sec === "trading" ? "channel" : String(i.size) === "enterprise" ? "strategic" : "core", buys: str(i.buys, 120),
      signals: [{ t: str(i.evidence, 400), src: str(i.source_title, 80) || new URL(String(i.source_url)).hostname, url: String(i.source_url) }],
      f: { china: CHINA[String(i.china_signal)] ?? 8, freq: FREQ[String(i.payment_frequency)] ?? 7, size: SIZE[String(i.size)] ?? 8, sector: sec === "trading" ? 10 : sec === "other" ? 8 : 14, geo: GEO1.includes(st) ? 9 : GEO2.includes(st) ? 6 : 4, urgency: i.timing_trigger ? 7 : 3 },
      caveat: ["Encontrado pelo Claude na web: confirme a fonte antes de contatar.", "Found by Claude on the web: check the source before reaching out.", "由 Claude 在网上找到：联系前请核实来源。"],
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

/** The radar as the model sees it. */
export function radarBrief() {
  return ranked().map((p) => ({ id: p.id, name: p.name, sector: p.sector, city: p.city, state: p.uf, tier: p.tier, fit: fit(p), stage: stageOf(p.id), priority: priOf(p.id), aiFound: !!p.ai, buys: txt(p.buys), evidence: p.signals.map((s) => (typeof s.t === "string" ? s.t : s.t[1]) + " [" + s.src + "]") }));
}
export const icpText = () => ICP.map((x) => "- " + x[1]).join("\n") + "\nFit score factors (max points): " + FACTORS.map((f) => f.l[1] + " " + f.max).join(", ") + ".";
