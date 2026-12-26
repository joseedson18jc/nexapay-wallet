import React from "react";
import { Bell, ChevronDown, Link2, Menu, Search, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { NAV, NAV_GROUPS, TOOLS, TOOLS_COLOR, openTool, LangSwitch } from "@/components/app/nav";
import { cn } from "@/lib/utils";
import { T, TA, getLang, when } from "@/lib/i18n";
import { MODS, OPS, ROLES, type OpId } from "@/lib/data";
import { SUBNAV, app, go, hashFor, setOperator, setUI, subOf, useApp } from "@/lib/store";
import { copyText } from "@/lib/files";
import { actions, alertsOpen, apprGo, canApprove, goMod, modCounts, opName, pendingAppr } from "@/lib/domain";
import { TooltipLayer } from "@/components/app/charts";
import { Avatar, Logo, SiteLink } from "@/components/app/ui";
import { SectionMenu } from "./components/app/SectionMenu";
import Overview from "@/components/app/Overview";
// Pages other than the overview load on first visit, so phones download and parse less up front.
const Case = React.lazy(() => import("@/components/app/Case"));
const Buyer = React.lazy(() => import("@/components/app/Buyer"));
const Console = React.lazy(() => import("@/components/app/Console"));
const Phases = React.lazy(() => import("@/components/app/Phases"));
const RiskPage = React.lazy(() => import("@/components/app/RiskPage"));
const Radar = React.lazy(() => import("@/components/app/Radar"));
const Gtm = React.lazy(() => import("@/components/app/Gtm"));
const FxIntel = React.lazy(() => import("@/components/app/FxIntel"));
const UsdtWallet = React.lazy(() => import("@/components/app/UsdtWallet"));
const Events = React.lazy(() => import("@/components/app/Events"));
const YearCalendar = React.lazy(() => import("@/components/app/YearCalendar"));
const Ninety = React.lazy(() => import("@/components/app/Ninety"));
const Magazine = React.lazy(() => import("@/components/app/Magazine"));
import { initAutopilot } from "@/lib/autopilot";
import { areaGo } from "@/lib/domain";
import { AssistantSheet, BriefDialog, DataDialog, SearchDialog } from "@/components/app/Tools";
import { AiSettingsDialog } from "@/components/app/AiSettings";
import { NowPlaying } from "./components/app/Listen";
import { Account } from "./components/app/Account";
const Deck = React.lazy(() => import("@/components/app/Deck"));
const Tour = React.lazy(() => import("@/components/app/Tour"));
const tutorialSeen = () => { try { return sessionStorage.getItem("nxp-tutorial-done") === "1"; } catch { return true; } };

const Brand = ({ compact }: { compact?: boolean }) => (
  <button type="button" onClick={() => go({ page: "overview" })} className="flex min-w-0 items-center gap-2.5 text-left">
    <Logo />
    <span className="min-w-0 leading-tight">
      <strong className="block font-display text-[19px] font-bold">NexaPay</strong>
      {!compact && <span className="block truncate text-[13px] text-ink2">Intel System · {T("Brasil ⇄ China", "Brazil ⇄ China", "巴西 ⇄ 中国")}</span>}
    </span>
  </button>
);

/** The side menu: pages, console modules, tools and language. Used by the fixed sidebar and by the slide-in drawer on phones. */
function NavBody({ drawer }: { drawer?: boolean }) {
  const { UI } = useApp();
  const nAct = actions().length, cnt = modCounts();
  const close = () => { if (drawer) setUI({ dlg: null }); };
  return (
    <>
      <div className="px-4 pb-2 pt-5"><Brand /></div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4 [scrollbar-color:var(--line)_transparent] [scrollbar-width:thin]" aria-label="Menu">
        {NAV_GROUPS.map((g) => <React.Fragment key={g.c}>
        <p className="px-3 pb-1 pt-3 text-[13px] text-ink2">{TA(g.l)}</p>
        <ul className="flex flex-col gap-0.5">
          {g.pages.map((pg) => NAV.find((n) => n.page === pg)!).map((n) => {
            const on = UI.page === n.page;
            return (
              <li key={n.page}>
                <button type="button" onClick={() => { go({ page: n.page }); close(); }} aria-current={on ? "page" : undefined}
                  className={cn("nav-b flex w-full items-center gap-2.5 py-1.5 pl-2 pr-3 text-left text-[15px] font-medium transition-colors", drawer ? "min-h-[52px]" : "min-h-[44px]")}>
                  <span className="nav-i" style={{ "--c": g.c } as React.CSSProperties}><n.icon /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate">{TA(n.l)}</span>{drawer && n.sub && <span className={cn("block truncate text-[13px] font-normal", !on && "text-ink2")}>{TA(n.sub)}</span>}</span>
                  {n.page === "overview" && nAct > 0 && <span className="fig font-bold">{nAct}</span>}
                </button>
                {n.page === "console" && on && (
                  <ul className="mb-1 ml-[21px] mt-0.5 border-l border-line pl-2">
                    {MODS.map(([k, l]) => (
                      <li key={k}>
                        <button type="button" onClick={() => { go({ page: "console", mod: k }); close(); }} aria-current={UI.mod === k ? "location" : undefined}
                          className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px]", UI.mod === k ? "bg-brand-soft font-medium text-ink" : "text-ink2 hover:text-ink")}>
                          <span className="flex-1 truncate">{TA(l)}</span>
                          {cnt[k] ? <span className="text-[11.5px] font-semibold tabular-nums text-hot">{cnt[k]}</span> : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {SUBNAV[n.page] && on && (
                  <ul className="mb-1 ml-[21px] mt-0.5 border-l border-line pl-2">
                    {SUBNAV[n.page]!.map(([k, l]) => (
                      <li key={k}>
                        <button type="button" onClick={() => { go({ page: n.page, tab: k }); close(); }} aria-current={subOf(n.page) === k ? "location" : undefined}
                          className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px]", subOf(n.page) === k ? "bg-brand-soft font-medium text-ink" : "text-ink2 hover:text-ink")}>
                          <span className="flex-1 truncate">{TA(l)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        </React.Fragment>)}
        <p className="px-3 pb-1 pt-3 text-[13px] text-ink2">{T("Ferramentas", "Tools", "工具")}</p>
        <ul className="flex flex-col gap-0.5">
          {TOOLS.map((t) => (
            <li key={t.k}><button type="button" onClick={() => { close(); openTool(t.k); }} className={cn("nav-b flex w-full items-center gap-2.5 py-1.5 pl-2 pr-3 text-left text-[15px] font-medium transition-colors", drawer ? "min-h-[52px]" : "min-h-[44px]")}><span className="nav-i" style={{ "--c": TOOLS_COLOR } as React.CSSProperties}><t.icon /></span><span className="flex-1 truncate">{TA(t.l)}</span>{"kbd" in t && <kbd className="rounded border border-line2 px-1.5 text-[11px] text-ink2">{t.kbd}</kbd>}</button></li>
          ))}
        </ul>
        <p className="mt-4 px-3 text-[11.5px] leading-snug text-ink3">{T("A maioria dos dados já é inferida e real, porém algumas ainda somente ilustrativas e em desenvolvimento. Ambiente digital produzido por JEMC.", "Most of the data is already inferred and real, but some is still only illustrative and in development. Digital environment produced by JEMC.", "大部分数据已为推断数据和真实数据，但部分仍仅作示意，尚在开发中。数字环境由 JEMC 制作。")}</p>
      </nav>
      <div className="border-t border-line px-4 py-3">
        <LangSwitch />
        <SiteLink className="mt-1.5" />
      </div>
    </>
  );
}
function Sidebar() {
  return <aside className="fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col border-r border-line bg-panel md:flex xl:w-[272px]"><NavBody /></aside>;
}
/** On phones the same menu slides in from the left. */
function SideDrawer() {
  const { UI } = useApp();
  return (
    <Sheet open={UI.dlg === "more"} onOpenChange={(o) => setUI({ dlg: o ? "more" : null })}>
      <SheetContent side="left" className="flex w-[300px] max-w-[86vw] flex-col gap-0 border-line bg-panel p-0 pb-[env(safe-area-inset-bottom)] [&>button]:hidden">
        <SheetTitle className="sr-only">Menu</SheetTitle><SheetDescription className="sr-only">{T("Páginas, módulos e ferramentas", "Pages, modules and tools", "页面、模块与工具")}</SheetDescription>
        <NavBody drawer />
      </SheetContent>
    </Sheet>
  );
}

/** Phones: the four main places, always within reach of the thumb. */
function BottomBar() {
  const { UI } = useApp();
  const tabs = (["overview", "console", "risk"] as const).map((pg) => NAV.find((n) => n.page === pg)!);
  return (
    <nav aria-label={T("Atalhos", "Shortcuts", "快捷导航")} className="nx-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] md:hidden">
      {tabs.map((n) => <button key={n.page} type="button" onClick={() => { go({ page: n.page }); window.scrollTo(0, 0); }} aria-current={UI.page === n.page ? "page" : undefined} className="group flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] font-medium"><span className="grid h-8 w-14 place-items-center rounded-full group-aria-[current=page]:bg-brand"><span className="nav-i group-aria-[current=page]:bg-white" style={{ "--c": NAV_GROUPS[0].c } as React.CSSProperties}><n.icon /></span></span><span className="max-w-full truncate px-1">{n.page === "risk" ? T("Risco", "Risk", "风险") : TA(n.l)}</span></button>)}
      <button type="button" onClick={() => setUI({ dlg: "more" })} className="flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] font-medium"><span className="grid h-8 w-14 place-items-center"><Menu className="h-[22px] w-[22px]" /></span>Menu</button>
    </nav>
  );
}

function OperatorSelect() {
  const { S } = useApp();
  const o = OPS.find((x) => x.id === S.op)!;
  return (
    <span className="relative flex h-9 min-w-0 max-w-[48vw] items-center gap-2 rounded-full border border-transparent pl-1.5 pr-2.5 hover:bg-sunk sm:max-w-[290px] [&:has(select:focus-visible)]:ring-2 [&:has(select:focus-visible)]:ring-hot-fill">
      <Avatar op={o.id} />
      <span className="min-w-0 truncate text-[13px]"><b className="font-semibold">{getLang() === "zh" && o.zh ? o.zh : o.n}</b><span className="hidden text-ink3 sm:inline"> · {TA(ROLES[o.role])}</span></span>
      <ChevronDown className="h-4 w-4 flex-none text-ink3" />
      <select value={S.op} onChange={(e) => setOperator(e.target.value as OpId)} aria-label={T("Operando como", "Acting as", "当前身份")} className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
        {OPS.map((x) => <option key={x.id} value={x.id}>{x.n + (x.zh ? " " + x.zh : "") + " · " + TA(ROLES[x.role])}</option>)}
      </select>
    </span>
  );
}

function Bellbox() {
  const { S } = useApp();
  const [open, setOpen] = React.useState(false), ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const f = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", f);
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("pointerdown", f); document.removeEventListener("keydown", k); };
  }, [open]);
  const ap = pendingAppr(), mine = ap.filter((a) => canApprove(a)), al = alertsOpen().filter((a) => a.risk === "high" || a.kind === "sanc"), un = S.threads.filter((t) => t.unread);
  const ai = (S.ai?.alerts || []).filter((a) => a.st === "open" && a.sev !== "low"), aiP = (S.ai?.log || []).filter((a) => a.st === "proposed").length;
  const n = mine.length + al.length + un.length + ai.length + aiP;
  const item = (k: string, t: string, d: string, g: Parameters<typeof go>[0]) => <li key={k}><button type="button" onClick={() => { setOpen(false); go(g); }} className="flex w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left hover:bg-sunk"><b className="text-[13px] leading-snug">{t}</b><span className="text-[12px] text-ink3">{d}</span></button></li>;
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={T("Notificações", "Notifications", "通知") + (n > 0 ? " (" + n + ")" : "")} className="relative grid h-10 w-10 place-items-center rounded-full text-ink2 hover:bg-sunk hover:text-ink"><Bell className="h-[18px] w-[18px]" />{n > 0 && <span aria-hidden className="absolute right-1 top-1 min-w-[16px] rounded-full bg-hot-fill px-1 text-center text-[11px] font-bold leading-4 text-black">{n}</span>}</button>
      {open && <div className="absolute right-0 top-11 z-50 w-[min(360px,calc(100vw-24px))] rounded-xl border border-line2 bg-panel p-2 shadow-pop">
        <div className="px-3 pb-1 pt-1 text-[12px] font-semibold text-ink3">{T("Para você aprovar", "For you to approve", "待您批准")} · {mine.length}</div>
        <ul>{mine.slice(0, 4).map((a) => item(a.id, TA(a.what), opName(a.by) + " · " + when(a.at), apprGo(a)))}{!mine.length && <li className="px-3 py-1.5 text-[12.5px] text-ink3">{ap.length ? T("Há pedidos, mas não para o seu papel.", "There are requests, but not for your role.", "有申请，但不属于您的角色。") : "—"}</li>}</ul>
        <div className="px-3 pb-1 pt-2 text-[12px] font-semibold text-ink3">{T("Alertas altos", "High alerts", "高风险预警")} · {al.length}</div>
        <ul>{al.slice(0, 3).map((a) => item(a.id, a.who, TA(a.rule), goMod("comp", a.id, a.kind === "sanc" ? "sanc" : "tm")))}</ul>
        {(ai.length > 0 || aiP > 0) && <><div className="px-3 pb-1 pt-2 text-[12px] font-semibold text-ink2">✦ Claude · {ai.length + aiP}</div>
        <ul>{aiP > 0 && item("aip", T(aiP + " proposta(s) aguardando você", aiP + " proposal(s) waiting for you", aiP + " 项建议待您处理"), T("Piloto automático no modo sugerir", "Autopilot in suggest mode", "自动驾驶建议模式"), { page: "overview", sec: "s-pilot" })}{ai.slice(0, 3).map((a) => item(a.id, a.title, a.detail, areaGo(a.area, a.ref)))}</ul></>}
        <div className="px-3 pb-1 pt-2 text-[12px] font-semibold text-ink3">{T("Mensagens", "Messages", "消息")} · {un.length}</div>
        <ul>{un.slice(0, 3).map((t) => item(t.id, t.who, TA(t.subj), goMod("msg", t.id)))}</ul>
      </div>}
    </div>
  );
}

function Topbar() {
  return (
    <header className="sticky top-0 z-30 bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <div className="md:hidden"><Brand compact /></div>
        <button type="button" onClick={() => setUI({ dlg: "search" })} className="hidden h-11 min-w-0 max-w-[400px] flex-1 items-center gap-2 rounded-full border-[1.5px] border-[color:var(--outline)] px-4 text-left text-[14px] text-ink2 hover:border-ink md:flex"><Search className="h-4 w-4 flex-none" /><span className="flex-1 truncate">{T("Buscar empresa, Seller ID, referência", "Search business, Seller ID, reference", "搜索企业、Seller ID、编号")}</span><kbd className="rounded border border-line2 px-1.5 text-[10.5px]">⌘K</kbd></button>
        <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={() => setUI({ dlg: "search" })} aria-label={T("Buscar", "Search", "搜索")} className="grid h-10 w-10 place-items-center rounded-full text-ink2 hover:bg-sunk md:hidden"><Search className="h-[18px] w-[18px]" /></button>
          <CopyView />
          <SectionMenu />
          <span className="nx-theme-slot" ref={(el)=>{const b=document.getElementById("nxp-theme"); if (b && el && b.parentNode!==el) el.appendChild(b);}} />
          <Bellbox />
          <OperatorSelect />
          <Account />
          {["claude-people","claude-comment","claude-share"].map(tag=>React.createElement(tag,{key:tag}))}
        </div>
      </div>
    </header>
  );
}

function CopyView() {
  const { UI } = useApp();
  return (
    <button type="button" aria-label={T("Copiar link desta tela", "Copy link to this screen", "复制本页链接")} title={T("Copiar link desta tela", "Copy link to this screen", "复制本页链接")}
      onClick={() => { const hash = hashFor(UI.page, UI.page === "console" ? UI.mod : undefined); copyText(location.origin + location.pathname + location.search + "#" + hash, T("Link desta tela copiado.", "Link to this screen copied.", "已复制本页链接。")); }}
      className="hidden h-10 w-10 place-items-center rounded-full text-ink2 hover:bg-sunk hover:text-ink sm:grid"><Link2 className="h-[18px] w-[18px]" /></button>
  );
}

function PageLoading() {
  return (
    <div className="space-y-4" aria-busy="true">
      <p className="sr-only">{T("Carregando a página", "Loading the page", "正在加载页面")}</p>
      <div className="h-7 w-1/3 animate-pulse rounded-md bg-line" />
      <div className="h-32 animate-pulse rounded-xl bg-sunk" />
      <div className="h-32 animate-pulse rounded-xl bg-sunk" />
    </div>
  );
}

function Toast() {
  const { UI } = useApp();
  if (!UI.toast) return null;
  return (
    <div role="status" aria-live="polite" key={UI.toast.k}
      className={cn("nx-toast fixed bottom-6 left-1/2 z-[400] flex max-w-[min(540px,calc(100vw-24px))] -translate-x-1/2 animate-rise items-start gap-3 rounded-xl bg-[#111110] px-4 py-3 text-[13.5px] font-medium text-white shadow-pop", UI.toast.bad && "ring-2 ring-hot-fill")}>
      <span className="flex-1">{UI.toast.msg}</span>
      <button type="button" aria-label={T("Fechar", "Close", "关闭")} onClick={() => setUI({ toast: null })} className="-mr-1 grid h-8 w-8 flex-none place-items-center rounded-md opacity-70 hover:bg-white/10 hover:opacity-100"><X className="h-4 w-4" /></button>
    </div>
  );
}

export default function App() {
  const { UI } = useApp();
  React.useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") { ev.preventDefault(); setUI({ dlg: "search" }); return; }
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target as HTMLElement).tagName);
      if (typing || ev.ctrlKey || ev.metaKey || ev.altKey || app.UI.dlg || app.UI.deck || app.UI.tour >= 0) return;
      if (ev.key === "/") { ev.preventDefault(); setUI({ dlg: "assistant" }); }
      else if (/^[0-9]$/.test(ev.key) && NAV[(+ev.key + 9) % 10]) go({ page: NAV[(+ev.key + 9) % 10].page });
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  // First visit in this browser: open the tutorial straight away.
  React.useEffect(() => { if (!tutorialSeen()) setUI({ tour: 0 }); }, []);
  // Claude's autopilot runs on its own schedule while the page is open (lib/autopilot.ts).
  React.useEffect(() => { initAutopilot(); }, []);
  React.useEffect(() => { document.documentElement.lang = getLang() === "pt" ? "pt-BR" : getLang() === "zh" ? "zh-CN" : "en"; });
  return (
    <div className="min-h-screen bg-bg">
      <a className="nx-skip" href="#top" onClick={e=>{e.preventDefault(); document.getElementById("top")?.focus();}}>{T("Ir ao conteúdo","Skip to content","跳到内容")}</a>
      <Sidebar />
      <div className="md:pl-[232px] xl:pl-[272px]">
        <Topbar />
        <main id="top" tabIndex={-1} data-page={UI.page} className="mx-auto max-w-[1280px] px-4 pb-16 pt-6 sm:px-6 lg:pt-8">
          {UI.page === "overview" && <Overview />}
          <React.Suspense fallback={<PageLoading />}>
            {UI.page === "fxintel" && <FxIntel />}
            {UI.page === "usdt" && <UsdtWallet />}
            {UI.page === "case" && <Case />}
            {UI.page === "buyer" && <Buyer />}
            {UI.page === "console" && <Console />}
            {UI.page === "risk" && <RiskPage />}
            {UI.page === "radar" && <Radar />}
            {UI.page === "gtm" && <Gtm />}
            {UI.page === "phases" && <Phases />}
            {UI.page === "events" && <Events />}
            {UI.page === "calendar" && <YearCalendar />}
            {UI.page === "ninety" && <Ninety />}
            {UI.page === "magazine" && <Magazine />}
          </React.Suspense>
          <footer className="mt-14 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line pt-5 text-[12.5px] leading-relaxed text-ink3">
            <span className="max-w-[78ch]"><b className="font-semibold text-ink2">NexaPay Intel System</b> · {T("Baseado no vídeo da proposta (7 min 47 s), apresentado por Pedro Magalhães, e no material de estudo NexaPay. As telas do vídeo estão em chinês; este painel as traz em português, inglês e chinês.", "Based on the proposal video (7 min 47 s), presented by Pedro Magalhães, and the NexaPay study material. The video's screens are in Chinese; this panel brings them in Portuguese, English and Chinese.", "基于提案视频（7 分 47 秒，由 Pedro Magalhães 讲解）及 NexaPay 学习资料。视频界面为中文；本面板提供葡、英、中三语。")}</span>
            <span>{UI.page === "events" ? T("Os eventos desta página são reais e têm fonte; pagamentos, taxas e alertas do painel são dados de demonstração.", "The events on this page are real and sourced; the dashboard's payments, rates and alerts are demo data.", "本页活动均真实且附来源；看板中的付款、汇率与提醒为演示数据。") : UI.page === "calendar" ? T("Os feriados desta página são reais e têm fonte; os demais dados do painel são de demonstração.", "The holidays on this page are real and sourced; the rest of the dashboard is demo data.", "本页节假日均真实且附来源；看板其余数据为演示数据。") : T("Empresas, valores, taxas e eventos são dados de demonstração.", "Companies, amounts, rates and events are demo data.", "公司、金额、汇率和事件均为演示数据。")}</span>
          </footer>
        </main>
      </div>
      <BottomBar />
      <SideDrawer />
      <AssistantSheet />
      <SearchDialog />
      <BriefDialog />
      <DataDialog />
      <AiSettingsDialog />
      <React.Suspense fallback={null}>
        {UI.deck && <Deck />}
        {UI.tour >= 0 && <Tour />}
      </React.Suspense>
      <NowPlaying />
      <Toast />
      <TooltipLayer />
    </div>
  );
}
