import React from "react";
import { ArrowRight, BadgeCheck, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, ago, isoDay, money, when } from "@/lib/i18n";
import { type Sup, type Thread } from "@/lib/data";
import { can, go, setSel, setTab, useApp } from "@/lib/store";
import { custName, kybOpen, opName, shortId, supBy } from "@/lib/domain";
import * as A from "@/lib/actions";
import { DictArea } from "../Dictation";
import { Avatar, Btn, Chip, Empty, Input, Msg, Pills, Rows, Table } from "../ui";
import { Detail, NoteTxt, Split, pickAndShow, rowKey } from "./shared";

const RECV: Record<string, [string, string, string]> = { usd: ["Conta nomeada em USD", "USD named account", "USD 实名账户"], cny: ["Conta vinculada em CNY", "CNY bound account", "CNY 绑定账户"], ars: ["CBU/CVU em ARS", "ARS CBU/CVU", "ARS CBU/CVU"], pix: ["Pix", "Pix", "Pix"] };
const stTone = (s: Sup) => (s.st === "verified" ? "ok" : s.st === "pending" ? "warn" : "bad") as "ok" | "warn" | "bad";
const stTxt = (s: Sup) => (s.st === "verified" ? T("verificado", "verified", "已验证") : s.st === "pending" ? T("em verificação", "verifying", "验证中") : T("revogado", "revoked", "已撤销"));

export default function ModSup() {
  const { S, UI } = useApp();
  const f = UI.tab.sup || "all", list = S.sups.filter((s) => f === "all" || s.st === f), s0 = supBy(UI.sel.sup), sel = s0 && list.indexOf(s0) >= 0 ? s0 : list[0];
  return <>
    <Pills className="mb-4" value={f} onChange={(v) => setTab("sup", v)} items={[["all", T("Todos", "All", "全部"), S.sups.length], ["verified", T("Verificados", "Verified", "已验证"), S.sups.filter((s) => s.st === "verified").length], ["pending", T("Em verificação", "Verifying", "验证中"), S.sups.filter((s) => s.st === "pending").length], ["revoked", T("Revogados", "Revoked", "已撤销"), S.sups.filter((s) => s.st === "revoked").length]]} />
    <Split>
      <Table><thead><tr><th>Seller ID</th><th>{T("Nome legal", "Legal name", "法定名称")}</th><th className="hidden md:table-cell">{T("Recebe em", "Receives in", "收款币种")}</th><th>{T("KYB", "KYB", "KYB")}</th></tr></thead>
        <tbody>{list.map((s) => { const g = () => pickAndShow(() => setSel("sup", s.id), "sup-detail"); return (
          <tr key={s.id} className={cn("click", sel?.id === s.id && "sel")} tabIndex={0} onClick={g} onKeyDown={rowKey(g)}>
            <td><b className="mono">{s.id}</b><small>{s.country === "CN" ? T("China", "China", "中国") : T("Argentina", "Argentina", "阿根廷")} · {s.city}</small></td>
            <td className="min-w-[180px]">{s.zh ? <><b lang="zh-CN">{s.zh}</b><small>{s.en}</small></> : <b>{s.en}</b>}</td>
            <td className="hidden md:table-cell">{s.ccy.join(" · ")}</td>
            <td><Chip tone={stTone(s)}>{stTxt(s)}</Chip>{s.check && <Chip tone="warn" className="mt-1">{T("rechecar sanções", "re-check", "复核")}</Chip>}</td>
          </tr>); })}</tbody></Table>
      {sel && <SupDetail s={sel} />}
    </Split>
  </>;
}

function SupDetail({ s }: { s: Sup }) {
  const { S } = useApp();
  const paid = S.payments.filter((p) => p.to === s.id && p.status === "completed"), buyers = Array.from(new Set(paid.map((p) => p.cust))), esc = S.escrows.filter((e) => e.sid === s.id && e.status !== "done"), kc = kybOpen().find((k) => k.sup === s.id);
  const tot = (c: string) => paid.filter((p) => p.ccy === c).reduce((a, p) => a + p.amt, 0), dis = !can("sid");
  const [why, setWhy] = React.useState("");
  return (
    <Detail id="sup-detail">
      <div className="flex items-start justify-between gap-2"><div><div className="mono text-[12.5px] text-ink3">Seller ID · {s.id}</div>{s.zh && <h3 lang="zh-CN" className="text-[18px] font-bold leading-tight">{s.zh}</h3>}<div className={s.zh ? "text-[13.5px] text-ink2" : "text-[18px] font-bold"}>{s.en}</div></div><Chip tone={stTone(s)}>{s.st === "verified" && <BadgeCheck className="h-3.5 w-3.5" />}{stTxt(s)}</Chip></div>
      <Rows className="mt-3" rows={[
        [T("KYB aprovado em", "KYB passed on", "KYB 通过日期"), s.kybAt ? <span className="mono">{isoDay(s.kybAt)}</span> : "—"],
        [T("Contas de recebimento", "Receiving accounts", "收款账户"), <span className="flex flex-col items-end">{s.recv.map((r) => <span key={r}>{TA(RECV[r])}</span>)}</span>],
        [T("Moedas aceitas", "Accepted currencies", "可接受币种"), s.ccy.join(T(" ou ", " or ", " 或 "))],
        [T("Conta final", "Account ending", "账户尾号"), <span className="mono">{s.acct}</span>],
        [T("Recebido (concluído)", "Received (completed)", "已收（完成）"), <span className="flex flex-col items-end">{(["USD", "CNY", "ARS"] as const).filter((c) => tot(c)).map((c) => <span key={c}>{money(tot(c), c)}</span>)}{!paid.length && "—"}</span>],
        [T("Compradores que pagam", "Buyers paying", "付款买方"), buyers.map(custName).join(", ") || "—"],
        [T("Escrow em aberto", "Open escrow", "进行中托管"), esc.length ? esc.map((e) => e.id).join(", ") : "—"],
      ]} />
      {s.check && <Msg tone="warn" className="mt-3">{T("Nome parecido com uma entrada de lista de sanções: em recheque no compliance.", "Name similar to a sanctions-list entry: under re-check by compliance.", "名称近似制裁名单条目：合规复核中。")} <button type="button" className="font-semibold underline" onClick={() => go({ page: "console", mod: "comp", tab: "sanc" })}>{T("Abrir", "Open", "打开")}</button></Msg>}
      <Msg className="mt-3">{T("Confirme que o nome legal confere com a fatura antes de pagar. Verificação não é garantia de entrega.", "Confirm the legal name matches the invoice before paying. Verification is not a delivery guarantee.", "付款前请确认法定名称与发票一致。验证不代表交付保证。")}</Msg>
      <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
        {kc && <Btn v="primary" onClick={() => go({ page: "console", mod: "kyb", sel: kc.id })}>{T("Abrir caso de KYB", "Open KYB case", "打开 KYB 案件")} <span className="mono">{shortId(kc.id)}</span><ArrowRight className="h-4 w-4" /></Btn>}
        {s.st !== "pending" && <><Input className="h-8 max-w-[220px] text-[13px]" value={why} disabled={dis} onChange={(e) => setWhy(e.target.value)} placeholder={T("Motivo", "Reason", "原因")} aria-label={T("Motivo", "Reason", "原因")} />
          <Btn sm v={s.st === "verified" ? "danger" : "primary"} disabled={dis || !why.trim()} onClick={() => { A.sidSet(s.id, s.st !== "verified", why.trim()); setWhy(""); }}>{s.st === "verified" ? T("Revogar Seller ID", "Revoke Seller ID", "撤销 Seller ID") : T("Reativar Seller ID", "Reissue Seller ID", "重新启用 Seller ID")}</Btn></>}
        <Btn sm v="ghost" onClick={() => go({ page: "buyer", sec: "s-seller" })}>{T("Ver app do vendedor", "See seller app", "查看卖方应用")}</Btn>
      </div>
      {dis && <NoteTxt>{T("Emitir ou revogar Seller ID: KYB (Zhang Wei) e compliance.", "Issue or revoke Seller ID: KYB (Zhang Wei) and compliance.", "签发或撤销 Seller ID：KYB（Zhang Wei）与合规。")}</NoteTxt>}
    </Detail>
  );
}

// ========== SERVICE AND MESSAGES ==========
const TPL: [string, string, string][] = [
  ["Recebemos sua mensagem e estamos verificando. Respondemos ainda hoje.", "We got your message and are checking it. We will reply today.", "已收到您的消息，正在核实，今天内回复。"],
  ["Pode enviar o documento em PDF pelo app, na tela do pagamento.", "You can upload the document as a PDF in the app, on the payment screen.", "您可以在应用的付款页面上传 PDF 文件。"],
  ["O pagamento foi concluído; o recibo está disponível no app.", "The payment is completed; the receipt is available in the app.", "付款已完成，回单可在应用中查看。"],
];
export function ModMsg() {
  const { S, UI } = useApp();
  const f = UI.tab.msg || "open", list = S.threads.filter((t) => f === "all" || t.st === f), t0 = S.threads.find((t) => t.id === UI.sel.msg), sel = t0 && list.indexOf(t0) >= 0 ? t0 : list[0];
  React.useEffect(() => { if (sel && sel.unread) A.msgState(sel.id, { unread: false }); }, [sel?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <Pills className="mb-4" value={f} onChange={(v) => setTab("msg", v)} items={[["open", T("Abertas", "Open", "处理中"), S.threads.filter((t) => t.st === "open").length], ["closed", T("Encerradas", "Closed", "已关闭"), S.threads.filter((t) => t.st === "closed").length], ["all", T("Todas", "All", "全部"), S.threads.length]]} />
    <Split>
      <div className="overflow-hidden rounded-xl border border-line bg-panel">{list.length ? <ul>{list.map((t) => { const last = t.msgs[t.msgs.length - 1], g = () => pickAndShow(() => setSel("msg", t.id), "msg-detail"); return (
        <li key={t.id}><button type="button" onClick={g} onKeyDown={rowKey(g)} className={cn("flex w-full gap-3 border-b border-line px-4 py-3 text-left last:border-b-0 hover:bg-sunk", sel?.id === t.id && "bg-brand-soft")}>
          <span className={cn("mt-1.5 h-2 w-2 flex-none rounded-full", t.unread ? "bg-hot-fill" : "bg-transparent")} />
          <span className="min-w-0 flex-1"><span className="flex justify-between gap-2"><b className="truncate text-[14px]">{t.who}</b><span className="flex-none text-[12px] text-ink3">{when(last.t)}</span></span><span className="block truncate text-[13px] font-medium">{TA(t.subj)}</span><span className="block truncate text-[12.5px] text-ink3">{TA(last.txt)}</span></span>
        </button></li>); })}</ul> : <Empty>{T("Nenhuma conversa.", "No conversations.", "暂无会话。")}</Empty>}</div>
      {sel && <MsgDetail t={sel} />}
    </Split>
  </>;
}
function MsgDetail({ t }: { t: Thread }) {
  useApp();
  const [txt, setTxt] = React.useState(""), dis = !can("msg");
  React.useEffect(() => setTxt(""), [t.id]);
  const ref = t.ref, target = ref ? (ref.startsWith("PAY") || ref.startsWith("LP") ? { mod: "pay", sel: ref } : ref.startsWith("DEP") ? { mod: "funds", sel: ref, tab: "pix" } : ref.startsWith("KYB") ? { mod: "kyb", sel: ref } : null) : null;
  return (
    <Detail id="msg-detail">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><div className="text-[12.5px] text-ink3">{t.side === "buyer" ? T("Comprador", "Buyer", "买方") : T("Vendedor", "Seller", "卖方")} · <span className="mono">{t.id}</span></div><h3 className="text-[17px] font-bold leading-tight">{t.who}</h3><div className="text-[13.5px] text-ink2">{TA(t.subj)}</div></div><Chip tone={t.st === "open" ? "info" : "mute"}>{t.st === "open" ? T("aberta", "open", "处理中") : T("encerrada", "closed", "已关闭")}</Chip></div>
      <ul className="mt-4 flex flex-col gap-2.5">{t.msgs.map((m, i) => { const mine = m.from !== "c"; return (
        <li key={i} className={cn("flex gap-2", mine && "flex-row-reverse")}>{mine ? <Avatar op={m.from} /> : <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-sunk text-[11px] font-bold ring-1 ring-line2">{t.who[0]}</span>}
          <div className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-[13.5px] leading-snug", mine ? "rounded-tr-md bg-ink text-bg" : "rounded-tl-md bg-sunk")}><div className={cn("mb-0.5 text-[11.5px]", mine ? "opacity-70" : "text-ink3")}>{mine ? opName(m.from) : t.who} · {ago(m.t)}</div>{TA(m.txt)}</div></li>); })}</ul>
      {t.st === "open" && <div className="mt-4 border-t border-line pt-3">
        <div className="mb-2 flex flex-wrap gap-1.5">{TPL.map((x, i) => <button key={i} type="button" disabled={dis} onClick={() => setTxt(TA(x))} className="max-w-full truncate rounded-full border border-line2 px-2.5 py-1 text-[12px] text-ink2 hover:border-ink disabled:opacity-40">{TA(x).slice(0, 44)}…</button>)}</div>
        <div className="flex items-end gap-2"><DictArea key={t.id} panelTop wrap="flex-1" rows={2} value={txt} disabled={dis} onText={setTxt} placeholder={T("Responder ao cliente", "Reply to the customer", "回复客户")} aria-label={T("Resposta", "Reply", "回复")} className="min-h-[44px] resize-y rounded-lg border border-line2 bg-panel px-3 py-2 text-[16px] outline-none focus:border-ink disabled:opacity-50 sm:text-sm" />
          <Btn v="primary" disabled={dis || !txt.trim()} onClick={() => { if (A.msgReply(t.id, txt)) setTxt(""); }}><Send className="h-4 w-4" />{T("Enviar", "Send", "发送")}</Btn></div>
      </div>}
      <div className="mt-3 flex flex-wrap gap-2">
        {target && <Btn sm v="ghost" onClick={() => go({ page: "console", ...target })}>{T("Abrir ", "Open ", "打开 ") + shortId(ref!)}<ArrowRight className="h-3.5 w-3.5" /></Btn>}
        <Btn sm v="ghost" onClick={() => A.msgState(t.id, { st: t.st === "open" ? "closed" : "open" })}>{t.st === "open" ? T("Encerrar conversa", "Close conversation", "关闭会话") : T("Reabrir", "Reopen", "重新打开")}</Btn>
      </div>
      {dis && <NoteTxt>{T("Somente leitura neste papel.", "Read-only for this role.", "此角色仅可查看。")}</NoteTxt>}
    </Detail>
  );
}
