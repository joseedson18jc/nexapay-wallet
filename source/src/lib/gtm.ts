/**
 * GTM strategy: how NexaPay grows in the Brazilian market with its partner and investor, Banco BS2.
 * Banco BS2 signed a strategic investment agreement with NexaPay in September 2026 (announced 7–8 October 2026)
 * and supports NexaPay's FX interface and core Brazilian collection and payment infrastructure.
 * Facts carry a public source; numbers marked as our assumption are inputs for managers to challenge.
 * The amount and terms of the BS2 agreement are not public and are never shown or guessed here.
 */
import type { L3 } from "./i18n";
import { store } from "./i18n";
import { all, isExp, revBrl, stageOf, takeRate, usdBrl, volMid, shareOf, weighted, fit, type Prospect } from "./radar";

/** Banco BS2's icon, from its own site (trademark of Banco BS2 S.A.; shown only to identify the bank). */
export const BS2_LOGO = "data:image/webp;base64,UklGRg4HAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSLsAAAABgFvbtmpl3++xfwrwAtzdiTSDThhEpKTWgUNGDBkREZm7u557z27g5D8iJgARoGfx+J/GKt92ZlKIAg6ZZVq934oIXHaPwatFQfjcjQhW+E+r/3lR5tq/JJhF4QIW6Wm316OyM1qulE41jZ5jtF04Zd5kyX8loNxRLQsc3dVgWOB1+TTFMOEq0gcUszRILdD4Sh/UoiDKWUQi6D4mKfYq6edcxCGC3Pyh0uCbzXY4AIgA6e5JewdrgAgAAFZQOCAsBgAAUB8AnQEqYABgAD5RJI5FI6IhE5392DgFBLMAaL8Av4DXEe2ebbbe224MzgPE+6SfmI/Xv9QPdo9H3oAf0n+79ZZ6CHlsex1+5fsAfrf/9tay8Nde/9p8KfHF6Cfydov8V8qvOntUf43wgf3LtCePf1f/YcaPbccZvQA/jv9b/532zfSr/Kf+byxfmP9+/7HuDfyv+t/8TsLejSb/n2vVsmI9g6kYdGeb5viAeNKQZzI3DWHu/+z19iYDrD+J2KoDafTuctdghAe+PziuSAI9Oc+r1rW+R1n2595tq2GGRdejukx60/697ic/TwQBY4SfRlEwPVvqRXeVdWhZh/p8MhbfdAD++yAo1oMC6wcf/jBXa0NNNqP76Af70A/3YL/ADW1h2F0aMbg4k2B6F+4Bg52w3gRRyn/AP5u0Vh4ZD8fbt/sFHm0JT7tin5/1kz/2z89p9ID2V75vmXaUY7LoPPTnS6mHrKM4z1BfFtv+jzxrP20DZVCY/oUgNB4/lDlvfzN//b0t3+fu0T2Tn84+ML/82VWZnNVS8f3Gxf/Nc+XziootHt2jWR+QZcBN0HL7xvNwz4hMv351w+bMfxzH5PX+i0fDpJJ/YvzGfGvYbxaUymZ3/zWG1t+hHytjlITb/u3fcpZPmOvwcXRezOaZjA5cZZZEeUGAdWdT2Wh3nwNsVwphAPncF4xlX2DEL+P/mJxA67KZZ+O8Lyo1kEyX8m/3EyRewzjA+2v03+V8ZPEx0p8/hBSbN26/4Lr2MYhmtI3HnP2kf/wsTKS0/SfBoVK2Q3TNh3EAL4f5gSJWkgUOniQ1/gkfM9EiRulbPPRWVnKdFIzYGrtemaCzMtQQyuz7ay+kruRIKVo2guhPtyv3ODld48Ooq4LCpYssEr0vYw8ZIzFMPxl1i3nyGMh+NAuxfEXJzbZnrTdW/7AslU/mc42j71AV1NkPDKsNrh97KCCdc/FoF6nvZwbzOJKPEM3Nuei4KCuTlK4CBYrpkTP4fDj0Hxbe0tW9M1ig3cJuYmOVyOkyBD52A9tza4fqc9Tyv8gCAh/bf89kfkKYZPlVhL+bZpoc6DPR/VQNz2OMyNqhjryzLebf/DiCqH/QwCTKMc+V9vVMx7P7mISZqc+ncT6ZM8/ydzgPBMBSJ7rxBMSs1Isv88J/1u9CoqupiwELPQnatvam9OpPhNAUNXFjaE+yB0SW65hk9vtHR+LrLL8viDrife3MEnMegE5qj4jiLUOpx/Ip7dBkeXpNdY7pfiBtuRmVQAA5BRzyZSE+yYKBaGhLVnuGvLuCbEiJ59vRU0RsoN+N84N4eB2UF/75xPven26PLFuOGgkFTLlQodAOXNnJsx9rwJohcrFgWVFq4xVz3gYWWpjyMgtXpkb9Px8KnS0kFx4r40MO72szVaoSdVZRB63uBTlvj466FDiHeTRsr6JpCQNMf+kSDfEUDvJeoJsL0RBNL4k8CuAjRWiRTgkPu/KCsW8/KBz7Tk5Fzmu3MwneqW2xMDhmY+MoCcKyy2NQJOr26W/7z+7U0sW4r8jRe3WhaoZLJKlkGFqjLiiZ/++5RKjOB41057ZYKQBT68HrkDeHX6Ufs698oyTjhf7TJTLyZOON/7+oUJdopf+ffsCtHz1W6IfHM7lBDGQRKf0dHJqVBKsf7RK2KcQqbqaAVWu8TKBUrwkNnSX1MxPfwbEp7BBNHIFEv6YGwdEDyKmDXrjTW2XWFTsqH1A6cuVSMY9tpo8HSZF9/z7GPd+NyUErPkozEErREm3AKvMPLeeK8y4Y85fri0ZV6XvMFAsFCpKA8QbUpqE78yId/lQIRercXP3Zvu9i17WRiykos9N162HgMM18hgxSPO06wqsvdDnQ/+wL5oby0AaTNKCW6cjX7csz3Df9wjDPEaYF4KUiOqqx8ZSw6z/5gEydVe7BpiDBw8VuX6Z5dtKJLDX5asyXUtbXtllEfislrBXHxeh/4JavEpO3nAoctxD5QSL6TZz9DYE8F0qGOBNgtTGIWHPrBNyt8OYj4ps/PM8A5D9DhJ7XhqkAL1c1twlZ6uaMQ/YpniTmcLac34I9ECctFY22Zf8KQnyAzW3fcdJE82hYoKgAAAA=";

export const SRC = {
  nxNews: "https://b2b-nexapay.com/en/news/banco-bs2-strategic-investment-nexapay.html",
  nxNewsPt: "https://b2b-nexapay.com/pt-br/news/banco-bs2-strategic-investment-nexapay.html",
  nxNewsZh: "https://b2b-nexapay.com/news/banco-bs2-strategic-investment-nexapay.html",
  valor: "https://valor.globo.com/financas/noticia/2026/10/07/bs2-investe-na-fintech-nexapay-para-ampliar-atuao-em-pagamentos-entre-sia-e-amrica-latina.ghtml",
  nxHome: "https://b2b-nexapay.com/en/",
  nxComp: "https://b2b-nexapay.com/en/company-compliance.html",
  nxStories: "https://b2b-nexapay.com/en/customer-stories.html",
  uai: "https://www.uai.com.br/app/noticia/mundo-corporativo/2025/02/10/noticia-mundo-corporativo,354798/fintech-lanca-plataforma-de-pagamento-b2b-no-brasil.shtml",
  ifrs: "https://www.bancobs2.com.br/wp-content/uploads/2026/03/Demonstracoes-Financeiras-Consolidadas-em-IFRS-de-2025.pdf",
  h126: "https://www.bancobs2.com.br/wp-content/uploads/2026/09/Demonstracoes-Financeiras-BS2-1-Semestre-2026.pdf",
  pjTerms: "https://www.bancobs2.com.br/wp-content/uploads/2025/11/MODELO-TC-Conta-Internacional-PJ-Multimoeda-12.11.2025-1.pdf",
  pay25: "https://www.bancobs2.com.br/wp-content/uploads/2026/03/Demonstracoes-Financeiras-de-2025-bs2-payments.pdf",
  cmp25: "https://www.bancobs2.com.br/wp-content/uploads/2026/04/02_MAR26_CMP_01_RELATORIO-ANUAL-COMPLIANCE-2025-1.pdf",
  pf24: "https://www.infomoney.com.br/business/pf-investiga-bancos-bonsucesso-rendimento-e-fintechs-em-suposto-esquema-de-r-75-bi/",
  nxMkt: "https://b2b-nexapay.com/en/brazil-marketplace-collection.html",
  nxMktAll: "https://b2b-nexapay.com/en/marketplace-collection.html",
  nxTrade: "https://b2b-nexapay.com/en/brazil-trade-collection.html",
  nxLinks: "https://b2b-nexapay.com/en/payment-links.html",
  nxPix: "https://b2b-nexapay.com/en/pix-api-collection.html",
  nxLocal: "https://b2b-nexapay.com/en/local-payments-api.html",
  nxStart: "https://b2b-nexapay.com/en/get-started.html",
  nxGuide: "https://b2b-nexapay.com/en/guides/brazil-local-account-vs-wallet-vs-settlement-account.html",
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
export type SecK = "thesis" | "market" | "reg" | "bs2" | "icp" | "models" | "econ" | "plan" | "channels" | "comp" | "risks" | "cycle" | "kpis" | "general";
export const SECS: { k: SecK; l: L3 }[] = [
  { k: "thesis", l: ["Tese e insights", "Thesis and insights", "核心论点与洞察"] },
  { k: "market", l: ["Mercado e ICP", "Market and ICP", "市场与 ICP"] },
  { k: "reg", l: ["Regulação", "Regulation", "监管"] },
  { k: "bs2", l: ["Parceria BS2", "BS2 partnership", "BS2 合作"] },
  { k: "icp", l: ["Mercados-alvo e ICP", "Target markets and ICP", "目标市场与 ICP"] },
  { k: "models", l: ["Modelos de parceria", "Partnership models", "合作模式"] },
  { k: "econ", l: ["Economia", "Economics", "经济测算"] },
  { k: "plan", l: ["Plano por fases", "Phased plan", "分阶段计划"] },
  { k: "channels", l: ["Canais", "Channels", "渠道"] },
  { k: "comp", l: ["Concorrência", "Competition", "竞争"] },
  { k: "risks", l: ["Riscos", "Risks", "风险"] },
  { k: "cycle", l: ["Ciclo de vendas", "Sales cycle", "销售周期"] },
  { k: "kpis", l: ["Metas e KPIs", "Targets and KPIs", "目标与 KPI"] },
  { k: "general", l: ["Geral", "General", "综合"] },
];
export const secL = (k: string) => SECS.find((x) => x.k === k)?.l || SECS[SECS.length - 1].l;

// ========== THESIS ==========
export const RECO: L3 = [
  "Usar a parceria com o Banco BS2, nosso investidor e parceiro de câmbio e infraestrutura, para levar a NexaPay aos importadores brasileiros que pagam a China: 10 importadores-piloto do radar agora, a base middle market do BS2 em seguida, e a autorização própria avaliada em paralelo.",
  "Use the partnership with Banco BS2, our investor and FX and infrastructure partner, to take NexaPay to Brazilian importers who pay China: 10 pilot importers from the radar now, BS2's middle-market base next, and our own authorization assessed in parallel.",
  "借助我们的投资方及外汇与基础设施合作伙伴 Banco BS2，将 NexaPay 推向向中国付款的巴西进口商：现在从雷达选出 10 家试点进口商，随后拓展 BS2 的中型企业客户群，同时并行评估自有牌照。",
];
export const INSIGHTS: { t: L3; d: L3; src: Src[] }[] = [
  { t: ["A janela regulatória é agora", "The regulatory window is now", "监管窗口就在当下"],
    d: ["A Resolução BCB 561 (em vigor desde 01/10/2026) reserva o eFX a instituições autorizadas pelo Banco Central. Quem opera sem autorização tem até 31/05/2027 para pedir. Muitos estrangeiros agora vão correr atrás de um banco brasileiro; a NexaPay já tem o BS2 como parceiro e investidor. É hora de vender.",
      "Resolution BCB 561 (in force since 01/10/2026) reserves eFX for institutions authorized by the Central Bank. Providers without authorization have until 31/05/2027 to apply. Many foreign players will now hunt for a Brazilian bank; NexaPay already has BS2 as partner and investor. It is time to sell.",
      "巴西央行第 561 号决议（2026 年 10 月 1 日起生效）规定 eFX 仅限央行授权机构经营，未获授权者须在 2027 年 5 月 31 日前申请。许多外国机构现在才开始寻找巴西银行；NexaPay 已拥有 BS2 这一合作伙伴兼投资方。现在正是拓展销售的时机。"],
    src: [s("Machado Meyer", SRC.efxMM), s("Lefosse", SRC.efxLef)] },
  { t: ["A demanda é grande e mal atendida", "Demand is large and underserved", "需求巨大且服务不足"],
    d: ["40.059 empresas brasileiras importaram da China em 2024, 19.393 delas médias ou grandes. Contratos de câmbio pequenos pagam cerca de 4× o spread dos grandes: é aí que um preço justo ganha clientes.",
      "40,059 Brazilian companies imported from China in 2024, 19,393 of them mid-sized or large. Small FX contracts pay about 4× the spread of large ones: that is where a fair price wins clients.",
      "2024 年有 40,059 家巴西企业自华进口，其中 19,393 家为中大型企业。小额外汇合同的点差约为大额的 4 倍：合理定价正是赢得客户之处。"],
    src: [s("MDIC", SRC.mdic), s("BCB", SRC.bcb)] },
  { t: ["O BS2 já está do nosso lado", "BS2 is already on our side", "BS2 已与我们站在一起"],
    d: ["Em setembro de 2026 o BS2 assinou um acordo de investimento estratégico na NexaPay, anunciado em 07/10/2026. O banco dá suporte à nossa interface de câmbio e à infraestrutura de cobrança e pagamento no Brasil, e o diretor de câmbio cita como alvo comum importadores, exportadores, vendedores de marketplace e e-commerce.",
      "In September 2026 BS2 signed a strategic investment agreement with NexaPay, announced on 07/10/2026. The bank supports our FX interface and the collection and payment infrastructure in Brazil, and its head of FX names importers, exporters, marketplace sellers and e-commerce as the shared target.",
      "2026 年 9 月，BS2 与 NexaPay 签署战略投资协议，并于 2026 年 10 月 7 日对外公布。该行为我们的换汇界面及巴西收付款基础设施提供支持；其外汇执行董事表示，双方共同面向进口商、出口商、电商平台卖家和电商企业。"],
    src: [s("NexaPay", SRC.nxNews), s("Valor Econômico", SRC.valor)] },
  { t: ["O BS2 mira o mesmo cliente que nós", "BS2 targets the same client we do", "BS2 与我们瞄准同一类客户"],
    d: ["O BS2 é um banco digital para empresas e mira o middle market (faturamento de R$ 1 a 50 milhões por ano, segundo o CEO). Já tem trilhos internacionais: Easy Pay, API de Pix para instituições estrangeiras e portal de parceiros de câmbio. Nós trazemos o lado asiático e os importadores do radar.",
      "BS2 is a digital bank for companies aiming at the middle market (R$1 to 50 million revenue a year, per its CEO). It already has cross-border rails: Easy Pay, a Pix API for foreign institutions and an FX partner portal. We bring the Asian side and the radar's importers.",
      "BS2 是面向企业的数字银行，主攻中型市场（据其 CEO，年营收 100 万至 5000 万雷亚尔）。它已具备跨境通道：Easy Pay、面向境外机构的 Pix API 以及外汇合作伙伴门户。我们带来亚洲端能力和雷达中的进口商。"],
    src: [s("Bloomberg Línea", SRC.ceo), s("NeoFeed", SRC.mid), s("PR Newswire", SRC.easy)] },
  { t: ["O trilho real→yuan já existe", "The real→yuan rail already exists", "雷亚尔→人民币通道已具备"],
    d: ["O ICBC do Brasil é o banco de compensação do yuan no país desde 2023, e o Bocom BBM foi o primeiro no Brasil ligado ao CIPS. Pagar em CNY sem passar pelo dólar é possível e reduz uma conversão.",
      "ICBC do Brasil has been the country's yuan clearing bank since 2023, and Bocom BBM was the first in Brazil on CIPS. Paying in CNY without going through the dollar is possible and removes one conversion.",
      "中国工商银行（巴西）自 2023 年起担任巴西人民币清算行，交银 BBM 是巴西首家接入 CIPS 的银行。不经美元直接以人民币付款已可行，可省去一次换汇。"],
    src: [s("CNN Brasil", SRC.icbc), s("Suno", SRC.cips)] },
  { t: ["A concorrência chinesa está chegando", "Chinese competition is arriving", "中国竞争者正在进入"],
    d: ["A XTransfer abriu escritório em São Paulo (05/2026) com o Ouribank, e a Airwallex tem licença de instituição de pagamento no Brasil. A NexaPay já tem mais de 200 relações com comerciantes e vendedores (08/2026); a corrida agora é pelos importadores brasileiros.",
      "XTransfer opened a São Paulo office (05/2026) with Ouribank, and Airwallex holds a Brazilian payment-institution licence. NexaPay already has 200+ merchant and seller relationships (08/2026); the race now is for Brazilian importers.",
      "XTransfer 于 2026 年 5 月在圣保罗设立办公室并与 Ouribank 合作，Airwallex 已获巴西支付机构牌照。NexaPay 已拥有 200 多家商户与卖家关系（2026 年 8 月）；现在的竞争焦点是巴西进口商。"],
    src: [s("Forbes Brasil", SRC.xt), s("FX News Group", SRC.awx), s("NexaPay", SRC.nxHome)] },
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
  "Nossa leitura, a confirmar com o jurídico: pagamentos grandes de importação são contratos de câmbio e precisam de um banco autorizado como contraparte. O BS2, autorizado pelo Banco Central, já dá suporte à nossa interface de câmbio e à infraestrutura de cobrança e pagamento; a NexaPay faz cadastro, documentos, cotação e o lado asiático. Isto não é parecer jurídico.",
  "Our reading, to confirm with counsel: large import payments are FX contracts and need an authorized bank as counterparty. BS2, authorized by the Central Bank, already supports our FX interface and the collection and payment infrastructure; NexaPay handles onboarding, documents, quotes and the Asian side. This is not legal advice.",
  "我们的理解（需法律顾问确认）：大额进口付款属于外汇合同，需由获授权银行作为交易对手。获巴西央行授权的 BS2 已为我们的换汇界面及收付款基础设施提供支持；NexaPay 负责开户、单据、报价及亚洲端。本内容不构成法律意见。",
];
export const PATHS: { k: string; t: L3; time: L3; cost: L3; dep: L3; reco?: boolean }[] = [
  { k: "A", t: ["Com o BS2 (em vigor): o banco dá a infraestrutura de câmbio e pagamentos; a NexaPay origina, opera e atende", "With BS2 (in place): the bank provides the FX and payments infrastructure; NexaPay originates, operates and serves", "与 BS2 合作（已落地）：银行提供外汇与支付基础设施；NexaPay 负责获客、运营与服务"], time: ["já ativo; importação em 2–4 meses", "live; imports in 2–4 months", "已上线；进口业务 2–4 个月"], cost: ["baixo", "low", "低"], dep: ["alta", "high", "高"] },
  { k: "B", t: ["Autorização própria de instituição de pagamento com eFX", "Own payment-institution authorization with eFX", "自行申请含 eFX 的支付机构牌照"], time: ["12–24 meses", "12–24 months", "12–24 个月"], cost: ["alto: capital e time de compliance", "high: capital and a compliance team", "高：资本金与合规团队"], dep: ["baixa", "low", "低"] },
  { k: "A+B", t: ["Crescer com o BS2 e avaliar B em paralelo", "Grow with BS2 and assess B in parallel", "与 BS2 共同成长，并行评估 B"], time: ["receita de importação em 2–4 meses", "import revenue in 2–4 months", "2–4 个月产生进口业务收入"], cost: ["médio", "medium", "中"], dep: ["cai com o tempo", "falls over time", "逐步降低"], reco: true },
];
export const PATH_NOTE: L3 = ["Prazos e custos são estimativa nossa.", "Times and costs are our estimate.", "时间与成本为我们的估算。"];

// ========== THE BS2 PARTNERSHIP (public facts) ==========
export const DEAL: { k: L3; v: L3; src: Src[] }[] = [
  { k: ["Investimento", "Investment", "投资"], v: ["Acordo de investimento estratégico do Banco BS2 na NexaPay, assinado em setembro de 2026. As empresas não revelaram o valor.", "Strategic investment agreement from Banco BS2 in NexaPay, signed in September 2026. The companies did not disclose the amount.", "Banco BS2 对 NexaPay 的战略投资协议，于 2026 年 9 月签署。双方未披露金额。"], src: [s("NexaPay", SRC.nxHome), s("Valor Econômico", SRC.valor)] },
  { k: ["Anúncio", "Announcement", "公告"], v: ["Valor Econômico em 07/10/2026; comunicado da NexaPay em 08/10/2026, em português, inglês e chinês.", "Valor Econômico on 07/10/2026; NexaPay's release on 08/10/2026, in Portuguese, English and Chinese.", "《Valor Econômico》于 2026 年 10 月 7 日报道；NexaPay 于 2026 年 10 月 8 日发布葡、英、中三语公告。"], src: [s("Valor Econômico", SRC.valor), s("NexaPay", SRC.nxNews)] },
  { k: ["Papel do BS2", "BS2's role", "BS2 的角色"], v: ["Infraestrutura bancária e financeira: dá suporte à interface de câmbio e à infraestrutura central de cobrança e pagamento no Brasil. Não é o provedor de BaaS da NexaPay (esse papel é da GOWD).", "Banking and financial infrastructure: supports the FX interface and the core Brazilian collection and payment infrastructure. It is not NexaPay's BaaS provider (that role is GOWD's).", "银行与金融基础设施：为换汇界面及巴西核心收付款提供支持。BS2 不是 NexaPay 的 BaaS 服务商（该角色由 GOWD 承担）。"], src: [s("NexaPay, compliance", SRC.nxComp)] },
  { k: ["Para quem", "Who it serves", "服务对象"], v: ["Importadores, exportadores, vendedores de marketplace e empresas de e-commerce que operam entre a Ásia e o Brasil.", "Importers, exporters, marketplace sellers and e-commerce companies operating between Asia and Brazil.", "在亚洲与巴西之间经营的进口商、出口商、电商平台卖家和电商企业。"], src: [s("NexaPay", SRC.nxNews)] },
  { k: ["Outros investidores", "Other investors", "其他投资方"], v: ["Vários executivos do setor financeiro brasileiro investiram como pessoas físicas, de forma independente do BS2.", "Several Brazilian financial-industry figures invested personally, independently of BS2.", "多位巴西金融业资深人士以个人身份投资，与 BS2 的投资相互独立。"], src: [s("NexaPay", SRC.nxHome)] },
  { k: ["Limite", "Boundary", "边界"], v: ["O investimento não é garantia do BS2 sobre fundos de clientes, aprovação de contas, disponibilidade de produtos ou resultado de transações.", "The investment is no BS2 guarantee of client funds, account approval, product availability or transaction outcomes.", "该投资不构成 BS2 对客户资金、账户审批、产品可用性或交易结果的任何担保。"], src: [s("NexaPay", SRC.nxHome)] },
];
export const QUOTES: { q: L3; who: string; role: L3 }[] = [
  { q: ["Mais do que um investimento, trata-se de construir juntos uma infraestrutura financeira capaz de simplificar transações e gerar novos negócios entre os dois mercados.", "More than an investment, this is about jointly building a financial infrastructure capable of simplifying transactions and driving new business between the two markets.", "这不仅是一项投资，更是双方共同建设金融基础设施的合作，旨在让两个市场之间的交易更加便捷，创造新的商业机会。"], who: "Marcos Magalhães", role: ["CEO do BS2", "CEO, BS2", "BS2 首席执行官"] },
  { q: ["Juntos, estamos desenvolvendo soluções mais eficientes, seguras e alinhadas às necessidades de importadores, exportadores, vendedores de marketplaces e empresas de e-commerce, ajudando a simplificar transações e impulsionar negócios entre os mercados.", "Together, we are developing solutions that are more efficient, secure and aligned with the needs of importers, exporters, marketplace sellers and e-commerce companies, helping simplify transactions and drive business between the markets.", "双方正共同开发更高效、更安全的解决方案，满足进出口企业、电商平台卖家及其他电商企业的业务需求，让两个市场之间的交易更加便捷，支持企业拓展业务。"], who: "Carlos Eduardo Tavares de Andrade Jr.", role: ["Diretor Executivo de Câmbio do BS2", "Executive Director of Foreign Exchange, BS2", "BS2 外汇业务执行董事"] },
  { q: ["O comércio entre a Ásia e a América Latina está entrando em um novo ciclo de crescimento, mas ainda há espaço para avançar a infraestrutura financeira que sustenta esse movimento. Esta parceria representa alinhamento estratégico e um compromisso compartilhado de desenvolver soluções que fortaleçam essa conexão.", "Trade between Asia and Latin America is entering a new growth cycle, but there is still room to advance the financial infrastructure that supports this progress. This partnership represents strategic alignment and a shared commitment to developing solutions that strengthen this connection.", "亚洲与拉丁美洲贸易正进入新的增长周期，支撑跨境业务的金融基础设施也需要进一步完善。此次合作体现了双方一致的战略方向，以及共同开发解决方案、促进两个市场互联互通的长期承诺。"], who: "Wei Duan", role: ["Fundadora e CEO da NexaPay", "Founder and CEO, NexaPay", "NexaPay 创始人兼首席执行官"] },
];
/** NexaPay's own path to the BS2 deal, from its public pages. */
export const NX_PATH: { d: string; t: L3; x: L3; src: Src }[] = [
  { d: "05/2024", t: ["NexaPay Pte. Ltd. (Singapura)", "NexaPay Pte. Ltd. (Singapore)", "NexaPay Pte. Ltd.（新加坡）"], x: ["Marca, operação regional, tecnologia e propriedade intelectual (UEN 202417570W)", "Brand, regional operations, technology and IP (UEN 202417570W)", "品牌、区域运营、技术与知识产权（UEN 202417570W）"], src: s("NexaPay", SRC.nxComp) },
  { d: "07/2024", t: ["NexaPay Brasil Ltda. (Curitiba)", "NexaPay Brasil Ltda. (Curitiba)", "NexaPay Brasil Ltda.（库里蒂巴）"], x: ["Tecnologia e operação locais (CNPJ 55.767.457/0001-18); não é banco", "Local technology and operations (CNPJ 55.767.457/0001-18); not a bank", "本地技术与运营（CNPJ 55.767.457/0001-18）；并非银行"], src: s("NexaPay", SRC.nxComp) },
  { d: "10/2024", t: ["NexaPay Fintech LLC (Nova York)", "NexaPay Fintech LLC (New York)", "NexaPay Fintech LLC（纽约）"], x: ["Contratação de comerciantes e liquidação; registrada no FinCEN como MSB (registro, não licença)", "Merchant contracting and settlement; registered with FinCEN as an MSB (a registration, not a licence)", "商户签约与结算；已在 FinCEN 登记为 MSB（登记而非牌照）"], src: s("NexaPay", SRC.nxComp) },
  { d: "02/2025", t: ["Plataforma B2B lançada no Brasil", "B2B platform launched in Brazil", "在巴西推出 B2B 平台"], x: ["Pix em reais para o comprador e dólares para o vendedor; foco em importadores de eletrônicos, têxteis, peças de veículos elétricos e bens de consumo", "Pix in reais for the buyer and dollars for the seller; focus on importers of electronics, textiles, EV parts and consumer goods", "买方以雷亚尔 Pix 付款，卖方收美元；聚焦电子、纺织、电动车零部件和消费品进口商"], src: s("UAI", SRC.uai) },
  { d: "05/2025", t: ["Primeiros clientes", "First merchants", "首批商户"], x: ["Coleta em marketplaces, pagamentos locais, câmbio e liquidação internacional em uso", "Marketplace collections, local payments, FX and international settlement in use", "电商平台收款、本地付款、换汇与跨境结算投入使用"], src: s("NexaPay", SRC.nxHome) },
  { d: "03/2026", t: ["Receita recorrente", "Recurring revenue", "持续付费"], x: ["Comerciantes passam a pagar pelo serviço de forma contínua", "Merchants start paying for the service on an ongoing basis", "商户开始持续付费使用服务"], src: s("NexaPay", SRC.nxHome) },
  { d: "08/2026", t: ["Escala", "Scale", "规模化"], x: ["200+ relações com comerciantes e vendedores; 5+ instituições de pagamento parceiras", "200+ merchant and seller relationships; 5+ partner payment institutions", "200 多家商户与卖家关系；5 家以上合作支付机构"], src: s("NexaPay", SRC.nxHome) },
  { d: "09/2026", t: ["Investimento do Banco BS2", "Banco BS2 investment", "Banco BS2 投资"], x: ["Acordo de investimento assinado; anunciado em 07–08/10/2026", "Investment agreement signed; announced on 07–08/10/2026", "签署投资协议；于 2026 年 10 月 7–8 日公布"], src: s("NexaPay", SRC.nxNews) },
];

// ========== BANCO BS2 ==========
export const BS2_PROFILE: { k: L3; v: L3 | string; src: Src }[] = [
  { k: ["Relação com a NexaPay", "Relationship with NexaPay", "与 NexaPay 的关系"], v: ["Investidor estratégico (acordo de 09/2026) e parceiro de infraestrutura de câmbio, cobrança e pagamento", "Strategic investor (09/2026 agreement) and FX, collection and payment infrastructure partner", "战略投资方（2026 年 9 月协议）及外汇、收付款基础设施合作伙伴"], src: s("NexaPay", SRC.nxNews) },
  { k: ["Razão social", "Legal name", "公司名称"], v: ["Banco BS2 S.A. (antigo Banco Bonsucesso), fundado em 1992", "Banco BS2 S.A. (formerly Banco Bonsucesso), founded in 1992", "Banco BS2 S.A.（原 Banco Bonsucesso），成立于 1992 年"], src: s("BS2, IFRS 2025", SRC.ifrs) },
  { k: ["CNPJ", "CNPJ", "企业税号"], v: "71.027.866/0001-34", src: s("BS2, IFRS 2025", SRC.ifrs) },
  { k: ["Sede", "Head office", "总部"], v: ["Belo Horizonte (MG)", "Belo Horizonte (MG)", "贝洛奥里藏特（米纳斯吉拉斯州）"], src: s("BS2, IFRS 2025", SRC.ifrs) },
  { k: ["Foco", "Focus", "定位"], v: ["Banco para empresas desde 2021, nos segmentos de PMEs e Corporate; em 2024 o CEO destacou o middle market, de R$ 1 a 50 milhões de faturamento por ano", "A bank for companies since 2021, in the SME and Corporate segments; in 2024 the CEO singled out the middle market, R$1 to 50 million revenue a year", "自 2021 年起专注企业客户，分为中小企业与大企业两大板块；2024 年 CEO 强调年营收 100 万至 5000 万雷亚尔的中型企业"], src: s("BS2, H1 2026", SRC.h126) },
  { k: ["CEO", "CEO", "首席执行官"], v: ["Marcos Magalhães, desde 2021 (ex-Itaú Unibanco e Rede)", "Marcos Magalhães, since 2021 (ex-Itaú Unibanco and Rede)", "Marcos Magalhães，2021 年起（曾任职伊塔乌联合银行及 Rede）"], src: s("Finsiders", SRC.ceo21) },
  { k: ["Presidente do conselho", "Board chair", "董事会主席"], v: ["Marcos Grodetzky (ex-CFO da Cielo)", "Marcos Grodetzky (former Cielo CFO)", "Marcos Grodetzky（Cielo 前首席财务官）"], src: s("Finsiders", SRC.chair) },
  { k: ["Reguladores", "Regulators", "监管机构"], v: ["Banco Central do Brasil; Cayman Islands Monetary Authority (unidade internacional)", "Central Bank of Brazil; Cayman Islands Monetary Authority (international unit)", "巴西中央银行；开曼群岛金融管理局（国际业务单元）"], src: s("BS2, IFRS 2025", SRC.ifrs) },
  { k: ["1º semestre de 2026", "First half of 2026", "2026 年上半年"], v: ["Lucro de R$ 46,7 mi (4,4× o 1S25); patrimônio líquido de R$ 1.037,9 mi; Basileia de 13,98%; volume de câmbio de R$ 49,2 bi (+52%)", "Net income R$46.7M (4.4× 1H25); equity R$1,037.9M; Basel ratio 13.98%; FX volume R$49.2bn (+52%)", "净利润 4670 万雷亚尔（为 2025 年上半年的 4.4 倍）；净资产 10.379 亿雷亚尔；巴塞尔比率 13.98%；外汇交易量 492 亿雷亚尔（+52%）"], src: s("BS2, H1 2026", SRC.h126) },
  { k: ["2025 (IFRS)", "2025 (IFRS)", "2025 年（IFRS）"], v: ["Patrimônio líquido ≈ R$ 1,0 bi (+3%); índice de Basileia 14,12%", "Equity ≈ R$1.0bn (+3%); Basel ratio 14.12%", "净资产约 10 亿雷亚尔（+3%）；巴塞尔比率 14.12%"], src: s("BS2, IFRS 2025", SRC.ifrs) },
  { k: ["Ponto de atenção", "Watch point", "关注点"], v: ["A BS2 Payments (ex-Adiq) tirou R$ 22,5 mi do lucro de 2025; sem ela, R$ 94,5 mi. No 1S26 o efeito caiu para −R$ 2,8 mi (−R$ 20,9 mi no 1S25)", "BS2 Payments (ex-Adiq) took R$22.5M off 2025 net income; without it, R$94.5M. In 1H26 the hit fell to −R$2.8M (−R$20.9M in 1H25)", "BS2 Payments（原 Adiq）使 2025 年净利润减少 2250 万雷亚尔；剔除后为 9450 万。2026 年上半年影响降至 −280 万（2025 年上半年为 −2090 万）"], src: s("BS2, H1 2026", SRC.h126) },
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
  ["200+ comerciantes e vendedores, produtos ativos no Brasil e na Argentina", "200+ merchants and sellers, products live in Brazil and Argentina", "200 多家商户与卖家，产品已在巴西和阿根廷上线"],
  ["Importadores com fluxo para a China já mapeados no radar, com decisores", "Importers with China flows already mapped in the radar, with decision makers", "雷达中已梳理有对华资金流的进口商及其决策人"],
  ["Lado chinês: cadastro de fornecedores e pagamento em CNY", "The China side: supplier onboarding and CNY payouts", "中国端：供应商开户与人民币付款"],
  ["Operação em português e chinês", "Operations in Portuguese and Chinese", "葡语与中文双语运营"],
  ["Checagem de documentos de comércio (fatura, B/L) e rastreio do pagamento", "Trade-document checks (invoice, B/L) and payment tracking", "贸易单据审核（发票、提单）与付款追踪"],
  ["Equipe com passagem por EBANX, Shopee, SeaMoney e Alibaba", "A team from EBANX, Shopee, SeaMoney and Alibaba", "团队来自 EBANX、Shopee、SeaMoney 和阿里巴巴"],
  ["Roteiro de escrow e crédito ao importador", "Roadmap for escrow and importer credit", "托管与进口商融资路线图"],
];
export const FIT_BS2: L3[] = [
  ["Capital e incentivo alinhado: é investidor da NexaPay", "Capital and aligned incentives: it is a NexaPay investor", "资本与利益一致：BS2 是 NexaPay 的投资方"],
  ["Autorização e contratos de câmbio", "FX authorization and FX contracts", "外汇牌照与外汇合同"],
  ["Pix e contas em reais, inclusive de não residente (Easy Pay)", "Pix and BRL accounts, non-resident ones included (Easy Pay)", "Pix 与雷亚尔账户（含非居民账户，Easy Pay）"],
  ["Portal de parceiros e câmbio white-label já em uso", "Partner portal and white-label FX already in use", "合作伙伴门户与白标外汇已在运行"],
  ["Compliance e prevenção à lavagem de dinheiro de banco", "Bank-grade compliance and anti-money-laundering", "银行级合规与反洗钱"],
  ["Balanço para financiar o importador mais tarde", "A balance sheet to finance importers later", "日后为进口商提供融资的资产负债表"],
];
export const FIT_GAPS: L3[] = [
  ["Crescer o lado do importador brasileiro com o BS2 (o site da NexaPay hoje destaca comerciantes e vendedores asiáticos)", "Grow the Brazilian-importer side with BS2 (NexaPay's site today leads with Asian merchants and sellers)", "与 BS2 共同拓展巴西进口商业务（NexaPay 官网目前主要面向亚洲商户与卖家）"],
  ["Pagamento em CNY: via ICBC/CIPS ou parceiro licenciado na China", "CNY payouts: via ICBC/CIPS or a licensed partner in China", "人民币付款：经工银/CIPS 或中国持牌合作方"],
  ["Quem faz o KYC do importador e do fornecedor chinês", "Who runs KYC on the importer and the Chinese supplier", "由谁负责进口商与中国供应商的 KYC"],
  ["Marketing conjunto na base do BS2 e regra de dono do cliente", "Joint marketing to BS2's base and a client-ownership rule", "在 BS2 客户群中联合营销及客户归属规则"],
];

// ========== TARGET MARKETS AND ICP: BS2 × NEXAPAY (checked against filings and NexaPay's pages, 12/2026) ==========
/** The corridor has two sides: BS2's clients pay, NexaPay's merchants get paid (or the reverse for exporters). */
export const CORRIDOR: { k: "bs2" | "nx"; who: L3; has: L3; src: Src[] }[] = [
  { k: "bs2", who: ["Empresas domiciliadas no Brasil: PMEs e Corporate, com foco no middle market", "Brazil-domiciled companies: SMEs and Corporate, with a middle-market focus", "注册在巴西的企业：中小企业与大企业，重点是中型企业"], has: ["Crédito, câmbio, seguros e pagamentos. A Conta Internacional PJ é exclusiva para empresas domiciliadas no Brasil. Câmbio de R$ 49,2 bi no 1S26 (+52%).", "Credit, FX, insurance and payments. The international PJ account is only for companies domiciled in Brazil. FX volume R$49.2bn in 1H26 (+52%).", "提供信贷、外汇、保险与支付。国际企业账户仅限注册在巴西的企业开立。2026 年上半年外汇交易量 492 亿雷亚尔（+52%）。"], src: [s("BS2, H1 2026", SRC.h126), s("BS2, PJ account terms", SRC.pjTerms)] },
  { k: "nx", who: ["Empresas asiáticas (sobretudo chinesas) que vendem ou operam no Brasil e na América Latina", "Asian (mostly Chinese) companies selling into or operating in Brazil and Latin America", "在巴西及拉美销售或经营的亚洲企业（以中国企业为主）"], has: ["Contas locais em nome do comerciante, links de pagamento, API Pix e liquidação de BRL para USD, com cadastro (KYB) da empresa no exterior. 200+ comerciantes e vendedores em 08/2026.", "Merchant-named local accounts, payment links, a Pix API and BRL-to-USD settlement, with KYB of the overseas company. 200+ merchants and sellers in 08/2026.", "提供商户同名本地账户、支付链接、Pix API 及雷亚尔兑美元结算，并对境外企业做 KYB。截至 2026 年 8 月有 200 多家商户与卖家。"], src: [s("NexaPay", SRC.nxNews), s("NexaPay", SRC.nxHome)] },
];
export const CORRIDOR_SO: L3 = ["Os clientes quase não se sobrepõem: são os dois lados do mesmo comércio. O BS2 atende quem paga no Brasil; a NexaPay atende quem vende da Ásia. Juntar os dois lados mantém o fluxo, o câmbio e o dado do documento dentro da parceria.", "The client bases barely overlap: they are the two sides of the same trade. BS2 serves the payer in Brazil; NexaPay serves the seller from Asia. Joining both sides keeps the flow, the FX and the document data inside the partnership.", "双方客户几乎不重叠，恰是同一笔贸易的两端：BS2 服务巴西的付款方，NexaPay 服务来自亚洲的卖方。把两端连起来，资金流、换汇和单据数据都留在合作体系内。"];

/** Who does what, from NexaPay's compliance page. */
export const ENTITIES: { n: string; where: L3; role: L3; src: Src }[] = [
  { n: "NexaPay Pte. Ltd.", where: ["Singapura · UEN 202417570W", "Singapore · UEN 202417570W", "新加坡 · UEN 202417570W"], role: ["Marca, operação regional, tecnologia e propriedade intelectual", "Brand, regional operations, technology and IP", "品牌、区域运营、技术与知识产权"], src: s("NexaPay", SRC.nxComp) },
  { n: "NexaPay Fintech LLC", where: ["Nova York · registro MSB no FinCEN", "New York · FinCEN MSB registration", "纽约 · FinCEN MSB 登记"], role: ["Contrato com comerciantes e liquidação; a BRL Wallet é um saldo contábil da NexaPay, não uma conta bancária", "Merchant contracts and settlement; the BRL Wallet is a NexaPay bookkeeping balance, not a bank account", "商户签约与结算；BRL Wallet 是 NexaPay 的记账余额，并非银行账户"], src: s("NexaPay", SRC.nxGuide) },
  { n: "NexaPay Brasil Ltda.", where: ["Curitiba · CNPJ 55.767.457/0001-18", "Curitiba · CNPJ 55.767.457/0001-18", "库里蒂巴 · CNPJ 55.767.457/0001-18"], role: ["Tecnologia e operação locais; não é banco", "Local technology and operations; not a bank", "本地技术与运营；并非银行"], src: s("NexaPay", SRC.nxComp) },
  { n: "Banco BS2 S.A.", where: ["Belo Horizonte · banco múltiplo autorizado pelo Banco Central", "Belo Horizonte · multiple bank authorized by the Central Bank", "贝洛奥里藏特 · 经巴西央行批准的综合性银行"], role: ["Investidor; interface de câmbio e infraestrutura central de cobrança e pagamento; não é o BaaS da NexaPay", "Investor; FX interface and core collection and payment infrastructure; not NexaPay's BaaS", "投资方；外汇界面及核心收付款基础设施；不是 NexaPay 的 BaaS"], src: s("NexaPay", SRC.nxComp) },
  { n: "GOWD", where: ["Gowd Instituição de Pagamento Ltda. (Brasil)", "Gowd Instituição de Pagamento Ltda. (Brazil)", "Gowd Instituição de Pagamento Ltda.（巴西）"], role: ["Parceira de BaaS: contas locais e pagamentos dos produtos aplicáveis, sujeitos a aprovação", "BaaS partner: local accounts and payments for applicable products, subject to approval", "BaaS 合作方：为适用产品提供本地账户与支付，须经审批"], src: s("NexaPay", SRC.nxComp) },
];
export const ENTITY_NOTE: L3 = ["Um relatório de terceiros cita o Z.ro Bank como parceiro de BaaS; a página de compliance atual da NexaPay cita só a GOWD. Seguimos a página oficial.", "A third-party report names Z.ro Bank as a BaaS partner; NexaPay's current compliance page names only GOWD. We follow the official page.", "第三方报告称 Z.ro Bank 为 BaaS 合作方；NexaPay 现行合规页面只列出 GOWD。我们以官方页面为准。"];

/** BS2, first half of 2026 (R$ millions unless noted). */
export const BS2_H1: { l: L3; v: L3; sub: L3 }[] = [
  { l: ["Lucro líquido", "Net income", "净利润"], v: ["R$ 46,7 mi", "R$46.7M", "4670 万雷亚尔"], sub: ["4,4× o 1S25 (R$ 10,6 mi)", "4.4× 1H25 (R$10.6M)", "为 2025 年上半年的 4.4 倍（1060 万）"] },
  { l: ["Volume de câmbio", "FX volume", "外汇交易量"], v: ["R$ 49,2 bi", "R$49.2bn", "492 亿雷亚尔"], sub: ["+52% sobre o 1S25", "+52% on 1H25", "较 2025 年上半年 +52%"] },
  { l: ["Carteira de crédito", "Credit book", "信贷余额"], v: ["R$ 2,5 bi", "R$2.5bn", "25 亿雷亚尔"], sub: ["estável desde dez/25", "flat since Dec/25", "与 2025 年 12 月持平"] },
  { l: ["Captação", "Funding", "资金来源"], v: ["R$ 7,8 bi", "R$7.8bn", "78 亿雷亚尔"], sub: ["+24% desde dez/25", "+24% since Dec/25", "较 2025 年 12 月 +24%"] },
  { l: ["Patrimônio líquido", "Equity", "净资产"], v: ["R$ 1.037,9 mi", "R$1,037.9M", "10.379 亿雷亚尔"], sub: ["aumento de capital de R$ 103 mi em 05/2026, homologado em 07/2026", "R$103M capital increase in 05/2026, approved by the BCB in 07/2026", "2026 年 5 月增资 1.03 亿，7 月获央行批准"] },
  { l: ["Índice de Basileia", "Basel ratio", "巴塞尔比率"], v: ["13,98%", "13.98%", "13.98%"], sub: ["14,12% em dez/25", "14.12% in Dec/25", "2025 年 12 月为 14.12%"] },
];
/** Credit book by sector at 30/06/2026, R$ millions (note 10c of the 1H26 statements). */
export const BS2_CREDIT: { l: L3; v: number }[] = [
  { l: ["Comércio varejista", "Retail", "零售"], v: 462.3 },
  { l: ["Imobiliário", "Real estate", "房地产"], v: 378.3 },
  { l: ["Serviços", "Services", "服务业"], v: 373.6 },
  { l: ["Indústria", "Industry", "工业"], v: 350.7 },
  { l: ["Agronegócio", "Agribusiness", "农业"], v: 274.3 },
  { l: ["Fincorp", "Fincorp", "金融公司"], v: 213.1 },
  { l: ["Infraestrutura", "Infrastructure", "基础设施"], v: 206.4 },
  { l: ["Mineração", "Mining", "采矿"], v: 101.6 },
  { l: ["Transporte", "Transport", "运输"], v: 83.2 },
  { l: ["Administração pública", "Public sector", "公共部门"], v: 41.6 },
  { l: ["Instituições financeiras", "Financial institutions", "金融机构"], v: 38.2 },
  { l: ["Pessoa física", "Individuals", "个人"], v: 25.1 },
];
export const BS2_CREDIT_NOTE: L3 = ["Por produto: capital de giro R$ 1,17 bi (46%); financiamento de exportação, importação e ACC R$ 210 mi (+28% em seis meses); risco sacado R$ 76 mi.", "By product: working capital R$1.17bn (46%); export, import and ACC finance R$210M (+28% in six months); supply-chain finance (risco sacado) R$76M.", "按产品：流动资金贷款 11.7 亿雷亚尔（46%）；进出口及 ACC 融资 2.1 亿（半年 +28%）；供应链融资（risco sacado）7600 万。"];

/** BS2's target clients and what each means for NexaPay. */
export const BS2_ICP: { seg: L3; ev: L3; nx: L3; src: Src[] }[] = [
  { seg: ["Importadores e exportadores", "Importers and exporters", "进出口企业"], ev: ["Câmbio de R$ 49,2 bi no 1S26 (+52%); financiamento de comércio exterior de R$ 210 mi (+28%); Conta Internacional PJ só para empresas do Brasil", "FX volume R$49.2bn in 1H26 (+52%); trade finance R$210M (+28%); international PJ account only for Brazilian companies", "2026 年上半年外汇 492 亿（+52%）；贸易融资 2.1 亿（+28%）；国际企业账户仅限巴西企业"], nx: ["São o lado pagador do corredor; a NexaPay traz o fornecedor chinês, o pagamento em CNY e o documento checado", "They are the payer side of the corridor; NexaPay brings the Chinese supplier, the CNY payout and the checked documents", "他们是通道的付款方；NexaPay 带来中国供应商、人民币付款与已核验单据"], src: [s("BS2, H1 2026", SRC.h126), s("BS2, PJ account terms", SRC.pjTerms)] },
  { seg: ["Capital de giro e cadeia de fornecimento", "Working capital and supply chain", "流动资金与供应链"], ev: ["Capital de giro é 46% da carteira (R$ 1,17 bi); risco sacado R$ 76 mi", "Working capital is 46% of the book (R$1.17bn); supply-chain finance R$76M", "流动资金贷款占 46%（11.7 亿）；供应链融资 7600 万"], nx: ["Pedido, fatura e B/L checados na NexaPay podem embasar crédito do BS2 ao importador mais tarde", "Orders, invoices and B/Ls checked in NexaPay can later back BS2 credit to the importer", "在 NexaPay 核验的订单、发票和提单，日后可支持 BS2 向进口商放贷"], src: [s("BS2, H1 2026", SRC.h126)] },
  { seg: ["Plataformas, fintechs e BaaS", "Platforms, fintechs and BaaS", "平台、金融科技与 BaaS"], ev: ["Operação inclui BaaS; a BS2 Payments (ex-Adiq) processou R$ 16,4 bi em 2025; Easy Pay para fintechs de câmbio, marketplaces e carteiras", "Operations include BaaS; BS2 Payments (ex-Adiq) processed R$16.4bn in 2025; Easy Pay for FX fintechs, marketplaces and wallets", "业务包括 BaaS；BS2 Payments（原 Adiq）2025 年处理 164 亿雷亚尔；Easy Pay 面向外汇金融科技、平台和钱包"], nx: ["A própria NexaPay é esse tipo de parceiro; base para white-label e para levar plataformas asiáticas ao BS2", "NexaPay is itself this kind of partner; a base for white-label and for bringing Asian platforms to BS2", "NexaPay 本身就是这类合作方；可作为白标基础，并把亚洲平台引入 BS2"], src: [s("BS2, H1 2026", SRC.h126), s("BS2 Payments, 2025", SRC.pay25), s("PR Newswire", SRC.easy)] },
  { seg: ["Setores da carteira", "Sectors in the book", "信贷行业分布"], ev: ["Varejo (R$ 462 mi), imobiliário, serviços, indústria e agronegócio (R$ 274 mi, 11%)", "Retail (R$462M), real estate, services, industry and agribusiness (R$274M, 11%)", "零售（4.62 亿）、房地产、服务业、工业与农业（2.74 亿，11%）"], nx: ["Varejo, indústria e agro também lideram o radar: prospectar junto nesses setores", "Retail, industry and agro also lead the radar: prospect jointly in those sectors", "零售、工业与农业也是雷达中的重点行业：在这些行业联合拓客"], src: [s("BS2, H1 2026", SRC.h126)] },
];

/** NexaPay's client archetypes, from its product pages. */
export const NX_ICP: { k: string; t: L3; who: L3; how: L3; src: Src[] }[] = [
  { k: "A", t: ["Vendedores de marketplace", "Marketplace sellers", "电商平台卖家"], who: ["Vendedores e marcas internacionais em marketplaces brasileiros (a página cita Mercado Livre, Shopee, TikTok Shop e TEMU como cenários, sem parceria oficial; Amazon ainda não está aberta)", "International sellers and brands on Brazilian marketplaces (the page names Mercado Livre, Shopee, TikTok Shop and TEMU as scenarios, not official partnerships; Amazon is not open yet)", "在巴西电商平台经营的跨境卖家和品牌（页面以 Mercado Livre、Shopee、TikTok Shop、TEMU 为场景示例，并非官方合作；Amazon 尚未开放）"], how: ["Conta local em nome do vendedor (CNPJ, ou CPF para pessoa física); Pix e TED; BRL para USD em geral em T+1; até R$ 250 mil por transação, sujeito a análise", "Local account in the seller's name (CNPJ, or CPF for individuals); Pix and TED; BRL to USD, usually T+1; up to R$250,000 per transaction, subject to review", "卖家同名本地账户（CNPJ，个人可用 CPF）；Pix 与 TED；雷亚尔兑美元，通常 T+1；单笔最高 25 万雷亚尔，以审核为准"], src: [s("NexaPay", SRC.nxMkt)] },
  { k: "B", t: ["Comércio direto e B2B", "Direct and B2B trade", "直销与 B2B 贸易"], who: ["Tradings, feiras, sites próprios e venda por redes sociais, sem empresa no Brasil", "Traders, trade fairs, own websites and social selling, with no company in Brazil", "贸易商、展会、独立站与社交电商，在巴西无公司实体"], how: ["Links de pagamento por Pix QR, chave Pix ou TED, enviados por WhatsApp, TikTok ou e-mail; saldo na BRL Wallet", "Payment links by Pix QR, Pix key or TED, sent over WhatsApp, TikTok or email; balance in the BRL Wallet", "通过 WhatsApp、TikTok 或邮件发送 Pix 二维码、Pix 密钥或 TED 支付链接；余额计入 BRL Wallet"], src: [s("NexaPay", SRC.nxTrade), s("NexaPay", SRC.nxLinks)] },
  { k: "C", t: ["Plataformas e apps", "Platforms and apps", "平台与应用"], who: ["Plataformas, apps e sites que cobram consumidores ou empresas na região", "Platforms, apps and websites that charge consumers or businesses in the region", "向区域内消费者或企业收款的平台、应用和网站"], how: ["Pix QR e Pix Automático por API; API de pagamentos locais no Brasil, Argentina, Peru, Colômbia e Bolívia (fora do Brasil, liquidação em USD)", "Pix QR and Pix Automático by API; a local payments API in Brazil, Argentina, Peru, Colombia and Bolivia (settled in USD outside Brazil)", "通过 API 接入 Pix 二维码与 Pix Automático；本地支付 API 覆盖巴西、阿根廷、秘鲁、哥伦比亚和玻利维亚（巴西以外以美元结算）"], src: [s("NexaPay", SRC.nxPix), s("NexaPay", SRC.nxLocal)] },
  { k: "D", t: ["Prestadores de serviço", "Service providers", "服务商"], who: ["Logística, armazenagem, publicidade e outros serviços para quem vende no Brasil", "Logistics, warehousing, advertising and other services for those selling into Brazil", "为对巴销售企业提供物流、仓储、广告等服务的公司"], how: ["Links de pagamento para faturas de serviço; pedido como PSP sujeito a qualificação", "Payment links for service invoices; PSP applications subject to qualification", "以支付链接收取服务账单；申请成为 PSP 须符合资质要求"], src: [s("NexaPay", SRC.nxLinks), s("NexaPay", SRC.nxStart)] },
];
export const NX_GEO: L3 = ["Brasil primeiro; contas na Argentina (CUIT, em ARS); API e links no Peru, Colômbia e Bolívia; o resto da América Latina está nos planos. Escala: 100+ comerciantes em 30/06 (páginas de produto) e 200+ em 08/2026 (página inicial), datas diferentes e não um conflito.", "Brazil first; accounts in Argentina (CUIT, in ARS); API and links in Peru, Colombia and Bolivia; the rest of Latin America is planned. Scale: 100+ merchants on June 30 (product pages) and 200+ in 08/2026 (home page): two dates, not a conflict.", "以巴西为先；阿根廷账户（CUIT，阿根廷比索）；秘鲁、哥伦比亚和玻利维亚提供 API 与链接；计划拓展拉美其他市场。规模：产品页显示 6 月 30 日 100 多家商户，首页显示 2026 年 8 月 200 多家，时间不同，并不矛盾。"];

/** Side-by-side ICP comparison. */
export const ICP_MATRIX: { k: L3; bs2: L3; nx: L3; so: L3 }[] = [
  { k: ["Onde o cliente está", "Where the client is", "客户所在地"], bs2: ["No Brasil (exigência da Conta Internacional PJ)", "In Brazil (required for the international PJ account)", "巴西（国际企业账户的要求）"], nx: ["Na Ásia, vendendo para o Brasil e a região", "In Asia, selling into Brazil and the region", "亚洲，对巴西及区域销售"], so: ["Lados opostos do mesmo pagamento", "Opposite sides of the same payment", "同一笔付款的两端"] },
  { k: ["Porte", "Size", "规模"], bs2: ["PMEs e Corporate; middle market de R$ 1–50 mi/ano", "SMEs and Corporate; middle market of R$1–50M a year", "中小企业与大企业；年营收 100 万–5000 万雷亚尔的中型企业"], nx: ["Do vendedor de marketplace (até R$ 250 mil por transação) à trading e à plataforma", "From the marketplace seller (up to R$250k per transaction) to traders and platforms", "从电商卖家（单笔最高 25 万雷亚尔）到贸易商和平台"], so: ["O importador do radar cabe no middle market do BS2", "The radar's importers fit BS2's middle market", "雷达中的进口商符合 BS2 的中型企业定位"] },
  { k: ["Produto", "Product", "产品"], bs2: ["Crédito, câmbio, seguros, pagamentos; Easy Pay; API Pix QR", "Credit, FX, insurance, payments; Easy Pay; Pix QR API", "信贷、外汇、保险、支付；Easy Pay；Pix 二维码 API"], nx: ["Contas locais, links, API Pix, liquidação BRL→USD", "Local accounts, links, Pix API, BRL→USD settlement", "本地账户、支付链接、Pix API、雷亚尔兑美元结算"], so: ["Front-end NexaPay sobre os trilhos do BS2", "NexaPay front end on BS2's rails", "NexaPay 前端 + BS2 通道"] },
  { k: ["Cadastro", "Onboarding", "开户"], bs2: ["KYC bancário de empresa brasileira; abertura a critério do banco", "Bank KYC of a Brazilian company; opening at the bank's discretion", "对巴西企业做银行级 KYC；开户由银行决定"], nx: ["KYB da empresa no exterior; conta em nome próprio sujeita a aprovação", "KYB of the overseas company; own-name account subject to approval", "对境外企业做 KYB；同名账户须经审批"], so: ["Definir quem faz KYC de cada lado", "Agree who runs KYC on each side", "明确双方各自负责的 KYC"] },
  { k: ["Canal e idioma", "Channel and language", "渠道与语言"], bs2: ["Gerentes, agentes e portal de parceiros de câmbio; português", "Relationship managers, agents and the FX partner portal; Portuguese", "客户经理、代理及外汇合作伙伴门户；葡萄牙语"], nx: ["Digital, em chinês, inglês e português", "Digital, in Chinese, English and Portuguese", "数字化，中英葡三语"], so: ["Marketing conjunto: o BS2 no Brasil, a NexaPay na Ásia", "Joint marketing: BS2 in Brazil, NexaPay in Asia", "联合营销：BS2 负责巴西，NexaPay 负责亚洲"] },
  { k: ["Geografia", "Geography", "地域"], bs2: ["Brasil, com unidade em Cayman", "Brazil, with a Cayman unit", "巴西，并设开曼业务单元"], nx: ["Brasil, Argentina, Peru, Colômbia, Bolívia", "Brazil, Argentina, Peru, Colombia, Bolivia", "巴西、阿根廷、秘鲁、哥伦比亚、玻利维亚"], so: ["A NexaPay leva o BS2 a clientes asiáticos na região", "NexaPay takes BS2 to Asian clients across the region", "NexaPay 帮助 BS2 触达区域内的亚洲客户"] },
];
export const ICP_SYNERGY: L3[] = [
  ["Começar onde os dois lados se encontram: importadores do radar que pagam a China e que já são, ou podem ser, clientes de câmbio do BS2.", "Start where both sides meet: radar importers that pay China and already are, or could be, BS2 FX clients.", "从双方交汇处起步：雷达中向中国付款、且已是或可成为 BS2 外汇客户的进口商。"],
  ["Oferecer aos comerciantes asiáticos da NexaPay o acesso aos compradores brasileiros do BS2, e vice-versa.", "Offer NexaPay's Asian merchants access to BS2's Brazilian buyers, and the reverse.", "让 NexaPay 的亚洲商户接触 BS2 的巴西买家，反之亦然。"],
  ["O financiamento de comércio exterior do BS2 cresceu 28% em seis meses; documentos checados na NexaPay podem alimentar esse crédito.", "BS2's trade finance grew 28% in six months; documents checked in NexaPay can feed that credit.", "BS2 的贸易融资半年增长 28%；在 NexaPay 核验的单据可为此类信贷提供支撑。"],
];

/** What we checked in the external research report. ok = confirmed; diff = differs from the primary source; nf = not found. */
export const REPORT_CHECK: { c: L3; st: "ok" | "diff" | "nf"; n: L3; src: Src[] }[] = [
  { c: ["Números do BS2 no 1S26", "BS2's 1H26 figures", "BS2 2026 年上半年数据"], st: "ok", n: ["Lucro, patrimônio, Basileia e aumento de capital conferem com as demonstrações", "Net income, equity, Basel ratio and capital increase match the statements", "净利润、净资产、巴塞尔比率与增资均与财报一致"], src: [s("BS2, H1 2026", SRC.h126)] },
  { c: ["BS2 Payments: R$ 16,4 bi em 2025", "BS2 Payments: R$16.4bn in 2025", "BS2 Payments：2025 年 164 亿雷亚尔"], st: "ok", n: ["Volume processado conforme as demonstrações de 2025", "Processed volume as per the 2025 statements", "与 2025 年财报中的处理量一致"], src: [s("BS2 Payments, 2025", SRC.pay25)] },
  { c: ["Conta Internacional PJ só para empresas do Brasil", "International PJ account only for Brazilian companies", "国际企业账户仅限巴西企业"], st: "ok", n: ["Cláusula 1.2 dos termos", "Clause 1.2 of the terms", "条款第 1.2 条"], src: [s("BS2, PJ account terms", SRC.pjTerms)] },
  { c: ["Limite de R$ 250 mil; Amazon não aberta", "R$250k cap; Amazon not open", "25 万雷亚尔上限；Amazon 未开放"], st: "ok", n: ["Na página de coleta em marketplaces do Brasil", "On the Brazil marketplace collections page", "见巴西电商平台收款页面"], src: [s("NexaPay", SRC.nxMkt)] },
  { c: ["Selo Pró-Ética da CGU", "CGU Pró-Ética seal", "联邦审计署 Pró-Ética 认证"], st: "ok", n: ["Citado no relatório anual de compliance 2025 do BS2", "Cited in BS2's 2025 annual compliance report", "见 BS2 2025 年度合规报告"], src: [s("BS2, compliance 2025", SRC.cmp25)] },
  { c: ["Faixas PME / Middle Market / Corporate", "SME / Middle Market / Corporate bands", "中小企业/中型企业/大企业分层"], st: "diff", n: ["O relatório do 1S26 cita dois segmentos, PMEs e Corporate; o middle market vem de entrevista do CEO em 2024", "The 1H26 report names two segments, SMEs and Corporate; the middle market comes from a 2024 CEO interview", "2026 年上半年报告只列出中小企业与大企业两类；中型企业说法来自 CEO 2024 年采访"], src: [s("BS2, H1 2026", SRC.h126), s("Bloomberg Línea", SRC.ceo)] },
  { c: ["Z.ro Bank como BaaS", "Z.ro Bank as BaaS", "Z.ro Bank 为 BaaS"], st: "diff", n: ["A página de compliance da NexaPay cita só a GOWD", "NexaPay's compliance page names only GOWD", "NexaPay 合规页面只列出 GOWD"], src: [s("NexaPay", SRC.nxComp)] },
  { c: ["Fundadores", "Founders", "创始人"], st: "diff", n: ["Um cofundador citado no relatório não aparece no site; o site lista Wei Duan (CEO) e Lu Zhao (compliance e risco)", "A co-founder named in the report is not on the site; the site lists Wei Duan (CEO) and Lu Zhao (compliance and risk)", "报告提及的一位联合创始人未出现在官网；官网列出 Wei Duan（CEO）和 Lu Zhao（合规与风控）"], src: [s("NexaPay", SRC.nxHome)] },
  { c: ["Cadastro sem KYC", "Onboarding without KYC", "无需 KYC 开户"], st: "diff", n: ["As páginas da NexaPay exigem KYB da empresa e aprovação da conta", "NexaPay's pages require KYB of the company and account approval", "NexaPay 页面要求对企业做 KYB 并审批账户"], src: [s("NexaPay", SRC.nxStart)] },
  { c: ["Polo de agro em Goiânia; app RayPay; artigo da Kitei", "Goiânia agro hub; RayPay app; Kitei article", "戈亚尼亚农业中心；RayPay 应用；Kitei 文章"], st: "nf", n: ["Não encontramos fonte primária; fica fora da página", "No primary source found; left off the page", "未找到一手来源，未写入本页"], src: [] },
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
  { k: "strat", t: ["5. Aliança estratégica (em curso)", "5. Strategic alliance (under way)", "5. 战略联盟（进行中）"], d: ["Já começou: o BS2 é investidor da NexaPay desde 09/2026. Próximo passo: uma oferta conjunta para o comércio Brasil-China, com marketing para a base do banco.", "Already started: BS2 has been a NexaPay investor since 09/2026. Next step: a joint offer for Brazil-China trade, marketed to the bank's base.", "已经启动：BS2 自 2026 年 9 月起成为 NexaPay 投资方。下一步：推出中巴贸易联合方案，并向银行客户群推广。"],
    effort: ["alto", "high", "高"], time: ["em curso", "under way", "进行中"], share: [40, 60], split: 50, note: ["Os termos do acordo não são públicos; a fatia aqui é só hipótese para a calculadora.", "The agreement's terms are not public; the share here is only an assumption for the calculator.", "协议条款未公开；此处分成仅为测算器假设。"], src: s("NexaPay", SRC.nxNews) },
];
export const MODEL_NOTE: L3 = ["Formas de ampliar a parceria para o corredor de importação. Fatias e prazos são hipóteses nossas, não os termos do acordo com o BS2.", "Ways to extend the partnership to the import corridor. Shares and times are our assumptions, not the terms of the BS2 agreement.", "将合作拓展至进口通道的方式。分成与时间为我们的假设，并非与 BS2 协议的条款。"];
export const MODEL_RECO: L3 = [
  "Recomendação: a aliança (5) já existe. Para os importadores, rodar 1 → 2 em 90 dias com 10 contas do radar, levar 3 (white-label) à próxima revisão com o BS2 e usar 4 para exportadores e vendedores asiáticos. Manter um segundo banco para CNY (ICBC do Brasil ou Bocom BBM).",
  "Recommendation: the alliance (5) already exists. For importers, run 1 → 2 within 90 days with 10 radar accounts, take 3 (white-label) to the next review with BS2 and use 4 for exporters and Asian sellers. Keep a second bank for CNY (ICBC do Brasil or Bocom BBM).",
  "建议：战略联盟（5）已经存在。针对进口商，90 天内以 10 家雷达客户推进模式 1 → 2，在与 BS2 的下次评审中提出模式 3（白标），并以模式 4 服务出口商和亚洲卖家。同时保留第二家人民币银行（工银巴西或交银 BBM）。",
];
export const DD: L3[] = [
  ["O BS2 fecha câmbio de importação paga à China direto em CNY (compensação do ICBC, CIPS) ou só em USD? Qual spread típico e ticket mínimo?", "Does BS2 contract FX for imports paid to China directly in CNY (ICBC clearing, CIPS) or only in USD? What is the typical spread and minimum ticket?", "BS2 能否直接以人民币（经工银清算或 CIPS）办理对华进口付款，还是只能用美元？典型点差和最低金额是多少？"],
  ["O acordo atual cobre o câmbio de importação de empresas brasileiras, ou precisamos de um aditivo? Como fica a receita nesse fluxo?", "Does the current agreement cover import FX for Brazilian companies, or do we need an addendum? How is revenue shared on that flow?", "现有协议是否涵盖巴西企业的进口外汇，还是需要补充协议？该业务的收入如何分配？"],
  ["Quem faz o KYC/KYB do importador e do beneficiário chinês? O banco pode se apoiar no cadastro da NexaPay?", "Who runs KYC/KYB on the importer and the Chinese beneficiary? Can the bank rely on NexaPay's onboarding?", "进口商与中国收款人的 KYC/KYB 由谁负责？银行能否依赖 NexaPay 的开户审核？"],
  ["Easy Pay: um fornecedor chinês (não residente) abre conta em reais a distância? Com que documentos e em quanto tempo?", "Easy Pay: can a Chinese supplier (non-resident) open a BRL account remotely? With which documents and how fast?", "Easy Pay：中国供应商（非居民）能否远程开立雷亚尔账户？需要哪些文件、多长时间？"],
  ["API Pix QR para instituições estrangeiras: o nosso parceiro na China ou em Hong Kong é elegível?", "Pix QR API for foreign institutions: is our partner in China or Hong Kong eligible?", "面向境外机构的 Pix 二维码 API：我们在中国内地或香港的合作方是否符合条件？"],
  ["Pela Res. BCB 561, qual papel a NexaPay assume (prestador de eFX, correspondente, fornecedor de tecnologia)? O limite de US$ 10 mil afeta algo?", "Under Res. BCB 561, which role does NexaPay take (eFX provider, correspondent, tech provider)? Does the US$10k cap affect anything?", "按 561 号决议，NexaPay 的角色是什么（eFX 提供方、代理行还是技术服务商）？1 万美元上限是否有影响？"],
  ["Prazos: horário de corte, liquidação no mesmo dia, confirmações SWIFT/CIPS por API?", "Timing: cut-off times, same-day settlement, SWIFT/CIPS confirmations by API?", "时效：截止时间、当日结算、能否通过 API 获取 SWIFT/CIPS 确认？"],
  ["Marketing conjunto: quais clientes do BS2 importam da China, e como apresentamos a NexaPay a eles? Quem é dono do cliente?", "Joint marketing: which BS2 clients import from China, and how do we introduce NexaPay to them? Who owns the client?", "联合营销：BS2 哪些客户自华进口？我们如何向其介绍 NexaPay？客户归属如何界定？"],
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
  return all().filter((p) => p.tier !== "platform" && stageOf(p.id) !== "lost").reduce((a, p) => a + volMid(p) * shareOf(p), 0) / 12;
}

// ========== PLAN ==========
export const PLAN: { k: string; when: L3; t: L3; items: L3[] }[] = [
  { k: "p0", when: ["0–90 dias · dez/2026–mar/2027", "0–90 days · Dec 2026–Mar 2027", "0–90 天 · 2026 年 12 月至 2027 年 3 月"], t: ["Plano conjunto com o BS2", "Joint plan with BS2", "与 BS2 制定联合计划"], items: [
    ["Confirmar com o jurídico como a Res. BCB 561 se aplica ao fluxo de importação com o BS2", "Confirm with counsel how Res. BCB 561 applies to the import flow with BS2", "与法律顾问确认 561 号决议如何适用于与 BS2 的进口业务"],
    ["Reunião de plano com o BS2: corredor de importação, preço, metas e marketing conjunto", "Planning meeting with BS2: import corridor, pricing, targets and joint marketing", "与 BS2 召开规划会：进口通道、定价、目标与联合营销"],
    ["Escolher 10 importadores-piloto no radar (ICP central, aderência alta)", "Pick 10 pilot importers from the radar (core ICP, high fit)", "从雷达中选出 10 家试点进口商（核心 ICP、高匹配度）"],
    ["Parceiro licenciado na China para CNY; testar 5 pagamentos de ponta a ponta", "Licensed CNY partner in China; test 5 payments end to end", "确定中国持牌人民币合作方；端到端测试 5 笔付款"],
    ["Tabela de preço: spread total contra o banco, por faixa de ticket", "Price list: all-in spread against the bank, by ticket band", "价格表：按金额档位对比银行的综合点差"],
  ] },
  { k: "p1", when: ["3–6 meses", "3–6 months", "3–6 个月"], t: ["Piloto com o BS2", "Pilot with BS2", "与 BS2 试点"], items: [
    ["10 importadores ativos; primeiros US$ 5 mi por mês", "10 active importers; first US$5M a month", "10 家活跃进口商；首批每月 500 万美元"],
    ["Pagamento no mesmo dia; caso de sucesso publicado com o BS2", "Same-day payment; a case study published with BS2", "当日到账；与 BS2 共同发布成功案例"],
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
  { t: ["Base de clientes do BS2", "BS2's client base", "BS2 的客户群"], d: ["Empresas do middle market do BS2 que importam da China. Como investidor, o BS2 ganha quando a NexaPay cresce.", "BS2's middle-market companies that import from China. As an investor, BS2 gains when NexaPay grows.", "BS2 的中型企业客户中自华进口者。作为投资方，NexaPay 的增长也让 BS2 受益。"], how: ["marketing conjunto", "joint marketing", "联合营销"] },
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
  { t: ["O corredor de importação avança devagar no BS2", "The import corridor moves slowly at BS2", "进口通道在 BS2 推进缓慢"], p: 2, i: 3, m: ["Plano conjunto com metas por trimestre e um responsável de cada lado; segundo banco para CNY.", "A joint plan with quarterly targets and an owner on each side; a second bank for CNY.", "制定按季度考核的联合计划，双方各设负责人；引入第二家人民币银行。"] },
  { t: ["Conflito de canal com o Easy Pay do BS2", "Channel conflict with BS2's Easy Pay", "与 BS2 Easy Pay 的渠道冲突"], p: 1, i: 2, m: ["Definir com o BS2 quem atende cada segmento: a NexaPay foca no lado asiático e no importador.", "Agree with BS2 who serves each segment: NexaPay focuses on the Asian side and the importer.", "与 BS2 明确各自服务的客群：NexaPay 专注亚洲端与进口商。"] },
  { t: ["Leitura regulatória errada (Res. 561, correspondente, limite de US$ 10 mil)", "Wrong regulatory reading (Res. 561, correspondent rules, US$10k cap)", "监管理解有误（561 号决议、代理行规则、1 万美元上限）"], p: 2, i: 3, m: ["Parecer jurídico antes do term sheet; banco como contraparte oficial do câmbio.", "Legal opinion before the term sheet; the bank as FX counterparty of record.", "签条款书前取得法律意见；由银行作为正式外汇交易对手。"] },
  { t: ["Dependência de um banco só", "Dependence on a single bank", "依赖单一银行"], p: 3, i: 2, m: ["Segundo banco até o mês 12; autorização própria.", "A second bank by month 12; our own authorization.", "第 12 个月前引入第二家银行；申请自有牌照。"] },
  { t: ["Lavagem de dinheiro via comércio e sanções", "Trade-based money laundering and sanctions", "贸易洗钱与制裁"], p: 2, i: 3, m: ["Fatura e B/L em todo pagamento, triagem dos beneficiários chineses, PLD do banco.", "Invoice and B/L on every payment, screening of Chinese beneficiaries, the bank's AML.", "每笔付款核验发票与提单，筛查中国收款人，配合银行反洗钱。"] },
  { t: ["Guerra de preço (XTransfer, Airwallex)", "Price war (XTransfer, Airwallex)", "价格战（XTransfer、Airwallex）"], p: 2, i: 2, m: ["Competir em serviço e velocidade em CNY; valor extra com escrow e crédito.", "Compete on service and CNY speed; extra value with escrow and credit.", "以服务和人民币到账速度竞争；以托管与融资增加价值。"] },
  { t: ["Pressão financeira no BS2 (BS2 Payments)", "Financial strain at BS2 (BS2 Payments)", "BS2 财务压力（BS2 Payments 拖累）"], p: 1, i: 2, m: ["Acompanhar os balanços: no 1S26, lucro de R$ 46,7 mi, aumento de capital de R$ 103 mi e Basileia de 13,98%; o efeito da BS2 Payments caiu 86%.", "Follow the results: in 1H26, net income R$46.7M, a R$103M capital increase and a 13.98% Basel ratio; the BS2 Payments hit fell 86%.", "跟踪财报：2026 年上半年净利润 4670 万雷亚尔、增资 1.03 亿雷亚尔、巴塞尔比率 13.98%；BS2 Payments 的拖累下降 86%。"] },
  { t: ["Escrutínio de PLD sobre o banco parceiro", "AML scrutiny of the partner bank", "合作银行面临反洗钱审查"], p: 1, i: 3, m: ["Em 08/2024 (Operação Concierge), a imprensa, citando a Reuters, noticiou que a PF apurava contas de duas fintechs sem autorização hospedadas no BS2 (então Bonsucesso) e no Rendimento; o BS2 disse fornecer todas as informações pedidas. O banco tem o selo Pró-Ética da CGU. Manter o KYB e a checagem de documentos da NexaPay e perguntar ao BS2 sobre o desfecho e os controles.", "In 08/2024 (Operação Concierge) the press, citing Reuters, reported that the Federal Police were looking at accounts that two unauthorized fintechs held at BS2 (then Bonsucesso) and Rendimento; BS2 said it was providing all the information requested. The bank holds the CGU Pró-Ética seal. Keep NexaPay's own KYB and document checks, and ask BS2 about the outcome and its controls.", "2024 年 8 月（Concierge 行动），媒体援引路透社报道，联邦警察调查两家未获授权的金融科技公司在 BS2（时称 Bonsucesso）和 Rendimento 开立的账户；BS2 表示正在提供所需的全部信息。该行持有巴西联邦审计署 Pró-Ética 认证。NexaPay 坚持自身的 KYB 与单据审核，并向 BS2 了解调查结果及其内控。"] },
  { t: ["NexaPay ainda é jovem", "NexaPay is still young", "NexaPay 仍处早期"], p: 2, i: 2, m: ["Receita recorrente só desde 03/2026; mostrar números do piloto e usar a credibilidade do BS2 sem prometer garantia do banco.", "Recurring revenue only since 03/2026; show pilot numbers and use BS2's credibility without promising a bank guarantee.", "自 2026 年 3 月起才有持续收入；展示试点数据，借助 BS2 的信誉，但不承诺银行担保。"] },
  { t: ["Cliente achar que o banco garante a NexaPay", "Clients assuming the bank guarantees NexaPay", "客户误以为银行为 NexaPay 担保"], p: 2, i: 2, m: ["Comunicar o investimento com a mesma ressalva do site: não é garantia de fundos, contas ou resultados.", "Present the investment with the site's own caveat: it is no guarantee of funds, accounts or outcomes.", "宣传投资时沿用官网说明：不构成对资金、账户或结果的担保。"] },
  { t: ["Volatilidade do câmbio e liquidez em CNY", "FX volatility and CNY liquidity", "汇率波动与人民币流动性"], p: 2, i: 2, m: ["Cotação travada por pouco tempo; linhas de liquidez com o parceiro na China.", "Short quote locks; liquidity lines with the partner in China.", "短时锁定报价；与中国合作方建立流动性额度。"] },
];
export const LVL: Record<1 | 2 | 3, L3> = { 1: ["baixa", "low", "低"], 2: ["média", "medium", "中"], 3: ["alta", "high", "高"] };

// ========== KPIs ==========
/** Sales-cycle forecast for the Brazilian ICP (medium and large importers from China). Planning estimates by José, Dec 2026, to check against NexaPay's CRM. */
export const CYCLE_SEG: { t: L3; d: [number, number] }[] = [
  { t: ["Importadores médios, geridos pelo dono", "Medium-sized, owner-led importers", "中型、由老板主导的进口商"], d: [30, 60] },
  { t: ["Importadores mid-market estabelecidos", "Established mid-market importers", "成熟的中型市场进口商"], d: [60, 90] },
  { t: ["Grandes importadores com tesouraria dedicada", "Large importers with dedicated treasury teams", "设有专职财资团队的大型进口商"], d: [90, 150] },
  { t: ["Enterprise e multinacionais", "Enterprise and multinational corporations", "大型企业与跨国公司"], d: [150, 240] },
];
export const CYCLE_SCEN: { k: "opt" | "base" | "cons"; t: L3; d: number }[] = [
  { k: "opt", t: ["Otimista", "Optimistic", "乐观"], d: 45 },
  { k: "base", t: ["Base", "Base", "基准"], d: 90 },
  { k: "cons", t: ["Conservador", "Conservative", "保守"], d: 150 },
];
export const CYCLE_PLAN: { t: L3; d: [number, number] }[] = [
  { t: ["Primeiro contato → contrato assinado", "First contact → signed contract", "首次接触 → 签约"], d: [90, 90] },
  { t: ["Contrato assinado → primeira transação", "Signed contract → first transaction", "签约 → 首笔交易"], d: [15, 30] },
  { t: ["Total até a primeira receita", "Total time to first revenue", "至首笔收入总时长"], d: [105, 120] },
];
export const CYCLE_FACTORS: L3[] = [
  ["Negociação do preço de câmbio", "FX pricing negotiations", "汇率定价谈判"],
  ["KYB", "KYB", "KYB"],
  ["Revisões de compliance", "Compliance reviews", "合规审查"],
  ["Relações bancárias existentes", "Existing banking relationships", "现有银行关系"],
  ["Aceite do fornecedor chinês", "Supplier acceptance", "供应商接受度"],
  ["Transações piloto", "Pilot transactions", "试点交易"],
];
export const CYCLE_NOTE: L3 = [
  "Estimativas de planejamento, a validar com os dados reais do CRM da NexaPay. Referências B2B no Brasil mostram que a complexidade da compra e o número de decisores pesam muito na duração.",
  "Planning estimates, pending validation against NexaPay's actual CRM data. Brazilian B2B benchmarks show that purchasing complexity and the number of decision-makers weigh heavily on cycle length.",
  "以上为规划估算，有待用 NexaPay 实际 CRM 数据验证。巴西 B2B 基准显示，采购复杂度和决策人数量对周期长短影响很大。",
];
export const CYCLE_SRC: Src[] = [s("RD Station Blog", "https://www.rdstation.com/blog/vendas/ciclo-vendas/")];

export const KPIS: { k: L3; q: L3; y: L3 }[] = [
  { k: ["Parceria com o BS2", "BS2 partnership", "BS2 合作"], q: ["plano conjunto do corredor de importação", "joint plan for the import corridor", "进口通道联合计划"], y: ["white-label e marketing conjunto", "white-label and joint marketing", "白标与联合营销"] },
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
/** Facts for Claude, in English: the plan as the model sees it. */
export function gtmBrief(sum = radarSummary()) {
  const t = (a: L3) => a[1];
  const top = (p: Prospect) => p.name + " (" + p.sector + ", " + p.tier + ", fit " + fit(p) + ", est. R$ " + Math.round(revBrl(p) / 1e3) + "k/yr)";
  return [
    "NEXAPAY GTM PLAN (internal). Banco BS2 is a strategic investor in NexaPay and its banking and FX infrastructure partner. The amount and terms of the agreement are not public: never state or guess them.",
    "Recommendation: " + t(RECO),
    "The BS2 partnership (public facts): " + DEAL.map((r) => t(r.k) + ": " + t(r.v)).join(" | "),
    "Quotes: " + QUOTES.map((x) => x.who + " (" + t(x.role) + "): " + t(x.q)).join(" | "),
    "NexaPay so far: " + NX_PATH.map((r) => r.d + " " + t(r.t) + ": " + t(r.x)).join("; "),
    "Sales-cycle forecast (planning estimates, to validate with CRM data): " + CYCLE_SEG.map((r) => t(r.t) + " " + r.d[0] + "-" + r.d[1] + " days").join("; ") + ". Scenarios: " + CYCLE_SCEN.map((r) => t(r.t) + " " + r.d + " days").join(", ") + ". Plan: " + CYCLE_PLAN.map((r) => t(r.t) + " " + (r.d[0] === r.d[1] ? r.d[0] : r.d[0] + "-" + r.d[1]) + " days").join("; "),
    "Insights: " + INSIGHTS.map((i) => t(i.t) + ": " + t(i.d)).join(" | "),
    "Regulation (Res. BCB 561): " + REG.map((r) => t(r.t) + ": " + t(r.d)).join(" | ") + " Our reading: " + t(REG_READING),
    "Banco BS2: " + BS2_PROFILE.map((r) => t(r.k) + ": " + (typeof r.v === "string" ? r.v : t(r.v))).join("; "),
    "BS2 cross-border rails: " + BS2_RAILS.map((r) => r.d + " " + t(r.t) + ": " + t(r.x)).join("; "),
    "Target markets: " + CORRIDOR.map((c) => (c.k === "bs2" ? "BS2 serves " : "NexaPay serves ") + t(c.who) + " — " + t(c.has)).join(" | ") + " So: " + t(CORRIDOR_SO),
    "Entities and partners: " + ENTITIES.map((e) => e.n + " (" + t(e.where) + "): " + t(e.role)).join("; ") + ". " + t(ENTITY_NOTE),
    "BS2 1H2026: " + BS2_H1.map((x) => t(x.l) + " " + t(x.v) + " (" + t(x.sub) + ")").join("; ") + ". Credit by sector (R$M, 30/06/2026): " + BS2_CREDIT.map((x) => t(x.l) + " " + x.v).join(", ") + ". " + t(BS2_CREDIT_NOTE),
    "BS2 ICP: " + BS2_ICP.map((x) => t(x.seg) + ": " + t(x.ev) + " → for NexaPay: " + t(x.nx)).join(" | "),
    "NexaPay ICP: " + NX_ICP.map((x) => x.k + ") " + t(x.t) + ": " + t(x.who) + "; how: " + t(x.how)).join(" | ") + " " + t(NX_GEO),
    "ICP comparison (BS2 | NexaPay | so): " + ICP_MATRIX.map((x) => t(x.k) + ": " + t(x.bs2) + " | " + t(x.nx) + " | " + t(x.so)).join("; ") + ". Synergies: " + ICP_SYNERGY.map(t).join(" "),
    "External research report check: " + REPORT_CHECK.map((x) => t(x.c) + " = " + (x.st === "ok" ? "confirmed" : x.st === "diff" ? "differs" : "not found") + " (" + t(x.n) + ")").join("; "),
    "Ways to extend the partnership (NexaPay share of spread is our assumption): " + MODELS.map((m) => t(m.t) + " — " + t(m.d) + " effort " + t(m.effort) + ", time " + t(m.time) + ", share " + m.share.join("-") + "%").join(" | "),
    "Competitors: " + COMP.map((c) => c.n + ": " + t(c.d)).join(" | "),
    "Risks: " + RISKS.map((r) => t(r.t) + " (" + t(r.m) + ")").join("; "),
    "Radar now: " + sum.n + " accounts (" + sum.exp + " exporters), potential R$ " + Math.round(sum.rev / 1e6) + "M/yr, weighted pipeline R$ " + Math.round(sum.w / 1e6) + "M/yr at take rate " + takeRate() + "% and USD/BRL " + usdBrl() + ".",
    "Top pilot candidates (core importers by fit): " + sum.pilots.map(top).join("; "),
  ].join("\n");
}
