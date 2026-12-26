/**
 * "Partners and channels": the organizations from NexaPay Commander's Phase 5 (20 Dec 2026) and its second round
 * (21 Dec 2026), third round (23 Dec 2026) and fourth round (25 Dec 2026), shown on the client radar page under the verified leads. Tradings, freight forwarders, customs brokers,
 * software, marketplaces, chambers and FX/payment companies; competitors are marked so. Every fact keeps its source link;
 * priority and model are the research's hypotheses. Nobody was contacted.
 */
import React from "react";
import { ChevronDown, Globe, RotateCcw, Search, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { T } from "@/lib/i18n";
import { PARTNERS, PARTNERS_META, PTYPES, type Partner } from "@/lib/partners";
import { Btn, Chip, Input, Msg, Pills, SafeLink, SecHead, Select } from "./ui";

const typeOf = (k: string) => PTYPES.find((t) => t.k === k);
const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Inline Markdown from the research documents: [text](url) links and **bold**. */
function Md({ s }: { s: string }) {
  const out: React.ReactNode[] = [];
  const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    if (m[2]) out.push(<SafeLink key={i++} href={m[2]} className="font-medium text-s7 underline decoration-[color:var(--line2)] underline-offset-2 hover:decoration-current">{m[1]}</SafeLink>);
    else out.push(<b key={i++} className="font-semibold">{m[3]}</b>);
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return <>{out}</>;
}

function initials(name: string) {
  const w = name.replace(/\(.*?\)/g, "").replace(/[—–-].*$/, "").replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).filter((x) => x && !/^(do|da|de|dos|das|e|grupo)$/i.test(x));
  const a = w[0] || name;
  return (/^[A-Z0-9]{2,5}$/.test(a) ? a.slice(0, 4) : w.length > 1 ? a[0] + w[1][0] : a.slice(0, 2)).toUpperCase();
}

function Logo({ p, size = 40 }: { p: Partner; size?: number }) {
  const [bad, setBad] = React.useState(false);
  if (p.logo && !bad) return <span aria-hidden className="grid flex-none place-items-center overflow-hidden rounded-[12px] bg-white" style={{ width: size, height: size, boxShadow: "inset 0 0 0 1px var(--line)" }}>
    <img src={p.logo} alt="" className="h-full w-full object-contain" style={{ padding: Math.round(size * 0.1) }} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBad(true)} /></span>;
  return <span aria-hidden className="grid flex-none place-items-center rounded-[12px] font-display font-extrabold text-[#0b0b0b]" style={{ width: size, height: size, fontSize: size * 0.3, background: typeOf(p.type)?.color || "var(--brand)" }}>{initials(p.name)}</span>;
}

const priTone = (p: Partner) => (p.comp ? "bad" : p.pri === "Alta" ? "ok" : p.pri === "Média" ? "warn" : "info") as "bad" | "ok" | "warn" | "info";
const priLabel = (p: Partner) => p.comp ? T("Concorrente", "Competitor", "竞争对手") : p.pri === "Monitorar" ? T("Monitorar", "Monitor", "观察") : T("Prioridade ", "Priority ", "优先级 ") + p.pri.toLowerCase();

function Card({ p, open, onToggle }: { p: Partner; open: boolean; onToggle: () => void }) {
  const t = typeOf(p.type);
  return <div className={cn("flex flex-col rounded-[14px] border bg-panel transition", open ? "border-[color:var(--brand)] ring-2 ring-[color:var(--brand)] sm:col-span-2" : "border-line hover:border-ink")} data-testid="partner-card">
    <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-3.5 text-left">
      <Logo p={p} />
      <div className="min-w-0 flex-1">
        <div className="text-[14.5px] font-bold leading-tight">{p.name}</div>
        <div className="mt-0.5 text-[12px] text-ink3">{t ? T(...t.l) : p.type} · {p.round === 1 ? T("Fase 5", "Phase 5", "第 5 阶段") : T("Rodada " + p.round, "Round " + p.round, "第 " + p.round + " 轮")}</div>
        <div className="mt-1.5 flex flex-wrap gap-1"><Chip tone={priTone(p)} icon={false}>{priLabel(p)}</Chip>
          <Chip icon={false} title={T("Confiança dos dados", "Data confidence", "数据可信度")}>{T("Confiança ", "Confidence ", "可信度 ") + p.conf.split(" (")[0].toLowerCase()}</Chip></div>
        {!open && <p className="mt-2 line-clamp-2 text-[12.5px] leading-snug text-ink2">{p.model}</p>}
      </div>
      <ChevronDown className={cn("mt-1 h-4 w-4 flex-none text-ink3 transition", open && "rotate-180")} />
    </button>
    {open && <div className="grid gap-2 border-t border-line px-3.5 py-3 text-[13px] leading-relaxed" data-testid="partner-detail">
      {p.warn && <Msg tone="warn"><TriangleAlert className="mr-1 inline h-4 w-4" />{p.warn}</Msg>}
      <div><b>{T("O que é: ", "What it is: ", "简介：")}</b><Md s={p.what} /></div>
      <div><b>{T("Evidência: ", "Evidence: ", "证据：")}</b><Md s={p.ev} /></div>
      <div><b>{T("Modelo: ", "Model: ", "合作模式：")}</b>{p.model}</div>
      {p.leader && <div><b>{T("Liderança pública: ", "Public leadership: ", "公开负责人：")}</b><Md s={p.leader} /></div>}
      {p.approach && <div><b>{T("Primeira abordagem (ideia): ", "First approach (idea): ", "初次接触（设想）：")}</b>{p.approach}</div>}
      <div className="text-[12px] text-ink3">{T("Confiança: ", "Confidence: ", "可信度：")}{p.conf}{p.grade && <> · {T("grau de verdade: ", "truth grade: ", "真实性等级：")}{p.grade}</>}</div>
      {p.site && <SafeLink href={p.site} className="inline-flex w-fit items-center gap-1 rounded-full border border-line px-3 py-1 text-[12.5px] font-semibold hover:bg-sunk"><Globe className="h-3.5 w-3.5" />{T("Site", "Website", "官网")}</SafeLink>}
    </div>}
  </div>;
}

export default function Partners() {
  const [q, setQ] = React.useState(""), [typ, setTyp] = React.useState("all"), [pri, setPri] = React.useState("all"), [rnd, setRnd] = React.useState("all");
  const [open, setOpen] = React.useState<string | null>(null);
  const filtered = q || typ !== "all" || pri !== "all" || rnd !== "all";
  const list = PARTNERS.filter((p) => (typ === "all" || p.type === typ) && (rnd === "all" || String(p.round) === rnd)
    && (pri === "all" || (pri === "comp" ? p.comp : !p.comp && p.pri === pri))
    && (!q || norm([p.name, p.what, p.ev, p.model, p.leader].join(" ")).includes(norm(q))));
  const m = PARTNERS_META;
  const reset = () => { setQ(""); setTyp("all"); setPri("all"); setRnd("all"); };
  return <section aria-label={T("Parceiros e canais", "Partners and channels", "合作伙伴与渠道")} className="mt-12">
    <div id="partners" className="scroll-mt-20" />
    <SecHead title={T(m.total + " parceiros e canais verificados (Fase 5)", m.total + " verified partners and channels (Phase 5)", m.total + " 个已核实合作伙伴与渠道（第 5 阶段）")}
      note={T("Quem já chega aos importadores da China e aos vendedores asiáticos: tradings, agentes de carga, despachantes, softwares, marketplaces, câmaras e empresas de câmbio. Concorrentes aparecem marcados. Fase 5 de 20/12/2026; rodada 2 de 21/12/2026; rodada 3 de 23/12/2026; rodada 4 de 25/12/2026.",
        "Who already reaches importers from China and Asian sellers: tradings, freight forwarders, customs brokers, software, marketplaces, chambers and FX companies. Competitors are marked. Phase 5 of 20 Dec 2026; round 2 of 21 Dec 2026; round 3 of 23 Dec 2026; round 4 of 25 Dec 2026.",
        "已覆盖对华进口商与亚洲卖家的机构：贸易公司、货代、报关行、软件、电商平台、商会与外汇公司。竞争对手已标注。第 5 阶段 2026/12/20；第 2 轮 2026/12/21；第 3 轮 2026/12/23；第 4 轮 2026/12/25。")}
      right={<div className="flex flex-wrap items-center gap-2">
        {filtered && <Btn sm onClick={reset}><RotateCcw size={14} />{T("Limpar filtros", "Clear filters", "清除筛选")}</Btn>}
        <Select value={rnd} onChange={(e) => setRnd(e.target.value)} aria-label={T("Rodada", "Round", "轮次")} className="h-8 w-auto text-[13px]"><option value="all">{T("Todas as rodadas", "All rounds", "全部轮次")}</option><option value="1">{T("Fase 5 (20/12)", "Phase 5 (20 Dec)", "第 5 阶段（12/20）")}</option><option value="2">{T("Rodada 2 (21/12)", "Round 2 (21 Dec)", "第 2 轮（12/21）")}</option><option value="3">{T("Rodada 3 (23/12)", "Round 3 (23 Dec)", "第 3 轮（12/23）")}</option><option value="4">{T("Rodada 4 (25/12)", "Round 4 (25 Dec)", "第 4 轮（12/25）")}</option></Select>
        <Select value={pri} onChange={(e) => setPri(e.target.value)} aria-label={T("Prioridade", "Priority", "优先级")} className="h-8 w-auto text-[13px]"><option value="all">{T("Todas as prioridades", "All priorities", "全部优先级")}</option>{[["Alta", T("Alta", "High", "高")], ["Média", T("Média", "Medium", "中")], ["Baixa", T("Baixa", "Low", "低")], ["Monitorar", T("Monitorar", "Monitor", "观察")], ["comp", T("Concorrentes", "Competitors", "竞争对手")]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        <label className="relative"><Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-ink3" /><Input aria-label={T("Buscar parceiro", "Find a partner", "搜索合作伙伴")} value={q} onChange={(e) => setQ(e.target.value)} placeholder={T("Nome, cidade, pessoa", "Name, city, person", "名称、城市、人员")} className="h-8 w-52 pl-8 text-[13px]" /></label>
      </div>} />

    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[[String(m.total), T("parceiros e canais", "partners and channels", "合作伙伴与渠道")], [String(m.alta), T("com prioridade alta", "high priority", "高优先级")], [String(m.comp), T("concorrentes a monitorar", "competitors to monitor", "需关注的竞争对手")], [String(m.r4), T("novos nesta rodada", "new in this round", "本轮新增")]].map(([v, t], i) =>
        <div key={i} className={cn("rounded-[14px] border p-3.5", i === 0 ? "border-transparent bg-[#0b0b0b] text-white" : "border-line bg-panel")}>
          <b className={cn("fig block text-[26px] leading-tight", i === 0 && "text-[#ffc414]")}>{v}</b><span className={cn("text-[12px] leading-snug", i === 0 ? "text-white/75" : "text-ink2")}>{t}</span></div>)}
    </div>

    <div className="mt-3"><Pills value={typ} onChange={setTyp} items={[["all", T("Todos", "All", "全部"), PARTNERS.length], ...PTYPES.filter((t) => PARTNERS.some((p) => p.type === t.k)).map((t) => [t.k, T(...t.l), PARTNERS.filter((p) => p.type === t.k).length] as [string, string, number])]} /></div>

    <Msg tone="info" className="mt-3">{T(
      "Fonte: documento “NexaPay: primeiras parcerias de distribuição” (Fase 5 e rodadas 2 a 4). Prioridade e modelo são hipóteses a partir de fontes públicas. Ninguém foi contatado; comissões, contratos e cadastros em programas de parceiros são decisão dos fundadores.",
      "Source: the document “NexaPay: first distribution partnerships” (Phase 5 and rounds 2 to 4). Priority and model are hypotheses from public sources. Nobody was contacted; commissions, contracts and partner-program sign-ups are the founders' decision.",
      "来源：文档《NexaPay：首批分销合作》（第 5 阶段与第 2 至 4 轮）。优先级与模式为基于公开来源的假设。未联系任何人；佣金、合同及合作计划注册由创始人决定。")}</Msg>

    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="partner-grid">
      {list.map((p) => <Card key={p.id} p={p} open={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />)}
      {!list.length && <div className="col-span-full rounded-[14px] border border-dashed border-line2 px-5 py-10 text-center text-[13.5px] text-ink3">{T("Nenhum parceiro com esses filtros.", "No partner matches these filters.", "没有符合筛选条件的合作伙伴。")}</div>}
    </div>
    <p className="mt-2 text-center text-[11px] text-ink3">{T("Logos são marcas de seus donos, usadas só para identificar as organizações; não indicam parceria.", "Logos are trademarks of their owners, used only to identify the organizations; they imply no partnership.", "标志为其所有者的商标，仅用于识别机构，不代表合作关系。")}</p>
  </section>;
}
