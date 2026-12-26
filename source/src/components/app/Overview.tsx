import React from "react";
import { Listen, ListenPage } from "./Listen";
import { ArrowRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, clock, fmtD, money, moneyShort, num } from "@/lib/i18n";
import { PARTNER_L } from "@/lib/data";
import { go, useApp } from "@/lib/store";
import { POOL_PREV, actions, alertsOpen, cnProjection, excOpen, fxBook, goMod, hist, overview } from "@/lib/domain";
import { Amt, Btn, MoreHead, Panel } from "./ui";
import { Activity } from "./Activity";
import { Queue } from "./Queue";
import { Cols } from "./charts";
import { AutopilotPanel } from "./Autopilot";

// These three widgets live with heavier pages, so they load just after the overview appears.
const RiskGlance = React.lazy(() => import("./RiskPage").then((m) => ({ default: m.RiskGlance })));
const AiGlance = React.lazy(() => import("./RiskPage").then((m) => ({ default: m.AiGlance })));
const MoneyRoute = React.lazy(() => import("./Case").then((m) => ({ default: m.MoneyRoute })));
const Wait = () => <div className="h-40 animate-pulse rounded-xl bg-sunk" />;

export function PageHead({ title, sub, right, listen }: { title: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode; listen?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-[780px]">
        <h1 className="text-[clamp(30px,3.8vw,42px)] font-bold leading-[1.1] [text-wrap:balance]">{title}</h1>
        {sub && <div className="mt-2 text-[15px] leading-relaxed text-ink2">{sub}</div>}
        {listen && <div className="mt-3 flex flex-wrap items-center gap-2"><Listen k={listen} /><ListenPage /></div>}
      </div>
      {right}
    </div>
  );
}
export function NextLink({ to, label }: { to: Parameters<typeof go>[0]; label: string }) {
  return <div className="mt-10 flex justify-end"><Btn v="primary" onClick={() => go(to)}>{label}<ArrowRight className="h-4 w-4" /></Btn></div>;
}

const More = ({ title, note, children, defaultOpen }: { title: string; note: string; children: React.ReactNode; defaultOpen?: boolean }) => (
  <details className="nx-more" open={defaultOpen}><summary><div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-0.5"><b>{title}</b><span>{note}</span></div><ChevronDown className="h-5 w-5 flex-none" aria-hidden="true" /></summary><div>{children}</div></details>
);
/** One headline number of the day; it opens the module behind it. */
const Kpi = ({ l, v, sub, to, hot }: { l: string; v: React.ReactNode; sub: React.ReactNode; to: Parameters<typeof go>[0]; hot?: boolean }) => (
  <button type="button" onClick={() => go(to)} className="flex min-w-0 flex-col items-start rounded-2xl px-4 py-3.5 text-left hover:bg-[color-mix(in_srgb,var(--ink)_7%,transparent)]">
    <span className="text-[14px] leading-5 text-ink2">{l}</span>
    <b className={cn("fig text-[26px] font-bold leading-9 [overflow-wrap:anywhere]", hot && "text-hot")}>{v}</b>
    <span className="text-[14px] leading-5 text-ink2">{sub}</span>
  </button>
);
const H2 = ({ children, listen, right }: { children: React.ReactNode; listen?: string; right?: React.ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"><h2 className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[24px] font-bold leading-8">{children}{listen && <Listen k={listen} />}</h2>{right}</div>
);

export default function Overview() {
  const { S } = useApp();
  const [, minute] = React.useReducer(v=>v+1,0);
  React.useEffect(()=>{
    const refresh = () => { if(!document.hidden) minute(); };
    const timer = setInterval(refresh,30000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
  },[]);
  const o = overview(), acts = actions(), pj = cnProjection(), bk = fxBook(), diffs = S.diffs.filter((d) => d.status !== "resolved").length;
  const pool = POOL_PREV.reduce((a, r) => a + r.fee + r.fx - r.cost, 0), hs = hist();
  const queues: [string, number, Parameters<typeof go>[0], boolean?][] = [
    [T("KYB a revisar", "KYB to review", "待审 KYB"), o.kyb, goMod("kyb")],
    [T("Exceções", "Exceptions", "异常"), o.exc, goMod("exc"), true],
    [T("Alertas de compliance", "Compliance alerts", "合规预警"), alertsOpen().length, goMod("comp"), true],
    [T("Aguardam 2ª aprovação", "Awaiting 2nd approval", "待第二人批准"), o.appr, goMod("limits")],
    [T("Documentos pendentes", "Documents pending", "待补文件"), o.docs, goMod("pay", undefined, "action")],
    [T("Mensagens não lidas", "Unread messages", "未读消息"), S.threads.filter((t) => t.unread).length, goMod("msg")],
    [T("Revisão de câmbio e tarifas", "FX and fee review", "汇率与费用复核"), o.fx, goMod("fx")],
    [T("Pix sem cliente", "Unmatched Pix", "未匹配 Pix"), S.pix.filter((x) => x.status === "unmatched").length, goMod("funds", undefined, "pix")],
  ];
  const vs = (v: number) => (v >= 0 ? "+" : "−") + num(Math.abs(v), 1) + "% " + T("sobre ontem", "vs yesterday", "较昨日");
  const link = "flex min-h-12 items-center py-2 text-left text-[15px] underline underline-offset-4";
  const bal = (l: string, v: string, to: Parameters<typeof go>[0], key: string) => <button key={key} type="button" onClick={() => go(to)} className="flex w-full flex-col items-start border-b border-line py-2.5 text-left last:border-b-0 hover:bg-sunk"><span className="text-[14px] leading-5 text-ink2">{l}</span><b className="fig text-[22px] font-bold leading-7">{v}</b></button>;
  return (
    <div className="flex animate-rise flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-[clamp(32px,4vw,45px)] font-bold leading-[1.14] tracking-[-.02em] [text-wrap:balance]">{acts.length ? T(acts.length + (acts.length === 1 ? " item pede ação" : " itens pedem ação"), acts.length + (acts.length === 1 ? " item needs action" : " items need action"), acts.length + " 项待处理") : T("Nada pendente agora", "Nothing pending right now", "当前没有待办")}</h1>
          <p className="mt-1.5 text-[16px] text-ink2">{T("Visão geral da operação, ", "Operations overview, ", "运营总览，") + fmtD(Date.now()) + T(", atualizada às ", ", updated at ", "，更新于 ") + clock(Date.now())}</p>
          <p className="mt-0.5 text-[14px] text-ink2">{T("Empresas, valores, taxas e eventos são dados de demonstração.", "Companies, amounts, rates and events are demo data.", "公司、金额、汇率和事件均为演示数据。")}</p>
        </div>
        <div className="flex flex-wrap gap-2"><Listen k="p-overview" /><ListenPage /></div>
      </header>

      <Queue items={acts} listen={<Listen k="o-priority" label={T("Por prioridade", "By priority", "按优先级")} />} />

      <section aria-label={T("Indicadores de hoje", "Today's metrics", "今日指标")} className="rounded-[28px] bg-sunk px-2 py-2 sm:px-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
          <Kpi l={T("Pagamentos, 24 h", "Payments, 24h", "付款 · 24 小时")} v={num(o.n)} sub={vs(o.dN)} to={goMod("pay")} />
          <Kpi l={T("Origem em USD", "USD principal", "美元本金")} v={<Amt v={o.usd} c="USD" />} sub={vs(o.dUsd)} to={goMod("pay")} />
          <Kpi l={T("Destino em CNY", "CNY payouts", "人民币付款")} v={<Amt v={o.cny} c="CNY" />} sub={T(o.nCny + " pagamentos pelo parceiro na China", o.nCny + " payments via the China partner", o.nCny + " 笔经中国合作方")} to={goMod("pay")} />
          <Kpi l={T("Empresas aguardando KYB", "Businesses awaiting KYB", "待审核企业")} v={num(o.kyb)} sub={T(o.kybB + " compradores, " + o.kybS + " vendedores", o.kybB + " buyers, " + o.kybS + " sellers", o.kybB + " 个买方，" + o.kybS + " 个卖方")} to={goMod("kyb")} />
          <Kpi l={T("Em processamento", "In progress", "处理中")} v={num(o.flight)} sub={T("mais antigo: " + o.longest + " min", "longest: " + o.longest + " min", "最长 " + o.longest + " 分钟")} to={goMod("pay", undefined, "processing")} />
          <Kpi l={T("Exceções abertas", "Open exceptions", "未结异常")} v={num(o.exc)} sub={<span className="underline underline-offset-2">{T("Ver fila", "View queue", "查看队列")}</span>} to={goMod("exc")} hot={o.exc > 0} />
        </div>
        <div className="mx-4 mt-1 grid gap-x-10 border-t border-line lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <button type="button" className={link} onClick={() => go(goMod("fx"))}>{T("Exposição cambial: " + money(bk.E, "CNY") + " a taxas travadas em " + bk.fl.length + " pagamentos em trânsito", "FX exposure: " + money(bk.E, "CNY") + " at locked rates across " + bk.fl.length + " payments in flight", "汇率敞口：" + bk.fl.length + " 笔在途付款按锁定汇率共 " + money(bk.E, "CNY"))}</button>
          <button type="button" className={link} onClick={() => go(goMod("funds", undefined, "recon"))}>{diffs ? T(diffs + " diferenças de conciliação isoladas", diffs + " reconciliation differences isolated", "已隔离 " + diffs + " 项对账差异") : T("Conciliação sem diferenças", "Reconciliation has no differences", "对账无差异")}</button>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <H2 listen="o-todo">{T("Filas do console", "Console queues", "控制台队列")}</H2>
        <div className="grid gap-x-10 sm:grid-cols-2 xl:grid-cols-4">
          {queues.map(([l, n, g, hot]) => <button key={l} type="button" onClick={() => go(g)} className="flex min-h-[52px] items-center justify-between gap-3 border-b border-line text-left text-[16px] hover:bg-sunk"><span>{l}</span><b className={cn("fig text-[20px] font-bold", n > 0 && hot && "text-hot", !n && "text-ink3")}>{n}</b></button>)}
        </div>
      </section>

      <div className="grid items-start gap-x-10 gap-y-9 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Activity />
          <section>
            <h3 className="mb-2 text-[18px] font-bold">{T("Mix de moedas hoje", "Currency mix today", "今日币种结构")}</h3>
            <div role="img" aria-label={"CNY " + num(o.mixCny, 0) + "%, USD " + num(100 - o.mixCny, 0) + "%"} className="flex h-12 gap-[3px] text-[16px] font-bold">
              <span className="flex min-w-[96px] items-center overflow-hidden whitespace-nowrap rounded-l-xl bg-ink px-3.5 text-bg" style={{ width: o.mixCny + "%" }}>CNY {num(o.mixCny, 0)}%</span><span className="flex min-w-[96px] flex-1 items-center whitespace-nowrap rounded-r-xl border-[1.5px] border-[color:var(--outline)] px-3.5">USD {num(100 - o.mixCny, 0)}%</span>
            </div>
            <p className="mt-2 text-[14px] leading-5 text-ink2">{T(o.nCny + " pagamentos em CNY e " + o.nUsd + " em USD, entre os " + (o.nCny+o.nUsd) + " internacionais elegíveis. Falhas, cancelamentos e reembolsos ficam fora.", o.nCny + " payments in CNY and " + o.nUsd + " in USD, among " + (o.nCny+o.nUsd) + " eligible international payments. Excludes failures, cancellations and refunds.", "合格跨境付款共 " + (o.nCny+o.nUsd) + " 笔：CNY " + o.nCny + " 笔，USD " + o.nUsd + " 笔。不含失败、取消及退款。")}</p>
          </section>
        </div>
        <section className="flex min-w-0 flex-col gap-3">
          <H2 listen="o-balances">{T("Saldos nos parceiros", "Partner balances", "资金头寸")}</H2>
          <p className="text-[16px]">{T("Dinheiro dos clientes fica com instituições licenciadas.", "Client money sits with licensed institutions.", "客户资金存放于持牌机构。")}</p>
          {pj.warn && <button type="button" onClick={() => go(goMod("funds", undefined, "bal"))} className="rounded-2xl bg-hot-soft px-4 py-3.5 text-left text-[15px] font-semibold text-hot">{T("CNY abaixo da linha de segurança por volta das " + clock(pj.at) + ". Transfira antes.", "CNY below the safety line around " + clock(pj.at) + ". Top up first.", "CNY 预计于 " + clock(pj.at) + " 左右低于安全线，请提前调拨。")}</button>}
          <div>
            {([["cn", S.partners.cn.cny, "CNY"], ["usd", S.partners.usd.usd, "USD"], ["br", S.partners.br.brl, "BRL"]] as const).map(([k, v, c]) => bal(TA(PARTNER_L[k]), money(v, c), goMod("funds", undefined, "bal"), k))}
            {bal(T(num(o.pixN) + " entradas Pix hoje", num(o.pixN) + " Pix inflows today", "今日 Pix 入金 " + num(o.pixN) + " 笔"), moneyShort(o.pixBrl, "BRL"), goMod("funds", undefined, "pix"), "pix")}
            {bal(T("Pool do mês passado, liquidado", "Last month's pool, settled", "上月分润池，已结算"), moneyShort(pool, "USD"), goMod("pool"), "pool")}
          </div>
        </section>
        <section className="flex min-w-0 flex-col gap-3">
          <H2 listen="o-riskglance" right={<button type="button" onClick={() => go({ page: "risk" })} className={link + " font-semibold"}>{T("Todos os gráficos e fórmulas", "All charts and formulas", "全部图表与公式")}</button>}>{T("Risco em resumo", "Risk at a glance", "风险概览")}</H2>
          <p className="text-[16px]">{T("Os três maiores riscos agora, por probabilidade × impacto.", "The three largest risks right now, by likelihood × impact.", "按可能性 × 影响，当前最大的三项风险。")}</p>
          <React.Suspense fallback={<Wait />}><RiskGlance /></React.Suspense>
        </section>
        <section className="flex min-w-0 flex-col gap-3">
          <H2 right={<button type="button" onClick={() => go({ page: "risk", sec: "s-ai" })} className={link + " font-semibold"}>{T("Abrir a previsão", "Open the forecast", "打开预测")}</button>}>{T("Previsão com IA, 14 dias", "AI forecast, 14 days", "AI 预测，14 天")}</H2>
          <React.Suspense fallback={<Wait />}><AiGlance /></React.Suspense>
        </section>
      </div>

      <section>
        <h2 className="pb-2 text-[24px] font-bold leading-8">{T("Mais da operação", "More about the operation", "更多运营内容")}</h2>
        <More title={T("Piloto automático do Claude", "Claude autopilot", "Claude 自动驾驶")} note={T("Metas, alertas, tarefas e o que ele mudou", "Goals, alerts, tasks and what it changed", "目标、预警、任务及其更改")}><AutopilotPanel /></More>
        <More title={T("Todos os indicadores de hoje", "All of today’s metrics", "全部今日指标")} note={T("8 números, cada moeda separada", "8 figures, each currency on its own", "8 项数据，各币种分列")}><TodayNumbers /></More>
        <More title={T("Pagamentos por dia", "Payments per day", "每日付款笔数")} note={T("Últimos 30 dias, hoje " + num(o.n), "Last 30 days, today " + num(o.n), "近 30 天，今日 " + num(o.n))}>
          <MoreHead listen="o-perday" label={T("Pagamentos por dia", "Payments per day", "每日付款笔数")} />
          <Cols labels={hs.lab} series={[{ name: T("Pagamentos", "Payments", "付款"), color: "var(--bar)", data: hs.pay }]} h={230} aria={T("Pagamentos por dia, 30 dias", "Payments per day, 30 days", "每日付款笔数，30 天")} hiLast />
          <p className="mt-2 text-[14px] text-ink2">{T("29 dias simulados para a demonstração; a barra preta são as últimas 24 h do cenário.", "29 simulated days for the demo; the black bar is the scenario's last 24 h.", "演示用 29 天模拟数据；黑色柱为场景最近 24 小时。")}</p>
        </More>
        <More title={T("Em um minuto", "In one minute", "一分钟了解")} note={T("O que diz o vídeo da proposta", "What the proposal video says", "提案视频要点")}><InOneMinute /></More>
        <More title={T("Quem participa", "Who is involved", "参与方")} note={T("5 partes, do Pix ao repasse", "5 parties, from Pix to payout", "5 个参与方，从 Pix 到付款")}><React.Suspense fallback={<Wait />}><MoneyRoute id="s-who" bare note={T("Selecione uma etapa para ver o que conferir e abrir a tela correspondente.", "Choose a step to see what to check and open its screen.", "选择一个步骤，查看核对事项并打开相应页面。")} /></React.Suspense></More>
        <More title={T("Como usar esta página", "How to use this page", "如何使用本页")} note={T("Atalhos e papéis", "Shortcuts and roles", "快捷方式与角色")}><p className="max-w-[72ch] text-[16px]">{T("Comece pelos itens que pedem ação e siga os atalhos até o módulo certo. Troque o operador no topo para testar permissões por papel e a regra de duas pessoas.", "Start with the items needing action and follow the shortcuts to the right module. Switch operator at the top to test role-based permissions and the two-person rule.", "先处理待办事项，并通过快捷方式进入对应模块。在顶部切换操作员，可测试基于角色的权限和双人复核规则。")}</p></More>
        <p className="border-t border-line pt-5 text-[15px]">{T("Custódia, câmbio e pagamento são executados por instituições parceiras licenciadas; a NexaPay dá a experiência, as regras e a supervisão.", "Custody, conversion and payment are executed by licensed partner institutions; NexaPay provides the experience, the rules and the oversight.", "托管、换汇和付款由持牌合作机构执行；NexaPay 提供体验、规则和监督。")}</p>
      </section>
      <NextLink to={{ page: "case" }} label={T("Próximo: o caso da NexaPay", "Next: the case for NexaPay", "下一步：NexaPay 的价值")} />
    </div>
  );
}

/** "Today's numbers" from the original panel: each currency on its own, every tile opens its module. */
function TodayNumbers() {
  const { S } = useApp();
  const o = overview(), bk = fxBook(), diffs = S.diffs.filter((d) => d.status !== "resolved").length;
  const tiles: [string, React.ReactNode, string, Parameters<typeof go>[0]][] = [
    [T("Entradas Pix hoje · BRL", "Pix inflows today · BRL", "今日 Pix 入金 · BRL"), <Amt v={o.pixBrl} c="BRL" />, T("Recebidas pelo parceiro licenciado no Brasil", "Received by the licensed Brazilian partner", "由巴西持牌合作方收取"), goMod("funds", undefined, "pix")],
    [T("Origem em USD", "USD principal", "美元本金"), <Amt v={o.usd} c="USD" />, T("Inclui conversões para CNY", "Includes conversions to CNY", "包含兑换为人民币的部分"), goMod("pay")],
    [T("Pagamentos hoje · CNY", "Payments today · CNY", "今日付款 · CNY"), <Amt v={o.cny} c="CNY" />, T("Convertidos e pagos pelo parceiro na China", "Converted and paid by the China payout partner", "由中国付款合作方换汇并支付"), goMod("pay")],
    [T("KYB pendente", "Pending KYB", "待审 KYB"), num(o.kyb), T("Empresas na fila de verificação", "Businesses in the verification queue", "验证队列中的企业"), goMod("kyb")],
    [T("Pagamentos em trânsito", "Payments in flight", "在途付款"), num(o.flight), T("Em processamento, revisão ou pendentes", "Processing, under review or pending", "处理中、审核中或待处理"), goMod("pay", undefined, "processing")],
    [T("Exposição cambial", "FX exposure", "汇率敞口"), <Amt v={bk.E} c="CNY" />, T("CNY a taxas travadas, ainda não pagos", "CNY at locked rates, not yet paid out", "按锁定汇率、尚未付出的 CNY"), goMod("fx")],
    [T("Exceções em aberto", "Open exceptions", "未结异常"), num(excOpen().length), T("Falhas, travados e valores divergentes", "Failed, stuck and amount mismatches", "失败、卡单与金额差"), goMod("exc")],
    [T("Diferenças de conciliação", "Reconciliation differences", "对账差异"), num(diffs), T("Isoladas para tratamento", "Isolated for handling", "已隔离待处理"), goMod("funds", undefined, "recon")],
  ];
  return (
    <section id="s-today">
      <MoreHead listen="o-today" label={T("Números de hoje", "Today's numbers", "今日数据")} note={T("Cada moeda aparece separada, sem total combinado. Toque num número para abrir o módulo.", "Each currency is shown on its own, with no blended total. Tap a figure to open its module.", "各币种分别显示，不合并汇总。点击数字可打开对应模块。")} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([l, v, sub, g], i) => (
          <button key={i} type="button" onClick={() => go(g)} className="group relative overflow-hidden rounded-xl border border-line bg-panel p-3.5 pt-4 text-left transition hover:-translate-y-0.5 hover:border-ink hover:shadow-pop">
            <span className="block text-[13px] text-ink2">{l}</span>
            <b className="fig mt-1 block text-[21px] leading-tight [overflow-wrap:anywhere]">{v}</b>
            <span className="mt-0.5 block text-[12px] leading-snug text-ink2">{sub}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** "In one minute: what the proposal video says", restored from the original panel. */
function InOneMinute() {
  const rows: [string, string][] = [
    [T("Mercado", "Market", "市场"), T("O comércio de bens China–Brasil chegou a USD 171 bi em 2025 (+8,2%). O Brasil importou USD 70,9 bi da China, cerca de um quarto das suas importações.", "China–Brazil goods trade reached USD 171 bn in 2025 (+8.2%). Brazil imported USD 70.9 bn from China, about a quarter of its imports.", "2025 年中巴货物贸易达 1,710 亿美元（+8.2%）。巴西自中国进口 709 亿美元，约占其进口的四分之一。")],
    [T("Problema", "Problem", "问题"), T("Importadores pagam por transferência bancária: BRL vira USD, passa por um ou mais bancos correspondentes e vira CNY. Cada etapa soma tarifa e atraso, e ninguém rastreia o dinheiro.", "Importers pay by bank wire: BRL becomes USD, crosses one or more correspondent banks, then becomes CNY. Each hop adds fees and delay, and nobody can track the money.", "进口商通过电汇付款：BRL 换成 USD，经过一家或多家代理行，再换成 CNY。每一环都增加费用和延迟，且无法追踪资金。")],
    [T("Referência", "Reference", "参照"), T("O Pix processou cerca de 79,8 bi de transações e R$ 35 tri em 2025, usado por mais de 170 milhões de pessoas.", "Pix handled about 79.8 bn transactions and BRL 35 tn in 2025, used by 170 M+ people.", "2025 年 Pix 处理约 798 亿笔交易、35 万亿雷亚尔，用户超过 1.7 亿。")],
    [T("Objetivo", "Goal", "目标"), T("Pagar um fornecedor na China deve ser tão fácil quanto um Pix.", "Paying a supplier in China should be as easy as Pix.", "向中国供应商付款应当像 Pix 一样简单。")],
    [T("Produto", "Product", "产品"), T("Uma conta empresarial, três moedas (BRL, USD, CNY), um console de operações.", "One business account, three currencies (BRL, USD, CNY), one operations console.", "一个企业账户，三种货币（BRL、USD、CNY），一个运营控制台。")],
    [T("Roteiro", "Roadmap", "路线图"), T("Fase 1 Pagar (foco de hoje), Fase 2 Proteger (escrow), Fase 3 Financiar (trade finance).", "Phase 1 Pay (today's focus), Phase 2 Protect (escrow), Phase 3 Finance (trade finance).", "阶段一 支付（今日重点），阶段二 保障（托管），阶段三 融资（贸易融资）。")],
  ];
  return (
    <section id="s-minute">
      <MoreHead listen="o-minute" label={T("Em um minuto", "In one minute", "一分钟了解")} />
      <Panel pad={false}>
        <dl className="divide-y divide-line">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[92px_minmax(0,1fr)] gap-3 px-4 py-3 sm:px-5">
              <dt className="flex items-start gap-1.5 pt-0.5 text-[14px] font-semibold">{k}</dt>
              <dd className="text-[13.5px] leading-relaxed">{v}</dd>
            </div>))}
        </dl>
      </Panel>
    </section>
  );
}
