import { Download } from "lucide-react";
import { T, TA, esc, fmtMonth, isoDay, money, moneyShort, num } from "@/lib/i18n";
import { ROUTE_L } from "@/lib/data";
import { app, can, useApp } from "@/lib/store";
import * as A from "@/lib/actions";
import { POOL_PREV, custName, custProfit, poolMtd, prevMonth } from "@/lib/domain";
import { deliver, htmlDoc } from "@/lib/files";
import { Btn, Chip, Field, NumIn, Panel, Rows, Table } from "../ui";
import { HBars, Waterfall } from "../charts";
import { NoteTxt, SubH } from "./shared";

const sum = (a: { fee: number; fx: number; cost: number }[]) => a.reduce((s, r) => ({ fee: s.fee + r.fee, fx: s.fx + r.fx, cost: s.cost + r.cost }), { fee: 0, fx: 0, cost: 0 });

export default function ModPool() {
  const { S } = useApp();
  const pm = prevMonth(), d = new Date(pm), y = d.getFullYear(), mo = String(d.getMonth() + 1).padStart(2, "0"), last = new Date(y, d.getMonth() + 1, 0).getDate();
  const setl = new Date(); setl.setDate(5); const settled = new Date().getDate() >= 5, stmt = "STMT-" + y + "-" + mo + ".pdf";
  const tot = sum(POOL_PREV), pool = tot.fee + tot.fx - tot.cost;
  const mtd = poolMtd(), mRows = Object.keys(mtd).map((k) => ({ route: k, ...mtd[k] })), mt = sum(mRows), mPool = mt.fee + mt.fx - mt.cost;
  const statement = () => deliver(stmt.replace(".pdf", ".html"), htmlDoc(stmt, "<h1><span class='n'>N</span>NexaPay · " + esc(T("Extrato do pool de receita", "Revenue pool statement", "分润池对账单")) + "</h1><p class='muted'>" + y + "-" + mo + "-01 – " + y + "-" + mo + "-" + last + " · " + esc(settled ? T("liquidado em ", "settled on ", "结算日 ") + isoDay(setl.getTime()) : T("a liquidar", "to be settled", "待结算")) + " <span class='demo'>demo</span></p><table><tr><th>" + esc(T("Rota", "Route", "线路")) + "</th><th class='r'>#</th><th class='r'>" + esc(T("Tarifas", "Fees", "费用")) + "</th><th class='r'>FX</th><th class='r'>" + esc(T("Custos", "Costs", "成本")) + "</th><th class='r'>" + esc(T("Contribuição", "Contribution", "贡献")) + "</th></tr>" + POOL_PREV.map((r) => "<tr><td>" + esc(TA(ROUTE_L[r.route].l)) + "</td><td class='r'>" + r.n + "</td><td class='r'>" + money(r.fee, "USD") + "</td><td class='r'>" + money(r.fx, "USD") + "</td><td class='r'>" + money(r.cost, "USD") + "</td><td class='r'>" + money(r.fee + r.fx - r.cost, "USD") + "</td></tr>").join("") + "<tr class='tot'><td>Pool</td><td></td><td class='r'>" + money(tot.fee, "USD") + "</td><td class='r'>" + money(tot.fx, "USD") + "</td><td class='r'>" + money(tot.cost, "USD") + "</td><td class='r'>" + money(pool, "USD") + "</td></tr></table><p class='muted'>" + esc(T("Distribuição conforme o acordo de cooperação entre os parceiros. O principal dos clientes nunca entra no pool.", "Allocation follows the cooperation agreement between the partners. Customer principal never enters the pool.", "按合作方合作协议分配。客户本金不计入分润池。")) + "</p>"), "text/html");
  return <>
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div><div className="text-[13px] text-ink3">{T("Mês liquidado", "Settled month", "已结算月份")}</div><div className="fig text-[20px] font-bold">{fmtMonth(pm)} <Chip tone={settled ? "ok" : "warn"} className="ml-1 align-middle">{settled ? T("liquidado", "settled", "已结算") : T("a liquidar", "to settle", "待结算")}</Chip></div></div>
      <Btn onClick={statement}><Download className="h-4 w-4" />{T("Exportar extrato", "Export statement", "导出对账单")}</Btn>
    </div>
    <div className="grid grid-cols-2 items-stretch gap-2 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
      {([[T("Tarifas cobradas", "Fees collected", "已收费用"), tot.fee, ""], ["+"], [T("Margem de câmbio realizada", "Realised FX margin", "已实现汇差"), tot.fx, ""], ["−"], [T("Custos diretos acordados", "Agreed direct costs", "约定直接成本"), tot.cost, "hot"], ["="], [T("Pool de receita", "Revenue pool", "分润池"), pool, "brand"]] as [string, number?, string?][]).map((x, i) => x.length === 1
        ? <span key={i} className="hidden place-items-center text-[22px] font-bold text-ink3 lg:grid">{x[0]}</span>
        : <div key={i} className={"rounded-[14px] border p-4 " + (x[2] === "brand" ? "border-brand bg-brand-soft" : "border-line bg-panel")}><div className="text-[13px] text-ink2">{x[0]}</div><div className={"fig mt-0.5 text-[clamp(18px,2vw,24px)] font-bold " + (x[2] === "hot" ? "text-hot" : "")}>{money(x[1]!, "USD")}</div></div>)}
    </div>
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <Panel>
        <h3 className="text-[16px] font-bold">{T("Liquidação", "Settlement", "结算")}</h3>
        <Rows className="mt-2" rows={[[T("Período", "Period", "结算期"), <span className="mono">{y}-{mo}-01 – {y}-{mo}-{last}</span>], [T("Status", "Status", "状态"), settled ? T("Liquidado", "Settled", "已结算") : T("A liquidar", "To settle", "待结算")], [T("Data de liquidação", "Settlement date", "结算日"), <span className="mono">{isoDay(setl.getTime())}</span>], [T("Extrato", "Statement", "对账单"), <button type="button" onClick={statement} className="mono text-info underline-offset-2 hover:underline">{stmt}</button>]]} />
        <NoteTxt>{T("Distribuição e proporções seguem o acordo de cooperação. O principal dos clientes nunca entra.", "Allocation method and ratio follow the cooperation agreement. Customer principal is never included.", "分配方式与比例按合作协议执行。客户本金永不计入。")}</NoteTxt>
      </Panel>
      <Panel><h3 className="mb-2 text-[16px] font-bold">{T("Da receita ao pool", "From revenue to pool", "从收入到分润池")}</h3>
        <Waterfall aria="revenue pool waterfall" fmt={(v) => moneyShort(v, "USD")} steps={[{ l: T("Tarifas", "Fees", "费用"), v: tot.fee, kind: "add" }, { l: T("Câmbio", "FX", "汇差"), v: tot.fx, kind: "add" }, { l: T("Custos", "Costs", "成本"), v: tot.cost, kind: "sub" }, { l: "Pool", v: pool, kind: "total" }]} /></Panel>
    </div>
    <SubH>{T("Contribuição por rota", "Contribution by route", "按线路贡献")}</SubH>
    <Table><thead><tr><th>{T("Rota", "Route", "线路")}</th><th className="r">{T("Qtd.", "Count", "笔数")}</th><th className="r">{T("Tarifas", "Fees", "费用")}</th><th className="r">{T("Câmbio", "FX margin", "汇差")}</th><th className="r">{T("Custo direto", "Direct cost", "直接成本")}</th><th className="r">{T("Contribuição", "Contribution", "贡献")}</th></tr></thead>
      <tbody>{POOL_PREV.map((r) => <tr key={r.route}><td><b>{TA(ROUTE_L[r.route].l)}</b></td><td className="r">{num(r.n)}</td><td className="r">{money(r.fee, "USD")}</td><td className="r">{money(r.fx, "USD")}</td><td className="r">{money(r.cost, "USD")}</td><td className="r"><b>{money(r.fee + r.fx - r.cost, "USD")}</b></td></tr>)}</tbody></Table>
    <div className="mt-4 max-w-[640px]"><HBars rows={POOL_PREV.map((r) => ({ l: TA(ROUTE_L[r.route].l), v: r.fee + r.fx - r.cost, txt: num(((r.fee + r.fx - r.cost) / pool) * 100, 0) + "%", color: r.route === "USD-CNY" ? "var(--brand)" : "var(--s1)" }))} max={Math.max(...POOL_PREV.map((r) => r.fee + r.fx - r.cost))} /></div>
    <SubH right={T("Atualiza com cada pagamento concluído e cada aporte convertido", "Updates with every completed payment and converted funding", "随每笔完成付款和换汇入金更新")}>{T("Mês corrente, até agora", "Current month to date", "本月至今")}</SubH>
    <Table><thead><tr><th>{T("Rota", "Route", "线路")}</th><th className="r">{T("Qtd.", "Count", "笔数")}</th><th className="r">{T("Tarifas", "Fees", "费用")}</th><th className="r">{T("Câmbio", "FX margin", "汇差")}</th><th className="r">{T("Custo direto", "Direct cost", "直接成本")}</th><th className="r">{T("Contribuição", "Contribution", "贡献")}</th></tr></thead>
      <tbody>{mRows.map((r) => <tr key={r.route}><td><b>{TA(ROUTE_L[r.route as keyof typeof ROUTE_L].l)}</b></td><td className="r">{r.n}</td><td className="r">{money(r.fee, "USD")}</td><td className="r">{money(r.fx, "USD")}</td><td className="r">{money(r.cost, "USD")}</td><td className="r">{money(r.fee + r.fx - r.cost, "USD")}</td></tr>)}
        <tr><td><b>Pool</b></td><td /><td className="r"><b>{money(mt.fee, "USD")}</b></td><td className="r"><b>{money(mt.fx, "USD")}</b></td><td className="r"><b>{money(mt.cost, "USD")}</b></td><td className="r"><b>{money(mPool, "USD")}</b></td></tr></tbody></Table>
    <div className="mt-4 rounded-xl border border-dashed border-line2 p-4 text-[13.5px] leading-relaxed text-ink2"><b className="text-ink">{T("Fora do pool: o principal dos clientes. ", "Outside the pool: customer principal. ", "不计入分润池：客户本金。")}</b>{T("Só entram tarifas, margem de câmbio realizada e custos diretos acordados; parte ilustrativa da NexaPay: " + S.share + "%.", "Only fees, realised FX margin and agreed direct costs count; NexaPay's illustrative share: " + S.share + "%.", "仅计入费用、已实现汇差和约定直接成本；NexaPay 示意份额：" + S.share + "%。")}</div>
    <SubH right={T("Parâmetro ilustrativo: o vídeo não informa a parte de cada lado", "Illustrative parameter: the video does not state each side's share", "示意参数：视频未说明各方份额")}>{T("Divisão do pool", "Pool split", "分润池划分")}</SubH>
    <div className="grid items-end gap-3 sm:grid-cols-[auto_1fr_1fr]">
      <Field label={T("Parte da NexaPay %", "NexaPay share %", "NexaPay 份额 %")}><NumIn value={S.share} min={0} max={100} step={5} disabled={!can("fx")} className="w-24" onCommit={(x) => A.setParam("fx", () => { app.S.share = x; }, ["Parte da NexaPay no pool: " + x + "%", "NexaPay pool share: " + x + "%", "NexaPay 分润份额：" + x + "%"], "share")} /></Field>
      {([[T("NexaPay · mês liquidado", "NexaPay · settled month", "NexaPay · 已结算月份"), (pool * S.share) / 100, (mPool * S.share) / 100, "var(--s1)"], [T("Parceiro · mês liquidado", "Partner · settled month", "合作方 · 已结算月份"), (pool * (100 - S.share)) / 100, (mPool * (100 - S.share)) / 100, "var(--s2)"]] as const).map(([l, v, m, c]) => (
        <div key={l} className="relative overflow-hidden rounded-xl border border-line p-3.5 pt-4"><span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: c }} /><div className="text-[12.5px] text-ink3">{l}</div><b className="fig text-[19px]">{money(v, "USD")}</b><div className="text-[12px] text-ink2">{T("mês corrente até agora: ", "current month so far: ", "本月至今：") + money(m, "USD")}</div></div>))}
    </div>
    <SubH right={T("Receita = tarifas + margem de câmbio · ROI = (receita − custo direto) ÷ custo direto", "Revenue = fees + FX margin · ROI = (revenue − direct cost) ÷ direct cost", "收入 = 费用 + 汇率差价 · ROI =（收入 − 直接成本）÷ 直接成本")}>{T("Retorno por cliente", "Return by customer", "按客户回报")}</SubH>
    <Table><thead><tr><th>#</th><th>{T("Cliente", "Customer", "客户")}</th><th className="r">{T("Operações", "Trades", "笔数")}</th><th className="r hidden md:table-cell">{T("Volume pago", "Volume paid", "付款量")}</th><th className="r">{T("Receita", "Revenue", "收入")}</th><th className="r hidden lg:table-cell">{T("Custo direto", "Direct cost", "直接成本")}</th><th className="r">{T("Líquido", "Net", "净额")}</th><th className="r">ROI</th><th className="r hidden xl:table-cell">{T("Rendimento", "Yield", "收益率")}</th></tr></thead>
      <tbody>{custProfit().map((r, i) => <tr key={r.cust}><td className="fig">{i + 1}</td><td><b>{custName(r.cust)}</b></td><td className="r">{r.n}</td><td className="r hidden md:table-cell">{money(r.vol, "USD")}</td><td className="r">{money(r.rev, "USD")}</td><td className="r hidden lg:table-cell">{money(r.cost, "USD")}</td><td className="r"><b>{money(r.net, "USD")}</b></td><td className="r"><Chip tone={r.roi >= 200 ? "ok" : r.roi >= 50 ? "info" : "warn"} icon={false}>{num(r.roi, 0)}%</Chip></td><td className="r hidden xl:table-cell">{num(r.bps, 1)} bps</td></tr>)}</tbody></Table>
    <NoteTxt>{T("Com base nos registros de receita liquidados (pagamentos concluídos e Pix convertidos). Custo direto por operação vem da tabela de rotas.", "Based on settled revenue records (completed payments and converted Pix). Direct cost per trade comes from the route table.", "基于已结算收入记录（已完成付款和已兑换的 Pix）。每笔直接成本取自路线表。")}</NoteTxt>
  </>;
}
