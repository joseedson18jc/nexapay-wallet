import React from "react";
import { Check, Copy, Download, ExternalLink, KeyRound, Mail, Radar as RadarIc, RotateCcw, Search, Sparkles, Square, Star, Trash2, Upload, UserPlus, X, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, ago, getLang, isoDay, loc, num, safeMailto, aiWho } from "@/lib/i18n";
import { setSel, setUI, toast, useApp } from "@/lib/store";
import { opName } from "@/lib/domain";
import { NOT_CONFIGURED, aiAgent, aiErr, aiFull, aiOff, aiWeb, aiReady, hasBuiltIn, mdLite, modelName, useAi } from "@/lib/claude";
import { accountBrief, findPeople } from "@/lib/agent";
import { LOGOS, LOGO_WIDE } from "@/lib/logos";
import { runRadarScan, stopRun, usePilot } from "@/lib/autopilot";
import {
  CONF, FACTORS, ICP_EXP, ICP_LINE, MARKET, MUST, OUT, PEOPLE, PLUS, pitchOf, ROLES, ROLE_Q, SECTORS, SEGMENTS, SEG_OUT, STAGES, TIERS, TIER_INFO, W1, inSeg, liSearch, monthly, roleKey, usdBrl,
  CHINA_IMPORTS_BN, CHINA_IMPORTS_SRC, SZ, SZ_SRC, addNote, all, consoleTake, feePerPay, feeRev, fit, isExp, model, paysOf, sizing, tailRev, takeOf, priOf, radar, ranked, recentSignals, removeAdded, resetWeights, revBrl, sectorBy, setModel, setPri, setStage, shareOf, sigTxt, stageOf, stageP, takeRate, txt, volMid, volOf, weighted,
  type FactorK, type Pri, type Prospect, type Segment, type SortK, type Stage, type TierK,
} from "@/lib/radar";
import { copyText, csv, deliver } from "@/lib/files";
import { addExtra, clearContact, contactOf, contactRows, extrasOf, hasHunter, hunterCredits, hunterFind, importCsv, initials, liProfile, removeExtra, setContact, setHunterKey, waDigits, type Contact } from "@/lib/contacts";
import { outreach, type MLang } from "@/lib/outreach";
import { useCount } from "@/hooks/use-count";
import { PageHead } from "./Overview";
import { Funnel } from "./Funnel";
import { Btn, Chip, Input, Msg, Notes, Panel, Pills, SafeLink, SecHead, Seg, Select } from "./ui";
import { Listen } from "./Listen";
/** The verified leads from Phase 4 and the partners from Phase 5, in their own chunks so the radar opens as fast as before. */
const Leads100 = React.lazy(() => import("./Leads100"));
const Partners = React.lazy(() => import("./Partners"));

const TIER_TONE: Record<TierK, "ok" | "info" | ""> = { core: "ok", strategic: "info", channel: "", platform: "info" };
const DOT: Record<TierK, string> = { core: "var(--brand)", strategic: "var(--s7)", channel: "var(--ink2)", platform: "var(--info-fill)" };
const TIER_KEYS = Object.keys(TIERS) as TierK[];
const place = (p: Prospect) => [p.city, p.uf].filter((x) => x && x !== "BR").join(" · ") || "Brasil";
const short = (p: Prospect) => p.name.split(" (")[0];
const cmp = (n: number) => new Intl.NumberFormat(loc(), { notation: "compact", maximumFractionDigits: Math.abs(n) >= 1e6 ? 1 : 0 }).format(n);
const brl = (n: number) => "R$ " + cmp(n);
const yr = () => T("/ano", "/yr", "/年");
const usdM = (v: [number, number]) => T("US$ " + num(v[0]) + "–" + num(v[1]) + " mi", "US$" + num(v[0]) + "–" + num(v[1]) + "M", num(v[0] * 100) + "–" + num(v[1] * 100) + " 万美元");
const monthTxt = (d: string) => (d.length === 4 ? d : d.slice(5, 7) + "/" + d.slice(0, 4));
const SWEEP = 6000;
/** The online copy, where the AI has web search (claude.ai gives pages no internet access). */
const LIVE_URL = "https://joseedson18jc.github.io/nexapay-wallet/";

const EPOCH = typeof performance !== "undefined" ? performance.now() : 0;
const Count = ({ v, f = brl }: { v: number; f?: (n: number) => string }) => <>{f(useCount(v))}</>;

/** Brand tile: the company's logo on white when we have it (trademarks of their owners, for identification only), else its initials in its sector colour. */
function Mono({ p, size = 34 }: { p: Prospect; size?: number }) {
  const logo = LOGOS[p.id];
  if (logo) return <span aria-hidden className="grid flex-none place-items-center overflow-hidden rounded-[10px] bg-white" style={{ width: size, height: size, boxShadow: "inset 0 0 0 1px var(--line)" }}><img src={logo} alt="" className="h-full w-full object-contain" style={{ padding: Math.round(size * 0.08) }} loading="lazy" decoding="async" /></span>;
  const w = p.name.replace(/\s\(.*\)$/, "").replace(/[^\p{L}\p{N} ]/gu, "").trim().split(/\s+/).filter((x) => x && !/^(do|da|de|grupo)$/i.test(x));
  const a = w[0] || p.name, c = sectorBy(p.sector).color;
  const ini = (/^[A-Z0-9]{2,4}$/.test(a) ? a.slice(0, 3) : w.length > 1 && !/^(solar|energy|pneus|tecnologia|ferramentas|trading|brasil)$/i.test(w[1]) ? a[0] + w[1][0] : a.slice(0, 2)).toUpperCase();
  return <span aria-hidden className="grid flex-none place-items-center rounded-[10px] font-bold tracking-tight" style={{ width: size, height: size, fontSize: size * (ini.length > 2 ? 0.32 : 0.38), color: c, background: `color-mix(in srgb, ${c} 16%, var(--panel))`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${c} 32%, transparent)` }}>{ini}</span>;
}

function Slider({ label, value, min, max, step, onChange, fmt, hint, accent = "var(--brand)" }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt: (v: number) => string; hint?: React.ReactNode; accent?: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-baseline justify-between gap-2 text-[12.5px] text-ink2"><span>{label}</span><b className="fig text-[15px] text-ink">{fmt(value)}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="h-5 w-full cursor-pointer" style={{ accentColor: accent }} />
      {hint && <span className="text-[11.5px] leading-snug text-ink3">{hint}</span>}
    </label>
  );
}

// ---------- Polar radar ----------
/** One company on the radar: glides to its new spot when filters or weights change, and pings when the sweep passes it. */
function Blip({ p, x, y, a, r, on, onPick, label }: { p: Prospect; x: number; y: number; a: number; r: number; on: boolean; onPick: (id: string) => void; label: string }) {
  const born = React.useRef(performance.now()), hot = priOf(p.id) === "high";
  const hit = (((((a - 90) % 360) + 360) % 360) / 360) * SWEEP;
  const delay = -((((born.current - EPOCH - hit) % SWEEP) + SWEEP) % SWEEP);
  return (
    <g className="cursor-pointer" style={{ transform: `translate(${x}px, ${y}px)`, transition: "transform .8s cubic-bezier(.2,.8,.2,1)" }} onClick={() => onPick(p.id)} data-tt={label}>
      <circle r={r} fill={DOT[p.tier]} className="rd-ping" style={{ animationDelay: delay + "ms" }} />
      {hot && <circle r={r + 4} fill="none" stroke="var(--hot-fill)" strokeWidth="1.5" className="motion-safe:animate-pulse" />}
      <circle r={on ? r + 2.5 : r} fill={DOT[p.tier]} fillOpacity={p.tier === "channel" ? 0.85 : 0.95} stroke={on ? "var(--ink)" : "var(--panel)"} strokeWidth={on ? 2.5 : 1.5} strokeDasharray={p.ai ? "2 2" : undefined} />
    </g>
  );
}

function RadarChart({ list, sel, onPick }: { list: Prospect[]; sel?: string | null; onPick: (id: string) => void }) {
  const W = 380, C = W / 2, R = 160, PX = 74, PY = 18, secs = SECTORS.filter((s) => list.some((p) => p.sector === s.k));
  const rOf = (f: number) => Math.min(R, Math.max(14, (R * (100 - f)) / 40));
  const wedge = 360 / Math.max(1, secs.length), rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const pt = (deg: number, r: number) => [C + r * Math.cos(rad(deg)), C + r * Math.sin(rad(deg))];
  const maxRev = Math.max(1, ...list.map(revBrl)), born = React.useRef(performance.now());
  const pts = secs.flatMap((s, i) => {
    const ps = list.filter((p) => p.sector === s.k).sort((a, b) => fit(b) - fit(a));
    // Alternate ends of the wedge so companies with similar scores do not sit on top of each other.
    return ps.map((p, j) => { const slot = j % 2 === 0 ? j / 2 : ps.length - 1 - (j - 1) / 2, a = i * wedge + (wedge * (slot + 1)) / (ps.length + 1), [x, y] = pt(a, rOf(fit(p))); return { p, s, x, y, a, r: 4.5 + 9 * Math.sqrt(revBrl(p) / maxRev) }; });
  });
  const cur = pts.find((q) => q.p.id === sel), [ex, ey] = pt(50, R);
  return (
    <svg viewBox={`${-PX} ${-PY} ${W + 2 * PX} ${W + 2 * PY}`} className="mx-auto block w-full max-w-[540px]" role="img" aria-label={T("Radar de prospects por setor, aderência e receita", "Prospect radar by sector, fit and revenue", "按行业、匹配度与收入的潜在客户雷达")}>
      <defs>
        <radialGradient id="rg" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="var(--brand)" stopOpacity=".2" /><stop offset="100%" stopColor="var(--brand)" stopOpacity="0" /></radialGradient>
        <linearGradient id="sw" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stopColor="var(--s7)" stopOpacity=".3" /><stop offset="100%" stopColor="var(--s7)" stopOpacity="0" /></linearGradient>
      </defs>
      <circle cx={C} cy={C} r={R} fill="url(#rg)" stroke="var(--line2)" />
      {[90, 80, 70, 60].map((f) => <g key={f}><circle cx={C} cy={C} r={rOf(f)} fill="none" stroke="var(--line)" strokeDasharray="3 4" /><text x={C + 3} y={C - rOf(f) + 11} className="fill-[var(--ink3)] text-[11px]">{f}</text></g>)}
      {secs.map((s, i) => { const a0 = i * wedge, [x, y] = pt(a0, R), [lx, ly] = pt(a0 + wedge / 2, R + 13);
        return <g key={s.k}><line x1={C} y1={C} x2={x} y2={y} stroke="var(--line)" /><text x={lx} y={ly} textAnchor={lx < C - 8 ? "end" : lx > C + 8 ? "start" : "middle"} dominantBaseline="middle" className="text-[13px] font-semibold" style={{ fill: s.color }}>{TA(s.l)}</text></g>; })}
      <g className="rd-sweep" style={{ transformOrigin: `${C}px ${C}px`, animationDelay: -((born.current - EPOCH) % SWEEP) + "ms" }}>
        <path d={`M${C},${C} L${C + R},${C} A${R},${R} 0 0,0 ${ex},${ey} Z`} fill="url(#sw)" />
        <line x1={C} y1={C} x2={C + R} y2={C} stroke="var(--s7)" strokeOpacity=".6" strokeWidth="1.5" />
      </g>
      {pts.map(({ p, s, x, y, a, r }) => <Blip key={p.id} p={p} x={x} y={y} a={a} r={r} on={sel === p.id} onPick={onPick} label={p.name + "|" + T("Aderência ", "Fit ", "匹配度 ") + fit(p) + " · " + brl(revBrl(p)) + yr() + " · " + TA(s.l) + " · " + place(p)} />)}
      {cur && <text x={cur.x < C ? cur.x - cur.r - 6 : cur.x + cur.r + 6} y={cur.y + 4} textAnchor={cur.x < C ? "end" : "start"} stroke="var(--panel)" strokeWidth="4" paintOrder="stroke" strokeLinejoin="round" className="pointer-events-none fill-[var(--ink)] text-[13px] font-bold">{short(cur.p)}</text>}
      <circle cx={C} cy={C} r={3} fill="var(--ink)" />
    </svg>
  );
}

// ---------- Money map ----------
/** Fit (x) against yearly revenue (y, log scale). The top-right corner is where to start. */
function MoneyMap({ list, sel, onPick }: { list: Prospect[]; sel?: string | null; onPick: (id: string) => void }) {
  if (!list.length) return <p className="py-10 text-center text-[13.5px] text-ink3">{T("Nenhuma empresa com esses filtros.", "No company matches these filters.", "没有符合筛选条件的企业。")}</p>;
  const W = 600, H = 340, L = 66, B = 34, TP = 14, RT = 14;
  const revs = list.map(revBrl), lo = Math.max(1e4, Math.min(...revs) * 0.6), hi = Math.max(lo * 10, Math.max(...revs) * 1.6);
  const fx = (f: number) => L + ((Math.max(50, Math.min(100, f)) - 50) / 50) * (W - L - RT);
  const fy = (v: number) => H - B - ((Math.log10(Math.max(lo, v)) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * (H - B - TP);
  const med = revs.slice().sort((a, b) => a - b)[Math.floor(revs.length / 2)], xm = fx(80), ym = fy(med), maxV = Math.max(...list.map(volMid));
  const ticks: number[] = [];
  for (let e = Math.ceil(Math.log10(lo)); e <= Math.floor(Math.log10(hi)); e++) ticks.push(10 ** e);
  const dots = list.map((p) => ({ p, x: fx(fit(p)), y: fy(revBrl(p)), r: 5 + 13 * Math.sqrt(volMid(p) / maxV) })).sort((a, b) => b.r - a.r);
  // Name the selected company and the best "go now" accounts, skipping any label that would overlap another.
  const boxes: number[][] = [[xm - 130, TP, W, TP + 26]], labels: { id: string; dx: number; end: boolean }[] = [];
  dots.filter((d) => d.p.id === sel || (fit(d.p) >= 80 && revBrl(d.p) >= med)).sort((a, b) => (b.p.id === sel ? 1 : 0) - (a.p.id === sel ? 1 : 0) || revBrl(b.p) - revBrl(a.p)).forEach((d) => {
    if (labels.length >= 6 && d.p.id !== sel) return;
    const w = short(d.p).length * 6.4 + 6;
    for (const end of [d.x > W - 150, d.x <= W - 150]) {
      const x0 = end ? d.x - d.r - 4 - w : d.x + d.r + 4, bx = [x0, d.y - 9, x0 + w, d.y + 6];
      if (x0 < L || x0 + w > W) continue;
      if (!boxes.some((o) => bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1])) { boxes.push(bx); labels.push({ id: d.p.id, dx: end ? -d.r - 4 : d.r + 4, end }); return; }
    }
  });
  const quad = (x: number, y: number, t: string, c: string) => <text x={x} y={y} textAnchor="end" stroke="var(--panel)" strokeWidth="4" paintOrder="stroke" className="pointer-events-none text-[12px] font-bold uppercase tracking-wide" style={{ fill: c }}>{t}</text>;
  const move = (x: number, y: number): React.CSSProperties => ({ transform: `translate(${x}px, ${y}px)`, transition: "transform .8s cubic-bezier(.2,.8,.2,1)" });
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[540px]" role="img" aria-label={T("Mapa de aderência e receita", "Fit and revenue map", "匹配度与收入地图")}>
        <rect x={xm} y={TP} width={W - RT - xm} height={Math.max(0, ym - TP)} fill="var(--brand)" fillOpacity=".13" rx="8" />
        {ticks.map((t) => <g key={t}><line x1={L} y1={fy(t)} x2={W - RT} y2={fy(t)} stroke="var(--line)" /><text x={L - 6} y={fy(t) + 4} textAnchor="end" className="fill-[var(--ink3)] text-[11px]">{brl(t)}</text></g>)}
        <line x1={xm} y1={TP} x2={xm} y2={H - B} stroke="var(--line2)" strokeDasharray="4 4" /><line x1={L} y1={ym} x2={W - RT} y2={ym} stroke="var(--line2)" strokeDasharray="4 4" />
        {[50, 60, 70, 80, 90, 100].map((f) => <text key={f} x={fx(f)} y={H - B + 16} textAnchor="middle" className="fill-[var(--ink3)] text-[11px]">{f}</text>)}
        <text x={(L + W - RT) / 2} y={H - 2} textAnchor="middle" className="fill-[var(--ink2)] text-[11.5px] font-medium">{T("Aderência ao ICP →", "ICP fit →", "ICP 匹配度 →")}</text>
        {dots.map(({ p, x, y, r }) => <g key={p.id} className="cursor-pointer" style={move(x, y)} onClick={() => onPick(p.id)} data-tt={p.name + "|" + T("Aderência ", "Fit ", "匹配度 ") + fit(p) + " · " + brl(revBrl(p)) + yr() + " · " + usdM(volOf(p))}>
          <circle r={r} fill={DOT[p.tier]} fillOpacity=".5" stroke={p.id === sel ? "var(--ink)" : DOT[p.tier]} strokeWidth={p.id === sel ? 2.5 : 1} />
        </g>)}
        {quad(W - RT - 8, TP + 18, T("Atacar agora", "Go now", "立即攻坚"), "var(--ink)")}
        {quad(xm - 8, TP + 18, T("Contas-baleia", "Whales", "大客户"), "var(--s7)")}
        {quad(W - RT - 8, H - B - 8, T("Ganho rápido", "Quick wins", "速赢"), "var(--ok)")}
        {quad(xm - 8, H - B - 8, T("Nutrir", "Nurture", "培育"), "var(--ink3)")}
        {labels.map(({ id, dx, end }) => { const d = dots.find((q) => q.p.id === id)!; return <g key={id} style={move(d.x, d.y)} className="pointer-events-none">
          <text x={dx} y={4} textAnchor={end ? "end" : "start"} stroke="var(--panel)" strokeWidth="3.5" paintOrder="stroke" strokeLinejoin="round" className="fill-[var(--ink)] text-[11.5px] font-semibold">{short(d.p)}</text></g>; })}
      </svg>
    </div>
  );
}

// ---------- Detail ----------
function Breakdown({ p }: { p: Prospect }) {
  const w = model().w;
  return <ul className="flex flex-col gap-2">{FACTORS.map((f) => <li key={f.k} className="text-[12.5px]" data-tt={TA(f.l) + "|" + TA(f.d)}>
    <div className="flex justify-between gap-2"><span className="text-ink2">{TA(f.l)}{w[f.k] !== 1 && <span className="ml-1 text-ink3">×{num(w[f.k], 2)}</span>}</span><b className="tabular-nums">{p.f[f.k]}<span className="font-normal text-ink3">/{f.max}</span></b></div>
    <div className="mt-1 h-1.5 rounded bg-sunk"><div className="h-full rounded bg-brand transition-[width] duration-500" style={{ width: (p.f[f.k] / f.max) * 100 + "%" }} /></div>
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
  if (!aiReady(ai)) return <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink2">{T("O briefing com pesquisa na web precisa de uma chave de IA.", "The web-researched brief needs an AI key.", "联网调研简报需要 AI 密钥。")}<Btn sm onClick={() => setUI({ dlg: "ai" })}><KeyRound className="h-3.5 w-3.5" />{T("Configurar IA", "Set up AI", "设置 AI")}</Btn></div>;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] text-ink3">{b ? "✦ " + modelName(b.model) + " · " + ago(b.at) + T(" atrás", " ago", "前") : (aiWeb(ai) ? T("Claude pesquisa notícias recentes e monta o briefing de conta.", "Claude searches recent news and writes the account brief.", "Claude 检索最新动态并撰写客户简报。") : aiFull(ai) ? T("A IA monta o briefing com as fontes do radar (este provedor não pesquisa na web).", "The AI writes the brief from the radar's sources (this provider does not search the web).", "AI 根据雷达来源撰写简报（该服务商不支持联网搜索）。") : T("Claude monta o briefing com as fontes do radar (sem pesquisa na web dentro do claude.ai).", "Claude writes the brief from the radar's sources (no web search inside claude.ai).", "Claude 根据雷达来源撰写简报（在 claude.ai 内无法联网检索）。"))}</span>
        {busy ? <Btn sm onClick={() => ctl.current?.abort()}><Square className="h-3.5 w-3.5" />{T("Parar", "Stop", "停止")}</Btn> : <Btn sm v="primary" onClick={run}><Sparkles className="h-3.5 w-3.5" />{b ? T("Refazer briefing", "Redo brief", "重新生成") : T("Briefing com Claude", "Brief with Claude", "Claude 简报")}</Btn>}
      </div>
      {err && <Msg tone="bad" className="mt-2">{err}</Msg>}
      {busy && <div className="mt-3">{q.map((x, i) => <Chip key={i} tone="info" className="mb-1 mr-1">🔎 {x}</Chip>)}<div className="mt-1 text-[13.5px] leading-relaxed text-ink2 [&_b]:font-semibold [&_b]:text-ink" dangerouslySetInnerHTML={{ __html: mdLite(live || "…") }} /></div>}
      {!busy && b && <div className="mt-3 rounded-xl bg-sunk p-3.5">
        <div className="text-[13.5px] leading-relaxed [&_b]:font-semibold" dangerouslySetInnerHTML={{ __html: mdLite(b.md) }} />
        {b.src.length > 0 && <ol className="mt-3 flex flex-col gap-1 border-t border-line pt-2 text-[12px]">{b.src.map((s, i) => <li key={i}><SafeLink href={s.url} className="inline-flex items-center gap-1 text-s7 underline-offset-2 hover:underline">{i + 1}. {s.title}<ExternalLink className="h-3 w-3" /></SafeLink></li>)}</ol>}
      </div>}
    </div>
  );
}

const lnkC = "inline-flex items-center gap-0.5 text-s7 hover:underline";
const STATUS: Record<string, [string, string, string]> = { valid: ["verificado", "verified", "已验证"], accept_all: ["domínio aceita tudo: confirmar", "catch-all domain: confirm", "全收域名：需确认"], unknown: ["não verificado", "unverified", "未验证"], invalid: ["inválido", "invalid", "无效"] };
/** One decision maker: initials (no photos), role and source, saved contact details, a Hunter email lookup and ready first messages. */
function PersonCard({ p, n, role, src, extra }: { p: Prospect; n: string; role: string; src?: React.ReactNode; extra?: boolean }) {
  useApp();
  const c = contactOf(p.id, n), co = short(p);
  const [mode, setMode] = React.useState<"" | "edit" | "msg">(""), [busy, setBusy] = React.useState(false), [err, setErr] = React.useState("");
  const [f, setF] = React.useState<Contact>({}), [tab, setTab] = React.useState<"email" | "whatsapp" | "linkedin">("email");
  const [ml, setMl] = React.useState<MLang>(getLang() === "pt" ? 0 : getLang() === "zh" ? 2 : 1);
  React.useEffect(() => { setMode(""); setErr(""); }, [p.id]);
  const find = async () => {
    setBusy(true); setErr("");
    try { const r = await hunterFind(p, n); if (!r.email) setErr(T("O Hunter não achou e-mail para esse nome nessa empresa.", "Hunter found no email for this name at this company.", "Hunter 未在该公司找到此人的邮箱。")); }
    catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const o = outreach(p, n, ml), wa = waDigits(c.phone || "");
  const msg = tab === "email" ? o.subject + "\n\n" + o.email : tab === "whatsapp" ? o.whatsapp : o.linkedin;
  const open = tab === "email" ? (c.email ? "mailto:" + c.email + "?subject=" + encodeURIComponent(o.subject) + "&body=" + encodeURIComponent(o.email) : "")
    : tab === "whatsapp" ? (wa ? "https://wa.me/" + wa + "?text=" + encodeURIComponent(o.whatsapp) : "") : liProfile(c.li) ? c.li! : liSearch(co, n);
  const openL = tab === "email" ? T("Abrir no e-mail", "Open in email", "在邮件中打开") : tab === "whatsapp" ? T("Abrir no WhatsApp", "Open in WhatsApp", "在 WhatsApp 中打开") : liProfile(c.li) ? T("Abrir perfil no LinkedIn", "Open LinkedIn profile", "打开领英主页") : T("Procurar no LinkedIn", "Search LinkedIn", "在领英搜索");
  const need = tab === "email" ? T("Sem e-mail ainda: use o Hunter ou edite o contato.", "No email yet: use Hunter or edit the contact.", "尚无邮箱：请用 Hunter 或编辑联系方式。") : T("Sem telefone ainda: edite o contato.", "No phone yet: edit the contact.", "尚无电话：请编辑联系方式。");
  const st = c.status ? STATUS[c.status] || [c.status, c.status, c.status] : null;
  const inp = (k: keyof Contact, ph: string, type = "text") => <Input type={type} placeholder={ph} value={(f[k] as string) || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="h-8 text-[12.5px]" />;
  return (
    <li data-testid="person" className="rounded-xl border border-line p-2.5">
      <div className="flex items-start gap-2.5">
        <span aria-hidden data-testid="avatar" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sunk text-[11.5px] font-bold text-ink2">{initials(n)}</span>
        <div className="min-w-0 flex-1 text-[13.5px] leading-snug">
          <a href={liProfile(c.li) ? c.li : liSearch(co, n)} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-s7 hover:underline" data-tt={liProfile(c.li) ? T("Perfil no LinkedIn", "LinkedIn profile", "领英主页") : T("Procurar no LinkedIn", "Search LinkedIn", "在领英搜索")}>{n}</a>
          <span className="text-ink2"> · {role}</span>{extra && <span className="text-ink3"> · {T("adicionado por você", "added by you", "由您添加")}</span>} {src}
          {c.pos && <div className="text-[12px] text-ink3">Hunter: {c.pos}</div>}
          {(c.email || c.phone || liProfile(c.li)) && <div data-testid="contact" className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]">
            {c.email && (safeMailto(c.email) ? <a href={safeMailto(c.email)!} className={lnkC}><Mail className="h-3.5 w-3.5" />{c.email}</a> : <span className={lnkC}>{c.email}</span>)}
            {c.email && st && <Chip tone={c.status === "valid" ? "ok" : c.status === "invalid" ? "bad" : ""} icon={false}>{TA(st)}{c.score != null ? " · " + c.score + "%" : ""}</Chip>}
            {c.phone && (wa ? <a href={"https://wa.me/" + wa} target="_blank" rel="noopener noreferrer" className={lnkC}>WhatsApp {c.phone}</a> : <span>{c.phone}</span>)}
            {liProfile(c.li) && <a href={c.li} target="_blank" rel="noopener noreferrer" className={lnkC}>LinkedIn<ExternalLink className="h-3 w-3" /></a>}
          </div>}
          {c.note && <p className="mt-1 text-[12px] text-ink3">{c.note}</p>}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Btn sm onClick={find} disabled={busy} data-testid="hunter-find"><Mail className="h-3.5 w-3.5" />{busy ? T("Buscando…", "Searching…", "查找中…") : c.email ? T("Buscar de novo (Hunter)", "Look up again (Hunter)", "重新查找（Hunter）") : T("Achar e-mail (Hunter)", "Find email (Hunter)", "查找邮箱（Hunter）")}</Btn>
            <Btn sm onClick={() => { setF(c); setMode(mode === "edit" ? "" : "edit"); }} data-testid="edit-contact">{T("Editar contato", "Edit contact", "编辑联系方式")}</Btn>
            <Btn sm onClick={() => setMode(mode === "msg" ? "" : "msg")} data-testid="msg-btn">{T("Mensagens prontas", "Ready messages", "现成消息")}</Btn>
            {extra && <Btn sm onClick={() => removeExtra(p.id, n)} aria-label={T("Remover pessoa", "Remove person", "移除此人")}><Trash2 className="h-3.5 w-3.5" /></Btn>}
          </div>
          {err && <Msg tone="bad" className="mt-2">{err}</Msg>}
          {mode === "edit" && <form className="mt-2 grid gap-1.5 sm:grid-cols-2" data-testid="contact-form" onSubmit={(e) => { e.preventDefault(); setContact(p.id, n, { email: f.email?.trim(), phone: f.phone?.trim(), li: f.li?.trim(), note: f.note?.trim(), src: c.src || "manual" }); setMode(""); }}>
            {inp("email", "E-mail", "email")}{inp("phone", T("Telefone / WhatsApp (+55 …)", "Phone / WhatsApp (+55 …)", "电话 / WhatsApp（+55 …）"), "tel")}
            {inp("li", "LinkedIn (https://www.linkedin.com/in/…)", "url")}{inp("note", T("Notas", "Notes", "备注"))}
            <div className="flex gap-1.5 sm:col-span-2"><Btn sm v="primary" type="submit">{T("Salvar", "Save", "保存")}</Btn><Btn sm type="button" onClick={() => { clearContact(p.id, n); setMode(""); }}>{T("Apagar dados", "Delete details", "删除信息")}</Btn></div>
          </form>}
          {mode === "msg" && <div className="mt-2 rounded-xl bg-sunk p-2.5" data-testid="msgs">
            <div className="flex flex-wrap items-center gap-2">
              <Seg size="sm" value={tab} options={[["email", "E-mail"], ["whatsapp", "WhatsApp"], ["linkedin", "LinkedIn"]]} onChange={setTab} />
              <Seg size="sm" value={String(ml) as "0" | "1" | "2"} options={[["0", "PT"], ["1", "EN"], ["2", "中文"]]} onChange={(v) => setMl(+v as MLang)} />
            </div>
            <textarea readOnly value={msg} data-testid="msg-text" className="mt-2 h-44 w-full resize-y rounded-lg border border-line bg-panel p-2 text-[12.5px] leading-relaxed" />
            {tab === "linkedin" && <div className="text-[11.5px] text-ink3" data-testid="li-count">{o.linkedin.length}/300 {T("caracteres (limite do convite)", "characters (invitation limit)", "字符（邀请上限）")}</div>}
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Btn sm onClick={() => copyText(msg)}><Copy className="h-3.5 w-3.5" />{T("Copiar", "Copy", "复制")}</Btn>
              {open ? <a href={open} target="_blank" rel="noopener noreferrer" data-testid="msg-open" className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-[12.5px] font-medium hover:border-ink">{openL}<ExternalLink className="h-3 w-3" /></a> : <span className="text-[12px] text-ink3">{need}</span>}
            </div>
            <p className="mt-1.5 text-[11.5px] text-ink3">{T("Troque [seu nome] e [telefone] antes de enviar.", "Replace [your name] and [phone] before sending.", "发送前请替换 [您的姓名] 与 [电话]。")}</p>
          </div>}
        </div>
      </div>
    </li>
  );
}
function AddPerson({ p }: { p: Prospect }) {
  const [on, setOn] = React.useState(false), [n, setN] = React.useState(""), [r, setR] = React.useState("");
  React.useEffect(() => { setOn(false); }, [p.id]);
  if (!on) return <button type="button" onClick={() => setOn(true)} data-testid="add-person" className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-s7 hover:underline"><UserPlus className="h-3.5 w-3.5" />{T("Adicionar pessoa (achada no LinkedIn)", "Add a person (found on LinkedIn)", "添加联系人（在领英找到）")}</button>;
  return <form className="mt-2 flex flex-wrap gap-1.5" onSubmit={(e) => { e.preventDefault(); if (n.trim()) { addExtra(p.id, n, r); setN(""); setR(""); setOn(false); } }}>
    <Input value={n} onChange={(e) => setN(e.target.value)} placeholder={T("Nome", "Name", "姓名")} className="h-8 w-44 text-[12.5px]" autoFocus />
    <Input value={r} onChange={(e) => setR(e.target.value)} placeholder={T("Cargo", "Role", "职位")} className="h-8 w-44 text-[12.5px]" />
    <Btn sm v="primary" type="submit">{T("Adicionar", "Add", "添加")}</Btn><Btn sm type="button" onClick={() => setOn(false)}>{T("Cancelar", "Cancel", "取消")}</Btn>
  </form>;
}
/** The user's Hunter key and the contacts file. Both stay in this browser. */
function ContactTools() {
  useApp();
  const [k, setK] = React.useState(""), [cr, setCr] = React.useState(""), [err, setErr] = React.useState(""), file = React.useRef<HTMLInputElement>(null);
  const credits = async () => { setErr(""); try { const c = await hunterCredits(); setCr(c ? T(c.available - c.used + " de " + c.available + " buscas livres no mês", c.available - c.used + " of " + c.available + " lookups left this month", "本月剩余 " + (c.available - c.used) + " / " + c.available + " 次查询") : ""); } catch (e) { setErr((e as Error).message); } };
  return (
    <div data-testid="contact-tools" className="mt-3 rounded-xl border border-dashed border-line p-2.5 text-[12px] leading-snug">
      <div className="font-semibold text-ink2">{T("Contatos: salvos neste navegador", "Contacts: saved in this browser", "联系方式：保存在本浏览器")}</div>
      <p className="mt-0.5 text-ink3">{T("E-mail, telefone e LinkedIn de cada decisor ficam salvos só aqui, fora dos dados compartilhados e da IA. Sem fotos: usamos as iniciais. Use só dados profissionais e respeite quem pedir para não ser contatado (LGPD).", "Each decision maker's email, phone and LinkedIn are saved here only, outside the shared data and the AI. No photos: we show initials. Use professional details only and honour anyone who asks not to be contacted (LGPD).", "每位决策人的邮箱、电话与领英仅保存在此处，不进入共享数据或 AI。不使用照片，仅显示首字母。仅使用职业信息，并尊重拒绝联系的请求（LGPD）。")}</p>
      {hasHunter() ? <div className="mt-1.5 flex flex-wrap items-center gap-2"><Chip tone="ok">{T("Hunter conectado", "Hunter connected", "Hunter 已连接")}</Chip>{cr && <span data-testid="hunter-credits">{cr}</span>}<Btn sm onClick={credits}>{T("Ver créditos", "Check credits", "查看额度")}</Btn><Btn sm onClick={() => { setHunterKey(""); setCr(""); }}>{T("Remover chave", "Remove key", "移除密钥")}</Btn></div>
        : <form className="mt-1.5 flex flex-wrap items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); if (k.trim()) { setHunterKey(k); setK(""); credits(); } }}>
          <Input type="password" value={k} onChange={(e) => setK(e.target.value)} placeholder={T("Sua chave da API do Hunter (hunter.io › API)", "Your Hunter API key (hunter.io › API)", "您的 Hunter API 密钥（hunter.io › API）")} className="h-8 w-72 text-[12.5px]" data-testid="hunter-key" autoComplete="off" />
          <Btn sm v="primary" type="submit"><KeyRound className="h-3.5 w-3.5" />{T("Salvar chave", "Save key", "保存密钥")}</Btn>
        </form>}
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Btn sm onClick={() => deliver("nexapay-contatos-" + isoDay(Date.now()) + ".csv", csv(contactRows()), "text/csv")} data-testid="contacts-export"><Download className="h-3.5 w-3.5" />{T("Exportar contatos (CSV)", "Export contacts (CSV)", "导出联系人（CSV）")}</Btn>
        <Btn sm onClick={() => file.current?.click()}><Upload className="h-3.5 w-3.5" />{T("Importar CSV", "Import CSV", "导入 CSV")}</Btn>
        <input ref={file} type="file" accept=".csv,text/csv" className="hidden" data-testid="contacts-import" onChange={async (e) => {
          const fl = e.target.files?.[0]; e.target.value = ""; if (!fl) return;
          try { const r = importCsv(await fl.text()); toast(T(r.ok + " contatos importados" + (r.skip ? ", " + r.skip + " ignorados" : ""), r.ok + " contacts imported" + (r.skip ? ", " + r.skip + " skipped" : ""), "已导入 " + r.ok + " 位联系人" + (r.skip ? "，跳过 " + r.skip : ""))); }
          catch (x) { setErr((x as Error).message); }
        }} />
      </div>
      {err && <Msg tone="bad" className="mt-2">{err}</Msg>}
    </div>
  );
}

/** Who decides: people named in public news (with source and date), LinkedIn searches by role in the user's own browser, and a live web lookup by Claude where the page has web access. */
function People({ p }: { p: Prospect }) {
  useApp();
  const ai = useAi(), known = PEOPLE[p.id] || [], b = radar().ppl?.[p.id], co = short(p);
  const [busy, setBusy] = React.useState(false), [live, setLive] = React.useState(""), [err, setErr] = React.useState(""), [q, setQ] = React.useState<string[]>([]);
  const ctl = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => ctl.current?.abort(), []);
  React.useEffect(() => { setLive(""); setErr(""); setQ([]); }, [p.id]);
  const run = async () => {
    setBusy(true); setErr(""); setLive(""); setQ([]); ctl.current = new AbortController();
    try { await findPeople(p.id, (e) => { if (e.type === "text") setLive((s) => s + e.delta); else if (e.type === "search") setQ((x) => [...x, e.query]); }, ctl.current.signal); setLive(""); }
    catch (e) { setErr(aiErr(e).message); }
    setBusy(false);
  };
  const lnk = "inline-flex items-center gap-0.5 text-s7 hover:underline";
  return (
    <div data-testid="people">
      <div className="mb-1.5 text-[12px] font-semibold text-ink3">{T("Decisores", "Decision makers", "决策人")}</div>
      {known.length + extrasOf(p.id).length > 0 ? <ul className="flex flex-col gap-2">
        {known.flatMap((x, i) => x.n.split(", ").map((n, j) => <PersonCard key={i + "-" + j} p={p} n={n} role={TA(x.r)} src={<a href={x.url} target="_blank" rel="noopener noreferrer" className={cn(lnk, "whitespace-nowrap text-[12px]")}>{x.src}{x.d ? " · " + monthTxt(x.d) : ""}<ExternalLink className="h-3 w-3" /></a>} />))}
        {extrasOf(p.id).map((x) => <PersonCard key={"x-" + x.n} p={p} n={x.n} role={x.r} extra />)}</ul>
        : <p className="text-[12.5px] text-ink3">{T("Nenhum nome nas notícias que encontramos: use a busca por cargo e adicione quem achar.", "No name in the news we found: use the search by role and add who you find.", "我们找到的新闻中没有具名人选：请按职位搜索并添加找到的人。")}</p>}
      <AddPerson p={p} />
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[12px]"><span className="text-ink3">{T("LinkedIn por cargo:", "LinkedIn by role:", "按职位搜领英：")}</span>
        {ROLE_Q[roleKey(p)].map((r, i) => <a key={i} href={liSearch(co, TA(r))} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-0.5 font-medium text-ink2 transition hover:border-ink hover:text-ink">{TA(r)}<ExternalLink className="h-3 w-3" /></a>)}</div>
      <ContactTools />
      <div className="mt-3">
        {aiWeb(ai) ? <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] text-ink3">{b ? "✦ " + modelName(b.model) + " · " + ago(b.at) + T(" atrás", " ago", "前") : T("Claude pesquisa na web quem ocupa esses cargos hoje, com fonte e data.", "Claude searches the web for who holds these roles today, with source and date.", "Claude 联网查找当前任职者，附来源与日期。")}</span>
          {busy ? <Btn sm onClick={() => ctl.current?.abort()}><Square className="h-3.5 w-3.5" />{T("Parar", "Stop", "停止")}</Btn> : <Btn sm onClick={run}><Search className="h-3.5 w-3.5" />{b ? T("Atualizar decisores", "Update decision makers", "更新决策人") : T("Decisores atuais com Claude", "Current decision makers with Claude", "用 Claude 查找当前决策人")}</Btn>}
        </div> : aiFull(ai) ? <p className="text-[12px] leading-snug text-ink3">{T("A busca ao vivo de decisores precisa de um provedor de IA que pesquise na web: Anthropic, OpenAI, OpenRouter ou xAI.", "The live lookup of decision makers needs an AI provider that searches the web: Anthropic, OpenAI, OpenRouter or xAI.", "实时查找决策人需要支持联网搜索的 AI 服务商：Anthropic、OpenAI、OpenRouter 或 xAI。")}</p>
          : hasBuiltIn() ? <p className="text-[12px] leading-snug text-ink3">{T("Busca ao vivo de decisores: na versão online, com a IA configurada, o Claude pesquisa na web. Aqui no claude.ai a página não tem acesso à internet. ", "Live lookup of decision makers: in the online version, with AI set up, Claude searches the web. Here in claude.ai the page has no internet access. ", "实时查找决策人：在线版配置 AI 后，Claude 会联网搜索。在 claude.ai 中页面无法联网。")}<a href={LIVE_URL} target="_blank" rel="noopener noreferrer" className={lnk}>{T("Abrir a versão online", "Open the online version", "打开在线版")}<ExternalLink className="h-3 w-3" /></a></p>
          : !aiOff(ai) && <div className="flex flex-wrap items-center gap-3 text-[12px] text-ink3">{T("Com a IA configurada, o Claude pesquisa na web quem ocupa esses cargos hoje.", "With AI set up, Claude searches the web for who holds these roles today.", "配置 AI 后，Claude 会联网查找当前任职者。")}<Btn sm onClick={() => setUI({ dlg: "ai" })}><KeyRound className="h-3.5 w-3.5" />{T("Configurar IA", "Set up AI", "设置 AI")}</Btn></div>}
        {err && <Msg tone="bad" className="mt-2">{err}</Msg>}
        {busy && <div className="mt-2">{q.map((x, i) => <Chip key={i} tone="info" className="mb-1 mr-1">🔎 {x}</Chip>)}<div className="mt-1 text-[13px] leading-relaxed text-ink2 [&_b]:font-semibold [&_b]:text-ink" dangerouslySetInnerHTML={{ __html: mdLite(live || "…") }} /></div>}
        {!busy && b && <div className="mt-2 rounded-xl bg-sunk p-3">
          <div className="text-[13px] leading-relaxed [&_b]:font-semibold" dangerouslySetInnerHTML={{ __html: mdLite(b.md) }} />
          {b.src.length > 0 && <ol className="mt-2 flex flex-col gap-1 border-t border-line pt-2 text-[12px]">{b.src.map((s, i) => <li key={i}><SafeLink href={s.url} className={lnk}>{i + 1}. {s.title}<ExternalLink className="h-3 w-3" /></SafeLink></li>)}</ol>}
        </div>}
      </div>
      <p className="mt-2 text-[11.5px] leading-snug text-ink3">{T("Só dados profissionais públicos (LGPD): nome, cargo e fonte. Cargos mudam: confirme no LinkedIn antes do contato. Os links abrem a busca no seu navegador; o painel não copia dados do LinkedIn.", "Public professional data only (LGPD): name, title and source. Titles change: confirm on LinkedIn before reaching out. The links open the search in your browser; the dashboard copies no LinkedIn data.", "仅限公开职业信息（LGPD）：姓名、职位与来源。职位会变动：联系前请在领英确认。链接在您的浏览器中打开搜索；本面板不复制领英数据。")}</p>
    </div>
  );
}

/** The revenue model in plain words: conversion rates by stage, the formula, a worked example and the totals per year and per month. */
function HowWeCalc({ live, totRev, totW, platRev, tail, grand }: { live: Prospect[]; totRev: number; totW: number; platRev: number; tail: number; grand: number }) {
  const m = model(), fx = usdBrl(), rate = takeRate(), fee = feePerPay();
  const ex = live.slice().sort((a, b) => revBrl(b) - revBrl(a))[0];
  const pct = (v: number, d = 0) => num(v, d) + "%";
  const rows: [string, number, string?][] = [
    [T("Contas nomeadas (potencial, se ganharmos todas)", "Named accounts (potential, if we win them all)", "具名客户（全部赢得时的潜力）"), totRev],
    [T("Pipeline ponderado (× chance da etapa)", "Weighted pipeline (× stage odds)", "加权管道（× 阶段成功率）"), totW, "var(--ok)"],
    [T("Plataformas", "Platforms", "平台"), platRev],
    [T("Cauda longa", "Long tail", "长尾"), tail],
    [T("Potencial total", "Total potential", "总潜力"), grand, "var(--ink)"],
  ];
  const Li = ({ k, children }: { k: string; children: React.ReactNode }) => <li className="flex gap-2"><b className="w-[92px] flex-none text-ink2">{k}</b><span>{children}</span></li>;
  return (
    <Panel className="mt-4" id="rd-how">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13.5px] font-semibold">{T("Como calculamos a receita", "How we calculate revenue", "收入如何计算")}<Listen k="rd-how" label={T("Como calculamos a receita", "How we calculate revenue", "收入如何计算")} /></div>
      <p className="mt-0.5 text-[12px] text-ink3">{T("Mesmos números dos controles acima: mude uma premissa e tudo aqui muda junto.", "Same numbers as the controls above: change an assumption and everything here moves with it.", "与上方控件同一组数字：调整假设，此处同步变化。")}</p>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,0.9fr)]">
        <div>
          <div className="mb-1.5 text-[12.5px] font-semibold">{T("Taxa de conversão por etapa", "Conversion rate by stage", "各阶段转化率")}</div>
          <table className="w-full text-[12.5px]"><thead><tr className="text-left text-ink3"><th className="py-1 font-medium">{T("Etapa", "Stage", "阶段")}</th><th className="py-1 text-right font-medium">{T("Chance", "Odds", "成功率")}</th><th className="py-1 text-right font-medium">{T("Contas", "Accounts", "客户")}</th></tr></thead>
            <tbody>{STAGES.map((s) => <tr key={s.k} className="border-t border-line"><td className="py-1">{TA(s.l)}</td><td className="py-1 text-right font-semibold tabular-nums">{pct(s.p * 100)}</td><td className="py-1 text-right tabular-nums text-ink2">{all().filter((p) => stageOf(p.id) === s.k).length}</td></tr>)}</tbody></table>
          <p className="mt-2 text-[11.5px] leading-snug text-ink3">{T("Uma conta nova entra no pipeline ponderado com 5% da receita dela; no piloto, 60%. Na cauda longa, a conversão é a captura de " + m.cap + "% (controle acima).", "A new account enters the weighted pipeline at 5% of its revenue; at pilot, 60%. In the long tail, conversion is the " + m.cap + "% capture (control above).", "新客户以其收入的 5% 计入加权管道；试点阶段为 60%。长尾的转化率即上方的 " + m.cap + "% 获取率。")}</p>
        </div>
        <div>
          <div className="mb-1.5 text-[12.5px] font-semibold">{T("Fórmula por conta", "Formula per account", "单个客户公式")}</div>
          <div className="rounded-xl bg-sunk p-3 text-[12.5px] font-semibold leading-snug">{T("Receita por ano = fluxo com a China × fatia × taxa × câmbio + pagamentos × tarifa fixa", "Revenue per year = flow with China × share × take × FX + payments × fixed fee", "年收入 = 对华资金流 × 份额 × 费率 × 汇率 + 付款笔数 × 固定费用")}</div>
          <ul className="mt-2 flex flex-col gap-1 text-[12px] leading-snug text-ink2">
            <Li k={T("Fluxo", "Flow", "资金流")}>{T("US$ por ano, no ponto da faixa escolhido (piso, meio, topo)", "US$ a year, at the chosen point of the range (low, middle, high)", "每年美元，按所选区间点（下限、中值、上限）")}</Li>
            <Li k={T("Fatia", "Share", "份额")}>{pct(m.share)} × {T("tipo de conta", "account type", "客户类型")}: {(Object.keys(TIER_INFO) as TierK[]).map((k) => TA(TIERS[k]) + " " + num(TIER_INFO[k].mult, 1)).join(" · ")}</Li>
            <Li k={T("Taxa", "Take", "费率")}>{pct(rate, 2)} {m.take == null ? T("(spreads do console: BRL→USD + USD→CNY)", "(console spreads: BRL→USD + USD→CNY)", "（控制台点差：BRL→USD + USD→CNY）") : T("(definida acima)", "(set above)", "（上方设定）")}; {T("plataformas × ", "platforms × ", "平台 × ")}{num(TIER_INFO.platform.take ?? 1, 2)}</Li>
            <Li k={T("Câmbio", "FX", "汇率")}>R$ {num(fx, 2)} {T("por US$ (console)", "per US$ (console)", "每美元（控制台）")}</Li>
            <Li k={T("Pagamentos", "Payments", "付款笔数")}>{T("fluxo × fatia ÷ pagamento médio de US$ " + num(m.ticket) + " mil; cada um rende ~R$ " + num(fee) + " de tarifa", "flow × share ÷ average payment of US$" + num(m.ticket) + "k; each earns ~R$" + num(fee) + " in fees", "资金流 × 份额 ÷ 平均单笔 " + num(m.ticket) + " 千美元；每笔约 R$" + num(fee) + " 费用")}</Li>
            <Li k={T("Por mês", "Per month", "每月")}>{T("receita por ano ÷ 12", "yearly revenue ÷ 12", "年收入 ÷ 12")}</Li>
            <Li k={T("Ponderada", "Weighted", "加权")}>{T("receita × chance da etapa (tabela ao lado)", "revenue × the stage's odds (table)", "收入 × 阶段成功率（见表）")}</Li>
            <Li k={T("Cauda longa", "Long tail", "长尾")}>{"US$ " + num(CHINA_IMPORTS_BN, 1) + T(" bi × ", "bn × ", " 十亿 × ") + pct(m.tail) + " × " + pct(m.cap) + " × " + pct(rate, 2) + " × R$ " + num(fx, 2)}</Li>
          </ul>
          {ex && <p className="mt-2 rounded-xl border border-line p-2.5 text-[12px] leading-snug" data-testid="how-ex"><b>{T("Exemplo", "Example", "示例")}: {short(ex)}</b> · US$ {num(volMid(ex), volMid(ex) < 10 ? 1 : 0)}{T(" mi", "M", " 百万")} × {pct(shareOf(ex) * 100, 1)} × {pct(takeOf(ex), 2)} × R$ {num(fx, 2)}{paysOf(ex) > 0 ? " + " + num(paysOf(ex)) + " × R$ " + num(fee) : ""} = <b>{brl(revBrl(ex))}{yr()}</b> = {brl(monthly(revBrl(ex)))}{T("/mês", "/mo", "/月")}. {T("Na etapa ", "At stage ", "在阶段 ")}{TA(STAGES.find((s) => s.k === stageOf(ex.id))!.l)} ({pct(stageP(ex.id) * 100)}): {brl(weighted(ex))}{yr()}.</p>}
        </div>
        <div>
          <div className="mb-1.5 text-[12.5px] font-semibold">{T("Totais", "Totals", "合计")}</div>
          <table className="w-full text-[12.5px]" data-testid="how-tot"><thead><tr className="text-left text-ink3"><th className="py-1 font-medium" /><th className="py-1 text-right font-medium">{T("por ano", "per year", "每年")}</th><th className="py-1 text-right font-medium">{T("por mês", "per month", "每月")}</th></tr></thead>
            <tbody>{rows.map(([k, v, c], i) => <tr key={i} className={cn("border-t border-line", i === rows.length - 1 && "border-t-2")}><td className="py-1 pr-2 leading-snug" style={c ? { color: c, fontWeight: 600 } : undefined}>{k}</td><td className="whitespace-nowrap py-1 text-right font-semibold tabular-nums">{brl(v)}</td><td className="whitespace-nowrap py-1 pl-2 text-right tabular-nums text-ink2">{brl(monthly(v))}</td></tr>)}</tbody></table>
          <p className="mt-2 text-[11.5px] leading-snug text-ink3">{T("O potencial supõe ganhar cada conta na fatia indicada; o ponderado é o que o funil de hoje sustenta.", "The potential assumes we win each account at the stated share; the weighted figure is what today's funnel supports.", "潜力假设按设定份额赢得每个客户；加权值是当前漏斗可支撑的数字。")}</p>
        </div>
      </div>
    </Panel>
  );
}

/** Every Brazil⇄China segment that fits NexaPay, by direction of the money. A row filters the radar to its companies. */
function SegMap({ open, seg, setSeg }: { open: Prospect[]; seg: string; setSeg: (k: string) => void }) {
  const go = (k: string) => { setSeg(seg === k ? "all" : k); requestAnimationFrame(() => document.getElementById("rd-list")?.scrollIntoView({ block: "start", behavior: "smooth" })); };
  const col = (flow: "imp" | "exp") => {
    const gs = SEGMENTS.filter((g) => g.flow === flow), tot = open.filter((p) => gs.some((g) => inSeg(p, g))).reduce((a, p) => a + revBrl(p), 0);
    return (
      <Panel pad={false}>
        <div className="flex items-baseline justify-between gap-2 border-b border-line px-4 py-2.5"><span className="text-[13px] font-bold" style={{ color: flow === "imp" ? "var(--s7)" : "var(--ok)" }}>{flow === "imp" ? T("Importa da China: o Brasil paga", "Imports from China: Brazil pays", "自华进口：巴西付款") : T("Exporta para a China: a China paga", "Exports to China: China pays", "对华出口：中国付款")}</span><b className="fig text-[13px]">{brl(tot)}{yr()}</b></div>
        <ul>{gs.map((g: Segment) => { const ps = open.filter((p) => inSeg(p, g)), v = ps.reduce((a, p) => a + revBrl(p), 0), on = seg === g.k;
          return <li key={g.k} className={cn("border-b border-line px-4 py-2.5 last:border-b-0", on && "bg-brand-soft")}>
            <div className="flex items-start justify-between gap-3">
              <button type="button" onClick={() => go(g.k)} aria-pressed={on} disabled={!ps.length} className="min-w-0 text-left disabled:cursor-default" data-seg={g.k}>
                <span className={cn("block text-[13.5px] font-semibold", ps.length && "hover:text-s7")}>{TA(g.l)}</span>
                <span className="block text-[12px] leading-snug text-ink2"><b className="fig text-ink">{g.v}</b> {TA(g.vl)}</span>
              </button>
              <span className="flex flex-none flex-col items-end text-right">{ps.length ? <><b className="fig whitespace-nowrap text-[13px]">{brl(v)}{yr()}</b><span className="text-[11.5px] text-ink3">{ps.length} {ps.length === 1 ? T("conta", "account", "客户") : T("contas", "accounts", "客户")}</span></> : g.cos?.length ? <span className="text-[11.5px] text-ink3">{g.cos.length} {g.cos.length === 1 ? T("empresa citada", "company cited", "家企业") : T("empresas citadas", "companies cited", "家企业")}</span> : <span className="text-[11.5px] text-ink3">{T("lead, sem conta", "lead, no account", "线索，暂无客户")}</span>}</span>
            </div>
            <p className="mt-1 text-[11.5px] leading-snug text-ink3">{TA(g.how)} <a href={g.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 whitespace-nowrap hover:text-s7">{g.src}<ExternalLink className="h-3 w-3" /></a></p>
            {g.ex && <p className="mt-0.5 text-[11.5px] leading-snug text-ink3">{TA(g.ex.t)} <a href={g.ex.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 whitespace-nowrap hover:text-s7">{g.ex.src}<ExternalLink className="h-3 w-3" /></a></p>}
            {g.cos && <ul className="mt-1 flex flex-col gap-0.5" data-testid="seg-cos">{g.cos.map((c) => <li key={c.n} className="text-[11.5px] leading-snug text-ink2"><b className="text-ink">{c.n}</b>: {TA(c.d)}{c.big && <span className="ml-1 whitespace-nowrap rounded bg-sunk px-1 text-[10.5px] text-ink3">{T("grande, só referência", "giant, reference only", "大型，仅作参照")}</span>} <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 whitespace-nowrap text-ink3 hover:text-s7">{c.src}<ExternalLink className="h-3 w-3" /></a></li>)}</ul>}
            {g.lead && <p className="mt-1 text-[11.5px] leading-snug text-ink3" data-testid="seg-lead"><b className="font-semibold text-ink2">{T("Onde achar contas", "Where to find accounts", "如何寻找客户")}:</b> {TA(g.lead)}</p>}
          </li>; })}</ul>
      </Panel>
    );
  };
  return <div data-testid="segmap">
    <div className="grid gap-3 lg:grid-cols-2">{col("imp")}{col("exp")}</div>
    <div className="mt-3 rounded-[14px] border border-line px-4 py-3" data-testid="seg-out"><div className="text-[12.5px] font-semibold">{T("Fora do ICP, de propósito", "Out of the ICP, on purpose", "刻意排除在 ICP 之外")}</div>
      <ul className="mt-1 flex flex-col gap-1">{SEG_OUT.map((x, i) => <li key={i} className="text-[11.5px] leading-snug text-ink3">{TA(x.t)}{x.url && <> <a href={x.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 whitespace-nowrap hover:text-s7">{x.src}<ExternalLink className="h-3 w-3" /></a></>}</li>)}</ul></div>
  </div>;
}

/** How big the prize is: public totals × our rate, with every assumption named. */
function MarketSize({ live }: { live: Prospect[] }) {
  const z = sizing(), core = live.filter((p) => p.tier === "core"), avg = core.length ? core.reduce((a, p) => a + revBrl(p), 0) / core.length : 0;
  const pct = (k: number) => num(k * 100) + "%", rate = num(takeRate(), 2) + "%";
  const Src = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-ink3 hover:text-s7">{children}<ExternalLink className="h-3 w-3" /></a>;
  const cards: { k: string; v: number; d: React.ReactNode; tone?: string }[] = [
    { k: T("Mercado total (TAM)", "Total market (TAM)", "总市场（TAM）"), v: z.tam, d: <>{T("US$ " + SZ.importsUSDbn + " bi importados da China em 2024 × nossa taxa de " + rate + ". ", "US$" + SZ.importsUSDbn + "bn imported from China in 2024 × our " + rate + " rate. ", "2024 年自华进口 " + SZ.importsUSDbn + "0 亿美元 × 我们的费率 " + rate + "。")}<Src href={SZ_SRC.mdic}>MDIC</Src></> },
    { k: T("Nosso alvo (SAM)", "Our target (SAM)", "目标市场（SAM）"), v: z.sam, tone: "var(--brand)", d: T(pct(SZ.samShare) + " desse valor, nas empresas médias sem mesa de câmbio nem tesouraria de grupo (premissa nossa).", pct(SZ.samShare) + " of that value, in mid-sized firms with no FX desk or group treasury (our assumption).", "其中 " + pct(SZ.samShare) + " 在无外汇团队、无集团资金部的中型企业（我们的假设）。") },
    { k: T("Marketplaces", "Marketplaces", "电商平台"), v: z.ecom, tone: "var(--info-fill)", d: <>{T("US$ " + SZ.ecomUSDbn + " bi de e-commerce cross-border em 2025, a preço de plataforma. ", "US$" + SZ.ecomUSDbn + "bn of cross-border e-commerce in 2025, at platform pricing. ", "2025 年跨境电商 " + SZ.ecomUSDbn + "0 亿美元，按平台价。")}<Src href={SZ_SRC.ecom}>NeoFeed</Src></> },
    { k: T("O que os bancos ganham hoje", "What banks earn today", "银行当前收入"), v: z.pool, tone: "var(--hot-fill)", d: <>{T("US$ 23 bi/ano com pagamentos internacionais de PMEs na América Latina, 19% no Brasil; a parte da China (~25%) é proporção nossa. ", "US$23bn a year from SME international payments in Latin America, 19% in Brazil; the China part (~25%) is our proportion. ", "拉美中小企业跨境支付年收入 230 亿美元，巴西占 19%；中国部分（约 25%）为我们按比例估算。")}<Src href={SZ_SRC.pool}>Mastercard / Bloomberg Línea</Src></> },
  ];
  return (
    <Panel className="mt-3">
      <div className="text-[13.5px] font-semibold">{T("Tamanho do mercado, por ano, na nossa taxa de hoje", "Market size, per year, at today's rate", "市场规模（按年，按当前费率）")}</div>
      <p className="mt-0.5 text-[12px] leading-snug text-ink3">{T("O total do radar soma só as " + live.length + " contas nomeadas, a " + model().share + "% do volume de cada uma. O mercado é de " + num(SZ.importers) + " importadores.", "The radar total only adds up the " + live.length + " named accounts, at " + model().share + "% of each one's volume. The market is " + num(SZ.importers) + " importers.", "雷达合计仅包括 " + live.length + " 家具名客户、每家 " + model().share + "% 的量。市场共有 " + num(SZ.importers) + " 家进口商。")}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map((c) => <div key={c.k} className="flex flex-col gap-1 rounded-[14px] border border-line p-3.5" style={c.tone ? { borderTopColor: c.tone, borderTopWidth: 3 } : undefined}>
        <span className="text-[12px] font-semibold text-ink2">{c.k}</span><b className="fig text-[22px] leading-tight">{brl(c.v)}<span className="ml-1 text-[12px] font-medium text-ink3">{yr()}</span></b><span className="text-[11.5px] leading-snug text-ink3">{c.d}</span></div>)}</div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="rounded-[14px] bg-sunk p-3.5">
          <div className="text-[12.5px] font-semibold">{T("Cenários em 3 a 5 anos (fatia do nosso alvo)", "Scenarios in 3 to 5 years (share of our target)", "3 至 5 年情景（目标市场份额）")}</div>
          <div className="mt-2 grid grid-cols-3 gap-2">{z.som.map((v, i) => <div key={i}><div className="text-[11.5px] text-ink3">{pct(SZ.som[i])}</div><b className="fig text-[18px]">{brl(v)}</b>{avg > 0 && <div className="text-[11.5px] leading-snug text-ink3">{T("≈ " + num(v / avg) + " contas centrais", "≈ " + num(v / avg) + " core accounts", "≈ " + num(v / avg) + " 家核心客户")}</div>}</div>)}</div>
          <p className="mt-2 text-[11.5px] leading-snug text-ink3">{T("Conta central média do radar: ", "Average core account on the radar: ", "雷达核心客户平均：")}{brl(avg)}{yr()}.</p>
        </div>
        <div className="rounded-[14px] bg-sunk p-3.5">
          <div className="text-[12.5px] font-semibold">{T("Quantas empresas cabem no ICP", "How many companies fit the ICP", "多少企业符合 ICP")}</div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px]"><b className="fig">{num(SZ.importers)}</b><span className="text-ink3">{T("importam da China", "import from China", "自华进口")}</span><span className="text-ink3">→</span><b className="fig">{num(SZ.midLarge)}</b><span className="text-ink3">{T("médias ou grandes", "mid-sized or large", "中大型")}</span><span className="text-ink3">→</span><b className="fig">{num(z.icp[0])}–{num(z.icp[1])}</b><span className="text-ink3">{T("no ICP", "in the ICP", "符合 ICP")}</span></div>
          <p className="mt-2 text-[11.5px] leading-snug text-ink3">{T("Os dois primeiros números são do MDIC (2024). O último é estimativa nossa: " + pct(SZ.icpBand[0]) + " a " + pct(SZ.icpBand[1]) + " das médias e grandes comprando US$ 2 mi ou mais por ano da China; não há dado público por faixa de valor. Contratos de câmbio pequenos pagam cerca de 4× o spread dos grandes, e é aí que o nosso preço ganha. ", "The first two numbers are from MDIC (2024). The last is our estimate: " + pct(SZ.icpBand[0]) + " to " + pct(SZ.icpBand[1]) + " of mid-sized and large firms buying US$2M or more a year from China; there is no public data by value band. Small FX contracts pay about 4× the spread of large ones, and that is where our price wins. ", "前两个数字来自 MDIC（2024）。最后一个为我们的估算：中大型企业中 " + pct(SZ.icpBand[0]) + " 至 " + pct(SZ.icpBand[1]) + " 每年自华采购 200 万美元以上；无按金额分档的公开数据。小额外汇合同的价差约为大额的 4 倍，这正是我们价格的优势所在。")}<Src href={SZ_SRC.bcb}>BCB</Src></p>
        </div>
      </div>
    </Panel>
  );
}

function RevenueCard({ p }: { p: Prospect }) {
  const v = volOf(p), sh = shareOf(p) * 100, rv = revBrl(p), sp = stageP(p.id);
  const Row = ({ k, children, top }: { k: string; children: React.ReactNode; top?: boolean }) => <div className={cn("flex justify-between gap-3", top && "border-t border-[color:var(--brand)] pt-1.5")}><span className="text-ink2">{k}</span><b className="whitespace-nowrap">{children}</b></div>;
  return (
    <div className="rounded-xl border border-brand bg-brand-soft p-4">
      <div className="text-[12px] font-semibold text-ink2">{T("Se ganharmos a conta", "If we win the account", "若赢得该客户")}</div>
      <div className="fig mt-0.5 text-[30px] font-bold leading-none"><Count v={rv} /><span className="ml-1 text-[14px] font-semibold text-ink2">{yr()}</span></div>
      <div className="mt-3 grid gap-1.5 text-[12.5px] leading-snug">
        <Row k={isExp(p) ? T("Recebimentos da China (estimativa)", "Receipts from China (estimate)", "来自中国的收款（估算）") : T("Pagamentos à China (estimativa)", "Payments to China (estimate)", "对华付款（估算）")}>{usdM(v)}{yr()}</Row>
        <Row k={T("Fatia que buscamos", "Share we aim for", "目标份额")}>{num(sh, sh < 10 ? 1 : 0)}%</Row>
        <Row k={T("Nossa taxa por pagamento", "Our take per payment", "每笔费率")}>{num(takeOf(p), 2)}%</Row>
        {paysOf(p) > 0 && <Row k={T("Tarifas fixas (~" + num(paysOf(p)) + " pagamentos)", "Fixed fees (~" + num(paysOf(p)) + " payments)", "固定费用（约 " + num(paysOf(p)) + " 笔）")}>{brl(feeRev(p))}</Row>}
        <Row k={T("Ponderado pela etapa", "Weighted by stage", "按阶段加权") + " (" + num(sp * 100) + "%)"} top>{brl(rv * sp)}</Row>
      </div>
      <p className="mt-2.5 text-[11.5px] leading-snug text-ink3">{T("Base", "Basis", "依据")}: {txt(p.basis) || "—"} · {T("confiança ", "confidence ", "可信度 ")}{TA(CONF[p.conf || "low"])}</p>
    </div>
  );
}

function Detail({ p }: { p: Prospect }) {
  const { S } = useApp(); void S;
  const notes = radar().notes[p.id] || [], f = fit(p), sec = sectorBy(p.sector);
  return (
    <Panel className="animate-rise">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {LOGO_WIDE[p.id] ? <span className="grid h-12 flex-none place-items-center rounded-[10px] bg-white px-2" style={{ boxShadow: "inset 0 0 0 1px var(--line)" }}><img src={LOGO_WIDE[p.id]} alt={p.name} className="h-10 w-auto max-w-[170px] object-contain" /></span> : <Mono p={p} size={48} />}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><h3 className="text-[21px] font-bold leading-tight">{p.name}</h3><Listen k="rd-detail" label={p.name} /><Chip tone={TIER_TONE[p.tier]} icon={false}>{TA(TIERS[p.tier])}</Chip>{isExp(p) && <Chip tone="ok" icon={false}>{T("Exporta para a China", "Exports to China", "对华出口")}</Chip>}{p.ai && <Chip tone="info" icon={false}>✦ {T("achado pelo Claude · verificar", "found by Claude · verify", "Claude 发现 · 待核实")}</Chip>}</div>
            <div className="mt-1 text-[13px] text-ink2">{TA(sec.l)} · {place(p)} · {txt(p.buys)}</div>
          </div>
        </div>
        <div className="text-right"><div className="fig text-[36px] font-bold leading-none">{f}</div><div className="text-[12px] text-ink3">{T("aderência ao ICP", "ICP fit", "ICP 匹配度")}</div></div>
      </div>
      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="flex flex-col gap-5">
          <RevenueCard p={p} />
          <Breakdown p={p} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div><div className="mb-1.5 text-[12px] font-semibold text-ink3">{T("Etapa", "Stage", "阶段")}</div><Select value={stageOf(p.id)} onChange={(e) => setStage(p.id, e.target.value as Stage)} aria-label={T("Etapa", "Stage", "阶段")}>{STAGES.map((s) => <option key={s.k} value={s.k}>{TA(s.l)}</option>)}</Select></div>
            <div><div className="mb-1.5 text-[12px] font-semibold text-ink3">{T("Prioridade", "Priority", "优先级")}{radar().pri[p.id] && <span className="ml-1 font-normal">· {opName(radar().pri[p.id].by)}</span>}</div><Seg size="sm" value={priOf(p.id)} onChange={(v) => setPri(p.id, v as Pri)} options={[["high", T("Alta", "High", "高")], ["normal", T("Normal", "Normal", "普通")], ["low", T("Baixa", "Low", "低")]]} /></div>
          </div>
          {p.ai && <Btn sm v="danger" onClick={() => removeAdded(p.id)}><Trash2 className="h-3.5 w-3.5" />{T("Remover do radar", "Remove from radar", "从雷达移除")}</Btn>}
        </div>
        <div className="flex flex-col gap-4">
          <div><div className="mb-1.5 text-[12px] font-semibold text-ink3">{T("Sinais públicos", "Public signals", "公开信号")}</div>
            <ul className="flex flex-col gap-2.5">{p.signals.map((s, i) => <li key={i} className="flex gap-2.5 text-[13.5px] leading-snug"><span className="mt-[2px] w-[52px] flex-none text-[11.5px] font-semibold tabular-nums text-ink3">{s.d ? monthTxt(s.d) : ""}</span><span>{sigTxt(s)} <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 whitespace-nowrap text-[12px] font-medium text-s7 hover:underline">{s.src}<ExternalLink className="h-3 w-3" /></a></span></li>)}</ul>
            {p.ai?.why && <p className="mt-2 text-[12.5px] text-ink2"><b className="text-s7">✦ {aiWho()}:</b> {p.ai.why}</p>}
            {p.caveat && <Msg tone="warn" className="mt-2">{TA(p.caveat)}</Msg>}
          </div>
          <div><div className="mb-1 text-[12px] font-semibold text-ink3">{T("Argumento", "Pitch", "销售话术")}</div><p className="text-[13.5px] leading-relaxed">{TA(pitchOf(p))}</p></div>
          <div><div className="mb-1 text-[12px] font-semibold text-ink3">{T("Quem procurar", "Who to approach", "接触对象")}</div><p className="text-[13.5px]">{TA(ROLES[p.tier])}</p></div>
          <People p={p} />
          <div><div className="mb-1 text-[12px] font-semibold text-ink3">{T("Papel na receita", "Role in revenue", "收入角色")}</div><p className="text-[13.5px]">{TA(TIER_INFO[p.tier].role)}</p></div>
        </div>
      </div>
      <div className="mt-5 grid gap-5 border-t border-line pt-4 lg:grid-cols-2">
        <div><div className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold"><Sparkles className="h-4 w-4 text-s7" />{T("Briefing de conta", "Account brief", "客户简报")}</div><BriefBox p={p} /></div>
        <div><div className="mb-2 text-[13px] font-semibold">{T("Notas", "Notes", "备注")}</div><Notes notes={notes} onAdd={(t) => addNote(p.id, t)} name={opName} /></div>
      </div>
    </Panel>
  );
}

// ---------- Page ----------
/** Scrolling strip of the newest dated public signals; hover pauses it, a click opens the company. */
function Ticker({ onPick }: { onPick: (id: string) => void }) {
  const [paused,setPaused] = React.useState(false);
  const items = recentSignals(16);
  if (!items.length) return null;
  const chip = (k: string, hidden: boolean) => items.map(({ p, s, d }, i) => <button key={k + i} type="button" tabIndex={hidden ? -1 : undefined} aria-hidden={hidden || undefined} onClick={() => onPick(p.id)} className="inline-flex flex-none items-center gap-2 rounded-full border border-line bg-panel py-1 pl-1 pr-3 text-[12.5px] transition hover:border-ink">
    <Mono p={p} size={22} /><b className="tabular-nums text-ink3">{monthTxt(d)}</b><b>{short(p)}</b><span className="max-w-[360px] truncate text-ink2">{sigTxt(s)}</span></button>);
  return (
    <div className="mt-4 flex items-center gap-2">
    <button className="nx-pill shrink-0" type="button" aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused? T("Retomar","Resume","继续"):T("Pausar","Pause","暂停")}</button>
    <div className="group relative min-w-0 overflow-hidden py-0.5 [mask-image:linear-gradient(90deg,transparent,#000_5%,#000_95%,transparent)]" aria-label={T("Sinais recentes", "Recent signals", "最新信号")}>
      <div style={paused?{animationPlayState:"paused"}:undefined} className="rd-marquee flex w-max gap-2 group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]">{chip("a", false)}{chip("b", true)}</div>
    </div>
    </div>
  );
}

function Pipeline({ stg, setStg }: { stg: "all" | Stage; setStg: (s: "all" | Stage) => void }) {
  const rows = STAGES.map((s) => { const ps = all().filter((p) => stageOf(p.id) === s.k), tot = ps.reduce((a, p) => a + revBrl(p), 0); return { s, n: ps.length, tot, v: tot * s.p }; });
  const mx = Math.max(1, ...rows.map((r) => r.tot));
  return (
    <>
      <div className="mb-1 flex items-center justify-between gap-2"><div className="text-[13.5px] font-semibold">{T("Pipeline por etapa", "Pipeline by stage", "按阶段的管道")}</div>{stg !== "all" && <button type="button" className="text-[12px] font-semibold text-s7 hover:underline" onClick={() => setStg("all")}>{T("Ver todas", "Show all", "显示全部")}</button>}</div>
      <p className="mb-3 text-[12px] text-ink3">{T("Barra cinza = potencial total; verde = ponderado pela chance da etapa. Toque numa etapa para filtrar.", "Grey bar = full potential; green = weighted by the stage's odds. Tap a stage to filter.", "灰条 = 全部潜力；绿条 = 按阶段成功率加权。点击阶段可筛选。")}</p>
      <ul className="flex flex-col gap-1.5">{rows.map(({ s, n, tot, v }) => <li key={s.k}><button type="button" onClick={() => setStg(stg === s.k ? "all" : s.k)} aria-pressed={stg === s.k} className={cn("w-full rounded-lg px-2 py-1.5 text-left transition hover:bg-sunk", stg === s.k && "bg-brand-soft hover:bg-brand-soft")}>
        <div className="flex items-baseline justify-between gap-2 text-[12.5px]"><span className="font-semibold">{TA(s.l)} <span className="font-normal text-ink3">· {n} · {num(s.p * 100)}%</span></span><b className="tabular-nums">{brl(v)}</b></div>
        <div className="relative mt-1 h-2 rounded bg-sunk"><div className="absolute inset-y-0 left-0 rounded bg-[var(--line2)] transition-[width] duration-700" style={{ width: (tot / mx) * 100 + "%" }} /><div className="absolute inset-y-0 left-0 rounded bg-ok-fill transition-[width] duration-700" style={{ width: (v / mx) * 100 + "%" }} /></div>
      </button></li>)}</ul>
    </>
  );
}

export default function Radar() {
  const { UI, S } = useApp(); void S;
  const ai = useAi(), ps = usePilot(), full = aiAgent(ai), m = model();
  const [tier, setTier] = React.useState<"all" | TierK>("all"), [sec, setSec] = React.useState("all"), [min, setMin] = React.useState("0"), [q, setQ] = React.useState(""), [stg, setStg] = React.useState<"all" | Stage>("all"), [by, setBy] = React.useState<SortK>("fit"), [seg, setSeg] = React.useState("all");
  const open = all().filter((p) => stageOf(p.id) !== "lost"), live = open.filter((p) => p.sector !== "platform"), plats = open.filter((p) => p.sector === "platform");
  const segK = SEGMENTS.find((g) => g.k === seg);
  const normalize = (v:string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  const filtered = tier!=="all" || stg!=="all" || sec!=="all" || min!=="0" || seg!=="all" || !!q;
  function resetFilters() {setTier("all");setSec("all");setMin("0");setQ("");setStg("all");setSeg("all");}
  const list = ranked(by).filter((p) => (!segK || inSeg(p, segK)) && (tier === "all" || p.tier === tier) && (sec === "all" || p.sector === sec) && (stg === "all" || stageOf(p.id) === stg) && fit(p) >= +min && (!q || normalize(p.name + " " + p.city + " " + p.uf + " " + txt(p.buys)).includes(normalize(q))));
  const wanted = UI.sel.radar;
  // A company just opened from elsewhere (search, another page) clears filters that would hide it.
  // A filter the visitor changes afterwards wins: the selection then falls back to the first company listed.
  const lastWanted = React.useRef(wanted);
  if (wanted !== lastWanted.current) { lastWanted.current = wanted; if (wanted && all().some((p) => p.id === wanted) && !list.some((p) => p.id === wanted)) resetFilters(); }
  const sel = wanted && list.some((p) => p.id === wanted) ? wanted : list[0]?.id || null, cur = all().find((p) => p.id === sel);
  const pick = (id: string) => { if(!list.some(p=>p.id===id)) resetFilters(); setSel("radar", id); requestAnimationFrame(() => document.getElementById("rd-detail")?.scrollIntoView({ block: "nearest", behavior: "smooth" })); };
  const lastScan = radar().lastScan, nAi = radar().added.length;
  const sum = (f: (p: Prospect) => number) => live.reduce((a, p) => a + f(p), 0);
  const totRev = sum(revBrl), totW = sum(weighted), totVol = sum(volMid), expVol = live.filter(isExp).reduce((a, p) => a + volMid(p), 0);
  const platRev = plats.reduce((a, p) => a + revBrl(p), 0), tail = tailRev(), grand = totRev + platRev + tail;
  const top5 = live.map(revBrl).sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0);
  const bySec = SECTORS.map((s) => ({ s, v: live.filter((p) => p.sector === s.k).reduce((a, p) => a + revBrl(p), 0) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const wChanged = (Object.keys(W1) as FactorK[]).some((k) => m.w[k] !== 1);
  const exportCsv = () => deliver("nexapay-prospect-radar.csv", csv([["rank", "company", "fit", "tier", "sector", "flow", "city", "state", "stage", "priority", "est_china_flow_usd_m_low", "est_china_flow_usd_m_high", "confidence", "basis", "revenue_brl_per_year", "weighted_brl", "take_rate_pct", "share_pct", "buys", "sources"],
    ...ranked(by).map((p, i) => [i + 1, p.name, fit(p), p.tier, p.sector, isExp(p) ? "export" : "import", p.city, p.uf, stageOf(p.id), priOf(p.id), volOf(p)[0], volOf(p)[1], p.conf || "low", txt(p.basis), Math.round(revBrl(p)), Math.round(weighted(p)), takeRate(), Math.round(shareOf(p) * 1000) / 10, txt(p.buys), p.signals.map((s) => s.url).join(" ")])]), "text/csv");
  return (
    <div className="rd-page animate-rise">
      <PageHead listen="p-radar" title={T("Radar de clientes", "Client radar", "客户雷达")}
        sub={T("Quem compra da China, ou vende para ela, e mais se parece com o nosso cliente ideal, por que agora e quanto cada empresa pode render por ano. Fontes públicas em cada conta.", "Who buys from China, or sells to it, and looks most like our ideal customer, why now, and how much each company could earn us a year. Public sources on every account.", "谁从中国采购或向中国销售、最像我们的理想客户、为何是现在，以及每家企业每年能带来多少收入。每个客户均附公开来源。")}
        right={<div className="flex flex-wrap items-center gap-2">
          <Btn sm onClick={() => document.getElementById("leads-100")?.scrollIntoView({ block: "start", behavior: "smooth" })}><Star className="h-3.5 w-3.5" />{T("Leads verificados", "Verified leads", "已核实线索")}</Btn>
          <Btn sm onClick={() => document.getElementById("partners")?.scrollIntoView({ block: "start", behavior: "smooth" })}><Star className="h-3.5 w-3.5" />{T("Parceiros e canais", "Partners and channels", "合作伙伴与渠道")}</Btn>
          <Btn sm onClick={exportCsv}><Download className="h-3.5 w-3.5" />CSV</Btn>
          {aiOff(ai) ? <Chip tone="mute" icon={false}>{NOT_CONFIGURED()}</Chip> : !full ? <Btn sm onClick={() => setUI({ dlg: "ai" })}><KeyRound className="h-3.5 w-3.5" />{T("Configurar IA", "Set up AI", "设置 AI")}</Btn>
            : ps.busy && ps.kind === "radar" ? <Btn sm onClick={stopRun}><Square className="h-3.5 w-3.5" />{T("Parar busca", "Stop search", "停止搜索")}</Btn>
            : <Btn sm v="primary" disabled={ps.busy} onClick={() => runRadarScan()}><Sparkles className="h-3.5 w-3.5" />{T("Achar mais com Claude", "Find more with Claude", "用 Claude 寻找更多")}</Btn>}
        </div>} />

      <Funnel />

      {/* Radar */}
      <div id="rd-list" className="scroll-mt-20" />
      <SecHead listen="rd-list" title={T("Radar", "Radar", "雷达")} note={T(list.length + " de " + all().length + " empresas" + (nAi ? " · " + nAi + " achadas pelo Claude" : "") + (lastScan ? " · última busca " + ago(lastScan) : ""), list.length + " of " + all().length + " companies" + (nAi ? " · " + nAi + " found by Claude" : "") + (lastScan ? " · last search " + ago(lastScan) + " ago" : ""), list.length + " / " + all().length + " 家企业" + (nAi ? " · Claude 发现 " + nAi + " 家" : "") + (lastScan ? " · 上次搜索 " + ago(lastScan) + "前" : ""))}
        right={<div className="flex flex-wrap items-center gap-2">
          {filtered && <Btn sm onClick={resetFilters}><RotateCcw size={14}/>{T("Limpar filtros","Clear filters","清除筛选")}</Btn>}
          {segK && <button type="button" onClick={() => setSeg("all")} className="inline-flex h-8 items-center gap-1 rounded-full bg-brand-soft px-3 text-[12.5px] font-semibold" data-testid="seg-chip">{T("Segmento", "Segment", "细分")}: {TA(segK.l)} <X className="h-3.5 w-3.5" /></button>}
          <Pills value={tier} onChange={setTier} items={[["all", T("Todos", "All", "全部")], ...TIER_KEYS.map((k) => [k, TA(TIERS[k])] as [TierK, string])]} />
          <Select value={sec} onChange={(e) => setSec(e.target.value)} aria-label={T("Setor", "Sector", "行业")} className="h-8 w-auto text-[13px]"><option value="all">{T("Todos os setores", "All sectors", "全部行业")}</option>{SECTORS.filter((s) => all().some((p) => p.sector === s.k)).map((s) => <option key={s.k} value={s.k}>{TA(s.l)}</option>)}</Select>
          <Select value={min} onChange={(e) => setMin(e.target.value)} aria-label={T("Aderência mínima", "Minimum fit", "最低匹配度")} className="h-8 w-auto text-[13px]">{["0", "60", "75", "85"].map((v) => <option key={v} value={v}>{v === "0" ? T("Qualquer nota", "Any score", "任意分数") : "≥ " + v}</option>)}</Select>
          <label className="relative"><Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-ink3" /><Input aria-label={T("Buscar empresa ou cidade","Find a company or city","搜索公司或城市")} value={q} onChange={(e) => setQ(e.target.value)} placeholder={T("Buscar", "Search", "搜索")} className="h-8 w-32 pl-8 text-[13px]" /></label>
        </div>} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <Panel>
          <RadarChart list={list} sel={sel} onPick={pick} />
          <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12px] text-ink2">{TIER_KEYS.map((k) => <span key={k} className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full" style={{ background: DOT[k] }} />{TA(TIERS[k])}</span>)}<span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-dashed border-ink2" />{T("achado pelo Claude", "found by Claude", "Claude 发现")}</span><span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full ring-[1.5px] ring-hot-fill" />{T("prioridade alta", "high priority", "高优先级")}</span></div>
          <p className="mt-2 text-center text-[11.5px] text-ink3">{T("Centro = nota 100 (anéis 90, 80, 70, 60). Tamanho do ponto = receita possível.", "Centre = score 100 (rings 90, 80, 70, 60). Dot size = possible revenue.", "中心 = 100 分（圆环 90、80、70、60）。点的大小 = 可能收入。")}</p>
          <p className="mt-1 text-center text-[11px] text-ink3" data-testid="tm-note">{T("Logos são marcas de seus donos, usadas só para identificar as empresas; não indicam parceria.", "Logos are trademarks of their owners, used only to identify the companies; they imply no partnership.", "标志归其所有者所有，仅用于识别企业，不代表合作关系。")}</p>
        </Panel>
        <Panel pad={false}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5"><span className="text-[12.5px] font-semibold text-ink2">{stg !== "all" ? <>{TA(STAGES.find((s) => s.k === stg)!.l)} <button type="button" className="ml-1 text-s7 hover:underline" onClick={() => setStg("all")}>✕</button></> : T("Ordenar por", "Sort by", "排序")}</span><Seg size="sm" value={by} onChange={(v) => setBy(v as SortK)} options={[["fit", T("Aderência", "Fit", "匹配度")], ["rev", T("Receita", "Revenue", "收入")]]} /></div>
          <ol className="max-h-[520px] overflow-y-auto">{list.map((p, i) => { const on = p.id === sel, f = fit(p); return <li key={p.id}>
            <button type="button" onClick={() => pick(p.id)} aria-current={on ? "true" : undefined} className={cn("grid w-full grid-cols-[18px_34px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line px-4 py-2.5 text-left transition last:border-b-0 hover:bg-sunk", on && "bg-brand-soft hover:bg-brand-soft")}>
              <span className="text-[12px] font-semibold tabular-nums text-ink3">{i + 1}</span>
              <Mono p={p} />
              <span className="min-w-0"><span className="flex items-center gap-1.5 truncate text-[14px] font-semibold">{priOf(p.id) === "high" && <Star className="h-3.5 w-3.5 flex-none fill-[var(--brand)] text-brand" />}{p.ai && <span className="text-s7">✦</span>}<span className="truncate">{p.name}</span></span><span className="block truncate text-[12px] text-ink3">{TA(sectorBy(p.sector).l)} · {place(p)} · {TA(STAGES.find((s) => s.k === stageOf(p.id))!.l)}</span></span>
              <span className="flex flex-col items-end gap-0.5"><span className="flex items-center gap-2"><span className="hidden h-1.5 w-12 overflow-hidden rounded bg-sunk sm:block"><span className="block h-full rounded bg-brand transition-[width] duration-500" style={{ width: f + "%" }} /></span><b className="fig w-7 text-right text-[15px]">{f}</b></span><span className="whitespace-nowrap text-[11.5px] font-semibold tabular-nums text-ok">{brl(revBrl(p))}{yr()}</span></span>
            </button></li>; })}
            {!list.length && <li className="px-5 py-8 text-center text-[13.5px] text-ink3">{T("Nenhuma empresa com esses filtros.", "No company matches these filters.", "没有符合筛选条件的企业。")}</li>}
          </ol>
        </Panel>
      </div>

      {/* Money map and pipeline */}
      <SecHead listen="rd-money" title={T("Onde está o dinheiro", "Where the money is", "钱在哪里")} note={T("Cada bolha é uma empresa: mais à direita, mais aderência; mais acima, mais receita. Tamanho = fluxo com a China (pagamentos ou recebimentos).", "Each bubble is a company: further right, better fit; higher up, more revenue. Size = flow with China (payments or receipts).", "每个气泡是一家企业：越靠右匹配度越高，越靠上收入越多。大小 = 对华资金流（付款或收款）。")} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel><MoneyMap list={list} sel={sel} onPick={pick} /></Panel>
        <Panel><Pipeline stg={stg} setStg={setStg} /></Panel>
      </div>

      {/* Global ICP map: the segment and tier cards, and the weights, filter and reorder the radar above */}
      <SecHead listen="rd-map" title={T("Mapa do ICP global", "Global ICP map", "全球 ICP 地图")} note={T(SEGMENTS.length + " segmentos de comércio Brasil⇄China, nos dois sentidos, cada um com um número público e empresas reais com fonte. Toque num segmento para ver as contas no radar.", SEGMENTS.length + " Brazil⇄China trade segments, both directions, each with a public figure and real companies with sources. Tap a segment to see its accounts on the radar.", SEGMENTS.length + " 个巴西⇄中国双向贸易细分，每个均附公开数据与有来源的真实企业。点击细分查看雷达中的客户。")} />
      <SegMap open={open} seg={seg} setSeg={setSeg} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{TIER_KEYS.map((k) => { const ps2 = open.filter((p) => p.tier === k), v = ps2.reduce((a, p) => a + revBrl(p), 0);
        return <button key={k} type="button" data-tier={k} onClick={() => setTier(tier === k ? "all" : k)} aria-pressed={tier === k} className={cn("flex flex-col gap-1 rounded-[14px] border bg-panel p-4 text-left transition hover:border-ink", tier === k ? "border-ink" : "border-line")}>
          <span className="flex items-center gap-2 text-[13px] font-semibold"><i className="h-3 w-3 rounded-full" style={{ background: DOT[k] }} />{TA(TIERS[k])} · {ps2.length}</span>
          <b className="fig text-[24px] leading-tight"><Count v={v} /><span className="ml-1 text-[12px] font-medium text-ink3">{yr()}</span></b>
          <span className="text-[12.5px] leading-snug text-ink2">{TA(TIER_INFO[k].role)}</span>
        </button>; })}</div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Panel>
          <div className="mb-3 flex items-start justify-between gap-2"><div><div className="text-[13.5px] font-semibold">{T("Pesos da nota de aderência", "Fit score weights", "匹配度权重")}</div><div className="text-[12px] text-ink3">{T("Mude um peso e o radar se reorganiza na hora.", "Change a weight and the radar reorders instantly.", "调整权重，雷达即时重排。")}</div></div>
            {wChanged && <Btn sm onClick={resetWeights}><RotateCcw className="h-3.5 w-3.5" />{T("Padrão", "Reset", "重置")}</Btn>}</div>
          <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">{FACTORS.map((f) => <div key={f.k} data-tt={TA(f.l) + "|" + TA(f.d)}><Slider label={TA(f.l) + " · " + f.max + " pts"} value={m.w[f.k]} min={0} max={2} step={0.25} onChange={(v) => setModel({ w: { ...m.w, [f.k]: v } })} fmt={(v) => "×" + num(v, 2)} /></div>)}</div>
        </Panel>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{MARKET.map((x, i) => <a key={i} href={x.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col gap-1 rounded-[14px] border border-line bg-panel p-3.5 transition hover:border-ink">
          <b className="fig text-[22px] leading-tight">{x.v}</b><span className="text-[12px] leading-snug text-ink2">{TA(x.l)}</span><span className="mt-auto inline-flex items-center gap-1 pt-1 text-[11.5px] text-ink3 group-hover:text-s7">{x.src}<ExternalLink className="h-3 w-3" /></span></a>)}</div>
      </div>
      <MarketSize live={live} />

      <div id="rd-detail" className="mt-4 scroll-mt-20">{cur && <Detail key={cur.id} p={cur} />}</div>

      {/* Revenue cockpit */}
      <section className="relative mt-12 overflow-hidden rounded-[18px] border border-line bg-panel p-5 sm:p-6" aria-label={T("Potencial de receita", "Revenue potential", "收入潜力")}>
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand opacity-25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-s7 opacity-10 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-ink2"><span className="relative flex h-2.5 w-2.5 flex-none"><span className="absolute inline-flex h-full w-full rounded-full bg-ok-fill opacity-70 motion-safe:animate-ping" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-ok-fill" /></span>{T("Receita potencial por ano, se ganharmos as " + live.length + " contas", "Yearly revenue if we win all " + live.length + " accounts", "若赢得全部 " + live.length + " 家客户的年收入")}</div>
            <div className="fig mt-1 text-[clamp(38px,6vw,60px)] font-bold leading-[1.02] tracking-tight"><Count v={totRev} /></div>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px] text-ink2" aria-label={T("Potencial total", "Total potential", "总潜力")}>
              <span>+ {T("Plataformas", "Platforms", "平台")} <b className="fig text-ink"><Count v={platRev} /></b></span>
              <span>+ {T("Cauda longa", "Long tail", "长尾")} <b className="fig text-ink"><Count v={tail} /></b></span>
              <span>= {T("Potencial total", "Total potential", "总潜力")} <b className="fig text-[17px] text-ink"><Count v={grand} /></b>{yr()}</span>
            </div>
            <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-sunk">{bySec.map(({ s, v }) => <span key={s.k} className="h-full transition-[width] duration-700" style={{ width: (v / Math.max(1, totRev)) * 100 + "%", background: s.color }} data-tt={TA(s.l) + "|" + brl(v) + yr()} />)}</div>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-ink2">{bySec.slice(0, 6).map(({ s, v }) => <button type="button" key={s.k} onClick={() => setSec(sec === s.k ? "all" : s.k)} className={cn("inline-flex items-center gap-1 rounded hover:text-ink", sec === s.k && "font-semibold text-ink")}><i className="h-2 w-2 rounded-full" style={{ background: s.color }} />{TA(s.l)} {num((v / Math.max(1, totRev)) * 100)}%</button>)}</div>
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-3">
              <div data-tt={T("Pipeline ponderado|Receita de cada conta × chance da etapa em que ela está.", "Weighted pipeline|Each account's revenue × the odds of its current stage.", "加权管道|每个客户的收入 × 其当前阶段的成功率。")}><div className="text-[12px] text-ink3">{T("Pipeline ponderado", "Weighted pipeline", "加权管道")}</div><b className="fig text-[17px] sm:text-[19px]"><Count v={totW} /></b></div>
              <div data-tt={T("Fluxo com a China|Pagamentos dos importadores mais recebimentos dos exportadores, por ano.", "Flow with China|Importers' payments plus exporters' receipts, per year.", "对华资金流|进口商付款加出口商收款（每年）。")}><div className="text-[12px] text-ink3">{T("Fluxo com a China", "Flow with China", "对华资金流")}</div><b className="fig text-[17px] sm:text-[19px]"><Count v={totVol} f={(n) => T("US$ " + num(n) + " mi", "US$" + num(n) + "M", num(n * 100) + " 万美元")} /></b><span className="text-[11.5px] text-ink3">{yr()}</span>{expVol > 0 && <div className="text-[11.5px] text-ink3">{T("exportações: US$ " + num(expVol) + " mi", "exports: US$" + num(expVol) + "M", "出口：" + num(expVol * 100) + " 万美元")}</div>}</div>
              <div><div className="text-[12px] text-ink3">{T("5 maiores contas", "Top 5 accounts", "前 5 大客户")}</div><b className="fig text-[17px] sm:text-[19px]">{num((top5 / Math.max(1, totRev)) * 100)}%</b><span className="text-[11.5px] text-ink3"> {T("da receita", "of revenue", "收入占比")}</span></div>
            </div>
          </div>
          <div className="flex flex-col gap-4 rounded-[14px] border border-line bg-[color-mix(in_srgb,var(--panel)_85%,transparent)] p-4 backdrop-blur">
            <div className="text-[13px] font-semibold">{T("Premissas: mude e veja a receita mudar", "Assumptions: change them and watch revenue move", "假设：调整后收入实时变化")}</div>
            <Slider label={T("Nossa taxa por pagamento", "Our take per payment", "每笔费率")} value={takeRate()} min={0.2} max={1.2} step={0.05} onChange={(v) => setModel({ take: v })} fmt={(v) => num(v, 2) + "%"}
              hint={<>{T("No console hoje: ", "Console today: ", "控制台当前：")}{num(consoleTake(), 2)}% (BRL→USD + USD→CNY){m.take != null && <button type="button" className="ml-2 font-semibold text-s7 hover:underline" onClick={() => setModel({ take: null })}>{T("usar esta", "use it", "使用")}</button>}</>} />
            <Slider label={T("Fatia do volume que buscamos", "Share of their volume we aim for", "目标份额")} value={m.share} min={5} max={80} step={5} onChange={(v) => setModel({ share: v })} fmt={(v) => v + "%"} accent="var(--s7)"
              hint={T("Contas estratégicas contam 40% disso; parceiros de canal, 60%; marketplaces, 20%, a 45% da nossa taxa.", "Strategic accounts count 40% of this; channel partners 60%; marketplaces 20%, at 45% of our rate.", "战略客户按此 40% 计，渠道伙伴 60%，电商平台 20%（费率按 45%）。")} />
            <Slider label={T("Pagamento médio a um fornecedor", "Average payment to a supplier", "单笔平均付款")} value={m.ticket} min={10} max={200} step={5} onChange={(v) => setModel({ ticket: v })} fmt={(v) => "US$ " + num(v) + "k"} accent="var(--s3)"
              hint={T("Cada pagamento rende a tarifa fixa do console: ~", "Each payment earns the console's fixed fee: ~", "每笔付款收取控制台固定费用：约 ") + "R$ " + num(feePerPay()) + T(" (R$ 100 + US$ 25).", " (R$100 + US$25).", "（R$100 + US$25）。")} />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]"><span>{T("Volume de cada conta", "Each account's volume", "各客户采购量")}</span>
              <Seg size="sm" value={String(m.vpos)} onChange={(v) => setModel({ vpos: +v })} options={[["0", T("Piso", "Low", "下限")], ["0.5", T("Meio", "Middle", "中值")], ["1", T("Topo", "High", "上限")]] as [string, string][]} /></div>
            <Slider label={T("Cauda longa: importações da China por médios fora do radar", "Long tail: China imports by mid-sized firms off the radar", "长尾：雷达外中型企业的对华进口")} value={m.tail} min={5} max={40} step={5} onChange={(v) => setModel({ tail: v })} fmt={(v) => v + "%"} accent="var(--s3)"
              hint={<>{T("Base: o Brasil importou US$ " + num(CHINA_IMPORTS_BN, 1) + " bi da China em 2025 ", "Basis: Brazil imported US$" + num(CHINA_IMPORTS_BN, 1) + "bn from China in 2025 ", "依据：2025 年巴西自华进口 " + num(CHINA_IMPORTS_BN * 10, 0) + " 亿美元 ")}(<a href={CHINA_IMPORTS_SRC.url} target="_blank" rel="noopener noreferrer" className="underline">{CHINA_IMPORTS_SRC.t}</a>)</>} />
            <Slider label={T("Quanto dessa cauda capturamos", "How much of that tail we capture", "我们可获得的长尾份额")} value={m.cap} min={1} max={10} step={1} onChange={(v) => setModel({ cap: v })} fmt={(v) => v + "%"} accent="var(--s3)" />
            <p className="text-[11.5px] leading-snug text-ink3">{T("O volume de cada empresa é uma estimativa a partir de fontes públicas (faixa, base e confiança em cada conta). Confirme na primeira conversa.", "Each company's volume is an estimate from public sources (range, basis and confidence on each account). Confirm it on the first call.", "各企业的量为基于公开来源的估算（每个客户都列出区间、依据与可信度），请在首次沟通时确认。")}</p>
          </div>
        </div>
      </section>

      <HowWeCalc live={live} totRev={totRev} totW={totW} platRev={platRev} tail={tail} grand={grand} />

      <Ticker onPick={pick} />

      <Msg tone="info" className="mt-4">{T("Empresas reais, a partir de fontes públicas citadas. Nenhuma é cliente; os dados não foram verificados com as empresas. Confirme antes de qualquer contato e use só dados profissionais públicos (LGPD).", "Real companies, from the public sources cited. None is a customer; the facts were not verified with the companies. Check before any outreach and use only public professional data (LGPD).", "以下为真实企业，信息来自所引公开来源。均非现有客户，信息未经企业核实。联系前请核实，且仅使用公开职业信息（LGPD）。")}</Msg>

      {(ps.kind === "radar" && (ps.busy || ps.live)) || (ps.err && !ps.busy) ? <Panel className="mt-4">
        <div className="flex items-center gap-2 text-[13px] font-semibold"><RadarIc className={cn("h-4 w-4 text-s7", ps.busy && "motion-safe:animate-spin")} />{ps.busy ? !aiWeb(ai) ? T("Procurando empresas…", "Looking for companies…", "正在寻找企业…") : T("Claude está pesquisando na web…", "Claude is searching the web…", "Claude 正在联网搜索…") : aiWho()}</div>
        {ps.err && <p className="mt-2 text-[13px] text-hot">{ps.err}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">{ps.events.map((e, i) => e.type === "search" ? <Chip key={i} tone="info">🔎 {e.query}</Chip> : e.type === "tool" ? <Chip key={i} tone={e.out.ok ? "ok" : "bad"}>{e.out.ok ? "+ " + String(e.input.name || e.name) : String(e.input.name || e.name) + " ✕"}</Chip> : null)}</div>
        {ps.live && <div className="mt-2 text-[13px] leading-relaxed text-ink2 [&_b]:font-semibold" dangerouslySetInnerHTML={{ __html: mdLite(ps.live) }} />}
      </Panel> : null}

      {/* ICP */}
      <SecHead listen="rd-icp" title={T("Nosso cliente ideal (ICP)", "Our ideal customer (ICP)", "我们的理想客户（ICP）")} note={T("Quem paga as contas da NexaPay: uma frase e três listas.", "Who pays NexaPay's bills: one sentence and three lists.", "谁为 NexaPay 带来收入：一句话加三张清单。")} />
      <Panel className="border-l-4 border-l-[color:var(--brand)]"><p className="text-[clamp(17px,2vw,21px)] font-semibold leading-snug [text-wrap:balance]">{TA(ICP_LINE)}</p><p className="mt-2 text-[14px] leading-snug text-ink2">{TA(ICP_EXP)}</p></Panel>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <Panel><div className="mb-2 flex items-center gap-2 text-[13px] font-bold text-ok"><Check className="h-4 w-4" />{T("Obrigatório (todos)", "Must have (all)", "必备（全部满足）")}</div>
          <ul className="flex flex-col gap-2 text-[13.5px] leading-snug">{MUST.map((x, i) => <li key={i} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-ok-fill" />{TA(x)}</li>)}</ul></Panel>
        <Panel><div className="mb-2 flex items-center gap-2 text-[13px] font-bold text-warn"><Zap className="h-4 w-4" />{T("Dá pontos", "Earns points", "加分项")}</div>
          <ul className="flex flex-col gap-2 text-[13.5px] leading-snug">{PLUS.map((x, i) => <li key={i} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-brand" />{TA(x)}</li>)}</ul></Panel>
        <Panel><div className="mb-2 flex items-center gap-2 text-[13px] font-bold text-hot"><X className="h-4 w-4" />{T("Fora do ICP", "Out of the ICP", "不符合 ICP")}</div>
          <ul className="flex flex-col gap-2 text-[13.5px] leading-snug">{OUT.map((x, i) => <li key={i} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-hot-fill" /><span>{TA(x.t)}{x.ex && <a href={x.ex.url} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-start gap-1 text-[12px] text-ink2 hover:text-s7"><span><b>{x.ex.name}</b>: {TA(x.ex.why)}</span><ExternalLink className="mt-0.5 h-3 w-3 flex-none" /></a>}</span></li>)}</ul></Panel>
      </div>

      <React.Suspense fallback={<p className="mt-12 text-center text-[13px] text-ink3">{T("Carregando os leads verificados…", "Loading the verified leads…", "正在加载已核实线索…")}</p>}><Leads100 /></React.Suspense>
      <React.Suspense fallback={<p className="mt-12 text-center text-[13px] text-ink3">{T("Carregando os parceiros…", "Loading the partners…", "正在加载合作伙伴…")}</p>}><Partners /></React.Suspense>
    </div>
  );
}
