import React from "react";
import { ArrowRight, Download, FileText, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, clockS, isoDay, money, num, when, dueTxt } from "@/lib/i18n";
import { PDOC_L, STAGES, type Payment, type PDocK } from "@/lib/data";
import { can, go, setSel, setTab, useApp } from "@/lib/store";
import { PST, chanTxt, countryTxt, custName, payBy, payeeName, partnerTxt, partnerOf, pstTxt, supBy } from "@/lib/domain";
import { deliver, paymentsCSV, receiptHTML } from "@/lib/files";
import * as A from "@/lib/actions";
import { Btn, Chip, Empty, Input, Msg, Pills, Rows, Select, Table } from "../ui";
import { Detail, Split, pickAndShow, rowKey } from "./shared";

export const payChip = (p: Payment) => <Chip tone={PST[p.status][0]}>{pstTxt(p.status)}</Chip>;

/** Five-step timeline with references and second-level times, as in the payment detail. */
export function Timeline({ p }: { p: Payment }) {
  const refs = [p.refs.quo + (p.ccy !== p.src ? " · 1 " + p.src + " = " + num(p.rate, 4) + " " + p.ccy : ""), p.by ? T("por ", "by ", "") + p.by : "", (p.refs.led || "") + " · " + money(p.debit, p.src), p.refs.ptn ? partnerTxt(partnerOf(p)) + " · " + p.refs.ptn : "", T("recibo recebido", "receipt received", "已收到回单")];
  const bad = ["failed", "timeout", "refunded", "cancelled"].indexOf(p.status) >= 0, hold = p.status === "review" || p.status === "docs";
  return (
    <ol className="my-2">
      {STAGES.map((s, i) => {
        const done = p.stage >= i && !!p.t[i], now = i === p.stage + 1 && !bad, stop = (bad || hold) && i === p.stage + 1;
        return (
          <li key={i} className="relative flex gap-3 pb-3 last:pb-0">
            {i < STAGES.length - 1 && <span className={cn("absolute left-[5px] top-4 h-[calc(100%-12px)] w-[1.5px]", p.stage > i ? "bg-ok-fill" : "bg-line2")} />}
            <span className={cn("tl-dot relative mt-1 flex-none", stop ? (bad ? "border-hot-fill bg-hot-fill" : "border-warn-fill bg-warn-fill") : done ? "border-ok-fill bg-ok-fill" : now && p.status === "processing" ? "border-info-fill ring-4 ring-info-soft" : "")} />
            <div className="min-w-0 flex-1 text-[13px] leading-snug">
              <div className="flex flex-wrap justify-between gap-x-3"><span className={cn("font-medium", done ? "text-ink" : "text-ink3")}>{TA(s)}</span><span className="num text-[12px] text-ink3">{done ? clockS(p.t[i]) : stop ? pstTxt(p.status) : "—"}</span></div>
              {done && refs[i] && <div className="mono text-[11.5px] text-ink3">{refs[i]}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function DocsList({ p, upload }: { p: Payment; upload?: (k: PDocK) => void }) {
  return (
    <ul className="divide-y divide-line rounded-xl border border-line">
      {p.docs.map((d) => (
        <li key={d.k} className="flex items-center justify-between gap-2 px-3 py-2 text-[13px]">
          <span className="flex items-center gap-2"><FileText className="h-4 w-4 text-ink3" />{TA(PDOC_L[d.k])}{d.ref && <span className="mono text-ink3">{d.ref}</span>}</span>
          {d.st === "ok" ? <Chip tone="ok">{T("enviado", "uploaded", "已上传")}</Chip> : d.st === "optional" ? <Chip tone="mute">{T("opcional", "optional", "可选")}</Chip> : upload ? <Btn sm v="primary" onClick={() => upload(d.k)}>{T("Enviar", "Upload", "上传")}</Btn> : <Chip tone="warn">{T("pendente", "pending", "待上传")}</Chip>}
        </li>))}
    </ul>
  );
}

export default function ModPay() {
  const { S, UI } = useApp();
  const f = UI.tab.pay || "all", [q, setQ] = React.useState(""), [ch, setCh] = React.useState("all"), [cc, setCc] = React.useState("all");
  const grp = (p: Payment) => (p.status === "processing" ? "processing" : p.status === "review" || p.status === "docs" ? "action" : p.status === "completed" ? "completed" : "failed");
  const normalize = (v:string)=>v.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[‑–]/g,"-").toLowerCase();
  const base = S.payments.slice().sort((a, b) => b.at - a.at).filter((p) => (ch === "all" || p.chan === ch) && (cc === "all" || p.ccy === cc) && (!q.trim() || normalize(p.id + " " + custName(p.cust) + " " + payeeName(p) + " " + p.order).includes(normalize(q))));
  const list = base.filter((p) => f === "all" || grp(p) === f), cnt = (g: string) => base.filter((p) => grp(p) === g).length;
  const s0 = payBy(UI.sel.pay), sel = s0 && list.indexOf(s0) >= 0 ? s0 : list[0];
  return <>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <Pills value={f} onChange={(v) => setTab("pay", v)} items={[["all", T("Todos", "All", "全部"), base.length], ["processing", T("Em processamento", "Processing", "处理中"), cnt("processing")], ["action", T("Pede ação", "Needs action", "需处理"), cnt("action")], ["completed", T("Concluídos", "Completed", "已完成"), cnt("completed")], ["failed", T("Falhas", "Failed", "失败"), cnt("failed")]]} />
      {(q || f!=="all" || cc!=="all" || ch!=="all") && <Btn sm onClick={()=>{setQ("");setCh("all");setCc("all");setTab("pay","all");}}>{T("Limpar filtros","Clear filters","清除筛选")}</Btn>}
      <Btn sm disabled={!list.length} onClick={() => deliver("nexapay-payments.csv", paymentsCSV(list), "text/csv")}><Download className="h-3.5 w-3.5" />{T("Exportar CSV", "Export CSV", "导出 CSV")}</Btn>
    </div>
    <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <label className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink3" /><Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T("Referência, empresa, pedido", "Reference, business, order", "编号、企业、订单")} aria-label={T("Buscar pagamentos", "Search payments", "搜索付款")} /></label>
      <Select value={ch} onChange={(e) => setCh(e.target.value)} aria-label={T("Canal", "Channel", "通道")}><option value="all">{T("Todos os canais", "All channels", "全部通道")}</option><option value="cny">{T("Parceiro na China", "China partner", "中国合作方")}</option><option value="usd">{T("Conta nomeada em USD", "USD named account", "USD 实名账户")}</option><option value="pix">Pix · {T("Brasil", "Brazil", "巴西")}</option><option value="ars">CBU/CVU · {T("Argentina", "Argentina", "阿根廷")}</option></Select>
      <Select value={cc} onChange={(e) => setCc(e.target.value)} aria-label={T("Moeda", "Currency", "币种")}><option value="all">{T("Todas as moedas", "All currencies", "全部币种")}</option>{["CNY", "USD", "BRL", "ARS"].map((c) => <option key={c}>{c}</option>)}</Select>
    </div>
    <Split wide>
      <Table><thead><tr><th>{T("Referência", "Reference", "编号")}</th><th>{T("Pagador → favorecido", "Payer → payee", "付款方 → 收款方")}</th><th className="r">{T("Valor", "Amount", "金额")}</th><th className="hidden sm:table-cell">{T("Status", "Status", "状态")}</th><th className="hidden md:table-cell r">{T("Hora", "Time", "时间")}</th></tr></thead>
        <tbody>{list.length ? list.map((p) => { const g = () => pickAndShow(() => setSel("pay", p.id), "pay-detail"); return (
          <tr key={p.id} className={cn("click", sel?.id === p.id && "sel")} tabIndex={0} onClick={g} onKeyDown={rowKey(g)}>
            <td className="whitespace-nowrap"><b className="mono text-[12px]">{p.id}</b>{p.mine && <span className="ml-1 rounded bg-brand-soft px-1 text-[10.5px] font-medium">app</span>}</td>
            <td className="min-w-[180px]">{custName(p.cust)}<small>→ {payeeName(p)}</small><small>{chanTxt(p)} · {countryTxt(p)}</small></td>
            <td className="r whitespace-nowrap">{money(p.amt, p.ccy)}<span className="mt-1 block sm:hidden">{payChip(p)}</span></td>
            <td className="hidden sm:table-cell">{payChip(p)}</td>
            <td className="r hidden text-ink2 md:table-cell">{when(p.t[Math.max(0, p.stage)] || p.at)}</td>
          </tr>); }) : <tr><td colSpan={5}><Empty>{T("Nenhum pagamento neste filtro.", "No payments in this filter.", "该筛选下没有付款。")}</Empty></td></tr>}</tbody></Table>
      {sel && <PayDetail p={sel} />}
    </Split>
  </>;
}

function PayDetail({ p }: { p: Payment }) {
  useApp();
  const dis = !can("pay"), [miss, setMiss] = React.useState<PDocK>("pack"), s = supBy(p.to), exc = ["failed", "timeout"].indexOf(p.status) >= 0;
  return (
    <Detail id="pay-detail">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><div className="mono text-[12.5px] text-ink3">{p.id}</div><h3 className="fig text-[22px] font-bold leading-tight">{money(p.amt, p.ccy)}</h3><div className="text-[13px] text-ink2">{custName(p.cust)} → {payeeName(p)}{s?.zh && <span lang="zh-CN" className="text-ink3"> · {s.zh}</span>}</div></div>{payChip(p)}</div>
      {p.why && <Msg tone={exc ? "bad" : "warn"} className="mt-3">{TA(p.why)}</Msg>}
      {p.status === "docs" && p.due && <Msg tone="warn" className="mt-3">{T("Documentos pendentes · ", "Documents pending · ", "文件待补 · ") + dueTxt(p.due) + T(". Sem eles, o pagamento é cancelado e o valor volta à conta em USD.", ". Without them, the payment is cancelled and the money returns to the USD account.", "。逾期未补，付款将取消，资金退回 USD 账户。")}</Msg>}
      <div className="mt-3"><Timeline p={p} /></div>
      <div className="mt-3 rounded-xl bg-sunk p-3">
        <Rows rows={[
          [T("Principal", "Principal", "本金"), money(p.prin, p.src)], [T("Tarifa", "Fee", "手续费"), money(p.fee, p.src)], [<b>{T("Débito total", "Total debit", "扣款总额")}</b>, <b>{money(p.debit, p.src)}</b>],
          ...(p.ccy !== p.src ? [[T("Taxa travada", "Locked rate", "锁定汇率"), "1 " + p.src + " = " + num(p.rate, 4) + " " + p.ccy], [T("Favorecido recebe", "Payee receives", "收款方收到"), money(p.amt, p.ccy)], [T("Taxa de custo do canal", "Channel cost rate", "通道成本汇率"), num(p.mid, 4)], [T("Margem de câmbio realizada", "Realised FX margin", "已实现汇差"), money(p.margin, "USD")]] as [string, string][] : []),
          [T("Pedido", "Order", "订单"), <span className="mono">{p.order}</span>], [T("Canal", "Channel", "通道"), chanTxt(p) + " · " + countryTxt(p)],
        ]} />
      </div>
      {p.docs.length > 0 && <div className="mt-3"><div className="mb-1.5 text-[12.5px] font-medium text-ink3">{T("Documentos", "Documents", "文件")}</div><DocsList p={p} /></div>}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
        {p.status === "processing" && <Btn v="primary" disabled={dis} onClick={() => A.payAdvance(p.id)}>{p.stage === 2 ? T("Simular aceite do parceiro", "Simulate partner acceptance", "模拟合作方受理") : T("Simular crédito ao favorecido", "Simulate payee credit", "模拟收款方入账")}<ArrowRight className="h-4 w-4" /></Btn>}
        {p.status === "processing" && <Btn disabled={dis} onClick={() => A.paySet(p.id, "review")}>{T("Enviar para revisão", "Send to review", "转入审核")}</Btn>}
        {p.status === "review" && <Btn v="primary" disabled={dis} onClick={() => A.paySet(p.id, "clear")}>{T("Concluir revisão e liberar", "Clear review and release", "审核通过并放行")}</Btn>}
        {(p.status === "review" || p.status === "processing") && p.stage < 3 && <span className="flex items-center gap-1.5"><Select className="h-8 w-auto text-[13px]" value={miss} onChange={(e) => setMiss(e.target.value as PDocK)} disabled={dis} aria-label={T("Documento", "Document", "文件")}>{(["inv", "pack", "contract"] as PDocK[]).map((k) => <option key={k} value={k}>{TA(PDOC_L[k])}</option>)}</Select><Btn sm disabled={dis} onClick={() => A.paySet(p.id, "docs", miss)}>{T("Pedir documento", "Request document", "要求补件")}</Btn></span>}
        {exc && <Btn onClick={() => go({ page: "console", mod: "exc" })}>{T("Abrir em Exceções", "Open in Exceptions", "在异常处理中打开")}<ArrowRight className="h-4 w-4" /></Btn>}
        {p.status === "completed" && <Btn onClick={() => deliver("receipt-" + p.id + ".html", receiptHTML(p), "text/html")}><Download className="h-4 w-4" />{T("Baixar recibo", "Download receipt", "下载回单")}</Btn>}
        <Btn v="ghost" onClick={() => go({ page: "console", mod: "funds", tab: "recon" })}>{T("Ver conciliação", "View reconciliation", "查看对账")}</Btn>
      </div>
      <p className="mt-3 text-[12px] text-ink3">{T("Criado ", "Created ", "创建于 ") + isoDay(p.at) + " " + clockS(p.at) + (p.by ? " · " + T("confirmado por ", "confirmed by ", "确认人 ") + p.by : "") + " · " + T("Custódia, câmbio e pagamento por instituições parceiras licenciadas.", "Custody, conversion and payment by licensed partner institutions.", "托管、换汇和付款由持牌合作机构执行。")}</p>
    </Detail>
  );
}
