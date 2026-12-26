/**
 * "Verified leads (Phase 4)": the lead list from NexaPay Commander's Phase 4 research (rounds 1–3 of 20 Dec 2026, round 4 of 21 Dec 2026, round 5 of 23 Dec 2026, round 6 of 25 Dec 2026), added to the
 * client radar page as its own section. It does not change the radar's own 74 accounts: leads that are already in the
 * radar link to them. Every fact keeps the document's source and confidence; scores and fit are the research's
 * hypotheses, not company data. Nobody was contacted.
 */
import React from "react";
import { ChevronDown, Globe, Radar as RadarIc, RotateCcw, Search, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { T } from "@/lib/i18n";
import { setSel } from "@/lib/store";
import { LOGOS } from "@/lib/logos";
import { GROUPS, LEADS, LEADS_META, type Lead } from "@/lib/leads100";
import { Btn, Chip, Input, Msg, Panel, Pills, SafeLink, SecHead, Select } from "./ui";

const place = (l: Lead) => [l.city, l.uf].filter(Boolean).join("/") || T("Local não informado", "Location not given", "地点未注明");
const groupOf = (k: string) => GROUPS.find((g) => g.k === k);
const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Inline Markdown from the research document: [text](url) links and **bold**. Links open in a new tab. */
function Md({ s, className }: { s: string; className?: string }) {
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
  return <span className={className}>{out}</span>;
}

function initials(name: string) {
  const w = name.replace(/\(.*?\)/g, "").replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).filter((x) => x && !/^(do|da|de|e|grupo)$/i.test(x));
  const a = w[0] || name;
  return (/^[A-Z0-9]{2,4}$/.test(a) ? a.slice(0, 3) : w.length > 1 ? a[0] + w[1][0] : a.slice(0, 2)).toUpperCase();
}

/** Logo on white: the radar's embedded logo when the lead is already there, else the logo from the company's own site; initials when neither loads. */
function Logo({ l, size = 44 }: { l: Lead; size?: number }) {
  const src = (l.radar && LOGOS[l.radar]) || l.logo;
  const [bad, setBad] = React.useState(false);
  if (src && !bad) return <span aria-hidden className="grid flex-none place-items-center overflow-hidden rounded-[12px] bg-white" style={{ width: size, height: size, boxShadow: "inset 0 0 0 1px var(--line)" }}>
    <img src={src} alt="" className="h-full w-full object-contain" style={{ padding: Math.round(size * 0.1) }} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBad(true)} /></span>;
  return <span aria-hidden className="grid flex-none place-items-center rounded-[12px] font-display font-extrabold text-[#0b0b0b]" style={{ width: size, height: size, fontSize: size * 0.34, background: groupOf(l.grp)?.color || "var(--brand)" }}>{initials(l.name)}</span>;
}

/** The company's share image from its own site, if it has one; otherwise a brand panel with the logo. */
function Cover({ l }: { l: Lead }) {
  const [bad, setBad] = React.useState(false);
  const g = groupOf(l.grp);
  return <div className="relative aspect-[16/8] overflow-hidden rounded-t-[14px] bg-[#0b0b0b]">
    {l.img && !bad ? <img src={l.img} alt="" className="h-full w-full object-cover opacity-95 transition duration-500 group-hover:scale-[1.03]" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBad(true)} />
      : <div className="absolute inset-0" style={{ background: `radial-gradient(120% 120% at 100% 0%, ${g?.color || "var(--brand)"} 0%, #1a1306 55%, #0b0b0b 100%)` }}>
        <div className="absolute inset-0 grid place-items-center"><Logo l={l} size={64} /></div></div>}
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />
    <span className="absolute left-2.5 top-2.5 rounded-full bg-[#0b0b0b]/80 px-2 py-0.5 text-[11px] font-bold text-[#ffc414]">#{l.rank}</span>
    {l.score != null ? <span className="absolute right-2.5 top-2.5 rounded-full bg-[#ffc414] px-2 py-0.5 text-[12px] font-extrabold text-[#0b0b0b]">{l.score} · Tier {l.tier}</span>
      : l.pri && <span className="absolute right-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[12px] font-bold text-[#0b0b0b]">{T("Prioridade ", "Priority ", "优先级 ") + l.pri.toLowerCase()}</span>}
  </div>;
}

function Card({ l, on, onPick }: { l: Lead; on: boolean; onPick: () => void }) {
  return <button type="button" onClick={onPick} aria-pressed={on} data-testid="lead-card"
    className={cn("group flex flex-col overflow-hidden rounded-[14px] border bg-panel text-left transition hover:-translate-y-0.5 hover:border-ink focus-visible:border-ink", on ? "border-[color:var(--brand)] ring-2 ring-[color:var(--brand)]" : "border-line")}>
    <Cover l={l} />
    <div className="flex flex-1 flex-col gap-2 p-3.5">
      <div className="flex items-center gap-2.5">
        <Logo l={l} size={38} />
        <div className="min-w-0"><div className="truncate text-[15px] font-bold leading-tight">{l.name}</div>
          <div className="truncate text-[12px] text-ink3">{groupOf(l.grp)?.l ? T(...groupOf(l.grp)!.l) : ""} · {place(l)}</div></div>
      </div>
      <div className="flex flex-wrap gap-1">
        <Chip tone={l.icp === "A" ? "ok" : "info"} icon={false}>ICP {l.icp}</Chip>
        {l.conf && <Chip icon={false} title={T("Confiança dos dados", "Data confidence", "数据可信度")}>{T("Confiança ", "Confidence ", "可信度 ") + l.conf.split(" (")[0].toLowerCase()}</Chip>}
        {l.wave && <Chip tone="warn" icon={false}>{/^\d/.test(l.wave) ? T("Onda ", "Wave ", "第 ") + l.wave + T("", "", " 波") : l.wave}</Chip>}
        {l.radar && <Chip tone="info" icon={false}>{T("No radar", "In radar", "已在雷达")}</Chip>}
      </div>
      <p className="line-clamp-3 text-[12.5px] leading-snug text-ink2"><Md s={l.fit} /></p>
      <div className="mt-auto flex items-center justify-between pt-1 text-[11.5px] text-ink3">
        <span>{l.cnpj.length ? "CNPJ " + l.cnpj[0] : T("CNPJ não encontrado", "No CNPJ found", "未找到 CNPJ")}</span>
        <ChevronDown className={cn("h-4 w-4 transition", on && "rotate-180")} />
      </div>
    </div>
  </button>;
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return <div className="grid gap-1 border-b border-line py-2.5 last:border-b-0 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-4">
    <div className="text-[12px] font-semibold uppercase tracking-wide text-ink3">{k}</div><div className="min-w-0 text-[13.5px] leading-relaxed">{children}</div></div>;
}

function Detail({ l, onClose }: { l: Lead; onClose: () => void }) {
  const openRadar = () => { setSel("radar", l.radar!); requestAnimationFrame(() => document.getElementById("rd-detail")?.scrollIntoView({ block: "start", behavior: "smooth" })); };
  return <Panel pad={false} className="overflow-hidden" data-testid="lead-detail">
    <div className="relative flex flex-wrap items-center gap-3 border-b border-line bg-[#0b0b0b] px-4 py-3.5 text-white sm:px-5">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[#ff6a13] opacity-30 blur-3xl" />
      <Logo l={l} size={52} />
      <div className="relative min-w-0 flex-1">
        <div className="text-[19px] font-extrabold leading-tight">{l.name}</div>
        <div className="text-[12.5px] text-white/70">{l.sub} · {T("Rodada ", "Round ", "第 ") + l.round + T("", "", " 轮")} · {place(l)}</div>
      </div>
      <div className="relative flex flex-wrap items-center gap-2">
        {l.score != null ? <span className="rounded-full bg-[#ffc414] px-2.5 py-1 text-[13px] font-extrabold text-[#0b0b0b]">{l.score} · Tier {l.tier}</span>
          : l.pri && <span className="rounded-full bg-white px-2.5 py-1 text-[13px] font-bold text-[#0b0b0b]">{T("Prioridade ", "Priority ", "优先级 ") + l.pri.toLowerCase()}</span>}
        {l.site && <SafeLink href={l.site} className="inline-flex h-8 items-center gap-1 rounded-full border border-white/25 px-3 text-[12.5px] font-semibold hover:bg-white/10"><Globe className="h-3.5 w-3.5" />{T("Site", "Website", "官网")}</SafeLink>}
        {l.radar && <button type="button" onClick={openRadar} className="inline-flex h-8 items-center gap-1 rounded-full bg-[#ffc414] px-3 text-[12.5px] font-bold text-[#0b0b0b]"><RadarIc className="h-3.5 w-3.5" />{T("Abrir no radar", "Open in radar", "在雷达中打开")}</button>}
        <button type="button" onClick={onClose} aria-label={T("Fechar", "Close", "关闭")} className="grid h-8 w-8 place-items-center rounded-full border border-white/25 hover:bg-white/10"><X className="h-4 w-4" /></button>
      </div>
    </div>
    {l.img && <img src={l.img} alt="" className="max-h-[260px] w-full object-cover" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
    <div className="px-4 py-2 sm:px-5">
      {l.warn && <Msg tone="warn" className="my-2"><TriangleAlert className="mr-1 inline h-4 w-4" />{l.warn}</Msg>}
      <Row k={T("Segmento", "Segment", "细分")}>{l.sub} · ICP {l.icp} {l.icp === "A" ? T("(importador brasileiro: Trading Wallet)", "(Brazilian importer: Trading Wallet)", "（巴西进口商：Trading Wallet）") : T("(empresa asiática que recebe no Brasil)", "(Asian company paid in Brazil)", "（在巴西收款的亚洲企业）")}</Row>
      <Row k={T("Entidade e local", "Entity and location", "主体与地点")}>{l.entity ? <Md s={l.entity} /> : T("Não informada", "Not given", "未注明")}</Row>
      <Row k="CNPJ">{l.cnpj.length ? l.cnpj.join(" · ") : T("Não encontrado na pesquisa", "Not found in the research", "研究中未找到")}
        {l.check && <div className="mt-1 text-[12.5px] text-ink2"><b>{T("Conferido em espelho da Receita (20/12/2026): ", "Checked in a federal registry mirror (20 Dec 2026): ", "已在联邦登记镜像核对（2026/12/20）：")}</b><Md s={l.check.reg} />. <Md s={l.check.note} /> {l.check.src && <>({T("fonte: ", "source: ", "来源：")}<Md s={l.check.src} />)</>}</div>}</Row>
      <Row k={T("Prova de comércio com a China", "Proof of trade with China", "对华贸易证据")}><Md s={l.ev} /></Row>
      <Row k={T("Decisores públicos", "Public decision makers", "公开决策人")}>{l.dec ? <Md s={l.dec} /> : T("Nenhum nome em fonte profissional", "No name in a professional source", "专业来源中无姓名")}
        <div className="mt-1 text-[11.5px] text-ink3">{T("Só fontes profissionais públicas; nenhum e-mail ou telefone coletado. Cargos mudam: confirme antes.", "Public professional sources only; no email or phone collected. Titles change: confirm first.", "仅限公开专业来源；未收集邮箱或电话。职务可能变动，请先确认。")}</div></Row>
      <Row k={T("Encaixe (hipótese)", "Fit (hypothesis)", "契合度（假设）")}><Md s={l.fit} /></Row>
      <Row k={T("Nota e confiança", "Score and confidence", "评分与可信度")}>{l.score != null ? l.score + " · Tier " + l.tier : T("Prioridade ", "Priority ", "优先级 ") + (l.pri || "—")} · {T("confiança ", "confidence ", "可信度 ") + (l.conf || "—")}{l.scoreNote && <div className="text-[12.5px] text-ink2">{l.scoreNote}</div>}</Row>
      {(l.wave || l.who) && <Row k={T("Abordagem", "Approach", "接触方式")}>
        <div className="grid gap-1 text-[13px]">
          {l.wave && <div><b>{T("Onda: ", "Wave: ", "波次：")}</b>{l.wave}{/^1$/.test(l.wave) ? " (12–16/01/2027)" : /^2$/.test(l.wave) ? " (19–30/01/2027)" : /^3$/.test(l.wave) ? T(" (a partir de 15/02/2027)", " (from 15/02/2027)", "（2027/02/15 起）") : ""}</div>}
          {l.who && <div><b>{T("Quem abordar: ", "Who to approach: ", "接触对象：")}</b>{l.who}</div>}
          {l.channel && <div><b>{T("Primeiro canal: ", "First channel: ", "首选渠道：")}</b>{l.channel}</div>}
          {l.hook && <div><b>{T("Gancho: ", "Hook: ", "切入点：")}</b>{l.hook}</div>}
        </div></Row>}
      {l.tpl.length > 0 && <Row k={T("Mensagens de abertura", "Opening messages", "开场消息")}>
        <div className="mb-1 text-[11.5px] text-ink3">{T("Rascunhos do documento. Nada foi enviado; mandar só com a aprovação da NexaPay.", "Drafts from the document. Nothing was sent; send only with NexaPay's approval.", "文档中的草稿，尚未发送；须经 NexaPay 批准后发送。")}</div>
        {l.tpl.map((t, i) => <details key={i} className="group/d rounded-lg border border-line bg-sunk px-3 py-2 [&+&]:mt-2">
          <summary className="cursor-pointer text-[13px] font-semibold">{t.head}</summary>
          <div className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-ink2"><Md s={t.text} /></div></details>)}
      </Row>}
    </div>
  </Panel>;
}

export default function Leads100() {
  const [q, setQ] = React.useState(""), [grp, setGrp] = React.useState("all"), [rnd, setRnd] = React.useState("all"), [wave, setWave] = React.useState("all"), [by, setBy] = React.useState<"rank" | "name">("rank");
  const [sel, setSelL] = React.useState<string | null>(null), [all, setAll] = React.useState(false);
  const filtered = q || grp !== "all" || rnd !== "all" || wave !== "all";
  const list = LEADS.filter((l) => (grp === "all" || l.grp === grp) && (rnd === "all" || String(l.round) === rnd) && (wave === "all" || (wave === "none" ? !l.wave : l.wave === wave))
    && (!q || norm([l.name, l.city, l.uf, l.entity, l.dec, l.sub, l.cnpj.join(" ")].join(" ")).includes(norm(q))))
    .sort((a, b) => (by === "name" ? a.name.localeCompare(b.name) : a.rank - b.rank));
  const shown = all || filtered ? list : list.slice(0, 12);
  const cur = LEADS.find((l) => l.id === sel);
  const reset = () => { setQ(""); setGrp("all"); setRnd("all"); setWave("all"); };
  const pick = (id: string) => { setSelL(sel === id ? null : id); if (sel !== id) requestAnimationFrame(() => document.getElementById("ld-detail")?.scrollIntoView({ block: "nearest", behavior: "smooth" })); };
  const m = LEADS_META;
  return <section aria-label={T(m.total + " leads verificados", m.total + " verified leads", m.total + " 个已核实线索")}>
    <div id="leads-100" className="scroll-mt-20" />
    <SecHead title={T(m.total + " leads verificados (Fase 4)", m.total + " verified leads (Phase 4)", m.total + " 个已核实线索（第 4 阶段）")}
      note={T("Empresas com prova pública de comércio com a China, com logo, fontes, decisores públicos, CNPJ quando confirmado e a abordagem sugerida. Rodadas 1 a 3 de 20/12/2026; rodada 4 (" + m.r4 + " leads) de 21/12/2026; rodada 5 (" + m.r5 + " leads) de 23/12/2026; rodada 6 (" + m.r6 + " leads) de 25/12/2026.", "Companies with public proof of trade with China, with logo, sources, public decision makers, CNPJ when confirmed and the suggested approach. Rounds 1–3 of 20 Dec 2026; round 4 (" + m.r4 + " leads) of 21 Dec 2026; round 5 (" + m.r5 + " leads) of 23 Dec 2026; round 6 (" + m.r6 + " leads) of 25 Dec 2026.", "有公开对华贸易证据的企业：标志、来源、公开决策人、已确认的 CNPJ 及建议接触方式。第 1–3 轮 2026/12/20；第 4 轮（" + m.r4 + " 个）2026/12/21；第 5 轮（" + m.r5 + " 个）2026/12/23；第 6 轮（" + m.r6 + " 个）2026/12/25。")}
      right={<div className="flex flex-wrap items-center gap-2">
        {filtered && <Btn sm onClick={reset}><RotateCcw size={14} />{T("Limpar filtros", "Clear filters", "清除筛选")}</Btn>}
        <Select value={rnd} onChange={(e) => setRnd(e.target.value)} aria-label={T("Rodada", "Round", "轮次")} className="h-8 w-auto text-[13px]"><option value="all">{T("Todas as rodadas", "All rounds", "全部轮次")}</option>{m.rounds.map((r) => <option key={r} value={r}>{T("Rodada ", "Round ", "第 ") + r + T("", "", " 轮")}</option>)}</Select>
        <Select value={wave} onChange={(e) => setWave(e.target.value)} aria-label={T("Onda", "Wave", "波次")} className="h-8 w-auto text-[13px]"><option value="all">{T("Todas as ondas", "All waves", "全部波次")}</option>{["1", "2", "3", "Monitorar"].map((w) => <option key={w} value={w}>{/^\d/.test(w) ? T("Onda ", "Wave ", "第 ") + w + T("", "", " 波") : T("Monitorar", "Monitor", "观察")}</option>)}<option value="none">{T("Sem onda definida", "No wave set", "未定波次")}</option></Select>
        <Select value={by} onChange={(e) => setBy(e.target.value as "rank" | "name")} aria-label={T("Ordem", "Order", "排序")} className="h-8 w-auto text-[13px]"><option value="rank">{T("Melhor nota", "Best score", "评分最高")}</option><option value="name">A–Z</option></Select>
        <label className="relative"><Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-ink3" /><Input aria-label={T("Buscar lead", "Find a lead", "搜索线索")} value={q} onChange={(e) => setQ(e.target.value)} placeholder={T("Empresa, cidade, CNPJ, decisor", "Company, city, CNPJ, person", "公司、城市、CNPJ、决策人")} className="h-8 w-56 pl-8 text-[13px]" /></label>
      </div>} />

    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {[[String(m.total), T("leads com prova de China", "leads with China proof", "有对华证据的线索")], [String(m.tierS), T("no Tier S (85+)", "in Tier S (85+)", "S 级（85+）")], [String(m.cnpj), T("com CNPJ achado", "with a CNPJ found", "已找到 CNPJ")], [String(m.dec), T("com decisor público", "with a public decision maker", "有公开决策人")], [String(m.wave1), T("na onda 1 (12–16/01)", "in wave 1 (12–16 Jan)", "第 1 波（1/12–16）")], [String(m.radar), T("já estavam no radar", "already in the radar", "已在雷达中")]].map(([v, t], i) =>
        <div key={i} className={cn("rounded-[14px] border p-3.5", i === 0 ? "border-transparent bg-[#0b0b0b] text-white" : "border-line bg-panel")}>
          <b className={cn("fig block text-[26px] leading-tight", i === 0 && "text-[#ffc414]")}>{v}</b><span className={cn("text-[12px] leading-snug", i === 0 ? "text-white/75" : "text-ink2")}>{t}</span></div>)}
    </div>

    <div className="mt-3"><Pills value={grp} onChange={setGrp} items={[["all", T("Todos", "All", "全部"), LEADS.length], ...GROUPS.map((g) => [g.k, T(...g.l), LEADS.filter((l) => l.grp === g.k).length] as [string, string, number])]} /></div>

    <Msg tone="info" className="mt-3">{T(
      "Fonte: documento “NexaPay: primeiros leads verificados” (Fase 4, rodadas 1 a 3 de 20/12/2026, rodada 4 de 21/12/2026, rodada 5 de 23/12/2026 e rodada 6 de 25/12/2026). Nota e encaixe são hipóteses a partir de sinais públicos; a confiança mede a qualidade dos dados. Nenhuma empresa foi contatada e nenhuma é cliente. Logos e imagens vêm do site de cada empresa, são marcas dos donos e só identificam as empresas. O texto de cada lead está em português, como no documento.",
      "Source: the document “NexaPay: first verified leads” (Phase 4, rounds 1–3 of 20 Dec 2026, round 4 of 21 Dec 2026, round 5 of 23 Dec 2026 and round 6 of 25 Dec 2026). Score and fit are hypotheses from public signals; confidence rates the data. No company was contacted and none is a client. Logos and images come from each company's own site, are their owners' trademarks and only identify the companies. Each lead's text is in Portuguese, as in the document.",
      "来源：文档《NexaPay：首批已核实线索》（第 4 阶段，第 1–3 轮 2026/12/20，第 4 轮 2026/12/21，第 5 轮 2026/12/23，第 6 轮 2026/12/25）。评分与契合度为基于公开信号的假设；可信度衡量数据质量。未联系任何企业，均非客户。标志与图片来自各企业官网，属其所有者商标，仅用于识别。各线索内容为葡萄牙语原文。")}</Msg>

    <div id="ld-detail" className="mt-4 scroll-mt-20">{cur && <Detail key={cur.id} l={cur} onClose={() => setSelL(null)} />}</div>

    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" data-testid="lead-grid">
      {shown.map((l) => <Card key={l.id} l={l} on={l.id === sel} onPick={() => pick(l.id)} />)}
      {!list.length && <div className="col-span-full rounded-[14px] border border-dashed border-line2 px-5 py-10 text-center text-[13.5px] text-ink3">{T("Nenhum lead com esses filtros.", "No lead matches these filters.", "没有符合筛选条件的线索。")}</div>}
    </div>
    {!all && !filtered && list.length > shown.length && <div className="mt-3 flex justify-center"><Btn onClick={() => setAll(true)}>{T("Mostrar os " + list.length + " leads", "Show all " + list.length + " leads", "显示全部 " + list.length + " 个线索")}<ChevronDown className="h-4 w-4" /></Btn></div>}
    <p className="mt-2 text-center text-[11px] text-ink3">{T("Logos são marcas de seus donos, usadas só para identificar as empresas; não indicam parceria.", "Logos are trademarks of their owners, used only to identify the companies; they imply no partnership.", "标志为其所有者的商标，仅用于识别企业，不代表合作关系。")}</p>
  </section>;
}
