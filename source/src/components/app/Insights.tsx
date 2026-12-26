import React from "react";
import { ChevronRight, Lightbulb, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, dueTxt, money, pct } from "@/lib/i18n";
import { go, useApp, type GoTo } from "@/lib/store";
import { actions, excOpen, fxBook, goMod, inFlight, kybOpen, pendingAppr } from "@/lib/domain";

export interface Ins { tone: "bad" | "warn" | "info" | "ok"; t: string; go?: GoTo }
const TONE: Record<Ins["tone"], [string, string]> = {
  bad: ["bg-hot-fill text-black", "!"],
  warn: ["bg-warn-fill text-black", "!"],
  info: ["bg-ink text-bg", "i"],
  ok: ["bg-ok-fill text-white", "✓"],
};

/** "How to use this page" tip from the original panel; dismissed per page and remembered in this browser. */
export function HowTo({ id, children }: { id: string; children: React.ReactNode }) {
  const key = "nxp-tip-" + id;
  const [off, setOff] = React.useState(() => { try { return localStorage.getItem(key) === "1"; } catch { return false; } });
  if (off) return null;
  return (
    <div className="mb-4 flex items-start gap-3 rounded-xl border border-line bg-sunk px-3.5 py-3 text-[13.5px] leading-relaxed text-ink2">
      <Lightbulb className="mt-0.5 h-4 w-4 flex-none text-s4" />
      <p className="min-w-0 flex-1"><b className="text-ink">{T("Como usar esta página. ", "How to use this page. ", "如何使用本页。")}</b>{children}</p>
      <button type="button" aria-label={T("Fechar dica", "Close tip", "关闭提示")} onClick={() => { setOff(true); try { localStorage.setItem(key, "1"); } catch { /* storage unavailable */ } }} className="-mr-1 grid h-7 w-7 flex-none place-items-center rounded-md text-ink3 hover:bg-panel hover:text-ink"><X className="h-4 w-4" /></button>
    </div>
  );
}

/** Live insight strip: three findings computed from the current data, each a shortcut to where it is handled. */
export function Insights({ items, className }: { items: Ins[]; className?: string }) {
  return (
    <div className={cn("mb-6 grid gap-2 lg:grid-cols-3", className)} role="list" aria-label={T("Destaques ao vivo", "Live insights", "实时洞察")}>
      {items.map((x, i) => {
        const inner = <>
          <span data-tone={x.tone} className={cn("grid h-6 w-6 flex-none place-items-center rounded-full text-[12px] font-bold", TONE[x.tone][0])}>{TONE[x.tone][1]}</span>
          <span className="min-w-0 flex-1 text-[13.5px] leading-snug">{x.t}</span>
          {x.go && <ChevronRight className="h-4 w-4 flex-none text-ink3 transition group-hover:translate-x-0.5 group-hover:text-ink" />}
        </>;
        return x.go
          ? <button key={i} role="listitem" type="button" onClick={() => go(x.go!)} className="group flex items-start gap-2.5 rounded-xl border border-line bg-panel px-3.5 py-3 text-left transition hover:border-ink">{inner}</button>
          : <div key={i} role="listitem" className="flex items-start gap-2.5 rounded-xl border border-line bg-panel px-3.5 py-3">{inner}</div>;
      })}
    </div>
  );
}

export function OverviewInsights() {
  const { S } = useApp();
  const acts = actions(), bk = fxBook(), diffs = S.diffs.filter((d) => d.status !== "resolved").length;
  return (
    <>
      <HowTo id="overview">{T("Comece pelos itens que pedem ação e siga os atalhos até o módulo certo. Troque o operador no topo para testar permissões por papel e a regra de duas pessoas.", "Start with the items needing action and follow the shortcuts to the right module. Switch operator at the top to test role-based permissions and the two-person rule.", "先处理待办事项，并通过快捷方式进入对应模块。在顶部切换操作员，可测试基于角色的权限和双人复核规则。")}</HowTo>
      <Insights items={[
        acts.length ? { tone: "bad", t: T(acts.length + " itens pedem ação; primeiro: " + acts[0].t, acts.length + " items need action; first: " + acts[0].t, acts.length + " 项待处理；首项：" + acts[0].t), go: acts[0].go } : { tone: "ok", t: T("Nada pendente agora.", "Nothing pending right now.", "当前没有待办。") },
        { tone: bk.E > 0 ? "warn" : "ok", t: T("Exposição cambial: " + money(bk.E, "CNY") + " a taxas travadas em " + bk.fl.length + " pagamentos em trânsito.", "FX exposure: " + money(bk.E, "CNY") + " at locked rates across " + bk.fl.length + " payments in flight.", "汇率敞口：" + bk.fl.length + " 笔在途付款按锁定汇率共 " + money(bk.E, "CNY") + "。"), go: goMod("fx") },
        { tone: diffs ? "warn" : "ok", t: diffs ? T(diffs + " diferenças de conciliação isoladas.", diffs + " reconciliation differences isolated.", "已隔离 " + diffs + " 项对账差异。") : T("Conciliação sem diferenças.", "Reconciliation has no differences.", "对账无差异。"), go: goMod("funds", undefined, "recon") },
      ]} />
    </>
  );
}

export function BuyerInsights() {
  const { S } = useApp();
  const ss = S.sess, c = S.custs.find((x) => x.id === ss.cust), k = c ? S.kyb.find((x) => x.cust === c.id) : undefined, lp = ss.lastPay ? S.payments.find((p) => p.id === ss.lastPay) : undefined, r = S.routes["BRL-USD"];
  const PS: Record<string, [string, string, string]> = { processing: ["em processamento", "processing", "处理中"], completed: ["concluído", "completed", "已完成"], review: ["em revisão", "under review", "审核中"], docs: ["documentos pendentes", "documents needed", "待补件"] };
  return (
    <>
      <HowTo id="buyer">{T("Siga os passos em ordem. Enviar o KYB cria um caso real na fila do console: aprove lá e o app libera a conta em USD na hora.", "Follow the steps in order. Submitting KYB creates a real case in the console queue: approve it there and the app unlocks the USD account immediately.", "按顺序完成各步骤。提交 KYB 会在控制台队列中生成真实案件：在那里批准后，应用会立即开通 USD 账户。")}</HowTo>
      <Insights items={[
        !c || ss.ob ? { tone: "info", t: T("Comece pelo passo 1: a verificação da empresa acontece uma vez.", "Start with step 1: business verification happens once.", "从第 1 步开始：企业验证只需做一次。") }
          : k && ["pending", "second", "info"].indexOf(k.status) >= 0 ? { tone: "warn", t: T("Seu KYB (" + k.id + ") aguarda o console.", "Your KYB (" + k.id + ") is waiting on the console.", "您的 KYB（" + k.id + "）正等待控制台处理。"), go: { page: "console", mod: "kyb", sel: k.id } }
          : { tone: "ok", t: T("Empresa verificada: conta em USD liberada (" + c.name + ").", "Business verified: USD account unlocked (" + c.name + ").", "企业已验证：USD 账户已开通（" + c.name + "）。") },
        { tone: "info", t: T("Cotação de aporte válida por " + Math.round(S.quoteSec / 60) + " min; spread " + pct(r.spread, 2) + ", tarifa " + money(r.fee, "BRL") + ".", "Funding quote valid for " + Math.round(S.quoteSec / 60) + " min; spread " + pct(r.spread, 2) + ", fee " + money(r.fee, "BRL") + ".", "充值报价有效期 " + Math.round(S.quoteSec / 60) + " 分钟；点差 " + pct(r.spread, 2) + "，费用 " + money(r.fee, "BRL") + "。"), go: goMod("fx") },
        lp ? { tone: lp.status === "completed" ? "ok" : lp.status === "processing" ? "info" : "warn", t: T("Seu último pagamento " + lp.id + ": " + TA(PS[lp.status] || [lp.status, lp.status, lp.status]) + ".", "Your last payment " + lp.id + ": " + TA(PS[lp.status] || [lp.status, lp.status, lp.status]) + ".", "您最近的付款 " + lp.id + "：" + TA(PS[lp.status] || [lp.status, lp.status, lp.status]) + "。"), go: { page: "console", mod: "pay", sel: lp.id } }
          : { tone: "info", t: T("Nenhum pagamento seu ainda: os passos 3 a 8 se repetem a cada pagamento.", "No payment of yours yet: steps 3 to 8 repeat for each payment.", "您还没有付款：第 3 至 8 步每次付款都会重复。") },
      ]} />
    </>
  );
}

export function ConsoleInsights() {
  useApp();
  const open = kybOpen(), ex = excOpen().length, fl = inFlight().length, lim = pendingAppr("lim").length + pendingAppr("tier").length;
  return (
    <>
      <HowTo id="console">{T("Escolha um módulo. Cada decisão muda os mesmos dados que a visão geral e o app usam e entra na trilha de auditoria. A análise de risco de cada módulo fica logo abaixo da operação.", "Pick a module. Every decision changes the same data the overview and the buyer app use, and is recorded in the audit log. Each module's risk analytics sit right below its operations.", "选择一个模块。每个决定都会改变总览和买方应用使用的同一份数据，并记入审计日志。各模块的风险分析位于操作区下方。")}</HowTo>
      <Insights items={[
        open.length ? { tone: open[0].risk === "high" ? "bad" : "warn", t: T("Fila de KYB: " + open.length + " casos; o mais urgente (" + open[0].co + ") " + dueTxt(open[0].due) + ".", "KYB queue: " + open.length + " cases; the most urgent (" + open[0].co + ") is " + dueTxt(open[0].due) + ".", "KYB 队列：" + open.length + " 个案件；最紧急的（" + open[0].co + "）" + dueTxt(open[0].due) + "。"), go: { page: "console", mod: "kyb", sel: open[0].id } } : { tone: "ok", t: T("Fila de KYB vazia.", "KYB queue is empty.", "KYB 队列为空。") },
        { tone: ex ? "warn" : "ok", t: T(fl + " pagamentos em trânsito e " + ex + " exceções em aberto.", fl + " payments in flight and " + ex + " open exceptions.", fl + " 笔在途付款，" + ex + " 项未结异常。"), go: { page: "console", mod: ex ? "exc" : "pay" } },
        { tone: lim ? "warn" : "info", t: lim ? T(lim + " mudança(s) de limite aguardam revisão de outra pessoa.", lim + " limit change(s) waiting for another person's review.", lim + " 项限额变更等待他人复核。") : T("Mudanças importantes de limite só valem após revisão.", "Important limit changes take effect only after review.", "重要的限额变更须经复核后才生效。"), go: { page: "console", mod: "limits" } },
      ]} />
    </>
  );
}

export function PhasesInsights() {
  const { S } = useApp();
  const dis = S.escrows.filter((e) => e.status === "dispute").length, rel = pendingAppr("esc").length, done = S.payments.filter((p) => p.status === "completed").length;
  return (
    <>
      <HowTo id="phases">{T("As fases 2 e 3 não são o foco de hoje: o modelo de escrow está sendo fechado com parceiros e o crédito está planejado. O espaço abaixo é uma prévia funcional.", "Phases 2 and 3 are not today's focus: the escrow model is being finalised with partners and credit is planned. The workspace below is a working preview.", "阶段二和三并非今天的重点：托管模式正与合作方敲定，信贷尚在规划。下方工作区为可操作的预览。")}</HowTo>
      <Insights items={[
        { tone: "info", t: T("Escrow: o modelo exato ainda está sendo fechado com parceiros.", "Escrow: the exact model is still being finalised with partners.", "托管：具体模式仍在与合作方敲定。") },
        { tone: dis || rel ? "warn" : "ok", t: T(dis + " em disputa e " + rel + " liberações aguardando a 2ª aprovação.", dis + " in dispute and " + rel + " releases awaiting the 2nd approval.", dis + " 笔争议，" + rel + " 笔放款待第二人批准。"), go: { page: "phases", sec: "s-escws" } },
        { tone: "info", t: T(done + " pagamentos verificados concluídos já formam o histórico que a fase 3 vai usar.", done + " completed verified payments already form the trade record Phase 3 will use.", done + " 笔已完成的核验付款已构成阶段三将使用的交易记录。") },
      ]} />
    </>
  );
}
