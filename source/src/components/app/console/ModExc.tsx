import React from "react";
import { ArrowRight, Check, RotateCw, Search, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, ago, money } from "@/lib/i18n";
import { type Exc } from "@/lib/data";
import { app, can, go, setSel, setTab, useApp } from "@/lib/store";
import { custName, excLbl, opName, payBy, payeeName, pixBy } from "@/lib/domain";
import * as A from "@/lib/actions";
import { Avatar, Btn, Chip, Empty, Msg, Notes, Pills, Rows, Table } from "../ui";
import { Approvals, Detail, Split, pickAndShow, rowKey } from "./shared";
import { payChip } from "./ModPay";

const tone = (e: Exc) => (e.type === "mismatch" ? "warn" : "bad") as "warn" | "bad";

export default function ModExc() {
  const { S, UI } = useApp();
  const f = (UI.tab.exc as Exc["type"] | "handled") || "failed";
  const open = S.exceptions.filter((e) => e.status === "open"), cnt = (t: string) => open.filter((e) => e.type === t).length;
  const list = f === "handled" ? S.exceptions.filter((e) => e.status === "handled") : open.filter((e) => e.type === f);
  const s0 = S.exceptions.find((e) => e.id === UI.sel.exc), sel = s0 && (list.indexOf(s0) >= 0) ? s0 : list[0];
  return <>
    <Pills className="mb-4" value={f} onChange={(v) => setTab("exc", v)} items={[["failed", T("Falhas", "Failed", "失败"), cnt("failed")], ["stuck", T("Travados", "Stuck", "卡单"), cnt("stuck")], ["mismatch", T("Valor divergente", "Amount mismatch", "金额差"), cnt("mismatch")], ["handled", T("Tratadas", "Handled", "已处理"), S.exceptions.length - open.length]]} />
    <Split>
      <Table><thead><tr><th>{T("Referência", "Reference", "编号")}</th><th>{T("Motivo", "Reason", "原因")}</th><th className="r">{T("Valor", "Amount", "金额")}</th><th className="hidden sm:table-cell">{T("Há", "Age", "时长")}</th><th className="hidden md:table-cell">{T("Responsável", "Owner", "负责人")}</th></tr></thead>
        <tbody>{list.length ? list.map((e) => { const g = () => pickAndShow(() => { setSel("exc", e.id); }, "exc-detail"); return (
          <tr key={e.id} className={cn("click", sel?.id === e.id && "sel")} tabIndex={0} onClick={g} onKeyDown={rowKey(g)}>
            <td><b className="mono text-[12.5px]">{e.ref}</b><small>{e.id}</small></td>
            <td className="min-w-[170px]">{TA(e.why)}</td>
            <td className="r">{money(e.amt, e.ccy)}</td>
            <td className="hidden whitespace-nowrap text-ink2 sm:table-cell">{ago(e.at)}</td>
            <td className="hidden md:table-cell">{e.owner ? <span className="inline-flex items-center gap-1.5"><Avatar op={e.owner} />{opName(e.owner)}</span> : <span className="text-ink3">—</span>}</td>
          </tr>); }) : <tr><td colSpan={5}><Empty>{T("Nenhuma exceção aqui.", "No exceptions here.", "这里没有异常。")}</Empty></td></tr>}</tbody></Table>
      {sel && <ExcDetail e={sel} />}
    </Split>
    <Approvals kinds={["refund"]} title={T("Estornos aguardando a 2ª pessoa", "Refunds awaiting the second person", "等待第二人批准的退款")} empty={T("Nenhum estorno pendente.", "No refund pending.", "没有待批准的退款。")} />
  </>;
}

function ExcDetail({ e }: { e: Exc }) {
  useApp();
  const p = payBy(e.ref), x = pixBy(e.ref), dis = !can("exc"), open = e.status === "open", refPend = app.S.approvals.some((a) => a.kind === "refund" && a.ref === e.id && a.st === "pending");
  return (
    <Detail id="exc-detail">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><div className="mono text-[12.5px] text-ink3">{e.id}</div><h3 className="mono text-[17px] font-bold">{e.ref}</h3></div><Chip tone={open ? tone(e) : "ok"}>{open ? excLbl(e.type) : T("Tratada", "Handled", "已处理")}</Chip></div>
      <Msg tone={open ? tone(e) : "ok"} className="mt-3">{TA(e.why)}</Msg>
      <Rows className="mt-2" rows={[
        ...(p ? [[T("Pagador → favorecido", "Payer → payee", "付款方 → 收款方"), custName(p.cust) + " → " + payeeName(p)], [T("Valor", "Amount", "金额"), money(p.amt, p.ccy) + " · " + T("débito ", "debit ", "扣款 ") + money(p.debit, p.src)], [T("Status do pagamento", "Payment status", "付款状态"), payChip(p)]] as [string, React.ReactNode][] : []),
        ...(x ? [[T("Pagador", "Payer", "付款方"), x.payer], [T("Esperado → recebido", "Expected → received", "应收 → 实收"), money(x.exp || 0, "BRL") + " → " + money(x.brl, "BRL")]] as [string, string][] : []),
        ...(e.type === "failed" && e.back ? [[T("Fundos do cliente", "Client funds", "客户资金"), <span className="text-ok">{T("devolvidos à conta em USD · ", "returned to the USD account · ", "已退回 USD 账户 · ") + money(e.back, "USD")}</span>]] as [string, React.ReactNode][] : []),
        [T("Responsável", "Owner", "负责人"), e.owner ? opName(e.owner) : <Btn sm v="ghost" disabled={dis || !open} onClick={() => A.excAssign(e.id)}>{T("Assumir", "Take it", "认领")}</Btn>],
        [T("Aberta há", "Open for", "已持续"), ago(e.at)],
      ]} />
      {!open && e.out && <Msg tone="ok" className="mt-3">{TA(e.out)}{e.by ? " · " + opName(e.by) : ""}</Msg>}
      <div className="mt-4"><div className="mb-1.5 text-[12.5px] font-medium text-ink3">{T("Notas de tratamento", "Handling notes", "处理备注")}</div><Notes notes={e.notes} name={opName} required={open} disabled={dis || !open} onAdd={(t) => A.excNote(e.id, t)} /></div>
      {open && <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
        {e.type === "failed" && <><Btn disabled={dis} onClick={() => A.excRetry(e.id)}><RotateCw className="h-4 w-4" />{T("Reenviar com dados corrigidos", "Retry with corrected details", "用更正信息重新付款")}</Btn><Btn v="primary" disabled={dis || !e.notes.length} onClick={() => A.excHandle(e.id, ["Cliente avisado; fundos já devolvidos", "Customer notified; funds already returned", "已通知客户；资金已退回"])}><Check className="h-4 w-4" />{T("Marcar como tratada", "Mark handled", "标记为已处理")}</Btn></>}
        {e.type === "stuck" && <><Btn v={e.asked ? "outline" : "primary"} disabled={dis} onClick={() => A.excQuery(e.id)}><Search className="h-4 w-4" />{T("Consultar o provedor", "Query the provider", "向服务商查询")}</Btn><Btn disabled={!can("refund") || refPend || !e.asked} title={!e.asked ? T("Consulte o provedor antes de estornar", "Query the provider before refunding", "退款前请先向服务商查询") : undefined} onClick={() => A.excRefund(e.id)}><Undo2 className="h-4 w-4" />{refPend ? T("Estorno pendente (4 olhos)", "Refund pending (4-eyes)", "退款待批（四眼）") : T("Estornar (4 olhos)", "Refund (4-eyes)", "退款（四眼）")}</Btn></>}
        {e.type === "mismatch" && <><Btn v="primary" disabled={!can("funds")} onClick={() => A.excMismatch(e.id, "credit")}>{T("Creditar o valor recebido em BRL", "Credit the received amount in BRL", "按实收金额以 BRL 入账")}</Btn><Btn disabled={!can("funds")} onClick={() => A.excMismatch(e.id, "return")}>{T("Devolver à origem", "Return to origin", "退回原账户")}</Btn></>}
        {p && <Btn v="ghost" onClick={() => go({ page: "console", mod: "pay", sel: p.id })}>{T("Ver pagamento", "View payment", "查看付款")}<ArrowRight className="h-4 w-4" /></Btn>}
      </div>}
      {open && e.type === "stuck" && <p className="mt-2 text-[12.5px] text-ink3">{T("Não reenvie antes de confirmar o resultado com o provedor.", "Do not re-pay before confirming the result with the provider.", "确认结果前请勿重付。")}</p>}
    </Detail>
  );
}
