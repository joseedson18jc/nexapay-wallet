import React from "react";
import { ArrowRight, BadgeCheck, Calculator, CircleHelp, Copy, Download, ExternalLink, Flag, Handshake, KeyRound, Landmark, Lightbulb, ListChecks, Megaphone, MessageSquare, Pencil, Quote, Reply, Rocket, Scale, Sparkles, StickyNote, Swords, Target, Timer, Trash2, TriangleAlert, Upload, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, loc, num, pct, when, type L3, aiWho } from "@/lib/i18n";
import { go, setUI, toast, useApp } from "@/lib/store";
import { LANG_NAME, aiErr, aiReady, callClaude, mdLite, useAi } from "@/lib/claude";
import { CHINA_IMPORTS_BN, CHINA_IMPORTS_SRC, TIERS, fit, revBrl, sectorBy, takeRate, usdBrl, type TierK } from "@/lib/radar";
import { copyText, deliver } from "@/lib/files";
import {
  BS2_CREDIT, BS2_CREDIT_NOTE, CYCLE_FACTORS, CYCLE_NOTE, CYCLE_PLAN, CYCLE_SCEN, CYCLE_SEG, CYCLE_SRC, BS2_H1, BS2_ICP, BS2_LOGO, BS2_PROFILE, BS2_RAILS, CHANNELS, CORRIDOR, CORRIDOR_SO, ENTITIES, ENTITY_NOTE, ICP_MATRIX, ICP_SYNERGY, NX_GEO, NX_ICP, REPORT_CHECK, COMP, DD, DEAL, FIT_BS2, FIT_GAPS, FIT_NX, INSIGHTS, KPIS, LVL, MODELS, MODEL_NOTE, MODEL_RECO, NX_PATH, PATHS, PATH_NOTE, PLAN, PLAN_NOTE, QUOTES,
  RECO, REG, REG_READING, REG_SRC, RISKS, SECS, SRC, econ, econDefaults, gtmBrief, loadEcon, radarSummary, radarVolume, saveEcon, secL, type Econ, type SecK, type Src,
} from "@/lib/gtm";
import {
  KINDS, STATUSES, addNote, author, canChange, canWrite, countFor, exportJSON, exportMD, importJSON, initialsOf, isShared, localCount, moveLocalToShared, notes, removeNote, repliesOf, setBoardUI, startBoard, updateNote, useBoard,
  type GNote, type Kind, type Status,
} from "@/lib/gtmboard";
import { DictArea } from "./Dictation";
import { NextLink, PageHead } from "./Overview";
import { Btn, Chip, Formula, Input, Logo, Msg, Panel, SecHead, Seg, Select, Table } from "./ui";

const cmp = (n: number) => new Intl.NumberFormat(loc(), { notation: "compact", maximumFractionDigits: Math.abs(n) >= 1e6 ? 1 : 0 }).format(n);
const brl = (n: number) => (n < 0 ? "−" : "") + "R$ " + cmp(Math.abs(n));
const yr = () => T("/ano", "/yr", "/年");
const usdM = (n: number) => T("US$ " + num(n, n < 10 ? 1 : 0) + " mi", "US$" + num(n, n < 10 ? 1 : 0) + "M", num(n * 100, 0) + " 万美元");

const KIND_L: Record<Kind, L3> = { note: ["Nota", "Note", "备注"], insight: ["Insight", "Insight", "洞察"], decision: ["Decisão", "Decision", "决定"], question: ["Pergunta", "Question", "问题"], action: ["Ação", "Action", "行动"], risk: ["Risco", "Risk", "风险"] };
const KIND_IC: Record<Kind, React.ComponentType<{ className?: string }>> = { note: StickyNote, insight: Lightbulb, decision: Flag, question: CircleHelp, action: ListChecks, risk: TriangleAlert };
const KIND_C: Record<Kind, string> = { note: "var(--ink2)", insight: "var(--s7)", decision: "var(--ok)", question: "var(--info)", action: "var(--s2)", risk: "var(--hot)" };
const ST_L: Record<Status, L3> = { open: ["Aberto", "Open", "待处理"], doing: ["Em andamento", "In progress", "进行中"], done: ["Concluído", "Done", "已完成"] };
const kindTxt = (k: Kind) => TA(KIND_L[k]);
const stTxt = (k: Status) => TA(ST_L[k]);

/** A source link (opens in a new tab). */
function S({ src }: { src: Src }) {
  return <a href={src.u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 whitespace-nowrap text-[12px] text-ink3 hover:text-s7">{src.s}<ExternalLink className="h-3 w-3" /></a>;
}
const Srcs = ({ list }: { list: Src[] }) => <span className="inline-flex flex-wrap gap-x-2.5 gap-y-0.5">{list.map((x, i) => <S key={i} src={x} />)}</span>;

function scrollTo(id: string) { requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "smooth" })); }

/** "3 notes · Comment": opens the managers' board on this section. */
function NoteBtn({ sec }: { sec: SecK }) {
  useBoard();
  const n = countFor(sec);
  return (
    <Btn sm v="quiet" onClick={() => { setBoardUI({ sec, compSec: sec }); scrollTo("g-board"); }} aria-label={T("Comentar esta seção", "Comment on this section", "评论此部分")}>
      <MessageSquare className="h-3.5 w-3.5" />{n > 0 ? num(n) + " · " : ""}{T("Comentar", "Comment", "评论")}
    </Btn>
  );
}
function Head({ id, sec, title, note, listen, icon: Ic }: { id: string; sec: SecK; title: string; note?: React.ReactNode; listen?: string; icon: React.ComponentType<{ className?: string }> }) {
  return <SecHead id={id} listen={listen} title={title} note={<span className="inline-flex items-center gap-1.5"><Ic className="h-3.5 w-3.5 flex-none text-ink3" />{note}</span>} right={<NoteBtn sec={sec} />} />;
}

const days = (d: [number, number] | number) => { const [a, b] = typeof d === "number" ? [d, d] : d; return (a === b ? num(a) : num(a) + "–" + num(b)) + T(" dias", " days", " 天"); };
/** Sales-cycle forecast: cycle range per client profile on one day axis, the three scenarios and the plan to first revenue. */
function SalesCycle() {
  const MAX = 240, x = (d: number) => (d / MAX) * 100, base = CYCLE_SCEN.find((c) => c.k === "base")!.d;
  return (
    <div className="flex flex-col gap-3">
      <Panel className="border-ink">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-ink3">{T("Ciclo médio previsto", "Forecast average cycle", "预测平均周期")}</div>
          <Chip tone="mute">{T("Estimativa · a validar no CRM", "Estimate · validate in CRM", "估算 · 待 CRM 验证")}</Chip>
        </div>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3"><b className="fig text-[clamp(32px,4vw,44px)] font-bold leading-none">{num(base)}</b><span className="text-[15px] text-ink2">{T("dias, do primeiro contato ao contrato", "days, first contact to signed contract", "天，从首次接触到签约")}</span></div>
        <div className="mt-5 flex flex-col gap-2.5">
          {CYCLE_SEG.map((r, i) => (
            <div key={i} className="grid grid-cols-1 items-center gap-1 sm:grid-cols-[minmax(0,240px)_1fr] sm:gap-3">
              <div className="text-[13px] font-medium leading-snug">{TA(r.t)}<span className="fig whitespace-nowrap font-semibold text-ink2 sm:hidden"> · {days(r.d)}</span></div>
              <div className="relative h-7 rounded-md bg-sunk">
                <div className="absolute inset-y-0 border-l-2 border-dashed border-ink/50" style={{ left: x(base) + "%" }} aria-hidden />
                <div className="absolute inset-y-1 flex items-center justify-center rounded bg-brand px-1.5 text-[11.5px] font-semibold text-brand-ink" style={{ left: x(r.d[0]) + "%", width: x(r.d[1] - r.d[0]) + "%" }}><span className="hidden truncate sm:inline">{num(r.d[0])}–{num(r.d[1])}</span></div>
              </div>
            </div>
          ))}
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,240px)_1fr] sm:gap-3">
            <span className="hidden sm:block" />
            <div className="relative h-4 text-[11px] text-ink3">{[0, 60, 120, 180, 240].map((d) => <span key={d} className="absolute -translate-x-1/2" style={{ left: x(d) + "%" }}>{d}</span>)}</div>
          </div>
          <p className="text-[12px] text-ink3">{T("Dias. Linha tracejada: cenário base (" + base + " dias).", "Days. Dashed line: base scenario (" + base + " days).", "单位：天。虚线：基准情景（" + base + " 天）。")}</p>
        </div>
      </Panel>
      <div className="grid gap-3 md:grid-cols-2">
        <Panel>
          <h3 className="text-[14px] font-bold">{T("Cenários para a previsão", "Forecasting scenarios", "预测情景")}</h3>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {CYCLE_SCEN.map((c) => (
              <div key={c.k} className={cn("rounded-lg p-3 text-center", c.k === "base" ? "bg-brand text-brand-ink" : "bg-sunk")}>
                <div className="text-[12px] font-semibold uppercase tracking-wide opacity-80">{TA(c.t)}</div>
                <div className="fig mt-0.5 text-[24px] font-bold leading-none">{num(c.d)}</div>
                <div className="text-[11.5px] opacity-80">{T("dias", "days", "天")}</div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <h3 className="text-[14px] font-bold">{T("Recomendação para o plano comercial", "Commercial-plan recommendation", "商业计划建议")}</h3>
          <ol className="mt-2 flex flex-col gap-2">
            {CYCLE_PLAN.map((p, i) => (
              <li key={i} className={cn("flex items-center justify-between gap-3 text-[13px]", i === CYCLE_PLAN.length - 1 && "border-t border-line pt-2 font-semibold")}>
                <span className="leading-snug">{TA(p.t)}</span><b className="fig flex-none whitespace-nowrap">{days(p.d)}</b>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
      <Panel>
        <h3 className="text-[14px] font-bold">{T("O que entra na conta", "What the forecast accounts for", "预测考虑的因素")}</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">{CYCLE_FACTORS.map((f, i) => <Chip key={i} tone="mute">{TA(f)}</Chip>)}</div>
        <p className="mt-3 text-[12.5px] leading-snug text-ink2">{TA(CYCLE_NOTE)} <Srcs list={CYCLE_SRC} /></p>
      </Panel>
    </div>
  );
}

function Rng({ label, value, min, max, step, onChange, fmt, hint }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt: (v: number) => string; hint?: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-baseline justify-between gap-2 text-[12.5px] text-ink2"><span>{label}</span><b className="fig text-[15px] text-ink">{fmt(value)}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="h-5 w-full cursor-pointer" style={{ accentColor: "var(--brand)" }} />
      {hint && <span className="text-[11.5px] leading-snug text-ink3">{hint}</span>}
    </label>
  );
}

const NAVS: [string, L3][] = [
  ["g-thesis", ["Tese", "Thesis", "论点"]], ["g-market", ["Mercado", "Market", "市场"]], ["g-reg", ["Regulação", "Regulation", "监管"]], ["g-bs2", ["Parceria BS2", "BS2 partnership", "BS2 合作"]], ["g-icp", ["Mercados-alvo e ICP", "Target markets and ICP", "目标市场与 ICP"]],
  ["g-models", ["Modelos", "Models", "模式"]], ["g-econ", ["Economia", "Economics", "测算"]], ["g-plan", ["Plano", "Plan", "计划"]], ["g-channels", ["Canais", "Channels", "渠道"]],
  ["g-comp", ["Concorrência", "Competition", "竞争"]], ["g-risks", ["Riscos", "Risks", "风险"]], ["g-cycle", ["Ciclo de vendas", "Sales cycle", "销售周期"]], ["g-kpis", ["KPIs", "KPIs", "KPI"]], ["g-board", ["Quadro dos gestores", "Managers' board", "管理层看板"]],
];

export default function Gtm() {
  useApp();
  const b = useBoard();
  React.useEffect(() => { startBoard(); }, []);
  const [e, setE0] = React.useState<Econ>(loadEcon);
  const setE = (p: Partial<Econ>) => setE0((o) => { const n = { ...o, ...p }; saveEcon(n); return n; });
  const sum = radarSummary();
  const open = notes().filter((n) => !n.parent && n.status !== "done").length;

  return (
    <div className="animate-rise">
      <PageHead listen="p-gtm" title={T("Estratégia GTM: conquistar o Brasil", "GTM Strategy: winning Brazil", "GTM 策略：拿下巴西市场")}
        sub={T("Tese, dados, regulação, a parceria com o Banco BS2, nosso investidor, e o plano de crescimento, com espaço para os gestores comentarem e decidirem.", "Thesis, data, regulation, the partnership with Banco BS2, our investor, and the growth plan, with room for managers to comment and decide.", "核心论点、数据、监管、与投资方 Banco BS2 的合作以及增长计划，并为管理层预留评论与决策空间。")}
        right={<Btn v="brand" onClick={() => scrollTo("g-board")}><MessageSquare className="h-4 w-4" />{T("Quadro dos gestores", "Managers' board", "管理层看板")}{open > 0 && <span className="rounded-full bg-ink px-1.5 text-[11.5px] text-bg">{num(open)}</span>}</Btn>} />

      {/* Partnership header: NexaPay × Banco BS2 */}
      <Panel className="relative overflow-hidden" id="g-hero">
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-[.07]" style={{ background: "radial-gradient(circle at 80% 30%, #1b3fd6 0, transparent 60%)" }} />
        <div className="relative flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex items-center gap-3" data-testid="gtm-logos">
            <div className="flex items-center gap-2.5"><Logo className="h-12 w-12 rounded-[12px] text-[26px]" /><div><div className="font-display text-[20px] font-extrabold leading-none">NexaPay</div><div className="mt-1 text-[12px] text-ink3">Trading Wallet</div></div></div>
            <span className="px-1 text-[24px] font-light text-ink3" aria-hidden>×</span>
            <div className="flex items-center gap-2.5"><img src={BS2_LOGO} alt="Banco BS2" width={48} height={48} className="h-12 w-12 rounded-[12px] ring-1 ring-line" /><div><div className="font-display text-[20px] font-extrabold leading-none">Banco BS2</div><div className="mt-1 text-[12px] text-ink3">{T("Investidor e parceiro de câmbio", "Investor and FX partner", "投资方及外汇合作伙伴")}</div></div></div>
          </div>
          <div className="flex flex-wrap items-center gap-2" data-testid="gtm-status"><Chip tone="ok"><BadgeCheck className="mr-1 inline h-3.5 w-3.5" />{T("Parceria ativa · investimento estratégico", "Active partnership · strategic investment", "合作已落地 · 战略投资")}</Chip><Chip tone="mute">{T("anunciada em 07/10/2026", "announced 7 Oct 2026", "2026 年 10 月 7 日公布")}</Chip><Chip tone="mute">{T("plano atualizado em dez/2026", "plan updated Dec 2026", "计划更新于 2026 年 12 月")}</Chip></div>
        </div>
        <p className="relative mt-3 max-w-[96ch] text-[13.5px] leading-relaxed" data-testid="gtm-disclaimer">{T(
          "Em setembro de 2026 o Banco BS2 assinou um acordo de investimento estratégico na NexaPay e passou a ser o nosso parceiro de infraestrutura bancária e de câmbio no Brasil. Esta página é o plano interno da NexaPay para crescer no Brasil com o BS2.",
          "In September 2026 Banco BS2 signed a strategic investment agreement with NexaPay and became our banking and FX infrastructure partner in Brazil. This page is NexaPay's internal plan to grow in Brazil with BS2.",
          "2026 年 9 月，Banco BS2 与 NexaPay 签署战略投资协议，成为我们在巴西的银行与外汇基础设施合作伙伴。本页为 NexaPay 与 BS2 携手拓展巴西市场的内部计划。")}</p>
        <p className="relative mt-1.5 max-w-[96ch] text-[12.5px] leading-relaxed text-ink3">{T(
          "Fatos da parceria vêm dos anúncios públicos, com fonte. O valor e os termos do acordo não são públicos e não aparecem aqui; números marcados como hipótese são nossos. Os logos são marcas de seus donos.",
          "Partnership facts come from the public announcements, with sources. The amount and terms of the agreement are not public and do not appear here; numbers marked as assumptions are ours. Logos are trademarks of their owners.",
          "合作相关事实均来自公开公告并附来源。协议金额与条款未公开，本页不予呈现；标为假设的数字为我方估算。标志为其所有者的商标。")}{" "}<Srcs list={[{ s: "NexaPay", u: T(SRC.nxNewsPt, SRC.nxNews, SRC.nxNewsZh) }, { s: "Valor Econômico", u: SRC.valor }]} /></p>
      </Panel>

      <nav aria-label={T("Seções", "Sections", "章节")} className="scroll-x no-sb -mx-1 mt-4 px-1">
        <div className="flex w-max gap-1.5">{NAVS.map(([id, l]) => <button key={id} type="button" onClick={() => scrollTo(id)} className="rounded-full border border-line2 bg-panel px-3 py-1 text-[12.5px] text-ink2 hover:border-ink hover:text-ink">{TA(l)}</button>)}</div>
      </nav>

      {/* ---------- Thesis ---------- */}
      <Head id="g-thesis" sec="thesis" listen="g-thesis" icon={Target} title={T("Tese e insights", "Thesis and insights", "核心论点与洞察")} note={T("Por que agora, e por onde entrar.", "Why now, and where to enter.", "为何是现在，从何切入。")} />
      <div className="rounded-[14px] border border-brand bg-brand-soft p-4 text-[15px] font-semibold leading-snug sm:p-5" data-testid="gtm-reco"><Rocket className="mb-1 mr-1.5 inline h-4 w-4" />{TA(RECO)}</div>
      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {INSIGHTS.map((x, i) => (
          <Panel key={i} className="flex flex-col">
            <div className="flex items-start gap-2.5"><span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-sunk text-[13px] font-bold">{i + 1}</span><h3 className="text-[15px] font-bold leading-snug">{TA(x.t)}</h3></div>
            <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink2">{TA(x.d)}</p>
            <div className="mt-2"><Srcs list={x.src} /></div>
          </Panel>
        ))}
      </div>

      {/* ---------- Market (live from the radar) ---------- */}
      <Head id="g-market" sec="market" listen="g-market" icon={Users} title={T("Mercado e ICP, ao vivo do radar", "Market and ICP, live from the radar", "市场与 ICP（雷达实时数据）")} note={T("Os números mudam quando você mexe nas premissas do radar.", "The numbers move when you change the radar's assumptions.", "调整雷达假设后数字会随之变化。")} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5" data-testid="gtm-stats">
        <Box l={T("Importações da China, 2025", "Imports from China, 2025", "2025 年自华进口")} v={"US$ " + num(CHINA_IMPORTS_BN, 1) + T(" bi", "bn", "0 亿")} sub={<S src={{ s: CHINA_IMPORTS_SRC.t, u: CHINA_IMPORTS_SRC.url }} />} />
        <Box l={T("Empresas que importam da China", "Companies importing from China", "自华进口企业")} v="40.059" sub={<S src={{ s: "MDIC, 2024", u: SRC.mdic }} />} />
        <Box l={T("Contas no radar", "Accounts in the radar", "雷达中的客户")} v={num(sum.n)} sub={T(num(sum.exp) + " exportadoras", num(sum.exp) + " exporters", num(sum.exp) + " 家出口商")} />
        <Box l={T("Receita potencial", "Potential revenue", "潜在收入")} v={brl(sum.rev) + yr()} sub={T("taxa de ", "take rate ", "费率 ") + pct(takeRate())} tone="brand" />
        <Box l={T("Pipeline ponderado", "Weighted pipeline", "加权管道")} v={brl(sum.w) + yr()} sub={T("pela chance de cada etapa", "by each stage's odds", "按各阶段成交概率")} />
      </div>
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Table>
          <thead><tr><th>{T("Tipo de conta", "Account type", "客户类型")}</th><th className="r">{T("Contas", "Accounts", "数量")}</th><th className="r">{T("Potencial", "Potential", "潜力")}</th><th className="r">{T("Ponderado", "Weighted", "加权")}</th></tr></thead>
          <tbody>{(Object.keys(TIERS) as TierK[]).map((k) => { const t = sum.tiers.get(k); return <tr key={k}><td>{TA(TIERS[k])}</td><td className="r">{num(t?.n || 0)}</td><td className="r">{brl(t?.rev || 0)}</td><td className="r">{brl(t?.w || 0)}</td></tr>; })}</tbody>
        </Table>
        <Panel>
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-[15px] font-bold">{T("Candidatos ao piloto com o BS2", "Candidates for the BS2 pilot", "BS2 试点候选客户")}</h3><span className="text-[12px] text-ink3">{T("ICP central, importadores, por aderência", "Core ICP importers, by fit", "核心 ICP 进口商，按匹配度")}</span></div>
          <ol className="mt-2 grid gap-1 sm:grid-cols-2" data-testid="gtm-pilots">
            {sum.pilots.map((p, i) => (
              <li key={p.id}><button type="button" onClick={() => go({ page: "radar", sel: p.id })} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-sunk">
                <span className="w-4 flex-none text-right text-[12px] text-ink3">{i + 1}</span>
                <span className="h-2 w-2 flex-none rounded-full" style={{ background: sectorBy(p.sector).color }} />
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{p.name.split(" (")[0]}</span>
                <span className="fig text-[12px] text-ink3">{fit(p)} · {brl(revBrl(p))}</span>
              </button></li>
            ))}
          </ol>
          <p className="mt-2 text-[11.5px] text-ink3">{T("Receita estimada por conta com as premissas do radar; confirme volumes na primeira conversa.", "Estimated revenue per account from the radar's assumptions; confirm volumes on the first call.", "按雷达假设估算的单客户收入；请在首次沟通时确认业务量。")}</p>
        </Panel>
      </div>

      {/* ---------- Regulation ---------- */}
      <Head id="g-reg" sec="reg" listen="g-reg" icon={Scale} title={T("Regulação: a nova regra do eFX", "Regulation: the new eFX rule", "监管：eFX 新规")} note={T("Resolução BCB nº 561, de 30/04/2026, que altera a Res. BCB 277/2022.", "Resolution BCB no. 561 of 30/04/2026, amending Res. BCB 277/2022.", "巴西央行 2026 年 4 月 30 日第 561 号决议，修订第 277/2022 号决议。")} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {REG.map((r, i) => <Panel key={i}><div className="text-[12.5px] font-semibold uppercase tracking-wide text-ink3">{TA(r.t)}</div><p className="mt-1 text-[13.5px] leading-relaxed">{TA(r.d)}</p></Panel>)}
      </div>
      <div className="mt-2"><Srcs list={REG_SRC} /></div>
      <Msg tone="info" className="mt-3">{TA(REG_READING)}</Msg>
      <Table className="mt-3">
        <thead><tr><th>{T("Caminho", "Path", "路径")}</th><th>{T("O que é", "What it is", "内容")}</th><th>{T("Prazo", "Time", "时间")}</th><th>{T("Custo", "Cost", "成本")}</th><th>{T("Dependência", "Dependence", "依赖度")}</th></tr></thead>
        <tbody>{PATHS.map((p) => <tr key={p.k} className={p.reco ? "bg-brand-soft" : undefined}><td className="font-bold">{p.k}{p.reco && <Chip tone="ok" className="ml-2">{T("recomendado", "recommended", "推荐")}</Chip>}</td><td>{TA(p.t)}</td><td>{TA(p.time)}</td><td>{TA(p.cost)}</td><td>{TA(p.dep)}</td></tr>)}</tbody>
      </Table>
      <p className="mt-1.5 text-[12px] text-ink3">{TA(PATH_NOTE)}</p>

      {/* ---------- Banco BS2 partnership ---------- */}
      <Head id="g-bs2" sec="bs2" icon={Landmark} listen="g-bs2" title={T("Parceria Banco BS2: investidor e parceiro de infraestrutura", "Banco BS2 partnership: investor and infrastructure partner", "Banco BS2 合作：投资方与基础设施伙伴")} note={T("O que foi anunciado, quem é o banco, o caminho até aqui e como crescer juntos.", "What was announced, who the bank is, the road so far and how to grow together.", "公告内容、银行概况、发展历程以及如何共同成长。")} />
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel>
          <div className="mb-2 flex items-center gap-2.5"><BadgeCheck className="h-5 w-5 text-ok" /><h3 className="text-[15px] font-bold">{T("A parceria hoje", "The partnership today", "合作现状")}</h3></div>
          <dl className="divide-y divide-line" data-testid="gtm-bs2-deal">
            {DEAL.map((r, i) => (
              <div key={i} className="grid gap-x-3 gap-y-0.5 py-2 sm:grid-cols-[130px_minmax(0,1fr)]">
                <dt className="text-[12.5px] text-ink3">{TA(r.k)}</dt>
                <dd className="text-[13.5px] leading-snug">{TA(r.v)} <Srcs list={r.src} /></dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel>
          <h3 className="flex items-center gap-2 text-[15px] font-bold"><Quote className="h-4 w-4 text-ink3" />{T("O que disseram no anúncio", "What they said in the announcement", "公告中的表态")}</h3>
          <div className="mt-2 grid gap-3" data-testid="gtm-quotes">
            {QUOTES.map((x, i) => (
              <figure key={i} className="rounded-xl border-l-[3px] bg-sunk px-3.5 py-2.5" style={{ borderColor: x.who === "Wei Duan" ? "var(--brand)" : "#1b3fd6" }}>
                <blockquote className="text-[13.5px] leading-relaxed">“{TA(x.q)}”</blockquote>
                <figcaption className="mt-1 text-[12px] text-ink3"><b className="text-ink2">{x.who}</b> · {TA(x.role)}</figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-2"><Srcs list={[{ s: "NexaPay", u: T(SRC.nxNewsPt, SRC.nxNews, SRC.nxNewsZh) }]} /></div>
        </Panel>
      </div>
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        <Panel>
          <div className="mb-2 flex items-center gap-2.5"><img src={BS2_LOGO} alt="" width={32} height={32} className="h-8 w-8 rounded-[8px]" /><h3 className="text-[15px] font-bold">{T("Perfil", "Profile", "概况")}</h3></div>
          <dl className="divide-y divide-line" data-testid="gtm-bs2-profile">
            {BS2_PROFILE.map((r, i) => (
              <div key={i} className="grid gap-x-3 gap-y-0.5 py-2 sm:grid-cols-[150px_minmax(0,1fr)]">
                <dt className="text-[12.5px] text-ink3">{TA(r.k)}</dt>
                <dd className="text-[13.5px] leading-snug">{typeof r.v === "string" ? r.v : TA(r.v)} <S src={r.src} /></dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel>
          <h3 className="text-[15px] font-bold">{T("Trilhos internacionais do BS2", "BS2's cross-border rails", "BS2 的跨境通道")}</h3>
          <Rail items={BS2_RAILS} color="#1b3fd6" />
        </Panel>
        <Panel className="lg:col-span-2 2xl:col-span-1">
          <h3 className="text-[15px] font-bold">{T("O caminho da NexaPay até o BS2", "NexaPay's road to BS2", "NexaPay 与 BS2 携手之路")}</h3>
          <div data-testid="gtm-nx-path"><Rail items={NX_PATH} color="var(--brand)" /></div>
        </Panel>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <FitCol title={T("O que a NexaPay traz", "What NexaPay brings", "NexaPay 的优势")} tone="brand" items={FIT_NX} />
        <FitCol title={T("O que o BS2 traz", "What BS2 brings", "BS2 的优势")} tone="info" items={FIT_BS2} />
        <FitCol title={T("Próximos passos a definir", "Next steps to agree", "待商定的下一步")} tone="hot" items={FIT_GAPS} />
      </div>
      <Panel className="mt-3">
        <h3 className="mb-2 text-[15px] font-bold">{T("Fluxo de um pagamento ao fornecedor chinês, com o BS2", "Flow of a payment to a Chinese supplier, with BS2", "与 BS2 合作向中国供应商付款的流程")}</h3>
        <FlowRow />
        <p className="mt-2 text-[12px] text-ink3">{T("Desenho para discussão do corredor de importação; o papel de cada parte segue o acordo com o BS2, os termos com o cliente e o parecer jurídico.", "A sketch for discussing the import corridor; each party's role follows the BS2 agreement, the client terms and the legal opinion.", "进口通道讨论草图；各方角色以与 BS2 的协议、客户条款及法律意见为准。")}</p>
      </Panel>
      <Panel className="mt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-bold">{T("Pauta para a próxima reunião com o BS2", "Agenda for the next meeting with BS2", "与 BS2 下次会议议程")}</h3>
          <Btn sm onClick={() => copyText(DD.map((q, i) => i + 1 + ". " + TA(q)).join("\n"), T("Pauta copiada.", "Agenda copied.", "议程已复制。"))}><Copy className="h-3.5 w-3.5" />{T("Copiar lista", "Copy list", "复制清单")}</Btn>
        </div>
        <ol className="mt-2 grid list-decimal gap-x-8 gap-y-1.5 pl-5 text-[13.5px] leading-snug md:grid-cols-2" data-testid="gtm-dd">{DD.map((q, i) => <li key={i}>{TA(q)}</li>)}</ol>
      </Panel>

      {/* ---------- Target markets and ICP ---------- */}
      <Head id="g-icp" sec="icp" icon={Users} listen="g-icp" title={T("Mercados-alvo e ICP: BS2 × NexaPay", "Target markets and ICP: BS2 × NexaPay", "目标市场与 ICP：BS2 × NexaPay")} note={T("Quem cada parceiro atende, conferido nas demonstrações do BS2 e nas páginas da NexaPay.", "Who each partner serves, checked against BS2's filings and NexaPay's own pages.", "双方各自服务的客户，已对照 BS2 财报与 NexaPay 官网核实。")} />
      <Panel data-testid="gtm-corridor">
        <div className="grid items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          {CORRIDOR.map((c, i) => (
            <React.Fragment key={c.k}>
              {i === 1 && <div className="flex items-center justify-center text-ink3" aria-hidden><ArrowRight className="hidden h-6 w-6 md:block" /><span className="text-[12px] md:hidden">⇅</span></div>}
              <div className="flex flex-col gap-1.5 rounded-xl border-l-[3px] bg-sunk px-3.5 py-3" style={{ borderColor: c.k === "bs2" ? "#1b3fd6" : "var(--brand)" }}>
                <div className="flex items-center gap-2">{c.k === "bs2" ? <img src={BS2_LOGO} alt="" width={22} height={22} className="h-[22px] w-[22px] rounded-[6px]" /> : <Logo className="h-[22px] w-[22px] rounded-[6px] text-[12px]" />}<b className="text-[14px]">{c.k === "bs2" ? T("O cliente do BS2", "BS2's client", "BS2 的客户") : T("O cliente da NexaPay", "NexaPay's client", "NexaPay 的客户")}</b></div>
                <p className="text-[14px] font-semibold leading-snug">{TA(c.who)}</p>
                <p className="text-[13px] leading-snug text-ink2">{TA(c.has)} <Srcs list={c.src} /></p>
              </div>
            </React.Fragment>
          ))}
        </div>
        <p className="mt-3 text-[13.5px] font-medium leading-snug"><Sparkles className="mr-1.5 inline h-4 w-4 text-s7" />{TA(CORRIDOR_SO)}</p>
      </Panel>
      <div className="mt-3 grid items-start gap-3 xl:grid-cols-2">
        <Panel>
          <h3 className="text-[15px] font-bold">{T("Quem é quem na operação", "Who does what", "各方分工")}</h3>
          <dl className="mt-1 divide-y divide-line" data-testid="gtm-entities">
            {ENTITIES.map((x) => (
              <div key={x.n} className="grid gap-x-3 gap-y-0.5 py-2 sm:grid-cols-[170px_minmax(0,1fr)]">
                <dt><b className="text-[13.5px]">{x.n}</b><span className="block text-[12px] leading-snug text-ink3">{TA(x.where)}</span></dt>
                <dd className="text-[13.5px] leading-snug">{TA(x.role)} <S src={x.src} /></dd>
              </div>
            ))}
          </dl>
          <p className="mt-1 text-[12px] leading-snug text-ink3">{TA(ENTITY_NOTE)}</p>
        </Panel>
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[15px] font-bold">{T("BS2 no 1º semestre de 2026", "BS2 in the first half of 2026", "BS2 2026 年上半年")}</h3><S src={{ s: T("Demonstrações 1S26", "1H26 statements", "2026 年上半年财报"), u: SRC.h126 }} /></div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3" data-testid="gtm-bs2-h1">
            {BS2_H1.map((x, i) => (
              <div key={i} className="flex min-w-0 flex-col gap-0.5 rounded-xl border border-line px-3 py-2">
                <span className="text-[12px] text-ink3">{TA(x.l)}</span>
                <b className="fig text-[17px] leading-tight">{TA(x.v)}</b>
                <span className="text-[11.5px] leading-snug text-ink3">{TA(x.sub)}</span>
              </div>
            ))}
          </div>
          <h4 className="mt-3 text-[13px] font-semibold">{T("Carteira de crédito por setor, 30/06/2026 (R$ mi)", "Credit book by sector, 30/06/2026 (R$M)", "信贷按行业分布，2026 年 6 月 30 日（百万雷亚尔）")}</h4>
          <CreditBars />
          <p className="mt-1.5 text-[12px] leading-snug text-ink3">{TA(BS2_CREDIT_NOTE)}</p>
        </Panel>
      </div>
      <h3 className="mb-2 mt-4 text-[15px] font-bold">{T("ICP do BS2 e o que significa para a NexaPay", "BS2's ICP and what it means for NexaPay", "BS2 的 ICP 及其对 NexaPay 的意义")}</h3>
      <Table minW={760}>
        <thead><tr><th>{T("Segmento", "Segment", "客群")}</th><th>{T("Evidência", "Evidence", "依据")}</th><th>{T("Para a NexaPay", "For NexaPay", "对 NexaPay 的意义")}</th><th>{T("Fonte", "Source", "来源")}</th></tr></thead>
        <tbody data-testid="gtm-bs2-icp">{BS2_ICP.map((x, i) => <tr key={i}><td className="font-semibold">{TA(x.seg)}</td><td>{TA(x.ev)}</td><td className="text-ink2">{TA(x.nx)}</td><td><Srcs list={x.src} /></td></tr>)}</tbody>
      </Table>
      <h3 className="mb-2 mt-4 text-[15px] font-bold">{T("ICP da NexaPay: quatro perfis de cliente", "NexaPay's ICP: four client profiles", "NexaPay 的 ICP：四类客户")}</h3>
      <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4" data-testid="gtm-nx-icp">
        {NX_ICP.map((x) => (
          <Panel key={x.k} className="flex flex-col">
            <div className="flex items-center gap-2"><span className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-brand-soft text-[13px] font-bold text-brand">{x.k}</span><h4 className="text-[14.5px] font-bold leading-snug">{TA(x.t)}</h4></div>
            <p className="mt-2 text-[13px] leading-snug">{TA(x.who)}</p>
            <p className="mt-1.5 flex-1 text-[13px] leading-snug text-ink2"><b className="text-ink">{T("Como: ", "How: ", "方式：")}</b>{TA(x.how)}</p>
            <div className="mt-2"><Srcs list={x.src} /></div>
          </Panel>
        ))}
      </div>
      <p className="mt-2 text-[12.5px] leading-snug text-ink2" data-testid="gtm-nx-geo">{TA(NX_GEO)} <Srcs list={[{ s: "NexaPay", u: SRC.nxMktAll }, { s: "NexaPay", u: SRC.nxLocal }]} /></p>
      <h3 className="mb-2 mt-4 text-[15px] font-bold">{T("Lado a lado", "Side by side", "对比")}</h3>
      <Table minW={760}>
        <thead><tr><th>{T("Dimensão", "Dimension", "维度")}</th><th>Banco BS2</th><th>NexaPay</th><th>{T("O que fazer com isso", "What it means", "意味着什么")}</th></tr></thead>
        <tbody data-testid="gtm-icp-matrix">{ICP_MATRIX.map((x, i) => <tr key={i}><td className="font-semibold">{TA(x.k)}</td><td>{TA(x.bs2)}</td><td>{TA(x.nx)}</td><td className="text-ink2">{TA(x.so)}</td></tr>)}</tbody>
      </Table>
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <FitCol title={T("Onde os dois se somam", "Where the two add up", "双方的互补点")} tone="brand" items={ICP_SYNERGY} />
        <Panel>
          <h3 className="text-[14.5px] font-bold">{T("O que conferimos no relatório de pesquisa externo", "What we checked in the external research report", "我们对外部研究报告的核查")}</h3>
          <ul className="mt-2 flex flex-col gap-1.5 text-[13px] leading-snug" data-testid="gtm-icp-check">
            {REPORT_CHECK.map((x, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <Chip tone={x.st === "ok" ? "ok" : x.st === "diff" ? "warn" : "mute"}>{x.st === "ok" ? T("confirmado", "confirmed", "已确认") : x.st === "diff" ? T("diverge", "differs", "有出入") : T("não encontrado", "not found", "未找到")}</Chip>
                <b>{TA(x.c)}</b><span className="text-ink2">{TA(x.n)}</span>{x.src.length > 0 && <Srcs list={x.src} />}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* ---------- Partnership models ---------- */}
      <Head id="g-models" sec="models" listen="g-models" icon={Handshake} title={T("Como ampliar a parceria", "Extending the partnership", "深化合作的方式")} note={TA(MODEL_NOTE)} />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {MODELS.map((m) => (
          <Panel key={m.k} className={cn("flex flex-col", e.nx === m.split && "ring-2 ring-brand")}>
            <h3 className="text-[14.5px] font-bold leading-snug">{TA(m.t)}</h3>
            <p className="mt-1.5 flex-1 text-[13px] leading-snug text-ink2">{TA(m.d)}</p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-[12.5px]">
              <dt className="text-ink3">{T("Esforço", "Effort", "投入")}</dt><dd>{TA(m.effort)}</dd>
              <dt className="text-ink3">{T("Prazo", "Time", "时间")}</dt><dd>{TA(m.time)}</dd>
              <dt className="text-ink3">{T("Fatia NexaPay", "NexaPay share", "NexaPay 分成")}</dt><dd className="fig">{m.share[0]}–{m.share[1]}%</dd>
            </dl>
            <p className="mt-2 text-[12px] leading-snug text-ink3">{TA(m.note)} {m.src && <S src={m.src} />}</p>
            <Btn sm className="mt-3" onClick={() => { setE({ nx: m.split }); scrollTo("g-econ"); }}><Calculator className="h-3.5 w-3.5" />{T("Usar na calculadora", "Use in calculator", "代入测算器")}</Btn>
          </Panel>
        ))}
      </div>
      <Msg tone="ok" className="mt-3">{TA(MODEL_RECO)}</Msg>

      {/* ---------- Economics ---------- */}
      <Head id="g-econ" sec="econ" listen="g-econ" icon={Calculator} title={T("Calculadora da parceria", "Partnership calculator", "合作测算器")} note={T("Quanto a parceria rende por ano para a NexaPay e para o banco. Todas as entradas são hipóteses.", "What the partnership earns a year for NexaPay and for the bank. All inputs are assumptions.", "测算合作每年为 NexaPay 和银行带来的收入。所有输入均为假设。")} />
      <Econ e={e} setE={setE} />

      {/* ---------- Plan ---------- */}
      <Head id="g-plan" sec="plan" listen="g-plan" icon={Rocket} title={T("Plano por fases", "Phased plan", "分阶段计划")} note={TA(PLAN_NOTE)} />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {PLAN.map((p, i) => (
          <Panel key={p.k} className={cn(i === 0 && "border-ink")}>
            <div className="text-[12px] font-semibold uppercase tracking-wide text-ink3">{TA(p.when)}</div>
            <h3 className="mt-0.5 text-[15px] font-bold">{TA(p.t)}</h3>
            <ul className="mt-2 flex flex-col gap-1.5 text-[13px] leading-snug">{p.items.map((x, j) => <li key={j} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full" style={{ background: i === 0 ? "var(--brand)" : "var(--line2)" }} />{TA(x)}</li>)}</ul>
          </Panel>
        ))}
      </div>

      {/* ---------- Channels ---------- */}
      <Head id="g-channels" sec="channels" listen="g-channels" icon={Megaphone} title={T("Canais de aquisição", "Acquisition channels", "获客渠道")} note={T("Onde estão os importadores e quem já fala com eles.", "Where the importers are and who already talks to them.", "进口商在哪里，谁已经在和他们打交道。")} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {CHANNELS.map((c, i) => <Panel key={i}><h3 className="text-[14px] font-bold leading-snug">{TA(c.t)}</h3><p className="mt-1 text-[13px] leading-snug text-ink2">{TA(c.d)}</p><Chip tone="mute" className="mt-2">{TA(c.how)}</Chip></Panel>)}
      </div>

      {/* ---------- Competition ---------- */}
      <Head id="g-comp" sec="comp" listen="g-comp" icon={Swords} title={T("Concorrência", "Competition", "竞争")} note={T("Quem já atende o importador e como ganhamos.", "Who already serves the importer and how we win.", "谁已在服务进口商，我们如何胜出。")} />
      <Table>
        <thead><tr><th>{T("Quem", "Who", "对象")}</th><th>{T("O que é", "What it is", "定位")}</th><th>{T("Hoje", "Today", "现状")}</th><th>{T("Como ganhamos", "How we win", "我们的打法")}</th><th>{T("Fonte", "Source", "来源")}</th></tr></thead>
        <tbody>{COMP.map((c, i) => <tr key={i}><td className="font-semibold">{c.n}</td><td>{TA(c.t)}</td><td>{TA(c.d)}</td><td>{TA(c.us)}</td><td><Srcs list={c.src} /></td></tr>)}</tbody>
      </Table>

      {/* ---------- Risks ---------- */}
      <Head id="g-risks" sec="risks" listen="g-risks" icon={TriangleAlert} title={T("Riscos e como reduzir", "Risks and how to reduce them", "风险与应对")} note={T("Probabilidade e impacto são julgamento nosso.", "Likelihood and impact are our judgement.", "可能性与影响为我方判断。")} />
      <Table>
        <thead><tr><th>{T("Risco", "Risk", "风险")}</th><th>{T("Probab.", "Likelihood", "可能性")}</th><th>{T("Impacto", "Impact", "影响")}</th><th>{T("Como reduzir", "How to reduce it", "应对措施")}</th></tr></thead>
        <tbody>{RISKS.slice().sort((a, b) => b.p * b.i - a.p * a.i).map((r, i) => { const sc = r.p * r.i, tone = sc >= 6 ? "bad" : sc >= 3 ? "warn" : "ok"; return <tr key={i}><td className="font-medium">{TA(r.t)}</td><td><Chip tone={r.p === 3 ? "bad" : r.p === 2 ? "warn" : "mute"}>{TA(LVL[r.p])}</Chip></td><td><Chip tone={tone}>{TA(LVL[r.i])}</Chip></td><td className="text-ink2">{TA(r.m)}</td></tr>; })}</tbody>
      </Table>

      {/* ---------- Sales cycle ---------- */}
      <Head id="g-cycle" sec="cycle" icon={Timer} title={T("Previsão do ciclo de vendas", "Sales-cycle forecast", "销售周期预测")} note={T("ICP no Brasil: importadores médios e grandes que compram da China. Do primeiro contato à assinatura.", "Brazilian ICP: medium and large companies importing from China. First contact to contract signature.", "巴西 ICP：从中国进口的中大型企业。从首次接触到签约。")} />
      <SalesCycle />

      {/* ---------- KPIs ---------- */}
      <Head id="g-kpis" sec="kpis" listen="g-kpis" icon={Target} title={T("Metas e KPIs", "Targets and KPIs", "目标与 KPI")} note={T("Propostas para os gestores ajustarem no quadro.", "Proposals for managers to adjust on the board.", "供管理层在看板上调整的建议值。")} />
      <Table>
        <thead><tr><th>{T("Indicador", "Metric", "指标")}</th><th>{T("Em 90 dias", "In 90 days", "90 天")}</th><th>{T("Em 12 meses", "In 12 months", "12 个月")}</th></tr></thead>
        <tbody>{KPIS.map((k, i) => <tr key={i}><td className="font-medium">{TA(k.k)}</td><td>{TA(k.q)}</td><td>{TA(k.y)}</td></tr>)}</tbody>
      </Table>

      {/* ---------- Managers' board ---------- */}
      <SecHead id="g-board" listen="g-board" title={T("Quadro dos gestores", "Managers' board", "管理层看板")} note={T("Notas, comentários, decisões, perguntas, ações e riscos, por seção.", "Notes, comments, decisions, questions, actions and risks, by section.", "按部分记录备注、评论、决定、问题、行动和风险。")} />
      <AskClaude sec={(b.ui.compSec as SecK) || "general"} />
      <Board />

      <NextLink to={{ page: "overview" }} label={T("Voltar à visão geral", "Back to the overview", "返回总览")} />
    </div>
  );
}

function Box({ l, v, sub, tone }: { l: React.ReactNode; v: React.ReactNode; sub?: React.ReactNode; tone?: "brand" }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5 rounded-[14px] border p-4", tone === "brand" ? "border-brand bg-brand-soft" : "border-line bg-panel")}>
      <span className="text-[12.5px] leading-snug text-ink2">{l}</span>
      <span className="fig text-[clamp(19px,2.1vw,24px)] font-bold leading-tight [overflow-wrap:anywhere]">{v}</span>
      {sub && <span className="text-[12px] leading-snug text-ink3">{sub}</span>}
    </div>
  );
}

/** A dated vertical timeline with a source on each step. */
function Rail({ items, color }: { items: { d: string; t: L3; x: L3; src: Src }[]; color: string }) {
  return (
    <ol className="relative mt-3 border-l border-line2 pl-4">
      {items.map((r, i) => (
        <li key={i} className="relative pb-3 last:pb-0">
          <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-panel" style={{ background: color }} />
          <div className="flex flex-wrap items-baseline gap-x-2"><b className="text-[14px]">{TA(r.t)}</b>{r.d !== "—" && <span className="fig text-[12px] text-ink3">{r.d}</span>}</div>
          <p className="text-[13px] leading-snug text-ink2">{TA(r.x)} <S src={r.src} /></p>
        </li>
      ))}
    </ol>
  );
}
/** Horizontal bars: BS2's credit book by sector. One series, one colour, labels and values on the bars. */
function CreditBars() {
  const max = Math.max(...BS2_CREDIT.map((x) => x.v)), tot = BS2_CREDIT.reduce((a, x) => a + x.v, 0);
  return (
    <ul className="mt-2 flex flex-col gap-1" data-testid="gtm-bs2-credit" aria-label={T("Carteira de crédito do BS2 por setor", "BS2 credit book by sector", "BS2 信贷行业分布")}>
      {BS2_CREDIT.map((x, i) => (
        <li key={i} className="grid grid-cols-[minmax(96px,140px)_minmax(0,1fr)_auto] items-center gap-2 text-[12.5px]" title={TA(x.l) + ": R$ " + num(x.v, 1) + " · " + pct(x.v / tot * 100, 0)}>
          <span className="truncate text-ink2">{TA(x.l)}</span>
          <span className="h-2.5 rounded-r-[3px]" style={{ width: (x.v / max * 100).toFixed(1) + "%", background: "#1b3fd6", minWidth: 2 }} />
          <span className="fig w-[74px] text-right text-ink2">{num(x.v, 0)} <span className="text-ink3">· {pct(x.v / tot * 100, 0)}</span></span>
        </li>
      ))}
    </ul>
  );
}
function FitCol({ title, items, tone }: { title: string; items: L3[]; tone: "brand" | "info" | "hot" }) {
  const c = tone === "brand" ? "var(--brand)" : tone === "info" ? "#1b3fd6" : "var(--hot-fill)";
  return (
    <Panel>
      <h3 className="flex items-center gap-2 text-[14.5px] font-bold"><span className="h-3 w-3 rounded-sm" style={{ background: c }} />{title}</h3>
      <ul className="mt-2 flex flex-col gap-1.5 text-[13px] leading-snug">{items.map((x, i) => <li key={i} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full" style={{ background: c }} />{TA(x)}</li>)}</ul>
    </Panel>
  );
}

function FlowRow() {
  const steps: { t: string; s: string; who: "nx" | "bs2" | "cn" | "" }[] = [
    { t: T("Importador (BR)", "Importer (BR)", "进口商（巴西）"), s: T("cadastro e documentos na NexaPay", "onboarding and documents in NexaPay", "在 NexaPay 开户并提交单据"), who: "nx" },
    { t: T("Pix em reais", "Pix in reais", "雷亚尔 Pix"), s: T("na infraestrutura de cobrança do BS2", "on BS2's collection infrastructure", "经 BS2 收款基础设施"), who: "bs2" },
    { t: T("Câmbio", "FX", "换汇"), s: T("interface com suporte do BS2; cotação travada pela NexaPay", "interface backed by BS2; quote locked by NexaPay", "BS2 支持的换汇界面；NexaPay 锁定报价"), who: "bs2" },
    { t: "CNY / USD", s: T("CIPS ou compensação do ICBC; ou SWIFT", "CIPS or ICBC clearing; or SWIFT", "CIPS 或工银清算；或 SWIFT"), who: "" },
    { t: T("Parceiro na China", "Partner in China", "中国合作方"), s: T("licenciado, paga em CNY", "licensed, pays out in CNY", "持牌机构，人民币付款"), who: "cn" },
    { t: T("Fornecedor (CN)", "Supplier (CN)", "供应商（中国）"), s: T("recebe e confirma; rastreio na NexaPay", "gets paid and confirms; tracked in NexaPay", "收款并确认；在 NexaPay 追踪"), who: "nx" },
  ];
  const col = { nx: "var(--brand)", bs2: "#1b3fd6", cn: "var(--hot-fill)", "": "var(--line2)" };
  return (
    <div className="scroll-x no-sb -mx-1 px-1">
      <div className="flex w-max items-stretch gap-1.5 py-1">
        {steps.map((x, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span className="flex flex-none items-center text-ink3" aria-hidden><ArrowRight className="h-4 w-4" /></span>}
            <div className="flex w-[150px] flex-col rounded-xl border border-line2 bg-panel px-3 py-2.5" style={{ boxShadow: `inset 0 3px 0 ${col[x.who]}` }}>
              <b className="text-[13px] leading-snug">{x.t}</b><span className="mt-0.5 text-[11.5px] leading-snug text-ink3">{x.s}</span>
            </div>
          </React.Fragment>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[12px] text-ink2">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: col.nx }} />NexaPay</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: col.bs2 }} />Banco BS2</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: col.cn }} />{T("Parceiro na China (a definir)", "Partner in China (to be chosen)", "中国合作方（待定）")}</span>
      </div>
    </div>
  );
}

// ---------- Economics ----------
function Econ({ e, setE }: { e: Econ; setE: (p: Partial<Econ>) => void }) {
  const r = econ(e), rv = radarVolume();
  const variants = [-20,0,20].map(delta=>{
    const vol = e.vol * (1 + delta/100);
    return {delta,vol,net:econ({...e,vol}).net};
  });
  const cap = Math.max(1,...variants.map(v=>Math.abs(v.net)));
  const parts = r.gross > 0 ? [Math.max(0, r.contrib) / r.gross, r.bank / r.gross, Math.min(r.nx, r.payout) / r.gross] : [0, 0, 0];
  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" data-testid="gtm-econ">
      <Panel>
        <div className="flex flex-col gap-4">
          <Rng label={T("Volume pago por mês", "Volume paid per month", "月付款量")} value={e.vol} min={1} max={120} step={1} onChange={(v) => setE({ vol: v })} fmt={usdM}
            hint={<button type="button" className="underline decoration-dotted hover:text-ink" onClick={() => setE({ vol: Math.max(1, Math.min(120, Math.round(rv))) })}>{T("Usar o volume do radar: ", "Use the radar's volume: ", "使用雷达业务量：") + usdM(rv)}</button>} />
          <Rng label={T("Spread total cobrado do cliente", "All-in spread charged to the client", "向客户收取的综合点差")} value={e.spread} min={0.2} max={2.5} step={0.05} onChange={(v) => setE({ spread: v })} fmt={(v) => pct(v)} hint={T("Padrão: taxa do console, ", "Default: the console's rate, ", "默认：控制台费率 ") + pct(takeRate())} />
          <Rng label={T("Fatia da NexaPay no spread", "NexaPay's share of the spread", "NexaPay 点差分成")} value={e.nx} min={10} max={90} step={1} onChange={(v) => setE({ nx: v })} fmt={(v) => v + "%"} hint={T("O restante fica com o banco. Escolha um modelo acima para preencher.", "The rest goes to the bank. Pick a model above to fill it in.", "其余归银行。可在上方选择模式自动填入。")} />
          <Rng label={T("Ticket médio", "Average ticket", "平均单笔金额")} value={e.ticket} min={5} max={500} step={5} onChange={(v) => setE({ ticket: v })} fmt={(v) => "US$ " + num(v) + "k"} />
          <Rng label={T("Custo do pagamento na China, por pagamento", "Payout cost in China, per payment", "中国端单笔付款成本")} value={e.cost} min={0} max={40} step={1} onChange={(v) => setE({ cost: v })} fmt={(v) => "US$ " + num(v)} />
          <Rng label={T("Custo fixo da NexaPay por mês", "NexaPay fixed cost per month", "NexaPay 月固定成本")} value={e.fixed} min={50} max={1500} step={25} onChange={(v) => setE({ fixed: v })} fmt={(v) => "R$ " + num(v) + "k"} hint={T("Time, compliance, tecnologia.", "Team, compliance, technology.", "团队、合规、技术。")} />
          <Btn sm v="ghost" className="self-start" onClick={() => { const d = econDefaults(); setE(d); }}>{T("Voltar ao padrão", "Reset to defaults", "恢复默认")}</Btn>
        </div>
      </Panel>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Box l={T("Spread total por ano", "Total spread a year", "年度点差总额")} v={brl(r.gross)} sub={usdM(e.vol * 12) + T(" por ano × ", " a year × ", " 每年 × ") + pct(e.spread)} />
          <Box l={T("Para o banco", "To the bank", "银行所得")} v={brl(r.bank)} sub={(100 - e.nx) + "%"} />
          <Box l={T("NexaPay, após custo na China", "NexaPay, after China payout cost", "NexaPay（扣除中国端成本）")} v={brl(r.contrib)} sub={num(Math.round(r.pays / 12)) + T(" pagamentos/mês", " payments/month", " 笔/月")} tone="brand" />
          <Box l={T("Resultado após custo fixo", "Result after fixed cost", "扣除固定成本后结果")} v={<span className={r.net < 0 ? "text-hot" : "text-ok"}>{brl(r.net)}</span>} sub={T("ponto de equilíbrio: ", "break-even: ", "盈亏平衡：") + (isFinite(r.beVol) ? usdM(r.beVol) + T("/mês", "/month", "/月") : "—")} />
        </div>
        <Panel>
          <div className="mb-1.5 flex justify-between text-[12px] text-ink3"><span>{T("Para onde vai o spread", "Where the spread goes", "点差去向")}</span><span>{brl(r.gross)}{yr()}</span></div>
          <div className="flex h-4 w-full overflow-hidden rounded-full bg-sunk" role="img" aria-label={T("Divisão do spread", "Spread split", "点差分配")}>
            <span style={{ width: parts[0] * 100 + "%", background: "var(--brand)" }} /><span style={{ width: parts[1] * 100 + "%", background: "#1b3fd6" }} /><span style={{ width: parts[2] * 100 + "%", background: "var(--hot-fill)" }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-[12px] text-ink2">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand" />NexaPay {pct(parts[0] * 100, 0)}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: "#1b3fd6" }} />{T("Banco", "Bank", "银行")} {pct(parts[1] * 100, 0)}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-hot-fill" />{T("Custo na China", "China payout", "中国端成本")} {pct(parts[2] * 100, 0)}</span>
          </div>
          {r.contrib < 0 && <p className="mt-2 text-[13px] text-hot">{T("Custo de repasse acima da parcela da NexaPay","Payout cost above NexaPay’s share","付款成本超出 NexaPay 分成")} · {brl(-r.contrib)}{yr()}</p>}
          <h3 className="mt-5 text-[14px] font-semibold">{T("Resultado anual por volume mensal","Annual result by monthly volume","不同月交易量下的年度结果")}</h3>
          <p className="mb-3 text-[12px] text-ink2">{T("Variação de volume com as demais premissas fixas.","Volume sensitivity with other assumptions held constant.","仅改变交易量，其他假设保持不变。")}</p>
          {variants.map(({delta,vol,net})=><div key={delta} className="my-3 text-[12px]">
            <div className="flex flex-wrap justify-between gap-1"><span>{delta>0?"+":""}{delta}% · {usdM(vol)}</span><b>{brl(net)}</b></div>
            <div className="relative mt-1 h-2 rounded bg-sunk"><span className="absolute inset-y-0 left-1/2 border-l border-ink3"/>
              <span className="absolute h-full rounded" style={{background:net<0?"var(--hot-fill)":"var(--ok-fill)",left:50+Math.min(0,net)/cap*50+"%",width:Math.abs(net)/cap*50+"%"}}/></div>
          </div>)}
          <Formula label={T("Como calculamos", "How we calculate", "计算方法")} code={[
            T("spread por ano = volume × 12 × spread × USD/BRL (", "spread a year = volume × 12 × spread × USD/BRL (", "年点差 = 月量 × 12 × 点差 × 美元/雷亚尔（") + num(usdBrl(), 2) + T(")", ")", "）"),
            T("NexaPay = spread por ano × fatia − pagamentos × custo na China × USD/BRL", "NexaPay = spread a year × share − payments × China payout cost × USD/BRL", "NexaPay = 年点差 × 分成 − 笔数 × 中国端成本 × 美元/雷亚尔"),
            T("equilíbrio = custo fixo ÷ (spread × fatia × câmbio − custo na China ÷ ticket)", "break-even = fixed cost ÷ (spread × share × FX − China payout cost ÷ ticket)", "盈亏平衡 = 固定成本 ÷（点差 × 分成 × 汇率 − 中国端成本 ÷ 单笔金额）"),
          ].join("<br/>")} note={T("Hipóteses nossas; não são números do banco.", "Our assumptions; not the bank's figures.", "为我方假设，并非银行数据。")} />
        </Panel>
      </div>
    </div>
  );
}

// ---------- Claude insights ----------
const ASKS: L3[] = [
  ["Quais 10 contas do radar devem começar o piloto com o BS2, e por quê?", "Which 10 radar accounts should start the BS2 pilot, and why?", "哪 10 家雷达客户应率先参与 BS2 试点？为什么？"],
  ["Monte a pauta da próxima reunião com o BS2 sobre o corredor de importação.", "Draft the agenda for the next meeting with BS2 on the import corridor.", "起草与 BS2 就进口通道召开下次会议的议程。"],
  ["Onde o ICP do BS2 e o da NexaPay se encontram, e por quais clientes começamos o marketing conjunto?", "Where do BS2's and NexaPay's ICPs meet, and which clients do we co-market to first?", "BS2 与 NexaPay 的 ICP 在哪里交汇？联合营销应先从哪些客户入手？"],
  ["Quais os 3 maiores riscos nos próximos 90 dias e como reduzi-los?", "What are the 3 biggest risks in the next 90 days and how do we reduce them?", "未来 90 天最大的 3 个风险是什么？如何降低？"],
  ["Qual forma de ampliar a parceria dá a melhor economia para a NexaPay a US$ 10 mi por mês?", "Which way of extending the partnership gives NexaPay the best economics at US$10M a month?", "在每月 1000 万美元规模下，哪种深化合作的方式对 NexaPay 最有利？"],
];
function AskClaude({ sec }: { sec: SecK }) {
  const ai = useAi(), b = useBoard();
  const [q, setQ] = React.useState(""), [out, setOut] = React.useState<{ q: string; a: string } | null>(null), [busy, setBusy] = React.useState(false), [err, setErr] = React.useState("");
  const run = async (question: string) => {
    const qq = question.trim(); if (!qq || busy) return;
    setBusy(true); setErr(""); setOut(null);
    const system = "You are NexaPay's go-to-market strategist for Brazil. Answer in " + LANG_NAME() + ", in at most about 250 words, with short bullets. Use only the facts in <plan>; label anything else clearly as an assumption. This is not legal advice: say where counsel must confirm. Banco BS2 is NexaPay's strategic investor and infrastructure partner; the deal's amount and terms are not public, so never state or guess them.\n<plan>\n" + gtmBrief() + "\n</plan>";
    try { const a = await callClaude(system, [{ role: "user", content: qq }], 1600, "medium"); setOut({ q: qq, a: a || "—" }); }
    catch (e) { setErr(aiErr(e).message); }
    finally { setBusy(false); }
  };
  return (
    <Panel className="mb-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[15px] font-bold"><Sparkles className="h-4 w-4 text-s7" />{T("Peça um insight ao Claude", "Ask Claude for an insight", "请 Claude 提供洞察")}</h3>
        {!aiReady(ai) && <Btn sm onClick={() => setUI({ dlg: "ai" })}><KeyRound className="h-3.5 w-3.5" />{T("Configurar IA", "Set up AI", "设置 AI")}</Btn>}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">{ASKS.map((x, i) => <button key={i} type="button" disabled={busy || !aiReady(ai)} onClick={() => { setQ(TA(x)); void run(TA(x)); }} className="rounded-full border border-line2 bg-panel px-3 py-1 text-left text-[12.5px] text-ink2 hover:border-ink hover:text-ink disabled:opacity-50">{TA(x)}</button>)}</div>
      <form className="mt-2 flex gap-2" onSubmit={(ev) => { ev.preventDefault(); void run(q); }}>
        <Input value={q} onChange={(ev) => setQ(ev.target.value)} placeholder={T("Pergunte sobre a estratégia ou o BS2…", "Ask about the strategy or BS2…", "询问策略或 BS2 相关问题…")} aria-label={T("Pergunta", "Question", "问题")} disabled={!aiReady(ai)} />
        <Btn type="submit" v="primary" disabled={busy || !q.trim() || !aiReady(ai)}>{busy ? T("Pensando…", "Thinking…", "思考中…") : T("Perguntar", "Ask", "提问")}</Btn>
      </form>
      {err && <Msg tone="bad" className="mt-2">{err}</Msg>}
      {out && (
        <div className="mt-3 rounded-xl bg-s7-soft p-3">
          <div className="text-[12px] font-semibold text-s7">{aiWho()} · {out.q}</div>
          <div className="mt-1 text-[13.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: mdLite(out.a) }} />
          <div className="mt-2 flex flex-wrap gap-2">
            <Btn sm disabled={!canWrite() || b.mode === "connecting"} onClick={async () => { if (await addNote({ sec, kind: "insight", text: out.q + "\n\n" + out.a, ai: true })) toast(T("Insight salvo no quadro.", "Insight saved to the board.", "洞察已保存到看板。")); }}><StickyNote className="h-3.5 w-3.5" />{T("Salvar no quadro", "Save to the board", "保存到看板")} · {TA(secL(sec))}</Btn>
            <Btn sm v="ghost" onClick={() => copyText(out.a)}><Copy className="h-3.5 w-3.5" />{T("Copiar", "Copy", "复制")}</Btn>
          </div>
        </div>
      )}
    </Panel>
  );
}

// ---------- Board ----------
function ModeLine() {
  const b = useBoard();
  if (b.mode === "connecting") return <Msg tone="info">{T("Conectando ao quadro compartilhado…", "Connecting to the shared board…", "正在连接共享看板…")}</Msg>;
  if (b.mode === "shared") return (
    <Msg tone={b.info === "readonly" ? "warn" : "ok"}>
      <b>{T("Compartilhado com o time. ", "Shared with the team. ", "已与团队共享。")}</b>
      {b.info === "readonly" ? T("Você pode ler, mas não escrever: peça acesso de Colaborador ao dono do artefato.", "You can read but not write: ask the artifact's owner for Contributor access.", "你可以查看但不能写入：请向所有者申请协作者权限。")
        : T("Visível só para quem o dono convidou como Colaborador ou acima; visitantes do link público não veem as notas.", "Visible only to people the owner invited as Contributor or above; visitors on the public link do not see the notes.", "仅所有者邀请的协作者及以上成员可见；公开链接的访客看不到备注。")}
      {b.stale && " " + T("(Mostrando a última cópia salva; atualizando.)", "(Showing the last saved copy; updating.)", "（显示上次保存的副本，正在更新。）")}
    </Msg>
  );
  const why = b.info === "teamonly" ? T("O quadro compartilhado é só para membros convidados do time. ", "The shared board is for invited team members only. ", "共享看板仅限受邀团队成员。")
    : b.info === "signedout" ? T("Entre no claude.ai para usar o quadro compartilhado. ", "Sign in to claude.ai to use the shared board. ", "登录 claude.ai 以使用共享看板。")
    : b.info === "offline" || b.info === "revoked" ? T("O quadro compartilhado não está acessível agora. ", "The shared board can't be reached right now. ", "暂时无法访问共享看板。") : "";
  return <Msg tone={why ? "warn" : ""}>{why}{T("As notas ficam neste navegador, assinadas pelo operador de demonstração do topo. Exporte para compartilhar, ou use a cópia no claude.ai para um quadro do time.", "Notes stay in this browser, signed by the demo operator at the top. Export them to share, or use the claude.ai copy for a team board.", "备注保存在本浏览器中，以顶部演示操作员署名。可导出分享，或使用 claude.ai 版本的团队看板。")}</Msg>;
}

function Board() {
  const b = useBoard(), { S } = useApp();
  const [kind, setKind] = React.useState<Kind>("note"), [text, setText] = React.useState(""), [busy, setBusy] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const all = notes(), top = all.filter((n) => !n.parent);
  const q = b.ui.q.trim().toLowerCase();
  const list = top.filter((n) => (b.ui.sec === "all" || n.sec === b.ui.sec) && (b.ui.kind === "all" || n.kind === b.ui.kind) && (b.ui.status === "all" || n.status === b.ui.status)
    && (!q || n.text.toLowerCase().includes(q) || repliesOf(n.id).some((r) => r.text.toLowerCase().includes(q)))).sort((x, y) => y.at - x.at);
  const add = async () => { if (!text.trim() || busy) return; setBusy(true); const ok = await addNote({ sec: b.ui.compSec || "general", kind, text }); setBusy(false); if (ok) { setText(""); toast(T("Adicionado ao quadro.", "Added to the board.", "已添加到看板。")); } };
  const dis = !canWrite() || b.mode === "connecting";
  const bySec = (k: string) => top.filter((n) => n.sec === k).length;
  const kc = (k: Kind) => top.filter((n) => n.kind === k).length;
  return (
    <div className="flex flex-col gap-3" data-testid="gtm-board">
      <ModeLine />
      {isShared() && localCount() > 0 && (
        <Msg tone="info"><span className="mr-2">{T(num(localCount()) + " notas deste navegador ainda não estão no quadro do time.", num(localCount()) + " notes from this browser are not on the team board yet.", "本浏览器中有 " + num(localCount()) + " 条备注尚未加入团队看板。")}</span>
          <Btn sm onClick={async () => { const k = await moveLocalToShared(); toast(T(num(k) + " notas movidas.", num(k) + " notes moved.", "已移动 " + num(k) + " 条备注。")); }}>{T("Mover para o quadro do time", "Move to the team board", "移至团队看板")}</Btn></Msg>
      )}
      <Panel>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
          <Select value={b.ui.compSec} onChange={(ev) => setBoardUI({ compSec: ev.target.value })} aria-label={T("Seção", "Section", "部分")} disabled={dis}>{SECS.map((x) => <option key={x.k} value={x.k}>{TA(x.l)}</option>)}</Select>
          <Seg size="sm" value={kind} onChange={setKind} options={KINDS.map((k) => { const Ic = KIND_IC[k]; return [k, <span key={k} className="inline-flex items-center gap-1"><Ic className="h-3.5 w-3.5" />{kindTxt(k)}</span>]; })} />
        </div>
        <DictArea wrap="mt-2" value={text} onText={setText} rows={3} maxLength={4000} disabled={dis} data-testid="gtm-note-input"
          onKeyDown={(ev) => { if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); void add(); } }}
          placeholder={T("Escreva uma nota, comentário, decisão, pergunta, ação ou risco…", "Write a note, comment, decision, question, action or risk…", "写下备注、评论、决定、问题、行动或风险…")} aria-label={T("Nova nota", "New note", "新备注")}
          className="resize-y rounded-lg border border-line2 bg-panel px-3 py-2 text-[16px] outline-none focus:border-ink disabled:opacity-50 sm:text-sm" />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] text-ink3">{isShared() ? T("Assinado com o seu nome no claude.ai.", "Signed with your claude.ai name.", "以你的 claude.ai 名称署名。") : T("Assinado por ", "Signed by ", "署名：") + author("op:" + S.op)}</span>
          <Btn v="primary" sm disabled={dis || busy || !text.trim()} onClick={add} data-testid="gtm-note-add">{T("Adicionar", "Add", "添加")} · {kindTxt(kind)}</Btn>
        </div>
      </Panel>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={b.ui.sec} onChange={(ev) => setBoardUI({ sec: ev.target.value })} aria-label={T("Filtrar por seção", "Filter by section", "按部分筛选")} className="w-auto">
          <option value="all">{T("Todas as seções", "All sections", "全部部分")} ({num(top.length)})</option>
          {SECS.map((x) => <option key={x.k} value={x.k}>{TA(x.l)} ({num(bySec(x.k))})</option>)}
        </Select>
        <Select value={b.ui.kind} onChange={(ev) => setBoardUI({ kind: ev.target.value })} aria-label={T("Filtrar por tipo", "Filter by type", "按类型筛选")} className="w-auto">
          <option value="all">{T("Todos os tipos", "All types", "全部类型")}</option>
          {KINDS.map((k) => <option key={k} value={k}>{kindTxt(k)} ({num(kc(k))})</option>)}
        </Select>
        <Seg size="sm" value={b.ui.status} onChange={(v) => setBoardUI({ status: v })} options={[["all", T("Todos", "All", "全部")], ...STATUSES.map((s) => [s, stTxt(s)] as [string, string])]} />
        <Input value={b.ui.q} onChange={(ev) => setBoardUI({ q: ev.target.value })} placeholder={T("Buscar", "Search", "搜索")} aria-label={T("Buscar notas", "Search notes", "搜索备注")} className="h-9 w-40" />
        <span className="flex-1" />
        <Btn sm v="ghost" disabled={!top.length} onClick={() => deliver("nexapay-gtm-board.md", exportMD((k) => TA(secL(k)), kindTxt, stTxt), "text/markdown")}><Download className="h-3.5 w-3.5" />Markdown</Btn>
        <Btn sm v="ghost" disabled={!top.length} onClick={() => deliver("nexapay-gtm-board.json", exportJSON(), "application/json")}><Download className="h-3.5 w-3.5" />JSON</Btn>
        <Btn sm v="ghost" disabled={dis} onClick={() => fileRef.current?.click()}><Upload className="h-3.5 w-3.5" />{T("Importar", "Import", "导入")}</Btn>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={async (ev) => {
          const f = ev.target.files?.[0]; ev.target.value = ""; if (!f) return;
          if (f.size > 2e6) { toast(T("Arquivo grande demais.", "File too large.", "文件过大。"), true); return; }
          const k = await importJSON(await f.text());
          toast(k < 0 ? T("Arquivo inválido.", "Invalid file.", "文件无效。") : T(num(k) + " notas importadas.", num(k) + " notes imported.", "已导入 " + num(k) + " 条备注。"), k < 0);
        }} />
      </div>

      {list.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-line2 p-6 text-center text-[13.5px] text-ink3" data-testid="gtm-empty">
          {top.length ? T("Nenhuma nota com estes filtros.", "No notes match these filters.", "没有符合筛选条件的备注。") : b.mode === "connecting" ? T("Carregando…", "Loading…", "加载中…") : T("Ainda não há notas. Comece pela seção que você quer discutir.", "No notes yet. Start with the section you want to discuss.", "暂无备注。从你想讨论的部分开始吧。")}
        </div>
      ) : <ul className="flex flex-col gap-2" data-testid="gtm-notes">{list.map((n) => <NoteCard key={n.id} n={n} />)}</ul>}
    </div>
  );
}

function Who({ id }: { id: string }) {
  return <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-brand-soft text-[11px] font-bold text-ink ring-1 ring-line2" aria-hidden>{id === "ai" ? "✦" : initialsOf(id)}</span>;
}

function NoteCard({ n }: { n: GNote }) {
  useBoard();
  const [edit, setEdit] = React.useState<string | null>(null), [reply, setReply] = React.useState<string | null>(null), [del, setDel] = React.useState(false), [busy, setBusy] = React.useState(false);
  const Ic = KIND_IC[n.kind], reps = repliesOf(n.id), ch = canChange(n);
  const act = async (f: () => Promise<boolean>) => { setBusy(true); try { return await f(); } finally { setBusy(false); } };
  return (
    <li className={cn("rounded-[14px] border border-line bg-panel p-3 sm:p-4", n.status === "done" && "opacity-75")} data-testid="gtm-note">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full px-2 py-[1px] text-[12px] font-semibold" style={{ color: KIND_C[n.kind], background: `color-mix(in srgb, ${KIND_C[n.kind]} 12%, transparent)` }}><Ic className="h-3.5 w-3.5" />{kindTxt(n.kind)}</span>
        <button type="button" onClick={() => setBoardUI({ sec: n.sec })} className="rounded-full border border-line2 px-2 py-[1px] text-[12px] text-ink2 hover:border-ink">{TA(secL(n.sec))}</button>
        {ch ? (
          <select value={n.status} disabled={busy} onChange={(ev) => void act(() => updateNote(n.id, { status: ev.target.value as Status }))} aria-label={T("Status", "Status", "状态")}
            className="h-7 rounded-full border border-line2 bg-panel px-2 text-[12px] text-ink">{STATUSES.map((s) => <option key={s} value={s}>{stTxt(s)}</option>)}</select>
        ) : <Chip tone={n.status === "done" ? "ok" : n.status === "doing" ? "info" : ""}>{stTxt(n.status)}</Chip>}
        {n.ai && <Chip tone="info" icon={false}><Sparkles className="h-3 w-3" />{aiWho()}</Chip>}
        {n.imp && <Chip tone="mute">{T("importada", "imported", "已导入")}</Chip>}
      </div>
      {edit != null ? (
        <div className="mt-2">
          <DictArea value={edit} onText={setEdit} rows={3} maxLength={4000} aria-label={T("Editar nota", "Edit note", "编辑备注")} className="w-full resize-y rounded-lg border border-line2 bg-panel px-3 py-2 text-[16px] outline-none focus:border-ink sm:text-sm" />
          <div className="mt-1.5 flex gap-2"><Btn sm v="primary" disabled={busy || !edit.trim()} onClick={async () => { if (await act(() => updateNote(n.id, { text: edit }))) setEdit(null); }}>{T("Salvar", "Save", "保存")}</Btn><Btn sm v="ghost" onClick={() => setEdit(null)}>{T("Cancelar", "Cancel", "取消")}</Btn></div>
        </div>
      ) : <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed [overflow-wrap:anywhere]">{n.text}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5 text-[12px] text-ink3"><Who id={n.by} /><span className="text-ink2">{author(n.by)}</span> · {when(n.at)}{n.edited ? " · " + T("editada", "edited", "已编辑") : ""}</span>
        <span className="flex-1" />
        {canWrite() && <Btn sm v="ghost" onClick={() => setReply(reply == null ? "" : null)}><Reply className="h-3.5 w-3.5" />{T("Responder", "Reply", "回复")}{reps.length > 0 && " · " + num(reps.length)}</Btn>}
        {ch && edit == null && <Btn sm v="ghost" onClick={() => setEdit(n.text)} aria-label={T("Editar", "Edit", "编辑")}><Pencil className="h-3.5 w-3.5" /></Btn>}
        {ch && (del ? <><Btn sm v="danger" disabled={busy} onClick={() => void act(() => removeNote(n.id))}>{T("Apagar mesmo", "Delete for good", "确认删除")}</Btn><Btn sm v="ghost" onClick={() => setDel(false)}>{T("Não", "No", "否")}</Btn></>
          : <Btn sm v="ghost" onClick={() => setDel(true)} aria-label={T("Apagar", "Delete", "删除")}><Trash2 className="h-3.5 w-3.5" /></Btn>)}
      </div>
      {(reps.length > 0 || reply != null) && (
        <div className="mt-2 flex flex-col gap-2 border-l-2 border-line2 pl-3">
          {reps.map((r) => <ReplyRow key={r.id} r={r} />)}
          {reply != null && (
            <div className="flex items-end gap-2">
              <DictArea panelTop wrap="flex-1" value={reply} onText={setReply} rows={2} maxLength={4000} autoFocus aria-label={T("Resposta", "Reply", "回复")} placeholder={T("Escreva uma resposta", "Write a reply", "写下回复")}
                className="min-h-[40px] resize-y rounded-lg border border-line2 bg-panel px-3 py-2 text-[16px] outline-none focus:border-ink sm:text-sm" />
              <Btn sm disabled={busy || !reply.trim()} onClick={async () => { if (await act(() => addNote({ sec: n.sec, kind: "note", text: reply, parent: n.id }))) setReply(null); }}>{T("Enviar", "Send", "发送")}</Btn>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
function ReplyRow({ r }: { r: GNote }) {
  const [del, setDel] = React.useState(false);
  return (
    <div className="flex gap-2 text-[13px] leading-snug">
      <Who id={r.by} />
      <div className="min-w-0 flex-1 rounded-lg bg-sunk px-2.5 py-1.5">
        <div className="flex items-center gap-2 text-[11.5px] text-ink3"><span className="text-ink2">{author(r.by)}</span> · {when(r.at)}<span className="flex-1" />
          {canChange(r) && (del ? <><button type="button" className="text-hot hover:underline" onClick={() => void removeNote(r.id)}>{T("apagar", "delete", "删除")}</button><button type="button" className="hover:underline" onClick={() => setDel(false)}>{T("não", "no", "否")}</button></> : <button type="button" aria-label={T("Apagar resposta", "Delete reply", "删除回复")} className="hover:text-hot" onClick={() => setDel(true)}><Trash2 className="h-3 w-3" /></button>)}
        </div>
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{r.text}</p>
      </div>
    </div>
  );
}
