import React from "react";
import { Download, ExternalLink, KeyRound, Radar as RadarIc, Search, Sparkles, Square, Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, ago } from "@/lib/i18n";
import { setSel, setUI, useApp } from "@/lib/store";
import { opName } from "@/lib/domain";
import { NOT_CONFIGURED, aiErr, aiFull, aiOff, mdLite, modelName, useAi } from "@/lib/claude";
import { accountBrief } from "@/lib/agent";
import { runRadarScan, stopRun, usePilot } from "@/lib/autopilot";
import { FACTORS, ICP, MARKET, PITCH, ROLES, SECTORS, STAGES, TIERS, addNote, all, fit, priOf, radar, ranked, removeAdded, sectorBy, setPri, setStage, sigTxt, stageOf, txt, type Pri, type Prospect, type Stage, type TierK } from "@/lib/radar";
import { csv, deliver } from "@/lib/files";
import { PageHead } from "./Overview";
import { Btn, Chip, Input, Msg, Notes, Panel, Pills, SecHead, Seg, Select } from "./ui";

const TIER_TONE: Record<TierK, "ok" | "info" | ""> = { core: "ok", strategic: "info", channel: "" };
const DOT: Record<TierK, string> = { core: "var(--brand)", strategic: "var(--s7)", channel: "var(--ink2)" };
const place = (p: Prospect) => [p.city, p.uf].filter((x) => x && x !== "BR").join(" · ") || "Brasil";

/** Polar radar: each wedge is a sector; the closer to the centre, the higher the fit score. */
function RadarChart({ list, sel, onPick }: { list: Prospect[]; sel?: string | null; onPick: (id: string) => void }) {
  const W = 380, C = W / 2, R = 160, secs = SECTORS.filter((s) => list.some((p) => p.sector === s.k));
  const rOf = (f: number) => Math.min(R, Math.max(14, (R * (100 - f)) / 40)), PX = 70, PY = 16;
  const wedge = 360 / Math.max(1, secs.length), rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const pt = (deg: number, r: number) => [C + r * Math.cos(rad(deg)), C + r * Math.sin(rad(deg))];
  return (
    <svg viewBox={`${-PX} ${-PY} ${W + 2 * PX} ${W + 2 * PY}`} className="mx-auto block w-full max-w-[520px]" role="img" aria-label={T("Radar de prospects por setor e aderência", "Prospect radar by sector and fit", "按行业与匹配度的潜在客户雷达")}>
      <defs><radialGradient id="rg" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="var(--brand)" stopOpacity=".16" /><stop offset="100%" stopColor="var(--brand)" stopOpacity="0" /></radialGradient>
        <linearGradient id="sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="var(--s7)" stopOpacity="0" /><stop offset="100%" stopColor="var(--s7)" stopOpacity=".22" /></linearGradient></defs>
      <circle cx={C} cy={C} r={R} fill="url(#rg)" stroke="var(--line2)" />
      {[90, 80, 70, 60].map((f) => <g key={f}><circle cx={C} cy={C} r={rOf(f)} fill="none" stroke="var(--line)" strokeDasharray="3 4" /><text x={C + 3} y={C - rOf(f) + 11} className="fill-[var(--ink3)] text-[11px]">{f}</text></g>)}
      {secs.map((s, i) => { const a0 = i * wedge, [x, y] = pt(a0, R), [lx, ly] = pt(a0 + wedge / 2, R + 12); return <g key={s.k}><line x1={C} y1={C} x2={x} y2={y} stroke="var(--line)" /><text x={lx} y={ly} textAnchor={lx < C - 8 ? "end" : lx > C + 8 ? "start" : "middle"} dominantBaseline="middle" className="fill-[var(--ink2)] text-[13px] font-medium">{TA(s.l)}</text></g>; })}
      <g className="motion-safe:animate-[spin_9s_linear_infinite]" style={{ transformOrigin: `${C}px ${C}px`, transformBox: "view-box" } as React.CSSProperties}><path d={`M${C},${C} L${C + R},${C} A${R},${R} 0 0,0 ${pt(60, R)[0]},${pt(60, R)[1]} Z`} fill="url(#sw)" /></g>
      {(() => { const pts = secs.flatMap((s, i) => { const ps = list.filter((p) => p.sector === s.k).sort((a, b) => fit(b) - fit(a)); return ps.map((p, j) => { const a = i * wedge + (wedge * (j + 1)) / (ps.length + 1), [x, y] = pt(a, rOf(fit(p))); return { p, s, x, y }; }); });
        const cur = pts.find((q) => q.p.id === sel);
        return <>{pts.map(({ p, s, x, y }) => { const on = sel === p.id, hot = priOf(p.id) === "high";
          return <g key={p.id} className="cursor-pointer" onClick={() => onPick(p.id)} data-tt={p.name + "|" + T("Aderência ", "Fit ", "匹配度 ") + fit(p) + " · " + TA(s.l) + " · " + place(p)}>
            {hot && <circle cx={x} cy={y} r={on ? 13 : 11} fill="none" stroke="var(--hot-fill)" strokeWidth="1.5" className="motion-safe:animate-pulse" />}
            <circle cx={x} cy={y} r={on ? 9 : 6.5} fill={DOT[p.tier]} stroke={on ? "var(--ink)" : "var(--panel)"} strokeWidth={on ? 2.5 : 1.5} strokeDasharray={p.ai ? "2 2" : undefined} />
          </g>; })}
          {cur && <text x={cur.x < C ? cur.x - 13 : cur.x + 13} y={cur.y + 3.5} textAnchor={cur.x < C ? "end" : "start"} stroke="var(--panel)" strokeWidth="3.5" paintOrder="stroke" strokeLinejoin="round" className="pointer-events-none fill-[var(--ink)] text-[13px] font-semibold">{cur.p.name.split(" (")[0]}</text>}</>; })()}
      <circle cx={C} cy={C} r={3} fill="var(--ink)" />
    </svg>
  );
}

function Breakdown({ p }: { p: Prospect }) {
  return <ul className="flex flex-col gap-2">{FACTORS.map((f) => <li key={f.k} className="text-[12.5px]" data-tt={TA(f.l) + "|" + TA(f.d)}>
    <div className="flex justify-between gap-2"><span className="text-ink2">{TA(f.l)}</span><b className="tabular-nums">{p.f[f.k]}<span className="font-normal text-ink3">/{f.max}</span></b></div>
    <div className="mt-1 h-1.5 rounded bg-sunk"><div className="h-full rounded bg-brand" style={{ width: (p.f[f.k] / f.max) * 100 + "%" }} /></div>
  </li>)}</ul>;
}

function BriefBox({ p }: { p: Prospect }) {
  useApp();
  const ai = useAi(), b = radar().briefs[p.id], [busy, setBusy] = React.useState(false), [live, setLive] = React.useState(""), [err, setErr] = React.useState(""), [q, setQ] = React.useState<string[]>([]);
  const ctl = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => ctl.current?.abort(), []);
  React.useEffect(() => { setLive(""); setErr(""); setQ([]); }, [p.id]);
  const run = async () => {
    setBusy(true); setErr(""); setLive(""); setQ([]); ctl.current = new AbortController();
    try { await accountBrief(p.id, (e) => { if (e.type === "text") setLive((s) => s + e.delta); else if (e.type === "search") setQ((x) => [...x, e.query]); }, ctl.current.signal); setLive(""); }
    catch (e) { setErr(aiErr(e).message); }
    setBusy(false);
  };
  if (aiOff(ai)) return <Msg>{NOT_CONFIGURED()}</Msg>;
  if (!aiFull(ai)) return <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink2">{T("O briefing com pesquisa na web precisa da API do Claude.", "The web-researched brief needs the Claude API.", "联网调研简报需要 Claude API。")}<Btn sm onClick={() => setUI({ dlg: "ai" })}><KeyRound className="h-3.5 w-3.5" />{T("Configurar IA", "Set up AI", "设置 AI")}</Btn></div>;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] text-ink3">{b ? "✦ " + modelName(b.model) + " · " + ago(b.at) + T(" atrás", " ago", "前") : T("Claude pesquisa notícias recentes e monta o briefing de conta.", "Claude searches recent news and writes the account brief.", "Claude 检索最新动态并撰写客户简报。")}</span>
        {busy ? <Btn sm onClick={() => ctl.current?.abort()}><Square className="h-3.5 w-3.5" />{T("Parar", "Stop", "停止")}</Btn> : <Btn sm v="primary" onClick={run}><Sparkles className="h-3.5 w-3.5" />{b ? T("Refazer briefing", "Redo brief", "重新生成") : T("Briefing com Claude", "Brief with Claude", "Claude 简报")}</Btn>}
      </div>
      {err && <Msg tone="bad" className="mt-2">{err}</Msg>}
      {busy && <div className="mt-3">{q.map((x, i) => <Chip key={i} tone="info" className="mb-1 mr-1">🔎 {x}</Chip>)}<div className="mt-1 text-[13.5px] leading-relaxed text-ink2 [&_b]:font-semibold [&_b]:text-ink" dangerouslySetInnerHTML={{ __html: mdLite(live || "…") }} /></div>}
      {!busy && b && <div className="mt-3 rounded-xl bg-sunk p-3.5">
        <div className="text-[13.5px] leading-relaxed [&_b]:font-semibold" dangerouslySetInnerHTML={{ __html: mdLite(b.md) }} />
        {b.src.length > 0 && <ol className="mt-3 flex flex-col gap-1 border-t border-line pt-2 text-[12px]">{b.src.map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-s7 underline-offset-2 hover:underline">{i + 1}. {s.title}<ExternalLink className="h-3 w-3" /></a></li>)}</ol>}
      </div>}
    </div>
  );
}

function Detail({ p }: { p: Prospect }) {
  const { S } = useApp(); void S;
  const notes = radar().notes[p.id] || [], f = fit(p), sec = sectorBy(p.sector);
  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-[20px] font-bold leading-tight">{p.name}</h3><Chip tone={TIER_TONE[p.tier]} icon={false}>{TA(TIERS[p.tier])}</Chip>{p.ai && <Chip tone="info" icon={false}>✦ {T("achado pelo Claude · verificar", "found by Claude · verify", "Claude 发现 · 待核实")}</Chip>}</div>
          <div className="mt-1 text-[13px] text-ink2">{TA(sec.l)} · {place(p)} · {txt(p.buys)}</div>
        </div>
        <div className="text-right"><div className="fig text-[34px] font-bold leading-none">{f}</div><div className="text-[12px] text-ink3">{T("aderência ao ICP", "ICP fit", "ICP 匹配度")}</div></div>
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="flex flex-col gap-5">
          <Breakdown p={p} />
          <div><div className="mb-1.5 text-[12px] font-semibold text-ink3">{T("Etapa", "Stage", "阶段")}</div><Select value={stageOf(p.id)} onChange={(e) => setStage(p.id, e.target.value as Stage)} aria-label={T("Etapa", "Stage", "阶段")}>{STAGES.map((s) => <option key={s.k} value={s.k}>{TA(s.l)}</option>)}</Select></div>
          <div><div className="mb-1.5 text-[12px] font-semibold text-ink3">{T("Prioridade", "Priority", "优先级")}{radar().pri[p.id] && <span className="ml-1 font-normal">· {opName(radar().pri[p.id].by)}</span>}</div><Seg size="sm" value={priOf(p.id)} onChange={(v) => setPri(p.id, v as Pri)} options={[["high", T("Alta", "High", "高")], ["normal", T("Normal", "Normal", "普通")], ["low", T("Baixa", "Low", "低")]]} /></div>
          {p.ai && <Btn sm v="danger" onClick={() => removeAdded(p.id)}><Trash2 className="h-3.5 w-3.5" />{T("Remover do radar", "Remove from radar", "从雷达移除")}</Btn>}
        </div>
        <div className="flex flex-col gap-4">
          <div><div className="mb-1.5 text-[12px] font-semibold text-ink3">{T("Sinais públicos", "Public signals", "公开信号")}</div>
            <ul className="flex flex-col gap-2">{p.signals.map((s, i) => <li key={i} className="text-[13.5px] leading-snug">{sigTxt(s)} <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 whitespace-nowrap text-[12px] font-medium text-s7 hover:underline">{s.src}<ExternalLink className="h-3 w-3" /></a></li>)}</ul>
            {p.ai?.why && <p className="mt-2 text-[12.5px] text-ink2"><b className="text-s7">✦ Claude:</b> {p.ai.why}</p>}
            {p.caveat && <Msg tone="warn" className="mt-2">{TA(p.caveat)}</Msg>}
          </div>
          <div><div className="mb-1 text-[12px] font-semibold text-ink3">{T("Argumento", "Pitch", "销售话术")}</div><p className="text-[13.5px] leading-relaxed">{TA(PITCH[p.sector])}</p></div>
          <div><div className="mb-1 text-[12px] font-semibold text-ink3">{T("Quem procurar", "Who to approach", "接触对象")}</div><p className="text-[13.5px]">{TA(ROLES[p.tier])}</p></div>
        </div>
      </div>
      <div className="mt-5 grid gap-5 border-t border-line pt-4 lg:grid-cols-2">
        <div><div className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold"><Sparkles className="h-4 w-4 text-s7" />{T("Briefing de conta", "Account brief", "客户简报")}</div><BriefBox p={p} /></div>
        <div><div className="mb-2 text-[13px] font-semibold">{T("Notas", "Notes", "备注")}</div><Notes notes={notes} onAdd={(t) => addNote(p.id, t)} name={opName} /></div>
      </div>
    </Panel>
  );
}

export default function Radar() {
  const { UI } = useApp();
  const ai = useAi(), ps = usePilot(), full = aiFull(ai);
  const [tier, setTier] = React.useState<"all" | TierK>("all"), [sec, setSec] = React.useState("all"), [min, setMin] = React.useState("0"), [q, setQ] = React.useState("");
  const list = ranked().filter((p) => (tier === "all" || p.tier === tier) && (sec === "all" || p.sector === sec) && fit(p) >= +min && (!q || (p.name + " " + p.city + " " + p.uf + " " + txt(p.buys)).toLowerCase().includes(q.toLowerCase())));
  const sel = UI.sel.radar && all().some((p) => p.id === UI.sel.radar) ? UI.sel.radar : list[0]?.id || null, cur = all().find((p) => p.id === sel);
  const pick = (id: string) => { setSel("radar", id); requestAnimationFrame(() => document.getElementById("rd-detail")?.scrollIntoView({ block: "nearest", behavior: "smooth" })); };
  const lastScan = radar().lastScan, nAi = radar().added.length;
  const exportCsv = () => deliver("nexapay-prospect-radar.csv", csv([["rank", "company", "fit", "tier", "sector", "city", "state", "stage", "priority", "buys", "sources"], ...ranked().map((p, i) => [i + 1, p.name, fit(p), p.tier, p.sector, p.city, p.uf, stageOf(p.id), priOf(p.id), txt(p.buys), p.signals.map((s) => s.url).join(" ")])]), "text/csv");
  return (
    <div className="animate-rise">
      <PageHead listen="p-radar" title={T("Radar de clientes potenciais", "Prospect radar", "潜在客户雷达")}
        sub={T("As empresas que mais se parecem com o nosso cliente ideal, com as fontes públicas de cada uma. Ordenadas por aderência ao ICP.", "The companies that look most like our ideal customer, with the public sources for each. Ranked by ICP fit.", "最符合理想客户画像的企业，并附各自的公开来源，按 ICP 匹配度排序。")}
        right={<div className="flex flex-wrap items-center gap-2">
          <Btn sm onClick={exportCsv}><Download className="h-3.5 w-3.5" />CSV</Btn>
          {aiOff(ai) ? <Chip tone="mute" icon={false}>{NOT_CONFIGURED()}</Chip> : !full ? <Btn sm onClick={() => setUI({ dlg: "ai" })}><KeyRound className="h-3.5 w-3.5" />{T("Configurar IA", "Set up AI", "设置 AI")}</Btn>
            : ps.busy && ps.kind === "radar" ? <Btn sm onClick={stopRun}><Square className="h-3.5 w-3.5" />{T("Parar busca", "Stop search", "停止搜索")}</Btn>
            : <Btn sm v="primary" disabled={ps.busy} onClick={() => runRadarScan()}><Sparkles className="h-3.5 w-3.5" />{T("Achar mais com Claude", "Find more with Claude", "用 Claude 寻找更多")}</Btn>}
        </div>} />

      <Msg tone="info">{T("Empresas reais, a partir de fontes públicas citadas. Nenhuma é cliente; os dados não foram verificados com as empresas. Confirme antes de qualquer contato e não use dados pessoais.", "Real companies, from the public sources cited. None is a customer; the facts were not verified with the companies. Check before any outreach and do not use personal data.", "以下为真实企业，信息来自所引公开来源。均非现有客户，信息未经企业核实。联系前请核实，且勿使用个人数据。")}</Msg>

      {(ps.kind === "radar" && (ps.busy || ps.live)) || (ps.err && !ps.busy) ? <Panel className="mt-4">
        <div className="flex items-center gap-2 text-[13px] font-semibold"><RadarIc className={cn("h-4 w-4 text-s7", ps.busy && "motion-safe:animate-spin")} />{ps.busy ? T("Claude está pesquisando na web…", "Claude is searching the web…", "Claude 正在联网搜索…") : "Claude"}</div>
        {ps.err && <p className="mt-2 text-[13px] text-hot">{ps.err}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">{ps.events.map((e, i) => e.type === "search" ? <Chip key={i} tone="info">🔎 {e.query}</Chip> : e.type === "tool" ? <Chip key={i} tone={e.out.ok ? "ok" : "bad"}>{e.out.ok ? "+ " + String(e.input.name || e.name) : String(e.input.name || e.name) + " ✕"}</Chip> : null)}</div>
        {ps.live && <div className="mt-2 text-[13px] leading-relaxed text-ink2 [&_b]:font-semibold" dangerouslySetInnerHTML={{ __html: mdLite(ps.live) }} />}
      </Panel> : null}

      <SecHead listen="rd-icp" title={T("Nosso cliente ideal (ICP)", "Our ideal customer (ICP)", "我们的理想客户（ICP）")} note={T("Seis critérios somam a nota de 0 a 100.", "Six criteria add up to the 0-100 score.", "六项标准合计 0-100 分。")} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel>
          <ul className="flex flex-col gap-2 text-[13.5px] leading-snug">{ICP.map((x, i) => <li key={i} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-brand" />{TA(x)}</li>)}</ul>
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 sm:grid-cols-3">{FACTORS.map((f) => <div key={f.k} data-tt={TA(f.l) + "|" + TA(f.d)}><div className="text-[12px] text-ink3">{TA(f.l)}</div><b className="fig text-[17px]">{f.max}</b><span className="text-[12px] text-ink3"> pts</span></div>)}</div>
        </Panel>
        <div className="grid grid-cols-2 gap-3">{MARKET.map((m, i) => <a key={i} href={m.url} target="_blank" rel="noopener noreferrer" className={cn("group flex flex-col gap-1 rounded-[14px] border border-line bg-panel p-3.5 transition hover:border-ink", i === 0 && "col-span-2")}>
          <b className="fig text-[22px] leading-tight">{m.v}</b><span className="text-[12.5px] leading-snug text-ink2">{TA(m.l)}</span><span className="mt-auto inline-flex items-center gap-1 text-[11.5px] text-ink3 group-hover:text-s7">{m.src}<ExternalLink className="h-3 w-3" /></span></a>)}</div>
      </div>

      <SecHead title={T("Radar", "Radar", "雷达")} note={T(list.length + " de " + all().length + " empresas" + (nAi ? " · " + nAi + " achadas pelo Claude" : "") + (lastScan ? " · última busca " + ago(lastScan) : ""), list.length + " of " + all().length + " companies" + (nAi ? " · " + nAi + " found by Claude" : "") + (lastScan ? " · last search " + ago(lastScan) + " ago" : ""), list.length + " / " + all().length + " 家企业" + (nAi ? " · Claude 发现 " + nAi + " 家" : "") + (lastScan ? " · 上次搜索 " + ago(lastScan) + "前" : ""))}
        right={<div className="flex flex-wrap items-center gap-2">
          <Pills value={tier} onChange={setTier} items={[["all", T("Todos", "All", "全部")], ...(Object.keys(TIERS) as TierK[]).map((k) => [k, TA(TIERS[k])] as [TierK, string])]} />
          <Select value={sec} onChange={(e) => setSec(e.target.value)} aria-label={T("Setor", "Sector", "行业")} className="h-8 w-auto text-[13px]"><option value="all">{T("Todos os setores", "All sectors", "全部行业")}</option>{SECTORS.filter((s) => all().some((p) => p.sector === s.k)).map((s) => <option key={s.k} value={s.k}>{TA(s.l)}</option>)}</Select>
          <Select value={min} onChange={(e) => setMin(e.target.value)} aria-label={T("Aderência mínima", "Minimum fit", "最低匹配度")} className="h-8 w-auto text-[13px]">{["0", "60", "75", "85"].map((v) => <option key={v} value={v}>{v === "0" ? T("Qualquer nota", "Any score", "任意分数") : "≥ " + v}</option>)}</Select>
          <label className="relative"><Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-ink3" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T("Buscar", "Search", "搜索")} className="h-8 w-36 pl-8 text-[13px]" /></label>
        </div>} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Panel>
          <RadarChart list={list} sel={sel} onPick={pick} />
          <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12px] text-ink2">{(Object.keys(TIERS) as TierK[]).map((k) => <span key={k} className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full" style={{ background: DOT[k] }} />{TA(TIERS[k])}</span>)}<span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-dashed border-ink2" />{T("achado pelo Claude", "found by Claude", "Claude 发现")}</span><span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full ring-[1.5px] ring-hot-fill" />{T("prioridade alta", "high priority", "高优先级")}</span></div>
          <p className="mt-2 text-center text-[11.5px] text-ink3">{T("Centro = nota 100. Anéis: 90, 80, 70, 60.", "Centre = score 100. Rings: 90, 80, 70, 60.", "中心 = 100 分。圆环：90、80、70、60。")}</p>
        </Panel>
        <Panel pad={false}>
          <ol className="max-h-[470px] overflow-y-auto">{list.map((p, i) => { const on = p.id === sel, f = fit(p); return <li key={p.id}>
            <button type="button" onClick={() => pick(p.id)} aria-current={on ? "true" : undefined} className={cn("grid w-full grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line px-4 py-2.5 text-left transition last:border-b-0 hover:bg-sunk", on && "bg-brand-soft hover:bg-brand-soft")}>
              <span className="text-[12px] font-semibold tabular-nums text-ink3">{i + 1}</span>
              <span className="min-w-0"><span className="flex items-center gap-1.5 truncate text-[14px] font-semibold">{priOf(p.id) === "high" && <Star className="h-3.5 w-3.5 flex-none fill-[var(--brand)] text-brand" />}{p.ai && <span className="text-s7">✦</span>}<span className="truncate">{p.name}</span></span><span className="block truncate text-[12px] text-ink3">{TA(sectorBy(p.sector).l)} · {place(p)} · {TA(STAGES.find((s) => s.k === stageOf(p.id))!.l)}</span></span>
              <span className="flex items-center gap-2"><span className="hidden h-1.5 w-16 overflow-hidden rounded bg-sunk sm:block"><span className="block h-full rounded bg-brand" style={{ width: f + "%" }} /></span><b className="fig w-7 text-right text-[15px]">{f}</b></span>
            </button></li>; })}
            {!list.length && <li className="px-5 py-8 text-center text-[13.5px] text-ink3">{T("Nenhuma empresa com esses filtros.", "No company matches these filters.", "没有符合筛选条件的企业。")}</li>}
          </ol>
        </Panel>
      </div>
      <div id="rd-detail" className="mt-4 scroll-mt-20">{cur && <Detail p={cur} />}</div>
    </div>
  );
}
