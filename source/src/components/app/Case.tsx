import React from "react";
import { ArrowDown, ArrowRight, Building2, Clock3, Globe2, HelpCircle, Landmark, MonitorCog, Store, Wallet, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, money, num } from "@/lib/i18n";
import { quotePay } from "@/lib/data";
import { go, useApp, type GoTo } from "@/lib/store";
import { Field, FigNote, NumIn, Panel, MoreHead, SecHead } from "./ui";
import { NextLink } from "./Overview";
import { Listen } from "./Listen";

const Big = ({ v, l, s }: { v: string; l: string; s?: string }) => <div className="min-w-0"><div className="fig text-[clamp(28px,4vw,44px)] font-bold leading-none">{v}</div><div className="mt-1.5 text-[13.5px] font-medium">{l}</div>{s && <div className="mt-0.5 text-[12.5px] text-ink3">{s}</div>}</div>;

export default function Case() {
  return (
    <div className="animate-rise">
      <section className="relative overflow-hidden rounded-[20px] bg-[#111110] px-5 py-8 text-white sm:px-9 sm:py-12">
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-brand opacity-[0.12] blur-2xl" />
        <div className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-[10px] bg-white/10 font-display text-[18px] font-extrabold text-brand">N</span><span className="font-display text-[15px] font-bold tracking-wide">NexaPay · TRADING WALLET</span></div>
        <h1 className="mt-6 max-w-[20ch] text-[clamp(30px,4.6vw,54px)] font-bold leading-[1.03] [text-wrap:balance]">{T("Uma carteira empresarial para o comércio China–Brasil", "A business wallet for China–Brazil trade", "面向中巴贸易的企业钱包")}</h1>
        <Listen k="p-case" className="mt-4" />
        <p className="mt-4 max-w-[56ch] text-[16px] leading-relaxed text-white/75">{T("Pagar um fornecedor na China deve ser tão fácil quanto pagar com Pix: uma conta, três moedas e um console que acompanha cada etapa.", "Paying a supplier in China should be as easy as paying with Pix: one account, three currencies and a console that watches every step.", "向中国供应商付款应当像用 Pix 一样简单：一个账户、三种货币，以及全程监督的控制台。")}</p>
        <div className="mt-6 flex flex-wrap gap-2 text-[12.5px]">{["BRL", "USD", "CNY"].map((c) => <span key={c} className="rounded-full border border-white/20 px-3 py-1 font-semibold">{c}</span>)}<span className="rounded-full bg-brand px-3 py-1 font-semibold text-brand-ink">{T("Pagamentos comerciais transparentes e sob controle", "Trade payments, transparent and under control", "中巴贸易付款，透明可控")}</span></div>
      </section>

      <SecHead listen="c-corridor" id="s-corridor" title={T("O corredor", "The corridor", "贸易通道")} note={T("Comércio de bens China–Brasil em 2025", "China–Brazil goods trade in 2025", "2025 年中巴货物贸易")} />
      <Panel>
        <div className="grid gap-6 sm:grid-cols-3">
          <Big v={T("US$ 171 bi", "USD 171 bn", "1710 亿美元")} l={T("comércio de bens em 2025", "goods trade in 2025", "2025 年货物贸易额")} s={T("+8,2% sobre 2024", "+8.2% vs 2024", "较 2024 年 +8.2%")} />
          <Big v={T("US$ 70,9 bi", "USD 70.9 bn", "709 亿美元")} l={T("importações do Brasil vindas da China, recorde", "Brazil's imports from China, a record", "巴西自华进口，创纪录")} s={T("+11,5% no ano", "+11.5% year on year", "同比 +11.5%")} />
          <Big v={T("25,3%", "25.3%", "25.3%")} l={T("das importações do Brasil vêm da China", "of Brazil's imports come from China", "巴西进口来自中国的比重")} s={T("maior parceiro do Brasil", "Brazil's largest partner", "巴西最大贸易伙伴")} />
        </div>
        <div className="mt-6"><div className="mb-1.5 flex justify-between text-[12.5px] text-ink3"><span>{T("Importações do Brasil", "Brazil's imports", "巴西进口")}</span><span>{T("China 25,3%", "China 25.3%", "中国 25.3%")}</span></div><div className="flex h-3 overflow-hidden rounded-full bg-sunk"><div className="h-full bg-brand" style={{ width: "25.3%" }} /></div></div>
        <FigNote>{T("Fonte: Conselho Empresarial Brasil–China (CEBC), relatório anual de comércio, jan. 2026.", "Source: China–Brazil Business Council (CEBC), annual trade report, Jan 2026.", "来源：中国－巴西企业家委员会（CEBC）年度贸易报告，2026 年 1 月。")}</FigNote>
      </Panel>

      <SecHead listen="c-problem" id="s-problem" title={T("O problema: a transferência bancária de hoje", "The problem: today's bank wire", "问题：当下的银行电汇")} note={T("Cada etapa soma tarifas e atraso, e ninguém vê onde está o dinheiro.", "Every hop adds fees and delay, and nobody can see where the money is.", "每一环节都增加费用和时延，而且谁也看不到资金在哪里。")} />
      <Panel>
        <ol className="grid gap-2 md:grid-cols-6">
          {([[Building2, ["Importador", "Importer", "进口商"], ["paga em BRL", "pays BRL", "支付 BRL"]], [Landmark, ["Banco no Brasil", "Brazilian bank", "巴西银行"], ["BRL → USD", "BRL → USD", "BRL → USD"]], [Globe2, ["Correspondente", "Correspondent", "代理行"], ["", "", ""]], [Globe2, ["Correspondente", "Correspondent", "代理行"], ["", "", ""]], [Landmark, ["Banco na China", "Chinese bank", "中国境内银行"], ["USD → CNY", "USD → CNY", "USD → CNY"]], [Store, ["Fornecedor", "Supplier", "供应商"], ["recebe CNY", "receives CNY", "收到 CNY"]]] as [React.ComponentType<{ className?: string }>, [string, string, string], [string, string, string]][]).map(([Ic, l, s], i) => (
            <li key={i} className="relative flex items-center gap-3 rounded-xl bg-sunk p-3 md:flex-col md:items-start md:gap-2">
              <Ic className="h-5 w-5 flex-none text-ink2" /><div><div className="text-[13.5px] font-semibold leading-tight">{TA(l)}</div>{s[0] && <div className="text-[12px] text-ink3">{TA(s)}</div>}</div>
              {i > 0 && i < 5 && <span className="ml-auto rounded-full bg-hot-soft px-2 py-0.5 text-[11px] font-semibold text-hot md:ml-0">+ {T("tarifas · atraso", "fees · delays", "费用 · 延迟")}</span>}
            </li>))}
        </ol>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <code className="fml-code">{T("Custo", "Cost", "成本")} = Σ {T("tarifa", "fee", "费用")}<sub>i</sub> + Σ spread<sub>j</sub></code>
          <code className="fml-code">{T("Tempo = Σ atraso", "Time = Σ delay", "时间 = Σ 延迟")}<sub>i</sub></code>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[[T("Comprador", "Buyer", "买方"), T("“Cadê o meu dinheiro?”", "“Where is my money?”", "“我的钱到哪了？”")], [T("Fornecedor", "Supplier", "供应商"), T("“Quando vai chegar?”", "“When will it arrive?”", "“什么时候到账？”")]].map(([w, q], i) => <div key={i} className="flex items-center gap-3 rounded-xl border border-dashed border-line2 p-3"><HelpCircle className="h-5 w-5 flex-none text-hot" /><div><div className="text-[12px] text-ink3">{w}</div><div className="text-[15px] font-semibold">{q}</div></div></div>)}
        </div>
      </Panel>
      <Compare />

      <SecHead listen="c-pix" id="s-pix" title={T("Enquanto isso, no Brasil: o Pix", "Meanwhile at home: Pix", "与此同时，在巴西：Pix")} note={T("O padrão de experiência que o importador já conhece", "The experience standard importers already know", "进口商早已熟悉的体验标准")} />
      <Panel>
        <div className="grid gap-6 sm:grid-cols-3">
          <Big v={T("79,8 bi", "79.8 bn", "798 亿")} l={T("transações em 2025", "transactions in 2025", "2025 年交易笔数")} s={T("+25,7% no ano", "+25.7% year on year", "同比 +25.7%")} />
          <Big v={T("R$ 35,36 tri", "BRL 35.36 tn", "35.36 万亿雷亚尔")} l={T("movimentados em 2025", "moved in 2025", "2025 年交易额")} />
          <Big v="170 M+" l={T("pessoas usam", "people use it", "用户")} s={T("cerca de 80% da população", "about 80% of the population", "约占人口 80%")} />
        </div>
        <div className="mt-6 flex items-center gap-3 rounded-xl bg-brand-soft p-4"><Zap className="h-6 w-6 flex-none" /><p className="text-[16px] font-semibold leading-snug">{T("Objetivo: pagar um fornecedor na China tão fácil quanto pagar com Pix.", "Goal: make paying a supplier in China as easy as paying with Pix.", "目标：让向中国供应商付款像用 Pix 一样简单。")}</p></div>
        <FigNote>{T("Fonte: Banco Central do Brasil, estatísticas do Pix e Relatório de Gestão do Pix 2025–2026.", "Source: Banco Central do Brasil, Pix statistics and Pix management report 2025–2026.", "来源：巴西中央银行 Pix 统计及 Pix 管理报告（2025–2026）。")}</FigNote>
      </Panel>

      <MoneyRoute />

      <SecHead listen="c-phases" title={T("Três fases", "Three phases", "三个阶段")} note={T("Pagar hoje, Proteger a seguir, Financiar depois", "Pay today, Protect next, Finance later", "今天支付，接着保障，随后融资")} />
      <div className="grid gap-3 md:grid-cols-3">
        {([["1", ["Pagar", "Pay", "支付"], ["Conta em USD, aporte por Pix, repasses em USD e CNY", "USD account, Pix funding, USD and CNY payouts", "USD 账户、Pix 入金、USD 与 CNY 付款"], ["Foco de hoje", "Today's focus", "当前重点"]], ["2", ["Proteger", "Protect", "保障"], ["Escrow: liberação por condição, disputa nos termos", "Escrow: release on conditions, disputes under terms", "托管：按条件放款，按条款处理争议"], ["Modelo com parceiros", "Model with partners", "与合作方敲定中"]], ["3", ["Financiar", "Finance", "融资"], ["Crédito com base em dados comerciais verificados", "Credit built on verified trade data", "基于已验证贸易数据的信贷"], ["Planejado", "Planned", "规划中"]]] as [string, [string, string, string], [string, string, string], [string, string, string]][]).map(([n, t, c, s], i) => (
          <div key={n} className={cn("rounded-[14px] p-4", i === 0 ? "bg-ink text-bg" : "border border-line2 bg-panel")}><div className="flex items-center justify-between"><span className={cn("grid h-8 w-8 place-items-center rounded-full font-display font-bold", i === 0 ? "bg-brand text-brand-ink" : "bg-sunk")}>{n}</span><span className={cn("text-[12.5px]", i === 0 ? "opacity-80" : "text-ink3")}>{TA(s)}</span></div><div className="mt-3 font-display text-[20px] font-bold">{TA(t)}</div><p className={cn("mt-1 text-[13.5px] leading-snug", i === 0 ? "opacity-80" : "text-ink2")}>{TA(c)}</p></div>))}
      </div>
      <p className="mt-4 text-[12.5px] text-ink3">{T("Conteúdo do vídeo da proposta (7 min 47 s), apresentado por Pedro Magalhães, e do material de estudo NexaPay.", "Content from the proposal video (7 min 47 s), presented by Pedro Magalhães, and the NexaPay study material.", "内容来自提案视频（7 分 47 秒，由 Pedro Magalhães 讲解）及 NexaPay 学习资料。")}</p>
      <NextLink to={{ page: "buyer" }} label={T("Próximo: Fase 1 · Pagar", "Next: Phase 1 · Pay", "下一步：阶段一 · 支付")} />
    </div>
  );
}

/** Wire vs NexaPay with editable, clearly illustrative wire assumptions. */
function Compare() {
  const { S } = useApp();
  const [usd, setUsd] = React.useState(10000), [w, setW] = React.useState({ fees: 95, spread: 2.0, days: 3 });
  const q = quotePay(S, "CNY", Math.round(usd * 7)), nx = { cost: q.fee + q.prin * (S.routes["USD-CNY"].spread / 100), time: T("minutos", "minutes", "数分钟") };
  const wire = w.fees + usd * (w.spread / 100);
  return (
    <Panel className="mt-4">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-[16px] font-bold">{T("Transferência vs. NexaPay", "Wire vs NexaPay", "电汇 vs NexaPay")}</h3><p className="text-[13px] text-ink2">{T("Premissas da transferência são ilustrativas e editáveis; NexaPay usa as tarifas do console.", "Wire assumptions are illustrative and editable; NexaPay uses the console's pricing.", "电汇假设为示意且可编辑；NexaPay 采用控制台定价。")}</p></div>
        <div className="flex flex-wrap gap-2"><Field label={T("Pagamento (USD)", "Payment (USD)", "付款（USD）")}><NumIn value={usd} min={100} step={1000} className="w-32" onCommit={setUsd} /></Field><Field label={T("Tarifas somadas", "Summed fees", "各环节费用合计")}><NumIn value={w.fees} step={5} className="w-24" onCommit={(v) => setW({ ...w, fees: v })} /></Field><Field label={T("Spreads somados %", "Summed spreads %", "点差合计 %")}><NumIn value={w.spread} step={0.1} className="w-24" onCommit={(v) => setW({ ...w, spread: v })} /></Field><Field label={T("Dias", "Days", "天数")}><NumIn value={w.days} min={0} step={0.5} className="w-20" onCommit={(v) => setW({ ...w, days: v })} /></Field></div></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-line2 p-4"><div className="text-[13px] text-ink3">{T("Transferência bancária", "Bank wire", "银行电汇")}</div><div className="fig mt-1 text-[26px] font-bold text-hot">{money(wire, "USD")}</div><div className="mt-1 flex items-center gap-1.5 text-[13px] text-ink2"><Clock3 className="h-4 w-4" />{num(w.days, 1)} {T("dias · sem rastreio", "days · no tracking", "天 · 无法追踪")}</div></div>
        <div className="rounded-xl border border-brand bg-brand-soft p-4"><div className="text-[13px] text-ink2">NexaPay · USD → CNY</div><div className="fig mt-1 text-[26px] font-bold">{money(nx.cost, "USD")}</div><div className="mt-1 flex items-center gap-1.5 text-[13px] text-ink2"><Zap className="h-4 w-4" />{nx.time} · {T("status em cada etapa", "status at every step", "每步可见状态")}</div></div>
      </div>
      <FigNote>{T("NexaPay: tarifa fixa de " + money(q.fee, "USD") + " + spread de " + S.routes["USD-CNY"].spread + "% embutido na taxa travada.", "NexaPay: fixed fee of " + money(q.fee, "USD") + " + a " + S.routes["USD-CNY"].spread + "% spread inside the locked rate.", "NexaPay：固定费用 " + money(q.fee, "USD") + " + 锁定汇率内含 " + S.routes["USD-CNY"].spread + "% 点差。")}</FigNote>
    </Panel>
  );
}

/** The money route: four parties move the money; the console watches every station. */
export function MoneyRoute({ id = "s-parties", title, note, bare }: { id?: string; title?: string; note?: string; bare?: boolean } = {}) {
  const [step, setStep] = React.useState(0);
  const targets: [GoTo,string,string][] = [
    [{page:"buyer"},T("Abrir carteira","Open wallet","打开钱包"),T("A empresa conclui o KYB e inicia o aporte.","The company completes KYB and initiates funding.","企业完成 KYB 并发起入金。")],
    [{page:"console",mod:"funds",tab:"pix"},T("Ver Pix","Inspect Pix","查看 Pix"),T("A equipe confere o pagador e concilia a entrada em BRL.","Operations matches the payer and reconciles the BRL deposit.","运营核对付款人及雷亚尔入账。")],
    [{page:"console",mod:"fx"},T("Ver câmbio","Inspect FX","查看汇率"),T("A cotação define a conversão, o spread e as tarifas.","The quote sets the conversion, spread and fees.","报价确定兑换率、点差和手续费。")],
    [{page:"console",mod:"funds",tab:"bal"},T("Ver saldos","Check balances","查看余额"),T("O saldo em CNY cobre as ordens pendentes e a reserva de segurança?","Does the CNY balance cover pending orders and the safety buffer?","人民币余额能否覆盖待付订单和安全储备？")],
    [{page:"console",mod:"sup"},T("Ver fornecedores","Open suppliers","查看供应商"),T("Confira o Seller ID e a conta de destino antes do pagamento.","Check the Seller ID and destination account before payout.","付款前核对卖家编号与收款账户。")],
  ];
  const st: [React.ComponentType<{ className?: string }>, string, string][] = [
    [Building2, T("Comprador brasileiro", "Brazilian buyer", "巴西买方"), T("Aporta por Pix, converte e paga no app", "Funds by Pix, converts and pays in the app", "在应用内 Pix 入金、换汇、付款")],
    [Landmark, T("PSAV licenciado no Brasil", "Licensed Brazil PSAV", "巴西持牌 PSAV"), T("Aporte em BRL via Pix e câmbio", "BRL funding via Pix and FX", "Pix 入金 BRL 与换汇")],
    [Wallet, T("Conta nomeada em USD", "USD named account", "USD 实名账户"), T("Em nome da empresa compradora", "In the buyer company's name", "以买方公司名义开立")],
    [Globe2, T("Parceiro na China", "China payout partner", "中国付款合作方"), T("Repasse licenciado em CNY dentro da China", "Licensed CNY payout inside China", "中国境内持牌 CNY 付款")],
    [Store, T("Vendedor chinês", "Chinese seller", "中国卖方"), T("Recebe e acompanha pelo Seller ID", "Gets paid, tracks by Seller ID", "凭 Seller ID 收款与跟踪")],
  ];
  return (
    <section id={id}>
      {bare ? <MoreHead listen="o-who" label={T("Quem participa", "Who is involved", "参与方")} note={note} /> : <SecHead listen={id === "s-who" ? "o-who" : "c-how"} title={title || T("Como funciona", "How it works", "运作方式")} note={note || T("Selecione uma etapa para ver o controle e abrir o módulo correspondente.", "Select a step to inspect its controls and open the corresponding module.", "选择一个步骤，查看控制措施并打开相应模块。")} />}
      <Panel className="overflow-hidden">
        <div className="flex items-center gap-3 rounded-xl bg-ink px-4 py-3 text-bg">
          <MonitorCog className="h-5 w-5 flex-none text-brand" />
          <div className="min-w-0"><div className="font-display text-[15px] font-bold">{T("Console de operações NexaPay", "NexaPay operations console", "NexaPay 运营控制台")}</div><div className="text-[12.5px] opacity-75">{T("Revisa, monitora e concilia todas as partes", "Reviews, monitors and reconciles every party", "审核、监控并对账所有参与方")}</div></div>
        </div>
        <div className="mt-1 hidden grid-cols-5 md:grid" aria-hidden="true">{st.map((_, i) => <span key={i} className="mx-auto h-6 border-l-2 border-dashed border-ink3" />)}</div>
        <div className="relative mt-4 md:mt-0">
          <div className="absolute bottom-6 left-[19px] top-6 w-[3px] rounded bg-ok-soft md:bottom-auto md:left-[10%] md:right-[10%] md:top-[19px] md:h-[3px] md:w-auto" aria-hidden="true"><span className="route-token absolute h-3 w-3 rounded-full bg-ok-fill ring-4 ring-ok-soft" /></div>
          <ol className="relative grid gap-5 md:grid-cols-5 md:gap-3">
            {st.map(([Ic, t, s], i) => (
              <li key={i}><button type="button" className="nx-route" aria-pressed={step===i} onClick={()=>setStep(i)}>
                <span className={cn("grid h-10 w-10 flex-none place-items-center rounded-full border-[3px] bg-panel", i === 0 || i === 4 ? "border-ink" : "border-ok-fill")}><Ic className="h-[18px] w-[18px]" /></span>
                <span className="min-w-0 pt-1 md:pt-0"><span className="block text-[14px] font-semibold leading-snug">{t}</span><span className="block text-[12.5px] leading-snug text-ink2">{s}</span>{i < 4 && <ArrowDown className="mt-1 h-4 w-4 text-ok md:hidden" />}</span>
              </button></li>))}
          </ol>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sunk p-3 text-[13px]">
          <span aria-live="polite"><b>{step+1}/5 · {st[step][1]}</b><br/>{targets[step][2]}</span>
          <button type="button" className="nx-pill" onClick={()=>go(targets[step][0])}>{targets[step][1]} <ArrowRight size={14}/></button>
        </div>
        <p className="mt-5 max-w-[80ch] text-[13.5px] leading-relaxed text-ink2">{T("Custódia, câmbio e pagamento são executados por instituições parceiras licenciadas; a NexaPay dá a experiência, as regras e a supervisão.", "Custody, conversion and payment are executed by licensed partner institutions; NexaPay provides the experience, the rules and the oversight.", "托管、换汇和付款由持牌合作机构执行；NexaPay 提供体验、规则和监督。")}<ArrowRight className="ml-1 inline h-4 w-4" /></p>
        <style>{`.route-token{top:-4.5px;left:0;animation:rt 7s cubic-bezier(.45,0,.55,1) infinite}@keyframes rt{0%{left:0}100%{left:calc(100% - 12px)}}@media(max-width:767px){.route-token{left:-4.5px;top:0;animation-name:rtv}@keyframes rtv{0%{top:0}100%{top:calc(100% - 12px)}}}`}</style>
      </Panel>
    </section>
  );
}
