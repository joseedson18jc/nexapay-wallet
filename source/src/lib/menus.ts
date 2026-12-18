/** Sub-menus of the FX Intel and USDT Wallet pages, kept out of the page chunks so the sidebar can list them. */
import type { L3 } from "./i18n";

export const FXI_MODS: readonly [string, L3][] = [
  ["summary", ["Resumo e ranking", "Summary and ranking", "摘要与排名"]],
  ["charts", ["Gráficos", "Charts", "图表"]],
  ["countries", ["Risco por país", "Country risk", "国家风险"]],
  ["providers", ["Provedores e pessoas", "Providers and people", "服务商与关键人物"]],
  ["compare", ["Comparar critérios", "Compare criteria", "按标准对比"]],
  ["flow", ["Fluxo e parceiros", "Flow and partners", "流程与合作方"]],
  ["rules", ["Regras de 2026", "2026 rules", "2026 年规则"]],
  ["questions", ["Perguntas a enviar", "Questions to send", "待发问题"]],
  ["bench", ["Bancos de reserva", "Backup benches", "备选名单"]],
  ["intel", ["Inteligência ao vivo", "Live intel", "实时情报"]],
  ["feedback", ["Opinião da Wei", "Wei's feedback", "Wei 的意见"]],
  ["codes", ["Códigos e símbolos", "Codes and symbols", "代码与符号"]],
  ["sources", ["Fontes e método", "Sources and method", "来源与方法"]],
];
export const UW_MODS: readonly [string, L3][] = [
  ["overview", ["Visão geral", "Overview", "总览"]],
  ["pay", ["Fase 1 · Pagar", "Phase 1 · Pay", "阶段一 · 支付"]],
  ["kyb", ["Revisão de KYB", "KYB review", "KYB 审核"]],
  ["payments", ["Monitor de pagamentos", "Payment monitor", "付款监控"]],
  ["exc", ["Fila de exceções", "Exceptions queue", "异常队列"]],
  ["fx", ["Câmbio e tarifas", "FX and fees", "汇率与费用"]],
  ["limits", ["Limites e regras", "Limits and rules", "限额与规则"]],
  ["funds", ["Fundos e conciliação", "Funds and reconciliation", "资金与对账"]],
  ["comp", ["Compliance e auditoria", "Compliance and audit", "合规与审计"]],
  ["pool", ["Pool de receita", "Revenue-share pool", "收入分成池"]],
  ["sys", ["Provedores e sistema", "Providers and system", "服务商与系统"]],
  ["phases", ["Fases 2 e 3", "Phases 2 and 3", "阶段二与三"]],
];
