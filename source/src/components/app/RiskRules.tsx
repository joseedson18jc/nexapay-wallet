import { ArrowRight, ExternalLink } from "lucide-react";
import { T, TA } from "@/lib/i18n";
import { go } from "@/lib/store";
import { Btn, Chip, Panel } from "./ui";

/** What the Central Bank's 2026 rules mean for the route: one question to ask per rule, and what to do. Checked 22 Dec 2026. */
type L3 = [string, string, string];
const RULES: { code: string; when: L3; soon?: boolean; q: L3; a: L3; src: [string, string] }[] = [
  {
    code: "BCB 589",
    when: ["Desde 6 nov 2026", "Since 6 Nov 2026", "自 2026 年 11 月 6 日起"],
    q: ["O provedor de cripto é autorizado?", "Is the crypto provider authorised?", "加密服务商是否已获授权？"],
    a: ["Só instituições da lista de autorizadas do Banco Central. Pedido em exame conta como não autorizado, salvo parecer jurídico por escrito.", "Only institutions on the Central Bank’s authorised list. A request under review counts as not authorised, unless counsel clears it in writing.", "只使用央行已授权名单上的机构。审批中的申请视为未获授权，除非有律师的书面意见。"],
    src: ["Central Bank vote 108/2026", "https://normativos.bcb.gov.br/Votos/BCB/2026108/Voto_do_BC_108_2026.pdf"],
  },
  {
    code: "BCB 521",
    when: ["Desde 2 fev 2026", "Since 2 Feb 2026", "自 2026 年 2 月 2 日起"],
    q: ["O pagamento cabe no teto?", "Is the payment within the cap?", "付款是否在上限之内？"],
    a: ["Até US$ 100.000 por pagamento em stablecoin quando quem recebe não é autorizado em câmbio. Acima disso: câmbio por banco ou corretora, ou recusar.", "Up to US$100,000 per stablecoin payment when the receiver is not FX-authorised. Above that: a bank or broker FX contract, or decline.", "收款方未获外汇许可时，每笔稳定币付款上限 10 万美元。超过上限：通过银行或经纪商办理外汇，或拒绝。"],
    src: ["Finsiders", "https://finsidersbrasil.com.br/?p=351149"],
  },
  {
    code: "BCB 561",
    when: ["Desde 1 out 2026", "Since 1 Oct 2026", "自 2026 年 10 月 1 日起"],
    q: ["Alguma perna é eFX?", "Is any leg an eFX service?", "是否有环节属于 eFX？"],
    a: ["Se for, ela não pode ser liquidada com ativos virtuais. Peça ao parceiro, por escrito, qual rota legal ele usa.", "If so, it may not be settled with virtual assets. Ask the partner in writing which legal route it uses.", "如属于，则不得用虚拟资产结算。请合作方书面说明其使用的法律路径。"],
    src: ["Machado Meyer", "https://www.machadomeyer.com.br/inteligencia-juridica/bancario-seguros-e-financeiro/banco-central-altera-regras-do-efx"],
  },
  {
    code: "BCB 584", soon: true,
    when: ["A partir de 1 jan 2027", "From 1 Jan 2027", "自 2027 年 1 月 1 日起"],
    q: ["O prazo prometido aguenta uma retenção?", "Can the promised delivery time absorb a hold?", "承诺的到账时间能否承受冻结？"],
    a: ["Cripto enviada a empresa de cripto no exterior ou a carteira de autocustódia fica retida por até 24 horas quando o envio, ou o total do cliente no dia, passa de US$ 10.000. Haverá também registro diário de fraudes.", "Crypto sent to a crypto firm abroad or a self-custody wallet is held for up to 24 hours when the transfer, or the client’s total that day, passes US$10,000. Daily fraud records also start.", "向境外加密机构或自托管钱包转出加密资产时，若单笔或客户当日合计超过 1 万美元，将被冻结最长 24 小时。同时开始每日欺诈记录。"],
    src: ["Conjur", "https://conjur.com.br/2026-ago-14/bc-amplia-prevencao-de-fraude-sem-uniformizar-controle-sobre-ativos/"],
  },
];

export function RiskRules() {
  return (
    <section id="s-bcb" className="mb-6 scroll-mt-28" aria-labelledby="s-bcb-t">
      <Panel>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="s-bcb-t" className="text-[19px] font-bold">{T("Regras do Banco Central para a rota", "Central Bank rules for the route", "央行对付款路径的规定")}</h2>
            <p className="mt-0.5 text-[13.5px] text-ink2">{T("Quatro perguntas antes de cada pagamento.", "Four questions before each payment.", "每笔付款前的四个问题。")}</p>
          </div>
          <Btn sm onClick={() => go({ page: "fxintel", tab: "rules" })}>{T("Ver as regras no FX Intel", "See the rules in FX Intel", "在外汇情报中查看规则")}<ArrowRight className="h-3.5 w-3.5" /></Btn>
        </div>
        <ul className="grid gap-3 md:grid-cols-2">
          {RULES.map((r) => (
            <li key={r.code} className="rounded-xl border border-line bg-sunk p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[13px] font-semibold text-ink2">{r.code}</span><Chip tone={r.soon ? "warn" : ""}>{TA(r.when)}</Chip></div>
              <h3 className="mt-2 text-[15px] font-bold leading-snug">{TA(r.q)}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink2">{TA(r.a)}</p>
              <a href={r.src[1]} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] text-s1 hover:underline"><ExternalLink className="h-3 w-3" />{r.src[0]}</a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[12.5px] leading-relaxed text-ink3">{T(
          "A regra para pedidos em exame é uma leitura cautelosa, não uma decisão do Banco Central. Confirme cada ponto com o jurídico. Conferido em 22/12/2026.",
          "The rule for requests under review is a cautious reading, not a Central Bank ruling. Confirm each point with counsel. Checked on 22 Dec 2026.",
          "关于审批中申请的规则是谨慎解读，并非央行裁定。请逐条与律师确认。核对日期：2026-12-22。")}</p>
      </Panel>
    </section>
  );
}
