import React from "react";
import { AlertCircle, ArrowRight, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, ago, money, stamp, when } from "@/lib/i18n";
import { type Alert, type Case } from "@/lib/data";
import { app, can, go, setSel, setTab, useApp } from "@/lib/store";
import { alertsOpen, opName } from "@/lib/domain";
import { csv, deliver } from "@/lib/files";
import * as A from "@/lib/actions";
import { Btn, Chip, Empty, Input, Msg, Notes, Rows, Table, Tabs } from "../ui";
import { Approvals, Detail, NoteTxt, Split, pickAndShow, rowKey } from "./shared";

const RK: Record<Alert["risk"], ["bad" | "warn" | "ok" | "info", string, string, string]> = { high: ["bad", "Alto", "High", "高"], med: ["warn", "Médio", "Medium", "中"], low: ["ok", "Baixo", "Low", "低"], check: ["info", "Rechecar", "Re-check", "复核"] };
const AST: Record<Alert["status"], [string, string, string]> = { open: ["aberto", "open", "待处理"], cleared: ["encerrado", "closed", "已关闭"], case: ["caso aberto", "case opened", "已立案"], info: ["info pedida", "info requested", "已请求资料"], pending2: ["aguarda 2ª pessoa", "awaiting 2nd person", "待第二人"] };

export default function ModComp() {
  const { S, UI } = useApp();
  const tab = UI.tab.comp || "tm", tm = S.alerts.filter((a) => a.kind === "tm"), sc = S.alerts.filter((a) => a.kind === "sanc");
  const op = (a: Alert[]) => a.filter((x) => x.status === "open" || x.status === "pending2").length;
  const exp = () => deliver("nexapay-compliance-report.csv", csv([["alert", "type", "rule", "customer", "amount", "currency", "risk", "status", "time"], ...S.alerts.map((a) => [a.id, a.kind, a.rule[1], a.who, a.amt, a.ccy, a.risk, a.status, stamp(a.at)]), [], ["case", "who", "title", "status", "opened"], ...S.cases.map((c) => [c.id, c.who, c.title[1], c.status, stamp(c.at)])]), "text/csv");
  const pending = alertsOpen().length + S.cases.filter((c) => c.status === "open").length;
  return <>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><span className="text-[13.5px] text-ink2"><b className="text-ink">{pending}</b> {T("itens de compliance pendentes", "compliance items pending", "项合规待处理")}</span><Btn sm onClick={exp}><Download className="h-3.5 w-3.5" />{T("Exportar dados regulatórios", "Export regulatory data", "导出报送数据")}</Btn></div>
    <Tabs value={tab} onChange={(v) => setTab("comp", v)} items={[["tm", T("Monitoramento", "Monitoring", "交易监控"), op(tm)], ["sanc", T("Sanções", "Sanctions", "制裁命中"), op(sc)], ["case", T("Casos", "Cases", "案件"), S.cases.filter((c) => c.status === "open").length], ["info", T("Pedidos de informação", "Info requests", "资料请求"), S.infos.filter((r) => r.status === "awaiting").length]]} />
    {tab === "tm" || tab === "sanc" ? <AlertsTab list={tab === "tm" ? tm : sc} /> : tab === "case" ? <CasesTab /> : <InfoTab />}
    <Approvals kinds={["alert", "freeze"]} title={T("Decisões de compliance aguardando a 2ª pessoa", "Compliance decisions awaiting the second person", "等待第二人复核的合规决定")} />
  </>;
}

function AlertsTab({ list }: { list: Alert[] }) {
  const { UI } = useApp();
  const sorted = list.slice().sort((a, b) => ((a.status === "open" || a.status === "pending2") ? 0 : 1) - ((b.status === "open" || b.status === "pending2") ? 0 : 1) || b.at - a.at);
  const a0 = list.find((a) => a.id === UI.sel.comp), sel = a0 || sorted[0];
  return (
    <Split>
      <Table><thead><tr><th>{T("Alerta", "Alert", "预警")}</th><th className="hidden sm:table-cell">{T("Cliente", "Customer", "客户")}</th><th className="r">{T("Valor", "Amount", "金额")}</th><th>{T("Risco", "Risk", "风险")}</th></tr></thead>
        <tbody>{sorted.length ? sorted.map((a) => { const g = () => pickAndShow(() => setSel("comp", a.id), "al-detail"), done = a.status !== "open" && a.status !== "pending2"; return (
          <tr key={a.id} className={cn("click", sel?.id === a.id && "sel", done && "opacity-60")} tabIndex={0} onClick={g} onKeyDown={rowKey(g)}>
            <td className="min-w-[180px]"><b>{TA(a.rule)}</b><small className="mono">{a.id}{done ? " · " + TA(AST[a.status]) : ""}</small><small className="sm:hidden">{a.who}</small></td>
            <td className="hidden sm:table-cell">{a.who}</td>
            <td className="r">{money(a.amt, a.ccy)}</td>
            <td><Chip tone={RK[a.risk][0]}>{T(RK[a.risk][1], RK[a.risk][2], RK[a.risk][3])}</Chip></td>
          </tr>); }) : <tr><td colSpan={4}><Empty>{T("Nenhum alerta.", "No alerts.", "没有预警。")}</Empty></td></tr>}</tbody></Table>
      {sel && <AlertDetail a={sel} />}
    </Split>
  );
}
function AlertDetail({ a }: { a: Alert }) {
  useApp();
  const [note, setNote] = React.useState(""), dis = !can("comp"), open = a.status === "open", hi = a.risk === "high" || a.kind === "sanc";
  React.useEffect(() => setNote(""), [a.id]);
  const ref = a.ref, target = ref ? (ref.startsWith("PAY") ? { mod: "pay", sel: ref } : ref.startsWith("DEP") ? { mod: "funds", sel: ref, tab: "pix" } : null) : null;
  return (
    <Detail id="al-detail">
      <div className="mono text-[12.5px] text-ink3">{a.kind === "sanc" ? T("Triagem de sanções", "Sanctions screening", "制裁筛查") : T("Monitoramento de transações", "Transaction monitoring", "交易监控")}</div>
      <h3 className="text-[18px] font-bold leading-tight">{T("Alerta ", "Alert ", "预警 ")}{a.id}</h3>
      <Rows className="mt-2" rows={[[T("Regra", "Rule", "规则"), TA(a.rule)], [a.kind === "sanc" ? T("Favorecido", "Payee", "收款方") : T("Cliente", "Customer", "客户"), a.who], [T("Detalhe", "Detail", "详情"), TA(a.det)], [T("Valor", "Amount", "金额"), money(a.amt, a.ccy)], [T("Risco", "Risk level", "风险等级"), <Chip tone={RK[a.risk][0]}>{T(RK[a.risk][1], RK[a.risk][2], RK[a.risk][3])}</Chip>], [T("Status", "Status", "状态"), TA(AST[a.status]) + (a.by ? " · " + opName(a.by) : "")], [T("Gerado", "Raised", "生成"), when(a.at) + " · " + ago(a.at)]]} />
      {hi && open && <Msg tone="bad" className="mt-3 flex gap-2"><AlertCircle className="mt-0.5 h-4 w-4 flex-none" />{T("Decisão de risco alto exige um segundo revisor de compliance.", "High-risk decisions need a second compliance reviewer.", "高风险决定需第二位合规人员复核。")}</Msg>}
      {open && <div className="mt-4 border-t border-line pt-4">
        <div className="flex flex-wrap gap-2">
          {a.kind === "tm" && <><Btn disabled={dis} onClick={() => A.alertInfo(a.id)}>{T("Pedir informação", "Request information", "请求资料")}</Btn><Btn v="primary" disabled={dis} onClick={() => A.alertCase(a.id)}>{T("Abrir caso", "Open case", "开立案件")}</Btn></>}
          {a.kind === "sanc" && <Btn v="danger" disabled={dis} onClick={() => A.sancMatch(a.id)}>{T("Confirmar correspondência e bloquear", "Confirm match and block", "确认命中并拦截")}</Btn>}
        </div>
        <div className="mt-3 flex items-end gap-2"><Input value={note} disabled={dis} onChange={(e) => setNote(e.target.value)} placeholder={T("Por que é falso positivo?", "Why is it a false positive?", "为何为误报？")} aria-label={T("Motivo", "Reason", "原因")} /><Btn disabled={dis || !note.trim()} onClick={() => A.alertClear(a.id, note)}>{hi ? T("Encerrar (4 olhos)", "Close (4-eyes)", "关闭（四眼）") : T("Encerrar", "Close", "关闭")}</Btn></div>
        {dis && <NoteTxt>{T("Pode agir: Liu Yang e Chen Jing (compliance).", "Can act: Liu Yang and Chen Jing (compliance).", "可操作：Liu Yang 和 Chen Jing（合规）。")}</NoteTxt>}
      </div>}
      {target && <div className="mt-3"><Btn sm v="ghost" onClick={() => go({ page: "console", ...target })}>{T("Ver ", "View ", "查看 ") + ref}<ArrowRight className="h-3.5 w-3.5" /></Btn></div>}
    </Detail>
  );
}

function CasesTab() {
  const { S, UI } = useApp();
  const c0 = S.cases.find((c) => c.id === UI.sel.case), sel = c0 || S.cases[0];
  return (
    <Split>
      <Table><thead><tr><th>{T("Caso", "Case", "案件")}</th><th>{T("Quem", "Who", "对象")}</th><th>{T("Status", "Status", "状态")}</th></tr></thead>
        <tbody>{S.cases.map((c) => { const g = () => pickAndShow(() => setSel("case", c.id), "case-detail"); return (
          <tr key={c.id} className={cn("click", sel?.id === c.id && "sel")} tabIndex={0} onClick={g} onKeyDown={rowKey(g)}>
            <td className="min-w-[160px]"><b>{TA(c.title)}</b><small className="mono">{c.id}</small></td><td>{c.who}<small>{opName(c.by)} · {when(c.at)}</small></td><td>{c.status === "open" ? <Chip tone="warn">{T("aberto", "open", "处理中")}</Chip> : <Chip tone="ok">{T("encerrado", "closed", "已结案")}</Chip>}</td>
          </tr>); })}</tbody></Table>
      {sel && <CaseDetail c={sel} />}
    </Split>
  );
}
function CaseDetail({ c }: { c: Case }) {
  useApp();
  const [note, setNote] = React.useState(""), dis = !can("comp"), cust = app.S.custs.find((x) => x.id === c.cust);
  return (
    <Detail id="case-detail">
      <div className="mono text-[12.5px] text-ink3">{c.id}</div><h3 className="text-[18px] font-bold leading-tight">{TA(c.title)}</h3>
      <Rows className="mt-2" rows={[[T("Quem", "Who", "对象"), c.who + (cust?.st === "frozen" ? " · " + T("congelada", "frozen", "已冻结") : "")], [T("Aberto por", "Opened by", "立案人"), opName(c.by) + " · " + when(c.at)], ...(c.ref ? [[T("Origem", "Source", "来源"), <span className="mono">{c.ref}</span>]] as [string, React.ReactNode][] : [])]} />
      <div className="mt-3"><Notes notes={c.notes} name={opName} disabled={dis || c.status !== "open"} onAdd={(t) => A.caseNote(c.id, t)} /></div>
      {c.status === "open" && <div className="mt-3 flex items-end gap-2 border-t border-line pt-3"><Input value={note} disabled={dis} onChange={(e) => setNote(e.target.value)} placeholder={T("Conclusão", "Conclusion", "结论")} aria-label={T("Conclusão", "Conclusion", "结论")} /><Btn v="primary" disabled={dis || !note.trim()} onClick={() => { A.caseClose(c.id, note); setNote(""); }}>{T("Encerrar caso", "Close case", "结案")}</Btn></div>}
      {cust && <div className="mt-3"><Btn sm v="ghost" disabled={!can("freeze")} onClick={() => A.freezePropose(cust.id, c.id)}>{cust.st === "frozen" ? T("Propor descongelar (4 olhos)", "Propose unfreeze (4-eyes)", "提出解冻（四眼）") : T("Propor congelar (4 olhos)", "Propose freeze (4-eyes)", "提出冻结（四眼）")}</Btn></div>}
    </Detail>
  );
}
function InfoTab() {
  const { S } = useApp();
  return (
    <Table><thead><tr><th>{T("Pedido", "Request", "请求")}</th><th>{T("Cliente", "Customer", "客户")}</th><th className="hidden md:table-cell">{T("Pedido por", "Requested by", "请求人")}</th><th>{T("Status", "Status", "状态")}</th><th /></tr></thead>
      <tbody>{S.infos.map((r) => <tr key={r.id}><td className="min-w-[200px]"><b>{TA(r.what)}</b><small className="mono">{r.id}{r.ref ? " · " + r.ref : ""}</small></td><td>{r.who}</td><td className="hidden md:table-cell">{opName(r.by)}<small>{when(r.at)}</small></td>
        <td>{r.status === "awaiting" ? <Chip tone="warn">{T("aguardando", "awaiting", "等待中")} · {ago(r.at)}</Chip> : <Chip tone="ok">{T("recebido", "received", "已收到")}</Chip>}</td>
        <td className="text-right">{r.status === "awaiting" && <Btn sm v="ghost" onClick={() => A.infoReceived(r.id)}>{T("Simular resposta", "Simulate reply", "模拟回复")}</Btn>}</td></tr>)}</tbody></Table>
  );
}
