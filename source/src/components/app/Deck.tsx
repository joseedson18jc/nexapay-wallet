import React from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, money } from "@/lib/i18n";
import { quoteFund, quotePay } from "@/lib/data";
import { BSTEPS, MODS } from "@/lib/data";
import { app, setUI, useApp } from "@/lib/store";
import { POOL_PREV, overview } from "@/lib/domain";

const Box = ({ t, p, dark }: { t: string; p: string; dark?: boolean }) => (
  <div className={cn("rounded-xl p-[max(12px,1.4cqw)]", dark ? "bg-white/10" : "bg-sunk")}>
    <b className="block font-display text-[max(16px,2cqw)] font-bold">{t}</b>
    <p className={cn("mt-1 text-[max(13px,1.6cqw)] leading-snug", dark ? "text-white/75" : "text-ink2")}>{p}</p>
  </div>
);
const Eyebrow = ({ children, dark }: { children: React.ReactNode; dark?: boolean }) => <div className={cn("text-[max(12px,1.35cqw)] font-medium", dark ? "text-brand" : "text-ink3")}>{children}</div>;
const H = ({ children }: { children: React.ReactNode }) => <h2 className="mb-[2.2cqw] mt-[0.6cqw] max-w-[28ch] text-[max(24px,4.1cqw)] font-bold leading-[1.06] [text-wrap:balance]">{children}</h2>;
const Key = ({ children, dark }: { children: React.ReactNode; dark?: boolean }) => <div className={cn("mt-[1.6cqw] rounded-xl border-l-4 border-brand p-[max(12px,1.3cqw)] text-[max(14px,1.8cqw)] font-medium leading-snug", dark ? "bg-white/10" : "bg-brand-soft")}>{children}</div>;

type Slide = { dark?: boolean; body: React.ReactNode };
function slides(): Slide[] {
  const o = overview(), q = quoteFund(app.S, 50000, "USD"), qc = quotePay(app.S, "CNY", 70000), pool = POOL_PREV.reduce((a, r) => a + r.fee + r.fx - r.cost, 0);
  return [
    { dark: true, body: <div className="flex h-full flex-col justify-end">
      <Eyebrow dark>NexaPay · TRADING WALLET</Eyebrow>
      <h2 className="mt-2 text-[max(30px,5.4cqw)] font-bold leading-[1.02]">{T("Uma carteira empresarial", "A business wallet", "企业钱包")}<br />{T("para o comércio China–Brasil", "for China–Brazil trade", "服务中巴贸易")}</h2>
      <p className="mt-3 max-w-[40ch] text-[max(16px,2cqw)] text-white/80">{T("Pagar um fornecedor na China tão fácil quanto pagar com Pix.", "Paying a supplier in China as easy as paying with Pix.", "向中国供应商付款像用 Pix 一样简单。")}</p>
      <div className="mt-[3cqw] flex flex-wrap gap-x-[4cqw] gap-y-3">
        {[["USD 171 bn", T("comércio China–Brasil, 2025", "China–Brazil trade, 2025", "2025 年中巴贸易")], ["25.3%", T("das importações do Brasil", "of Brazil's imports", "巴西进口占比")], ["BRL · USD · CNY", T("uma conta", "one account", "一个账户")]].map(([b, s]) => (
          <div key={b}><b className="fig block text-[max(22px,3cqw)] font-bold text-brand">{b}</b><span className="block max-w-[20ch] text-[max(12px,1.1cqw)] text-white/70">{s}</span></div>))}
      </div>
      <p className="mt-[3cqw] text-[max(11px,1cqw)] text-white/55">{T("Proposta em vídeo (7 min 47 s) · Pedro Magalhães", "Proposal video (7 min 47 s) · Pedro Magalhães", "提案视频（7 分 47 秒）· Pedro Magalhães")}</p>
    </div> },
    { body: <><Eyebrow>{T("O problema", "The problem", "问题")}</Eyebrow><H>{T("Hoje: uma transferência com várias paradas", "Today: a wire with many stops", "现状：多次中转的电汇")}</H>
      <div className="flex flex-wrap items-center gap-[1cqw] text-[max(13px,1.5cqw)]">{[T("Importador", "Importer", "进口商"), T("Banco BR", "BR bank", "巴西银行"), T("Correspondente", "Correspondent", "代理行"), T("Correspondente", "Correspondent", "代理行"), T("Banco CN", "CN bank", "中国境内银行"), T("Fornecedor", "Supplier", "供应商")].map((x, i) => <React.Fragment key={i}><span className={cn("rounded-lg px-[1.2cqw] py-[0.7cqw] font-semibold", i === 0 || i === 5 ? "bg-ink text-bg" : "bg-sunk")}>{x}</span>{i < 5 && <span className="text-hot">→</span>}</React.Fragment>)}</div>
      <div className="mt-[2cqw] grid gap-[1.4cqw] sm:grid-cols-2"><Box t={T("Custo = Σ tarifas + Σ spreads", "Cost = Σ fees + Σ spreads", "成本 = Σ 费用 + Σ 点差")} p={T("Cada parada cobra e converte.", "Every stop charges and converts.", "每个环节都收费、换汇。")} /><Box t={T("Tempo = Σ atrasos", "Time = Σ delays", "时间 = Σ 延迟")} p={T("“Cadê meu dinheiro?” · “Quando chega?”", "“Where is my money?” · “When will it arrive?”", "“我的钱在哪？”·“什么时候到？”")} /></div>
      <Key>{T("Pix: 79,8 bi de transações em 2025 (+25,7%), BRL 35,36 tri, 170 M+ pessoas.", "Pix: 79.8 bn transactions in 2025 (+25.7%), BRL 35.36 tn, 170 M+ people.", "Pix：2025 年 798 亿笔（+25.7%），35.36 万亿雷亚尔，1.7 亿+ 用户。")}</Key></> },
    { body: <><Eyebrow>{T("Como funciona", "How it works", "运作方式")}</Eyebrow><H>{T("Quatro partes movem o dinheiro; o console supervisiona", "Four parties move the money; the console oversees", "四方流转资金，控制台全程监督")}</H>
      <ol className="grid gap-[1cqw]">{[T("Comprador aporta BRL por Pix e paga no app.", "The buyer funds BRL by Pix and pays in the app.", "买方通过 Pix 入金 BRL 并在应用内付款。"), T("PSAV licenciado no Brasil: aporte e câmbio.", "Licensed Brazil PSAV: funding and FX.", "巴西持牌 PSAV：入金与换汇。"), T("Conta nomeada em USD em nome da empresa.", "USD named account in the company's name.", "以公司名义开立的 USD 实名账户。"), T("Parceiro na China paga em CNY dentro da China.", "The China partner pays CNY inside China.", "中国合作方在境内支付 CNY。")].map((t, i) => (
        <li key={i} className="flex items-center gap-[1.2cqw] border-b border-line pb-[1.2cqw] text-[max(15px,2cqw)]"><span className="grid h-[max(26px,2.6cqw)] w-[max(26px,2.6cqw)] flex-none place-items-center rounded-full bg-brand font-bold text-brand-ink">{i + 1}</span>{t}</li>))}</ol></> },
    { body: <><Eyebrow>{T("Fase 1 · Pagar", "Phase 1 · Pay", "阶段一 · 支付")}</Eyebrow><H>{T("Oito passos, do KYB ao recibo", "Eight steps, from KYB to receipt", "八步：从 KYB 到回单")}</H>
      <div className="grid grid-cols-2 gap-[1cqw] md:grid-cols-4">{BSTEPS.map((s, i) => <div key={i} className={cn("rounded-xl p-[max(10px,1.1cqw)]", i === 7 ? "bg-ink text-bg" : "bg-sunk")}><b className="block text-[max(13px,1.6cqw)]">{i + 1}. {TA(s[0])}</b><p className={cn("mt-0.5 text-[max(12px,1.35cqw)]", i === 7 ? "opacity-75" : "text-ink2")}>{TA(s[1])}</p></div>)}</div></> },
    { body: <><Eyebrow>{T("Preço transparente", "Transparent pricing", "透明定价")}</Eyebrow><H>{T("Uma fórmula por operação, mostrada antes de pagar", "One formula per operation, shown before paying", "每笔操作一个公式，付款前即可看到")}</H>
      <div className="grid gap-[1.4cqw] sm:grid-cols-2"><Box t={money(50000, "BRL") + " → " + money(q.out, "USD")} p={T("(BRL − tarifa − imposto) ÷ taxa travada; spread de " + app.S.routes["BRL-USD"].spread + "% já na taxa.", "(BRL − fee − tax) ÷ locked rate; " + app.S.routes["BRL-USD"].spread + "% spread inside the rate.", "（BRL − 费用 − 税）÷ 锁定汇率；" + app.S.routes["BRL-USD"].spread + "% 点差已含于汇率。")} /><Box t={money(70000, "CNY") + " = " + money(qc.debit, "USD")} p={T("USD pago × taxa travada = CNY; débito = USD pago + tarifa de USD " + qc.fee + ".", "USD paid × locked rate = CNY; debit = USD paid + USD " + qc.fee + " fee.", "支付 USD × 锁定汇率 = CNY；扣款 = 支付 USD + USD " + qc.fee + " 费用。")} /></div>
      <Key>{T("Cotação válida por " + app.S.quoteSec + " s; Pix pago em até " + app.S.pixMin + " min. Mudanças de preço passam por duas pessoas.", "Quote valid " + app.S.quoteSec + " s; Pix paid within " + app.S.pixMin + " min. Price changes go through two people.", "报价有效 " + app.S.quoteSec + " 秒；Pix 需在 " + app.S.pixMin + " 分钟内付款。价格变更需双人复核。")}</Key></> },
    { body: <><Eyebrow>{T("Console de operações", "Operations console", "运营控制台")}</Eyebrow><H>{T("Onze módulos para operar todos os dias", "Eleven modules to run every day", "十一个模块支撑每日运营")}</H>
      <div className="grid items-start gap-[2cqw] md:grid-cols-[1fr_1fr]">
        <ol className="grid grid-cols-1 gap-x-4 gap-y-[0.4cqw] text-[max(13px,1.5cqw)] sm:grid-cols-2">{MODS.map((m, i) => <li key={m[0]} className="flex gap-2"><span className="w-5 text-ink3">{i + 1}</span>{TA(m[1])}</li>)}</ol>
        <div><div className="grid grid-cols-2 gap-[1cqw]">{[[T("Pagamentos hoje", "Payments today", "今日付款"), String(o.n)], [T("USD pagos", "USD paid", "USD 付款"), money(o.usd, "USD")], ["CNY", money(o.cny, "CNY")], [T("KYB", "KYB", "KYB"), String(o.kyb)]].map(([l, v]) => <div key={l} className="rounded-xl bg-sunk p-[1cqw]"><span className="block text-[max(11px,1cqw)] text-ink3">{l}</span><b className="fig block truncate text-[max(15px,1.7cqw)]">{v}</b></div>)}</div>
          <Key>{T("Regra de 4 olhos em limites, preço, estornos, congelamentos, chaves, transferências e liberações.", "Four-eyes rule on limits, pricing, refunds, freezes, keys, transfers and releases.", "限额、定价、退款、冻结、密钥、调拨和放款均适用四眼原则。")}</Key></div>
      </div></> },
    { body: <><Eyebrow>{T("Pool de receita", "Revenue pool", "分润池")}</Eyebrow><H>{T("Tarifas + câmbio − custos diretos", "Fees + FX − direct costs", "费用 + 汇差 − 直接成本")}</H>
      <div className="grid gap-[1.4cqw] sm:grid-cols-4">{[[T("Tarifas", "Fees", "费用"), "USD 18,420"], [T("Câmbio", "FX margin", "汇差"), "USD 9,860"], [T("Custos", "Costs", "成本"), "− USD 6,130"], ["Pool", money(pool, "USD")]].map(([t, v], i) => <div key={i} className={cn("rounded-xl p-[max(12px,1.4cqw)]", i === 3 ? "bg-brand text-brand-ink" : "bg-sunk")}><span className="block text-[max(12px,1.2cqw)] opacity-70">{t}</span><b className="fig block text-[max(16px,2cqw)]">{v}</b></div>)}</div>
      <Key>{T("Liquidado todo mês pelo acordo de cooperação. O principal do cliente nunca entra.", "Settled monthly per the cooperation agreement. Customer principal never enters.", "按合作协议按月结算。客户本金不计入。")}</Key></> },
    { body: <><Eyebrow>{T("Fases 2 e 3", "Phases 2 and 3", "阶段二与三")}</Eyebrow><H>{T("Proteger com escrow, depois financiar", "Protect with escrow, then finance", "先用托管保障，再提供融资")}</H>
      <div className="grid gap-[1.4cqw] sm:grid-cols-2"><Box t={T("Escrow · PO-2026-121", "Escrow · PO-2026-121", "托管 · PO-2026-121")} p={T("USD 10.000 travados; laudo SGS enviado; o comprador confirma e libera, ou abre disputa antes do prazo.", "USD 10,000 locked; SGS report uploaded; the buyer confirms and releases, or disputes before the deadline.", "锁定 USD 10,000；SGS 报告已上传；买方确认放款，或在截止前发起争议。")} /><Box t={T("Trade finance", "Trade finance", "贸易融资")} p={T("Compras verificadas → dados confiáveis → crédito de credores parceiros.", "Verified purchases → trusted data → credit from partner lenders.", "已核验采购 → 可信数据 → 合作放款机构授信。")} /></div></> },
    { dark: true, body: <><Eyebrow dark>Roadmap</Eyebrow><H>{T("Pagar hoje, Proteger a seguir, Financiar depois", "Pay today, Protect next, Finance later", "今天支付，接着保障，随后融资")}</H>
      <div className="grid gap-[1.4cqw] sm:grid-cols-3">{[[T("Pagar", "Pay", "支付"), T("Conta em USD, Pix, repasses em USD e CNY. Foco de hoje.", "USD account, Pix, USD and CNY payouts. Today's focus.", "USD 账户、Pix、USD 与 CNY 付款。当前重点。")], [T("Proteger", "Protect", "保障"), T("Custódia, liberação por condição, disputas.", "Custody, release on conditions, disputes.", "托管、按条件放款、争议处理。")], [T("Financiar", "Finance", "融资"), T("Crédito com base no histórico comercial.", "Credit built on the trade record.", "基于贸易记录的信贷。")]].map(([t, p], i) => (
        <div key={i} className="rounded-xl bg-white/10 p-[max(12px,1.4cqw)]"><span className="mb-2 grid h-[max(26px,2.6cqw)] w-[max(26px,2.6cqw)] place-items-center rounded-full bg-brand font-bold text-brand-ink">{i + 1}</span><b className="block font-display text-[max(17px,2.2cqw)]">{t}</b><p className="mt-1 text-[max(13px,1.6cqw)] text-white/75">{p}</p></div>))}</div>
      <p className="mt-[3cqw] text-[max(13px,1.4cqw)] text-white/60">{T("Obrigado.", "Thank you.", "谢谢。")}</p></> },
  ];
}

export default function Deck() {
  const { UI } = useApp();
  const list = slides(), n = list.length, i = Math.min(UI.slide, n - 1), s = list[i];
  const prev = () => app.UI.slide > 0 && setUI({ slide: app.UI.slide - 1 });
  const next = () => app.UI.slide < n - 1 && setUI({ slide: app.UI.slide + 1 });
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); next(); } else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); } else if (e.key === "Escape") setUI({ deck: false }); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });
  const touch = React.useRef(0);
  return (
    <div role="dialog" aria-modal="true" aria-label={T("Apresentação", "Presentation", "演示")} className="fixed inset-0 z-[300] flex flex-col bg-[#0b1120] text-white">
      <div className="flex items-center gap-3 px-4 py-2.5 sm:px-6">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-brand font-display text-[13px] font-extrabold text-brand-ink">N</span>
        <b className="font-display text-[14px]">NexaPay Trading Wallet</b>
        <span className="num text-[13px] text-white/60">{i + 1} / {n}</span>
        <div className="ml-auto flex items-center gap-1.5">
          <div className="mr-2 hidden items-center gap-1 sm:flex">{list.map((_, j) => <button key={j} type="button" aria-label={String(j + 1)} aria-current={j === i} onClick={() => setUI({ slide: j })} className={cn("h-1.5 rounded-full transition-all", j === i ? "w-5 bg-brand" : "w-1.5 bg-white/30 hover:bg-white/60")} />)}</div>
          <button type="button" onClick={prev} disabled={i === 0} aria-label={T("Anterior", "Previous", "上一页")} className="grid h-9 w-9 place-items-center rounded-full border border-white/20 hover:bg-white/10 disabled:opacity-30"><ArrowLeft className="h-4 w-4" /></button>
          <button type="button" onClick={next} disabled={i === n - 1} aria-label={T("Próximo", "Next", "下一页")} className="grid h-9 w-9 place-items-center rounded-full border border-white/20 hover:bg-white/10 disabled:opacity-30"><ArrowRight className="h-4 w-4" /></button>
          <button type="button" onClick={() => setUI({ deck: false })} aria-label={T("Fechar", "Close", "关闭")} className="grid h-9 w-9 place-items-center rounded-full border border-white/20 hover:bg-white/10"><X className="h-4 w-4" /></button>
        </div>
      </div>
      <div className="h-[3px] bg-white/10"><div className="h-full bg-brand transition-all" style={{ width: ((i + 1) / n) * 100 + "%" }} /></div>
      <div className="grid min-h-0 flex-1 place-items-center p-3 sm:p-6" onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (d < -50) next(); else if (d > 50) prev(); }}>
        <div key={i} className={cn("flex h-full max-h-full w-full animate-rise flex-col overflow-auto rounded-2xl p-[max(20px,4cqw)] [container-type:inline-size] md:aspect-video md:h-auto md:w-[min(100%,calc((100vh-110px)*16/9))]", s.dark ? "bg-[#111a2e] text-white ring-1 ring-white/10" : "bg-panel text-ink")}>
          {i === 0 ? s.body : <div className="my-auto">{s.body}</div>}
        </div>
      </div>
    </div>
  );
}
