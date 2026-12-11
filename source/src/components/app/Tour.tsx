import React from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, type L3 } from "@/lib/i18n";
import { go, setUI, useApp, type Page } from "@/lib/store";
import { LangSwitch } from "./nav";
import { Listen } from "./Listen";
import { addNarr } from "@/lib/narration";

/** Tutorial: opens by itself on every new visit (once per tab), can be skipped at any time, and reopens from "Quick guide". */
export const TUT_KEY = "nxp-tutorial-done";
export const tutorialSeen = () => { try { return sessionStorage.getItem(TUT_KEY) === "1"; } catch { return true; } };
const markSeen = () => { try { sessionStorage.setItem(TUT_KEY, "1"); } catch { /* storage unavailable */ } };

const C = { a: "var(--s1)", b: "var(--s2)", c: "var(--s3)", d: "var(--s4)", e: "var(--s7)", f: "var(--s5)" };
const card = (x: number, y: number, w: number, h: number, extra?: React.ReactNode, k?: React.Key) => <g key={k}><rect x={x} y={y} width={w} height={h} rx={10} fill="var(--panel)" stroke="var(--line)" />{extra}</g>;
const bar = (x: number, y: number, w: number, c = "var(--line2)", h = 6) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={c} />;

/** Small, flat illustrations drawn in code so they follow light and dark mode. */
const ART: Record<string, () => React.ReactNode> = {
  welcome: () => <>
    <circle cx="92" cy="112" r="46" fill={C.c} opacity=".16" /><circle cx="268" cy="112" r="46" fill={C.b} opacity=".16" />
    <text x="92" y="106" textAnchor="middle" style={{ font: "700 15px var(--font-display, system-ui)", fill: "var(--ink)" }}>BRL</text><text x="92" y="126" textAnchor="middle" style={{ font: "500 11px system-ui", fill: "var(--ink3)" }}>{T("Brasil", "Brazil", "巴西")}</text>
    <text x="268" y="106" textAnchor="middle" style={{ font: "700 15px var(--font-display, system-ui)", fill: "var(--ink)" }}>CNY</text><text x="268" y="126" textAnchor="middle" style={{ font: "500 11px system-ui", fill: "var(--ink3)" }}>{T("China", "China", "中国")}</text>
    <path d="M140 112 C 170 70, 190 70, 220 112" fill="none" stroke={C.a} strokeWidth="3" strokeDasharray="6 6" className="tut-flow" />
    <circle cx="180" cy="80" r="17" fill="var(--brand)" /><text x="180" y="86" textAnchor="middle" style={{ font: "800 16px system-ui", fill: "var(--brand-ink)" }}>N</text>
    <g transform="translate(152 150)">{card(0, 0, 56, 30, <text x="28" y="20" textAnchor="middle" style={{ font: "700 12px system-ui", fill: "var(--ink)" }}>USD</text>)}</g>
  </>,
  overview: () => <>
    {[0, 1, 2, 3].map((i) => card(24 + i * 80, 26, 70, 52, <>{bar(34 + i * 80, 40, 30)}<rect x={34 + i * 80} y={54} width={44} height={12} rx={4} fill={[C.c, C.a, C.b, C.e][i]} opacity=".85" /></>, i))}
    {card(24, 92, 190, 108, <>{[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={42 + i * 24} y={178 - [30, 46, 38, 56, 44, 62, 70][i]} width={14} height={[30, 46, 38, 56, 44, 62, 70][i]} rx={3} fill={i === 6 ? C.b : C.a} />)}</>)}
    {card(226, 92, 110, 108, <>{[0, 1, 2].map((i) => <g key={i}><circle cx={242} cy={116 + i * 28} r={6} fill={[C.f, C.d, C.c][i]} />{bar(254, 113 + i * 28, 66 - i * 10)}</g>)}</>)}
  </>,
  pay: () => <>
    <rect x="124" y="14" width="112" height="196" rx="20" fill="var(--panel)" stroke="var(--line2)" strokeWidth="2" />
    {bar(162, 26, 36, "var(--line2)", 5)}
    <text x="140" y="62" style={{ font: "500 10px system-ui", fill: "var(--ink3)" }}>USD</text><text x="140" y="82" style={{ font: "700 18px system-ui", fill: "var(--ink)" }}>10,000</text>
    {[0, 1, 2].map((i) => <g key={i}><circle cx="146" cy={110 + i * 24} r="7" fill={i < 2 ? C.c : "var(--line2)"} />{bar(160, 107 + i * 24, 56 - i * 8)}</g>)}
    <rect x="138" y="176" width="84" height="22" rx="11" fill="var(--ink)" /><text x="180" y="191" textAnchor="middle" style={{ font: "600 10px system-ui", fill: "var(--bg)" }}>Pix · Face ID</text>
    <circle cx="60" cy="70" r="24" fill={C.c} opacity=".18" /><text x="60" y="75" textAnchor="middle" style={{ font: "700 12px system-ui", fill: "var(--ink)" }}>Pix</text>
    <circle cx="300" cy="150" r="24" fill={C.b} opacity=".18" /><text x="300" y="155" textAnchor="middle" style={{ font: "700 12px system-ui", fill: "var(--ink)" }}>¥</text>
    <path d="M84 74 L118 92 M242 138 L276 148" stroke="var(--ink3)" strokeWidth="1.5" strokeDasharray="3 4" />
  </>,
  console: () => <>
    {card(22, 30, 140, 150, <>{bar(36, 46, 70)}{[0, 1, 2, 3].map((i) => <g key={i}>{bar(36, 70 + i * 24, 96 - i * 12, i === 0 ? C.d : "var(--line2)", 8)}</g>)}</>)}
    <circle cx="214" cy="70" r="22" fill={C.a} opacity=".2" /><text x="214" y="76" textAnchor="middle" style={{ font: "700 14px system-ui", fill: "var(--ink)" }}>李</text>
    <circle cx="300" cy="70" r="22" fill={C.e} opacity=".2" /><text x="300" y="76" textAnchor="middle" style={{ font: "700 14px system-ui", fill: "var(--ink)" }}>陈</text>
    <path d="M238 70 H276" stroke="var(--ink3)" strokeWidth="2" markerEnd="url(#ah)" />
    <text x="214" y="112" textAnchor="middle" style={{ font: "500 10.5px system-ui", fill: "var(--ink3)" }}>{T("propõe", "proposes", "提出")}</text>
    <text x="300" y="112" textAnchor="middle" style={{ font: "500 10.5px system-ui", fill: "var(--ink3)" }}>{T("aprova", "approves", "批准")}</text>
    <circle cx="257" cy="160" r="26" fill="var(--ok-fill)" /><path d="M245 160 l8 8 l15 -16" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  risk: () => <>
    {card(20, 22, 200, 180, <>
      <path d="M36 150 L70 132 L100 140 L128 112 L150 118" fill="none" stroke={C.f} strokeWidth="3" strokeLinejoin="round" />
      <path d="M150 118 L204 80 L204 152 Z" fill={C.f} opacity=".18" /><path d="M150 118 L204 100 L204 132 Z" fill={C.f} opacity=".3" />
      <path d="M150 118 L204 116" stroke={C.f} strokeWidth="3" strokeDasharray="5 4" />
      <line x1="150" x2="150" y1="40" y2="186" stroke="var(--ink3)" strokeDasharray="2 3" />{bar(36, 40, 60)}
    </>)}
    {card(232, 22, 108, 84, <><path d="M250 92 A36 36 0 0 1 322 92" fill="none" stroke="var(--sunk)" strokeWidth="9" strokeLinecap="round" /><path d="M250 92 A36 36 0 0 1 300 60" fill="none" stroke="var(--hot-fill)" strokeWidth="9" strokeLinecap="round" /><text x="286" y="90" textAnchor="middle" style={{ font: "700 15px system-ui", fill: "var(--ink)" }}>63%</text></>)}
    {card(232, 118, 108, 84, <>{[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => <rect key={r + "-" + c} x={246 + c * 20} y={130 + r * 16} width={16} height={12} rx={3} fill={(r + c) > 4 ? "var(--hot-fill)" : (r + c) > 2 ? "var(--warn-fill)" : "var(--ok-fill)"} opacity=".85" />))}</>)}
  </>,
  ask: () => <>
    {card(30, 26, 190, 56, <>{bar(46, 44, 120)}{bar(46, 58, 80)}</>)}
    <rect x="120" y="96" width="200" height="56" rx="14" fill="var(--ink)" /><rect x="138" y="114" width="120" height="7" rx="3.5" fill="var(--bg)" opacity=".7" /><rect x="138" y="128" width="80" height="7" rx="3.5" fill="var(--bg)" opacity=".5" />
    <rect x="30" y="168" width="104" height="34" rx="17" fill="var(--s1-soft)" />
    <path d="M48 180 h5 l7 -6 v22 l-7 -6 h-5 z" fill={C.a} />
    {[0, 1, 2, 3].map((i) => <rect key={i} x={72 + i * 8} y={185 - [6, 12, 8, 14][i] / 2} width="4" height={[6, 12, 8, 14][i]} rx="2" fill={C.a} className="tut-eq" style={{ animationDelay: i * 0.15 + "s" }} />)}
    <text x="232" y="192" style={{ font: "600 12px system-ui", fill: "var(--s7)" }}>✦ Claude</text>
  </>,
  menu: () => <>
    {card(22, 18, 96, 188, <>{[0, 1, 2, 3, 4, 5].map((i) => <g key={i}><rect x="34" y={36 + i * 26} width="12" height="12" rx="3" fill={i === 0 ? "var(--brand)" : "var(--line2)"} />{bar(52, 39 + i * 26, 50 - (i % 3) * 8)}</g>)}</>)}
    {card(132, 18, 206, 40, <><rect x="144" y="28" width="120" height="20" rx="6" fill="var(--sunk)" /><text x="154" y="42" style={{ font: "500 10.5px system-ui", fill: "var(--ink3)" }}>{T("Buscar", "Search", "搜索")}</text><rect x="276" y="28" width="50" height="20" rx="6" fill="var(--sunk)" /><text x="301" y="42" textAnchor="middle" style={{ font: "600 10.5px system-ui", fill: "var(--ink2)" }}>⌘K</text></>)}
    {card(132, 72, 206, 60, <>{["PT", "EN", "中文"].map((l, i) => <g key={l}><rect x={146 + i * 62} y="88" width="54" height="28" rx="8" fill={i === 0 ? "var(--ink)" : "var(--sunk)"} /><text x={173 + i * 62} y="106" textAnchor="middle" style={{ font: "600 11px system-ui", fill: i === 0 ? "var(--bg)" : "var(--ink2)" }}>{l}</text></g>)}</>)}
    {card(132, 146, 206, 60, <>{["1", "2", "3", "4", "5", "6"].map((n, i) => <g key={n}><rect x={146 + i * 31} y="162" width="24" height="28" rx="6" fill="var(--sunk)" stroke="var(--line2)" /><text x={158 + i * 31} y="181" textAnchor="middle" style={{ font: "600 11px system-ui", fill: "var(--ink2)" }}>{n}</text></g>)}</>)}
  </>,
};

const STEPS: { art: string; go?: Page; t: L3; d: L3; goal: L3 }[] = [
  { art: "welcome", t: ["Bem-vindo à NexaPay", "Welcome to NexaPay", "欢迎使用 NexaPay"], d: ["Uma carteira empresarial para pagar fornecedores na China tão fácil quanto um Pix: reais entram, dólar ou yuan saem, e um console acompanha cada passo.", "A business wallet that makes paying suppliers in China as easy as Pix: reais in, dollars or yuan out, with a console watching every step.", "一个企业钱包，让向中国供应商付款像 Pix 一样简单：雷亚尔入账，美元或人民币付出，控制台全程监督。"], goal: ["Em 1 minuto você aprende onde fica cada coisa.", "In one minute you'll learn where everything is.", "一分钟了解各功能所在位置。"] },
  { art: "overview", go: "overview", t: ["Comece o dia pela visão geral", "Start each day on the overview", "每天从总览开始"], d: ["Os números de hoje, por moeda, e a lista do que precisa de alguém, em ordem de urgência.", "Today's numbers by currency, and the list of what needs someone, in order of urgency.", "按币种显示的今日数据，以及按紧急程度排序的待办清单。"], goal: ["Toque em qualquer cartão para ir direto ao módulo certo.", "Tap any card to jump straight to the right module.", "点击任意卡片即可直达对应模块。"] },
  { art: "pay", go: "buyer", t: ["Faça um pagamento como cliente", "Make a payment as a customer", "以客户身份完成付款"], d: ["No app do comprador: aporte por Pix, escolha o fornecedor e a moeda, confira a cotação e confirme.", "In the buyer app: fund by Pix, pick the supplier and currency, check the quote and confirm.", "在买方应用中：Pix 入金，选择供应商和币种，确认报价后付款。"], goal: ["Cada pagamento aparece na hora no console.", "Every payment shows up in the console instantly.", "每笔付款都会即时出现在控制台。"] },
  { art: "console", go: "console", t: ["Opere com duas pessoas", "Operate with two people", "双人复核操作"], d: ["No console você revisa empresas, pagamentos, exceções e limites. Decisões importantes exigem uma segunda pessoa.", "In the console you review businesses, payments, exceptions and limits. Important decisions need a second person.", "在控制台审核企业、付款、异常和限额。重要决定需要第二人复核。"], goal: ["Troque de operador no topo para testar quem pode aprovar.", "Switch operator at the top to test who can approve.", "在顶部切换操作员，测试谁可以审批。"] },
  { art: "risk", go: "risk", t: ["Veja para onde o risco vai", "See where risk is heading", "了解风险走向"], d: ["Gráficos, fórmulas, a matriz de risco e uma previsão com IA com tendência, chances e cenários.", "Charts, formulas, the risk matrix and an AI forecast with trend, odds and scenarios.", "图表、公式、风险矩阵，以及含趋势、概率和情景的 AI 预测。"], goal: ["Os maiores riscos ficam no topo; comece por eles.", "The biggest risks are at the top; start with them.", "最大风险位于顶部，请优先处理。"] },
  { art: "ask", t: ["Pergunte e ouça", "Ask and listen", "提问与收听"], d: ["O assistente responde qualquer pergunta sobre os números. Em cada seção, o botão Ouvir explica para que ela serve.", "The assistant answers any question about the numbers. In every section, the Listen button explains what it's for.", "助手可回答任何关于数据的问题。每个版块的“收听”按钮会讲解其用途。"], goal: ["Abra o assistente com a tecla / ou pelo menu.", "Open the assistant with the / key or from the menu.", "按 / 键或通过菜单打开助手。"] },
  { art: "menu", t: ["Tudo no menu lateral", "Everything in the side menu", "一切都在侧边菜单"], d: ["Páginas, módulos e ferramentas ficam no menu à esquerda. Busque com ⌘K, troque o idioma e use as teclas 1 a 6.", "Pages, modules and tools live in the left menu. Search with ⌘K, switch language and use keys 1 to 6.", "页面、模块和工具都在左侧菜单。用 ⌘K 搜索、切换语言，并可使用 1 至 6 键。"], goal: ["Você pode rever este guia em Guia rápido.", "You can see this guide again under Quick guide.", "可在“快速指南”中再次查看本指南。"] },
];

STEPS.forEach((s) => addNarr("t-" + s.art, () => [s.t[0] + ". " + s.d[0] + " " + s.goal[0], s.t[1] + ". " + s.d[1] + " " + s.goal[1], s.t[2] + "。" + s.d[2] + s.goal[2]]));

export default function Tour() {
  const { UI } = useApp();
  const i = Math.max(0, Math.min(UI.tour, STEPS.length - 1)), s = STEPS[i], last = i === STEPS.length - 1;
  const close = (to?: Page) => { markSeen(); setUI({ tour: -1 }); if (to) go({ page: to }); };
  const next = () => (last ? close("overview") : setUI({ tour: i + 1 }));
  const back = () => i > 0 && setUI({ tour: i - 1 });
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") back(); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });
  React.useEffect(() => { ref.current?.querySelector<HTMLButtonElement>("[data-next]")?.focus(); }, [i]);
  return (
    <div className="fixed inset-0 z-[300] flex items-end justify-center bg-[rgba(10,10,10,.55)] p-0 backdrop-blur-[3px] sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="tut-t">
      <div ref={ref} key={i} className="relative flex max-h-[100dvh] w-full max-w-[880px] animate-rise flex-col overflow-hidden rounded-t-3xl bg-panel shadow-pop sm:rounded-3xl md:flex-row">
        <div className="relative flex flex-none items-center justify-center bg-sunk px-6 pb-4 pt-12 md:w-[46%] md:py-10">
          <svg viewBox="0 0 360 224" className="w-full max-w-[380px]" aria-hidden="true">
            <defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink3)" /></marker></defs>
            {ART[s.art]()}
          </svg>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] font-semibold text-ink3">{T("Passo ", "Step ", "第 ") + (i + 1) + T(" de ", " of ", " / ") + STEPS.length + T("", "", " 步")}</span>
            <button type="button" onClick={() => close()} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line2 px-3.5 text-[13px] font-semibold text-ink2 transition hover:border-ink hover:text-ink">{T("Pular tutorial", "Skip tutorial", "跳过教程")}<X className="h-3.5 w-3.5" /></button>
          </div>
          <h2 id="tut-t" className="mt-5 text-[clamp(22px,3vw,30px)] font-bold leading-tight [text-wrap:balance]">{TA(s.t)}</h2>
          <Listen key={"t-" + s.art} k={"t-" + s.art} className="mt-3 self-start" />
          <p className="mt-3 text-[15.5px] leading-relaxed text-ink2">{TA(s.d)}</p>
          <p className="mt-4 flex items-start gap-2.5 rounded-xl bg-brand-soft px-3.5 py-3 text-[14px] font-medium leading-snug"><span className="mt-[3px] grid h-4 w-4 flex-none place-items-center rounded-full bg-brand text-[10px] font-bold text-brand-ink">✓</span>{TA(s.goal)}</p>
          {i === 0 && <div className="mt-4 flex items-center gap-3 text-[13px] text-ink3">{T("Idioma", "Language", "语言")}<LangSwitch /></div>}
          {s.go && <button type="button" onClick={() => close(s.go)} className="mt-3 self-start text-[13.5px] font-semibold text-ink2 underline-offset-4 hover:text-ink hover:underline">{T("Ir para esta parte agora →", "Go to this part now →", "立即前往此部分 →")}</button>}
          <div className="mt-auto flex items-center justify-between gap-3 pt-7">
            <div className="flex gap-1.5" aria-hidden="true">{STEPS.map((_, j) => <button key={j} type="button" tabIndex={-1} onClick={() => setUI({ tour: j })} className={cn("h-2 rounded-full transition-all", j === i ? "w-6 bg-ink" : "w-2 bg-line2 hover:bg-ink3")} />)}</div>
            <div className="flex gap-2">
              {i > 0 && <button type="button" onClick={back} aria-label={T("Voltar", "Back", "上一步")} className="grid h-11 w-11 place-items-center rounded-full border border-line2 text-ink2 hover:border-ink hover:text-ink"><ArrowLeft className="h-4 w-4" /></button>}
              <button type="button" data-next onClick={next} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[14.5px] font-semibold text-bg transition hover:opacity-90">{last ? T("Começar a usar", "Start using it", "开始使用") : i === 0 ? T("Começar", "Let's go", "开始") : T("Próximo", "Next", "下一步")}<ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
