import React from "react";
import { LayoutGrid, Smartphone, SlidersHorizontal, ShieldCheck, MessageSquare, FileText, Presentation, Database, CircleHelp, BookOpen, Activity, KeyRound, Radar, Target, Flag, Newspaper } from "lucide-react";
import { setLang, setUI, type Page } from "@/lib/store";
import { getLang, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const NAV: { page: Page; icon: React.ComponentType<{ className?: string }>; l: [string, string, string]; sub: [string, string, string] }[] = [
  { page: "overview", icon: LayoutGrid, l: ["Visão geral", "Overview", "运营总览"], sub: ["Operação de hoje", "Today's operation", "今日运营"] },
  { page: "case", icon: BookOpen, l: ["O caso", "The case", "项目背景"], sub: ["Corredor, problema e Pix", "Corridor, problem and Pix", "通道、问题与 Pix"] },
  { page: "buyer", icon: Smartphone, l: ["Fase 1 · Pagar", "Phase 1 · Pay", "阶段一 · 支付"], sub: ["App do comprador", "Buyer app", "买方应用"] },
  { page: "console", icon: SlidersHorizontal, l: ["Console", "Console", "控制台"], sub: ["11 módulos", "11 modules", "11 个模块"] },
  { page: "risk", icon: Activity, l: ["Análise de risco", "Risk analytics", "风险分析"], sub: ["Gráficos, fórmulas e matriz", "Charts, formulas and matrix", "图表、公式与矩阵"] },
  { page: "radar", icon: Radar, l: ["Radar de clientes", "Prospect radar", "客户雷达"], sub: ["ICP e empresas-alvo", "ICP and target companies", "ICP 与目标企业"] },
  { page: "phases", icon: ShieldCheck, l: ["Fases 2 e 3", "Phases 2 and 3", "阶段二与三"], sub: ["Escrow e crédito", "Escrow and credit", "托管与融资"] },
  { page: "gtm", icon: Target, l: ["Estratégia GTM", "GTM Strategy", "GTM 策略"], sub: ["Entrada no Brasil e parceria BS2", "Brazil entry and BS2 partnership", "进入巴西与 BS2 合作"] },
  { page: "ninety", icon: Flag, l: ["Os 90 dias do José", "José’s first 90 days", "José 的前 90 天"], sub: ["Rota, metas e diretores", "Route, goals and director targets", "路线、目标与董事目标"] },
  { page: "magazine", icon: Newspaper, l: ["NexMagazine News", "NexMagazine News", "NexMagazine News"], sub: ["A revista da NexaPay", "NexaPay's company magazine", "NexaPay 公司杂志"] },
];
export const TOOLS = [
  { k: "assistant", icon: MessageSquare, l: ["Assistente", "Assistant", "助手"], kbd: "/" },
  { k: "brief", icon: FileText, l: ["Briefing do dia", "Daily briefing", "每日简报"] },
  { k: "deck", icon: Presentation, l: ["Apresentar", "Present", "演示"] },
  { k: "ai", icon: KeyRound, l: ["Configurações de IA", "AI settings", "AI 设置"] },
  { k: "data", icon: Database, l: ["Dados de demonstração", "Demo data", "演示数据"] },
  { k: "tour", icon: CircleHelp, l: ["Guia rápido", "Quick guide", "快速指南"] },
] as const;
export function openTool(k: string) {
  if (k === "deck") setUI({ deck: true, slide: 0, dlg: null });
  else if (k === "tour") setUI({ tour: 0, dlg: null });
  else setUI({ dlg: k as "assistant" | "brief" | "data" | "ai" });
}

export function LangSwitch({ className }: { className?: string }) {
  const l = getLang();
  return (
    <div role="group" aria-label="语言 / Language / Idioma" className={cn("inline-flex rounded-lg bg-sunk p-0.5", className)}>
      {([["zh", "中文"], ["en", "EN"], ["pt", "PT"]] as [Lang, string][]).map(([k, t]) => (
        <button key={k} type="button" aria-pressed={l === k} onClick={() => setLang(k)} lang={k === "zh" ? "zh-CN" : undefined}
          className={cn("min-w-[38px] rounded-md px-2 py-1 text-[12.5px] font-medium", l === k ? "bg-panel text-ink ring-1 ring-line" : "text-ink2 hover:text-ink")}>{t}</button>
      ))}
    </div>
  );
}

