import React from "react";
import { Listen, ListenPage } from "./Listen";
import { AlertTriangle, ArrowRight, BadgeCheck, FileWarning, Landmark, MessagesSquare, Scale, ShieldAlert, TriangleAlert, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, clock, fmtD, money, moneyShort, num } from "@/lib/i18n";
import { PARTNER_L } from "@/lib/data";
import { go, useApp } from "@/lib/store";
import { POOL_PREV, actions, alertsOpen, cnProjection, excOpen, fxBook, goMod, hist, overview } from "@/lib/domain";
import { Amt, Btn, Delta, Panel, SecHead, SiteLink, Stat } from "./ui";
import { Activity, PriorityFilter } from "./Activity";
import { Cols, Donut } from "./charts";
import { OverviewInsights } from "./Insights";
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
        <h1 className="text-[clamp(26px,3.4vw,38px)] font-bold leading-[1.06] [text-wrap:balance]">{title}</h1>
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

/** Keeps ids such as PAY-0225 on one line. */
const nb = (s: string) => s.replace(/([A-Z]{1,4})-(\d)/g, "$1‑$2");
const PRI = ["", "bg-hot-fill text-white", "bg-brand text-brand-ink", "bg-sunk text-ink2 ring-1 ring-line2"];

export default function Overview() {
  const { S } = useApp();
  const [, minute] = React.useReducer(v=>v+1,0);
  React.useEffect(()=>{
    const refresh = () => { if(!document.hidden) minute(); };
    const timer = setInterval(refresh,30000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
  },[]);
  const o = overview(), acts = actions(), first = acts[0], pj = cnProjection();
  const [priority, setPriority] = React.useState(0);
  const queue = acts.filter(a=>!priority || a.pri === priority);
  const pool = POOL_PREV.reduce((a, r) => a + r.fee + r.fx - r.cost, 0), hs = hist();
  const todo: [React.ComponentType<{ className?: string }>, string, number, Parameters<typeof go>[0], boolean?][] = [
    [BadgeCheck, T("KYB a revisar", "KYB to review", "待审 KYB"), o.kyb, goMod("kyb")],
    [FileWarning, T("Documentos pendentes", "Documents pending", "待补文件"), o.docs, goMod("pay", undefined, "action")],
    [TriangleAlert, T("Exceções", "Exceptions", "异常"), o.exc, goMod("exc"), true],
    [Scale, T("Revisão de câmbio e tarifas", "FX and fee review", "汇率与费用复核"), o.fx, goMod("fx")],
    [Users, T("Aguardam 2ª aprovação", "Awaiting 2nd approval", "待第二人批准"), o.appr, goMod("limits")],
    [ShieldAlert, T("Alertas de compliance", "Compliance alerts", "合规预警"), alertsOpen().length, goMod("comp"), true],
    [Landmark, T("Pix sem cliente", "Unmatched Pix", "未匹配 Pix"), S.pix.filter((x) => x.status === "unmatched").length, goMod("funds", undefined, "pix")],
    [MessagesSquare, T("Mensagens não lidas", "Unread messages", "未读消息"), S.threads.filter((t) => t.unread).length, goMod("msg")],
  ];
  return (
    <div className="animate-rise">
      <div className="mb-4 lg:hidden"><SiteLink big /></div>
      <PageHead listen="p-overview"
        title={T("Visão geral da operação", "Operations overview", "运营总览")}
        sub={acts.length ? <button type="button" className="text-left hover:underline" onClick={()=>go(first.go)}>{T(acts.length + (acts.length === 1 ? " item pede ação" : " itens pedem ação") + ". Mais urgente: ", acts.length + (acts.length === 1 ? " item needs action" : " items need action") + ". Most urgent: ", acts.length + " 项待处理。最紧急：")}<b className="font-semibold text-ink">{nb(first.t)} <ArrowRight className="inline h-4 w-4" aria-hidden="true"/></b></button> : T("Filas, exceções e conciliação em dia.", "Queues, exceptions and reconciliation are up to date.", "队列、异常和对账均已处理完毕。")}
        right={<span className="inline-flex items-center gap-2 text-[13px] text-ink3"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok-fill opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-ok-fill" /></span>{fmtD(Date.now())} · {T("atualizado ", "updated ", "更新于 ") + clock(Date.now())}</span>}
      />



      <div className="nx-kpi">
        <Stat l={T("Pagamentos · 24 h", "Payments · 24h", "付款 · 24 小时")} v={num(o.n)} onClick={() => go(goMod("pay"))} foot={<Delta v={o.dN} l={T("vs. ontem", "vs yesterday", "较昨日")} />} />
        <Stat l={T("Origem em USD", "USD principal", "美元本金")} v={<Amt v={o.usd} c="USD" />} onClick={() => go(goMod("pay"))} foot={<Delta v={o.dUsd} l={T("vs. ontem", "vs yesterday", "较昨日")} />} />
        <Stat l={T("Destino em CNY", "CNY payouts", "人民币付款")} v={<Amt v={o.cny} c="CNY" />} sub={T(o.nCny + " pagamentos pelo parceiro na China", o.nCny + " payments via the China partner", o.nCny + " 笔经中国合作方")} onClick={() => go(goMod("pay"))} />
        <Stat l={T("Empresas aguardando KYB", "Businesses awaiting KYB", "待审核企业")} v={num(o.kyb)} sub={T(o.kybB + " compradores · " + o.kybS + " vendedores", o.kybB + " buyers · " + o.kybS + " sellers", o.kybB + " 个买方 · " + o.kybS + " 个卖方")} onClick={() => go(goMod("kyb"))} />
        <Stat l={T("Em processamento", "In progress", "处理中")} v={num(o.flight)} sub={T("mais antigo: " + o.longest + " min", "longest: " + o.longest + " min", "最长 " + o.longest + " 分钟")} onClick={() => go(goMod("pay", undefined, "processing"))} />
        <Stat l={T("Exceções abertas","Open exceptions","未结异常")} v={num(o.exc)} sub={T("Ver fila","View queue","查看队列")+" →"} tone={o.exc ? "hot" : undefined} onClick={()=>go(goMod("exc"))}/>
      </div>

      <div className="nx-activity mt-4 grid gap-4">
        <Activity />
        <Panel>
          <h3 className="mb-3 text-[16px] font-bold">{T("Mix de moedas hoje", "Currency mix today", "今日币种结构")}</h3>
          <div className="nx-donut"><Donut center={num(o.mixCny, 0) + "%"} sub="CNY" parts={[{ l: "CNY", v: o.nCny, color: "var(--brand)" }, { l: "USD", v: o.nUsd, color: "var(--s1)" }]} /></div>
          <div className="mt-3 flex justify-between border-y border-line py-3 text-[13px]"><b>CNY · {num(o.nCny)}</b><b>USD · {num(o.nUsd)}</b></div>
          <p className="mt-3 text-[12px] leading-snug text-ink2">{T("Participação nos " + (o.nCny+o.nUsd) + " pagamentos internacionais elegíveis. Falhas, cancelamentos e reembolsos ficam fora.", "Share of " + (o.nCny+o.nUsd) + " eligible international payments. Excludes failures, cancellations and refunds.", "按 " + (o.nCny+o.nUsd) + " 笔合格跨境付款计算，不含失败、取消及退款。")}</p>
        </Panel>
      </div>

      <div className="mt-4"><OverviewInsights /></div>
      <div className="mt-4"><details className="nx-more"><summary>{T("Todos os indicadores de hoje","All of today’s metrics","全部今日指标")}</summary><TodayNumbers /></details></div>

      <SecHead listen="o-todo" title={T("Para fazer", "To do", "待办")} note={T("Toque para abrir o módulo certo do console.", "Tap to open the right console module.", "点击打开对应的控制台模块。")} />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {todo.map(([Ic, l, n, g, hot], i) => (
          <button key={i} type="button" onClick={() => go(g)} className={cn("group flex items-center gap-3 rounded-xl border bg-panel px-3.5 py-3 text-left transition hover:border-ink", n && hot ? "border-line2 shadow-[inset_3px_0_0_var(--hot-fill)]" : "border-line")}>
            <Ic className={cn("h-5 w-5 flex-none", n ? "text-ink" : "text-ink3")} />
            <span className="min-w-0 flex-1 text-[13px] leading-tight text-ink2">{l}</span>
            <b className={cn("fig text-[20px]", !n && "text-ink3")}>{n}</b>
          </button>
        ))}
      </div>

      <SecHead listen="o-riskglance" title={T("Risco em resumo", "Risk at a glance", "风险概览")} note={T("Os três maiores riscos agora, pela matriz probabilidade × impacto.", "The three largest risks right now, by the likelihood × impact matrix.", "按可能性 × 影响矩阵，当前最大的三项风险。")} right={<Btn sm onClick={() => go({ page: "risk" })}>{T("Todos os gráficos e fórmulas", "All charts and formulas", "全部图表与公式")}<ArrowRight className="h-3.5 w-3.5" /></Btn>} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <Panel pad={false}><React.Suspense fallback={<Wait />}><RiskGlance /></React.Suspense></Panel>
        <React.Suspense fallback={<Wait />}><AiGlance /></React.Suspense>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section id="s-actions">
          <SecHead listen="o-priority" className="mt-0" title={T("Por prioridade", "By priority", "按优先级")} note={T("KYB, exceções, revisões, aprovações, alertas, Pix, liquidez, escrow e chaves.", "KYB, exceptions, reviews, approvals, alerts, Pix, liquidity, escrow and keys.", "KYB、异常、审核、审批、预警、Pix、流动性、托管与密钥。")} />
          <PriorityFilter value={priority} change={setPriority} counts={[acts.length,...[1,2,3].map(i=>acts.filter(a=>a.pri===i).length)]} />
          <Panel pad={false}>
            {queue.length ? <ol className="max-h-[520px] overflow-y-auto">
              {queue.map((a, i) => (
                <li key={i} className="flex items-start gap-3 border-b border-line px-4 py-3 last:border-b-0 sm:px-5">
                  <span className={cn("mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full text-[12px] font-bold", PRI[a.pri])} title={T("Prioridade ", "Priority ", "优先级 ") + a.pri}>{a.pri}</span>
                  <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold leading-snug">{nb(a.t)}</div><div className="mt-0.5 text-[13px] leading-snug text-ink2">{nb(a.d)}</div></div>
                  <Btn sm v="ghost" className="-mr-2 flex-none" onClick={() => go(a.go)} aria-label={T("Abrir", "Open", "打开") + ": " + a.t}>{T("Abrir", "Open", "打开")}<ArrowRight className="h-3.5 w-3.5" /></Btn>
                </li>))}
            </ol> : <p className="px-5 py-8 text-center text-ink3">{T("Nenhum item nesta fila.", "No items in this queue.", "此队列无事项。")}</p>}
          </Panel>
        </section>
        <section>
          <SecHead listen="o-balances" className="mt-0" title={T("Saldos nos parceiros", "Partner balances", "资金头寸")} note={T("Dinheiro dos clientes fica com instituições licenciadas.", "Client money sits with licensed institutions.", "客户资金存放于持牌机构。")} />
          <Panel pad={false}>
            {([["br", S.partners.br.brl, "BRL"], ["usd", S.partners.usd.usd, "USD"], ["cn", S.partners.cn.cny, "CNY"]] as const).map(([k, v, c]) => (
              <button key={k} type="button" onClick={() => go(goMod("funds", undefined, "bal"))} className="flex w-full items-center justify-between gap-3 border-b border-line px-4 py-3 text-left last:border-b-0 hover:bg-sunk sm:px-5">
                <span className="text-[13.5px] text-ink2">{TA(PARTNER_L[k])}</span><b className="fig text-[16px]">{money(v, c)}</b>
              </button>))}
          </Panel>
          {pj.warn && <button type="button" onClick={() => go(goMod("funds", undefined, "bal"))} className="mt-2 flex w-full gap-2 rounded-xl bg-warn-soft px-3 py-2.5 text-left text-[13px] text-warn"><AlertTriangle className="mt-0.5 h-4 w-4 flex-none" />{T("CNY abaixo da linha de segurança por volta das " + clock(pj.at) + ": transferir antes.", "CNY below the safety line around " + clock(pj.at) + ": top up first.", "CNY 预计于 " + clock(pj.at) + " 左右低于安全线，请提前调拨。")}</button>}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Stat l={T("Entradas Pix hoje", "Pix inflows today", "今日 Pix 入金")} v={num(o.pixN)} sub={moneyShort(o.pixBrl, "BRL")} onClick={() => go(goMod("funds", undefined, "pix"))} />
            <Stat l={T("Pool do mês passado", "Last month's pool", "上月分润池")} v={moneyShort(pool, "USD")} sub={T("liquidado", "settled", "已结算")} onClick={() => go(goMod("pool"))} tone="brand" />
          </div>
        </section>
      </div>
      <AutopilotPanel />
      <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section>
          <SecHead listen="o-perday" className="mt-0" title={T("Pagamentos por dia", "Payments per day", "每日付款笔数")} note={T("Últimos 30 dias · hoje: " + num(o.n), "Last 30 days · today: " + num(o.n), "近 30 天 · 今日：" + num(o.n))} />
          <Panel>
            <Cols labels={hs.lab} series={[{ name: T("Pagamentos", "Payments", "付款"), color: "var(--s1)", data: hs.pay }]} h={230} aria="payments per day, 30 days" hiLast />
            <p className="mt-2 text-[12px] text-ink3">{T("29 dias simulados para a demonstração; a barra laranja são as últimas 24 h do cenário.", "29 simulated days for the demo; the orange bar is the scenario's last 24 h.", "演示用 29 天模拟数据；橙色柱为场景最近 24 小时。")}</p>
          </Panel>
        </section>
        <InOneMinute />
      </div>
      <React.Suspense fallback={<Wait />}><MoneyRoute id="s-who" title={T("Quem participa", "Who is involved", "参与方")} note={T("Selecione uma etapa para ver o que conferir e abrir a tela correspondente.", "Choose a step to see what to check and open its screen.", "选择一个步骤，查看核对事项并打开相应页面。")} /></React.Suspense>
      <NextLink to={{ page: "case" }} label={T("Próximo: o caso da NexaPay", "Next: the case for NexaPay", "下一步：NexaPay 的价值")} />
    </div>
  );
}

/** "Today's numbers" from the original panel: each currency on its own, every tile opens its module. */
function TodayNumbers() {
  const { S } = useApp();
  const o = overview(), bk = fxBook(), diffs = S.diffs.filter((d) => d.status !== "resolved").length;
  const tiles: [string, React.ReactNode, string, string, Parameters<typeof go>[0]][] = [
    [T("Entradas Pix hoje · BRL", "Pix inflows today · BRL", "今日 Pix 入金 · BRL"), <Amt v={o.pixBrl} c="BRL" />, T("Recebidas pelo parceiro licenciado no Brasil", "Received by the licensed Brazilian partner", "由巴西持牌合作方收取"), "var(--s3)", goMod("funds", undefined, "pix")],
    [T("Origem em USD", "USD principal", "美元本金"), <Amt v={o.usd} c="USD" />, T("Inclui conversões para CNY", "Includes conversions to CNY", "包含兑换为人民币的部分"), "var(--s1)", goMod("pay")],
    [T("Pagamentos hoje · CNY", "Payments today · CNY", "今日付款 · CNY"), <Amt v={o.cny} c="CNY" />, T("Convertidos e pagos pelo parceiro na China", "Converted and paid by the China payout partner", "由中国付款合作方换汇并支付"), "var(--s8)", goMod("pay")],
    [T("KYB pendente", "Pending KYB", "待审 KYB"), num(o.kyb), T("Empresas na fila de verificação", "Businesses in the verification queue", "验证队列中的企业"), "var(--s7)", goMod("kyb")],
    [T("Pagamentos em trânsito", "Payments in flight", "在途付款"), num(o.flight), T("Em processamento, revisão ou pendentes", "Processing, under review or pending", "处理中、审核中或待处理"), "var(--s4)", goMod("pay", undefined, "processing")],
    [T("Exposição cambial", "FX exposure", "汇率敞口"), <Amt v={bk.E} c="CNY" />, T("CNY a taxas travadas, ainda não pagos", "CNY at locked rates, not yet paid out", "按锁定汇率、尚未付出的 CNY"), "var(--s2)", goMod("fx")],
    [T("Exceções em aberto", "Open exceptions", "未结异常"), num(excOpen().length), T("Falhas, travados e valores divergentes", "Failed, stuck and amount mismatches", "失败、卡单与金额差"), "var(--s5)", goMod("exc")],
    [T("Diferenças de conciliação", "Reconciliation differences", "对账差异"), num(diffs), T("Isoladas para tratamento", "Isolated for handling", "已隔离待处理"), "var(--s6)", goMod("funds", undefined, "recon")],
  ];
  return (
    <section id="s-today">
      <SecHead listen="o-today" title={T("Números de hoje", "Today's numbers", "今日数据")} note={T("Cada moeda aparece separada, sem total combinado. Toque num número para abrir o módulo.", "Each currency is shown on its own, with no blended total. Tap a figure to open its module.", "各币种分别显示，不合并汇总。点击数字可打开对应模块。")} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([l, v, sub, c, g], i) => (
          <button key={i} type="button" onClick={() => go(g)} className="group relative overflow-hidden rounded-xl border border-line bg-panel p-3.5 pt-4 text-left transition hover:-translate-y-0.5 hover:border-ink hover:shadow-pop">
            <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: c }} />
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-ink3"><i className="h-2 w-2 rounded-full" style={{ background: c }} />{l}</span>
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
  const rows: [string, string, string][] = [
    [T("Mercado", "Market", "市场"), T("O comércio de bens China–Brasil chegou a USD 171 bi em 2025 (+8,2%). O Brasil importou USD 70,9 bi da China, cerca de um quarto das suas importações.", "China–Brazil goods trade reached USD 171 bn in 2025 (+8.2%). Brazil imported USD 70.9 bn from China, about a quarter of its imports.", "2025 年中巴货物贸易达 1,710 亿美元（+8.2%）。巴西自中国进口 709 亿美元，约占其进口的四分之一。"), "var(--s1)"],
    [T("Problema", "Problem", "问题"), T("Importadores pagam por transferência bancária: BRL vira USD, passa por um ou mais bancos correspondentes e vira CNY. Cada etapa soma tarifa e atraso, e ninguém rastreia o dinheiro.", "Importers pay by bank wire: BRL becomes USD, crosses one or more correspondent banks, then becomes CNY. Each hop adds fees and delay, and nobody can track the money.", "进口商通过电汇付款：BRL 换成 USD，经过一家或多家代理行，再换成 CNY。每一环都增加费用和延迟，且无法追踪资金。"), "var(--s8)"],
    [T("Referência", "Reference", "参照"), T("O Pix processou cerca de 79,8 bi de transações e R$ 35 tri em 2025, usado por mais de 170 milhões de pessoas.", "Pix handled about 79.8 bn transactions and BRL 35 tn in 2025, used by 170 M+ people.", "2025 年 Pix 处理约 798 亿笔交易、35 万亿雷亚尔，用户超过 1.7 亿。"), "var(--s3)"],
    [T("Objetivo", "Goal", "目标"), T("Pagar um fornecedor na China deve ser tão fácil quanto um Pix.", "Paying a supplier in China should be as easy as Pix.", "向中国供应商付款应当像 Pix 一样简单。"), "var(--s4)"],
    [T("Produto", "Product", "产品"), T("Uma conta empresarial, três moedas (BRL, USD, CNY), um console de operações.", "One business account, three currencies (BRL, USD, CNY), one operations console.", "一个企业账户，三种货币（BRL、USD、CNY），一个运营控制台。"), "var(--s7)"],
    [T("Roteiro", "Roadmap", "路线图"), T("Fase 1 Pagar (foco de hoje), Fase 2 Proteger (escrow), Fase 3 Financiar (trade finance).", "Phase 1 Pay (today's focus), Phase 2 Protect (escrow), Phase 3 Finance (trade finance).", "阶段一 支付（今日重点），阶段二 保障（托管），阶段三 融资（贸易融资）。"), "var(--s2)"],
  ];
  return (
    <section id="s-minute">
      <SecHead listen="o-minute" className="mt-0" title={T("Em um minuto", "In one minute", "一分钟了解")} note={T("O que diz o vídeo da proposta", "What the proposal video says", "提案视频要点")} />
      <Panel pad={false}>
        <dl className="divide-y divide-line">
          {rows.map(([k, v, c]) => (
            <div key={k} className="grid grid-cols-[92px_minmax(0,1fr)] gap-3 px-4 py-3 sm:px-5">
              <dt className="flex items-start gap-1.5 pt-0.5 text-[11.5px] font-bold uppercase tracking-[.06em] text-ink3"><i className="mt-[3px] h-2 w-2 flex-none rounded-full" style={{ background: c }} />{k}</dt>
              <dd className="text-[13.5px] leading-relaxed">{v}</dd>
            </div>))}
        </dl>
      </Panel>
    </section>
  );
}
