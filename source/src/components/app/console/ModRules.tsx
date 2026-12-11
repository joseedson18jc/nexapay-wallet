import React from "react";
import { RefreshCw, Snowflake, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, money, num, pct } from "@/lib/i18n";
import { ROUTE_L, RULE_L, TIER_L, quoteFund, quotePay, rateOf, type RouteK, type TierK } from "@/lib/data";
import { app, can, setSel, useApp, whoCan } from "@/lib/store";
import { tierOf, usage, perTxCap } from "@/lib/domain";
import * as A from "@/lib/actions";
import { Btn, Chip, Field, Formula, Input, Msg, NumIn, Select, Table, Toggle } from "../ui";
import { Approvals, NoteTxt, SubH } from "./shared";

// ========== FX AND FEES ==========
export function ModFx() {
  const { S } = useApp();
  const [ed, setEd] = React.useState<RouteK | null>(null), [v, setV] = React.useState({ mid: 0, spread: 0, fee: 0, why: "" });
  const dis = !can("fx"), keys = Object.keys(S.routes) as RouteK[];
  const qf = quoteFund(S, 50000, "USD"), qc = quotePay(S, "CNY", 70000), qu = quotePay(S, "USD", 10000), q6 = quoteFund(S, 60000, "USD"), rc = S.routes["USD-CNY"], rb = S.routes["BRL-USD"];
  return <>
    <Msg tone="info" className="mb-4">{T("Mudanças de taxa e spread exigem revisão de duas pessoas; cotações já travadas não são afetadas.", "Rate and spread changes need two-person review; quotes already locked are not affected.", "汇率与点差变更需双人复核；已锁定的报价不受影响。")}</Msg>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="text-[16px] font-bold">{T("Preço por rota", "Pricing per route", "按线路定价")}</h3><Btn sm v="ghost" disabled={dis} onClick={A.midTick}><RefreshCw className="h-3.5 w-3.5" />{T("Atualizar taxas de referência", "Refresh reference rates", "刷新参考汇率")}</Btn></div>
    <Table><thead><tr><th>{T("Rota", "Route", "线路")}</th><th className="hidden md:table-cell">{T("Canal", "Channel", "通道")}</th><th className="r">{T("Taxa ao cliente", "Customer rate", "客户汇率")}</th><th className="r">Spread</th><th className="r">{T("Tarifa fixa", "Fixed fee", "固定费用")}</th><th>{T("Status", "Status", "状态")}</th><th /></tr></thead>
      <tbody>{keys.map((k) => { const r = S.routes[k], rt = rateOf(r), edit = ed === k; return <React.Fragment key={k}>
        <tr className={edit ? "sel" : ""}>
          <td><b>{TA(ROUTE_L[k].l)}</b><small className="md:hidden">{TA(ROUTE_L[k].chan)}</small></td>
          <td className="hidden text-ink2 md:table-cell">{TA(ROUTE_L[k].chan)}</td>
          <td className="r">{r.dir === "none" ? "—" : "1 " + (r.dir === "in" ? r.to : r.from) + " = " + num(rt, k === "USD-ARS" ? 2 : 4) + " " + (r.dir === "in" ? r.from : r.to)}<small>{r.dir === "none" ? "" : T("ref. ", "ref. ", "参考 ") + num(r.mid, 4)}</small></td>
          <td className="r">{r.dir === "none" ? "—" : pct(r.spread, 2)}</td>
          <td className="r">{money(r.fee, r.feeCcy)}</td>
          <td>{r.st === "live" ? <Chip tone="ok">{T("ativo", "live", "已上线")}</Chip> : <Chip tone="mute">{T("em breve", "coming soon", "即将上线")}</Chip>}</td>
          <td className="text-right"><Btn sm v="ghost" disabled={dis} onClick={() => { setEd(edit ? null : k); setV({ mid: r.mid, spread: r.spread, fee: r.fee, why: "" }); }}>{edit ? T("Fechar", "Close", "关闭") : T("Propor mudança", "Propose change", "提出变更")}</Btn></td>
        </tr>
        {edit && <tr className="sel"><td colSpan={7}>
          <div className="flex flex-wrap items-end gap-3 py-1">
            {r.dir !== "none" && <Field label={T("Taxa de referência", "Reference rate", "参考汇率")}><NumIn value={v.mid} min={0.0001} step={0.0001} className="w-32" onCommit={(x) => setV({ ...v, mid: x })} /></Field>}
            {r.dir !== "none" && <Field label="Spread %"><NumIn value={v.spread} step={0.05} className="w-24" onCommit={(x) => setV({ ...v, spread: x })} /></Field>}
            <Field label={T("Tarifa", "Fee", "费用") + " (" + r.feeCcy + ")"}><NumIn value={v.fee} step={1} className="w-24" onCommit={(x) => setV({ ...v, fee: x })} /></Field>
            <Field label={T("Motivo", "Reason", "原因")} className="min-w-[200px] flex-1"><Input value={v.why} onChange={(e) => setV({ ...v, why: e.target.value })} placeholder={T("Ex.: alinhar ao custo do canal", "E.g. align with channel cost", "例如：与通道成本对齐")} /></Field>
            <Btn v="primary" onClick={() => { if (A.pricePropose(k, v.mid, v.spread, v.fee, v.why)) setEd(null); }}>{T("Enviar para revisão", "Send for review", "提交复核")}</Btn>
          </div>
          {r.dir !== "none" && <p className="text-[12.5px] text-ink3">{T("Nova taxa ao cliente: ", "New customer rate: ", "新客户汇率：") + num(rateOf({ ...r, mid: v.mid, spread: v.spread }), 4)}</p>}
        </td></tr>}
      </React.Fragment>; })}</tbody></Table>
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <Field label={T("Validade da cotação (s)", "Quote validity (s)", "报价有效期（秒）")}><NumIn value={S.quoteSec} min={15} max={900} step={5} disabled={dis} className="w-24" onCommit={(x) => A.setParam("fx", () => { app.S.quoteSec = x; }, ["Validade da cotação: " + x + " s", "Quote validity: " + x + " s", "报价有效期：" + x + " 秒"], "quote")} /></Field>
      <Field label={T("Janela para pagar o Pix (min)", "Pix payment window (min)", "Pix 付款时限（分钟）")}><NumIn value={S.pixMin} min={5} max={120} step={5} disabled={dis} className="w-24" onCommit={(x) => A.setParam("fx", () => { app.S.pixMin = x; }, ["Janela do Pix: " + x + " min", "Pix window: " + x + " min", "Pix 时限：" + x + " 分钟"], "pix")} /></Field>
      <Field label={T("IOF no aporte com câmbio %", "IOF on funding with FX %", "换汇入金 IOF %")}><NumIn value={S.tax} step={0.01} disabled={dis} className="w-24" onCommit={(x) => A.setParam("fx", () => { app.S.tax = x; }, ["IOF alterado: " + x + "%", "IOF changed: " + x + "%", "IOF 已修改：" + x + "%"], "iof")} /></Field>
    </div>
    <NoteTxt>{T("Taxas de referência, spreads e tarifas são valores de demonstração. Executado por PSAV e parceiros licenciados.", "Reference rates, spreads and fees are demo values. Executed by a licensed PSAV and partners.", "参考汇率、点差和费用均为演示数值，由持牌 PSAV 及合作方执行。")}</NoteTxt>
    <SubH>{T("Fórmulas, com os valores de agora", "Formulas, with today's values", "公式（按当前数值）")}</SubH>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-xl border border-line p-4"><Formula label={T("Aporte por Pix", "Pix funding", "Pix 入金")} code={T("USD creditado", "USD credited", "入账 USD") + " = (BRL − " + T("tarifa", "fee", "费用") + " − " + T("imposto", "tax", "税") + ") ÷ r<sub>" + T("travada", "locked", "锁定") + "</sub>"} note={"(" + num(50000, 2) + " − " + num(qf.fee, 2) + " − " + num(qf.tax, 2) + ") ÷ " + num(qf.rate, 4) + " = <b>" + money(qf.out, "USD") + "</b> · spread " + pct(rb.spread, 2) + T(" já na taxa", " inside the rate", " 已含于汇率")} /></div>
      <div className="rounded-xl border border-line p-4"><Formula label={T("Pagamento ao fornecedor", "Supplier payment", "供应商付款")} code={T("CNY recebido = USD pago × r<sub>travada</sub> · Débito = USD pago + tarifa", "CNY received = USD paid × r<sub>locked</sub> · Debit = USD paid + fee", "收到 CNY = 支付 USD × r<sub>锁定</sub> · 扣款 = 支付 USD + 费用")} note={num(qc.prin, 2) + " × " + num(qc.rate, 4) + " = <b>" + money(70000, "CNY") + "</b> · " + num(qc.prin, 2) + " + " + num(qc.fee, 2) + " = <b>" + money(qc.debit, "USD") + "</b>"} /></div>
      <div className="rounded-xl border border-line p-4"><Formula label={T("Pagamento em USD · sem conversão", "USD payout · no conversion", "USD 付款 · 无换汇")} code={T("Débito = USD pago + tarifa", "Debit = USD paid + fee", "扣款 = 支付 USD + 费用")} note={num(10000, 2) + " + " + num(qu.fee, 2) + " = <b>" + money(qu.debit, "USD") + "</b>"} /></div>
      <div className="rounded-xl border border-line p-4"><Formula label={T("Margem de câmbio realizada", "Realised FX margin", "已实现汇差")} code={T("Margem = USD pago − CNY ÷ r<sub>canal</sub>", "Margin = USD paid − CNY ÷ r<sub>channel</sub>", "汇差 = 支付 USD − CNY ÷ r<sub>通道</sub>")} note={num(qc.prin, 2) + " − " + num(70000, 0) + " ÷ " + num(rc.mid, 4) + " = <b>" + money(qc.margin, "USD") + "</b>"} /></div>
    </div>
    <SubH>{T("Exemplos", "Examples", "示例")}</SubH>
    <div className="grid gap-3 sm:grid-cols-3">
      {([[T("Exemplo · aporte", "Example · funding", "示例 · 入金"), money(60000, "BRL") + " → " + money(q6.out, "USD"), T("Taxa ao cliente " + num(q6.rate, 4) + " · imposto " + money(q6.tax, "BRL") + " · tarifa " + money(q6.fee, "BRL"), "Customer rate " + num(q6.rate, 4) + " · tax " + money(q6.tax, "BRL") + " · fee " + money(q6.fee, "BRL"), "客户汇率 " + num(q6.rate, 4) + " · 税 " + money(q6.tax, "BRL") + " · 费用 " + money(q6.fee, "BRL")), "var(--s3)"],
        [T("Exemplo · pagamento em USD", "Example · USD payout", "示例 · USD 付款"), money(10000, "USD"), T("Débito total " + money(qu.debit, "USD") + " · tarifa " + money(qu.fee, "USD"), "Total debit " + money(qu.debit, "USD") + " · fee " + money(qu.fee, "USD"), "总扣款 " + money(qu.debit, "USD") + " · 费用 " + money(qu.fee, "USD")), "var(--s1)"],
        [T("Exemplo · pagamento em CNY", "Example · CNY payout", "示例 · CNY 付款"), money(70000, "CNY"), T("Débito total " + money(qc.debit, "USD") + " · 1 USD = " + num(qc.rate, 4) + " CNY", "Total debit " + money(qc.debit, "USD") + " · 1 USD = " + num(qc.rate, 4) + " CNY", "总扣款 " + money(qc.debit, "USD") + " · 1 USD = " + num(qc.rate, 4) + " CNY"), "var(--s8)"]] as const).map(([l, v, sub, c]) => (
        <div key={l} className="relative overflow-hidden rounded-xl border border-line p-4 pt-[18px]"><span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: c }} /><div className="text-[11.5px] font-bold uppercase tracking-[.06em] text-ink3">{l}</div><b className="fig mt-1 block text-[18px]">{v}</b><p className="mt-1 text-[12.5px] text-ink2">{sub}</p></div>))}
    </div>
    <NoteTxt>{T("Taxas de referência, spreads, tarifas e imposto são valores de demonstração editáveis, não cotações de mercado. Novas cotações no app usam esses valores na hora.", "Mid rates, spreads, fees and the tax are editable demo values, not market quotes. New quotes in the app use these values immediately.", "中间价、点差、费用和税费均为可编辑的演示数值，并非市场报价。应用中的新报价会立即采用这些数值。")}</NoteTxt>
    <Approvals kinds={["price"]} title={T("Revisão de câmbio e tarifas", "FX and fee review", "汇率与费用复核")} empty={T("Nenhuma mudança de preço pendente.", "No pricing change pending.", "没有待复核的定价变更。")} />
  </>;
}

// ========== LIMITS AND RULES ==========
export function ModLimits() {
  const { S, UI } = useApp();
  const [ed, setEd] = React.useState<TierK | null>(null), [v, setV] = React.useState({ perTx: 0, daily: 0, monthly: 0, why: "" });
  const [ct, setCt] = React.useState<{ id: string; tier: TierK; why: string } | null>(null);
  const canL = can("lim"), canC = can("comp"), canF = can("freeze"), selC = UI.sel.limits;
  return <>
    <Msg tone="info" className="mb-4"><b>{T("Regra PSAV: ", "PSAV rule: ", "PSAV 规则：")}</b>{T("pagamento internacional limitado a USD 100.000 por operação quando a contraparte não é instituição autorizada a operar câmbio. Mudanças de limite exigem revisão de duas pessoas.", "international payments are capped at USD 100,000 per payment when the counterparty is not an FX-authorised institution. Limit changes need two-person review.", "交易对手非外汇授权机构时，单笔国际付款上限为 USD 100,000。限额变更需双人复核。")}</Msg>
    <SubH first>{T("Limites por nível (USD)", "Limits by tier (USD)", "按等级限额（USD）")}</SubH>
    <Table><thead><tr><th>{T("Nível", "Tier", "等级")}</th><th className="r">{T("Por pagamento", "Per payment", "单笔")}</th><th className="r">{T("Diário", "Daily", "每日")}</th><th className="r">{T("Mensal", "Monthly", "每月")}</th><th className="r hidden sm:table-cell">{T("Clientes", "Customers", "客户")}</th><th /></tr></thead>
      <tbody>{S.tiers.map((t) => { const edit = ed === t.k; return <React.Fragment key={t.k}>
        <tr className={edit ? "sel" : ""}><td><b>{TA(TIER_L[t.k])}</b></td><td className="r">{money(t.perTx, "USD")}{t.perTx > S.psavCap && <small>{T("teto PSAV ", "PSAV cap ", "PSAV 上限 ") + money(perTxCap(t), "USD")}</small>}</td><td className="r">{money(t.daily, "USD")}</td><td className="r">{money(t.monthly, "USD")}</td><td className="r hidden sm:table-cell">{S.custs.filter((c) => c.tier === t.k).length}</td>
          <td className="text-right"><Btn sm v="ghost" disabled={!canL} title={canL ? undefined : whoCan("lim")} onClick={() => { setEd(edit ? null : t.k); setV({ perTx: t.perTx, daily: t.daily, monthly: t.monthly, why: "" }); }}>{edit ? T("Fechar", "Close", "关闭") : T("Alterar", "Change", "修改")}</Btn></td></tr>
        {edit && <tr className="sel"><td colSpan={6}><div className="flex flex-wrap items-end gap-3 py-1">
          <Field label={T("Por pagamento", "Per payment", "单笔")}><NumIn value={v.perTx} min={1} step={1000} className="w-32" onCommit={(x) => setV({ ...v, perTx: x })} /></Field>
          <Field label={T("Diário", "Daily", "每日")}><NumIn value={v.daily} min={1} step={1000} className="w-32" onCommit={(x) => setV({ ...v, daily: x })} /></Field>
          <Field label={T("Mensal", "Monthly", "每月")}><NumIn value={v.monthly} min={1} step={10000} className="w-36" onCommit={(x) => setV({ ...v, monthly: x })} /></Field>
          <Field label={T("Motivo", "Reason", "原因")} className="min-w-[200px] flex-1"><Input value={v.why} onChange={(e) => setV({ ...v, why: e.target.value })} placeholder={T("Ex.: crescimento sazonal de compras", "E.g. seasonal purchase growth", "例如：季节性采购增长")} /></Field>
          <Btn v="primary" onClick={() => { if (A.limPropose(t.k, v.perTx, v.daily, v.monthly, v.why)) setEd(null); }}>{T("Enviar para revisão", "Send for review", "提交复核")}</Btn>
        </div></td></tr>}
      </React.Fragment>; })}</tbody></Table>
    <Approvals kinds={["lim", "tier", "freeze"]} empty={T("Nenhuma mudança pendente.", "No pending change.", "没有待复核的变更。")} />
    <SubH right={canC ? undefined : T("Ligar e desligar: compliance", "Turn on and off: compliance", "开关：合规")}>{T("Regras de risco", "Risk rules", "风控规则")}</SubH>
    <ul className="divide-y divide-line rounded-xl border border-line bg-panel">
      {S.rules.map((r) => <li key={r.k} className="flex items-center gap-3 px-4 py-3"><Toggle on={r.on} label={TA(RULE_L[r.k][0])} disabled={!canC} onClick={() => A.ruleToggle(r.k)} /><div className="min-w-0 flex-1"><div className="text-[14px] font-medium">{TA(RULE_L[r.k][0])}</div><div className="text-[12.5px] text-ink3">{r.k.toUpperCase()} · {T("ação: ", "action: ", "动作：") + TA(RULE_L[r.k][1])}</div></div>{r.on ? <Chip tone="ok">{T("ligada", "on", "已开启")}</Chip> : <Chip tone="mute">{T("desligada", "off", "已关闭")}</Chip>}</li>)}
    </ul>
    <SubH right={T("Uso do dia e do mês em USD", "Day and month usage in USD", "当日与当月用量（USD）")}>{T("Clientes e níveis", "Customers and tiers", "客户与等级")}</SubH>
    <Table><thead><tr><th>{T("Cliente", "Customer", "客户")}</th><th>{T("Nível", "Tier", "等级")}</th><th className="min-w-[150px]">{T("Hoje", "Today", "今日")}</th><th className="hidden min-w-[150px] md:table-cell">{T("Mês", "Month", "本月")}</th><th /></tr></thead>
      <tbody>{S.custs.map((c) => { const t = tierOf(c), u = usage(c.id), bar = (a: number, b: number) => { const p = Math.min(100, (a / b) * 100); return <div><div className="num text-[12.5px]">{money(a, "USD")} <span className="text-ink3">/ {money(b, "USD")}</span></div><div className="mt-1 h-1.5 rounded bg-sunk"><div className="h-full rounded" style={{ width: p + "%", background: p >= 90 ? "var(--hot-fill)" : p >= 70 ? "var(--warn-fill)" : "var(--ok-fill)" }} /></div></div>; }; const open = ct?.id === c.id; return <React.Fragment key={c.id}>
        <tr className={cn(selC === c.id && "sel")} onClick={() => setSel("limits", c.id)}><td className="min-w-[170px]"><b>{c.name}</b><small>{c.cnpj}</small>{c.st === "frozen" && <Chip tone="bad" className="mt-1">{T("congelada", "frozen", "已冻结")}</Chip>}</td><td>{TA(TIER_L[c.tier])}</td><td>{bar(u.day, t.daily)}</td><td className="hidden md:table-cell">{bar(u.month, t.monthly)}</td>
          <td className="text-right"><div className="flex justify-end gap-1"><Btn sm v="ghost" disabled={!canL} onClick={(e) => { e.stopPropagation(); setCt(open ? null : { id: c.id, tier: c.tier === "std" ? "adv" : c.tier === "adv" ? "key" : "adv", why: "" }); }}>{T("Nível", "Tier", "等级")}</Btn><Btn sm v="ghost" disabled={!canF} title={T("Congelar exige 4 olhos", "Freezing needs four eyes", "冻结需四眼")} onClick={(e) => { e.stopPropagation(); A.freezePropose(c.id, ""); }}>{c.st === "frozen" ? <Sun className="h-3.5 w-3.5" /> : <Snowflake className="h-3.5 w-3.5" />}{c.st === "frozen" ? T("Descongelar", "Unfreeze", "解冻") : T("Congelar", "Freeze", "冻结")}</Btn></div></td></tr>
        {open && ct && <tr className="sel"><td colSpan={5}><div className="flex flex-wrap items-end gap-3 py-1">
          <Field label={T("Novo nível", "New tier", "新等级")}><Select value={ct.tier} onChange={(e) => setCt({ ...ct, tier: e.target.value as TierK })} className="w-44">{(["std", "adv", "key"] as TierK[]).filter((k) => k !== c.tier).map((k) => <option key={k} value={k}>{TA(TIER_L[k])}</option>)}</Select></Field>
          <Field label={T("Motivo", "Reason", "原因")} className="min-w-[200px] flex-1"><Input value={ct.why} onChange={(e) => setCt({ ...ct, why: e.target.value })} placeholder={T("Ex.: pico de compras do trimestre", "E.g. quarterly purchase peak", "例如：季度采购高峰")} /></Field>
          <Btn v="primary" onClick={() => { A.tierPropose(c.id, ct.tier, ct.why); setCt(null); }}>{T("Enviar para revisão", "Send for review", "提交复核")}</Btn>
        </div></td></tr>}
      </React.Fragment>; })}</tbody></Table>
  </>;
}
