import React from "react";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, ago, clock, dueTxt, money, num } from "@/lib/i18n";
import { MODS, PARTNER_L } from "@/lib/data";
import { app, go } from "@/lib/store";
import { KST, PST, cnProjection, custName, kybScore, opName, payeeName, pendingAppr, riskLbl, type ActionItem } from "@/lib/domain";
import { Btn } from "./ui";

/** Keeps ids such as PAY-0225 on one line. */
export const nb = (s: string) => s.replace(/([A-Z]{1,4})-(\d)/g, "$1‑$2");
const PRI = ["", "bg-hot-fill text-black border-black", "bg-white text-black border-black", "border-[color:var(--outline)] text-ink2"];
type Fact = [string, React.ReactNode];

/** Where the item is handled, in words. */
function place(a: ActionItem) {
  const m = MODS.find(([k]) => k === a.go.mod);
  return m ? TA(m[1]) : a.go.page === "phases" ? T("Fases 2 e 3", "Phases 2 and 3", "阶段二与三") : a.go.page === "radar" ? T("Radar de clientes", "Prospect radar", "客户雷达") : a.go.page === "gtm" ? T("Estratégia GTM", "GTM Strategy", "GTM 策略") : a.go.page === "risk" ? T("Análise de risco", "Risk analytics", "风险分析") : T("Visão geral", "Overview", "运营总览");
}

/** What is known about an item, read from the same records its module shows. */
function facts(a: ActionItem): Fact[] {
  const S = app.S, { mod, sel, tab } = a.go, ref = (id: string): Fact => [T("Referência", "Reference", "编号"), <span className="mono whitespace-nowrap">{id}</span>];
  const k = mod === "kyb" ? S.kyb.find((x) => x.id === sel) : undefined;
  if (k) { const s = kybScore(k); return [
    [T("Pontuação de risco", "Risk score", "风险评分"), s.total + T(" de 100, ", " of 100, ", "/100，") + riskLbl(s.tier)],
    ...s.f.filter((x) => x.p > 0 || x.l[1] === "Sanctions screening").map((x): Fact => [TA(x.l), x.l[1] === "Pending documents" ? num(k.docs.filter((d) => d.st !== "ok").length) : TA(x.v)]),
    [T("Situação", "Status", "状态"), T(KST[k.status][1], KST[k.status][2], KST[k.status][3])], [T("Prazo", "Deadline", "期限"), dueTxt(k.due)], ref(k.id)]; }
  const e = mod === "exc" ? S.exceptions.find((x) => x.id === sel) : undefined, p = S.payments.find((x) => x.id === (e ? e.ref : mod === "pay" ? sel : ""));
  if (e || p) return [
    ...(p ? [[T("Cliente", "Customer", "客户"), custName(p.cust)], [T("Favorecido", "Payee", "收款方"), payeeName(p)]] as Fact[] : []),
    [T("Valor", "Amount", "金额"), e ? money(e.amt, e.ccy) : money(p!.amt, p!.ccy)],
    ...(p ? [[T("Situação do pagamento", "Payment status", "付款状态"), T(PST[p.status][1], PST[p.status][2], PST[p.status][3])]] as Fact[] : []),
    [T("Aberto há", "Open for", "已持续"), ago((e || p!).at)],
    ...(e ? [[T("Responsável", "Owner", "负责人"), e.owner ? opName(e.owner) : T("sem responsável", "unassigned", "未分配")]] as Fact[] : []),
    ref(e ? e.ref : p!.id)];
  const al = mod === "comp" ? S.alerts.find((x) => x.id === sel) : undefined;
  if (al) return [[T("Valor", "Amount", "金额"), money(al.amt, al.ccy)], [T("Detalhe", "Detail", "详情"), TA(al.det)], ...(al.score != null ? [[T("Similaridade do nome", "Name similarity", "名称相似度"), num(al.score, 2)]] as Fact[] : []), [T("Aberto há", "Open for", "已持续"), ago(al.at)], ref(al.id)];
  const px = mod === "funds" && tab === "pix" ? S.pix.find((x) => x.id === sel) : undefined;
  if (px) return [[T("Pagador", "Payer", "付款人"), px.payer], [T("Valor", "Amount", "金额"), money(px.brl, "BRL")], [T("Recebido há", "Received", "已收到"), ago(px.at)], ref(px.id)];
  const x = pendingAppr().find((q) => a.t.endsWith(TA(q.what)));
  if (x) return [[T("Pedido por", "Requested by", "申请人"), opName(x.by)], [T("Pedido há", "Requested", "申请于"), ago(x.at)], ...(x.why ? [[T("Motivo", "Reason", "原因"), x.why]] as Fact[] : []), [T("Regra", "Rule", "规则"), T("outra pessoa precisa aprovar", "someone else must approve", "须由另一人批准")]];
  if (mod === "funds") { const pj = cnProjection(), c = S.partners.cn; return [[T("Saldo", "Balance", "余额"), money(c.cny, "CNY")], [T("Repasses pendentes", "Pending payouts", "待付款项"), money(pj.pend, "CNY")], [T("Linha de segurança", "Safety line", "安全线"), money(c.safety, "CNY")], [T("Cruza a linha às", "Crosses the line at", "跌破时间"), clock(pj.at)], [T("Parceiro", "Partner", "合作方"), TA(PARTNER_L.cn)]]; }
  const es = a.go.page === "phases" ? S.escrows.find((q) => q.id === sel) : undefined;
  if (es) return [[T("Comprador", "Buyer", "买方"), custName(es.cust)], [T("Valor", "Amount", "金额"), money(es.amt, es.ccy)], [T("Prazo", "Deadline", "期限"), dueTxt(es.due)], ref(es.id)];
  return [];
}

/** The day's work: filter by priority, pick an item, read what is known, act. On a phone the list and the item are two steps. */
export function Queue({ items, listen }: { items: ActionItem[]; listen?: React.ReactNode }) {
  const count = (p: number) => items.filter((a) => a.pri === p).length;
  const [want, setWant] = React.useState(1), [picked, setPicked] = React.useState(""), [open, setOpen] = React.useState(false);
  const back = React.useRef<HTMLButtonElement>(null);
  if (!items.length) return <p className="flex items-center gap-3 rounded-[28px] bg-sunk p-7 text-[16px]"><ShieldCheck className="h-6 w-6" />{T("Filas, exceções e conciliação em dia.", "Queues, exceptions and reconciliation are up to date.", "队列、异常和对账均已处理完毕。")}</p>;
  const pri = want && !count(want) ? 0 : want, list = items.filter((a) => !pri || a.pri === pri);
  const i = Math.max(0, list.findIndex((a) => a.t === picked)), a = list[i], rows = facts(a);
  const pick = (t: string) => { setPicked(t); setOpen(true); if (matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => { document.getElementById("s-actions")?.scrollIntoView({ block: "start" }); back.current?.focus({ preventScroll: true }); }); };
  return (
    <section id="s-actions" className="scroll-mt-20" aria-label={T("Itens que pedem ação", "Items needing action", "待处理事项")}>
      <div role="group" aria-label={T("Filtrar por prioridade", "Filter by priority", "按优先级筛选")} className={cn("mb-4 flex-wrap items-center gap-2 lg:flex", open ? "hidden" : "flex")}>
        {[1, 2, 3, 0].map((p) => { const n = p ? count(p) : items.length; return <button key={p} type="button" disabled={!n} aria-pressed={pri === p} onClick={() => { setWant(p); setPicked(""); }}
          className={cn("h-12 rounded-full border-[1.5px] px-[18px] text-[15px] font-semibold disabled:opacity-40", pri === p ? "border-brand-ink bg-brand text-brand-ink" : "border-[color:var(--outline)] hover:bg-sunk")}>{(p ? T("Prioridade ", "Priority ", "优先级 ") + p : T("Todas", "All", "全部")) + " (" + n + ")"}</button>; })}
        {listen}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_412px]">
        <ol className={cn("flex-col gap-0.5 lg:flex lg:max-h-[640px] lg:overflow-y-auto lg:[scrollbar-width:thin]", open ? "hidden" : "flex")}>
          {list.map((x, j) => { const on = j === i; return (
            <li key={x.t + j}><button type="button" aria-pressed={on} onClick={() => pick(x.t)} className={cn("flex min-h-[68px] w-full items-center gap-4 rounded-2xl px-4 py-2.5 text-left", on ? "lg:bg-brand lg:text-brand-ink" : "hover:bg-sunk")}>
              <span className={cn("fig grid h-7 w-7 flex-none place-items-center rounded-full border-[1.5px] text-[14px] font-bold", PRI[x.pri])} aria-label={T("Prioridade ", "Priority ", "优先级 ") + x.pri}>{x.pri}</span>
              <span className="min-w-0 flex-1"><b className="block text-[16px] font-semibold leading-snug">{nb(x.t)}</b><span className={cn("block text-[14px] leading-snug", on ? "text-ink2 lg:text-[#3a3830]" : "text-ink2")}>{nb(x.d)}</span></span>
              <ChevronRight className="h-5 w-5 flex-none lg:hidden" aria-hidden="true" />
            </button></li>); })}
        </ol>
        <article aria-live="polite" className={cn("flex-col gap-5 rounded-[28px] bg-sunk p-5 sm:p-7 lg:sticky lg:top-20 lg:flex", open ? "flex" : "hidden")}>
          <button ref={back} type="button" onClick={() => setOpen(false)} className="-ml-1 flex h-11 items-center gap-1 self-start pr-3 text-[15px] font-semibold underline underline-offset-4 lg:hidden"><ChevronLeft className="h-5 w-5" />{T("Voltar para a lista", "Back to the list", "返回列表")}</button>
          <div>
            <p className="text-[14px] text-ink2">{place(a)}, {T("prioridade ", "priority ", "优先级 ") + a.pri}</p>
            <h2 className="mt-1 text-[26px] font-bold leading-[1.2] [overflow-wrap:anywhere]" data-nav={T("Item escolhido", "Selected item", "所选事项")}>{nb(a.t)}</h2>
            <p className="mt-1.5 text-[16px] leading-normal">{nb(a.d)}</p>
          </div>
          {rows.length > 0 && <dl>{rows.map(([l, v], j) => <div key={j} className="flex justify-between gap-4 border-t border-line py-2.5 text-[15px]"><dt className="flex-none text-ink2">{l}</dt><dd className="min-w-0 text-right font-semibold [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>}
          <Btn v="primary" className="h-auto min-h-14 whitespace-normal px-6 py-3 text-[17px] font-bold" onClick={() => go(a.go)}>{T("Abrir em ", "Open in ", "打开：") + place(a)}<ArrowRight className="h-5 w-5 flex-none" /></Btn>
          {list.length > 1 && <Btn v="ghost" className="text-ink" onClick={() => setPicked(list[(i + 1) % list.length].t)}>{T("Ver próximo item", "See next item", "查看下一项")}</Btn>}
        </article>
      </div>
    </section>
  );
}
