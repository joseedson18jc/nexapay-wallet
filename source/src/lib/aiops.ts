/**
 * What the Claude autopilot can change, and the record of what it changed.
 * Every change goes through apply(): it is checked against hard bounds, written to the audit trail as "Claude",
 * kept in an activity log with what it replaced, and can be undone. In "suggest" mode it is stored as a proposal
 * that a person applies or rejects. The autopilot never moves money, approves anything or touches four-eyes items.
 */
import { D, H, T, TA, money, num, pct, type L3, aiWho } from "./i18n";
import { app, commit, log, type GoTo } from "./store";
import { AREAS, cnProjection, overview, type Area } from "./domain";
import { officialVaR } from "./forecast";

// ========== KPIs ==========
export type KpiK = "pay_count" | "usd_volume" | "cny_share" | "kyb_queue" | "exceptions" | "in_flight_min" | "cn_buffer_h" | "recon_rate" | "fx_var";
export interface Kpi { k: KpiK; l: L3; dir: "up" | "down"; lo: number; hi: number; get: () => number; fmt: (v: number) => string; go: GoTo; def: () => number }
const usd = (v: number) => money(v, "USD");
export const KPIS: Kpi[] = [
  { k: "pay_count", l: ["Pagamentos hoje", "Payments today", "今日付款笔数"], dir: "up", lo: 0, hi: 100000, get: () => overview().n, fmt: (v) => num(v), go: { page: "console", mod: "pay" }, def: () => Math.round(app.S.base.yday.n * 1.05) },
  { k: "usd_volume", l: ["Volume pago hoje (USD)", "Volume paid today (USD)", "今日付款额（USD）"], dir: "up", lo: 0, hi: 1e9, get: () => overview().usd, fmt: usd, go: { page: "console", mod: "pay" }, def: () => Math.round(app.S.base.yday.usd * 1.05 / 1000) * 1000 },
  { k: "cny_share", l: ["Participação de pagamentos em CNY", "Share of payments in CNY", "CNY 付款占比"], dir: "up", lo: 0, hi: 100, get: () => overview().mixCny, fmt: (v) => pct(v, 1), go: { page: "console", mod: "fx" }, def: () => 45 },
  { k: "kyb_queue", l: ["Fila de KYB aberta", "Open KYB queue", "待审 KYB"], dir: "down", lo: 0, hi: 500, get: () => overview().kyb, fmt: (v) => num(v), go: { page: "console", mod: "kyb" }, def: () => 3 },
  { k: "exceptions", l: ["Exceções abertas", "Open exceptions", "未结异常"], dir: "down", lo: 0, hi: 500, get: () => overview().exc, fmt: (v) => num(v), go: { page: "console", mod: "exc" }, def: () => 1 },
  { k: "in_flight_min", l: ["Maior tempo em processamento (min)", "Longest time in processing (min)", "最长处理时长（分钟）"], dir: "down", lo: 1, hi: 1440, get: () => overview().longest, fmt: (v) => num(v) + " min", go: { page: "console", mod: "pay" }, def: () => 15 },
  { k: "cn_buffer_h", l: ["Folga até a linha de segurança CNY (h)", "Hours to the CNY safety line", "距 CNY 安全线（小时）"], dir: "up", lo: 0, hi: 240, get: () => cnProjection().hrs, fmt: (v) => num(v, 1) + " h", go: { page: "console", mod: "funds", tab: "bal" }, def: () => 8 },
  { k: "recon_rate", l: ["Taxa de conciliação", "Reconciliation rate", "对账匹配率"], dir: "up", lo: 0, hi: 100, get: () => app.S.base.recon.rate, fmt: (v) => pct(v, 1), go: { page: "console", mod: "funds", tab: "recon" }, def: () => 99.5 },
  { k: "fx_var", l: ["VaR cambial da carteira (USD)", "FX VaR of the locked book (USD)", "锁定头寸汇率 VaR（USD）"], dir: "down", lo: 0, hi: 1e8, get: () => officialVaR(), fmt: usd, go: { page: "risk" }, def: () => Math.max(500, Math.round(officialVaR() * 1.1 / 100) * 100) },
];
export const kpiBy = (k: string) => KPIS.find((x) => x.k === k);
/** Progress toward a goal, 0-1 (1 = met). For "down" KPIs, being at or under the target counts as met. */
export function progress(k: Kpi, target: number) {
  const v = k.get();
  if (k.dir === "up") return target <= 0 ? 1 : Math.max(0, Math.min(1, v / target));
  return v <= target ? 1 : Math.max(0, Math.min(1, target / Math.max(v, 1e-9)));
}

// ========== STATE ==========
export type Sev = "high" | "medium" | "low";
export interface Goal { target: number; by: string; at: number; why: string }
export interface AiAlert { id: string; sev: Sev; title: string; detail: string; area: Area; ref?: string; at: number; st: "open" | "closed"; why: string; closedAt?: number; closeWhy?: string }
export interface AiTask { id: string; title: string; detail: string; pri: 1 | 2 | 3; area: Area; due: number; at: number; st: "open" | "done"; why: string; doneAt?: number }
export interface Stress { vol: number; shift: number; why?: string; at?: number; by?: string }
export type ActSt = "applied" | "proposed" | "undone" | "rejected" | "failed";
export interface AiAct { id: string; at: number; run: string; tool: string; input: Record<string, unknown>; sum: string; why: string; st: ActSt; undo?: unknown; err?: string }
export interface AiRun { id: string; at: number; end?: number; trigger: "auto" | "manual" | "chat" | "radar"; mode: "act" | "suggest"; model: string; n: number; note?: string; ok: boolean; err?: string }
export interface AiOps { seq: number; goals: Partial<Record<KpiK, Goal>>; alerts: AiAlert[]; tasks: AiTask[]; stress: Stress; log: AiAct[]; runs: AiRun[]; last?: number }

export function ops(): AiOps {
  const S = app.S;
  if (!S.ai) {
    const goals: AiOps["goals"] = {};
    KPIS.forEach((k) => { goals[k.k] = { target: k.def(), by: "S", at: Date.now(), why: "" }; });
    S.ai = { seq: 1, goals, alerts: [], tasks: [], stress: { vol: 1, shift: 0 }, log: [], runs: [] };
  }
  return S.ai;
}
const nid = (p: string) => p + "-" + String(ops().seq++).padStart(4, "0");
const cap = <X>(a: X[], n: number) => { if (a.length > n) a.length = n; };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const s = (x: unknown, n = 400) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const isArea = (a: unknown): a is Area => (AREAS as readonly string[]).includes(String(a));

// ========== TOOLS ==========
/** What each tool does, in the shape apply() needs. Radar tools are registered by lib/radar.ts. */
export interface ToolImpl {
  /** Validates and normalises the model's input; returns an error string the model can read and fix. */
  check: (i: Record<string, unknown>) => string | null;
  /** Makes the change and returns what is needed to undo it. */
  run: (i: Record<string, unknown>, act: AiAct) => unknown;
  undo: (u: unknown, act: AiAct) => void;
  /** One line in the visitor's language: what the change is. */
  sum: (i: Record<string, unknown>) => string;
  /** The audit trail entry, in three languages. */
  audit: (i: Record<string, unknown>) => L3;
  ref: (i: Record<string, unknown>, u: unknown) => string;
}
export const TOOLS: Record<string, ToolImpl> = {
  set_kpi_goal: {
    check: (i) => { const k = kpiBy(String(i.kpi)); if (!k) return "Unknown kpi " + i.kpi; const t = Number(i.target); if (!Number.isFinite(t)) return "target must be a number"; if (t < k.lo || t > k.hi) return "target out of bounds for " + k.k + " (" + k.lo + ".." + k.hi + ")"; if (!s(i.reason)) return "reason is required"; return null; },
    run: (i) => { const k = kpiBy(String(i.kpi))!, g = ops().goals, prev = g[k.k] ? { ...g[k.k]! } : null; g[k.k] = { target: Math.round(Number(i.target) * 100) / 100, by: "AI", at: Date.now(), why: s(i.reason) }; return prev; },
    undo: (u, a) => { const g = ops().goals, k = String(a.input.kpi) as KpiK; if (u) g[k] = u as Goal; else delete g[k]; },
    sum: (i) => { const k = kpiBy(String(i.kpi)); return T("Meta: ", "Goal: ", "目标：") + (k ? T(k.l[0], k.l[1], k.l[2]) + " → " + k.fmt(Number(i.target)) : String(i.kpi)); },
    audit: (i) => { const k = kpiBy(String(i.kpi))!; const v = k.fmt(Number(i.target)); return ["Claude definiu a meta “" + k.l[0] + "” em " + v, "Claude set the “" + k.l[1] + "” goal to " + v, "Claude 将“" + k.l[2] + "”目标设为 " + v]; },
    ref: (i) => String(i.kpi),
  },
  create_alert: {
    check: (i) => { if (!["high", "medium", "low"].includes(String(i.severity))) return "severity must be high, medium or low"; if (!s(i.title)) return "title is required"; if (!isArea(i.area)) return "area must be one of " + AREAS.join(", "); if (ops().alerts.some((a) => a.st === "open" && a.title.toLowerCase() === s(i.title, 120).toLowerCase())) return "an open alert with this title already exists"; if (ops().alerts.filter((a) => a.st === "open").length >= 12) return "too many open alerts; close resolved ones first"; return null; },
    run: (i) => { const a: AiAlert = { id: nid("AIA"), sev: String(i.severity) as Sev, title: s(i.title, 120), detail: s(i.detail, 400), area: String(i.area) as Area, ref: s(i.ref, 40) || undefined, at: Date.now(), st: "open", why: s(i.reason) }; ops().alerts.unshift(a); cap(ops().alerts, 60); return a.id; },
    undo: (u) => { const o = ops(); o.alerts = o.alerts.filter((a) => a.id !== u); },
    sum: (i) => T("Alerta ", "Alert ", "预警 ") + sevTxt(String(i.severity) as Sev) + ": " + s(i.title, 120),
    audit: (i) => ["Claude abriu alerta: " + s(i.title, 120), "Claude raised an alert: " + s(i.title, 120), "Claude 发出预警：" + s(i.title, 120)],
    ref: (_i, u) => String(u || ""),
  },
  close_alert: {
    check: (i) => { const a = ops().alerts.find((x) => x.id === String(i.alert_id)); if (!a) return "no AI alert with id " + i.alert_id + " (only alerts Claude raised can be closed)"; if (a.st !== "open") return "alert already closed"; if (!s(i.reason)) return "reason is required"; return null; },
    run: (i) => { const a = ops().alerts.find((x) => x.id === String(i.alert_id))!; a.st = "closed"; a.closedAt = Date.now(); a.closeWhy = s(i.reason); return a.id; },
    undo: (u) => { const a = ops().alerts.find((x) => x.id === u); if (a) { a.st = "open"; delete a.closedAt; delete a.closeWhy; } },
    sum: (i) => T("Fechou alerta ", "Closed alert ", "关闭预警 ") + (ops().alerts.find((x) => x.id === String(i.alert_id))?.title || String(i.alert_id)),
    audit: (i) => ["Claude fechou o alerta " + i.alert_id, "Claude closed alert " + i.alert_id, "Claude 关闭预警 " + i.alert_id],
    ref: (i) => String(i.alert_id),
  },
  add_task: {
    check: (i) => { if (!s(i.title)) return "title is required"; if (!isArea(i.area)) return "area must be one of " + AREAS.join(", "); const p = Number(i.priority); if (![1, 2, 3].includes(p)) return "priority must be 1, 2 or 3"; if (ops().tasks.some((t) => t.st === "open" && t.title.toLowerCase() === s(i.title, 120).toLowerCase())) return "an open task with this title already exists"; if (ops().tasks.filter((t) => t.st === "open").length >= 12) return "too many open tasks; complete resolved ones first"; return null; },
    run: (i) => { const t: AiTask = { id: nid("AIT"), title: s(i.title, 120), detail: s(i.detail, 400), pri: Number(i.priority) as 1 | 2 | 3, area: String(i.area) as Area, due: Date.now() + clamp(Number(i.due_hours) || 24, 1, 24 * 30) * H, at: Date.now(), st: "open", why: s(i.reason) }; ops().tasks.unshift(t); cap(ops().tasks, 60); return t.id; },
    undo: (u) => { const o = ops(); o.tasks = o.tasks.filter((t) => t.id !== u); },
    sum: (i) => T("Tarefa P", "Task P", "任务 P") + i.priority + ": " + s(i.title, 120),
    audit: (i) => ["Claude criou a tarefa: " + s(i.title, 120), "Claude added a task: " + s(i.title, 120), "Claude 新建任务：" + s(i.title, 120)],
    ref: (_i, u) => String(u || ""),
  },
  complete_task: {
    check: (i) => { const t = ops().tasks.find((x) => x.id === String(i.task_id)); if (!t) return "no AI task with id " + i.task_id; if (t.st !== "open") return "task already done"; return null; },
    run: (i) => { const t = ops().tasks.find((x) => x.id === String(i.task_id))!; t.st = "done"; t.doneAt = Date.now(); return t.id; },
    undo: (u) => { const t = ops().tasks.find((x) => x.id === u); if (t) { t.st = "open"; delete t.doneAt; } },
    sum: (i) => T("Concluiu tarefa ", "Completed task ", "完成任务 ") + (ops().tasks.find((x) => x.id === String(i.task_id))?.title || String(i.task_id)),
    audit: (i) => ["Claude concluiu a tarefa " + i.task_id, "Claude completed task " + i.task_id, "Claude 完成任务 " + i.task_id],
    ref: (i) => String(i.task_id),
  },
  set_forecast_stress: {
    check: (i) => { const v = Number(i.volatility_multiplier), sh = Number(i.volume_shock_pct); if (!Number.isFinite(v) || v < 0.5 || v > 3) return "volatility_multiplier must be 0.5-3"; if (!Number.isFinite(sh) || sh < -30 || sh > 30) return "volume_shock_pct must be -30..30"; if (!s(i.reason)) return "reason is required"; return null; },
    run: (i) => { const o = ops(), prev = { ...o.stress }; o.stress = { vol: Math.round(Number(i.volatility_multiplier) * 4) / 4, shift: Math.round(Number(i.volume_shock_pct) / 5) * 5, why: s(i.reason), at: Date.now(), by: "AI" }; return prev; },
    undo: (u) => { ops().stress = u as Stress; },
    sum: (i) => T("Estresse da previsão: ×", "Forecast stress: ×", "预测压力：×") + num(Math.round(Number(i.volatility_multiplier) * 4) / 4, 2) + " · " + (Number(i.volume_shock_pct) > 0 ? "+" : "") + Math.round(Number(i.volume_shock_pct) / 5) * 5 + "%",
    audit: (i) => { const t = "×" + i.volatility_multiplier + " / " + i.volume_shock_pct + "%"; return ["Claude ajustou o estresse da previsão: " + t, "Claude set the forecast stress: " + t, "Claude 调整预测压力：" + t]; },
    ref: () => "forecast",
  },
};
export const sevTxt = (v: Sev) => ({ high: T("alto", "high", "高"), medium: T("médio", "medium", "中"), low: T("baixo", "low", "低") }[v]);
export const areaTxt = (a: string) => TA(({ overview: ["Visão geral", "Overview", "总览"], kyb: ["KYB", "KYB", "KYB"], pay: ["Pagamentos", "Payments", "付款"], exc: ["Exceções", "Exceptions", "异常"], fx: ["Câmbio", "FX", "汇率"], limits: ["Limites", "Limits", "限额"], funds: ["Fundos", "Funds", "资金"], comp: ["Compliance", "Compliance", "合规"], pool: ["Pool", "Pool", "分润池"], risk: ["Risco", "Risk", "风险"], radar: ["Radar", "Radar", "雷达"] } as Record<string, L3>)[a] || a);

// ========== APPLY / PROPOSE / UNDO ==========
export interface ApplyOut { ok: boolean; id?: string; msg: string }
/**
 * Runs one tool call from Claude. mode "act" changes the data now; "suggest" stores a proposal.
 * The returned message goes back to Claude as the tool result.
 */
export function apply(tool: string, input: Record<string, unknown>, ctx: { run: string; mode: "act" | "suggest" }): ApplyOut {
  const t = TOOLS[tool]; if (!t) return { ok: false, msg: "Unknown tool " + tool };
  const err = t.check(input);
  const o = ops(), act: AiAct = { id: nid("ACT"), at: Date.now(), run: ctx.run, tool, input, sum: "", why: s(input.reason ?? input.note ?? input.why_fit ?? ""), st: "proposed" };
  if (err) { act.st = "failed"; act.err = err; act.sum = tool; o.log.unshift(act); cap(o.log, 200); commit(); return { ok: false, msg: "Error: " + err }; }
  act.sum = t.sum(input);
  o.log.unshift(act); cap(o.log, 200);
  if (ctx.mode === "suggest") { commit(); return { ok: true, id: act.id, msg: "Proposed (" + act.id + "); a person will apply or reject it. Do not repeat it." }; }
  const out = doApply(act);
  return out.ok ? { ok: true, id: act.id, msg: "Done (" + act.id + "): " + act.sum + (out.ref ? " · id " + out.ref : "") } : { ok: false, msg: "Error: " + out.err };
}
function doApply(act: AiAct): { ok: boolean; ref?: string; err?: string } {
  const t = TOOLS[act.tool];
  const err = t.check(act.input); if (err) { act.st = "failed"; act.err = err; commit(); return { ok: false, err }; }
  act.undo = t.run(act.input, act); act.st = "applied";
  const ref = t.ref(act.input, act.undo);
  log("ai", t.audit(act.input), ref, { why: act.why, ai: true });
  commit();
  return { ok: true, ref };
}
/** A person applies a proposal from suggest mode. */
export function approve(id: string) { const a = ops().log.find((x) => x.id === id); if (!a || a.st !== "proposed") return false; return doApply(a).ok; }
export function reject(id: string) { const a = ops().log.find((x) => x.id === id); if (!a || a.st !== "proposed") return; a.st = "rejected"; commit(); }
/** Reverts an applied change; the audit trail keeps both entries. */
export function undo(id: string) {
  const a = ops().log.find((x) => x.id === id); if (!a || a.st !== "applied") return false;
  const t = TOOLS[a.tool]; t.undo(a.undo, a); a.st = "undone";
  log("ai", ["Desfeito: " + a.sum, "Undone: " + a.sum, "已撤销：" + a.sum], t.ref(a.input, a.undo), { why: a.id });
  commit(); return true;
}
/** People can also close AI alerts and tasks by hand. */
export function closeAlert(id: string) { const a = ops().alerts.find((x) => x.id === id); if (!a || a.st !== "open") return; a.st = "closed"; a.closedAt = Date.now(); log("ai", ["Alerta do Claude fechado: " + a.title, "Claude alert closed: " + a.title, "已关闭 Claude 预警：" + a.title], a.id); commit(); }
export function doneTask(id: string) { const t = ops().tasks.find((x) => x.id === id); if (!t || t.st !== "open") return; t.st = "done"; t.doneAt = Date.now(); log("ai", ["Tarefa do Claude concluída: " + t.title, "Claude task done: " + t.title, "已完成 Claude 任务：" + t.title], t.id); commit(); }
/** A person moves the forecast sliders. */
export function setStress(vol: number, shift: number) { ops().stress = { vol, shift, at: Date.now(), by: app.S.op }; commit(); }
export function setGoal(k: KpiK, target: number) {
  const kp = kpiBy(k); if (!kp) return; const v = clamp(target, kp.lo, kp.hi);
  ops().goals[k] = { target: v, by: app.S.op, at: Date.now(), why: "" };
  log("ai", ["Meta “" + kp.l[0] + "” definida em " + kp.fmt(v), "“" + kp.l[1] + "” goal set to " + kp.fmt(v), "“" + kp.l[2] + "”目标设为 " + kp.fmt(v)], k);
  commit();
}

export function startRun(r: Omit<AiRun, "id" | "at" | "n" | "ok">): AiRun { const o = ops(), run: AiRun = { ...r, id: nid("RUN"), at: Date.now(), n: 0, ok: false }; o.runs.unshift(run); cap(o.runs, 40); if (r.trigger === "auto" || r.trigger === "manual") o.last = run.at; commit(); return run; }
export function endRun(run: AiRun, p: Partial<AiRun>) { Object.assign(run, p, { end: Date.now() }); run.n = ops().log.filter((a) => a.run === run.id && (a.st === "applied" || a.st === "proposed")).length; commit(); }

/** What the model sees about its own goals, alerts, tasks and recent actions. */
export function opsBrief() {
  const o = ops(), now = Date.now();
  return {
    kpis: KPIS.map((k) => { const g = o.goals[k.k]; return { kpi: k.k, name: k.l[1], better: k.dir === "up" ? "higher" : "lower", now: Math.round(k.get() * 100) / 100, goal: g ? g.target : null, goalSetBy: g ? (g.by === "AI" ? aiWho() : g.by === "S" ? "default" : "operator") : null, goalMet: g ? progress(k, g.target) >= 1 : null, bounds: [k.lo, k.hi] }; }),
    openAlerts: o.alerts.filter((a) => a.st === "open").map((a) => ({ id: a.id, severity: a.sev, title: a.title, area: a.area, ageHours: Math.round((now - a.at) / H * 10) / 10 })),
    openTasks: o.tasks.filter((t) => t.st === "open").map((t) => ({ id: t.id, priority: t.pri, title: t.title, area: t.area, dueInHours: Math.round((t.due - now) / H) })),
    forecastStress: { volatilityMultiplier: o.stress.vol, volumeShockPct: o.stress.shift, setBy: o.stress.by === "AI" ? aiWho() : o.stress.by ? "operator" : "default" },
    recentActions: o.log.filter((a) => now - a.at < 2 * D).slice(0, 15).map((a) => ({ id: a.id, hoursAgo: Math.round((now - a.at) / H * 10) / 10, tool: a.tool, what: a.sum, status: a.st })),
  };
}
