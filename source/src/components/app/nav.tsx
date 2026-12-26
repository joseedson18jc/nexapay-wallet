import React from "react";
import { IAssistant, ICalendar, ICase, IConsole, IData, IDay, IEvent, IFx, IGuide, IMarket, IMilestone, INews, IPanel, IPay, IPhases, IPresent, IRadar, IRisk, ITune, IWallet } from "./navIcons";
import { setLang, setUI, type Page } from "@/lib/store";
import { getLang, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const NAV: { page: Page; icon: React.ComponentType<{ className?: string }>; l: [string, string, string]; sub: [string, string, string] }[] = [
  { page: "overview", icon: IPanel, l: ["Visão geral", "Overview", "运营总览"], sub: ["Operação de hoje", "Today's operation", "今日运营"] },
  { page: "fxintel", icon: IFx, l: ["FX Intel", "FX Intel", "外汇情报"], sub: ["Relatório para a CEO Wei Duan", "Report for CEO Ms. Wei Duan", "致 CEO Wei Duan 女士的报告"] },
  { page: "usdt", icon: IWallet, l: ["Carteira USDT", "USDT Wallet", "USDT 钱包"], sub: ["Novo fluxo: Pix → USDT → repasse", "New flow: Pix → USDT → payout", "新流程：Pix → USDT → 付款"] },
  { page: "case", icon: ICase, l: ["O caso", "The case", "项目背景"], sub: ["Corredor, problema e Pix", "Corridor, problem and Pix", "通道、问题与 Pix"] },
  { page: "buyer", icon: IPay, l: ["Fase 1 · Pagar", "Phase 1 · Pay", "阶段一 · 支付"], sub: ["App do comprador", "Buyer app", "买方应用"] },
  { page: "console", icon: IConsole, l: ["Console", "Console", "控制台"], sub: ["11 módulos", "11 modules", "11 个模块"] },
  { page: "risk", icon: IRisk, l: ["Análise de risco", "Risk analytics", "风险分析"], sub: ["Gráficos, fórmulas e matriz", "Charts, formulas and matrix", "图表、公式与矩阵"] },
  { page: "radar", icon: IRadar, l: ["Radar de clientes", "Prospect radar", "客户雷达"], sub: ["ICP e empresas-alvo", "ICP and target companies", "ICP 与目标企业"] },
  { page: "phases", icon: IPhases, l: ["Fases 2 e 3", "Phases 2 and 3", "阶段二与三"], sub: ["Escrow e crédito", "Escrow and credit", "托管与融资"] },
  { page: "gtm", icon: IMarket, l: ["Estratégia GTM", "GTM Strategy", "GTM 策略"], sub: ["Entrada no Brasil e parceria BS2", "Brazil entry and BS2 partnership", "进入巴西与 BS2 合作"] },
  { page: "events", icon: IEvent, l: ["Eventos", "Events", "活动"], sub: ["Feiras, conferências e jantares", "Fairs, conferences and dinners", "展会、会议与晚宴"] },
  { page: "calendar", icon: ICalendar, l: ["Calendário 2027", "2027 year calendar", "2027 年日历"], sub: ["Feriados e folgas do José", "Holidays and José's days off", "节假日与 José 的休息日"] },
  { page: "ninety", icon: IMilestone, l: ["Os 90 dias do José", "José’s first 90 days", "José 的前 90 天"], sub: ["Plano com o BS2, pilotos e metas", "BS2 plan, pilots and director targets", "BS2 计划、试点与董事目标"] },
  { page: "magazine", icon: INews, l: ["NexMagazine News", "NexMagazine News", "NexMagazine News"], sub: ["A revista da NexaPay", "NexaPay's company magazine", "NexaPay 公司杂志"] },
];
/** The menu in four groups, each with its own icon colour. The order of NAV stays, because keys 1 to 0 open its first ten pages. */
export const NAV_GROUPS: { l: [string, string, string]; c: string; pages: Page[] }[] = [
  { l: ["Operação", "Operations", "运营"], c: "#4285F4", pages: ["overview", "console", "usdt", "buyer", "risk"] },
  { l: ["Mercado", "Market", "市场"], c: "#34A853", pages: ["fxintel", "radar", "gtm", "events"] },
  { l: ["NexaPay", "NexaPay", "NexaPay"], c: "#EA4335", pages: ["case", "phases", "calendar", "ninety", "magazine"] },
];
export const TOOLS_COLOR = "#FBBC05";
export const TOOLS = [
  { k: "assistant", icon: IAssistant, l: ["Assistente", "Assistant", "助手"], kbd: "/" },
  { k: "brief", icon: IDay, l: ["Briefing do dia", "Daily briefing", "每日简报"] },
  { k: "deck", icon: IPresent, l: ["Apresentar", "Present", "演示"] },
  { k: "ai", icon: ITune, l: ["Configurações de IA", "AI settings", "AI 设置"] },
  { k: "data", icon: IData, l: ["Dados de demonstração", "Demo data", "演示数据"] },
  { k: "tour", icon: IGuide, l: ["Guia rápido", "Quick guide", "快速指南"] },
] as const;
export function openTool(k: string) {
  if (k === "deck") setUI({ deck: true, slide: 0, dlg: null });
  else if (k === "tour") setUI({ tour: 0, dlg: null });
  else setUI({ dlg: k as "assistant" | "brief" | "data" | "ai" });
}

export function LangSwitch({ className }: { className?: string }) {
  const l = getLang();
  return (
    <div role="group" aria-label="语言 / Language / Idioma" className={cn("inline-flex gap-1", className)}>
      {([["zh", "中文"], ["en", "EN"], ["pt", "PT"]] as [Lang, string][]).map(([k, t]) => (
        <button key={k} type="button" aria-pressed={l === k} onClick={() => setLang(k)} lang={k === "zh" ? "zh-CN" : undefined}
          className={cn("h-10 min-w-[44px] rounded-full px-2.5 text-[14px] font-semibold", l === k ? "border-[1.5px] border-brand-ink bg-brand text-brand-ink" : "text-ink hover:bg-sunk")}>{t}</button>
      ))}
    </div>
  );
}

