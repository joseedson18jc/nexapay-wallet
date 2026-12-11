import React from "react";
import { AlertTriangle, ArrowRight, Download, Search, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, clock, isoDay, isToday, money, num, when } from "@/lib/i18n";
import { PARTNER_L, type Diff, type Pix } from "@/lib/data";
import { app, can, go, setSel, setTab, useApp } from "@/lib/store";
import { cnProjection, custName, opName, overview, payBy, pixBy, pstTxt } from "@/lib/domain";
import { csv, deliver } from "@/lib/files";
import * as A from "@/lib/actions";
import { Btn, Chip, Empty, Field, Input, Msg, Notes, NumIn, Rows, Select, Table, Tabs } from "../ui";
import { Approvals, Detail, Mini, NoteTxt, Split, SubH, pickAndShow, rowKey } from "./shared";

const PXT: Record<Pix["status"], ["ok" | "warn" | "bad" | "mute", string, string, string]> = { matched: ["ok", "Casado", "Matched", "已匹配"], unmatched: ["bad", "Sem correspondência", "Unmatched", "未匹配"], mismatch: ["warn", "Valor divergente", "Amount mismatch", "金额差"], returned: ["mute", "Devolvido", "Returned", "已退回"] };
const DK: Record<Diff["kind"], [string, string, string]> = { missing: ["Ausente", "Missing", "缺失"], amount: ["Valor", "Amount", "金额差"], fee: ["Tarifa", "Fee", "费用"], timing: ["Data-valor", "Timing", "时点差"], unbooked: ["Não lançado", "Unbooked", "未入账"] };
const pName = (k: Diff["prov"]) => TA(PARTNER_L[k]);

export default function ModFunds() {
  const { UI } = useApp();
  const tab = UI.tab.funds || "pix";
  const { S } = app, un = S.pix.filter((x) => x.status === "unmatched").length, dfo = S.diffs.filter((d) => d.status !== "resolved" && d.kind !== "timing").length, xf = S.approvals.filter((a) => a.kind === "xfer" && a.st === "pending").length;
  return <>
    <Tabs value={tab} onChange={(v) => setTab("funds", v)} items={[["pix", T("Entradas Pix", "Pix inflows", "Pix 入金"), un], ["bal", T("Saldos nos parceiros", "Partner balances", "资金头寸"), xf], ["recon", T("Conciliação", "Reconciliation", "对账"), dfo]]} />
    {tab === "pix" ? <PixTab /> : tab === "bal" ? <BalTab /> : <ReconTab />}
  </>;
}

function PixTab() {
  const { S, UI } = useApp();
  const ov = overview(), list = S.pix.slice().sort((a, b) => b.at - a.at), x0 = pixBy(UI.sel.funds), sel = x0 || list.find((x) => x.status === "unmatched") || list[0];
  return <>
    <div className="mb-4 grid gap-3 sm:grid-cols-3">
      <Mini l={T("Entradas Pix hoje", "Pix inflows today", "今日 Pix 入金")} v={num(ov.pixN)} sub={money(ov.pixBrl, "BRL")} />
      <Mini l={T("Sem correspondência", "Unmatched", "未匹配")} v={S.pix.filter((x) => x.status === "unmatched").length} sub={T("devolver ou casar à mão", "return or match by hand", "退回或人工匹配")} tone={S.pix.some((x) => x.status === "unmatched") ? "hot" : undefined} />
      <Mini l={T("Valor divergente", "Amount mismatch", "金额差")} v={S.pix.filter((x) => x.status === "mismatch").length} sub={T("tratado em Exceções", "handled in Exceptions", "在异常处理中处理")} />
    </div>
    <Split>
      <Table><thead><tr><th>{T("Referência", "Reference", "编号")}</th><th>{T("Pagador", "Payer", "付款方")}</th><th className="r">{T("Valor", "Amount", "金额")}</th><th className="hidden sm:table-cell">{T("Status", "Status", "状态")}</th><th className="r hidden xl:table-cell">{T("Hora", "Time", "时间")}</th></tr></thead>
        <tbody>{list.map((x) => { const g = () => pickAndShow(() => setSel("funds", x.id), "pix-detail"); return (
          <tr key={x.id} className={cn("click", sel?.id === x.id && "sel")} tabIndex={0} onClick={g} onKeyDown={rowKey(g)}>
            <td><b className="mono text-[12.5px]">{x.id}</b>{x.mine && <span className="ml-1 rounded bg-brand-soft px-1 text-[10.5px] font-medium">app</span>}</td>
            <td className="min-w-[150px]">{x.payer}<small>{x.conv ? "BRL → " + x.conv : T("mantido em BRL", "kept in BRL", "保留 BRL")}</small></td>
            <td className="r">{money(x.brl, "BRL")}<span className="mt-1 block sm:hidden"><Chip tone={PXT[x.status][0]}>{T(PXT[x.status][1], PXT[x.status][2], PXT[x.status][3])}</Chip></span></td>
            <td className="hidden sm:table-cell"><Chip tone={PXT[x.status][0]}>{T(PXT[x.status][1], PXT[x.status][2], PXT[x.status][3])}</Chip></td>
            <td className="r hidden text-ink2 xl:table-cell">{when(x.at)}</td>
          </tr>); })}</tbody></Table>
      {sel && <PixDetail x={sel} />}
    </Split>
  </>;
}
function PixDetail({ x }: { x: Pix }) {
  const { S } = useApp();
  const [c, setC] = React.useState(S.custs[0].id), dis = !can("funds"), ex = S.exceptions.find((e) => e.ref === x.id);
  return (
    <Detail id="pix-detail">
      <div className="flex items-start justify-between gap-2"><div><div className="mono text-[12.5px] text-ink3">{x.id}</div><h3 className="fig text-[22px] font-bold">{money(x.brl, "BRL")}</h3></div><Chip tone={PXT[x.status][0]}>{T(PXT[x.status][1], PXT[x.status][2], PXT[x.status][3])}</Chip></div>
      <Rows className="mt-2" rows={[
        [T("Pagador", "Payer", "付款方"), x.payer], ["CNPJ", <span className="mono">{x.cnpj}</span>], [T("Cliente", "Customer", "客户"), x.cust ? custName(x.cust) : <span className="text-hot">{T("não identificado", "not identified", "未识别")}</span>],
        [T("Destino", "Destination", "去向"), x.conv ? T("convertido para ", "converted to ", "换成 ") + x.conv + (x.out ? " · " + money(x.out, x.conv) : "") : T("saldo em BRL", "BRL balance", "BRL 余额")],
        ...(x.exp ? [[T("Cotação esperava", "Quote expected", "报价应收"), money(x.exp, "BRL")]] as [string, string][] : []),
        [T("Recebido", "Received", "到账"), when(x.at)],
      ]} />
      {x.issue && x.status !== "matched" && x.status !== "returned" && <Msg tone="warn" className="mt-3">{TA(x.issue)}</Msg>}
      {x.status === "unmatched" && <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
        <Field label={T("Casar com o cliente", "Match to customer", "匹配到客户")} className="min-w-[180px] flex-1"><Select value={c} disabled={dis} onChange={(e) => setC(e.target.value)}>{S.custs.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</Select></Field>
        <Btn disabled={dis} onClick={() => A.pixMatch(x.id, c)}>{T("Casar à mão", "Manual match", "人工匹配")}</Btn>
        <Btn v="primary" disabled={dis} onClick={() => A.pixReturn(x.id)}><Undo2 className="h-4 w-4" />{T("Devolver à origem", "Return to origin", "退回原账户")}</Btn>
      </div>}
      {x.status === "mismatch" && ex && <div className="mt-4"><Btn onClick={() => go({ page: "console", mod: "exc", sel: ex.id, tab: "mismatch" })}>{T("Tratar em Exceções", "Handle in Exceptions", "在异常处理中处理")}<ArrowRight className="h-4 w-4" /></Btn></div>}
      {dis && x.status === "unmatched" && <NoteTxt>{T("Pode agir: operações de pagamento (Li Na, Wang Qiang).", "Can act: payment operations (Li Na, Wang Qiang).", "可操作：付款运营（Li Na、Wang Qiang）。")}</NoteTxt>}
    </Detail>
  );
}

function BalTab() {
  const { S } = useApp();
  const pj = cnProjection(), dis = !can("funds"), [f, setF] = React.useState({ from: "usd" as "br" | "usd", to: "cn" as "usd" | "cn", amt: 200000, why: "" });
  const cards: [string, string, number, React.ReactNode][] = [
    [pName("br"), "BRL", S.partners.br.brl, T("Dos clientes: ", "Client funds: ", "客户资金：") + money(S.partners.br.client, "BRL")],
    [pName("usd"), "USD", S.partners.usd.usd, T("Dos clientes: ", "Client funds: ", "客户资金：") + money(S.partners.usd.client, "USD")],
    [pName("cn"), "CNY", S.partners.cn.cny, T("Pré-financiamento · linha de segurança ", "Prefund · safety line ", "预存 · 安全线 ") + money(S.partners.cn.safety, "CNY")],
  ];
  return <>
    <div className="mb-1 text-[12.5px] text-ink3">{T("Atualizado às ", "Updated at ", "更新于 ") + clock(Date.now())}</div>
    <div className="grid gap-3 md:grid-cols-3">{cards.map(([l, c, v, sub], i) => <div key={i} className={cn("rounded-[14px] border p-4", i === 2 && pj.warn ? "border-warn-fill bg-warn-soft" : "border-line bg-panel")}><div className="text-[13px] text-ink2">{l} · {c}</div><div className="fig mt-0.5 text-[22px] font-bold">{money(v, c)}</div><div className="mt-0.5 text-[12.5px] text-ink3">{sub}</div></div>)}</div>
    {pj.warn ? <Msg tone="warn" className="mt-3 flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 flex-none" /><span>{T("Saldo CNY do parceiro na China deve cair abaixo da linha de segurança de " + money(S.partners.cn.safety, "CNY") + " por volta das " + clock(pj.at) + ". Transfira antes.", "The China partner's CNY prefund is projected to fall below the " + money(S.partners.cn.safety, "CNY") + " safety line around " + clock(pj.at) + ". Top up in advance.", "预计中国付款合作方 CNY 预存将于 " + clock(pj.at) + " 左右低于安全线 " + money(S.partners.cn.safety, "CNY") + "，请提前调拨。")}</span></Msg>
      : <Msg tone="ok" className="mt-3">{T("Pré-financiamento acima da linha de segurança nas próximas horas.", "Prefund stays above the safety line for the next hours.", "未来数小时预存高于安全线。")}</Msg>}
    <NoteTxt>{T("Projeção: saldo − repasses em CNY pendentes (" + money(pj.pend, "CNY") + ") − saída prevista de " + money(S.partners.cn.rate, "CNY") + " por hora.", "Projection: balance − pending CNY payouts (" + money(pj.pend, "CNY") + ") − forecast outflow of " + money(S.partners.cn.rate, "CNY") + " per hour.", "预测：余额 − 待付 CNY（" + money(pj.pend, "CNY") + "）− 每小时预计流出 " + money(S.partners.cn.rate, "CNY") + "。")}</NoteTxt>
    <SubH>{T("Pedidos de transferência", "Transfer requests", "调拨申请")}</SubH>
    <Table><thead><tr><th>{T("Número", "Number", "编号")}</th><th>{T("De", "From", "从")}</th><th>{T("Para", "To", "到")}</th><th className="r">{T("Valor", "Amount", "金额")}</th><th className="hidden sm:table-cell">{T("Pedido por", "Requested by", "申请人")}</th><th>{T("Status", "Status", "状态")}</th></tr></thead>
      <tbody>{S.xfers.map((x) => <tr key={x.id}><td><b className="mono text-[12.5px]">{x.id}</b></td><td>{pName(x.from)}</td><td>{pName(x.to)}</td><td className="r">{money(x.amt, "USD")}</td><td className="hidden sm:table-cell">{opName(x.by)}<small>{when(x.at)}</small></td><td>{x.st === "done" ? <Chip tone="ok">{T("concluída", "done", "已完成")}{x.ok ? " · " + opName(x.ok) : ""}</Chip> : x.st === "pending" ? <Chip tone="warn">{T("aguarda 2ª pessoa", "awaiting 2nd person", "待第二人批准")}</Chip> : <Chip tone="mute">{T("recusada", "rejected", "已驳回")}</Chip>}</td></tr>)}</tbody></Table>
    <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-line2 p-3">
      <Field label={T("De", "From", "从")}><Select value={f.from} disabled={dis} onChange={(e) => setF({ ...f, from: e.target.value as "br" | "usd" })}><option value="usd">{pName("usd")}</option><option value="br">{pName("br")}</option></Select></Field>
      <Field label={T("Para", "To", "到")}><Select value={f.to} disabled={dis} onChange={(e) => setF({ ...f, to: e.target.value as "usd" | "cn" })}><option value="cn">{pName("cn")}</option><option value="usd">{pName("usd")}</option></Select></Field>
      <Field label={T("Valor (USD)", "Amount (USD)", "金额（USD）")}><NumIn value={f.amt} min={1} step={10000} disabled={dis} className="w-36" onCommit={(v) => setF({ ...f, amt: v })} /></Field>
      <Field label={T("Motivo", "Reason", "原因")} className="min-w-[160px] flex-1"><Input value={f.why} disabled={dis} onChange={(e) => setF({ ...f, why: e.target.value })} /></Field>
      <Btn v="primary" disabled={dis || f.from === f.to} onClick={() => { A.xferNew(f.from, f.to, f.amt, f.why); setF({ ...f, why: "" }); }}>{T("Pedir transferência", "Request transfer", "申请调拨")}</Btn>
    </div>
    <Approvals kinds={["xfer"]} empty={T("Nenhuma transferência pendente.", "No transfer pending.", "没有待批准的调拨。")} />
  </>;
}

function ReconTab() {
  const { S, UI } = useApp();
  const open = S.diffs.filter((d) => d.status !== "resolved"), provs = new Set(open.map((d) => d.prov)).size, usd = open.filter((d) => d.ccy === "USD" && d.kind !== "timing").reduce((a, d) => a + Math.abs((d.led || 0) - (d.stm || 0)), 0);
  const d0 = S.diffs.find((d) => d.id === UI.sel.recon), sel = d0 || open[0] || S.diffs[0], b = S.base.recon;
  const fmtN = (v: number | null, c: string) => (v == null ? "—" : money(v, c));
  const exp = () => deliver("nexapay-differences-" + isoDay(b.day) + ".csv", csv([["provider", "reference", "currency", "ledger", "statement", "kind", "status"], ...S.diffs.map((d) => [pName(d.prov), d.ref, d.ccy, d.led ?? "", d.stm ?? "", d.kind, d.status])]), "text/csv");
  return <>
    <div className="mb-3 flex flex-wrap items-end justify-between gap-3"><div><div className="text-[13px] text-ink3">{T("Fechamento do dia", "Day-end close", "日终对账")}</div><div className="fig text-[20px] font-bold">{isoDay(b.day)}</div></div><div className="flex gap-2"><Btn sm disabled={!can("funds")} onClick={A.runRecon}>{T("Executar conciliação de hoje", "Run today's reconciliation", "执行今日对账")}</Btn><Btn sm onClick={exp}><Download className="h-3.5 w-3.5" />{T("Exportar diferenças", "Export differences", "导出差异")}</Btn></div></div>
    <div className="mb-4 grid gap-3 sm:grid-cols-3">
      <Mini l={T("Casados", "Matched", "已匹配")} v={num(b.matched + S.diffs.filter((d) => d.status === "resolved").length)} sub={num(b.rate, 1) + "%"} />
      <Mini l={T("Diferenças", "Differences", "差异")} v={open.length} sub={T(provs + " provedores", provs + " providers", "涉及 " + provs + " 个提供方")} tone={open.length ? "hot" : undefined} />
      <Mini l={T("Diferença não tratada (USD)", "Unprocessed difference (USD)", "未处理差异金额（USD）")} v={money(usd, "USD")} sub={T("outras moedas na tabela", "other currencies in the table", "其他币种见下表")} />
    </div>
    <Split wide>
      <Table><thead><tr><th>{T("Provedor", "Provider", "提供方")}</th><th>{T("Referência", "Reference", "编号")}</th><th className="r">{T("Razão", "Ledger", "账本")}</th><th className="r">{T("Extrato", "Statement", "对账单")}</th><th>{T("Status", "Status", "状态")}</th></tr></thead>
        <tbody>{S.diffs.map((d) => { const g = () => pickAndShow(() => setSel("recon", d.id), "diff-detail"); return (
          <tr key={d.id} className={cn("click", sel?.id === d.id && "sel")} tabIndex={0} onClick={g} onKeyDown={rowKey(g)}>
            <td className="min-w-[120px]">{pName(d.prov)}</td><td><b className="mono text-[12.5px]">{d.ref}</b></td><td className="r">{fmtN(d.led, d.ccy)}</td><td className="r">{fmtN(d.stm, d.ccy)}</td>
            <td>{d.status === "resolved" ? <Chip tone="ok">{T("resolvida", "resolved", "已解决")}</Chip> : <Chip tone={d.kind === "timing" ? "mute" : d.kind === "missing" ? "bad" : "warn"}>{TA(DK[d.kind])}{d.status === "queried" ? " · " + T("consultado", "queried", "已查询") : ""}</Chip>}</td>
          </tr>); })}</tbody></Table>
      {sel && <DiffDetail d={sel} />}
    </Split>
    {S.diffs.length === 0 && <Empty>—</Empty>}
  </>;
}
function DiffDetail({ d }: { d: Diff }) {
  useApp();
  const p = payBy(d.ref), dis = !can("funds"), fmtN = (v: number | null) => (v == null ? T("não encontrado", "not found", "未找到对应记录") : money(v, d.ccy));
  const tip: Record<Diff["kind"], [string, string, string]> = {
    missing: ["Consulte o " + pName(d.prov) + " sobre o resultado; não reenvie antes de confirmar.", "Ask " + pName(d.prov) + " for the result; do not re-pay before confirming.", "请向" + pName(d.prov) + "查询结果，确认前请勿重付。"],
    amount: ["Valor recebido menor: confira tarifa do banco pagador.", "Lower amount received: check the payer bank's fee.", "到账金额较少：请核实付款行手续费。"],
    fee: ["Tarifa cobrada fora do acordo: conteste ou lance como custo.", "Fee charged outside the agreement: dispute it or book it as a cost.", "收取了协议外费用：提出异议或计入成本。"],
    timing: ["Data-valor diferente: deve fechar no próximo ciclo.", "Different value date: should close in the next cycle.", "起息日不同：应于下一周期结清。"],
    unbooked: ["Entrada no extrato sem lançamento: identifique o pagador.", "Statement inflow with no ledger entry: identify the payer.", "对账单有入账但账本无记录：请识别付款方。"],
  };
  return (
    <Detail id="diff-detail">
      <div className="mono text-[12.5px] text-ink3">{pName(d.prov)}</div><h3 className="mono text-[17px] font-bold">{d.ref}</h3>
      <Rows className="mt-2" rows={[
        [T("Registro no razão", "Ledger record", "账本记录"), d.led == null ? "—" : money(d.led, d.ccy) + (p ? T(" debitado", " debited", " 已扣款") : "")],
        [T("Extrato do parceiro", "Partner statement", "对账单"), fmtN(d.stm)],
        ...(p ? [[T("Status do pagamento", "Payment status", "付款状态"), <Chip tone="warn">{p.status === "timeout" ? T("resultado a confirmar", "result pending confirmation", "结果待确认") : pstTxt(p.status)}</Chip>]] as [string, React.ReactNode][] : []),
        [T("Sugestão", "Suggestion", "建议"), TA(tip[d.kind])],
      ]} />
      <div className="mt-3"><Notes notes={d.notes} name={opName} disabled={dis || d.status === "resolved"} onAdd={(t) => A.diffNote(d.id, t)} /></div>
      {d.status !== "resolved" && <div className="mt-3 flex flex-wrap gap-2"><Btn v="primary" disabled={dis} onClick={() => A.diffQuery(d.id)}><Search className="h-4 w-4" />{T("Consultar o provedor", "Query the provider", "向提供方查询")}</Btn><Btn disabled={dis || !d.notes.length} onClick={() => A.diffResolve(d.id)}>{T("Marcar resolvida", "Mark resolved", "标记已解决")}</Btn>{p && <Btn v="ghost" onClick={() => go({ page: "console", mod: "exc", tab: "stuck" })}>{T("Exceções", "Exceptions", "异常")}<ArrowRight className="h-4 w-4" /></Btn>}</div>}
    </Detail>
  );
}
export function reconLines() {
  const st = app.S, open = st.diffs.filter((d) => d.status !== "resolved" && d.kind !== "timing"), gap = (k: Diff["prov"]) => open.filter((d) => d.prov === k).reduce((a, d) => a + Math.abs((d.led || 0) - (d.stm || 0)), 0);
  const tp = st.payments.filter((p) => isToday(p.at) && p.stage >= 3);
  return [
    { k: PARTNER_L.br, ccy: "BRL", led: st.pix.filter((x) => isToday(x.at)).reduce((a, x) => a + x.brl, 0) + 25005, par: 0 },
    { k: PARTNER_L.usd, ccy: "USD", led: tp.filter((p) => p.ccy === "USD").reduce((a, p) => a + p.amt, 0) + 6210, par: 0 },
    { k: PARTNER_L.cn, ccy: "CNY", led: tp.filter((p) => p.ccy === "CNY").reduce((a, p) => a + p.amt, 0) + 45430, par: 0 },
  ].map((l, i) => ({ ...l, par: l.led - [gap("br"), gap("usd"), gap("cn")][i] }));
}
