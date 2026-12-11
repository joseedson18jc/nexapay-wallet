import React from "react";
import { Check, X, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, dueTxt, money, when } from "@/lib/i18n";
import { DOC_L, type Kyb } from "@/lib/data";
import { app, can, setSel, setTab, useApp } from "@/lib/store";
import { KST, kybBy, kybOpen, kybScore, kstTxt, opName, overview, riskLbl, riskTone } from "@/lib/domain";
import * as A from "@/lib/actions";
import { Btn, Chip, Empty, Field, Input, Msg, Pills, Rows, Table, Flow } from "../ui";
import { Detail, Mini, NoteTxt, Split, pickAndShow, rowKey } from "./shared";

const WHY: Record<Kyb["why"], [string, string, string]> = { new: ["Novo", "New", "新开户"], periodic: ["Revisão periódica", "Periodic review", "定期复审"], change: ["Mudança de conta", "Account change", "账户变更"] };
const kindTxt = (k: Kyb) => (k.kind === "buyer" ? T("Comprador", "Buyer", "买方") : T("Vendedor", "Seller", "卖方"));
export const coName = (k: Kyb) => (k.zh ? <><span lang="zh-CN">{k.zh}</span><small className="font-normal">{k.co}</small></> : k.co);
export const kybSel = () => { const o = kybOpen(); return kybBy(app.UI.sel.kyb) || o[0] || app.S.kyb[0]; };

export default function ModKyb() {
  const { S, UI } = useApp();
  const ov = overview(), open = kybOpen(), closed = S.kyb.filter((k) => open.indexOf(k) < 0).sort((a, b) => b.at - a.at);
  const f = (UI.tab.kyb as "all" | "buyer" | "seller" | "info" | "closed") || "all";
  const list = (f === "closed" ? closed : f === "info" ? open.filter((k) => k.status === "info") : f === "all" ? open : open.filter((k) => k.kind === f));
  const s0 = kybBy(UI.sel.kyb), sel = s0 && (list.indexOf(s0) >= 0 || f === "all") ? s0 : list[0];
  return <>
    <div className="mb-5 grid gap-3 sm:grid-cols-3">
      <Mini l={T("Aguardando KYB", "Awaiting KYB", "待审核")} v={ov.kyb} sub={T(ov.kybB + " compradores · " + ov.kybS + " vendedores", ov.kybB + " buyers · " + ov.kybS + " sellers", ov.kybB + " 个买方 · " + ov.kybS + " 个卖方")} />
      <Mini l={T("Revisados hoje", "Reviewed today", "今日已审")} v={ov.reviewed} sub={T("aprovados ou rejeitados", "approved or rejected", "通过或拒绝")} />
      <Mini l={T("Risco alto em aberto", "High risk open", "高风险待审")} v={open.filter((k) => k.risk === "high").length} sub={T("exigem 2º revisor de compliance", "need a 2nd compliance reviewer", "需第二位合规审核人")} tone={open.some((k) => k.risk === "high") ? "hot" : undefined} />
    </div>
    <Flow className="mb-5" steps={[[T("Fila de KYB", "KYB queue", "KYB 队列"), T("Por nível de risco e prazo", "Sorted by risk tier and deadline", "按风险等级和期限排序")], [T("Revisão em uma página", "One-page review", "单页审核"), T("Cadastro, documentos, sócios, sanções", "Registry, documents, owners, sanctions", "登记信息、文件、股东、制裁筛查")], [T("Decisão", "Decision", "决定"), T("1 decisão, 3 desfechos", "1 decision, 3 outcomes", "一次决定，三种结果"), "dec"]]} outs={[[T("Aprovar", "Approve", "批准"), T("2º revisor se risco alto", "second reviewer if high risk", "高风险需第二位审核人"), true], [T("Pedir informação", "Request information", "要求补充信息")], [T("Rejeitar", "Reject", "拒绝")]]} />
    <Pills className="mb-4" value={f} onChange={(v) => setTab("kyb", v)} items={[["all", T("Em aberto", "Open", "待处理"), open.length], ["buyer", T("Compradores", "Buyers", "买方"), open.filter((k) => k.kind === "buyer").length], ["seller", T("Vendedores", "Sellers", "卖方"), open.filter((k) => k.kind === "seller").length], ["info", T("Info solicitada", "Info requested", "已请求补充"), open.filter((k) => k.status === "info").length], ["closed", T("Decididos", "Decided", "已决定"), closed.length]]} />
    <Split>
      <Table><thead><tr><th>{T("Empresa", "Business", "企业")}</th><th className="hidden sm:table-cell">{T("Tipo", "Type", "类型")}</th><th>{T("Risco", "Risk", "风险")}</th><th className="hidden xl:table-cell">{T("Enviado", "Submitted", "提交")}</th><th className="hidden sm:table-cell">{T("Status", "Status", "状态")}</th></tr></thead>
        <tbody>{list.length ? list.map((k) => { const go = () => pickAndShow(() => setSel("kyb", k.id), "kyb-detail"); return (
          <tr key={k.id} className={cn("click", sel?.id === k.id && "sel")} tabIndex={0} onClick={go} onKeyDown={rowKey(go)}>
            <td className="min-w-[190px]"><b>{coName(k)}</b><small className="mono">{k.id}</small>{k.mine && <span className="mt-1 inline-block rounded bg-brand-soft px-1 text-[11px] font-medium">{T("enviado pelo app", "sent from the app", "来自应用")}</span>}<span className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:hidden"><Chip tone={KST[k.status][0]}>{kstTxt(k.status)}</Chip></span></td>
            <td className="hidden sm:table-cell">{kindTxt(k)}<small>{TA(WHY[k.why])}</small></td>
            <td><Chip tone={riskTone(k.risk)}>{riskLbl(k.risk)}</Chip></td>
            <td className="num hidden text-[13px] text-ink2 xl:table-cell">{when(k.at)}<small>{open.indexOf(k) >= 0 ? dueTxt(k.due) : ""}</small></td>
            <td className="hidden sm:table-cell"><Chip tone={KST[k.status][0]}>{kstTxt(k.status)}</Chip></td>
          </tr>); }) : <tr><td colSpan={5}><Empty>{T("Nada neste filtro.", "Nothing in this filter.", "该筛选下无记录。")}</Empty></td></tr>}</tbody></Table>
      {sel && <KybDetail k={sel} />}
    </Split>
  </>;
}

function KybDetail({ k }: { k: Kyb }) {
  useApp();
  const [info, setInfo] = React.useState("");
  React.useEffect(() => setInfo(""), [k.id]);
  const dis = !can("kyb"), isOpen = ["pending", "second", "info"].indexOf(k.status) >= 0, sc = kybScore(k);
  const DS: Record<string, [string, "ok" | "warn" | ""]> = { ok: [T("verificado", "verified", "已核验"), "ok"], pending: [T("pendente", "pending", "待上传"), "warn"], confirm: [T("a confirmar", "to confirm", "待确认"), "warn"] };
  return (
    <Detail id="kyb-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0"><div className="mono text-[12.5px] text-ink3">{k.id}</div><h3 className="text-[18px] font-bold leading-tight">{k.zh ? <span lang="zh-CN">{k.zh}</span> : k.co}</h3>{k.zh && <div className="text-[13px] text-ink2">{k.co}</div>}</div>
        <div className="flex flex-wrap gap-1.5"><Chip tone={riskTone(k.risk)}>{T("Risco ", "Risk ", "风险 ") + riskLbl(k.risk) + " · " + sc.total}</Chip><Chip tone={KST[k.status][0]}>{kstTxt(k.status)}</Chip></div>
      </div>
      <Rows className="mt-3" rows={[
        [T("Tipo", "Type", "类型"), kindTxt(k) + " · " + TA(WHY[k.why]) + " · " + (k.country === "BR" ? T("Brasil", "Brazil", "巴西") : T("China", "China", "中国")) + ", " + k.city],
        [k.country === "BR" ? "CNPJ" : T("Código de crédito social", "Unified social credit code", "统一社会信用代码"), <span className="mono">{k.reg}</span>],
        [T("Pagador autorizado", "Authorised payer", "授权付款人"), k.payer.n + " · " + TA(k.payer.title)],
        [T("Beneficiários finais (≥ 25%)", "Beneficial owners (≥ 25%)", "受益所有人（≥ 25%）"), <span className="flex flex-col items-end gap-1">{k.owners.map((o, i) => <span key={i} className="inline-flex items-center gap-1.5">{o.n} · {o.p}%{o.ent && <Chip tone="warn">{T("pessoa jurídica", "entity", "法人")}</Chip>}{o.id !== "ok" && <Chip tone="warn">{T("ID pendente", "ID pending", "证件待传")}</Chip>}</span>)}</span>],
        [T("Volume mensal esperado", "Expected monthly volume", "预计月交易额"), money(k.monthly, "USD")],
        ...k.docs.map((d) => [TA(DOC_L[d.k]), <Chip tone={DS[d.st][1]}>{DS[d.st][0]}</Chip>] as [string, React.ReactNode]),
        [T("Triagem de sanções", "Sanctions screening", "制裁筛查"), k.sanc === "passed" ? <Chip tone="ok">{T("aprovada", "passed", "通过")}</Chip> : <Chip tone="bad">{T("possível correspondência", "potential match", "疑似匹配")}</Chip>],
        [T("Notícias negativas", "Negative news", "负面新闻"), k.news === "none" ? <Chip tone="ok">{T("nenhuma encontrada", "none found", "未发现")}</Chip> : <Chip tone="bad">{T("encontrada", "found", "发现")}</Chip>],
      ]} />
      {k.warn && isOpen && <Msg tone="warn" className="mt-3 flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 flex-none" />{TA(k.warn)}</Msg>}
      {k.status === "info" && <Msg tone="warn" className="mt-3">{T("Aguardando o cliente: ", "Waiting on the customer: ", "等待客户：")}<b>{TA(k.info || "")}</b></Msg>}
      {k.status === "second" && <Msg tone="warn" className="mt-3">{T("1ª aprovação por " + opName(k.first) + ". Falta um 2º revisor de compliance.", "1st approval by " + opName(k.first) + ". A 2nd compliance reviewer is still needed.", "已由 " + opName(k.first) + " 第一次批准，仍需第二位合规审核人。")}</Msg>}
      {k.risk === "high" && k.status === "pending" && <Msg tone="bad" className="mt-3">{T("Decisão de risco alto: exige um segundo revisor de compliance.", "High-risk decision: needs a second compliance reviewer.", "高风险决定：需第二位合规审核人复核。")}</Msg>}
      {!isOpen && <p className="mt-3 text-[12.5px] text-ink3">{k.hist.filter((h) => h.a !== "first").map((h) => ({ approved: T("Aprovado", "Approved", "已通过"), rejected: T("Rejeitado", "Rejected", "已拒绝"), info: T("Info solicitada", "Info requested", "已请求补充"), sent: T("Cliente respondeu", "Customer replied", "客户已回复") } as Record<string, string>)[h.a] + " · " + opName(h.op) + " · " + when(h.t)).join(" · ")}</p>}
      <details className="mt-3 rounded-lg bg-sunk px-3 py-2 text-[13px]"><summary className="cursor-pointer font-medium">{T("Por que este risco? ", "Why this risk? ", "为何是此风险？")}<span className="text-ink3">{sc.total} / 100</span></summary>
        <ul className="mt-2 flex flex-col gap-1">{sc.f.map((x, i) => <li key={i} className="flex justify-between gap-3"><span className="text-ink2">{TA(x.l)} · {TA(x.v)}</span><b className="num">{x.p}</b></li>)}</ul></details>
      {isOpen && <div className="mt-4 border-t border-line pt-4">
        <Field label={T("Informação a pedir", "Information to request", "需补充的信息")} hint={T("(opcional)", "(optional)", "（可选）")}><Input value={info} disabled={dis} onChange={(e) => setInfo(e.target.value)} placeholder={T("Ex.: assinatura do segundo sócio na declaração", "E.g. second shareholder's signature on the declaration", "例如：声明上第二位股东的签名")} /></Field>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn v="danger" disabled={dis} onClick={() => A.kybDecide(k.id, "reject")}><X className="h-4 w-4" />{T("Rejeitar", "Reject", "拒绝")}</Btn>
          <Btn disabled={dis || k.status === "info"} onClick={() => { A.kybDecide(k.id, "info", info.trim()); setInfo(""); }}>{T("Pedir informação", "Request information", "请求补充")}</Btn>
          <Btn v="primary" disabled={dis} onClick={() => A.kybDecide(k.id, "approve")}><Check className="h-4 w-4" />{k.status === "second" ? T("Aprovar como 2º revisor", "Approve as 2nd reviewer", "作为第二审核人批准") : k.kind === "buyer" ? T("Aprovar e abrir conta USD", "Approve and open USD account", "通过并开立 USD 账户") : k.why === "change" ? T("Aprovar conta", "Approve account", "批准账户") : T("Aprovar e emitir Seller ID", "Approve and issue Seller ID", "通过并签发 Seller ID")}</Btn>
        </div>
        {dis && <NoteTxt>{T("Pode decidir: Zhang Wei (KYB), Liu Yang e Chen Jing (compliance). Troque de operador no topo.", "Can decide: Zhang Wei (KYB), Liu Yang and Chen Jing (compliance). Switch operator at the top.", "可决定：Zhang Wei（KYB）、Liu Yang 和 Chen Jing（合规）。请在顶部切换操作员。")}</NoteTxt>}
      </div>}
    </Detail>
  );
}
