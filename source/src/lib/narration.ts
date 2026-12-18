/**
 * Spoken explanations, one per section: what it is for, how to use it, which figures to check.
 * Written in the three languages of the panel; a few lines carry live numbers.
 */
import type { L3 } from "./i18n";

const L = (pt: string, en: string, zh: string): L3 => [pt, en, zh];

export const NARR: Record<string, () => L3> = {
  // ---------- pages ----------
  "p-overview": () => L(
    "Esta é a visão geral da operação de hoje. No topo, os destaques ao vivo mostram o que pede atenção; toque em qualquer um para ir direto ao módulo certo. Logo abaixo, confira os pagamentos do dia, os valores pagos em dólar e em yuan, e as empresas aguardando verificação. Use o seletor de operador no topo para testar permissões e a regra de duas pessoas.",
    "This is the overview of today's operation. At the top, the live insights show what needs attention; tap any of them to jump to the right module. Below, check today's payments, the amounts paid in dollars and in yuan, and the businesses waiting for verification. Use the operator switch at the top to test permissions and the two-person rule.",
    "这是今日运营总览。顶部的实时洞察显示需要关注的事项，点击任意一项即可进入对应模块。下方可查看今日付款、美元和人民币付款金额，以及等待验证的企业。可在顶部切换操作员，测试权限和双人复核规则。"),
  "p-case": () => L(
    "Esta página explica por que a NexaPay existe. Ela mostra o tamanho do comércio entre China e Brasil, por que a transferência bancária tradicional é lenta e cara, e como o Pix mudou a expectativa das empresas. Use o comparador para mudar as premissas e ver a diferença de custo e de tempo.",
    "This page explains why NexaPay exists. It shows the size of China–Brazil trade, why the traditional bank wire is slow and expensive, and how Pix changed what businesses expect. Use the comparison to change the assumptions and see the difference in cost and time.",
    "本页说明 NexaPay 存在的意义：中巴贸易规模、传统电汇为何慢且贵，以及 Pix 如何改变企业的预期。可使用比较工具调整假设，查看成本和时间的差异。"),
  "p-buyer": () => L(
    "Aqui você vê o aplicativo do comprador brasileiro, passo a passo. Primeiro a empresa é verificada, depois abre a conta em dólar, faz o aporte por Pix, escolhe o fornecedor, confere a cotação e confirma o pagamento. Cada ação aqui gera dados reais no console, então você pode acompanhar o mesmo pagamento do outro lado.",
    "Here you see the Brazilian buyer's app, step by step. First the business is verified, then it opens the dollar account, funds it by Pix, picks the supplier, checks the quote and confirms the payment. Every action here creates real data in the console, so you can follow the same payment from the other side.",
    "这里逐步展示巴西买方的应用：先验证企业，再开立美元账户、通过 Pix 充值、选择供应商、确认报价并完成付款。这里的每个操作都会在控制台生成真实数据，可以从另一侧跟踪同一笔付款。"),
  "p-console": () => L(
    "Este é o console de operações, onde o time trabalha todos os dias. Escolha um módulo na lista ao lado ou nas abas. Cada módulo tem a operação no alto e a análise de risco logo abaixo, com gráficos e fórmulas. Decisões importantes exigem uma segunda pessoa e tudo entra na trilha de auditoria.",
    "This is the operations console, where the team works every day. Pick a module from the side list or the tabs. Each module has its operations at the top and its risk analytics right below, with charts and formulas. Important decisions need a second person, and everything goes into the audit log.",
    "这是团队每天工作的运营控制台。从侧边列表或标签中选择模块。每个模块上方是操作区，下方是带图表和公式的风险分析。重要决定需要第二人复核，所有操作都会记入审计日志。"),
  "p-risk": () => L(
    "Esta é a página de análise de risco. Comece pela previsão com IA, que mostra para onde cada risco está indo, as chances de cada evento e os cenários. Depois veja o registro de riscos e os painéis por módulo. O maior risco aparece no topo do registro.",
    "This is the risk analytics page. Start with the AI forecast, which shows where each risk is heading, the odds of each event and the scenarios. Then look at the risk register and the panels for each module. The top risk is listed first in the register.",
    "这是风险分析页面。先看 AI 预测，了解各项风险的走向、各事件的概率和情景；再查看风险登记和各模块面板。最高风险列于登记表首位。"),
  "p-radar": () => L(
    "Este é o radar de clientes: as empresas brasileiras que compram da China e mais se parecem com o nosso cliente ideal. No topo está a receita que elas podem render por ano. Mexa na taxa e na fatia do volume e veja o número mudar. A faixa logo abaixo traz os sinais públicos mais recentes; toque num deles para abrir a empresa. Os volumes são estimativas, então confirme na primeira conversa.",
    "This is the client radar: the Brazilian companies that buy from China and look most like our ideal customer. At the top is the revenue they could bring in each year. Move the take rate and the share of volume and watch the number change. The strip below shows the newest public signals; tap one to open that company. The volumes are estimates, so confirm them on the first call.",
    "这是客户雷达：从中国采购、最像我们理想客户的巴西企业。顶部是它们每年可能带来的收入。调整费率和目标份额，数字会随之变化。下方滚动条展示最新的公开信号，点击即可打开该企业。各企业的量为估算，请在首次沟通时确认。"),
  "rd-icp": () => L(
    "Nosso cliente ideal em uma frase: um importador que paga dezenas de fornecedores chineses todo mês e não tem mesa de câmbio própria. Os quatro itens obrigatórios precisam estar todos presentes. Os itens que dão pontos sobem a nota, e a lista de fora mostra quem não devemos perseguir. Os pesos ao lado mudam a nota na hora.",
    "Our ideal customer in one sentence: an importer that pays dozens of Chinese suppliers every month and has no FX desk of its own. All four must-haves have to be there. The extras raise the score, and the out list shows who we should not chase. The weights next to it change the score instantly.",
    "一句话概括理想客户：每月向数十家中国供应商付款、没有自有外汇团队的进口商。四项必备条件缺一不可。加分项提高分数，排除清单列出不应追逐的对象。旁边的权重可即时改变分数。"),
  "rd-money": () => L(
    "Este mapa mostra onde está o dinheiro. Cada bolha é uma empresa: quanto mais à direita, maior a aderência; quanto mais alto, maior a receita. Comece pelo canto amarelo, em cima e à direita. Ao lado, o pipeline mostra quanto vale cada etapa da venda, já ponderado pela chance de fechar.",
    "This map shows where the money is. Each bubble is a company: further right means a better fit, higher up means more revenue. Start with the yellow corner, top right. Next to it, the pipeline shows what each sales stage is worth, already weighted by the odds of closing.",
    "这张图显示钱在哪里。每个气泡是一家企业：越靠右匹配度越高，越靠上收入越多。从右上角的黄色区域开始。旁边的管道显示每个销售阶段的价值，已按成交概率加权。"),
  "p-phases": () => L(
    "Esta página mostra as próximas fases. Na fase dois, o dinheiro fica protegido em escrow e só é liberado quando as condições combinadas são cumpridas. Na fase três, o histórico de pagamentos permite oferecer crédito aos importadores. O espaço de trabalho é uma prévia que já funciona.",
    "This page shows the next phases. In phase two, money is protected in escrow and released only when the agreed conditions are met. In phase three, the payment history lets partners offer credit to importers. The workspace is a preview that already works.",
    "本页展示后续阶段。阶段二中，资金托管保护，只有满足约定条件才放款。阶段三中，付款记录可帮助合作方向进口商提供信贷。工作区是已可操作的预览。"),
  "p-gtm": () => L(
    "Esta é a estratégia de entrada da NexaPay no Brasil. No topo, a tese e os insights com fontes; logo abaixo, os números ao vivo do radar. Depois vêm as novas regras do Banco Central para o eFX, a parceria com o Banco BS2, que investiu na NexaPay em setembro de 2026, os mercados-alvo e o cliente ideal de cada lado, as formas de ampliar a parceria e uma calculadora. No fim, o plano por fases, os canais, a concorrência, os riscos e as metas. Cada seção tem os botões Ouvir e Comentar.",
    "This is NexaPay's strategy for entering Brazil. At the top are the thesis and the sourced insights; right below, the live radar numbers. Then come the Central Bank's new eFX rules, the partnership with Banco BS2, which invested in NexaPay in September 2026, the target markets and ideal client on each side, the ways to extend the partnership and a calculator. At the end, the phased plan, the channels, the competition, the risks and the targets. Every section has Listen and Comment buttons.",
    "这是 NexaPay 进入巴西市场的策略。顶部是核心论点和附有来源的洞察，下方是雷达的实时数据。接着是巴西央行的 eFX 新规、与 2026 年 9 月投资 NexaPay 的 Banco BS2 的合作、双方的目标市场与理想客户、深化合作的方式和测算器。最后是分阶段计划、渠道、竞争、风险和目标。每个部分都有“收听”和“评论”按钮。"),
  "g-bs2": () => L(
    "Esta é a parceria com o Banco BS2. Em setembro de 2026 o banco assinou um acordo de investimento estratégico na NexaPay e dá suporte à nossa interface de câmbio e à infraestrutura de cobrança e pagamento no Brasil. Aqui estão os fatos do anúncio, as falas dos executivos, o perfil do banco, os trilhos internacionais dele e o caminho da NexaPay até aqui. Abaixo, o que cada lado traz, os próximos passos e a pauta da próxima reunião; use o botão para copiá-la.",
    "This is the partnership with Banco BS2. In September 2026 the bank signed a strategic investment agreement with NexaPay, and it supports our FX interface and the collection and payment infrastructure in Brazil. Here are the facts from the announcement, what the executives said, the bank's profile, its cross-border rails and NexaPay's road so far. Below, what each side brings, the next steps and the agenda for the next meeting; use the button to copy it.",
    "这是与 Banco BS2 的合作。2026 年 9 月，该行与 NexaPay 签署战略投资协议，并为我们的换汇界面及巴西收付款基础设施提供支持。这里列出公告要点、双方高管的表态、银行概况、其跨境通道以及 NexaPay 的发展历程。下方是双方各自的优势、下一步工作和下次会议议程，可点击按钮复制。"),
  "g-icp": () => L(
    "Estes são os mercados-alvo e o ICP do BS2 e da NexaPay. O BS2 atende empresas domiciliadas no Brasil, de PMEs a Corporate; a NexaPay atende empresas asiáticas que vendem para o Brasil e a América Latina. São os dois lados do mesmo comércio. Aqui estão quem faz o quê na operação, os números do BS2 no primeiro semestre de 2026, a carteira de crédito por setor, os quatro perfis de cliente da NexaPay, a comparação lado a lado e o que conferimos no relatório de pesquisa externo.",
    "These are the target markets and ICP of BS2 and NexaPay. BS2 serves companies domiciled in Brazil, from SMEs to Corporate; NexaPay serves Asian companies selling into Brazil and Latin America. They are the two sides of the same trade. Here you have who does what, BS2's figures for the first half of 2026, its credit book by sector, NexaPay's four client profiles, a side-by-side comparison and what we checked in the external research report.",
    "这里是 BS2 与 NexaPay 的目标市场和 ICP。BS2 服务注册在巴西的企业，从中小企业到大企业；NexaPay 服务向巴西和拉美销售的亚洲企业，二者正是同一笔贸易的两端。下方列出各方分工、BS2 2026 年上半年数据、信贷行业分布、NexaPay 的四类客户、双方对比，以及我们对外部研究报告的核查结果。"),
  "g-board": () => L(
    "Este é o quadro dos gestores. Escolha a seção e o tipo, como nota, decisão, pergunta, ação ou risco, escreva e adicione. Responda, mude o status e filtre por seção. No claude.ai, o quadro é compartilhado com o time convidado; nas outras cópias, as notas ficam neste navegador e podem ser exportadas. O Claude também pode sugerir insights, que você salva no quadro.",
    "This is the managers' board. Pick the section and the type, such as note, decision, question, action or risk, write it and add it. Reply, change the status and filter by section. On claude.ai the board is shared with the invited team; in the other copies, notes stay in this browser and can be exported. Claude can also suggest insights that you save to the board.",
    "这是管理层看板。选择所属部分和类型（备注、决定、问题、行动或风险），填写后添加。可以回复、更改状态并按部分筛选。在 claude.ai 上，看板与受邀团队共享；在其他版本中，备注保存在本浏览器中，可导出。Claude 也可以提供洞察，你可以将其保存到看板。"),
  // ---------- overview ----------
  "o-today": () => L(
    "Números de hoje mostra cada moeda separada, sem misturar totais. Confira as entradas por Pix em reais, os pagamentos em dólar e em yuan, a exposição cambial e as diferenças de conciliação. Toque em um número para abrir o módulo responsável.",
    "Today's numbers shows each currency on its own, with no blended totals. Check the Pix inflows in reais, the payments in dollars and in yuan, the FX exposure and the reconciliation differences. Tap a figure to open the module that handles it.",
    "今日数据按币种分别显示，不合并汇总。查看雷亚尔 Pix 入金、美元与人民币付款、汇率敞口和对账差异。点击数字即可打开对应模块。"),
  "o-pilot": () => L(
    "O piloto automático do Claude relê a operação de tempos em tempos e age sozinho: ajusta metas de indicadores, abre e fecha alertas, cria tarefas e calibra a previsão. Cada mudança aparece aqui e na trilha de auditoria, e pode ser desfeita. No modo sugerir, ele só propõe e você aprova.",
    "Claude's autopilot rereads the operation from time to time and acts on its own: it adjusts KPI goals, raises and closes alerts, adds tasks and tunes the forecast. Every change shows here and in the audit log, and can be undone. In suggest mode it only proposes and you approve.",
    "Claude 自动驾驶会定期重新审视运营并自主行动：调整指标目标、发出和关闭预警、创建任务并校准预测。每项更改都显示在这里和审计日志中，并可撤销。在建议模式下，它只提出建议，由您批准。"),
  "o-todo": () => L(
    "A lista de tarefas junta tudo o que precisa de alguém: verificações de empresas, documentos, exceções e aprovações. Os itens estão ordenados por urgência. Toque no botão de cada item para resolver no lugar certo.",
    "The to-do list gathers everything that needs someone: business checks, documents, exceptions and approvals. Items are sorted by urgency. Tap each item's button to handle it in the right place.",
    "待办列表汇总所有需要处理的事项：企业审核、文件、异常和审批，按紧急程度排序。点击每项的按钮即可在对应位置处理。"),
  "o-riskglance": () => L(
    "Risco em resumo mostra os três maiores riscos pela matriz de probabilidade e impacto, e ao lado a previsão com IA para as próximas duas semanas. Barras vermelhas indicam chance alta. Abra a previsão para ver os detalhes e os cenários.",
    "Risk at a glance shows the three largest risks by the likelihood and impact matrix, and next to it the AI forecast for the next two weeks. Red bars mean high odds. Open the forecast to see the details and the scenarios.",
    "风险概览按可能性与影响矩阵列出三项最大风险，旁边是未来两周的 AI 预测。红色条表示概率高。打开预测可查看详情与情景。"),
  "o-priority": () => L(
    "Aqui as pendências aparecem agrupadas por prioridade. Comece pelas de prioridade alta, que têm prazo mais curto ou risco maior.",
    "Here the pending items are grouped by priority. Start with the high-priority ones, which have the shortest deadline or the highest risk.",
    "这里按优先级分组列出待办事项。先处理高优先级事项，它们期限最短或风险最高。"),
  "o-balances": () => L(
    "Saldos nos parceiros mostra quanto dinheiro está em cada parceiro: reais no Brasil, dólares na conta americana e yuan na China. Fique de olho na linha de segurança do parceiro na China: abaixo dela, transfira fundos antes que os pagamentos parem.",
    "Partner balances shows how much money sits with each partner: reais in Brazil, dollars in the US account and yuan in China. Watch the China partner's safety line: below it, move funds before payouts stop.",
    "合作方头寸显示各合作方持有的资金：巴西的雷亚尔、美国账户的美元和中国的人民币。请关注中国合作方的安全线：低于安全线时，需在付款中断前调拨资金。"),
  "o-perday": () => L(
    "Este gráfico mostra quantos pagamentos foram feitos por dia nos últimos trinta dias. A barra laranja é o dia de hoje. Use para perceber o ritmo da semana e picos fora do normal.",
    "This chart shows how many payments were made each day over the last thirty days. The orange bar is today. Use it to see the weekly rhythm and unusual peaks.",
    "该图显示近三十天每天的付款笔数，橙色柱为今天。可用来观察每周节奏和异常峰值。"),
  "o-minute": () => L(
    "Em um minuto resume o vídeo da proposta: o mercado, o problema, a referência do Pix, o objetivo, o produto e o roteiro em três fases.",
    "In one minute sums up the proposal video: the market, the problem, the Pix reference, the goal, the product and the three-phase roadmap.",
    "一分钟了解汇总提案视频：市场、问题、Pix 参照、目标、产品以及三阶段路线图。"),
  "o-who": () => L(
    "Este diagrama mostra quem participa e como o dinheiro anda: do comprador no Brasil, pelo Pix e pela conta em dólar, até o parceiro na China e o fornecedor. As linhas tracejadas são a supervisão do console em cada etapa.",
    "This diagram shows who is involved and how the money moves: from the buyer in Brazil, through Pix and the dollar account, to the China partner and the supplier. The dashed lines are the console's oversight at each step.",
    "该图展示参与方及资金流向：从巴西买方，经 Pix 和美元账户，到中国合作方和供应商。虚线表示控制台对每一步的监督。"),
  // ---------- case ----------
  "c-corridor": () => L("O corredor mostra o tamanho do comércio entre China e Brasil e quanto o Brasil importa da China. São os números que justificam o produto.", "The corridor shows the size of China–Brazil trade and how much Brazil imports from China. These are the figures behind the product.", "贸易通道展示中巴贸易规模以及巴西自中国的进口额，这些数据是产品的依据。"),
  "c-problem": () => L("Aqui você vê por que a transferência bancária é cara: cada banco no caminho cobra tarifa e adiciona atraso. Mude as premissas para comparar com a NexaPay.", "Here you see why the bank wire is expensive: every bank along the way charges a fee and adds delay. Change the assumptions to compare with NexaPay.", "这里说明电汇为何昂贵：沿途每家银行都会收费并增加延迟。调整假设即可与 NexaPay 比较。"),
  "c-pix": () => L("O Pix mostra o que as empresas brasileiras já esperam: pagamento instantâneo, vinte e quatro horas por dia. É essa experiência que a NexaPay leva ao pagamento internacional.", "Pix shows what Brazilian businesses already expect: instant payment, twenty-four hours a day. That is the experience NexaPay brings to cross-border payments.", "Pix 体现了巴西企业已有的期望：全天候即时付款。NexaPay 将这种体验带到跨境付款。"),
  "c-phases": () => L("As três fases: pagar, proteger e financiar. Hoje o foco é a primeira.", "The three phases: pay, protect and finance. Today's focus is the first.", "三个阶段：支付、保障和融资。目前重点是第一阶段。"),
  "c-how": () => L("Este diagrama mostra como o dinheiro anda e onde o console supervisiona cada passo.", "This diagram shows how the money moves and where the console oversees each step.", "该图展示资金流向以及控制台监督每一步的位置。"),
  // ---------- buyer ----------
  "b-steps": () => L("Os oito passos do comprador: verificar a empresa, abrir a conta, fazer o aporte, adicionar o fornecedor, escolher a moeda, revisar, confirmar e acompanhar. Os passos três a oito se repetem em cada pagamento.", "The buyer's eight steps: verify the business, open the account, fund it, add the supplier, choose the currency, review, confirm and track. Steps three to eight repeat for each payment.", "买方的八个步骤：验证企业、开户、充值、添加供应商、选择币种、复核、确认和跟踪。第三至第八步每次付款都会重复。"),
  // ---------- phases ----------
  "ph-escrow": () => L("O escrow protege o comprador e o vendedor: o dinheiro fica travado até a condição combinada, como a entrega ou a inspeção, ser comprovada.", "Escrow protects buyer and seller: the money stays locked until the agreed condition, such as delivery or inspection, is proven.", "托管同时保护买卖双方：资金锁定，直到约定条件（如交货或检验）得到证明。"),
  "ph-workspace": () => L("Na área de trabalho de escrow, cada coluna é um estado: travado, aguardando liberação, em disputa e concluído. Use os botões de cada cartão para avançar. Liberações e devoluções em disputa exigem uma segunda pessoa.", "In the escrow workspace each column is a state: locked, awaiting release, in dispute and completed. Use each card's buttons to move it on. Releases and refunds in a dispute need a second person.", "托管工作区每一列代表一个状态：锁定、待放款、争议中、已完成。使用卡片上的按钮推进。争议中的放款和退款需第二人批准。"),
  "ph-app": () => L("Aqui você vê como o comprador acompanha o escrow pelo aplicativo.", "Here you see how the buyer follows the escrow in the app.", "这里展示买方如何在应用中跟踪托管。"),
  "ph-finance": () => L("Na fase três, o histórico verificado de pagamentos vira base para crédito: financiamento de faturas e capital de giro com credores parceiros.", "In phase three, the verified payment history becomes the basis for credit: invoice financing and working capital with partner lenders.", "在阶段三，经核验的付款记录将成为信贷基础：与合作放款机构提供发票融资和营运资金。"),
  "ph-roadmap": () => L("O roteiro resume as três fases e o status de cada uma no vídeo da proposta.", "The roadmap sums up the three phases and the status of each in the proposal video.", "路线图汇总三个阶段及其在提案视频中的状态。"),
  // ---------- console modules ----------
  "m-kyb": () => L(
    "Revisão de empresas é o primeiro portão. Escolha um caso na fila, confira cadastro, documentos, sócios e sanções numa só página, e decida: aprovar, pedir informação ou rejeitar. Casos de risco alto precisam de um segundo revisor. Atenção ao prazo de cada caso.",
    "Business review is the first gate. Pick a case from the queue, check registry data, documents, owners and sanctions on one page, then decide: approve, request information or reject. High-risk cases need a second reviewer. Watch each case's deadline.",
    "企业审核是第一道关口。从队列选择案件，在一页内核对登记信息、文件、股东和制裁筛查，然后决定：批准、要求补充信息或拒绝。高风险案件需第二位审核人。请注意各案件期限。"),
  "m-pay": () => L(
    "O monitor de pagamentos mostra cada pagamento em cinco etapas, do pedido ao crédito ao fornecedor. Filtre por status, abra um pagamento para ver a linha do tempo, os documentos e o recibo. Os pagamentos que pedem documento têm prazo.",
    "The payment monitor shows each payment in five stages, from request to supplier credit. Filter by status and open a payment to see its timeline, documents and receipt. Payments waiting for documents have a deadline.",
    "付款监控将每笔付款分为五个阶段，从发起到供应商入账。可按状态筛选，打开付款查看时间线、文件和回单。待补件的付款有期限。"),
  "m-exc": () => L(
    "Exceções reúne pagamentos que falharam, travaram ou chegaram com valor diferente. Abra cada caso, registre uma nota, consulte o parceiro e decida entre tentar de novo ou devolver. Devoluções precisam de uma segunda pessoa.",
    "Exceptions gathers payments that failed, got stuck or arrived with a different amount. Open each case, write a note, query the partner and decide whether to retry or refund. Refunds need a second person.",
    "异常模块汇总失败、卡单或金额不符的付款。打开每个案件，记录备注，向合作方查询，再决定重试或退款。退款需第二人批准。"),
  "m-fx": () => L(
    "Câmbio e tarifas define a taxa de referência, o spread e a tarifa de cada rota. A taxa ao cliente é a de referência com o spread aplicado. Confira os exemplos para ver quanto o cliente recebe e paga. Mudanças de preço só valem depois que outra pessoa aprova.",
    "FX and fees sets each route's mid rate, spread and fee. The customer rate is the mid rate with the spread applied. Check the worked examples to see what the customer receives and pays. Price changes take effect only after another person approves.",
    "汇率与费用模块设定各路线的中间价、点差和费用。客户汇率为中间价加点差。查看示例了解客户实际收付金额。价格变更须经他人批准后生效。"),
  "m-limits": () => L(
    "Limites e regras define quanto cada nível de cliente pode pagar por pagamento, por dia e por mês, e as regras de monitoramento. Propostas de mudança ficam pendentes até outra pessoa revisar. Abaixo, a análise de risco mostra o uso dos limites por cliente e por nível.",
    "Limits and rules sets how much each customer tier can pay per payment, per day and per month, plus the monitoring rules. Proposed changes wait until another person reviews them. Below, the risk analytics show limit usage by customer and by tier.",
    "限额与规则设定各客户等级的单笔、每日和每月限额，以及监控规则。变更提案需他人复核后生效。下方风险分析显示按客户和等级的限额使用情况。"),
  "m-pool": () => L(
    "O pool de receita soma tarifas e margem de câmbio, desconta os custos diretos e divide o resultado entre a NexaPay e o parceiro. Veja a contribuição por rota e, no fim, o retorno de cada cliente: receita menos custo direto, dividido pelo custo direto.",
    "The revenue pool adds fees and FX margin, takes away direct costs and splits the result between NexaPay and the partner. See the contribution by route and, at the end, each customer's return: revenue minus direct cost, divided by direct cost.",
    "收入池汇总费用与汇率差价，扣除直接成本后在 NexaPay 与合作方之间分配。可按路线查看贡献，最后查看每个客户的回报：收入减直接成本，再除以直接成本。"),
  "m-sup": () => L("Fornecedores lista os vendedores na China e na Argentina, com o estado da verificação, os canais de recebimento e as checagens pendentes.", "Suppliers lists the sellers in China and Argentina, with their verification status, payout channels and pending checks.", "供应商模块列出中国和阿根廷的卖方，包括验证状态、收款渠道和待处理检查。"),
  "m-funds": () => L(
    "Fundos e conciliação tem três partes: as entradas por Pix para identificar e casar com cada cliente, os saldos e transferências entre parceiros, e a conciliação diária que isola diferenças. Comece pelos Pix não identificados e pelas diferenças abertas.",
    "Funds and reconciliation has three parts: the Pix inflows to identify and match to each customer, the balances and transfers between partners, and the daily reconciliation that isolates differences. Start with unidentified Pix and open differences.",
    "资金与对账分三部分：识别并匹配客户的 Pix 入金、合作方间的头寸与调拨，以及隔离差异的每日对账。先处理未识别的 Pix 和未结差异。"),
  "m-comp": () => L(
    "Compliance e risco reúne os alertas de monitoramento, a triagem de sanções, os casos abertos e os pedidos de informação. Para cada alerta, decida: liberar, abrir caso ou pedir informação. A análise abaixo mostra a taxa de alertas contra a tolerância e a matriz de risco.",
    "Compliance and risk gathers the monitoring alerts, sanctions screening, open cases and information requests. For each alert, decide: clear it, open a case or ask for information. The analytics below show the alert rate against tolerance and the risk matrix.",
    "合规与风险模块汇总监控预警、制裁筛查、未结案件和信息请求。对每条预警可选择：解除、立案或要求补充信息。下方分析显示预警率与容忍度对比及风险矩阵。"),
  "m-msg": () => L("Atendimento e mensagens mostra as conversas com clientes e fornecedores. Responda e marque cada conversa como resolvida.", "Service and messages shows conversations with customers and suppliers. Reply and mark each conversation as resolved.", "客服与消息显示与客户和供应商的对话。回复后可将对话标记为已解决。"),
  "m-sys": () => L("Sistema mostra a equipe e os papéis, a matriz de permissões, a trilha de auditoria, os provedores conectados, as chaves e as versões dos aplicativos.", "System shows the team and roles, the permissions matrix, the audit log, the connected providers, the keys and the app versions.", "系统模块显示团队与角色、权限矩阵、审计日志、已连接的提供方、密钥和应用版本。"),
  "m-risk": () => L("Esta é a análise de risco deste módulo. Cada gráfico tem a fórmula ao lado; passe o dedo ou o mouse sobre as barras para ver os valores.", "These are this module's risk analytics. Each chart has its formula next to it; hover or tap the bars to see the values.", "这是本模块的风险分析。每张图表旁都有公式；悬停或点击条形可查看数值。"),
  // ---------- GTM sections ----------
  "g-thesis": () => L(
    "Comece pela recomendação no quadro amarelo: crescer com o Banco BS2 levando a NexaPay aos importadores brasileiros que pagam a China. Abaixo, seis insights explicam por que agora: a nova regra do eFX, a demanda dos importadores, o BS2 já ao nosso lado, o trilho em yuan e a concorrência chinesa. Cada insight tem a fonte; toque para abrir.",
    "Start with the recommendation in the yellow box: grow with Banco BS2 by taking NexaPay to Brazilian importers who pay China. Below, six insights explain why now: the new eFX rule, importer demand, BS2 already on our side, the yuan rail and the Chinese competition. Each insight has its source; tap to open it.",
    "先看黄色框中的建议：与 Banco BS2 一起，把 NexaPay 带给向中国付款的巴西进口商。下方六条洞察说明为何是现在：eFX 新规、进口商需求、BS2 已与我们合作、人民币通道以及中国同行的竞争。每条洞察都附有来源，点击即可打开。"),
  "g-market": () => L(
    "Estes números vêm ao vivo do radar de clientes. Veja o tamanho das importações brasileiras da China, quantas contas estão mapeadas, a receita possível por ano e o pipeline ponderado pela chance de fechar, também por tipo de conta. A lista mostra os dez melhores candidatos ao piloto com o BS2. Se você mudar a taxa ou os pesos no radar, tudo aqui muda junto.",
    "These numbers come live from the client radar. See the size of Brazil's imports from China, how many accounts are mapped, the possible revenue per year and the pipeline weighted by the odds of closing, also by account type. The list shows the ten best candidates for the pilot with BS2. If you change the rate or the weights in the radar, everything here changes with it.",
    "这些数字实时来自客户雷达：巴西自华进口规模、已梳理的客户数量、每年可能的收入，以及按成交概率加权的管道（也按客户类型列出）。列表显示与 BS2 试点的十个最佳候选客户。在雷达中调整费率或权重，这里的数字会同步变化。"),
  "g-reg": () => L(
    "Esta seção resume a Resolução 561 do Banco Central, que muda as regras do eFX, os pagamentos internacionais feitos por empresas como a NexaPay. Leia o que muda, a nossa leitura, que ainda precisa de parecer jurídico, e compare os três caminhos: crescer com o BS2, pedir autorização própria ou fazer os dois. O caminho recomendado está destacado.",
    "This section sums up Central Bank Resolution 561, which changes the eFX rules: the international payments run by companies like NexaPay. Read what changes and our reading, which still needs a legal opinion, then compare the three paths: grow with BS2, apply for our own authorization, or both. The recommended path is highlighted.",
    "本节概述巴西央行第 561 号决议，它修改了 eFX 规则，即 NexaPay 这类企业办理的跨境支付。请阅读变化内容和我们的解读（仍需法律意见），并比较三条路径：与 BS2 共同发展、申请自有牌照，或两者并行。推荐路径已高亮显示。"),
  "g-models": () => L(
    "Aqui estão cinco formas de ampliar a parceria com o BS2, da indicação simples até a aliança estratégica, que já está em andamento. Cada cartão mostra o esforço, o prazo e a fatia do spread para cada lado. As fatias são hipóteses nossas, não os termos do acordo. O cartão com contorno é o modelo usado na calculadora abaixo.",
    "Here are five ways to extend the partnership with BS2, from a simple referral up to the strategic alliance, which is already under way. Each card shows the effort, the time and each side's share of the spread. The shares are our assumptions, not the terms of the agreement. The outlined card is the model used in the calculator below.",
    "这里列出深化与 BS2 合作的五种方式，从简单的客户推荐到已在推进的战略联盟。每张卡片显示投入、时间以及双方的点差分成。分成为我们的假设，并非协议条款。带边框的卡片即下方测算器使用的模式。"),
  "g-econ": () => L(
    "Use a calculadora para ver quanto a parceria rende por ano. Mova o volume mensal, o spread cobrado do cliente, a fatia da NexaPay, o tíquete médio, o custo de pagamento na China e o custo fixo. Os resultados mostram o spread do ano, a parte do banco, a da NexaPay e o ponto de equilíbrio. Todas as entradas são hipóteses; você também pode usar o volume das contas do radar.",
    "Use the calculator to see what the partnership earns per year. Move the monthly volume, the spread charged to the client, NexaPay's share, the average ticket, the payout cost in China and the fixed cost. The results show the year's spread, the bank's part, NexaPay's part and the break-even point. All inputs are assumptions; you can also use the volume of the radar accounts.",
    "用测算器查看合作每年的收益。调整月交易量、向客户收取的点差、NexaPay 分成、平均单笔金额、中国付款成本和固定成本。结果显示全年点差、银行所得、NexaPay 所得以及盈亏平衡点。所有输入均为假设，也可以直接使用雷达客户的交易量。"),
  "g-plan": () => L(
    "O plano tem quatro fases. Nos primeiros noventa dias, o plano conjunto com o BS2. De três a seis meses, o piloto com importadores do radar. De seis a doze meses, a escala com a base de clientes do banco. De doze a vinte e quatro meses, a autorização própria e o crédito ao importador. As metas de volume e de clientes são propostas para os gestores ajustarem no quadro.",
    "The plan has four phases. In the first ninety days, the joint plan with BS2. From three to six months, the pilot with importers from the radar. From six to twelve months, scale through the bank's client base. From twelve to twenty-four months, our own authorization and importer credit. Volume and client targets are proposals for managers to adjust on the board.",
    "计划分为四个阶段：前 90 天与 BS2 制定联合计划；3 至 6 个月与雷达中的进口商开展试点；6 至 12 个月借助银行客户群扩大规模；12 至 24 个月申请自有牌照并为进口商提供信贷。业务量和客户目标为建议值，由管理层在看板上调整。"),
  "g-channels": () => L(
    "Estes são os sete canais para chegar aos importadores: tradings e empresas de serviço de importação, despachantes e agentes de carga, contadores de importadores pequenos e médios, câmaras e eventos Brasil-China, abordagem direta às contas do radar, a base de clientes do BS2 e os próprios fornecedores chineses. Cada cartão diz onde estão os clientes e como abordar.",
    "These are the seven channels to reach importers: trading companies and import service firms, customs brokers and freight forwarders, accountants of small and mid-sized importers, Brazil-China chambers and events, direct outreach to radar accounts, BS2's client base and the Chinese suppliers themselves. Each card says where the clients are and how to approach them.",
    "这是触达进口商的七个渠道：贸易公司与进口服务商、报关行与货代、中小进口商的会计师、巴中商会与活动、直接联系雷达中的客户、BS2 的客户群，以及中国供应商本身。每张卡片说明客户在哪里以及如何接触。"),
  "g-comp": () => L(
    "A tabela de concorrência mostra quem já atende o importador brasileiro: as mesas de câmbio dos grandes bancos, os bancos chineses no Brasil, a XTransfer, a Airwallex, a Ebury com o Bexs e o Ebanx com a Remessa Online. Para cada um, veja o que é, como está hoje e como a NexaPay ganha. Cada linha tem a fonte.",
    "The competition table shows who already serves the Brazilian importer: the big banks' FX desks, the Chinese banks in Brazil, XTransfer, Airwallex, Ebury with Bexs, and Ebanx with Remessa Online. For each one, see what it is, where it stands today and how NexaPay wins. Every row has its source.",
    "竞争表列出已在服务巴西进口商的机构：大银行的外汇柜台、在巴西的中资银行、XTransfer、Airwallex、Ebury 与 Bexs，以及 Ebanx 与 Remessa Online。每一行说明其定位、现状以及 NexaPay 如何胜出，并附有来源。"),
  "g-risks": () => L(
    "Os riscos estão ordenados pela nota, que combina probabilidade e impacto. Os vermelhos vêm primeiro. Para cada risco, a última coluna diz como reduzir. Probabilidade e impacto são julgamento nosso; se discordar, comente no quadro dos gestores.",
    "The risks are sorted by score, which combines likelihood and impact. Red ones come first. For each risk, the last column says how to reduce it. Likelihood and impact are our judgement; if you disagree, comment on the managers' board.",
    "风险按分数排序，分数综合可能性与影响，红色风险排在最前。每项风险的最后一列说明应对措施。可能性和影响为我方判断；如有不同意见，请在管理层看板上评论。"),
  "g-kpis": () => L(
    "Estas são as metas para noventa dias e para doze meses: a parceria com o BS2, os importadores ativos, o volume mensal, o tempo do Pix até o crédito do fornecedor, a aprovação do cadastro e a parte paga em yuan. São propostas; os gestores podem ajustar no quadro.",
    "These are the targets for ninety days and for twelve months: the BS2 partnership, active importers, monthly volume, the time from Pix to supplier credit, onboarding approval and the share paid in yuan. They are proposals; managers can adjust them on the board.",
    "这些是 90 天和 12 个月的目标：BS2 合作、活跃进口商、月交易量、从 Pix 到供应商入账的时间、开户审核，以及人民币付款占比。这些为建议值，管理层可在看板上调整。"),
  // ---------- radar sections ----------
  "rd-map": () => L(
    "O mapa do ICP global mostra os segmentos de comércio entre Brasil e China, nos dois sentidos, cada um com um número público e empresas reais. Toque num segmento para filtrar o radar. Os cartões de nível somam a receita possível de cada grupo. Ao lado, mude os pesos da nota de aderência e veja a ordem das empresas mudar na hora.",
    "The global ICP map shows the trade segments between Brazil and China, in both directions, each with a public figure and real companies. Tap a segment to filter the radar. The tier cards add up the possible revenue of each group. Next to them, change the fit score weights and watch the companies reorder instantly.",
    "全球 ICP 地图展示巴西与中国之间双向的贸易细分市场，每个细分都有公开数据和真实企业。点击细分市场即可筛选雷达。层级卡片汇总各组可能的收入。旁边可调整匹配度权重，企业排序会即时变化。"),
  "rd-list": () => L(
    "Este é o radar em si. No gráfico, o centro é nota cem e o tamanho do ponto é a receita possível. Use os filtros de nível, setor, aderência mínima e busca. Toque numa empresa na lista ou no gráfico para abrir os detalhes: sinais públicos, decisores, receita estimada e a etapa da venda.",
    "This is the radar itself. In the chart, the centre is a score of one hundred and the dot size is the possible revenue. Use the tier, sector, minimum fit and search filters. Tap a company in the list or the chart to open its details: public signals, decision makers, estimated revenue and the sales stage.",
    "这就是雷达本身。图中中心代表 100 分，圆点大小代表可能的收入。可按层级、行业、最低匹配度筛选或搜索。点击列表或图中的企业即可查看详情：公开信号、决策人、预估收入和销售阶段。"),
  // ---------- pages added in December 2026 ----------
  "p-fxintel": () => L(
    "Este é o relatório para a CEO Wei Duan. A tarefa: encontrar um provedor de API de câmbio confiável, com as principais moedas da América Latina, para a perna de reais para USDT da NexaPay. Comece pelo resumo e o ranking: ajuste os pesos de cada critério e veja a ordem mudar. Depois use o menu desta página: gráficos, risco por país, provedores e pessoas, comparação de critérios, fluxo e parceiros, regras de 2026, perguntas a enviar, bancos de reserva, inteligência ao vivo, a opinião da Wei, códigos e símbolos, e as fontes. O botão Atualizar com o Claude renova os dados de cada módulo.",
    "This is the report for CEO Ms. Wei Duan. The task: find a reliable FX API provider with all major Latin American currencies, for NexaPay's reais to USDT leg. Start with the summary and ranking: set the weight of each criterion and watch the order change. Then use this page's menu: charts, country risk, providers and people, compare criteria, flow and partners, the 2026 rules, questions to send, backup benches, live intel, Wei's feedback, codes and symbols, and the sources. The Update with Claude button refreshes each module's data.",
    "这是呈交 CEO Wei Duan 女士的报告。任务是为 NexaPay 的雷亚尔换 USDT 环节，找到一家可靠、覆盖拉美主要货币的外汇 API 服务商。先看摘要与排名：调整每项标准的权重，排名会随之变化。然后使用本页菜单：图表、国家风险、服务商与关键人物、按标准对比、流程与合作方、2026 年规则、待发问题、备选名单、实时情报、Wei 的意见、代码与符号以及来源。“用 Claude 更新”按钮可刷新每个模块的数据。"
  ),
  "p-usdt": () => L(
    "Esta é a carteira USDT da NexaPay no Brasil. O novo fluxo: o lojista paga por Pix numa conta em reais na GOWD, os reais viram USDT, cada lojista tem o seu saldo em USDT, e o repasse sai em dólar pela OwlTing ou em yuan pelo trilho China. Na visão geral estão os números de hoje e os itens que pedem ação, em ordem de prioridade. O menu leva à fase um de pagamento, à revisão de KYB, ao monitor de pagamentos, à fila de exceções, ao câmbio e tarifas, aos limites e regras do Banco Central, aos fundos e à conciliação, à compliance e auditoria, ao pool de receita, aos provedores e às fases dois e três. No topo, escolha o operador: cada papel só edita o que lhe cabe. Os dados de operação são de demonstração.",
    "This is NexaPay's USDT wallet in Brazil. The new flow: the merchant pays by Pix into a reais account at GOWD, the reais become USDT, each merchant has its own USDT balance, and the payout goes out in dollars through OwlTing or in yuan through the China rail. The overview shows today's numbers and the items that need action, in priority order. The menu leads to phase one payments, KYB review, the payment monitor, the exceptions queue, FX and fees, the Central Bank limits and rules, funds and reconciliation, compliance and audit, the revenue-share pool, the providers, and phases two and three. At the top, choose who you are acting as: each role edits only what it owns. The operating data is a demo.",
    "这是 NexaPay 在巴西的 USDT 钱包。新流程：商户通过 Pix 把款项付入 GOWD 的雷亚尔账户，雷亚尔兑换成 USDT，每个商户拥有自己的 USDT 余额，再通过 OwlTing 以美元付款，或经中国通道以人民币付款。总览显示今日数据以及按优先级排列的待办事项。菜单可进入第一阶段支付、KYB 审核、付款监控、异常队列、汇率与费用、央行限额与规则、资金与对账、合规与审计、收入分成池、服务商，以及第二、三阶段。在顶部选择当前身份：每个角色只能编辑自己负责的内容。运营数据为演示。"
  ),
  "p-mag": () => L(
    "Esta é a NexMagazine News, a revista da NexaPay: o time, a nossa história e o Brasil em números. Vire as páginas aqui mesmo. A cópia desta página é só para leitura; a edição ao vivo no Claude, no botão ao lado, é onde o time comenta e escreve a próxima edição.",
    "This is NexMagazine News, NexaPay's company magazine: the team, our story and Brazil in numbers. Flip through the pages right here. The copy on this page is read only; the live edition on Claude, from the button alongside, is where the team reacts and writes the next issue.",
    "这是 NexaPay 的公司杂志 NexMagazine News：团队、我们的故事与巴西数据。可在此直接翻页。本页副本仅供阅读；点击旁边按钮进入 Claude 上的实时版本，团队在那里互动并撰写下一期。"
  ),
  "p-90": () => L(
    "Este é o plano dos primeiros noventa dias do José na NexaPay, em três etapas de trinta, sessenta e noventa dias, com a rota, as metas e as metas dos diretores. O quadro amarelo conta os dias até o primeiro dia, 4 de janeiro de 2027. Marque o progresso aqui; ele fica salvo neste navegador. O quadro ao vivo no Claude é o que os diretores compartilham.",
    "This is José's plan for the first ninety days at NexaPay, in three stages of thirty, sixty and ninety days, with the route, the goals and the directors' targets. The yellow box counts the days to the first day, 4 January 2027. Tick off progress here; it is saved in this browser. The live board on Claude is the one the directors share.",
    "这是 José 在 NexaPay 前 90 天的计划，分为 30、60、90 天三个阶段，包含路线、目标和董事目标。黄色框显示距离入职首日 2027 年 1 月 4 日的天数。可在此勾选进度，进度保存在本浏览器中。董事共享的是 Claude 上的实时看板。"
  ),
  "r-verdict": () => L(
    "O veredito da revisão de risco: o fluxo de pagamento é sólido, mas a camada de risco é fina. As barras dão a nota do revisor para cada área de controle do resumo v5, de um a três. Fluxo de pagamento e console de operações são fortes; licenças dos parceiros, KYB do comprador e regras de fraude são parciais; verificação do vendedor, testes dos documentos e desenho de crédito são fracos. Isso dá sessenta e três por cento de cobertura. À direita, o que manter, como os limites por nível e o segundo revisor para KYB de alto risco, e o que corrigir, como cruzar os documentos, criar um score de risco e conferir a rota com as regras de 2026 do Banco Central.",
    "The risk review's verdict: the payment flow is sound, but the risk layer is thin. The bars give the reviewer's score for each control area in the v5 summary, from one to three. Payment flow and the operations console are strong; partner licensing, buyer KYB and fraud rules are partial; seller verification, trade-document tests and credit risk design are weak. That makes sixty-three percent coverage. On the right, what to keep, such as the limits by tier and a second reviewer for high-risk KYB, and what to fix, such as cross-checking the documents, building a risk score and checking the route against the Central Bank's 2026 rules.",
    "风险审查结论：支付流程稳健，但风险层薄弱。条形图显示审查人对 v5 摘要中每个控制领域的评分，从一到三。支付流程和运营控制台为强；合作方牌照、买方 KYB 和反欺诈规则为部分；卖方验证、贸易单据检验和信用风险设计为弱，覆盖度为百分之六十三。右侧列出应保留的内容，例如按等级设定的限额和高风险 KYB 的第二审核人；以及需要修正的内容，例如交叉核对单据、建立风险评分，并对照巴西央行 2026 年新规核查路由。"
  ),
  // ---------- risk page ----------
  "r-ai": () => L(
    "A previsão com IA mostra para onde cada indicador vai. Escolha o horizonte, a confiança e o estresse no topo. Os cartões de tendência mostram a direção; os medidores mostram a chance de cada evento; o leque mostra a faixa provável. Na leitura do Claude, uma segunda opinião com ações sugeridas. Toque em Simular de novo para refazer o cálculo.",
    "The AI forecast shows where each measure is heading. Choose the horizon, confidence and stress at the top. The trend cards show the direction; the gauges show the odds of each event; the fan chart shows the likely range. Claude's read gives a second opinion with suggested actions. Tap Run again to recompute.",
    "AI 预测显示各指标的走向。在顶部选择预测期、置信度和压力。趋势卡显示方向，仪表显示各事件概率，扇形图显示可能区间。Claude 的解读提供第二意见和建议行动。点击“重新模拟”即可重新计算。"),
  "r-reg": () => L("O registro de riscos dá uma nota de um a vinte e cinco para cada risco, multiplicando probabilidade por impacto. Comece pelos vermelhos e abra o módulo de cada um.", "The risk register scores each risk from one to twenty-five, multiplying likelihood by impact. Start with the red ones and open each one's module.", "风险登记将可能性与影响相乘，给每项风险打 1 至 25 分。先处理红色风险，并打开其对应模块。"),
  "r-comp": () => L("Monitoramento e matriz: a taxa de alertas por dia contra a tolerância, o mapa de clientes por pontuação e a matriz de probabilidade e impacto.", "Monitoring and matrix: the daily alert rate against tolerance, the customer score map and the likelihood and impact matrix.", "监控与矩阵：每日预警率与容忍度对比、客户评分图以及可能性与影响矩阵。"),
  "r-kyb": () => L("O modelo de risco do KYB soma pesos de setor, país, estrutura societária e notícias para dar uma nota a cada empresa. Acima de cinquenta e cinco, o caso é de risco alto.", "The KYB risk model adds weights for sector, country, ownership structure and news to score each business. Above fifty-five the case is high risk.", "KYB 风险模型对行业、国家、股权结构和新闻加权求和，为每家企业评分。超过 55 分即为高风险。"),
  "r-fx": () => L("Risco de mercado mostra a exposição em yuan a taxas travadas, a perda máxima provável, chamada VaR, e quanto o câmbio precisa se mover para zerar a margem.", "Market risk shows the yuan exposure at locked rates, the likely maximum loss, called VaR, and how far the rate must move to wipe out the margin.", "市场风险显示按锁定汇率计算的人民币敞口、可能的最大损失（VaR），以及汇率需变动多少才会抹平利差。"),
  "r-limits": () => L("Uso dos limites mostra quanto de cada limite diário e mensal já foi usado, por cliente e por nível. Acima de noventa por cento, o cliente está perto de ser bloqueado.", "Limit usage shows how much of each daily and monthly limit is already used, by customer and by tier. Above ninety percent the customer is close to being blocked.", "限额使用显示按客户和等级已使用的每日与每月限额比例。超过 90% 意味着客户即将被限制。"),
  "r-exc": () => L("Risco operacional mostra as falhas, os pagamentos travados e os documentos pendentes por dia, e a taxa de processamento direto.", "Operational risk shows failures, stuck payments and pending documents per day, and the straight-through rate.", "操作风险显示每日失败、卡单和待补件数量，以及直通处理率。"),
  "r-funds": () => L("Liquidez e conciliação mostra se cada parceiro tem saldo para cobrir os pagamentos em trânsito e quantas diferenças de conciliação estão abertas.", "Liquidity and settlement shows whether each partner has enough balance to cover payments in flight and how many reconciliation differences are open.", "流动性与结算显示各合作方余额是否足以覆盖在途付款，以及未结对账差异数量。"),
};
/** Tutorial steps: spoken from the step text when no recording exists. */
export function addNarr(k: string, f: () => L3) { if (!NARR[k]) NARR[k] = f; }
export const narr = (k: string) => (NARR[k] ? NARR[k]() : null);
