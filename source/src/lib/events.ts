/**
 * Events: the conferences, trade fairs and dinners of 2027 worth NexaPay's time, and why.
 * Researched on 22 Dec 2026 from public sources. Dates carry how sure we are of them (`conf`); audience figures come from the
 * organizers or the press. Levels and reasons are our own reading of fit with the ICP. Nobody was contacted, nothing is booked.
 * Photos show the venue, the city or the subject (never a claim that it is the 2027 edition); credits in PHOTOS.
 */
import type { L3 } from "./i18n";
import type { SectorK } from "./radar";

export type Goal = "sales" | "partners" | "net" | "profit";
export type Level = 1 | 2 | 3 | 4;
/** site: on the organizer's own site · org: announced by the organizer in the press · sec: only secondary sources · tba: no 2027 date yet */
export type DateConf = "site" | "org" | "sec" | "tba";

export interface Ev {
  id: string; lv: Level; n: L3;
  /** Shorter name for lists. */
  s?: L3;
  city: L3; venue?: string | L3;
  /** ISO days, when the 2027 date is known. */
  from?: string; to?: string;
  /** The days we would go, when that is only part of the event; used for overlaps. */
  go?: [string, string];
  /** Shown instead of the date (or beside it) when it needs words. */
  when?: L3;
  conf: DateConf;
  /** What the date covers when it is not the whole event; replaces the date label. */
  part?: L3;
  sum: L3; why: [Goal, L3][];
  /** Level 1: who goes, booth or visitor, and the next step. Our suggestion. */
  act?: L3;
  /** Level 2: our picks. */
  pick?: true;
  /** Events on the same days that go together with this one. */
  pair?: string[];
  /** What it is best for; drives the filter. "profit": brings clients at a low cost of going (local, or part of a trip already paid). */
  best: Goal[];
  /** Cost of going from São Paulo: 1 local, 2 flight in Brazil or Latin America, 3 Asia or US. */
  cost: 1 | 2 | 3;
  url: string; src?: string | string[];
  /** false: `url` is not the organizer's page (none found). */
  off?: false;
  /** Radar sectors that match the audience. */
  sec?: SectorK[];
}

export const GOALS: Record<Goal, L3> = {
  sales: ["Vendas", "Sales", "销售"],
  partners: ["Parcerias", "Partnerships", "合作"],
  net: ["Networking", "Networking", "人脉"],
  profit: ["Retorno", "Profit", "收益"],
};
export const BEST: Record<Goal, L3> = {
  sales: ["Melhor para vendas", "Best for sales", "最利于销售"],
  partners: ["Melhor para parcerias", "Best for partnerships", "最利于合作"],
  net: ["Melhor para networking", "Best for networking", "最利于拓展人脉"],
  profit: ["Melhor retorno", "Best for profit", "回报最佳"],
};
export const LEVELS: Record<Level, { l: L3; s: L3; note: L3 }> = {
  1: { l: ["Ir com certeza", "Must go", "必须参加"], s: ["Ir com certeza", "Must go", "必须参加"], note: ["Reúnem quem compra e quem vende no corredor, ou os parceiros de que o pagamento depende.", "They gather both sides of the corridor, or the partners our payments depend on.", "汇聚通道两端的买卖双方，或我们支付业务所依赖的合作方。"] },
  2: { l: ["Escolher de 3 a 5", "Pick 3 to 5", "选择 3 至 5 场"], s: ["Opcional", "Optional", "可选"], note: ["Só parte do público interessa, ou a viagem pesa. Nossa sugestão: Automec, Intersolar, Logistique e MRC. As outras valem se a condição do cartão se cumprir.", "Only part of the audience fits, or the trip is heavy. Our suggestion: Automec, Intersolar, Logistique and MRC. The others are worth it if the condition on the card is met.", "仅部分观众匹配，或差旅成本较高。我们建议：Automec、Intersolar、Logistique 与 MRC。其余活动在满足卡片所述条件时才值得参加。"] },
  3: { l: ["Pequenos, com bom acesso", "Small, with good access", "规模小但人脉佳"], s: ["Pequeno", "Small", "小型"], note: ["Custo baixo e conversa mais longa. A maioria ainda não tem data de 2027.", "Low cost and longer conversations. Most have no 2027 date yet.", "成本低、交流更深入。大多尚未公布 2027 年日期。"] },
  4: { l: ["Jantares e recepções", "Dinners and receptions", "晚宴与招待会"], s: ["Jantar", "Dinner", "晚宴"], note: ["Poucos são públicos: quase sempre é preciso convite ou fazer parte do grupo.", "Few are public: most need an invitation or a place in the group.", "公开场次很少：多数需要邀请或加入团组。"] },
};
export const CONFS: Record<DateConf, L3> = {
  site: ["Data no site oficial", "Date on the official site", "官网已公布日期"],
  org: ["Data divulgada pelo organizador", "Date announced by the organizer", "主办方已公布日期"],
  sec: ["Data a confirmar no site oficial", "Date to confirm on the official site", "日期待官网确认"],
  tba: ["Data de 2027 não anunciada", "2027 date not announced", "2027 年日期未公布"],
};
export const COSTS: Record<1 | 2 | 3, L3> = {
  1: ["Custo baixo: em São Paulo", "Low cost: in São Paulo", "成本低：在圣保罗"],
  2: ["Custo médio: voo no Brasil ou na região", "Medium cost: flight in Brazil or the region", "成本中等：巴西境内或区域航班"],
  3: ["Custo alto: Ásia ou Estados Unidos", "High cost: Asia or the US", "成本高：亚洲或美国"],
};

export const CHECKED = "2026-12-22";
const SP: L3 = ["São Paulo", "São Paulo", "圣保罗"];
const GZ: L3 = ["Guangzhou, China", "Guangzhou, China", "中国广州"];
const SZ: L3 = ["Shenzhen, China", "Shenzhen, China", "中国深圳"];
const SG: L3 = ["Singapura", "Singapore", "新加坡"];

export const EVENTS: Ev[] = [
  // ---------- 1 · Must go, in order of priority ----------
  { id: "homelife", lv: 1, n: ["China Homelife Brasil", "China Homelife Brazil", "China Homelife 巴西展"], city: SP, venue: "São Paulo Expo", from: "2027-09-21", to: "2027-09-23", conf: "org", cost: 1, best: ["sales", "net", "profit"],
    url: "https://www.tradechina.com", src: ["https://www.em.com.br/mundo-corporativo/2026/09/7506550-china-homelife-brasil-supera-expectativas.html", "https://www.tupi.fm/?p=2489857"], sec: ["home", "electronics", "tools"],
    sum: ["Fabricantes chineses vendem direto a importadores brasileiros. Em 2026 foram 1.200 expositores e cerca de 25 mil compradores.", "Chinese makers sell straight to Brazilian importers. In 2026 it had 1,200 exhibitors and about 25,000 buyers.", "中国制造商直接面向巴西进口商销售。2026 年有 1,200 家展商、约 2.5 万名买家。"],
    act: ["Equipe do Brasil, com alguém que fale mandarim. Pedir ao organizador o preço de um estande e decidir até março.", "Brazil team, with someone who speaks Mandarin. Ask the organizer for booth prices and decide by March.", "由巴西团队参加，并配普通话人员。向主办方询问展位价格，三月前决定。"],
    why: [
      ["sales", ["Fornecedor e importador na mesma mesa: dá para mostrar o pagamento aos dois lados de uma vez.", "Supplier and importer at the same table: we can show the payment to both sides at once.", "供应商与进口商同桌洽谈：可同时向双方演示付款。"]],
      ["partners", ["Assessorias de importação também expõem: em 2025 a China Link teve estande e mentoria para importadores.", "Import advisers exhibit too: in 2025 China Link had a booth and mentoring for importers.", "进口顾问公司也会参展：2025 年 China Link 设展位并为进口商提供辅导。"]],
      ["net", ["O organizador contou cerca de 18 mil reuniões nos três dias de 2026.", "The organizer counted about 18,000 meetings over three days in 2026.", "主办方统计，2026 年三天内约有 1.8 万场会谈。"]],
      ["profit", ["Sem voo, com vários setores do radar no mesmo pavilhão. Vale estande com equipe bilíngue.", "No flight, with several radar sectors in one hall. Worth a booth with a bilingual team.", "无需机票，雷达中的多个行业同处一馆。值得设展位并配双语团队。"]],
    ] },
  { id: "ccbec", lv: 1, n: ["CCBEC Shenzhen", "CCBEC Shenzhen", "CCBEC 深圳跨境电商展"], city: SZ, venue: ["Shenzhen World Exhibition & Convention Center", "Shenzhen World Exhibition & Convention Center", "深圳国际会展中心（宝安）"], from: "2027-08-18", to: "2027-08-20", conf: "site", cost: 3, best: ["sales"],
    url: "https://www.ccbecexpo.com/", sec: ["platform"],
    sum: ["Feira de e-commerce cross-border. Em 2026 teve quase 1.500 expositores e 71.454 visitas.", "Cross-border e-commerce fair. In 2026 it had almost 1,500 exhibitors and 71,454 visits.", "跨境电商展。2026 年有近 1,500 家展商、71,454 人次到场。"],
    act: ["Equipe da China. Decidir entre estande e visita depois de ver Fuzhou, em março.", "China team. Choose between a booth and a visit after seeing Fuzhou in March.", "由中国团队参加。三月福州展后再决定设展位或仅参观。"],
    why: [
      ["sales", ["Encontramos na origem o vendedor chinês que quer receber em reais ou pesos.", "We meet, at the source, the Chinese sellers who want to collect in reais or pesos.", "在源头接触希望以雷亚尔或比索收款的中国卖家。"]],
      ["partners", ["Plataformas, armazéns no exterior e operadores logísticos indicam meios de pagamento aos vendedores.", "Platforms, overseas warehouses and logistics firms point sellers to payment providers.", "平台、海外仓与物流商会向卖家推荐支付服务商。"]],
      ["net", ["Shenzhen e Guangdong concentram fornecedores de contas do nosso radar.", "Shenzhen and Guangdong are home to suppliers of accounts on our radar.", "深圳与广东聚集了雷达客户的众多供应商。"]],
      ["profit", ["Viagem cara: só compensa com reuniões marcadas antes e visitas a fornecedores na mesma semana.", "An expensive trip: it pays only with meetings booked ahead and supplier visits the same week.", "差旅昂贵：须提前约好会面，并在同一周拜访供应商才划算。"]],
    ] },
  { id: "fuzhou", lv: 1, n: ["Feira de E-commerce Cross-border da China (Fuzhou)", "China Cross-Border E-Commerce Trade Fair (Fuzhou)", "中国跨境电商交易会（福州）"], s: ["feira de Fuzhou", "the Fuzhou fair", "福州跨交会"], city: ["Fuzhou, China", "Fuzhou, China", "中国福州"], venue: ["Fuzhou Strait International Convention & Exhibition Center", "Fuzhou Strait International Convention & Exhibition Center", "福州海峡国际会展中心"], from: "2027-03-18", to: "2027-03-20", conf: "site", cost: 3, best: ["sales", "partners"],
    url: "https://www.mt-expovip.com/", src: ["https://www.mt-expovip.com/h-nd-3423.html", "https://www.zhanxunwang.com/news/2507.html"],
    sum: ["Fábricas chinesas que vendem para fora on-line. O organizador prevê 100 mil m² e 80% de fornecedores entre os expositores.", "Chinese factories that sell abroad online. The organizer plans 100,000 m², with suppliers as 80% of exhibitors.", "汇聚在线外销的中国工厂。主办方规划 10 万平方米，供应商占展商 80%。"],
    act: ["Equipe da China. A área de pagamentos começou a vender estandes em 21 de dezembro: pedir preço já.", "China team. The payments zone began selling booths on 21 December: ask for prices now.", "由中国团队参加。支付展区已于 12 月 21 日开始招展：现在即可询价。"],
    why: [
      ["sales", ["Fábricas que já vendem on-line e estão escolhendo como receber da América Latina.", "Factories that already sell online and are choosing how to get paid from Latin America.", "已在线销售、正在选择拉美收款方式的工厂。"]],
      ["partners", ["Fóruns previstos de Mercado Livre e Shopee, duas plataformas do nosso radar.", "Forums planned by Mercado Livre and Shopee, two platforms on our radar.", "计划举办美客多与 Shopee 专场论坛，两者均在我们的雷达中。"]],
      ["net", ["A primeira feira do nosso calendário: serve para marcar as reuniões da Canton Fair, em abril.", "The first fair on our calendar: use it to book the Canton Fair meetings in April.", "我们日程上的首场展会：可借此约好四月广交会的会面。"]],
      ["profit", ["Tem uma área só para pagamentos. É o teste do discurso antes das feiras maiores.", "It has a zone just for payments. It is the test of our pitch before the larger fairs.", "设有专门的跨境支付展区。是在更大展会之前检验推介的机会。"]],
    ] },
  { id: "forumecbr", lv: 1, n: ["Fórum E-Commerce Brasil", "Fórum E-Commerce Brasil", "巴西电商论坛"], city: SP, venue: "Distrito Anhembi", from: "2027-07-27", to: "2027-07-29", conf: "site", cost: 1, best: ["sales", "partners", "profit"],
    url: "https://eventos.ecommercebrasil.com.br/forum", src: "https://www.businesswire.com/news/home/20250812389917/en", sec: ["platform"],
    sum: ["O grande encontro do e-commerce no Brasil: 62.336 participantes em 2026.", "Brazil's big e-commerce gathering: 62,336 participants in 2026.", "巴西电商行业盛会：2026 年有 62,336 人参加。"],
    act: ["Equipe do Brasil, como visitante, com reuniões marcadas com marketplaces e ERPs.", "Brazil team, as visitors, with meetings booked with marketplaces and ERPs.", "由巴西团队以观众身份参加，提前约见电商平台与 ERP 企业。"],
    why: [
      ["sales", ["Lojas e vendedores de marketplace que importam da China ou já têm CNPJ aqui.", "Stores and marketplace sellers that import from China or already have a Brazilian company.", "从中国进口或已在巴西设立公司的商店与平台卖家。"]],
      ["partners", ["Marketplaces, ERPs e hubs, como os da nossa lista de parceiros.", "Marketplaces, ERPs and hubs like those on our partner list.", "电商平台、ERP 与集成商，与我们合作伙伴名单中的类型一致。"]],
      ["net", ["A XTransfer, concorrente direta, participou em 2025: dá para ver de perto como ela vende.", "XTransfer, a direct competitor, took part in 2025: a chance to see up close how it sells.", "直接竞争对手 XTransfer 参加了 2025 年论坛：可近距离观察其销售方式。"]],
      ["profit", ["Sem voo, com vendedores, plataformas e pagamentos no mesmo lugar por três dias.", "No flight, with sellers, platforms and payments in one place for three days.", "无需机票，三天内卖家、平台与支付齐聚一处。"]],
    ] },
  { id: "canton", lv: 1, n: ["Canton Fair, 141ª edição", "Canton Fair, 141st edition", "第 141 届广交会"], s: ["Canton Fair", "Canton Fair", "广交会"], pair: ["gsources"], city: GZ, venue: ["Canton Fair Complex", "Canton Fair Complex", "广交会展馆"], from: "2027-04-15", to: "2027-05-05", go: ["2027-04-15", "2027-04-19"], when: ["ir na fase 1, de 15 a 19 abr", "go for phase 1, 15–19 Apr", "参加第一期：4 月 15–19 日"], conf: "sec", cost: 3, best: ["sales", "net"],
    url: "https://www.cantonfair.org.cn/en-US", src: "https://time4china.com/en/articles/trade-fairs/canton-fair/", sec: ["electronics", "appliances", "tools", "auto", "lighting"],
    sum: ["A maior feira de exportação da China, em três fases. A fase 1 reúne eletrônicos, máquinas e autopeças.", "China's largest export fair, in three phases. Phase 1 covers electronics, machinery and auto parts.", "中国规模最大的出口展会，分三期举行。第一期涵盖电子、机械与汽车零部件。"],
    act: ["Equipe da China, como visitante. A do Brasil fica: a fase 1 começa no último dia da Intermodal.", "China team, as visitors. The Brazil team stays home: phase 1 starts on Intermodal's last day.", "由中国团队以观众身份参加。巴西团队留守：第一期始于 Intermodal 的最后一天。"],
    why: [
      ["sales", ["O importador brasileiro vai até lá escolher fornecedor: é a hora em que decide como pagar.", "Brazilian importers go there to choose suppliers: the moment they decide how to pay.", "巴西进口商前往挑选供应商：正是决定付款方式的时刻。"]],
      ["partners", ["Assessorias de importação levam grupos de compradores e podem nos indicar.", "Import advisers take groups of buyers there and can refer us.", "进口顾问带领买家团前往，可为我们引荐客户。"]],
      ["net", ["As noites contam tanto quanto a feira: veja os jantares no fim desta página.", "The evenings count as much as the fair: see the dinners at the end of this page.", "晚间活动与展会同样重要：见本页末尾的晚宴。"]],
      ["profit", ["Viagem cara. Ir só na fase 1, com a equipe da China, e somar Hong Kong.", "An expensive trip. Go for phase 1 only, with the China team, and add Hong Kong.", "差旅昂贵。只参加第一期，由中国团队前往，并顺访香港。"]],
    ] },
  { id: "eletrolar", lv: 1, n: ["Eletrolar Show", "Eletrolar Show", "Eletrolar 电子家电展"], city: SP, venue: "Distrito Anhembi", from: "2027-06-21", to: "2027-06-24", conf: "site", cost: 1, best: ["sales", "profit"],
    url: "https://eletrolarshow.com.br/en/", sec: ["electronics", "appliances"],
    sum: ["Feira de eletrônicos e eletrodomésticos: mais de 5 mil marcas e 48 mil profissionais em 2026.", "Electronics and home-appliance fair: over 5,000 brands and 48,000 professionals in 2026.", "电子与家电展：2026 年有超过 5,000 个品牌、4.8 万名专业人士。"],
    act: ["Equipe do Brasil, como visitante. Convidar antes os importadores do radar para conversar na feira.", "Brazil team, as visitors. Invite importers from the radar beforehand to talk at the fair.", "由巴西团队以观众身份参加。提前邀约雷达中的进口商到展会洽谈。"],
    why: [
      ["sales", ["Reúne importadores de eletrônicos e eletrodomésticos, dois setores do radar.", "It gathers importers of electronics and appliances, two sectors on our radar.", "汇聚电子与家电进口商，两者均为雷达中的行业。"]],
      ["partners", ["Marcas asiáticas que chegam com empresa local precisam de conta e pagamentos em reais.", "Asian brands arriving with a local company need an account and payments in reais.", "在巴西设立公司的亚洲品牌需要雷亚尔账户与付款。"]],
      ["net", ["Compradores de redes de varejo e distribuidores durante quatro dias.", "Buyers from retail chains and distributors for four days.", "连续四天接触零售连锁与分销商的采购人员。"]],
      ["profit", ["Sem voo e com credenciamento gratuito para profissionais do setor.", "No flight, and registration is free for industry professionals.", "无需机票，业内人士可免费登记入场。"]],
    ] },
  { id: "intermodal", lv: 1, n: ["Intermodal South America", "Intermodal South America", "南美国际物流展 Intermodal"], city: SP, venue: "Distrito Anhembi", from: "2027-04-13", to: "2027-04-15", conf: "site", cost: 1, best: ["partners", "sales", "profit"],
    url: "https://www.intermodal.com.br/", src: "https://www.intermodal.com.br/pt/credenciamento.html", sec: ["trading"],
    sum: ["Logística e comércio exterior: 50.655 visitantes e mais de 700 marcas em 2026.", "Logistics and foreign trade: 50,655 visitors and over 700 brands in 2026.", "物流与外贸展：2026 年有 50,655 名观众、700 多个品牌。"],
    act: ["Equipe do Brasil, como visitante. Comprar até 21 de janeiro, quando acaba o primeiro lote.", "Brazil team, as visitors. Buy by 21 January, when the first batch ends.", "由巴西团队以观众身份参加。首批门票 1 月 21 日截止，请在此前购买。"],
    why: [
      ["sales", ["Quem embarca carga todo mês também paga fornecedor todo mês.", "Companies that ship cargo every month also pay suppliers every month.", "每月发货的企业，每月也要向供应商付款。"]],
      ["partners", ["Agentes de carga, despachantes e tradings são o canal de indicação da nossa lista de parceiros.", "Freight forwarders, customs brokers and trading companies are the referral channel on our partner list.", "货代、报关行与贸易公司正是我们合作伙伴名单中的引荐渠道。"]],
      ["net", ["Profissionais de mais de 90 países, segundo o organizador.", "Professionals from over 90 countries, according to the organizer.", "据主办方介绍，专业人士来自 90 多个国家。"]],
      ["profit", ["Sem voo. O primeiro lote do ingresso custa R$ 170 até 21 de janeiro.", "No flight. The first ticket batch costs R$170 until 21 January.", "无需机票。首批门票 170 雷亚尔，截至 1 月 21 日。"]],
    ] },
  { id: "chinalac", lv: 1, n: ["China-LAC Business Summit, 19ª edição", "China-LAC Business Summit, 19th edition", "第十九届中国—拉美企业家高峰会"], city: ["Lima, Peru", "Lima, Peru", "秘鲁利马"], when: ["2027, dia a anunciar", "2027, day to be announced", "2027 年，日期待公布"], conf: "tba", cost: 2, best: ["net", "partners"],
    url: "https://capechi.org.pe/", off: false, src: "https://gsmglobalnews.com/article/d20261117-perulac1.html",
    sum: ["Encontro anual de governos, câmaras e empresas da China e da América Latina. O Peru será a sede.", "Yearly meeting of governments, chambers and companies from China and Latin America. Peru will host it.", "中国与拉美政府、商会和企业的年度聚会，由秘鲁主办。"],
    act: ["Fundadores. Escrever à CAPECHI, a câmara Peru-China, para saber quando a inscrição abrir.", "Founders. Write to CAPECHI, the Peru-China chamber, to hear when registration opens.", "由创始人参加。联系秘中商会 CAPECHI，了解报名开放时间。"],
    why: [
      ["sales", ["Empresas chinesas que investem na região precisam de conta e pagamentos locais.", "Chinese companies investing in the region need local accounts and payments.", "在该地区投资的中国企业需要本地账户与付款服务。"]],
      ["partners", ["Câmaras e órgãos de promoção comercial dos dois lados, reunidos em um só lugar.", "Chambers and trade-promotion bodies from both sides in one place.", "双方商会与贸易促进机构齐聚一处。"]],
      ["net", ["O nível dos participantes pede a presença dos fundadores.", "The level of the participants calls for the founders to attend.", "与会者级别较高，宜由创始人出席。"]],
      ["profit", ["Retorno lento: abre portas, não fecha contratos no dia. O Peru já está na cobertura da NexaPay.", "A slow return: it opens doors rather than closing deals. Peru is already in NexaPay's coverage.", "回报较慢：重在打开门路而非当场成交。秘鲁已在 NexaPay 覆盖范围内。"]],
    ] },
  { id: "febraban", lv: 1, n: ["FEBRABAN TECH", "FEBRABAN TECH", "FEBRABAN TECH 银行科技展"], city: SP, venue: "Distrito Anhembi", from: "2027-08-24", to: "2027-08-26", conf: "site", cost: 1, best: ["partners"],
    url: "https://febrabantech.febraban.org.br/", pair: ["intersolar"], src: ["https://febrabantech.febraban.org.br/temas/inovacao/febraban-tech-2027-tem-100-dos-estandes-e-das-cotas-de-patrocinio-reservados-no-lancamento", "https://timesbrasil.com.br/empresas-e-negocios/febraban-tech-2026-recebe-70-mil-visitas-e-bate-recorde-de-publico-diz-gerente-de-eventos-da-febraban-michel-daoun/"],
    sum: ["O encontro de tecnologia dos bancos brasileiros, com cerca de 70 mil visitas em 2026.", "The technology gathering of Brazil's banks, with about 70,000 visits in 2026.", "巴西银行业科技盛会，2026 年约有 7 万人次到访。"],
    act: ["Equipe do Brasil, como visitante, com a agenda de parceiros fechada antes.", "Brazil team, as visitors, with partner meetings booked beforehand.", "由巴西团队以观众身份参加，提前约定合作方会面。"],
    why: [
      ["partners", ["Bancos, câmbio e infraestrutura: as empresas de que o nosso fluxo de pagamento depende.", "Banks, FX and infrastructure: the companies our payment flow depends on.", "银行、外汇与基础设施：我们支付流程所依赖的企业。"]],
      ["net", ["Em três dias dá para rever parceiros atuais e conhecer alternativas.", "In three days we can see current partners and meet alternatives.", "三天内既可会见现有合作方，也可认识备选方。"]],
      ["profit", ["Não gera cliente direto. Ir só como visitante: os estandes já estão 100% reservados.", "It brings no direct clients. Go as visitors only: booths are already 100% reserved.", "不会直接带来客户。仅以观众身份参加：展位已 100% 订满。"]],
    ] },

  // ---------- 2 · Pick 3 to 5 ----------
  { id: "automec", lv: 2, n: ["Automec", "Automec", "Automec 汽配展"], city: SP, venue: "São Paulo Expo", from: "2027-04-20", to: "2027-04-24", conf: "site", cost: 1, best: ["sales", "profit"],
    pick: true, url: "https://www.automecfeira.com.br/", sec: ["auto", "moto"],
    sum: ["Feira de autopeças e serviços para o mercado de reposição.", "Trade fair for auto parts and services for the aftermarket.", "汽车售后零部件与服务展。"],
    why: [
      ["sales", ["Autopeças e motos são dois setores do radar, e o público daqui é quem revende essas peças.", "Auto parts and motorcycles are two of the radar's sectors, and this crowd is the one that resells those parts.", "汽配与摩托车是雷达中的两个行业，本展观众正是这些零件的经销者。"]],
      ["profit", ["Sem voo, e cada importador costuma pagar vários fabricantes chineses.", "No flight, and each importer usually pays several Chinese makers.", "无需机票，且每家进口商通常向多家中国厂商付款。"]],
    ] },
  { id: "intersolar", lv: 2, n: ["Intersolar South America", "Intersolar South America", "南美太阳能展 Intersolar"], city: SP, venue: "Expo Center Norte", from: "2027-08-24", to: "2027-08-26", conf: "site", cost: 1, best: ["sales", "profit"],
    pick: true, pair: ["febraban"], url: "https://www.intersolar.net.br/home", sec: ["solar"],
    sum: ["Feira de energia solar e baterias, com distribuidores, integradores e fabricantes.", "Solar and battery fair with distributors, integrators and manufacturers.", "太阳能与电池展，汇聚分销商、集成商与制造商。"],
    why: [
      ["sales", ["Quase todos os módulos que o Brasil importou em 2025 vieram da China: compras grandes e repetidas.", "Nearly all the modules Brazil imported in 2025 came from China: large, repeated purchases.", "2025 年巴西进口的组件几乎全部来自中国：采购额大且持续。"]],
      ["profit", ["Mesmos dias da FEBRABAN TECH e também na zona norte: dois eventos em uma saída.", "Same days as FEBRABAN TECH and also in the north of the city: two events in one outing.", "与 FEBRABAN TECH 同期且同在城北：一次出行兼顾两场。"]],
    ] },
  { id: "blockchainrio", lv: 2, n: ["Blockchain.RIO", "Blockchain.RIO", "Blockchain.RIO 区块链大会"], city: ["Rio de Janeiro", "Rio de Janeiro", "里约热内卢"], from: "2027-08-10", to: "2027-08-12", conf: "site", cost: 2, best: ["partners", "net"],
    url: "https://blockchain.rio/", src: "https://abracam.com/blockchain-rio-2026",
    sum: ["Stablecoins, tokenização e regulação, com bancos, reguladores e provedores de infraestrutura.", "Stablecoins, tokenization and regulation, with banks, regulators and infrastructure providers.", "稳定币、代币化与监管，汇聚银行、监管机构与基础设施服务商。"],
    why: [
      ["partners", ["Emissores, corretoras e empresas de câmbio: o tipo de provedor por trás da Carteira USDT.", "Issuers, exchanges and FX firms: the kind of provider behind the USDT Wallet.", "发行方、交易所与外汇公司：正是 USDT 钱包背后的服务商类型。"]],
      ["net", ["Em 2026, a associação de câmbio ABRACAM levou eFX e stablecoins a um palco próprio.", "In 2026 the FX association ABRACAM ran its own stage on eFX and stablecoins.", "2026 年外汇协会 ABRACAM 设专场讨论 eFX 与稳定币。"]],
    ] },
  { id: "ecdayar", lv: 2, n: ["eCommerce DAY Argentina", "eCommerce DAY Argentina", "阿根廷电商日"], city: ["Buenos Aires, Argentina", "Buenos Aires, Argentina", "阿根廷布宜诺斯艾利斯"], from: "2027-08-19", to: "2027-08-19", conf: "site", cost: 2, best: ["sales"],
    url: "https://ecommerceday.org/",
    sum: ["Um dia com lojistas, plataformas e fornecedores do e-commerce argentino.", "One day with Argentina's online retailers, platforms and suppliers.", "与阿根廷电商零售商、平台及服务商共聚一天。"],
    why: [
      ["sales", ["A Argentina é o segundo país em que a NexaPay oferece conta local.", "Argentina is the second country where NexaPay offers a local account.", "阿根廷是 NexaPay 提供本地账户的第二个国家。"]],
      ["profit", ["Um dia só, voo curto. Cai na semana da CCBEC, então pede outra pessoa.", "Just one day and a short flight. It falls in CCBEC week, so someone else must go.", "仅一天、短途航班。与 CCBEC 同周，需另派人员。"]],
    ] },
  { id: "money2020", lv: 2, n: ["Money20/20 Asia", "Money20/20 Asia", "Money20/20 亚洲峰会"], city: ["Bangkok, Tailândia", "Bangkok, Thailand", "泰国曼谷"], venue: ["Queen Sirikit National Convention Center", "Queen Sirikit National Convention Center", "诗丽吉王后国家会议中心"], from: "2027-04-27", to: "2027-04-29", conf: "site", cost: 3, best: ["partners"],
    url: "https://asia.money2020.com/",
    sum: ["Bancos, pagamentos e fintechs da Ásia. O organizador fala em mais de 5 mil participantes de 1.900 empresas.", "Asia's banks, payments and fintechs. The organizer cites over 5,000 attendees from 1,900 companies.", "亚洲的银行、支付与金融科技公司。主办方称有 1,900 家企业的 5,000 多名参会者。"],
    why: [
      ["partners", ["Parceiros de repasse e câmbio na Ásia, para não depender de um só trilho.", "Payout and FX partners in Asia, so we don't depend on a single rail.", "寻找亚洲付款与外汇合作方，避免依赖单一通道。"]],
      ["profit", ["Começa oito dias depois da fase 1 da Canton Fair: só compensa para quem já estiver na Ásia.", "Starts eight days after Canton Fair's phase 1: worth it only for someone already in Asia.", "在广交会第一期结束八天后开幕：仅对已在亚洲的同事划算。"]],
    ] },
  { id: "mrc", lv: 2, n: ["MRC São Paulo", "MRC São Paulo", "MRC 圣保罗支付风控大会"], city: SP, venue: "Tivoli Mofarrej", from: "2027-05-24", to: "2027-05-25", conf: "site", cost: 1, best: ["partners", "net"],
    pick: true, url: "https://merchantriskcouncil.org/events/2027/mrc-sao-paulo-2027",
    sum: ["Conferência de pagamentos e prevenção a fraude para lojistas, bancos e fornecedores.", "Payments and fraud-prevention conference for merchants, banks and suppliers.", "面向商户、银行与供应商的支付与反欺诈会议。"],
    why: [
      ["partners", ["Fornecedores de antifraude e de verificação, úteis para KYB e monitoramento.", "Fraud and verification suppliers, useful for KYB and monitoring.", "反欺诈与核验服务商，有助于 KYB 与监控。"]],
      ["net", ["Dois dias com quem decide pagamentos em grandes lojistas.", "Two days with the people who decide on payments at large merchants.", "与大型商户的支付决策者相处两天。"]],
    ] },
  { id: "fintecham", lv: 2, n: ["Fintech Americas Miami", "Fintech Americas Miami", "Fintech Americas 迈阿密"], city: ["Miami Beach, EUA", "Miami Beach, USA", "美国迈阿密海滩"], venue: ["Miami Beach Convention Center", "Miami Beach Convention Center", "迈阿密海滩会议中心"], from: "2027-03-16", to: "2027-03-18", conf: "site", cost: 3, best: ["partners"],
    url: "https://www.fintechamericas.co/en/attend", src: "https://www.fintechamericas.co/en/fintech-americas-2026-wrap",
    sum: ["Bancos e fintechs da América Latina: 1.750 decisores em 2026.", "Banks and fintechs from Latin America: 1,750 decision makers in 2026.", "拉美银行与金融科技公司：2026 年有 1,750 名决策者。"],
    why: [
      ["partners", ["Bancos de vários países de uma vez, para crescer além do Brasil.", "Banks from many countries at once, to grow beyond Brazil.", "一次接触多国银行，助力拓展巴西以外市场。"]],
      ["profit", ["Viagem cara, e coincide com Fuzhou, que tem prioridade.", "An expensive trip, and it overlaps with Fuzhou, which comes first.", "差旅昂贵，且与福州展会重叠，后者优先。"]],
    ] },
  { id: "vtex", lv: 2, n: ["VTEX DAY", "VTEX DAY", "VTEX DAY 数字商业大会"], city: SP, venue: "São Paulo Expo", from: "2027-05-31", to: "2027-06-03", conf: "site", cost: 1, best: ["sales"],
    url: "https://www.vtex.com/en-us/vtexday/faq",
    sum: ["Grande evento de comércio digital, no São Paulo Expo e em um segundo local ainda não anunciado.", "Large digital-commerce event, at São Paulo Expo and a second venue not yet announced.", "大型数字商业盛会，在 São Paulo Expo 及另一处尚未公布的场馆举行。"],
    why: [
      ["sales", ["Marcas e varejistas brasileiros; interessam os que importam da China.", "Brazilian brands and retailers; the ones that import from China are of interest.", "巴西品牌与零售商；其中从中国进口者值得关注。"]],
      ["profit", ["Sem voo. Um dia de visita basta.", "No flight. One day of visiting is enough.", "无需机票。参观一天即可。"]],
    ] },
  { id: "logistique", lv: 2, n: ["Logistique", "Logistique", "Logistique 物流展"], city: ["Balneário Camboriú, SC", "Balneário Camboriú, Brazil", "巴西巴尔内阿里奥坎布里乌"], venue: "Expocentro", from: "2027-08-10", to: "2027-08-12", conf: "site", cost: 2, best: ["sales", "partners"],
    pick: true, url: "https://logistique.com.br/", sec: ["trading"],
    sum: ["Logística e comércio internacional em Santa Catarina.", "Logistics and international trade in Santa Catarina.", "圣卡塔琳娜州的物流与国际贸易展。"],
    why: [
      ["sales", ["Importadores e tradings perto dos portos de Itajaí e Navegantes, polo do nosso ICP.", "Importers and trading companies near the ports of Itajaí and Navegantes, a hub of our ICP.", "靠近伊塔雅伊与纳韦甘蒂斯港的进口商与贸易公司，是我们理想客户的聚集地。"]],
      ["partners", ["Despachantes e agentes de carga do Sul, fora do circuito de São Paulo.", "Customs brokers and forwarders of the South, outside the São Paulo circuit.", "巴西南部的报关行与货代，不在圣保罗的圈子内。"]],
    ] },
  { id: "gsources", lv: 2, n: ["Global Sources Hong Kong", "Global Sources Hong Kong", "环球资源香港展"], city: ["Hong Kong", "Hong Kong", "香港"], from: "2027-04-11", to: "2027-04-21", when: ["11 a 14 e 18 a 21 abr", "11–14 and 18–21 Apr", "4 月 11–14 日及 18–21 日"], conf: "sec", cost: 3, best: ["sales"],
    pair: ["canton"], url: "https://www.globalsources.com/trade-shows", src: "https://showsourcing.app/blog/sourcing-trade-show-calendar-2027/", sec: ["electronics"],
    sum: ["Fabricantes asiáticos e compradores internacionais, em duas fases.", "Asian manufacturers and international buyers, in two phases.", "亚洲制造商与国际买家，分两期举行。"],
    why: [
      ["sales", ["Mesmo público exportador da Canton Fair, com foco em eletrônicos.", "The same exporters as Canton Fair, with a focus on electronics.", "与广交会相同的出口商群体，侧重电子产品。"]],
      ["profit", ["Só faz sentido na mesma viagem da Canton Fair.", "It only makes sense on the same trip as Canton Fair.", "只有与广交会同行程才有意义。"]],
    ] },
  { id: "szfair", lv: 2, n: ["Feira Cross-border de Shenzhen", "Shenzhen Cross-Border E-Commerce Fair", "深圳国际跨境电商交易会"], city: SZ, venue: ["Futian Convention Center", "Futian Convention Center", "深圳福田会展中心"], from: "2027-07-29", to: "2027-07-31", conf: "sec", cost: 3, best: ["sales"],
    url: "https://www.jufair.com/exhibition/ccbec/periodical/", off: false,
    sum: ["Vendedores e fornecedores cross-border, no centro de Shenzhen.", "Cross-border sellers and suppliers, in central Shenzhen.", "跨境卖家与供应商，位于深圳市中心。"],
    why: [
      ["sales", ["Mesmo perfil de cliente da CCBEC, três semanas antes.", "The same client profile as CCBEC, three weeks earlier.", "与 CCBEC 客户画像相同，早三周举行。"]],
      ["profit", ["É o plano B: ir só se agosto não couber na agenda.", "It is plan B: go only if August doesn't fit the calendar.", "属备选方案：仅在八月无法成行时参加。"]],
    ] },
  { id: "sibos", lv: 2, n: ["Sibos", "Sibos", "Sibos 国际银行业大会"], city: SG, venue: ["Marina Bay Sands", "Marina Bay Sands", "滨海湾金沙"], from: "2027-09-20", to: "2027-09-23", conf: "sec", cost: 3, best: ["partners"],
    url: "https://www.sibos.com/", src: "https://journeybee.io/resources/top-fintech-events-2027",
    sum: ["O encontro mundial dos bancos, organizado pela Swift. Mais de 11 mil pessoas em 2026.", "The world gathering of banks, run by Swift. Over 11,000 people in 2026.", "由 Swift 主办的全球银行业盛会。2026 年逾 1.1 万人参加。"],
    why: [
      ["partners", ["Bancos correspondentes e liquidação internacional.", "Correspondent banks and international settlement.", "代理行与国际清算合作。"]],
      ["profit", ["Coincide com a China Homelife, que tem prioridade. Ir só com reuniões de banco já marcadas.", "It overlaps with China Homelife, which comes first. Go only with bank meetings already booked.", "与 China Homelife 重叠，后者优先。仅在已约好银行会面时参加。"]],
    ] },
  { id: "sff", lv: 2, n: ["Singapore FinTech Festival", "Singapore FinTech Festival", "新加坡金融科技节"], city: SG, venue: ["Singapore EXPO", "Singapore EXPO", "新加坡博览中心"], from: "2027-11-10", to: "2027-11-12", conf: "sec", cost: 3, best: ["net"],
    url: "https://www.fintechfestival.sg/", src: "https://www.snowdropsolutions.com/blog/top-fintech-events-and-conferences-to-attend-in-2027",
    sum: ["Reguladores, bancos, investidores e fintechs do mundo todo.", "Regulators, banks, investors and fintechs from around the world.", "来自全球的监管机构、银行、投资者与金融科技公司。"],
    why: [
      ["net", ["A NexaPay tem empresa em Singapura: é o lugar para falar com investidores e reguladores de lá.", "NexaPay has a company in Singapore: this is the place to meet investors and regulators there.", "NexaPay 在新加坡设有公司：这里是接触当地投资者与监管机构的场合。"]],
      ["profit", ["Bom para captação, fraco para vendas.", "Good for fundraising, weak for sales.", "利于融资，销售效果较弱。"]],
    ] },

  // ---------- 3 · Small, with good access ----------
  { id: "cebc", lv: 3, n: ["Conferência Anual do CEBC", "CEBC Annual Conference", "巴中企业家委员会年会"], city: SP, when: ["A de 2026 foi em 30 nov", "2026's was on 30 Nov", "2026 年于 11 月 30 日举行"], conf: "tba", cost: 1, best: ["net", "partners"],
    url: "https://www.cebc.org.br/", src: "https://www.brasil247.com/xinhua/multimidia-china-e-brasil-evento-em-sao-paulo-aponta-os-rumos-da-parceria-economica/",
    sum: ["Encontro do Conselho Empresarial Brasil-China, com autoridades, diplomatas e empresas.", "The Brazil-China Business Council's meeting, with officials, diplomats and companies.", "巴中企业家委员会年会，官员、外交官与企业代表出席。"],
    why: [
      ["net", ["Pequeno no porte, alto no nível: o embaixador da China abriu a edição de 2026.", "Small in size, high in level: China's ambassador opened the 2026 edition.", "规模小、级别高：中国驻巴西大使为 2026 年会议致开幕辞。"]],
      ["partners", ["Integração financeira foi um dos temas de 2026. Vale avaliar a associação ao conselho.", "Financial integration was a 2026 theme. Joining the council is worth a look.", "金融一体化是 2026 年议题之一。可考虑加入该委员会。"]],
    ] },
  { id: "abracam", lv: 3, n: ["ABRACAM Compliance & Business Day", "ABRACAM Compliance & Business Day", "ABRACAM 合规与商务日"], city: SP, when: ["A de 2026 foi em 9 abr", "2026's was on 9 Apr", "2026 年于 4 月 9 日举行"], conf: "tba", cost: 1, best: ["partners", "net"],
    url: "https://abracam.com/eventos/", src: "https://visitesaopaulo.com/evento/compliance-business-day-abracam-2026/",
    sum: ["Encontro da Associação Brasileira de Câmbio sobre regras, compliance e negócios.", "The Brazilian FX Association's day on rules, compliance and business.", "巴西外汇协会关于监管、合规与业务的活动。"],
    why: [
      ["partners", ["Corretoras e bancos de câmbio: quem pode fazer a perna de câmbio do nosso fluxo.", "FX brokers and banks: the firms that can run the FX leg of our flow.", "外汇经纪商与银行：可承担我们流程中的换汇环节。"]],
      ["net", ["Se ficar em abril, vem pouco antes de 31 de maio, prazo do eFX na Resolução BCB 561.", "If it stays in April, it comes just before 31 May, the eFX deadline in BCB Resolution 561.", "若仍在四月举行，正好早于巴西央行第 561 号决议 5 月 31 日的 eFX 期限。"]],
    ] },
  { id: "comexhoje", lv: 3, n: ["Comexhoje", "Comexhoje", "Comexhoje 外贸大会"], city: ["Curitiba, PR", "Curitiba, Brazil", "巴西库里蒂巴"], venue: "Museu Oscar Niemeyer", from: "2027-03-04", to: "2027-03-04", conf: "site", cost: 2, best: ["sales", "net"],
    url: "https://comexhoje.com/", src: "https://comexhoje.com/sobre/", sec: ["trading"],
    sum: ["Comércio exterior para a indústria do Paraná, em um dia; 4ª edição. O organizador fala em mais de 1.220 participantes, sem dizer em qual edição.", "Foreign trade for the industry of Paraná state, in one day; 4th edition. The organizer cites more than 1,220 participants, without saying in which edition.", "面向巴拉那州工业界的外贸活动，为期一天，第 4 届。主办方称有超过 1,220 名参与者，但未说明是哪一届。"],
    why: [
      ["sales", ["Feito para indústrias que importam e exportam, com foco em CEOs e diretores.", "Made for industries that import and export, aimed at CEOs and directors.", "面向进出口工业企业，主要对象为首席执行官与总监。"]],
      ["partners", ["O organizador chama prestadores de serviço de comércio exterior para entrar como patrocinadores.", "The organizer invites foreign trade service providers to come in as sponsors.", "主办方邀请外贸服务商以赞助商身份参与。"]],
      ["net", ["Em Curitiba, cidade da NexaPay Brasil, com happy hour no mesmo local.", "In Curitiba, home city of NexaPay Brasil, with a happy hour at the venue.", "在 NexaPay 巴西公司所在地库里蒂巴举行，现场设有欢乐时光交流环节。"]],
    ] },
  { id: "meetingcomex", lv: 3, n: ["Meeting Comex", "Meeting Comex", "Meeting Comex 外贸大会"], city: ["Joinville, SC", "Joinville, Brazil", "巴西若因维利"], when: ["A de 2026 foi em 22 e 23 set", "2026's was on 22–23 Sep", "2026 年于 9 月 22–23 日举行"], conf: "tba", cost: 2, best: ["sales", "net"],
    url: "https://www.meetingcomex.com.br/", src: "https://www.fazcomex.com.br/comex/feiras-e-eventos-do-comercio-exterior-em-2027/", sec: ["trading"],
    sum: ["Executivos de importação e exportação no polo industrial de Joinville: 3 mil pessoas em 2026.", "Import and export executives in the industrial hub of Joinville: 3,000 people in 2026.", "工业重镇若因维利的进出口高管聚会：2026 年有 3,000 人参加。"],
    why: [
      ["sales", ["Público decisor, em uma região que importa muito da China.", "Decision makers, in a region that imports heavily from China.", "决策者云集，所在地区大量自中国进口。"]],
      ["net", ["Cotas de patrocínio de 2027 já abertas. Se repetir setembro, pode bater com a China Homelife.", "2027 sponsorships are already open. If September repeats, it may clash with China Homelife.", "2027 年赞助已开放。若仍在九月，可能与 China Homelife 冲突。"]],
    ] },
  { id: "enaex", lv: 3, n: ["ENAEX", "ENAEX", "ENAEX 全国外贸大会"], city: ["Rio de Janeiro", "Rio de Janeiro", "里约热内卢"], when: ["Costuma ser no Rio", "Usually held in Rio", "通常在里约举行"], conf: "tba", cost: 2, best: ["net"],
    url: "https://www.aeb.org.br/enaex", src: "https://www.fazcomex.com.br/comex/feiras-e-eventos-do-comercio-exterior-em-2027/",
    sum: ["Encontro Nacional de Comércio Exterior, da associação AEB.", "The National Foreign Trade Meeting, run by the AEB association.", "由巴西外贸协会 AEB 主办的全国外贸大会。"],
    why: [
      ["net", ["Empresários e governo ligados ao comércio exterior. Bom para reputação.", "Business people and government working on foreign trade. Good for reputation.", "外贸领域的企业家与政府代表。有助于提升声誉。"]],
      ["profit", ["Pouca venda direta: vale pela relação.", "Few direct sales: it is worth it for the relationships.", "直接销售不多：价值在于建立关系。"]],
    ] },
  { id: "ecdayco", lv: 3, n: ["eCommerce DAY Colômbia e Peru", "eCommerce DAY Colombia and Peru", "哥伦比亚与秘鲁电商日"], city: ["Bogotá e Lima", "Bogotá and Lima", "波哥大与利马"], from: "2027-05-13", to: "2027-05-13", when: ["Bogotá em 13 mai; Lima em junho, sem dia", "Bogotá on 13 May; Lima in June, day not set", "波哥大 5 月 13 日；利马 6 月，日期未定"], conf: "site", part: ["Só a data de Bogotá", "Bogotá date only", "仅波哥大日期"], cost: 2, best: ["sales"],
    url: "https://ecommerceday.org/",
    sum: ["Lojistas e fornecedores de e-commerce de dois países já cobertos pela NexaPay.", "Online retailers and suppliers in two countries NexaPay already covers.", "NexaPay 已覆盖的两个国家的电商零售商与服务商。"],
    why: [
      ["sales", ["Os links de pagamento já funcionam nos dois. Priorizar o país com mais clientes ativos.", "Payment links already work in both. Put first the country with more active clients.", "两国均已支持付款链接。优先选择活跃客户更多的国家。"]],
    ] },
  { id: "paytech", lv: 3, n: ["PayTech Conf", "PayTech Conf", "PayTech Conf 支付大会"], city: ["Bogotá, Colômbia", "Bogotá, Colombia", "哥伦比亚波哥大"], from: "2027-05-21", to: "2027-05-21", conf: "sec", cost: 2, best: ["partners"],
    url: "https://www.spreedly.com/blog/top-payments-conferences-to-attend", off: false,
    sum: ["Pagamentos em tempo real, adquirência e fintechs da Colômbia.", "Real-time payments, acquiring and fintechs in Colombia.", "哥伦比亚的实时支付、收单与金融科技。"],
    why: [
      ["partners", ["Para achar o parceiro local de cobrança e repasse.", "To find a local partner for collections and payouts.", "寻找本地收付款合作方。"]],
    ] },
  { id: "lacday", lv: 3, n: ["LAC Day, expo da América Latina e Caribe", "LAC Day, Latin America and Caribbean expo", "拉美和加勒比国家经贸文化博览会"], city: ["Pequim, China", "Beijing, China", "中国北京"], when: ["A de 2026 foi marcada para 19 e 20 set", "2026's was set for 19–20 Sep", "2026 年定于 9 月 19–20 日"], conf: "tba", cost: 3, best: ["net"],
    url: "https://global.chinadaily.com.cn/a/202604/24/WS69eb77cfa310d6866eb4572c.html", off: false,
    sum: ["Expo de comércio e cultura feita pelas embaixadas latino-americanas na China.", "Trade and culture expo run by Latin American embassies in China.", "由拉美驻华使馆联合举办的经贸文化博览会。"],
    why: [
      ["net", ["Contato com embaixadas. Só vale se a equipe já estiver na China.", "Contact with embassies. Worth it only if the team is already in China.", "可接触各国使馆。仅在团队已在中国时值得参加。"]],
    ] },

  // ---------- 4 · Dinners and receptions ----------
  { id: "meetbrazil", lv: 4, n: ["Meet Brazil, noite na Canton Fair", "Meet Brazil, an evening at Canton Fair", "Meet Brazil 广交会之夜"], city: GZ, venue: ["Canton Fair Complex", "Canton Fair Complex", "广交会展馆"], when: ["A 1ª foi em 17 out 2026, das 16h40 às 21h", "The first was on 17 Oct 2026, 4:40 to 9 pm", "首届于 2026 年 10 月 17 日 16:40–21:00 举行"], conf: "tba", cost: 3, best: ["sales", "net", "profit"],
    url: "https://www.meetbrazil.org/",
    sum: ["Noite de negócios entre empresários brasileiros e empresas chinesas, durante a feira.", "Business evening for Brazilian entrepreneurs and Chinese companies during the fair.", "广交会期间巴西企业家与中国企业的商务之夜。"],
    why: [
      ["sales", ["Importadores brasileiros e empresas chinesas que buscam parceiro no Brasil, na mesma sala.", "Brazilian importers and Chinese companies looking for partners in Brazil, in one room.", "巴西进口商与寻找巴西合作伙伴的中国企业同处一室。"]],
      ["net", ["Uma noite de conversa, sem estandes: bom para o primeiro contato.", "An evening of conversation, without booths: good for a first contact.", "以交流为主、不设展位：适合初次接触。"]],
      ["profit", ["Em 2026 a entrada foi gratuita, com vagas limitadas: aproveita a viagem já paga.", "Entry was free in 2026, with limited places: it makes more of a trip already paid for.", "2026 年免费入场、名额有限：可充分利用已支付的行程。"]],
    ] },
  { id: "visione", lv: 4, n: ["Jantar da missão Visione", "Visione mission dinner", "Visione 商务考察团晚宴"], city: ["Xangai e Guangzhou", "Shanghai and Guangzhou", "上海与广州"], from: "2027-04-10", to: "2027-04-21", when: ["datas da viagem; dia do jantar não divulgado", "dates of the trip; dinner day not published", "为行程日期；晚宴日期未公布"], conf: "site", part: ["Só as datas da viagem", "Trip dates only", "仅行程日期"], cost: 3, best: ["sales", "partners", "net"],
    url: "https://www.visionecomex.com.br/post/canton-fair-fase-1-abril-2027-sua-proxima-oportunidade-comeca-na-china",
    sum: ["Jantar de networking do grupo de importadores que a assessoria Visione leva à Canton Fair.", "Networking dinner for the group of importers that the adviser Visione takes to Canton Fair.", "进口顾问 Visione 带领的广交会进口商团组交流晚宴。"],
    why: [
      ["sales", ["São importadores em viagem de compra: pagar o fornecedor é assunto da semana.", "They are importers on a buying trip: paying the supplier is the subject of the week.", "均为赴华采购的进口商：向供应商付款正是当周要务。"]],
      ["net", ["Grupo fechado, que viaja junto por dias: a conversa vai além do cartão de visita.", "A closed group that travels together for days: the talk goes beyond a business card.", "成员固定、同行多日：交流不止于交换名片。"]],
      ["partners", ["É restrito ao grupo: propor à Visione apoiar o jantar em troca de apresentação.", "It is for the group only: offer Visione to support the dinner in return for an introduction.", "仅限团组成员：可向 Visione 提议赞助晚宴以换取引荐。"]],
    ] },
  { id: "cny", lv: 4, n: ["Recepções do Ano Novo Chinês", "Chinese New Year receptions", "春节招待会"], city: SP, when: ["O ano novo é em 6 fev 2027; convites a anunciar", "New year falls on 6 Feb 2027; invitations to come", "春节为 2027 年 2 月 6 日；邀请待公布"], conf: "tba", cost: 1, best: ["net"],
    url: "https://camarabrasilchina.com/", off: false, src: "https://brasilchina.org.br/a-ccdibc-organizada-festa-de-confraternizacao-para-celebrar-o-ano-novo-lunar-chines/",
    sum: ["Câmaras Brasil-China já celebraram a data com associados, advogados e comerciantes em São Paulo.", "Brazil-China chambers have marked the date with members, lawyers and traders in São Paulo.", "巴中商会曾在圣保罗与会员、律师及商人共庆春节。"],
    why: [
      ["net", ["Primeira chance do ano com a comunidade empresarial chinesa daqui. Pedir convite às câmaras em janeiro.", "The year's first chance with the Chinese business community here. Ask the chambers for an invitation in January.", "年内首个接触当地华商群体的机会。一月即向商会索取邀请。"]],
      ["profit", ["Custa quase nada e aquece as reuniões de março e abril.", "It costs next to nothing and warms up the meetings of March and April.", "几乎零成本，并为三、四月的会面预热。"]],
    ] },
];

/** One free-licence photo per event, from Wikimedia Commons (file events/<id>.webp, cropped and resized). */
export interface Photo { what: L3; by: string; lic: string; file: string }
export const PHOTOS: Record<string, Photo> = {
  homelife: { what: ["São Paulo Expo, o pavilhão da feira", "São Paulo Expo, the fair's venue", "展会场馆 São Paulo Expo"], by: "GL Events Exhibitions Ltda., PANROTAS Editora", lic: "Attribution", file: "São_Paulo_Expo_após_a_inauguração_-_2016.jpg" },
  ccbec: { what: ["Centro de exposições de Shenzhen, local da feira", "Shenzhen World exhibition centre, the fair's venue", "展会场馆：深圳国际会展中心"], by: "Dinkun Chen", lic: "CC BY-SA 4.0", file: "Shenzhen_World_Exhibition_&_Convention_Center_(7).jpg" },
  fuzhou: { what: ["Fuzhou vista do rio", "Fuzhou seen from the river", "从江面眺望福州"], by: "Listwiseafford", lic: "CC BY-SA 4.0", file: "Fuzhou_skyline_2.jpg" },
  forumecbr: { what: ["Pavilhão do Distrito Anhembi em outra feira, 2025", "A Distrito Anhembi hall during another fair, 2025", "Distrito Anhembi 展馆，2025 年另一场展会"], by: "AnugaBrazil", lic: "CC BY-SA 4.0", file: "Anuga_Select_Brazil_2025_–_Pavilhão_de_Exposição_em_São_Paulo.jpg" },
  canton: { what: ["Complexo da Canton Fair, em Guangzhou", "The Canton Fair complex in Guangzhou", "广州广交会展馆"], by: "Tim Wu", lic: "CC BY-SA 4.0", file: "Aerial_View,_Zone_A,_Canton_Fair_Complex_20230701-A.jpg" },
  eletrolar: { what: ["Equipamentos em outra feira no Distrito Anhembi, 2025", "Appliances at another fair in Distrito Anhembi, 2025", "Distrito Anhembi 另一场展会上的设备，2025 年"], by: "AnugaBrazil", lic: "CC BY-SA 4.0", file: "Anuga_Select_Brazil_2025_–_Área_de_Exposição_em_São_Paulo.jpg" },
  intermodal: { what: ["Guindastes no porto de Santos", "Cranes at the port of Santos", "桑托斯港的起重机"], by: "Mike Peel (www.mikepeel.net)", lic: "CC BY-SA 4.0", file: "At_Santos,_Brazil_2017_105.jpg" },
  chinalac: { what: ["Costa Verde, em Lima", "The Costa Verde in Lima", "利马绿色海岸"], by: "Pol eck", lic: "CC BY-SA 2.0", file: "Avenida_Costa_Verde.jpg" },
  febraban: { what: ["Entrada de outra feira no Distrito Anhembi, 2025", "Entrance to another fair at Distrito Anhembi, 2025", "Distrito Anhembi 另一场展会入口，2025 年"], by: "AnugaBrazil", lic: "CC BY-SA 4.0", file: "Anuga_Select_Brazil_2025_–_Entrada_do_Pavilhão_em_São_Paulo.jpg" },
  automec: { what: ["Discos de freio, imagem ilustrativa", "Brake discs, for illustration", "刹车盘（示意图）"], by: "Robert Couse-Baker", lic: "CC BY 2.0", file: "365-010_-_disc_brakes_-_Flickr_-_Robert_Couse-Baker.jpg" },
  intersolar: { what: ["Expo Center Norte, local da feira", "Expo Center Norte, the fair's venue", "展会场馆 Expo Center Norte"], by: "LuanCampSouza93", lic: "CC0", file: "Entrada_Pavilhão_Norte_Expo_Center_Norte.jpg" },
  blockchainrio: { what: ["Zona portuária do Rio de Janeiro", "Rio de Janeiro's port area", "里约热内卢港区"], by: "Marinha do Brasil", lic: "CC BY-SA 2.0", file: "Grandes_Veleiros_(27673310446).jpg" },
  ecdayar: { what: ["Puente de la Mujer, em Buenos Aires", "Puente de la Mujer in Buenos Aires", "布宜诺斯艾利斯女人桥"], by: "Andrzej Otrębski", lic: "CC BY-SA 4.0", file: "Buenos_Aires_Most_Kobiety_4.jpg" },
  money2020: { what: ["Centro de convenções Queen Sirikit, local do evento, em 2022", "Queen Sirikit convention centre, the venue, in 2022", "活动场馆：诗丽吉王后国家会议中心，2022 年"], by: "Reversemos.sapanaht", lic: "CC BY-SA 4.0", file: "Queen_Sirikit_National_Conventional_Center_during_APEC’22_period.jpg" },
  mrc: { what: ["Avenida Paulista, perto do hotel do evento", "Avenida Paulista, near the event's hotel", "活动酒店附近的保利斯塔大道"], by: "Mike Peel (www.mikepeel.net)", lic: "CC BY-SA 4.0", file: "At_Avenida_Paulista,_São_Paulo_2019_69.jpg" },
  fintecham: { what: ["Centro de convenções de Miami Beach, local do evento", "Miami Beach Convention Center, the venue", "活动场馆：迈阿密海滩会议中心"], by: "Alexf", lic: "CC BY-SA 4.0", file: "MBMB_Convention_Center_back2.jpg" },
  vtex: { what: ["Centro de São Paulo", "Downtown São Paulo", "圣保罗市中心"], by: "Boaventuravinicius", lic: "CC BY-SA 4.0", file: "Edifício_Altino_Arantes.jpg" },
  logistique: { what: ["Balneário Camboriú vista do alto", "Balneário Camboriú from above", "俯瞰巴尔内阿里奥坎布里乌"], by: "Brasilka2", lic: "CC BY-SA 3.0", file: "Balneario_Camboriu_aerea.JPG" },
  gsources: { what: ["Porto de Victoria, em Hong Kong", "Victoria Harbour, Hong Kong", "香港维多利亚港"], by: "Mk2010", lic: "CC BY-SA 4.0", file: "Aqua_Luna,_a_Chinese_Junk_in_Victoria_Harbour_(Hong_Kong).jpg" },
  szfair: { what: ["Centro de convenções de Shenzhen, em Futian", "Shenzhen Convention & Exhibition Center, in Futian", "深圳会展中心（福田）"], by: "Dinkun Chen", lic: "CC BY-SA 4.0", file: "Shenzhen_Convention_&_Exhibition_Center_(11).jpg" },
  sibos: { what: ["Marina Bay Sands, em Singapura", "Marina Bay Sands, Singapore", "新加坡滨海湾金沙"], by: "Balon Greyjoy", lic: "CC0", file: "20190819_Marina_Bay_Sands-2.jpg" },
  sff: { what: ["Palco do festival em 2017", "The festival's stage in 2017", "2017 年金融科技节舞台"], by: "Sadmnmn", lic: "CC BY-SA 4.0", file: "Singapore_FinTech_Festival.jpg" },
  cebc: { what: ["Zona oeste de São Paulo", "The west side of São Paulo", "圣保罗西区"], by: "Luis Esnal", lic: "CC BY 2.0", file: "Instituto_Tomie_Ohtake_8.jpg" },
  abracam: { what: ["Centro de São Paulo", "Central São Paulo", "圣保罗市中心"], by: "Aurélio Scetta", lic: "CC BY 3.0", file: "City_Of_Sao_Paulo_(3232614).jpeg" },
  comexhoje: { what: ["Guindastes e contêineres no porto de Santos, imagem ilustrativa", "Cranes and containers at the port of Santos, for illustration", "桑托斯港的起重机与集装箱（示意图）"], by: "Mike Peel (www.mikepeel.net)", lic: "CC BY-SA 4.0", file: "At_Santos,_Brazil_2017_105.jpg" },
  meetingcomex: { what: ["Centro de Joinville", "Central Joinville", "若因维利市中心"], by: "Unmoralisch", lic: "CC BY-SA 3.0", file: "01_JoinvilleCentro.jpg" },
  enaex: { what: ["Navio da Marinha na Baía de Guanabara, com o Museu do Amanhã ao fundo", "Navy ship in Guanabara Bay, with the Museum of Tomorrow behind", "瓜纳巴拉湾的海军舰艇，远处为明日博物馆"], by: "Marinha do Brasil", lic: "CC BY-SA 2.0", file: "A_MB_mantém_presença_na_área_marítima_das_proximidades_da_cúpula_do_G20_(54157430533).jpg" },
  ecdayco: { what: ["Miraflores, em Lima", "Miraflores, Lima", "利马米拉弗洛雷斯"], by: "Maurice Chédel", lic: "Public domain", file: "Costa_Verde_Miraflores.JPG" },
  paytech: { what: ["Centro de Bogotá", "Downtown Bogotá", "波哥大市中心"], by: "Felipe Restrepo Acosta", lic: "CC BY-SA 3.0", file: "Avenida_26,_centro_de_Bogotá.JPG" },
  lacday: { what: ["Embaixada da Colômbia em Pequim", "Embassy of Colombia in Beijing", "哥伦比亚驻华大使馆"], by: "Krokodyl", lic: "CC BY 3.0", file: "Colombian_Embassy_Beijing_9060.JPG" },
  meetbrazil: { what: ["Entre os pavilhões da Canton Fair", "Between the halls of the Canton Fair", "广交会展馆之间"], by: "Dinkun Chen", lic: "CC BY-SA 4.0", file: "CANTON_FAIR_COMPLEX_(2).jpg" },
  visione: { what: ["Sala privada de restaurante em Pequim, imagem ilustrativa", "Private restaurant room in Beijing, for illustration", "北京某餐厅包间（示意图）"], by: "N509FZ", lic: "CC BY-SA 4.0", file: "Private_room_at_Xinjiang_Plaza,_Beijing_(20220101170729).jpg" },
  cny: { what: ["Dança do leão na Liberdade, São Paulo, 2015", "Lion dance in Liberdade, São Paulo, 2015", "2015 年圣保罗自由区舞狮"], by: "Paulo Guereta", lic: "CC BY 2.0", file: "Ano_Novo_Chinês_-_Ano_da_Cabra_-_2015_(16603461322).jpg" },
};
export const photoPage = (p: Photo) => "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(p.file);

const day = (iso: string) => Date.parse(iso + "T00:00:00Z") / 864e5;
/** Whole days from `now` (São Paulo calendar) to an ISO day. */
export function daysTo(iso: string, now = new Date()): number {
  let t = iso;
  try { t = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(now); } catch { t = now.toISOString().slice(0, 10); }
  return Math.round(day(iso) - day(t));
}
export const isPast = (e: Ev, now = new Date()) => !!e.to && daysTo(e.to, now) < 0;
/** What cannot wait, with the last useful day. Past ones disappear. */
export const TODO: { id: string; by: string; t: L3 }[] = [
  { id: "fuzhou", by: "2027-01-15", t: ["Pedir o preço de um estande na área de pagamentos, à venda desde 21 de dezembro.", "Ask for the price of a booth in the payments zone, on sale since 21 December.", "询问支付展区展位价格，该展区自 12 月 21 日起招展。"] },
  { id: "intermodal", by: "2027-01-21", t: ["Comprar os ingressos: o primeiro lote, de R$ 170, acaba em 21 de janeiro.", "Buy the tickets: the first batch, at R$170, ends on 21 January.", "购买门票：170 雷亚尔的首批票 1 月 21 日截止。"] },
  { id: "cny", by: "2027-02-05", t: ["Pedir convite às câmaras Brasil-China ainda em janeiro: o ano novo é em 6 de fevereiro.", "Ask the Brazil-China chambers for an invitation in January: new year falls on 6 February.", "一月内向巴中商会索取邀请：春节为 2 月 6 日。"] },
];
export const todo = (now = new Date()) => TODO.filter((x) => daysTo(x.by, now) >= 0);
export const evBy = (id: string) => EVENTS.find((e) => e.id === id)!;
const goDays = (e: Ev): [string, string] => e.go || [e.from!, e.to!];
/** Conferences and fairs of levels 1 and 2 on at the same time, on the days we would go. */
export const sameDays = (e: Ev) => { if (!e.from || e.lv > 2) return []; const [a, b] = goDays(e); return EVENTS.filter((x) => { if (x.id === e.id || x.lv > 2 || !x.from) return false; const [c, d] = goDays(x); return c <= b && d >= a; }); };
export const dated = () => EVENTS.filter((e) => e.from).sort((a, b) => a.from!.localeCompare(b.from!) || a.lv - b.lv);
export const nextMustGo = (now = new Date()) => dated().find((e) => e.lv === 1 && daysTo(e.from!, now) >= 0);
