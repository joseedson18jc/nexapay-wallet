import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA } from "@/lib/i18n";
import { Chip, Panel } from "./ui";
import { Listen } from "../Listen";

/** Slide 2 of the review deck "Onboarding and Risk Upgrade" (Dec 2026): the reviewer's verdict on the v5 summary. */
type L3 = [string, string, string];

// Reviewer's rating of each control area in the v5 summary: 3 strong, 2 partial, 1 weak.
const BARS: [L3, number][] = [
  [["Fluxo de pagamento", "Payment flow", "支付流程"], 3],
  [["Console de operações", "Operations console", "运营控制台"], 3],
  [["Licenças dos parceiros", "Partner licensing", "合作方牌照"], 2],
  [["KYB do comprador", "Buyer KYB", "买方 KYB"], 2],
  [["Regras de fraude", "Fraud rules", "反欺诈规则"], 2],
  [["Verificação do vendedor", "Seller verification", "卖方验证"], 1],
  [["Testes dos documentos", "Trade-document tests", "贸易单据检验"], 1],
  [["Desenho de crédito", "Credit risk design", "信用风险设计"], 1],
];

const KEEP: L3[] = [
  ["Limites por pagamento, dia e mês, por nível", "Limits per payment, day and month, by tier", "按等级设定单笔、每日和每月限额"],
  ["Três regras de risco ativas", "Three live risk rules", "三条已上线的风险规则"],
  ["Segundo revisor para KYB de alto risco", "Second reviewer for high-risk KYB", "高风险 KYB 需第二审核人"],
  ["Documentos faltando cancelam e estornam", "Missing documents cancel and refund", "缺少单据即取消并退款"],
];

const FIX: L3[] = [
  ["Os níveis definem limites, não verificações", "Tiers set limits, not checks", "等级只设限额，不设核查"],
  ["Seller ID sem verificação declarada", "A Seller ID with no stated verification", "卖方 ID 未说明如何验证"],
  ["Documentos coletados, não cruzados", "Documents collected, not cross-checked", "单据已收集，但未交叉核对"],
  ["Regras, mas sem score de risco nem modelo de crédito", "Rules, but no risk score or credit model", "有规则，但没有风险评分或信用模型"],
  ["Rota não conferida com as regras do BCB de 2026", "Route unchecked against 2026 BCB rules", "路由尚未对照 2026 年巴西央行新规核查"],
];

const DECK_URL = "https://claude.ai/artifact/PizSqYmfpnbQ1hH4BfaPNz";

export function RiskVerdict() {
  const total = BARS.reduce((s, b) => s + b[1], 0), max = 3 * BARS.length, cov = Math.round((total / max) * 100);
  return (
    <section id="s-verdict" className="mb-6 scroll-mt-28" aria-labelledby="s-verdict-t">
      <Panel className="relative overflow-hidden border-2 border-brand">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12px] font-bold uppercase tracking-[.14em] text-s1">{T("O veredito · revisão de risco", "The verdict · risk review", "结论 · 风险审查")}</p>
            <h2 id="s-verdict-t" className="fig mt-1 text-[clamp(20px,2.4vw,26px)] font-bold leading-tight [text-wrap:balance]">{T("O fluxo de pagamento é sólido. A camada de risco é fina.", "The payment flow is sound. The risk layer is thin.", "支付流程稳健，风险层薄弱。")}</h2>
            <Listen k="r-verdict" className="mt-3" />
          </div>
          <a href={DECK_URL} target="_blank" rel="noopener noreferrer" className="inline-flex flex-none items-center gap-1.5 rounded-full border border-line2 bg-panel px-3.5 py-1.5 text-[13px] font-semibold text-ink2 transition hover:border-ink hover:text-ink">
            {T("Abrir o deck completo", "Open the full deck", "打开完整演示文稿")}<ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="rounded-xl border border-line bg-sunk p-4">
            <h3 className="mb-3 text-[15px] font-bold">{T("Cobertura de controles no resumo v5", "Control coverage in the v5 summary", "v5 摘要中的控制覆盖度")}</h3>
            <ul className="space-y-2">
              {BARS.map(([l, v], i) => (
                <li key={l[1]} className="grid grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)_1.25rem] items-center gap-3 text-[13.5px]">
                  <span className="truncate text-ink2" title={TA(l)}>{TA(l)}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
                    <span className={cn("nxp-grow block h-full rounded-full", v === 1 ? "bg-warn-fill" : "bg-s1")} style={{ width: (v / 3) * 100 + "%", animationDelay: i * 70 + "ms" }} />
                  </span>
                  <b className="fig text-right" aria-label={T("nota " + v + " de 3", "score " + v + " of 3", "得分 " + v + "/3")}>{v}</b>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="fig text-[40px] font-bold leading-none">{cov}%</span>
              <span className="text-[13.5px] font-semibold text-ink2">{T("Cobertura", "Coverage", "覆盖度")} = Σ {T("notas", "score", "得分")} ÷ (3 × {BARS.length}) = {total} ÷ {max}</span>
            </div>
            <p className="mt-3 rounded-lg bg-panel px-3 py-2 text-[13.5px] font-semibold">{T("Risco residual = risco inerente × (1 − eficácia dos controles)", "Residual risk = inherent risk × (1 − control effectiveness)", "剩余风险 = 固有风险 × (1 − 控制有效性)")}</p>
          </div>

          <div className="grid content-start gap-3">
            <div className="rounded-xl border border-line bg-panel p-4">
              <Chip tone="ok">{T("Manter", "Keep", "保留")}</Chip>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-[13.5px] leading-snug text-ink2">{KEEP.map((x) => <li key={x[1]}>{TA(x)}</li>)}</ul>
            </div>
            <div className="rounded-xl border border-line bg-panel p-4">
              <Chip tone="warn">{T("Corrigir", "Fix", "修正")}</Chip>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-[13.5px] leading-snug text-ink2">{FIX.map((x) => <li key={x[1]}>{TA(x)}</li>)}</ul>
            </div>
          </div>
        </div>

        <p className="mt-4 text-[12.5px] leading-relaxed text-ink3">{T(
          "Notas: leitura do revisor sobre o resumo v5 (3 forte, 2 parcial, 1 fraco), não dados da NexaPay. Atualizado e revisado por José Edson da Costa, dezembro de 2026.",
          "Scores: the reviewer's reading of the v5 summary (3 strong, 2 partial, 1 weak), not NexaPay data. Updated and reviewed by José Edson da Costa, December 2026.",
          "评分：审查人对 v5 摘要的评估（3 强、2 部分、1 弱），并非 NexaPay 数据。由 José Edson da Costa 于 2026 年 12 月更新并审核。")}</p>
      </Panel>
    </section>
  );
}
