import React from "react";
import { AlertTriangle, ArrowRight, Check, Copy, ExternalLink, Info, Star, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, getLang, loc, num, store, type L3 } from "@/lib/i18n";
import { go, subOf, useApp } from "@/lib/store";
import { FXI_MODS } from "@/lib/menus";
import { copyText } from "@/lib/files";
import { AVC, AVN, CN, CONN, FX_BASE, K, ME, PRE, RISK, type BenchRow, type CritK, type FxBase, type PayRow, type Person, type Provider, type ScoreRow, type StackCo, type Weights } from "@/lib/fxdata";
import { FX_TR } from "@/lib/fxtr";
import { FLAGS, FX_LOGOS } from "@/lib/fxlogos";
import { addFixedTr, useData, useTr, type UpdSpec } from "@/lib/claudeUpdate";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UpdateAll, UpdateBar } from "./ClaudeUpdate";
import { PageHead } from "./Overview";
import { Btn, Chip, Msg, Panel, SafeLink, SecHead, Seg, Table } from "./ui";
import { LiveIntel, WeiFeedback } from "./FxIntelLive";

// The provider prose ships in Portuguese and Chinese too, so the page never mixes languages.
const trEntries = Object.entries(FX_TR);
addFixedTr("pt", Object.fromEntries(trEntries.map(([en, [pt]]) => [en, pt])));
addFixedTr("zh", Object.fromEntries(trEntries.map(([en, [, zh]]) => [en, zh])));

// ========== modules and their "Update with Claude" briefs ==========
const ints15 = (segs: string[], v: unknown) => {
  const one = (x: unknown) => Number.isInteger(x) && (x as number) >= 1 && (x as number) <= 5;
  if (segs.includes("s")) return (typeof v === "object" && v ? Object.values(v).every(one) : one(v)) ? null : T("notas são inteiros de 1 a 5", "scores are integers 1 to 5", "评分须为 1 至 5 的整数");
  return null;
};
const chartCheck = (segs: string[], v: unknown) => {
  const last = segs[segs.length - 1];
  if (segs[0] === "av" && typeof v === "string" && !/^[ypun]{9}$/.test(v)) return "av must be 9 letters from y, p, u, n";
  if (segs[0] === "ra" && last === "s" && !(typeof v === "number" && v >= 0 && v <= 10)) return "Reclame Aqui score is 0 to 10";
  if (segs[0] === "trust" && (last === "reg" || last === "tr") && !(typeof v === "number" && v >= 0 && v <= 100)) return "0 to 100";
  if (segs[0] === "tiers" && (last === "taker" || last === "maker") && !(typeof v === "number" && v >= 0 && v <= 5)) return "fee percent 0 to 5";
  return null;
};
export const FX_SPECS: Record<keyof FxBase, UpdSpec> = {
  scores: { id: "fx-scores", title: "Fit scores per provider (1 to 5 per criterion)", base: FX_BASE.scores, check: ints15, names: () => ({ s: "", ...Object.fromEntries(K.map((c) => [c.k, TA(c.n)])) }),
    brief: "For each provider, check whether anything changed that should move a criterion rating. Criteria: " + K.map((c) => c.k + " = " + c.d[1]).join(" ") + " Look for Brazil licences, filings or sanctions (BCB 519, 520, 521, 561), BRL→USDT and USDT settlement, API and sandbox, MXN/ARS/COP/CLP/PEN going live, startup onboarding, public prices.",
    rules: "Scores are integers 1 to 5. Change a score only with a dated, sourced fact and say the old and new rating in why. Do not change names." },
  providers: { id: "fx-providers", title: "Provider profiles (FX leg candidates)", base: FX_BASE.providers,
    brief: "For each provider: latest metrics (payment volume, clients, growth), published fees and spreads, the Brazil decision makers (names and roles), what fits NexaPay (BRL by Pix, USDT settlement, LatAm currencies), what to check, questions to ask, sources. Prefer each provider's own pages, regulators and reputable press.",
    rules: "Text is English. m items are [value, label] and the label states the period. ppl items are [name, role]. src items are [title, url]: add the source of anything you change. Keep t and go unchanged." },
  people: { id: "fx-people", title: "Decision-maker profiles at the providers", base: FX_BASE.people,
    brief: "For each person: current role and company, start date, recent public statements (dated), career facts. Flag anyone who left the company.",
    rules: "Text is English. Use only dated public sources (company pages, press, interviews). Never add private details: no personal contacts, home location or family." },
  stack: { id: "fx-stack", title: "Partners already in place: GOWD (BRL accounts, Pix) and OwlTing (payouts)", base: FX_BASE.stack,
    brief: "GOWD (Brazilian payment institution, BRL accounts and Pix; Reclame Aqui score) and OwlTing / OwlPay Harbor (stablecoin payouts, US money transmitter licences): volumes, clients, licences, fees, leadership.",
    rules: "Text is English. m items are [value, label] with the period in the label. Keep OwlTing's fee line as quoted to NexaPay unless a new quote is sourced." },
  charts: { id: "fx-charts", title: "Chart data: currency availability, Reclame Aqui scores, trust notes, yearly volume, payment costs, Bitso fee tiers", base: FX_BASE.charts, check: chartCheck,
    brief: "av: per provider one letter per currency in this order " + AVC.join(", ") + " (y live, p partial or via a partner, u not confirmed, n not offered). ra: Reclame Aqui score, label, complaints, % solved, % would return, with its URL. trust: licence and transparency notes. volume: yearly payment volume in US$ billions with what the figure is. pay: published price signals. tiers: Bitso's public USDT book fees by 30-day volume.",
    rules: "av strings keep exactly 9 letters from y, p, u, n. ra.s is 0 to 10 and ra.l is one of Great, Good, Fair, Not recommended. trust.reg and trust.tr are 0 to 100. volume.usdB is US$ billions per year. tiers values are percentages." },
  countries: { id: "fx-countries", title: "Country risk for LatAm currencies", base: FX_BASE.countries,
    brief: "For each country: currency controls, sanctions, stablecoin and crypto rules, central bank actions, with dates. Move a country between tiers only on strong evidence.",
    rules: "t is [pt, en, zh]: rewrite all three. To move a country, remove it from one tier and add it to another." },
  rules: { id: "fx-rules", title: "Central Bank of Brazil rules for the route", base: FX_BASE.rules, maxSearch: 6,
    brief: "Resolutions BCB 519, 520 and 521 (virtual asset providers, stablecoin payments as FX, US$100,000 limit), BCB 589 (ban on unauthorised providers since 6 Nov 2026), BCB 561 (eFX) and BCB 575 (foreign-currency accounts): status, deadlines, amendments, enforcement. Also who may hold USDT in custody for Brazilian companies.",
    rules: "when, text and so are [pt, en, zh]: rewrite all three languages. Keep each rule's code." },
  bench: { id: "fx-bench", title: "Backup benches: bank FX routes, BaaS providers, software houses", base: FX_BASE.bench,
    brief: "For each company: licence status with the Central Bank, API documentation, pricing signals, notable changes since 9 Dec 2026.",
    rules: "Text is English. s is a 0 to 100 score. sc items are [code, y|p|q, optional note]." },
  codes: { id: "fx-codes", title: "Glossary of codes and symbols", base: FX_BASE.codes, maxSearch: 2,
    brief: "Only fix definitions that are wrong or outdated, for example a renamed regulator or a new stablecoin used in the report.",
    rules: "n, w and d are [pt, en, zh]: rewrite all three." },
};
const skipProv = (s: string[]) => (s.includes("ppl") && s[s.length - 1] === "0") || (s.includes("m") && s[s.length - 1] === "0");
const skipBench = (s: string[]) => s.includes("sc") && ["0", "1"].includes(s[s.length - 1]);
const skipCharts = (s: string[]) => s[0] === "av" || s[s.length - 1] === "l" || (s[0] === "noPrice" && s[s.length - 1] === "0") || s.includes("per");

// ========== small pieces ==========
const W_KEY = "nxp-fxi-w-v1";
type PreK = keyof typeof PRE;
function loadW(): { preset: PreK | "custom"; w: Weights } { try { const o = JSON.parse(store.get(W_KEY) || "null"); if (o && o.w) return o; } catch { /* default */ } return { preset: "balanced", w: { ...PRE.balanced.w } }; }
export const fitW = (s: Weights, w: Weights) => { const t = K.reduce((a, c) => a + w[c.k], 0) || 1; return Math.round(K.reduce((a, c) => a + w[c.k] * s[c.k], 0) / t / 5 * 100); };
const rankBy = (rows: ScoreRow[], w: Weights) => rows.map((r) => ({ r, v: fitW(r.s, w) })).sort((a, b) => b.v - a.v || a.r.n.localeCompare(b.r.n));
const colOf = (v: number) => (v >= 85 ? "var(--brand)" : v >= 72 ? "var(--s4)" : v >= 60 ? "var(--s2)" : "var(--ink3)");
const usd = (v: number) => (v > 0 && v < 10 ? "US$" + num(v, 2) : "US$" + num(Math.round(v)));
/** Billions of US dollars in the reader's style: $82B, US$ 82 bi, 820 亿美元. */
const usdB = (b: number) => { const d = b < 20 ? 1 : 0; return T("US$ " + num(b, d) + " bi", "$" + num(b, d) + "B", num(b * 10, b < 2 ? 1 : 0) + " 亿美元"); };
const usdK = (v: number) => (v >= 1e6 ? "US$" + (v / 1e6).toLocaleString(loc(), { maximumFractionDigits: 1 }) + "M" : v >= 1e3 ? "US$" + (v / 1e3).toLocaleString(loc(), { maximumFractionDigits: 1 }) + "k" : "US$" + v);
const initials = (n: string) => n.replace(/\(.*?\)/g, "").split(/\s+/).filter(Boolean).map((w) => w[0]).filter((c) => /[A-ZÀ-Ý]/.test(c)).slice(0, 2).join("");

export function Logo({ id, size = 28, className }: { id: string; size?: number; className?: string }) {
  const src = FX_LOGOS[id];
  if (!src) return <span className={cn("grid flex-none place-items-center rounded-md bg-[#0d1424] text-[10px] font-bold text-[#ffc414]", className)} style={{ width: size, height: size }}>{id === "nexapay" ? "NX" : id.slice(0, 2).toUpperCase()}</span>;
  const pad = id === "dlocal" || id === "owlting" || id === "gowd";
  // Padding in px: a % padding is measured against the parent's width and blows the tile up in wide cards.
  return <img src={src} alt="" width={size} height={size} className={cn("box-border flex-none rounded-[22%] bg-[#1f1f1f]", pad ? "object-contain" : "object-cover", className)} style={{ width: size, height: size, minWidth: size, maxWidth: size, padding: pad ? Math.round(size * 0.17) : 0 }} />;
}
export function Flag({ cc }: { cc: string }) {
  const src = FLAGS[cc]; const name = CN[cc] ? TA(CN[cc]) : cc.toUpperCase();
  return src ? <img src={src} alt={name} title={name} className="h-[15px] w-[22px] flex-none rounded-[3px] object-cover ring-1 ring-line" /> : <span className="text-[11px] text-ink3">{cc.toUpperCase()}</span>;
}
function Stamps({ id }: { id: string }) {
  return (<>
    {CONN.has(id) && <span className="inline-flex items-center gap-1 rounded-full border border-[var(--s2)] px-2 py-[1px] text-[11px] font-bold uppercase tracking-wide text-[var(--s2)]" data-tt={T("Conexão interna: ", "Internal connection: ", "内部联系人：") + ME}><Star className="h-3 w-3" />{ME}</span>}
    {RISK[id] && <span className="inline-flex items-center gap-1 rounded-full bg-hot-soft px-2 py-[1px] text-[11px] font-bold uppercase tracking-wide text-hot" data-tt={TA(RISK[id]) + "|" + T("Avaliação de José Edson. O registro do Banco Central ainda listava o banco como autorizado em 3 dez 2026.", "José Edson’s assessment. The Central Bank register still listed the bank as authorised on 3 Dec 2026.", "José Edson 的判断。截至 2026 年 12 月 3 日，央行登记仍显示该行为已授权。")}><AlertTriangle className="h-3 w-3" />{TA(RISK[id])}</span>}
  </>);
}
const Flags = ({ cc, more, max = 7 }: { cc: string[]; more?: string; max?: number }) => (
  <span className="flex flex-wrap items-center gap-1">{cc.slice(0, max).map((c) => <Flag key={c} cc={c} />)}{cc.length > max && <span className="text-[11.5px] text-ink3">+{cc.length - max}</span>}{more && <span className="text-[11.5px] text-ink3">{more}</span>}</span>
);
function Srcs({ src, className }: { src: [string, string][]; className?: string }) {
  if (!src.length) return null;
  return <ul className={cn("space-y-0.5 text-[12px]", className)}>{src.map(([t, u], i) => <li key={i}><SafeLink href={u} className="inline-flex items-start gap-1 text-info underline-offset-2 hover:underline"><ExternalLink className="mt-[3px] h-3 w-3 flex-none" />{t}</SafeLink></li>)}</ul>;
}
function Bar({ v, max = 100, color, h = 8 }: { v: number; max?: number; color?: string; h?: number }) {
  return <div className="relative flex-1 rounded-full bg-sunk" style={{ height: h }}><div className="h-full rounded-full transition-[width] duration-500" style={{ width: Math.max(0, Math.min(100, (v / max) * 100)).toFixed(1) + "%", background: color || "var(--s1)" }} /></div>;
}
const Dot = ({ s }: { s: string }) => {
  const c = s === "y" ? "bg-ok-fill" : s === "p" ? "bg-warn-fill" : s === "u" ? "border-2 border-ink3 bg-transparent" : "bg-line2";
  return <span className={cn("inline-block h-3 w-3 rounded-full", c)} role="img" aria-label={TA(AVN[s as "y"] || AVN.n)} data-tt={TA(AVN[s as "y"] || AVN.n)} />;
};

// ========== the page ==========
type Dlg = null | { k: "p"; id: string } | { k: "person"; name: string; role?: string; co?: string };
interface Ctx { scores: ScoreRow[]; provs: Provider[]; people: Person[]; stack: StackCo[]; w: Weights; setW: (w: Weights, preset: PreK | "custom") => void; preset: PreK | "custom"; open: (d: Dlg) => void; byId: (id: string) => Provider | StackCo | undefined }
const FxCtx = React.createContext<Ctx | null>(null);
const useFx = () => React.useContext(FxCtx)!;

function SectionNav({ mod }: { mod: string }) {
  const [expanded, setExpanded] = React.useState(false);
  const i = FXI_MODS.findIndex(([id]) => id === mod);
  const jump = (tab: string) => go({ page: "fxintel", tab });
  const label = T("Seções", "Sections", "章节");
  return <nav aria-label={"FX Intel · " + label} className="fx-nav">
    <div className="fx-controls">
      <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-controls="fx-index">
        <span aria-hidden="true">☰</span> {label}
      </button>
      <select aria-label={label} value={mod} onChange={e => jump(e.target.value)}>
        {FXI_MODS.map(([id, name], j) => <option key={id} value={id}>{String(j + 1).padStart(2, "0")} · {TA(name)}</option>)}
      </select>
      {[-1, 1].map(step => {
        const target = FXI_MODS[i + step];
        return <button key={step} type="button" disabled={!target}
          aria-label={target ? TA(target[1]) : step < 0 ? T("Anterior","Previous","上一节") : T("Próxima","Next","下一节")}
          onClick={() => jump(target[0])}><ArrowRight size={17} style={{ transform: step < 0 ? "rotate(180deg)" : undefined }} /></button>;
      })}
    </div>
    <div id="fx-index" hidden={!expanded}>
      {FXI_MODS.map(([id, name], j) => <button type="button" key={id} aria-current={mod === id ? "page" : undefined}
        onClick={() => { setExpanded(false); jump(id); }}><small>{String(j + 1).padStart(2, "0")}</small>{TA(name)}</button>)}
    </div>
  </nav>;
}

const fold = (q: string) => q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
function useFilter(label: string) {
  const [query, set] = React.useState("");
  const terms = fold(query).split(/\s+/);
  return {
    matches: (...parts: unknown[]) => {
      const text = fold(parts.flat(Infinity).join(" "));
      return terms.every(term => text.includes(term));
    },
    field: (count: number) => <div className="fx-filter">
      <input type="search" aria-label={label} placeholder={label} value={query} onChange={e => set(e.target.value)} />
      <span role="status">{count || T("Sem resultados", "No matches", "无结果")}</span>
    </div>,
  };
}

const fxStyle = `
.fx-controls,.fx-filter{display:flex;gap:6px;align-items:center;margin-bottom:16px}
.fx-nav{margin-bottom:24px}
.fx-nav button,.fx-nav select,.fx-filter input{border:1px solid var(--line2);background:var(--panel);color:var(--ink);border-radius:10px;min-height:42px;font-size:14px;font-weight:550;padding:8px 12px}
.fx-nav button{display:flex;align-items:center;justify-content:center;gap:8px}
.fx-nav button:disabled{opacity:.35}
.fx-nav button:enabled:hover,.fx-ranks button:hover{border-color:#efaa06}
.fx-nav select,.fx-filter input{min-width:0;flex:1}
.fx-filter span{font-size:13px;color:var(--ink2);padding:0 8px}
#fx-index:not([hidden]){display:grid;gap:5px;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));margin-bottom:16px}
#fx-index button{justify-content:start;text-align:left}
#fx-index small{opacity:.65}
#fx-index [aria-current],.fx-controls [aria-expanded=true]{background:#ffc414;color:#141414;border-color:#ffc414}
.fx-ranks{display:grid;grid-template-columns:1.2fr repeat(3,1fr);background:#101827;color:white;border-radius:16px;padding:14px;gap:8px;margin-bottom:18px}
.fx-ranks>div{padding:8px 12px;align-self:center;font-size:14px}
.fx-ranks small{display:block;color:#ffd158;font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;margin-bottom:5px}
.fx-ranks button{display:flex;align-items:center;gap:10px;text-align:left;min-width:0;background:#ffffff09;border:1px solid #ffffff1f;border-radius:10px;padding:12px;font-size:14px;font-weight:600}
.fx-ranks strong{margin-left:auto;font-size:21px;font-variant-numeric:tabular-nums}
.fx-ranks button:first-of-type strong{color:#ffd158}
.fx-ranks span{flex:1;min-width:0;overflow-wrap:anywhere}
.fx-ranks i{display:block;margin-top:5px;background:#ffffff20;border-radius:6px}
.fx-ranks b{display:block;height:4px;border-radius:6px;background:linear-gradient(90deg,#f19731,#ffd158)}
@media(max-width:1100px){.fx-ranks{grid-template-columns:1fr}.fx-ranks button,.fx-ranks>div{padding:4px 10px}.fx-ranks small{display:inline;margin-right:10px}.fx-ranks i{margin-top:2px}}
@media(max-width:600px){.fx-controls button,.fx-controls select{padding:7px;font-size:13px}.fx-controls button{min-width:36px}.fx-filter input{font-size:16px}.fx-ranks{padding:10px;gap:4px}}
`;

export default function FxIntel() {
  useApp();
  const mod = subOf("fxintel");
  const scoresD = useData(FX_SPECS.scores.id, FX_BASE.scores);
  const provD = useTr(FX_SPECS.providers.id, useData(FX_SPECS.providers.id, FX_BASE.providers), skipProv);
  const peopleD = useTr(FX_SPECS.people.id, useData(FX_SPECS.people.id, FX_BASE.people));
  const stackD = useTr(FX_SPECS.stack.id, useData(FX_SPECS.stack.id, FX_BASE.stack), skipProv);
  const [ws, setWs] = React.useState(loadW);
  const [dlg, setDlg] = React.useState<Dlg>(null);
  const ctx: Ctx = {
    scores: scoresD.rows, provs: provD.list, people: peopleD.list, stack: stackD.list, w: ws.w, preset: ws.preset, open: setDlg,
    setW: (w, preset) => { const o = { w, preset }; setWs(o); store.set(W_KEY, JSON.stringify(o)); },
    byId: (id) => provD.list.find((p) => p.id === id) || stackD.list.find((p) => p.id === id),
  };
  const R = rankBy(ctx.scores, ctx.w);
  const current = FXI_MODS.find(([id]) => id === mod) || FXI_MODS[0];
  return (
    <FxCtx.Provider value={ctx}>
      <style>{fxStyle}</style>
      <PageHead
        title={<>FX Intel <span className="text-ink3">/</span> {TA(current[1])}</>}
        sub={mod === "summary" ? T("APIs de câmbio para a América Latina · Relatório para Wei Duan · José Edson, 17 dez 2026", "FX APIs for Latin America · Prepared for Wei Duan by José Edson, 17 Dec 2026", "拉美外汇 API · José Edson 为 Wei Duan 编写 · 2026 年 12 月 17 日") : undefined}
        listen="p-fxintel"
        right={<UpdateAll specs={Object.values(FX_SPECS)} />}
      />
      {mod === "summary" && <div className="fx-ranks">
        <div><small>BRL → USDT</small>{T("Encaixe", "Fit", "匹配度")} / 100 · {ctx.preset === "custom" ? T("Personalizado", "Custom", "自定义") : TA(PRE[ctx.preset].n)}</div>
        {R.slice(0, 3).map(({ r, v }) => <button key={r.id} type="button" onClick={() => ctx.open({ k: "p", id: r.id })}>
          <Logo id={r.id} size={26} /><span>{r.n}<i><b style={{ width: v + "%" }} /></i></span><strong>{v}</strong>
        </button>)}
      </div>}
      <SectionNav key={mod} mod={mod} />
      {mod === "summary" && <Summary />}
      {mod === "charts" && <Charts />}
      {mod === "countries" && <Countries />}
      {mod === "providers" && <Providers />}
      {mod === "compare" && <Compare />}
      {mod === "flow" && <FlowMod />}
      {mod === "rules" && <Rules />}
      {mod === "questions" && <Questions />}
      {mod === "bench" && <Bench />}
      {mod === "intel" && <LiveIntel all={[...ctx.provs, ...ctx.stack]} />}
      {mod === "feedback" && <WeiFeedback />}
      {mod === "codes" && <Codes />}
      {mod === "sources" && <Sources />}
      <footer className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-4">
        {[-1, 1].map(step => {
          const item = FXI_MODS[FXI_MODS.indexOf(current) + step];
          return item ? <button type="button" key={step} onClick={() => go({ page: "fxintel", tab: item[0] })}
            className={cn("py-2 text-[14px] font-semibold hover:underline", step < 0 ? "text-left" : "text-right")}>
            <span className="block text-[12px] font-normal text-ink3">{step < 0 ? T("← Anterior", "← Previous", "← 上一节") : T("Próxima →", "Next →", "下一节 →")}</span>
            {TA(item[1])}
          </button> : <span key={step} />;
        })}
      </footer>
      <ProviderDialog dlg={dlg} />
    </FxCtx.Provider>
  );
}
const ModHead = ({ title, note, spec, tr }: { title: string; note?: React.ReactNode; spec?: UpdSpec; tr?: { data: unknown; skip?: (s: string[]) => boolean } }) => (
  <>
    <SecHead title={title} note={note} className="mt-0" listen={"fx-" + subOf("fxintel")} />
    {spec && <UpdateBar spec={spec} tr={tr} className="mb-5" />}
  </>
);

// ----- 01 Summary -----
function Summary() {
  const fx = useFx();
  const RB = rankBy(fx.scores, PRE.balanced.w), RL = rankBy(fx.scores, PRE.latam.w), R = rankBy(fx.scores, fx.w);
  const best = (r: typeof RB, lens: string, tone: string) => (
    <Panel className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: tone }} />
      <div className="text-[12.5px] font-medium text-ink3">{lens}</div>
      <div className="mt-2 flex items-center gap-3"><Logo id={r[0].r.id} size={44} /><div className="min-w-0"><b className="block text-[20px] font-bold leading-tight">{r[0].r.n}</b><span className="text-[13px] text-ink2">{fx.byId(r[0].r.id)?.tl}</span></div><span className="ml-auto text-[34px] font-extrabold tabular-nums" style={{ color: colOf(r[0].v) }}>{r[0].v}</span></div>
      <p className="mt-3 text-[13px] text-ink2">{T("Segundo lugar: ", "Runner-up: ", "第二名：")}<b className="text-ink">{r[1].r.n}</b> ({r[1].v}) · {T("terceiro: ", "third: ", "第三名：")}{r[2].r.n} ({r[2].v})</p>
    </Panel>
  );
  return (
    <>
      <ModHead title={T("Quem encaixa melhor, sob duas lentes", "Who fits best, under two lenses", "两种视角下的最佳匹配")} note={T("Lente Brasil = pesos equilibrados; lente América Latina = mais peso nas moedas da região. Toque em um nome para o perfil.", "Brazil lens = balanced weights; LatAm lens = more weight on the region’s currencies. Tap a name for the profile.", "巴西视角 = 均衡权重；拉美视角 = 更重视区域币种。点击名称查看详情。")} spec={FX_SPECS.scores} />
      <div className="grid gap-4 md:grid-cols-2">{best(RB, T("Melhor para a NexaPay no Brasil", "Best for NexaPay Brazil", "NexaPay 巴西最佳"), "var(--brand)")}{best(RL, T("Melhor para a NexaPay na América Latina", "Best for NexaPay LatAm", "NexaPay 拉美最佳"), "var(--s7)")}</div>
      <SecHead title={T("Ajuste os pesos e veja o ranking mudar", "Set the weights and watch the ranking move", "调整权重，查看排名变化")} note={T("Cada critério vai de 1 a 5 por provedor; a nota é a média ponderada em escala de 100.", "Each criterion is rated 1 to 5 per provider; the score is the weighted average scaled to 100.", "每项标准按 1–5 打分；总分为加权平均并换算为百分制。")} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <Panel>
          <Seg size="sm" value={fx.preset} onChange={(p) => p !== "custom" && fx.setW({ ...PRE[p].w }, p)} options={[...(Object.keys(PRE) as PreK[]).map((k) => [k, TA(PRE[k].n)] as [PreK, string]), ...(fx.preset === "custom" ? [["custom", T("Personalizado", "Custom", "自定义")] as ["custom", string]] : [])]} />
          <div className="mt-4 space-y-3.5">{K.map((c) => {
            const tot = K.reduce((a, x) => a + fx.w[x.k], 0) || 1;
            return (
              <label key={c.k} className="block">
                <span className="flex items-baseline justify-between gap-2 text-[13px]"><b className="font-semibold" data-tt={TA(c.n) + "|" + TA(c.d)}>{TA(c.n)}</b><span className="tabular-nums text-ink3">{Math.round(fx.w[c.k] / tot * 100)}%</span></span>
                <input type="range" min={0} max={50} step={5} value={fx.w[c.k]} onChange={(e) => fx.setW({ ...fx.w, [c.k]: +e.target.value }, "custom")} className="mt-1 w-full accent-[var(--brand)]" aria-label={TA(c.n)} />
              </label>);
          })}</div>
        </Panel>
        <Panel pad={false}>
          <ol className="divide-y divide-line">{R.map(({ r, v }, i) => (
            <li key={r.id}>
              <button type="button" onClick={() => fx.open({ k: "p", id: r.id })} className="grid w-full grid-cols-[22px_auto_minmax(0,1fr)_minmax(80px,30%)_40px] items-center gap-3 px-4 py-3 text-left hover:bg-sunk/60">
                <span className="text-[13px] font-bold tabular-nums text-ink3">{i + 1}</span>
                <Logo id={r.id} />
                <span className="min-w-0"><b className="block truncate text-[14px]">{r.n}</b><span className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink3"><span className="truncate">{fx.byId(r.id)?.tl}</span>{r.id === RB[0].r.id && <Chip tone="ok" icon={false}>{T("Melhor · BR", "Best · BR", "最佳 · 巴西")}</Chip>}{r.id === RL[0].r.id && <Chip tone="info" icon={false}>{T("Melhor · LatAm", "Best · LatAm", "最佳 · 拉美")}</Chip>}<Stamps id={r.id} /></span></span>
                <Bar v={v} color={colOf(v)} />
                <b className="text-right text-[17px] tabular-nums" style={{ color: colOf(v) }}>{v}</b>
              </button>
            </li>))}</ol>
        </Panel>
      </div>
    </>
  );
}

// ----- 02 Charts -----
const TK = [1e3, 2.5e3, 5e3, 1e4, 2.5e4, 5e4, 1e5, 2.5e5, 5e5, 1e6];
const LO = 0.03, HI = 5, X = (v: number) => Math.max(0, Math.min(100, Math.log(v / LO) / Math.log(HI / LO) * 100));
function payAt(r: PayRow, t: number): { lo: number; hi?: number; under?: boolean; est?: boolean } | null {
  if (r.flatUsd != null) return r.below && t >= r.below ? null : { lo: (r.flatUsd / t) * 100 };
  const a = (r.a ?? 0) + (r.plusUsd ? (r.plusUsd / t) * 100 : 0);
  return r.under ? { lo: r.a ?? 0, hi: r.b, under: true } : { lo: a, hi: r.b, est: r.est };
}
const f2 = (x: number) => (x < 1 ? num(x, Math.round(x * 100) % 10 ? 2 : 1) : num(x, 1));
const RAL: Record<string, L3> = { Great: ["Ótimo", "Great", "优秀"], Good: ["Bom", "Good", "良好"], Fair: ["Regular", "Fair", "一般"], "Not recommended": ["Não recomendado", "Not recommended", "不推荐"] };
function Charts() {
  const fx = useFx();
  const ch = useTr(FX_SPECS.charts.id, useData(FX_SPECS.charts.id, FX_BASE.charts), skipCharts);
  const [ti, setTi] = React.useState(6), [mi, setMi] = React.useState(5);
  const t = TK[ti];
  const RB = rankBy(fx.scores, PRE.balanced.w), FL = Object.fromEntries(rankBy(fx.scores, PRE.latam.w).map((x) => [x.r.id, x.v]));
  const nm = (id: string) => fx.byId(id)?.n || id;
  const cov = (id: string) => Math.round([...(ch.av[id] || "").slice(0, 6)].reduce((a, c) => a + (c === "y" ? 1 : c === "p" ? 0.5 : 0), 0) / 6 * 100);
  const trust = (id: string) => { const tr = ch.trust[id]; if (!tr) return 0; const r = ch.ra[id] ? ch.ra[id].s * 10 : 50, yr = tr.y ? Math.min((2026 - tr.y) / 15, 1) * 100 : 50; return Math.round(0.4 * r + 0.3 * tr.reg + 0.15 * tr.tr + 0.15 * yr); };
  const Row = ({ id, children, tag }: { id: string; children: React.ReactNode; tag?: string }) => (
    <div className="grid grid-cols-[minmax(120px,34%)_minmax(0,1fr)] items-center gap-3 text-[13px]"><span className="flex min-w-0 items-center gap-2"><Logo id={id} size={22} /><span className="min-w-0 leading-tight"><b className="block truncate font-medium">{nm(id)}</b>{tag && <span className="block text-[11.5px] leading-snug text-ink3">{tag}</span>}</span></span>{children}</div>
  );
  const ra = Object.entries(ch.ra).sort((a, b) => b[1].s - a[1].s), trs = fx.scores.map((s) => ({ id: s.id, v: trust(s.id) })).sort((a, b) => b.v - a.v);
  const vol = [...ch.volume].sort((a, b) => b.usdB - a.usdB), vmax = vol[0]?.usdB || 1;
  const MV = [5e3, 1e4, 5e4, 1e5, 2.5e5, 1e6, 2.5e6, 5e6, 1e7, 2.5e7, 5e7], mv = MV[mi];
  const tier = ch.tiers.reduce((m, x) => (mv > x.over ? x : m), ch.tiers[0]);
  return (
    <>
      <ModHead title={T("Gráficos: encaixe, moedas, custo, reputação, confiança e escala", "Charts: fit, currencies, cost, reputation, trust and scale", "图表：匹配度、币种、成本、口碑、可信度与规模")} spec={FX_SPECS.charts} tr={{ data: FX_BASE.charts, skip: skipCharts }} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <h3 className="text-[15px] font-bold">{T("Encaixe sob a lente Brasil e a lente América Latina", "Fit under the Brazil lens and the LatAm lens", "巴西视角与拉美视角下的匹配度")}</h3>
          <div className="mb-3 mt-1 flex gap-4 text-[12px] text-ink2"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[var(--brand)]" />{T("Brasil", "Brazil", "巴西")}</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[var(--s7)]" />{T("América Latina", "LatAm", "拉美")}</span></div>
          <div className="space-y-3">{RB.map(({ r, v }) => (
            <Row key={r.id} id={r.id}><div className="space-y-1" data-tt={r.n + "|" + T("Brasil ", "Brazil ", "巴西 ") + v + " · " + T("América Latina ", "LatAm ", "拉美 ") + FL[r.id]}>
              <div className="flex items-center gap-2"><Bar v={v} color="var(--brand)" h={7} /><span className="w-7 text-right text-[12px] font-semibold tabular-nums">{v}</span></div>
              <div className="flex items-center gap-2"><Bar v={FL[r.id]} color="var(--s7)" h={7} /><span className="w-7 text-right text-[12px] font-semibold tabular-nums">{FL[r.id]}</span></div>
            </div></Row>))}</div>
        </Panel>
        <Panel>
          <h3 className="text-[15px] font-bold">{T("Moedas e API disponíveis hoje", "Currencies and API available today", "目前支持的币种与 API")}</h3>
          <div className="scroll-x mt-3"><table className="w-full min-w-[520px] text-[12.5px]"><thead><tr className="text-ink3"><th className="pb-2 text-left font-medium">{T("Provedor", "Provider", "服务商")}</th>{AVC.map((c) => <th key={c} className="pb-2 text-center font-medium">{c}</th>)}<th className="pb-2 text-right font-medium">LatAm</th></tr></thead>
            <tbody>{RB.map(({ r }) => (<tr key={r.id} className="border-t border-line"><td className="py-1.5"><span className="flex items-center gap-1.5"><Logo id={r.id} size={20} /><span className="truncate">{r.n}</span></span></td>{[...(ch.av[r.id] || "uuuuuuuuu")].map((s, i) => <td key={i} className="text-center"><Dot s={s} /></td>)}<td className="text-right font-semibold tabular-nums">{cov(r.id)}%</td></tr>))}</tbody></table></div>
          <div className="mt-3 flex flex-wrap gap-3 text-[12px] text-ink2">{(["y", "p", "u", "n"] as const).map((k) => <span key={k} className="flex items-center gap-1.5"><Dot s={k} />{TA(AVN[k])}</span>)}</div>
        </Panel>
        <Panel className="xl:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-[15px] font-bold">{T("Quanto custa um pagamento", "What one payment costs", "一笔付款的成本")}</h3><p className="text-[12.5px] text-ink2">{T("Escala logarítmica. Linha vermelha: 1,5%, receita média de provedores B2B na América Latina (OpenFX, T3 2026).", "Log scale. Red line: 1.5%, average LatAm B2B provider revenue (OpenFX, Q3 2026).", "对数刻度。红线：1.5%，拉美 B2B 服务商平均收入（OpenFX，2026 年第三季度）。")}</p></div>
            <label className="flex items-center gap-2 text-[13px]">{T("Pagamento de", "Payment of", "付款金额")} <b className="tabular-nums">{usdK(t)}</b><input type="range" min={0} max={TK.length - 1} value={ti} onChange={(e) => setTi(+e.target.value)} className="w-40 accent-[var(--brand)]" aria-label="ticket" /></label></div>
          {ch.pay.map((g, gi) => (
            <div key={gi} className="mt-4"><div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink3">{TA(g.g)}</div>
              <div className="space-y-2.5">{g.r.map((r, i) => { const v = payAt(r, t); const L = v ? X(v.lo) : 0, Rr = v && v.hi ? X(v.hi) : L;
                const pct = !v ? "" : v.under ? T("abaixo de ", "under ", "低于 ") + f2(v.hi!) + "%" : v.hi ? f2(v.lo) + "–" + f2(v.hi) + "%" : (v.est ? "≈" : "") + f2(v.lo) + "%";
                const amt = !v ? "" : v.under ? T("abaixo de ", "under ", "低于 ") + usd(t * v.hi! / 100) : v.hi ? usd(t * v.lo / 100) + "–" + usd(t * v.hi / 100) : usd(t * v.lo / 100);
                return (
                  <div key={i} className="grid grid-cols-[minmax(150px,34%)_minmax(0,1fr)] items-center gap-3 text-[13px]">
                    <span className="flex min-w-0 items-center gap-2">{r.lg ? <Logo id={r.lg} size={22} /> : <Logo id="nexapay" size={22} />}<span className="min-w-0 leading-tight"><b className="block truncate font-medium">{r.n}</b><span className="block text-[11.5px] leading-snug text-ink3">{r.d}</span></span></span>
                    {v ? <div data-tt={r.n + "|" + pct + " · " + amt + (v.est ? "|" + T("Não é preço: receita ÷ volume", "Not a price: revenue ÷ volume", "非报价：收入 ÷ 交易量") : "")}><div className="relative h-4 rounded bg-sunk">
                      {gi === 1 && <i className="absolute inset-y-0 border-l-2 border-dashed border-hot-fill" style={{ left: X(ch.refPct) + "%" }} />}
                      {v.hi ? <span className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full" style={{ left: L + "%", width: Math.max(1, Rr - L) + "%", background: v.under ? "linear-gradient(90deg,transparent,var(--s1))" : "var(--s1)" }} />
                        : <span className={cn("absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full", v.est ? "border-2 border-ink3 bg-panel" : "bg-[var(--s1)]")} style={{ left: L + "%" }} />}
                    </div><div className="mt-0.5 text-[11.5px] font-semibold tabular-nums text-ink2">{pct} · {amt}</div></div> : <span className="text-[12px] text-ink3">{T("Só cotação neste valor", "Quote only at this size", "此金额仅提供报价")}</span>}
                  </div>); })}</div>
            </div>))}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-3 text-[12px] text-ink3">{ch.noPrice.map(([id, s]) => <span key={id} className="flex items-center gap-1.5"><Logo id={id} size={18} />{s}</span>)}</div>
        </Panel>
        <Panel>
          <h3 className="text-[15px] font-bold">{T("Preço por volume mensal (tabela pública da Bitso, livros USDT)", "Price by monthly volume (Bitso public fees, USDT books)", "按月交易量的价格（Bitso 公开费率，USDT 交易对）")}</h3>
          <StepChart tiers={ch.tiers} mv={mv} rfq={ch.rfqPct} />
          <label className="mt-2 flex items-center gap-3 text-[13px]">{T("Volume mensal", "Monthly volume", "月交易量")} <b className="tabular-nums">{usdK(mv)}</b><input type="range" min={0} max={MV.length - 1} value={mi} onChange={(e) => setMi(+e.target.value)} className="flex-1 accent-[var(--brand)]" aria-label="volume" /></label>
          <p className="mt-2 text-[13px] text-ink2">{T(`Com ${usdK(mv)} por mês: taker ${num(tier.taker, 3)}%, maker ${num(tier.maker, 3)}%. Uma conversão de US$50.000 custaria cerca de ${usd(5e4 * tier.taker / 100)}.`, `At ${usdK(mv)} a month: taker ${tier.taker.toFixed(3)}%, maker ${tier.maker.toFixed(3)}%. A US$50,000 conversion would cost about ${usd(5e4 * tier.taker / 100)}.`, `月交易量 ${usdK(mv)} 时：吃单 ${num(tier.taker, 3)}%，挂单 ${num(tier.maker, 3)}%。一笔 5 万美元的换汇约需 ${usd(5e4 * tier.taker / 100)}。`)}</p>
        </Panel>
        <Panel>
          <h3 className="text-[15px] font-bold">{T("Reputação no Reclame Aqui", "Reputation on Reclame Aqui", "Reclame Aqui 口碑")}</h3>
          <div className="mt-3 space-y-2.5">{ra.map(([id, r]) => { const tone = r.l === "Great" || r.l === "Good" ? "var(--ok-fill)" : r.l === "Fair" ? "var(--warn-fill)" : "var(--hot-fill)";
            return <Row key={id} id={id} tag={TA(RAL[r.l] || [r.l, r.l, r.l])}><div className="flex items-center gap-2" data-tt={nm(id) + "|Reclame Aqui " + num(r.s, 1) + "/10 · " + TA(RAL[r.l] || [r.l, r.l, r.l]) + "|" + num(r.n) + T(" reclamações", " complaints", " 条投诉") + (r.sol ? " · " + r.sol + T("% resolvidas", "% solved", "% 已解决") : "") + (r.ag ? " · " + r.ag + T("% voltariam", "% would return", "% 愿再合作") : "")}><Bar v={r.s} max={10} color={tone} /><SafeLink href={r.u} className="w-9 text-right text-[12.5px] font-semibold tabular-nums">{num(r.s, 1)}</SafeLink></div></Row>; })}</div>
          <p className="mt-3 text-[12px] text-ink3">{T("Sem nota no Reclame Aqui para Conduit, OpenFX, Vita Wallet e OwlTing.", "No Reclame Aqui rating for Conduit, OpenFX, Vita Wallet or OwlTing.", "Conduit、OpenFX、Vita Wallet 和 OwlTing 在 Reclame Aqui 上无评分。")}</p>
        </Panel>
        <Panel>
          <h3 className="text-[15px] font-bold">{T("Índice de confiança", "Trust index", "可信度指数")}</h3>
          <p className="text-[12px] text-ink3">{T("40% clientes (Reclame Aqui) + 30% licença + 15% transparência financeira + 15% tempo de operação.", "40% customers (Reclame Aqui) + 30% licence + 15% financial transparency + 15% years operating.", "40% 客户口碑（Reclame Aqui）+ 30% 牌照 + 15% 财务透明度 + 15% 经营年限。")}</p>
          <div className="mt-3 space-y-2.5">{trs.map(({ id, v }) => { const tr = ch.trust[id]; return <Row key={id} id={id} tag={tr?.rn}><div className="flex items-center gap-2" data-tt={nm(id) + ": " + v + "/100|" + (tr ? tr.rn + "|" + tr.tn + "|" + T("Desde ", "Since ", "成立于 ") + (tr.y || "?") : "")}><Bar v={v} color={id === "genial" ? "var(--hot-fill)" : "var(--s3)"} /><span className="w-8 text-right text-[12.5px] font-semibold tabular-nums">{v}</span></div></Row>; })}</div>
        </Panel>
        <Panel>
          <h3 className="text-[15px] font-bold">{T("Escala: volume por ano, US$ bilhões", "Scale: yearly volume, US$ billions", "规模：年交易量（美元）")}</h3>
          <div className="mt-3 space-y-2.5">{vol.map((x) => <Row key={x.id} id={x.id} tag={x.note}><div className="flex items-center gap-2"><Bar v={x.usdB} max={vmax} color="var(--s1)" /><span className="w-[4.75rem] flex-none whitespace-nowrap text-right text-[12.5px] font-semibold tabular-nums">{usdB(x.usdB)}</span></div></Row>)}</div>
        </Panel>
      </div>
    </>
  );
}
function StepChart({ tiers, mv, rfq }: { tiers: { over: number; taker: number; maker: number }[]; mv: number; rfq: number }) {
  const W = 600, H = 230, ml = 44, mr = 12, mt = 12, mb = 28, pw = W - ml - mr, ph = H - mt - mb, x0 = 2, x1 = 8;
  const xs = (v: number) => ml + (Math.log10(Math.max(v, 100)) - x0) / (x1 - x0) * pw, ys = (v: number) => mt + ph - (v / 0.4) * ph;
  let d = ""; tiers.forEach((r, i) => { const a = xs(Math.max(r.over, 100)), b = xs(i < tiers.length - 1 ? tiers[i + 1].over : 1e8); d += (i ? "L" : "M") + a.toFixed(1) + "," + ys(r.taker).toFixed(1) + "L" + b.toFixed(1) + "," + ys(r.taker).toFixed(1); });
  const t = tiers.reduce((m, x) => (mv > x.over ? x : m), tiers[0]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label="Bitso fee by monthly volume">
      {[0, 0.1, 0.2, 0.3, 0.4].map((y) => <g key={y}><line x1={ml} x2={W - mr} y1={ys(y)} y2={ys(y)} stroke="var(--line)" /><text x={ml - 8} y={ys(y) + 4} textAnchor="end" fontSize="11" fill="var(--ink3)">{num(y, y ? 1 : 0)}%</text></g>)}
      {[[1e3, "1k"], [1e4, "10k"], [1e5, "100k"], [1e6, "1M"], [1e7, "10M"], [1e8, "100M"]].map(([x, l], i, a) => <text key={l as string} x={xs(x as number)} y={H - 8} textAnchor={i === a.length - 1 ? "end" : "middle"} fontSize="11" fill="var(--ink3)">{l}</text>)}
      <line x1={ml} x2={W - mr} y1={ys(rfq)} y2={ys(rfq)} stroke="var(--brand)" strokeDasharray="5 4" strokeWidth={1.5} /><text x={ml + 8} y={ys(rfq) + 16} fontSize="11" fill="var(--ink2)">{T("Bitso Business por cotação: abaixo de 0,10%", "Bitso Business RFQ: under 0.10%", "Bitso Business 询价：低于 0.10%")}</text>
      <path d={d} fill="none" stroke="var(--s1)" strokeWidth={2} />
      <line x1={xs(mv)} x2={xs(mv)} y1={mt} y2={mt + ph} stroke="var(--ink3)" strokeDasharray="3 3" /><circle cx={xs(mv)} cy={ys(t.taker)} r={6} fill="var(--s1)" stroke="var(--panel)" strokeWidth={2} />
    </svg>
  );
}

// ----- 03 Countries -----
function Countries() {
  const d = useData(FX_SPECS.countries.id, FX_BASE.countries);
  const codes = useData(FX_SPECS.codes.id, FX_BASE.codes);
  const curName = (c: string) => { const x = codes.cur.find((y) => y.code === c); return x ? TA(x.n) : c; };
  const tone: Record<string, string> = { "r-out": "var(--hot-fill)", "r-par": "var(--warn-fill)", "r-watch": "var(--info-fill)", "r-ok": "var(--ok-fill)" };
  const search = useFilter(T("País ou moeda", "Country or currency", "国家或货币"));
  const tiers = d.tiers.map(t => ({ ...t, c: t.c.filter(c => search.matches(c.cc, CN[c.cc] && TA(CN[c.cc]), c.cur, c.alt, curName(c.cur))) })).filter(t => t.c.length);
  return (
    <>
      <ModHead title={T("Venezuela, Bolívia e Cuba ficam fora da V1; a Argentina só via parceiro", "Venezuela, Bolivia and Cuba are closed for V1; Argentina works only through a partner", "委内瑞拉、玻利维亚和古巴不纳入 V1；阿根廷仅经合作方")} note={T("Quão difícil é mover o dinheiro de uma empresa para dentro e para fora de cada país hoje: controles cambiais, sanções e regras de stablecoin.", "How hard it is to move a business’s money into and out of each country today: currency controls, sanctions and how settled the stablecoin rules are.", "当前企业资金进出各国的难度：外汇管制、制裁以及稳定币规则的成熟度。")} spec={FX_SPECS.countries} />
      {search.field(tiers.reduce((n, t) => n + t.c.length, 0))}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{tiers.map((tr) => (
        <div key={tr.k}>
          <div className="mb-2 rounded-lg px-3 py-2" style={{ background: "color-mix(in srgb," + tone[tr.k] + " 14%, transparent)" }}><b className="block text-[14px]">{TA(tr.l)}</b><span className="text-[12px] text-ink2">{TA(tr.s)}</span></div>
          <div className="space-y-2.5">{tr.c.map((c) => (
            <Panel key={c.cc} className="!p-3.5">
              <div className="flex items-center gap-2"><Flag cc={c.cc} /><b className="text-[14px]">{CN[c.cc] ? TA(CN[c.cc]) : c.cc}</b><span className="ml-auto rounded bg-sunk px-1.5 text-[11.5px] font-semibold" data-tt={c.cur + " · " + curName(c.cur) + (c.alt ? "|" + c.alt + " · " + curName(c.alt) : "")}>{c.cur}{c.alt ? " · " + c.alt : ""}</span></div>
              <p className="mt-1.5 text-[12.5px] leading-snug text-ink2">{TA(c.t)}</p>
              <Srcs src={c.src} className="mt-1.5" />
            </Panel>))}</div>
        </div>))}</div>
    </>
  );
}

// ----- 04 Providers -----
function Providers() {
  const fx = useFx();
  const [f, setF] = React.useState<"all" | "rails" | "pay" | "bank">("all");
  const R = rankBy(fx.scores, fx.w);
  const search = useFilter(T("Provedor, pessoa ou país", "Provider, person or country", "服务商、人物或国家"));
  const list = R.map(({ r, v }) => ({ p: fx.provs.find((x) => x.id === r.id)!, v })).filter((x) => x.p && (f === "all" || x.p.t === f)
    && search.matches(x.p.n, x.p.hq, x.p.ppl, x.p.cc, x.p.cc.map(cc => CN[cc] && TA(CN[cc]))));
  return (
    <>
      <ModHead title={T("Nove provedores para a perna de câmbio, em ordem de encaixe", "Nine providers for the FX leg, in order of fit", "九家换汇环节服务商（按匹配度排序）")} note={T("Logos, métricas, tarifas publicadas, países, quem decide e o que conferir. Toque em um card para o perfil completo e em uma pessoa para o perfil dela.", "Logos, metrics, published fees, countries, who decides and what to check. Tap a card for the full profile and a person for theirs.", "标志、指标、公开费率、国家、决策人和待核实事项。点击卡片查看完整资料，点击人名查看其个人资料。")} spec={FX_SPECS.providers} tr={{ data: FX_BASE.providers, skip: skipProv }} />
      <UpdateBar spec={FX_SPECS.people} tr={{ data: FX_BASE.people }} className="-mt-3 mb-5" compact />
      <Seg size="sm" className="mb-4" value={f} onChange={setF} options={[["all", T("Todos", "All", "全部")], ["rails", T("Trilhos com stablecoin", "Stablecoin rails", "稳定币通道")], ["pay", T("Pagamentos", "Payments", "支付公司")], ["bank", T("Bancos", "Banks", "银行")]]} />
      {search.field(list.length)}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map(({ p, v }) => (
        <Panel key={p.id} className="flex flex-col">
          <button type="button" onClick={() => fx.open({ k: "p", id: p.id })} className="flex items-start gap-3 text-left">
            <Logo id={p.id} size={40} /><span className="min-w-0 flex-1"><b className="block text-[16px] leading-tight">{p.n}</b><span className="text-[12.5px] text-ink3">{p.tl} · {p.hq}</span></span><b className="text-[24px] tabular-nums" style={{ color: colOf(v) }}>{v}</b>
          </button>
          <div className="mt-2 flex flex-wrap gap-1.5"><Stamps id={p.id} /><Chip tone={p.go ? "ok" : ""} icon={false}>{p.next}</Chip></div>
          <div className="mt-3"><Flags cc={p.cc} more={p.more} /></div>
          <div className="mt-3 grid grid-cols-3 gap-2">{p.m.map(([a, b], i) => <div key={i} className="rounded-lg bg-sunk px-2 py-1.5"><b className="block text-[14px] tabular-nums">{a}</b><span className="block text-[11px] leading-tight text-ink3">{b}</span></div>)}</div>
          {p.riskS && <Msg tone="bad" className="mt-3 !text-[12.5px]">{p.riskS}</Msg>}
          <p className="mt-3 text-[12.5px] leading-snug text-ink2"><b className="text-ink">{T("Tarifas: ", "Fees: ", "费率：")}</b>{p.fee}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">{p.ppl.map(([n, r]) => <button key={n} type="button" onClick={() => fx.open({ k: "person", name: n, role: r, co: p.id })} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line2 bg-panel py-0.5 pl-0.5 pr-2.5 text-left text-[12px] hover:border-ink"><span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-[#0d1424] text-[10px] font-bold text-[#ffc414]">{initials(n)}</span><span className="min-w-0 truncate"><b className="font-semibold">{n}</b> · {r}</span></button>)}</div>
          <div className="mt-auto pt-3"><Btn sm v="ghost" onClick={() => fx.open({ k: "p", id: p.id })}>{T("Perfil completo", "Full profile", "完整资料")}<ArrowRight className="h-3.5 w-3.5" /></Btn></div>
        </Panel>))}</div>
    </>
  );
}
function ProviderDialog({ dlg }: { dlg: Dlg }) {
  const fx = useFx();
  const close = () => fx.open(null);
  const p = dlg?.k === "p" ? fx.byId(dlg.id) : undefined;
  const per = dlg?.k === "person" ? fx.people.find((x) => x.name === dlg.name) : undefined;
  const s = p ? fx.scores.find((x) => x.id === p.id) : undefined;
  return (
    <Dialog open={!!dlg} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92vh] max-w-[720px] overflow-y-auto border-line bg-panel">
        {p && <>
          <DialogHeader><DialogTitle className="flex items-center gap-3 text-[20px]"><Logo id={p.id} size={40} /><span>{p.n}<span className="block text-[13px] font-normal text-ink3">{p.tl} · {p.hq}</span></span></DialogTitle><DialogDescription className="sr-only">{p.n}</DialogDescription></DialogHeader>
          <div className="flex flex-wrap gap-1.5"><Stamps id={p.id} />{"next" in p && <Chip tone={(p as Provider).go ? "ok" : ""} icon={false}>{(p as Provider).next}</Chip>}</div>
          <Flags cc={p.cc} more={p.more} max={20} />
          <div className="grid grid-cols-3 gap-2">{p.m.map(([a, b], i) => <div key={i} className="rounded-lg bg-sunk px-2.5 py-2"><b className="block text-[15px] tabular-nums">{a}</b><span className="block text-[11.5px] leading-tight text-ink3">{b}</span></div>)}</div>
          {s && <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">{K.map((c) => <div key={c.k} className="text-[12.5px]" data-tt={TA(c.d)}><span className="text-ink3">{TA(c.n)}</span><div className="mt-0.5 flex gap-0.5">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={cn("h-1.5 flex-1 rounded-full", i <= s.s[c.k as CritK] ? "bg-[var(--brand)]" : "bg-line")} />)}</div></div>)}</div>}
          {"risk" in p && p.risk && <Msg tone="bad">{p.risk}</Msg>}
          <p className="text-[13.5px] leading-snug"><b>{T("Tarifas: ", "Fees: ", "费率：")}</b>{p.fee}</p>
          {"note" in p && p.note && <Msg tone="info">{p.note}</Msg>}
          {"fits" in p && <div className="grid gap-4 sm:grid-cols-2">
            <div><h4 className="mb-1.5 text-[13px] font-bold">{T("Por que encaixa", "Why it fits", "匹配原因")}</h4><ul className="space-y-1 text-[13px]">{(p as Provider).fits.map((x, i) => <li key={i} className="flex gap-1.5"><Check className="mt-0.5 h-3.5 w-3.5 flex-none text-ok" />{x}</li>)}</ul></div>
            <div><h4 className="mb-1.5 text-[13px] font-bold">{T("O que conferir", "What to check", "待核实")}</h4><ul className="space-y-1 text-[13px]">{(p as Provider).check.map((x, i) => <li key={i} className="flex gap-1.5"><Info className="mt-0.5 h-3.5 w-3.5 flex-none text-warn" />{x}</li>)}</ul></div>
          </div>}
          <div><h4 className="mb-1.5 text-[13px] font-bold">{T("Quem decide", "Who decides", "决策人")}</h4><div className="flex flex-wrap gap-1.5">{p.ppl.map(([n, r]) => <button key={n} type="button" onClick={() => fx.open({ k: "person", name: n, role: r, co: p.id })} className="inline-flex items-center gap-1.5 rounded-full border border-line2 py-0.5 pl-0.5 pr-2.5 text-[12.5px] hover:border-ink"><span className="grid h-6 w-6 place-items-center rounded-full bg-[#0d1424] text-[10px] font-bold text-[#ffc414]">{initials(n)}</span><b>{n}</b> · {r}</button>)}</div></div>
          <div><h4 className="mb-1.5 text-[13px] font-bold">{T("Perguntas a enviar", "Questions to send", "待发问题")}</h4><ol className="list-decimal space-y-1 pl-5 text-[13px]">{p.q.map((x, i) => <li key={i}>{x}</li>)}</ol></div>
          <div><h4 className="mb-1.5 text-[13px] font-bold">{T("Fontes", "Sources", "来源")}</h4><Srcs src={p.src} /></div>
        </>}
        {dlg?.k === "person" && <>
          <DialogHeader><DialogTitle className="flex items-center gap-3 text-[20px]"><span className="grid h-11 w-11 place-items-center rounded-full bg-[#0d1424] text-[15px] font-bold text-[#ffc414]">{initials(dlg.name)}</span><span>{dlg.name}<span className="block text-[13px] font-normal text-ink3">{dlg.role}{dlg.co ? " · " + (fx.byId(dlg.co)?.n || "") : ""}</span></span></DialogTitle><DialogDescription className="sr-only">{dlg.name}</DialogDescription></DialogHeader>
          {per ? <>
            <p className="text-[13.5px]"><b>{per.since}</b></p>
            <div><h4 className="mb-1.5 text-[13px] font-bold">{T("Trajetória", "Background", "履历")}</h4><ul className="list-disc space-y-1 pl-5 text-[13px]">{per.bg.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
            {per.says.length > 0 && <div><h4 className="mb-1.5 text-[13px] font-bold">{T("O que diz em público", "What they say in public", "公开言论")}</h4><ul className="list-disc space-y-1 pl-5 text-[13px]">{per.says.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
            <Msg tone="info"><b>{T("Por que importa: ", "Why it matters: ", "为何重要：")}</b>{per.why}</Msg>
            <div><h4 className="mb-1.5 text-[13px] font-bold">{T("Fontes", "Sources", "来源")}</h4><Srcs src={[...(per.li ? [["LinkedIn", per.li] as [string, string]] : []), ...per.src]} /></div>
          </> : <p className="flex items-center gap-2 text-[13.5px] text-ink2"><UserRound className="h-4 w-4" />{T("Sem perfil detalhado ainda.", "No detailed profile yet.", "暂无详细资料。")}</p>}
          {dlg.co && <Btn sm v="ghost" onClick={() => fx.open({ k: "p", id: dlg.co! })}><ArrowRight className="h-3.5 w-3.5 rotate-180" />{fx.byId(dlg.co)?.n}</Btn>}
        </>}
      </DialogContent>
    </Dialog>
  );
}

// ----- 05 Compare -----
function Compare() {
  const fx = useFx();
  const R = rankBy(fx.scores, fx.w), tot = K.reduce((a, c) => a + fx.w[c.k], 0) || 1;
  const bg = (v: number) => (v >= 5 ? "rgba(255,196,20,.9)" : v >= 4 ? "rgba(255,196,20,.55)" : v >= 3 ? "rgba(244,114,48,.45)" : v >= 2 ? "rgba(244,114,48,.2)" : "var(--sunk)");
  const leaders = R.filter(({ r }) => K.every((c) => r.s[c.k] >= 4));
  const strong = leaders.length === 1 && leaders[0];
  const [focus, setFocus] = React.useState(false);
  return (
    <>
      <ModHead title={strong ? T(`${strong.r.n} é o único com nota 4 ou 5 em todos os critérios`, `${strong.r.n} is the only provider rated 4 or 5 on every criterion`, `${strong.r.n} 是唯一在所有标准上都得 4 或 5 分的服务商`) : T("Notas por critério", "Ratings by criterion", "按标准评分")} note={T("Cada critério de 1 a 5 a partir de fontes públicas. O número sob cada título é o peso atual (mude em Resumo). Toque em uma linha para o perfil.", "Each criterion rated 1 to 5 from public sources. The figure under each heading is its current weight (change it in Summary). Tap a row for the profile.", "每项标准依据公开资料按 1–5 打分。标题下数字为当前权重（在“摘要”中调整）。点击行查看资料。")} spec={FX_SPECS.scores} />
      <Seg className="mb-4" value={focus ? "top" : "all"} onChange={v => setFocus(v === "top")}
        options={[["all", T("Todos", "All providers", "全部服务商")], ["top", T("Três primeiros", "Top three", "前三名")]]} />
      <Table minW={760}>
        <thead><tr><th>{T("Provedor", "Provider", "服务商")}</th>{K.map((c) => <th key={c.k} className="text-center" data-tt={TA(c.n) + "|" + TA(c.d)}>{TA(c.n)}<small className="block font-bold text-[var(--s4)]">{Math.round(fx.w[c.k] / tot * 100)}%</small></th>)}<th className="text-right">{T("Encaixe", "Fit", "匹配")}</th></tr></thead>
        <tbody>{(focus ? R.slice(0, 3) : R).map(({ r, v }) => (
          <tr key={r.id} className="click" tabIndex={0} onClick={() => fx.open({ k: "p", id: r.id })} onKeyDown={(e) => e.key === "Enter" && fx.open({ k: "p", id: r.id })}>
            <td><span className="flex items-center gap-2"><Logo id={r.id} size={22} /><b className="font-medium">{r.n}</b></span></td>
            {K.map((c) => <td key={c.k} className="text-center"><span className="inline-grid h-7 w-7 place-items-center rounded-md text-[13px] font-bold" style={{ background: bg(r.s[c.k]), color: r.s[c.k] >= 4 ? "#111" : "var(--ink)" }}>{r.s[c.k]}</span></td>)}
            <td className="text-right text-[16px] font-bold tabular-nums" style={{ color: colOf(v) }}>{v}</td>
          </tr>))}</tbody>
      </Table>
      <div className="mt-3 flex flex-wrap gap-4 text-[12px] text-ink2"><span>5 {T("forte", "strong", "强")}</span><span>3 {T("parcial", "partial", "部分")}</span><span>1 {T("fraco ou não público", "weak or not public", "弱或未公开")}</span></div>
    </>
  );
}

// ----- 06 Flow and partners -----
function FlowMod() {
  const fx = useFx();
  const R = rankBy(fx.scores, fx.w).slice(0, 3);
  const steps: { n: number; t: L3; who: React.ReactNode; tag: L3; d: L3; open?: boolean }[] = [
    { n: 1, t: ["Conta em BRL", "BRL account", "BRL 账户"], who: <Logo id="gowd" />, tag: ["Em operação · GOWD", "In place · GOWD", "已就位 · GOWD"], d: ["O lojista aporta por Pix em uma conta no próprio nome.", "The merchant tops up by Pix into an account in its own name.", "商户通过 Pix 充值到其同名账户。"] },
    { n: 2, t: ["BRL para USDT", "BRL to USDT", "BRL 换 USDT"], who: <span className="flex gap-1">{R.map(({ r }) => <Logo key={r.id} id={r.id} />)}</span>, tag: ["Em aberto · BS2 manual hoje", "Open · BS2 by hand today", "待定 · 目前由 BS2 人工处理"], d: ["Líderes agora: " + R.map((x) => x.r.n).join(", ") + ".", "Leaders now: " + R.map((x) => x.r.n).join(", ") + ".", "当前领先：" + R.map((x) => x.r.n).join("、") + "。"], open: true },
    { n: 3, t: ["Carteira USDT", "USDT wallet", "USDT 钱包"], who: <Logo id="nexapay" />, tag: ["Em operação · NexaPay Fintech LLC", "In place · NexaPay Fintech LLC", "已就位 · NexaPay Fintech LLC"], d: ["Um saldo por lojista no razão, conferido com o on-chain.", "One balance per merchant in the ledger, checked against the chain.", "账本中每个商户一个余额，与链上核对。"] },
    { n: 4, t: ["Repasse", "Payout", "付款"], who: <span className="flex items-center gap-1"><Logo id="owlting" /><span className="rounded-md bg-ok-soft px-1.5 py-1 text-[11px] font-bold text-ok">{T("Trilho China", "China rail", "中国通道")}</span></span>, tag: ["Em operação · OwlTing, trilho próprio", "In place · OwlTing, own rail", "已就位 · OwlTing、自有通道"], d: ["USD pela OwlTing; CNY pelo trilho da NexaPay ou pela OwlTing.", "USD through OwlTing; CNY through NexaPay’s rail or OwlTing.", "USD 经 OwlTing；CNY 经 NexaPay 自有通道或 OwlTing。"] },
  ];
  return (
    <>
      <ModHead title={T("Três das quatro pernas já têm parceiro", "Three of the four legs already have a partner", "四个环节中有三个已有合作方")} note={T("O modelo da Argentina com a Vita, aplicado ao Brasil: conta no nome do lojista, conversão para USDT, uma carteira com saldo por lojista e o repasse. A perna em aberto mostra os três líderes atuais.", "The Argentina model with Vita, applied to Brazil: an account in the merchant’s name, conversion to USDT, one wallet with a balance per merchant, then payout. The open leg shows the current top three.", "将阿根廷与 Vita 的模式用于巴西：商户同名账户、换成 USDT、每个商户一个钱包余额，然后付款。待定环节显示当前前三名。")} spec={FX_SPECS.stack} tr={{ data: FX_BASE.stack, skip: skipProv }} />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{steps.map((s) => (
        <Panel key={s.n} className={cn("relative", s.open && "border-[var(--brand)] ring-2 ring-brand-soft")}>
          <span className={cn("grid h-7 w-7 place-items-center rounded-full text-[13px] font-bold", s.open ? "bg-brand text-brand-ink" : "bg-sunk")}>{s.n}</span>
          <h3 className="mt-2 text-[16px] font-bold">{TA(s.t)}</h3><div className="mt-2">{s.who}</div>
          <Chip tone={s.open ? "warn" : "ok"} icon={false} className="mt-2 max-w-full whitespace-normal !rounded-xl leading-snug">{TA(s.tag)}</Chip>
          <p className="mt-2 text-[13px] text-ink2">{TA(s.d)}</p>
        </Panel>))}</div>
      <SecHead title={T("Parceiros em operação", "Partners in place", "已就位的合作方")} />
      <div className="grid gap-4 md:grid-cols-2">{fx.stack.map((p) => (
        <Panel key={p.id}>
          <button type="button" onClick={() => fx.open({ k: "p", id: p.id })} className="flex items-start gap-3 text-left"><Logo id={p.id} size={40} /><span><b className="block text-[16px]">{p.n}</b><span className="text-[12.5px] text-ink3">{p.tl} · {p.hq}</span></span><Chip tone="ok" icon={false} className="ml-auto">{T("Em operação", "In place", "已就位")}</Chip></button>
          <div className="mt-3"><Flags cc={p.cc} more={p.more} /></div>
          <div className="mt-3 grid grid-cols-3 gap-2">{p.m.map(([a, b], i) => <div key={i} className="rounded-lg bg-sunk px-2 py-1.5"><b className="block text-[14px]">{a}</b><span className="block text-[11px] leading-tight text-ink3">{b}</span></div>)}</div>
          <p className="mt-3 text-[12.5px] text-ink2"><b className="text-ink">{T("Tarifas: ", "Fees: ", "费率：")}</b>{p.fee}</p>
          <p className="mt-1.5 text-[12.5px] text-ink2">{p.note}</p>
        </Panel>))}</div>
    </>
  );
}

// ----- 07 Rules -----
function Rules() {
  const d = useData(FX_SPECS.rules.id, FX_BASE.rules);
  return (
    <>
      <ModHead title={T("Cinco pontos do Banco Central decidem qual rota é permitida", "Five Central Bank points decide which route is allowed", "央行的五个要点决定哪条通道可行")} note={T("A partir de resumos de escritórios e da imprensa. Confirme cada um com o jurídico antes de assinar.", "From law-firm and press summaries. Confirm each with counsel before signing.", "依据律所和媒体的摘要整理。签约前请逐条与律师确认。")} spec={FX_SPECS.rules} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{d.list.map((r) => (
        <Panel key={r.id} className="flex flex-col">
          <div className="flex items-baseline justify-between gap-2"><h3 className="text-[18px] font-extrabold">{r.code === "Custody" ? T("Custódia", "Custody", "托管") : r.code}</h3><Chip tone={r.id === "custody" ? "warn" : "info"} icon={false}>{TA(r.when)}</Chip></div>
          <p className="mt-2 text-[13.5px] leading-snug text-ink2">{TA(r.text)}</p>
          <p className="mt-2 text-[13.5px] font-semibold leading-snug"><span className="text-[var(--s2)]">{T("Então: ", "So: ", "因此：")}</span>{TA(r.so)}</p>
          <Srcs src={r.src} className="mt-auto pt-3" />
        </Panel>))}</div>
    </>
  );
}

// ----- 08 Questions -----
function Questions() {
  const fx = useFx();
  const R = rankBy(fx.scores, fx.w);
  const all = [...R.map(({ r }) => fx.provs.find((p) => p.id === r.id)!).filter(Boolean), ...fx.stack];
  const search = useFilter(T("Empresa ou pergunta", "Company or question", "公司或问题"));
  const visible = all.filter(p => search.matches(p.n, p.q));
  const text = () => visible.map((p) => p.n + "\n" + p.q.map((q, i) => (i + 1) + ". " + q).join("\n")).join("\n\n");
  return (
    <>
      <ModHead title={T("Envie estas perguntas antes de pedir preço", "Send these questions before asking anyone for a price", "询价前先发送这些问题")} note={T("Todo provedor de câmbio também precisa do volume mensal e do tíquete médio da NexaPay, senão responde com preço de tabela. Em ordem de encaixe.", "Every FX provider also needs NexaPay’s monthly volume and average ticket, or it will answer with list pricing. Ordered by current fit.", "每家换汇服务商还需要 NexaPay 的月交易量和平均单笔金额，否则只会给出标准价。按当前匹配度排序。")} spec={FX_SPECS.providers} tr={{ data: FX_BASE.providers, skip: skipProv }} />
      {visible.length > 0 && <div className="mb-3"><Btn sm onClick={() => copyText(text(), T("Perguntas copiadas.", "Questions copied.", "问题已复制。"))}><Copy className="h-3.5 w-3.5" />{visible.length === all.length ? T("Copiar todas", "Copy all", "全部复制") : T("Copiar empresas filtradas", "Copy filtered question sets", "复制筛选后的问题组")}</Btn></div>}
      {search.field(visible.length)}
      <div className="space-y-2">{visible.map((p, i) => (
        <details key={p.id} className="group rounded-xl border border-line bg-panel" open={i < 2}>
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3"><Logo id={p.id} /><span className="min-w-0 flex-1"><b className="block text-[14px]">{p.n}</b><span className="text-[12px] text-ink3">{p.tl}</span></span><span className="text-[12px] text-ink3">{p.q.length}</span></summary>
          <ol className="list-decimal space-y-1.5 px-4 pb-4 pl-12 text-[13.5px]">{p.q.map((q, j) => <li key={j}>{q}</li>)}</ol>
        </details>))}</div>
    </>
  );
}

// ----- 09 Backup benches -----
const SCOPE: Record<"bank" | "baas", Record<string, L3>> = {
  bank: { Q: ["cotação travada via API", "locked quote via API", "通过 API 锁定报价"], C: ["repasse em CNY para a China", "CNY payout to China", "向中国支付 CNY"], U: ["repasse em USD", "USD payout", "USD 付款"], A: ["conta em USD no nome do cliente", "USD account in client’s name", "客户名下的 USD 账户"], D: ["checagem de documentos comerciais", "trade-document checks", "贸易单据审核"] },
  baas: { A: ["contas para clientes", "accounts for clients", "客户账户"], P: ["API de Pix entrada e saída", "Pix in/out API", "Pix 收付 API"], W: ["webhooks", "webhooks", "Webhook 通知"], K: ["KYB", "KYB", "企业尽调（KYB）"], R: ["conciliação", "reconciliation", "对账"], S: ["sandbox", "sandbox", "沙盒"] },
};
function Bench() {
  const d = useTr(FX_SPECS.bench.id, useData(FX_SPECS.bench.id, FX_BASE.bench), skipBench);
  const tbl = (rows: BenchRow[], h3: L3, scope?: "bank" | "baas") => (
    <Table minW={860}>
      <thead><tr><th>#</th><th>{T("Empresa", "Company", "公司")}</th><th>{TA(h3)}</th>{scope && <th>{T("Escopo", "Scope", "范围")}</th>}<th>{T("Sinal de preço", "Pricing signal", "价格信号")}</th><th>{T("Notas", "Notes", "备注")}</th><th className="text-right">{T("Nota", "Score", "评分")}</th></tr></thead>
      <tbody>{rows.map((r, i) => (
        <tr key={r.n}><td className="tabular-nums text-ink3">{i + 1}</td><td><SafeLink href={r.u} className="font-semibold underline-offset-2 hover:underline">{r.n}</SafeLink><small className="block text-ink3">{r.m}</small></td><td className="text-[12.5px]">{r.lic}</td>
          {scope && <td><span className="flex flex-wrap gap-1">{(r.sc || []).map(([k, st, note], j) => <span key={j} className={cn("rounded px-1.5 text-[11.5px] font-semibold", st === "y" ? "bg-ok-soft text-ok" : st === "p" ? "bg-warn-soft text-warn" : "bg-sunk text-ink3")} data-tt={k + " · " + TA(SCOPE[scope][k] || [k, k, k]) + "|" + (st === "y" ? T("confirmado", "confirmed", "已确认") : st === "p" ? T("parcial", "partial", "部分") : T("não público", "not public", "未公开")) + (note ? "|" + note : "")}>{k}{st === "y" ? " ✓" : st === "p" ? " ~" : " ?"}</span>)}</span></td>}
          <td className="text-[12.5px]">{r.pr}</td><td className="max-w-[320px] text-[12.5px] text-ink2">{r.no}</td><td className="text-right font-bold tabular-nums">{r.s}</td></tr>))}</tbody>
    </Table>
  );
  const legend = (k: "bank" | "baas") => <p className="mt-2 text-[12px] text-ink3">{Object.entries(SCOPE[k]).map(([c, l]) => c + " " + TA(l)).join(" · ")} · ✓ {T("confirmado", "confirmed", "已确认")} · ~ {T("parcial", "partial", "部分")} · ? {T("não público", "not public", "未公开")}</p>;
  return (
    <>
      <ModHead title={T("Bancos de reserva da triagem de 9 de dezembro", "Backup benches from the 9 December screen", "12 月 9 日筛选的备选名单")} note={T("Mantidos para referência: rotas de câmbio bancárias que entregam USD ou CNY por contrato, o banco de BaaS por trás da GOWD e as software houses para o razão e os conectores. Notas de 9 dez 2026, provisórias.", "Kept for reference: bank FX routes that deliver USD or CNY by contract, the BaaS bench behind GOWD, and the software houses for the ledger and connectors. Scores from 9 Dec 2026, provisional.", "留作参考：按合同交付 USD 或 CNY 的银行换汇通道、GOWD 之外的 BaaS 备选，以及负责账本和接口的软件公司。评分为 2026 年 12 月 9 日的初步结果。")} spec={FX_SPECS.bench} tr={{ data: FX_BASE.bench, skip: skipBench }} />
      <h3 className="mb-2 text-[15px] font-bold">{T("Rota de câmbio bancária", "Bank FX route", "银行换汇通道")} <span className="font-normal text-ink3">· {T("para tíquetes acima de US$100.000 ou rota fiat de reserva", "for tickets above US$100,000 or a fiat fallback", "用于 10 万美元以上的单笔或法币备选")}</span></h3>
      {tbl(d.bank, ["Licença (BCB)", "Licence (BCB)", "牌照（巴西央行）"], "bank")}{legend("bank")}
      <h3 className="mb-2 mt-8 text-[15px] font-bold">{T("Banco de BaaS", "BaaS bench", "BaaS 备选")} <span className="font-normal text-ink3">· {T("se a GOWD precisar de uma segunda fonte", "if GOWD ever needs a second source", "如 GOWD 需要第二来源")}</span></h3>
      {tbl(d.baas, ["Licença (BCB)", "Licence (BCB)", "牌照（巴西央行）"], "baas")}{legend("baas")}
      <h3 className="mb-2 mt-8 text-[15px] font-bold">{T("Software houses", "Software houses", "软件公司")} <span className="font-normal text-ink3">· {T("razão e quatro conectores", "ledger plus four connectors", "账本及四个接口")}</span></h3>
      {tbl(d.dev, ["Evidência em fintech", "Fintech evidence", "金融科技经验"])}
    </>
  );
}

// ----- 12 Codes and symbols -----
const SYMV: Record<string, React.ReactNode> = {
  best: <Chip tone="ok" icon={false}>Best · BR + LatAm</Chip>, runner: <Chip tone="info" icon={false}>Runner-up</Chip>, stamp: <span className="inline-flex items-center gap-1 rounded-full border border-[var(--s2)] px-2 text-[11px] font-bold uppercase text-[var(--s2)]"><Star className="h-3 w-3" />{ME}</span>,
  risk: <span className="inline-flex items-center gap-1 rounded-full bg-hot-soft px-2 text-[11px] font-bold uppercase text-hot"><AlertTriangle className="h-3 w-3" />Licence at risk</span>,
  "dot-y": <Dot s="y" />, "dot-p": <Dot s="p" />, "dot-u": <Dot s="u" />, "dot-n": <Dot s="n" />, tiers: <span className="font-bold">✓ ● ▲ ✕</span>, ra: <Chip tone="ok" icon={false}>● Good</Chip>,
  est: <span className="inline-block h-3.5 w-3.5 rounded-full border-2 border-ink3" />, ref: <span className="inline-block w-5 border-t-2 border-dashed border-hot-fill" />, fit: <b className="text-[var(--brand)]">92</b>, money: <b>R$ · US$</b>, kmb: <b>k · M · B</b>, approx: <b>≈ · &lt;</b>,
};
function Codes() {
  const d = useData(FX_SPECS.codes.id, FX_BASE.codes);
  const search = useFilter(T("Código, sigla ou definição", "Code, abbreviation or definition", "代码、缩写或释义"));
  const cur = d.cur.filter(c => search.matches(c.code, TA(c.n), TA(c.w)));
  const abbr = d.abbr.filter(a => search.matches(a.k, TA(a.d)));
  const sym = d.sym.filter(a => search.matches(a.k, TA(a.d)));
  return (
    <>
      <ModHead title={T("Códigos e símbolos usados neste relatório", "Codes and symbols used in this report", "本报告使用的代码与符号")} note={T("Cada código de moeda, sigla e marca da página, em palavras simples. Os códigos de moeda são os ISO 4217 que os bancos usam.", "Every currency code, abbreviation and mark on this page, in plain words. Currency codes are the three-letter ISO 4217 codes banks use.", "用通俗语言解释本页的每个货币代码、缩写和标记。货币代码为银行使用的 ISO 4217 三字母代码。")} spec={FX_SPECS.codes} />
      {search.field(cur.length + abbr.length + sym.length)}
      <div className="grid gap-5 lg:grid-cols-3">
        {cur.length > 0 && <Panel><h3 className="mb-3 text-[15px] font-bold">{T("Moedas e tokens", "Currencies and coins", "货币与代币")}</h3><dl className="space-y-2">{cur.map((c) => <div key={c.code} className="grid grid-cols-[86px_minmax(0,1fr)] gap-2 text-[13px]"><dt className="flex items-center gap-1.5 font-bold">{c.f && <Flag cc={c.f} />}{c.code}</dt><dd><b className="font-medium">{TA(c.n)}</b><span className="block text-[12px] text-ink3">{TA(c.w)}</span></dd></div>)}</dl></Panel>}
        {abbr.length > 0 && <Panel><h3 className="mb-3 text-[15px] font-bold">{T("Siglas", "Abbreviations", "缩写")}</h3><dl className="space-y-2">{abbr.map((a) => <div key={a.k} className="grid grid-cols-[96px_minmax(0,1fr)] gap-2 text-[13px]"><dt className="font-bold">{a.k}</dt><dd className="text-ink2">{TA(a.d)}</dd></div>)}</dl></Panel>}
        {sym.length > 0 && <Panel><h3 className="mb-3 text-[15px] font-bold">{T("Marcas e cores", "Marks and colours", "标记与颜色")}</h3><dl className="space-y-2.5">{sym.map((s) => <div key={s.k} className="grid grid-cols-[128px_minmax(0,1fr)] items-center gap-2 text-[13px]"><dt>{SYMV[s.k] || s.k}</dt><dd className="text-ink2">{TA(s.d)}</dd></div>)}</dl></Panel>}
      </div>
    </>
  );
}

// ----- 13 Sources and method -----
function Sources() {
  const fx = useFx();
  const ch = useData(FX_SPECS.charts.id, FX_BASE.charts), rules = useData(FX_SPECS.rules.id, FX_BASE.rules), cr = useData(FX_SPECS.countries.id, FX_BASE.countries);
  const groups: [string, [string, string][]][] = [
    ...[...fx.provs, ...fx.stack].map((p) => [p.n, p.src] as [string, [string, string][]]),
    [T("Regras", "Rules", "规则"), rules.list.flatMap((r) => r.src)],
    [T("Gráficos", "Charts", "图表"), [...Object.entries(ch.ra).map(([id, r]) => ["Reclame Aqui, " + (fx.byId(id)?.n || id), r.u] as [string, string]), ["Bitso fee schedule", "https://bitso.com/fees"], ["Ebury on Trustpilot", "https://ie.trustpilot.com/review/ebury.com"]]],
    [T("Risco por país", "Country risk", "国家风险"), cr.tiers.flatMap((t) => t.c.flatMap((c) => c.src))],
    [T("Pessoas", "People", "人物"), fx.people.flatMap((p) => p.src)],
  ];
  const search = useFilter(T("Empresa, fonte ou domínio", "Company, source or domain", "公司、来源或域名"));
  const results = groups.map(([name, links]) => ({
    name, links: links.filter(([title, url], i) => search.matches(name, title, url) && links.findIndex(x => x[1] === url) === i),
  })).filter(g => g.links.length);
  return (
    <>
      <ModHead title={T("Como a nota funciona e de onde vem cada número", "How the score works, and where every figure comes from", "评分方法与各项数据来源")} note={T("Cada provedor recebe de 1 a 5 por critério a partir de fontes públicas lidas em 17 dez 2026. A nota de encaixe é a média ponderada em escala de 100. As notas são um julgamento para o fluxo da NexaPay, não uma cotação; confirme cada licença, com o CNPJ, na consulta pública do Banco Central.", "Each provider is rated 1 to 5 per criterion from public sources read on 17 Dec 2026. The fit score is the weighted average scaled to 100. Ratings are a judgement for NexaPay’s flow, not a provider quote; confirm every licence, with its CNPJ, on the Central Bank’s public lookup.", "每家服务商依据 2026 年 12 月 17 日查阅的公开资料，按每项标准 1–5 打分。匹配分为加权平均换算的百分制。评分是针对 NexaPay 流程的判断，并非服务商报价；请在央行公开查询中凭 CNPJ 核实每张牌照。")} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{K.map((c) => <Panel key={c.k} className="!p-4"><b className="text-[14px]">{TA(c.n)}</b><p className="mt-1 text-[13px] text-ink2">{TA(c.d)}</p></Panel>)}</div>
      <Panel className="mt-4"><code className="text-[13px]">fit = Σ(weight × rating) ÷ Σ(weight) ÷ 5 × 100</code><p className="mt-1.5 text-[12.5px] text-ink2">{T("Atualizações do Claude ficam neste navegador até serem publicadas; cada mudança guarda a fonte e a data.", "Claude updates stay in this browser until published; every change keeps its source and date.", "Claude 的更新在发布前仅保存在本浏览器；每处修改都记录来源和日期。")}</p></Panel>
      <SecHead title={T("Todas as fontes", "All sources", "全部来源")} />
      {search.field(results.reduce((n, g) => n + g.links.length, 0))}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{results.map(({ name, links }) => <Panel key={name} className="!p-4"><h3 className="mb-2 text-[14px] font-bold">{name}</h3><Srcs src={links} /></Panel>)}</div>
      {getLang() !== "en" && <p className="mt-4 text-[12px] text-ink3">{T("Os títulos das fontes ficam no idioma original.", "Source titles stay in their original language.", "来源标题保留原文。")}</p>}
    </>
  );
}
