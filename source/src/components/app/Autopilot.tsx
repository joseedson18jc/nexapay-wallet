import React from "react";
import { ArrowRight, Bot, Check, KeyRound, Play, Square, Undo2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, ago, dueTxt, when, aiWho } from "@/lib/i18n";
import { go, setUI, useApp } from "@/lib/store";
import { areaGo } from "@/lib/domain";
import { NOT_CONFIGURED, aiAgent, aiFull, aiOff, modelName, setAi, useAi, type Pilot } from "@/lib/claude";
import { KPIS, approve, areaTxt, closeAlert, doneTask, ops, progress, reject, setGoal, sevTxt, undo, type AiAct } from "@/lib/aiops";
import { runPilot, stopRun, usePilot } from "@/lib/autopilot";
import { Btn, Chip, NumIn, MoreHead, Panel, Seg, Tabs } from "./ui";

const SEV_TONE = { high: "bad", medium: "warn", low: "info" } as const;
const ST_TONE = { applied: "ok", proposed: "info", undone: "mute", rejected: "mute", failed: "bad" } as const;
const stTxt = (s: AiAct["st"]) => ({ applied: T("aplicado", "applied", "已应用"), proposed: T("proposta", "proposed", "待批准"), undone: T("desfeito", "undone", "已撤销"), rejected: T("rejeitado", "rejected", "已拒绝"), failed: T("recusado pelas regras", "blocked by the rules", "被规则拦截") }[s]);
const modeTxt = (m: Pilot) => ({ off: T("Desligado", "Off", "关闭"), suggest: T("Sugerir", "Suggest", "建议"), act: T("Agir sozinho", "Act on its own", "自主执行") }[m]);

/** Claude's autonomous operations co-pilot on the Overview: goals, its alerts and tasks, and everything it changed. */
export function AutopilotPanel() {
  useApp();
  const ai = useAi(), ps = usePilot(), o = ops(), sched = aiFull(ai), full = aiAgent(ai), off = aiOff(ai);
  const [tab, setTab] = React.useState<"goals" | "alerts" | "tasks" | "log">("goals");
  const openA = o.alerts.filter((a) => a.st === "open"), openT = o.tasks.filter((t) => t.st === "open"), props = o.log.filter((a) => a.st === "proposed");
  const lastRun = o.runs.find((r) => r.trigger === "auto" || r.trigger === "manual");
  const next = ai.pilot !== "off" && sched && !ps.stopped ? Math.max(0, (o.last || 0) + ai.pilotEvery * 60e3 - Date.now()) : null;
  React.useEffect(() => { if (props.length && tab === "goals") setTab("log"); }, [props.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const status = off ? NOT_CONFIGURED()
    : !full ? T("Conecte uma chave da API para o Claude agir sozinho.", "Connect an API key so Claude can act on its own.", "连接 API 密钥后，Claude 即可自主行动。")
    : ps.busy && ps.kind === "pilot" ? T("Claude está revisando a operação agora…", "Claude is reviewing the operation now…", "Claude 正在审视运营…")
    : !sched ? T("No claude.ai, toque em Revisar agora: as revisões automáticas rodam no site do GitHub ou da Vercel.", "On claude.ai, tap Review now: scheduled reviews run on the GitHub or Vercel site.", "在 claude.ai 中请点击“立即审视”：定时审视在 GitHub 或 Vercel 站点上运行。")
    : (lastRun ? T("Última revisão ", "Last review ", "上次审视 ") + ago(lastRun.at) + T(" atrás", " ago", "前") : T("Ainda sem revisão", "No review yet", "尚未审视")) + (next != null ? " · " + T("próxima em ~", "next in ~", "下次约 ") + Math.ceil(next / 60e3) + " min" : "") + " · " + modelName(ai.model);
  return (
    <section id="s-pilot" className="scroll-mt-20">
      <MoreHead listen="o-pilot" label={T("Piloto automático do Claude", "Claude autopilot", "Claude 自动驾驶")} note={status}
        right={full ? <div className="flex flex-wrap items-center gap-2">
          <Seg size="sm" value={ai.pilot} onChange={(v) => setAi({ pilot: v })} options={(["off", "suggest", "act"] as Pilot[]).map((m) => [m, modeTxt(m)] as [Pilot, string])} />
          {ps.busy && ps.kind === "pilot" ? <Btn sm onClick={stopRun}><Square className="h-3.5 w-3.5" />{T("Parar", "Stop", "停止")}</Btn> : <Btn sm v="primary" disabled={ps.busy} onClick={() => runPilot("manual")}><Play className="h-3.5 w-3.5" />{T("Revisar agora", "Review now", "立即审视")}</Btn>}
        </div> : undefined} />
      <Panel pad={false}>
        {off ? <div className="flex items-start gap-3 p-4 sm:p-5"><Bot className="mt-0.5 h-5 w-5 flex-none text-ink3" /><div className="text-[13.5px] leading-relaxed text-ink2"><b className="text-ink">{NOT_CONFIGURED()}</b><br />{T("O painel funciona normalmente; as partes de IA ligam quando a chave for adicionada no servidor.", "The dashboard works normally; the AI parts switch on once the key is added on the server.", "面板照常运行；服务器添加密钥后，AI 功能即会开启。")}</div></div>
          : !full ? <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"><div className="flex items-start gap-3"><Bot className="mt-0.5 h-5 w-5 flex-none text-s7" /><p className="max-w-[62ch] text-[13.5px] leading-relaxed text-ink2">{T("Com uma chave da API, o Claude revisa a operação de tempos em tempos e ajusta metas, abre alertas, cria tarefas e calibra a previsão sozinho, com tudo registrado e reversível.", "With an API key, Claude reviews the operation from time to time and adjusts goals, raises alerts, adds tasks and tunes the forecast on its own, all logged and reversible.", "配置 API 密钥后，Claude 会定期审视运营，自主调整目标、发出预警、创建任务并校准预测，全部留痕且可撤销。")}</p></div><Btn v="primary" onClick={() => setUI({ dlg: "ai" })}><KeyRound className="h-4 w-4" />{T("Configurar IA", "Set up AI", "设置 AI")}</Btn></div>
          : null}
        {(ps.busy && ps.kind === "pilot") || ps.err ? <div className="border-b border-line px-4 py-3 sm:px-5">
          {ps.err ? <p className="text-[13px] text-hot">{ps.err}</p> : <>
            <div className="mb-2 h-1.5 overflow-hidden rounded bg-sunk"><div className="ai-stripe h-full w-1/3 animate-pulse rounded" /></div>
            <div className="flex flex-wrap gap-1.5">{ps.events.map((e, i) => e.type === "tool" ? <Chip key={i} tone={e.out.ok ? "ok" : "bad"}>{e.name}</Chip> : e.type === "search" ? <Chip key={i} tone="info">🔎 {e.query}</Chip> : null)}</div>
            {ps.live && <p className="mt-2 text-[13px] leading-relaxed text-ink2">{ps.live}</p>}
          </>}
        </div> : null}
        <div className="px-4 pt-3 sm:px-5">
          <Tabs value={tab} onChange={setTab} className="mb-0" items={[["goals", T("Metas", "Goals", "目标")], ["alerts", T("Alertas", "Alerts", "预警"), openA.length], ["tasks", T("Tarefas", "Tasks", "任务"), openT.length], ["log", T("Atividade", "Activity", "动态"), props.length || undefined]]} />
        </div>
        {tab === "goals" && <ul className="divide-y divide-line">{KPIS.map((k) => {
          const g = o.goals[k.k], v = k.get(), p = g ? progress(k, g.target) : 0, met = p >= 1;
          return <li key={k.k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:px-5">
            <button type="button" onClick={() => go(k.go)} className="min-w-0 text-left"><div className="truncate text-[13.5px] font-medium">{T(k.l[0], k.l[1], k.l[2])}</div><div className="text-[12px] text-ink3">{T("agora ", "now ", "当前 ") + k.fmt(v)}{g?.by === "AI" && <span className="ml-1.5 font-semibold text-s7" title={g.why}>✦ {aiWho()} · {ago(g.at)}</span>}</div></button>
            <div className="order-3 col-span-2 flex items-center gap-2 sm:order-none sm:col-span-1" title={g?.why || undefined}><div className="h-1.5 flex-1 overflow-hidden rounded bg-sunk"><div className={cn("h-full rounded transition-[width] duration-700", met ? "bg-ok-fill" : p > 0.8 ? "bg-warn-fill" : "bg-hot-fill")} style={{ width: Math.max(3, p * 100) + "%" }} /></div><span className="w-10 text-right text-[12px] tabular-nums text-ink3">{Math.round(p * 100)}%</span></div>
            <label className="flex items-center gap-1.5 text-[12px] text-ink3">{k.dir === "up" ? "≥" : "≤"}<NumIn value={g ? g.target : 0} min={k.lo} max={k.hi} step={k.k === "usd_volume" || k.k === "fx_var" ? 100 : 0.5} onCommit={(n) => setGoal(k.k, n)} label={T("Meta", "Goal", "目标")} className="h-9 w-32 text-[13px]" /></label>
          </li>; })}</ul>}
        {tab === "alerts" && (openA.length ? <ul className="divide-y divide-line">{openA.map((a) => <li key={a.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
          <Chip tone={SEV_TONE[a.sev]}>{sevTxt(a.sev)}</Chip>
          <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold leading-snug">{a.title}</div><div className="mt-0.5 text-[13px] leading-snug text-ink2">{a.detail}</div><div className="mt-1 text-[11.5px] text-ink3">✦ {aiWho()} · {when(a.at)} · {areaTxt(a.area)} · {a.id}</div></div>
          <div className="flex flex-none flex-col gap-1 sm:flex-row"><Btn sm v="ghost" onClick={() => go(areaGo(a.area, a.ref))}>{T("Abrir", "Open", "打开")}<ArrowRight className="h-3.5 w-3.5" /></Btn><Btn sm onClick={() => closeAlert(a.id)}><Check className="h-3.5 w-3.5" />{T("Fechar", "Close", "关闭")}</Btn></div>
        </li>)}</ul> : <p className="px-5 py-6 text-center text-[13.5px] text-ink3">{T("Nenhum alerta do Claude em aberto.", "No open alerts from Claude.", "Claude 暂无未结预警。")}</p>)}
        {tab === "tasks" && (openT.length ? <ul className="divide-y divide-line">{openT.map((t) => <li key={t.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
          <span className={cn("mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full text-[12px] font-bold", t.pri === 1 ? "bg-hot-fill text-white" : t.pri === 2 ? "bg-brand text-brand-ink" : "bg-sunk text-ink2 ring-1 ring-line2")}>{t.pri}</span>
          <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold leading-snug">{t.title}</div><div className="mt-0.5 text-[13px] leading-snug text-ink2">{t.detail}</div><div className="mt-1 text-[11.5px] text-ink3">✦ {aiWho()} · {dueTxt(t.due)} · {areaTxt(t.area)}</div></div>
          <div className="flex flex-none flex-col gap-1 sm:flex-row"><Btn sm v="ghost" onClick={() => go(areaGo(t.area))}>{T("Abrir", "Open", "打开")}<ArrowRight className="h-3.5 w-3.5" /></Btn><Btn sm onClick={() => doneTask(t.id)}><Check className="h-3.5 w-3.5" />{T("Feita", "Done", "完成")}</Btn></div>
        </li>)}</ul> : <p className="px-5 py-6 text-center text-[13.5px] text-ink3">{T("Nenhuma tarefa do Claude em aberto.", "No open tasks from Claude.", "Claude 暂无未结任务。")}</p>)}
        {tab === "log" && <div className="max-h-[440px] overflow-y-auto">
          {o.log.length ? <ul className="divide-y divide-line">{o.log.slice(0, 60).map((a) => <li key={a.id} className="flex items-start gap-3 px-4 py-2.5 sm:px-5">
            <span className="mt-0.5 w-12 flex-none text-[11.5px] tabular-nums text-ink3">{when(a.at)}</span>
            <div className="min-w-0 flex-1"><div className="text-[13.5px] leading-snug">{a.sum}</div>{(a.why || a.err) && <div className="mt-0.5 text-[12px] leading-snug text-ink3">{a.err || a.why}</div>}</div>
            <Chip tone={ST_TONE[a.st]}>{stTxt(a.st)}</Chip>
            {a.st === "applied" && <Btn sm v="ghost" onClick={() => undo(a.id)} aria-label={T("Desfazer", "Undo", "撤销")}><Undo2 className="h-3.5 w-3.5" /></Btn>}
            {a.st === "proposed" && <span className="flex gap-1"><Btn sm v="primary" onClick={() => approve(a.id)}><Check className="h-3.5 w-3.5" />{T("Aplicar", "Apply", "应用")}</Btn><Btn sm v="ghost" onClick={() => reject(a.id)} aria-label={T("Rejeitar", "Reject", "拒绝")}><X className="h-3.5 w-3.5" /></Btn></span>}
          </li>)}</ul> : <p className="px-5 py-6 text-center text-[13.5px] text-ink3">{T("Nada ainda. As mudanças do Claude aparecem aqui, com o motivo e um botão para desfazer.", "Nothing yet. Claude's changes show here, with the reason and an undo button.", "暂无记录。Claude 的更改会显示在这里，附原因和撤销按钮。")}</p>}
          {lastRun?.note && <p className="border-t border-line px-4 py-3 text-[12.5px] leading-relaxed text-ink2 sm:px-5"><b className="text-s7">✦ {aiWho()}:</b> {lastRun.note}</p>}
        </div>}
      </Panel>
    </section>
  );
}
