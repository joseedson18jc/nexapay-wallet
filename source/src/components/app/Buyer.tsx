import React from "react";
import { ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, BadgeCheck, Bell, Check, ChevronDown, Copy, Download, FileText, Home, Landmark, Lock, Plus, Receipt, RefreshCw, ScanFace, Send, ShieldCheck, Store, Upload, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, clock, isoDay, mmss, money, num, pct, stamp, when } from "@/lib/i18n";
import { BSTEPS, PDOC_L, TIER_L, quotePay, rateOf, type Sup } from "@/lib/data";
import { app, go, useApp } from "@/lib/store";
import { PST, bMax, custBy, kybBy, kstTxt, KST, limitCheck, payAmt, payBy, payeeName, pstTxt, ruleHit, sessCust, supBy, supName, tierOf, usage } from "@/lib/domain";
import { copyText, deliver, receiptHTML } from "@/lib/files";
import * as A from "@/lib/actions";
import { Btn, Chip, Demo, Field, Input, KV, Logo, Msg, NumIn, Panel, Phone, SecHead, Table, useTick } from "./ui";
import { PageHead, NextLink } from "./Overview";
import { BuyerInsights } from "./Insights";
import { DocsList, Timeline, payChip } from "./console/ModPay";

export { Timeline, payChip, useTick };

function FakeQR({ seed }: { seed: number }) {
  const cells: React.ReactNode[] = []; let s = seed;
  for (let y = 1; y < 24; y++) for (let x = 1; x < 24; x++) { s = (s * 1103515245 + 12345) & 0x7fffffff; if ((s >> 8) % 3 === 0) cells.push(<rect key={x + "-" + y} x={x} y={y} width={1} height={1} fill="#111" />); }
  const eye = (x: number, y: number) => <g><rect x={x} y={y} width="6" height="6" fill="#111" /><rect x={x + 1} y={y + 1} width="4" height="4" fill="#fff" /><rect x={x + 2} y={y + 2} width="2" height="2" fill="#111" /></g>;
  return (
    <svg viewBox="0 0 25 25" className="h-36 w-36 flex-none rounded-xl bg-white p-1 ring-1 ring-line" shapeRendering="crispEdges" aria-hidden="true">
      <rect width="25" height="25" fill="#fff" />{cells}{eye(1, 1)}{eye(18, 1)}{eye(1, 18)}
      <rect x="6.5" y="10.5" width="12" height="4" fill="#fff" /><text x="12.5" y="13.6" fontSize="2.6" fontWeight="800" textAnchor="middle" fill="#e2530b" fontFamily="sans-serif">DEMO</text>
    </svg>
  );
}

const H4 = ({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) => <div><h3 className="text-[20px] font-bold leading-tight">{children}</h3>{sub && <p className="mt-1 text-[13.5px] leading-relaxed text-ink2">{sub}</p>}</div>;
const Back = ({ to, label }: { to: () => void; label?: string }) => <button type="button" onClick={to} className="-ml-1 inline-flex items-center gap-1 self-start rounded-md px-1 py-0.5 text-[13px] text-ink2 hover:text-ink"><ArrowLeft className="h-4 w-4" />{label || T("Voltar", "Back", "返回")}</button>;
const Cta = ({ children, onClick, disabled, v = "brand" }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; v?: "brand" | "outline" | "primary" }) => <Btn v={v} disabled={disabled} onClick={onClick} className="h-12 w-full rounded-xl text-[15px]">{children}</Btn>;
const Box = ({ children, className, tone }: { children: React.ReactNode; className?: string; tone?: "brand" | "dark" }) => <div className={cn("rounded-2xl p-4", tone === "brand" ? "bg-brand-soft" : tone === "dark" ? "bg-[#111110] text-white" : "bg-sunk", className)}>{children}</div>;

// ========== ONBOARDING (9 steps) ==========
const OB_T: [string, string, string][] = [["Abrir conta empresarial", "Open a business account", "开立企业账户"], ["CNPJ da empresa", "Company CNPJ", "企业 CNPJ"], ["Confirme os dados", "Confirm the details", "确认企业信息"], ["Sócios com 25% ou mais", "Owners with 25% or more", "持股 25% 及以上股东"], ["Pagador autorizado", "Authorised payer", "授权付款人"], ["Documentos", "Documents", "文件"], ["Atividade esperada", "Expected activity", "预计业务"], ["Declarações", "Declarations", "声明"], ["Revisão e envio", "Review and submit", "核对并提交"]];
function Onboarding() {
  const { S } = useApp();
  const o = S.sess.ob!, k = kybBy(o.caseId), set = A.obSet, next = (n?: number) => set({ k: n || o.k + 1 });
  const top = <div className="mb-1 flex items-center justify-between text-[12.5px] text-ink3"><span>{T("Passo " + o.k + " de 9", "Step " + o.k + " of 9", "第 " + o.k + " / 9 步")}</span><button type="button" className="hover:text-ink" onClick={() => A.bUseCust("shz")}>{T("Sair", "Exit", "退出")}</button></div>;
  const bar = <div className="mb-3 flex gap-1">{OB_T.map((_, i) => <i key={i} className={cn("h-1 flex-1 rounded-full", i < o.k ? "bg-brand" : "bg-line")} />)}</div>;
  const head = <>{top}{bar}{o.k > 1 && o.k < 9 && <Back to={() => next(o.k - 1)} />}</>;
  if (o.k === 1) return <>{head}<H4 sub={T("Leva cerca de 10 minutos. Tenha à mão o CNPJ, os documentos dos sócios e o contrato social.", "It takes about 10 minutes. Have the CNPJ, the owners' IDs and the articles of association at hand.", "约需 10 分钟。请准备好 CNPJ、股东证件和公司章程。")}>{TA(OB_T[0])}</H4>
    <Box className="flex flex-col gap-2 text-[13.5px]">{[T("Só empresas registradas no Brasil (CNPJ)", "Brazil-registered companies only (CNPJ)", "仅限巴西注册企业（CNPJ）"), T("CPF de pessoa física não é aceito", "Individual CPFs are not supported", "不支持个人 CPF"), T("Revisão pelo time da NexaPay, em geral no mesmo dia", "Reviewed by the NexaPay team, usually the same day", "由 NexaPay 团队审核，通常当天完成")].map((t, i) => <span key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 flex-none text-ok" />{t}</span>)}</Box>
    <div className="mt-auto"><Cta onClick={() => next()}>{T("Começar", "Start", "开始")}</Cta></div></>;
  if (o.k === 2) return <>{head}<H4 sub={T("14 dígitos; pode colar.", "14 digits; you can paste it.", "14 位数字，可直接粘贴。")}>{TA(OB_T[1])}</H4>
    <Input id="ob-cnpj" inputMode="numeric" className="h-12 text-[18px] tracking-wide" value={o.cnpj} placeholder="12.345.678/0001-90" onChange={(e) => set({ cnpj: e.target.value })} onKeyDown={(e) => e.key === "Enter" && A.obLookup()} />
    <button type="button" className="self-start text-[12.5px] text-ink3 underline underline-offset-2 hover:text-ink" onClick={() => { set({ cnpj: "45.987.321/0001-08" }, false); A.obLookup(); }}>{T("Usar um CNPJ de exemplo", "Use a sample CNPJ", "使用示例 CNPJ")}</button>
    <Msg>{T("Só empresas registradas no Brasil. CPF não é aceito.", "Brazil-registered companies only. CPF is not supported.", "仅限巴西注册企业，不支持 CPF。")}</Msg>
    <div className="mt-auto"><Cta onClick={A.obLookup}>{T("Buscar no cadastro", "Look up the registry", "查询登记信息")}</Cta></div></>;
  if (o.k === 3 && o.reg) return <>{head}<H4 sub={T("Dados do cadastro público, preenchidos automaticamente.", "Public registry data, filled in automatically.", "公开登记信息，已自动填入。")}>{TA(OB_T[2])}</H4>
    <Box><KV rows={[[T("Razão social", "Legal name", "法定名称"), <b>{o.reg.name}</b>], ["CNPJ", <span className="mono">{o.cnpj}</span>], [T("Abertura", "Opened", "成立"), o.reg.opened], [T("Atividade", "Activity", "经营范围"), TA(o.reg.act)], [T("Sede", "Location", "所在地"), o.reg.city]]} /></Box>
    <div className="mt-auto"><Cta onClick={() => next()}>{T("Os dados estão certos", "The details are right", "信息无误")}</Cta></div></>;
  if (o.k === 4) { const tot = o.owners.reduce((a, x) => a + (x.n.trim() ? x.p : 0), 0), pend = o.owners.filter((x) => x.n.trim() && !x.id).length, ok = o.owners.some((x) => x.n.trim()) && !pend;
    const up = (i: number, p: Partial<(typeof o.owners)[number]>) => set({ owners: o.owners.map((x, j) => (j === i ? { ...x, ...p } : x)) });
    return <>{head}<H4 sub={T("Declare cada pessoa com 25% ou mais e envie o documento de cada uma.", "Declare everyone holding 25% or more and upload each person's ID.", "申报每位持股 25% 及以上的人，并上传各自证件。")}>{TA(OB_T[3])}</H4>
      <div className="flex flex-col gap-2">{o.owners.map((x, i) => <div key={i} className="rounded-xl border border-line p-2.5"><div className="flex gap-2"><Input className="h-9" value={x.n} placeholder={T("Nome completo", "Full name", "姓名")} onChange={(e) => up(i, { n: e.target.value })} aria-label={T("Nome", "Name", "姓名")} /><NumIn value={x.p} min={25} max={100} className="h-9 w-20" label="%" onCommit={(v) => up(i, { p: v })} /></div>
        <div className="mt-2 flex items-center justify-between gap-2 text-[12.5px]"><span className="text-ink3">{i === 0 ? T("pagador autorizado", "authorised payer", "授权付款人") : T("sócio", "shareholder", "股东")}</span>{x.id ? <Chip tone="ok">{T("documento enviado", "ID uploaded", "证件已上传")}</Chip> : <Btn sm v="quiet" disabled={!x.n.trim()} onClick={() => up(i, { id: true })}><Upload className="h-3.5 w-3.5" />{T("Enviar documento", "Upload ID", "上传证件")}</Btn>}</div></div>)}</div>
      <button type="button" className="inline-flex items-center gap-1 self-start text-[13px] font-medium text-ink2 hover:text-ink" onClick={() => set({ owners: [...o.owners, { n: "", p: 25, id: false }] })}><Plus className="h-4 w-4" />{T("Adicionar sócio", "Add shareholder", "添加股东")}</button>
      {tot > 100 && <Msg tone="bad">{T("Soma acima de 100%.", "Total above 100%.", "合计超过 100%。")}</Msg>}
      {pend > 0 && <Msg tone="warn">{T(pend + " sócio ainda pendente; envie depois de completar.", pend + " shareholder still pending; submit once complete.", "还有 " + pend + " 位股东待完成，完成后再提交。")}</Msg>}
      <button type="button" className="self-start text-[12.5px] text-ink3 underline underline-offset-2 hover:text-ink" onClick={() => set({ owners: [{ n: "Ricardo Teixeira", p: 60, id: true, payer: true }, { n: "Helena Teixeira", p: 40, id: true }], payer: "Ricardo Teixeira", payerTitle: T("Diretor financeiro", "Finance director", "财务总监") })}>{T("Preencher com exemplo", "Fill with a sample", "填入示例")}</button>
      <div className="mt-auto"><Cta disabled={!ok || tot > 100} onClick={() => next()}>{T("Continuar", "Continue", "继续")}</Cta></div></>; }
  if (o.k === 5) return <>{head}<H4 sub={T("Quem confirma os pagamentos com biometria.", "Who confirms payments with biometrics.", "使用生物识别确认付款的人。")}>{TA(OB_T[4])}</H4>
    <Field label={T("Nome", "Name", "姓名")}><Input value={o.payer} onChange={(e) => set({ payer: e.target.value })} placeholder={o.owners[0]?.n} /></Field>
    <Field label={T("Cargo", "Title", "职务")}><Input value={o.payerTitle} onChange={(e) => set({ payerTitle: e.target.value })} placeholder={T("Diretor financeiro", "Finance director", "财务总监")} /></Field>
    <div className="mt-auto"><Cta disabled={!o.payer.trim()} onClick={() => next()}>{T("Continuar", "Continue", "继续")}</Cta></div></>;
  if (o.k === 6) { const D3: ["art" | "addr" | "sup", [string, string, string], boolean][] = [["art", ["Contrato social", "Articles of association (Contrato Social)", "公司章程"], true], ["addr", ["Comprovante de endereço", "Proof of address", "地址证明"], true], ["sup", ["Documentos complementares", "Supplementary documents", "补充文件"], false]];
    return <>{head}<H4 sub={T("PDF ou foto legível.", "PDF or a legible photo.", "PDF 或清晰照片。")}>{TA(OB_T[5])}</H4>
      <ul className="flex flex-col gap-2">{D3.map(([k, l, req]) => <li key={k} className="flex items-center justify-between gap-2 rounded-xl border border-line p-3 text-[13.5px]"><span className="flex items-center gap-2"><FileText className="h-4 w-4 text-ink3" />{TA(l)}{!req && <span className="text-ink3">· {T("opcional", "optional", "可选")}</span>}</span>{o.docs[k] ? <Chip tone="ok">{T("enviado", "uploaded", "已上传")}</Chip> : <Btn sm v="quiet" onClick={() => set({ docs: { ...o.docs, [k]: true } })}><Upload className="h-3.5 w-3.5" />{T("Enviar", "Upload", "上传")}</Btn>}</li>)}</ul>
      <div className="mt-auto"><Cta disabled={!o.docs.art || !o.docs.addr} onClick={() => next()}>{T("Continuar", "Continue", "继续")}</Cta></div></>; }
  if (o.k === 7) return <>{head}<H4 sub={T("Ajuda a definir limites e o monitoramento.", "Helps set limits and monitoring.", "用于设定限额和监控。")}>{TA(OB_T[6])}</H4>
    <Field label={T("Volume mensal esperado (USD)", "Expected monthly volume (USD)", "预计月交易额（USD）")}><NumIn value={o.monthly} min={1000} step={5000} className="w-full" onCommit={(v) => set({ monthly: v })} /></Field>
    <Box className="text-[13.5px]"><KV rows={[[T("País dos fornecedores", "Supplier country", "供应商国家"), T("China", "China", "中国")], [T("Moedas", "Currencies", "币种"), "BRL · USD · CNY"], [T("Nível inicial", "Starting tier", "初始等级"), TA(TIER_L.std) + " · " + money(20000, "USD") + T(" por pagamento", " per payment", " 单笔")]]} /></Box>
    <div className="mt-auto"><Cta onClick={() => next()}>{T("Continuar", "Continue", "继续")}</Cta></div></>;
  if (o.k === 8) return <>{head}<H4>{TA(OB_T[7])}</H4>
    {[["decl", T("Declaro os beneficiários finais informados, com assinatura de todos os sócios.", "I declare the beneficial owners listed, signed by every shareholder.", "本人申报上述受益所有人，并由全体股东签名。")], ["terms", T("Li e aceito os termos. Custódia, câmbio e pagamento são executados por instituições parceiras licenciadas.", "I read and accept the terms. Custody, conversion and payment are executed by licensed partner institutions.", "本人已阅读并接受条款。托管、换汇和付款由持牌合作机构执行。")]].map(([k, l]) => <label key={k} className="flex items-start gap-2.5 rounded-xl border border-line p-3 text-[13.5px] leading-snug"><input type="checkbox" className="mt-0.5 h-4 w-4 flex-none accent-[var(--ink)]" checked={!!o[k as "decl" | "terms"]} onChange={(e) => set({ [k]: e.target.checked })} />{l}</label>)}
    <div className="mt-auto"><Cta disabled={!o.decl || !o.terms} onClick={() => next()}>{T("Revisar", "Review", "核对")}</Cta></div></>;
  // Step 9: review, then the live status from the console
  if (!k) return <>{head}<H4>{TA(OB_T[8])}</H4>
    <Box><KV rows={[[T("Empresa", "Company", "企业"), o.reg?.name], ["CNPJ", o.cnpj], [T("Sócios", "Owners", "股东"), o.owners.filter((x) => x.n.trim()).map((x) => x.n + " " + x.p + "%").join(", ")], [T("Pagador", "Payer", "付款人"), o.payer], [T("Volume mensal", "Monthly volume", "月交易额"), money(o.monthly, "USD")]]} /></Box>
    <div className="mt-auto"><Cta onClick={A.obSubmit}>{T("Enviar para verificação", "Submit for verification", "提交审核")}</Cta></div></>;
  return <>{top}{bar}<H4>{T("Verificação da empresa", "Business verification", "企业验证")}</H4>
    <Box><KV rows={[[T("Caso", "Case", "案件"), <span className="mono">{k.id}</span>], [T("Empresa", "Company", "企业"), k.co], [T("Status", "Status", "状态"), <Chip tone={KST[k.status][0]}>{kstTxt(k.status)}</Chip>]]} /></Box>
    {k.status === "approved" ? <><Msg tone="ok">{T("Aprovado. Revisão concluída às " + clock(k.hist[k.hist.length - 1]?.t || Date.now()) + ". Abrindo sua conta nomeada em USD.", "Approved. Review completed at " + clock(k.hist[k.hist.length - 1]?.t || Date.now()) + ". Opening your USD named account.", "已通过。审核完成于 " + clock(k.hist[k.hist.length - 1]?.t || Date.now()) + "，正在开立 USD 实名账户。")}</Msg><div className="mt-auto"><Cta onClick={A.obFinish}>{T("Continuar", "Continue", "继续")}</Cta></div></>
      : k.status === "rejected" ? <><Msg tone="bad">{T("Cadastro não aprovado.", "Application not approved.", "申请未通过。")}</Msg><Btn onClick={A.bNewCompany}>{T("Recomeçar", "Start again", "重新开始")}</Btn></>
      : k.status === "info" ? <><Msg tone="warn">{T("O revisor pediu: ", "The reviewer asked for: ", "审核人要求：")}<b>{TA(k.info || "")}</b></Msg><Cta onClick={A.bInfo}>{T("Enviar o que foi pedido", "Send what was requested", "提交所需材料")}</Cta></>
      : <><Msg tone="info">{T("Em análise pelo time da NexaPay" + (k.status === "second" ? " (2º revisor)" : "") + ". Você recebe o resultado aqui.", "Under review by the NexaPay team" + (k.status === "second" ? " (2nd reviewer)" : "") + ". You will get the result here.", "NexaPay 团队审核中" + (k.status === "second" ? "（第二审核人）" : "") + "，结果将在此显示。")}</Msg>
        <div className="mt-auto rounded-xl border border-dashed border-line2 p-3 text-[13px] text-ink2">{T("Para seguir a demonstração, decida o caso no console.", "To continue the demo, decide the case in the console.", "如需继续演示，请在控制台处理此案件。")}<Btn sm v="brand" className="mt-2 w-full" onClick={() => go({ page: "console", mod: "kyb", sel: k.id })}>{T("Abrir " + k.id + " no console", "Open " + k.id + " in the console", "在控制台打开 " + k.id)}<ArrowRight className="h-3.5 w-3.5" /></Btn></div></>}
  </>;
}

// ========== APP SCREENS ==========
function Screen() {
  const { S } = useApp();
  const b = S.sess, c = sessCust();
  useTick(b.step === 3 || b.step === 7);
  if (b.ob) return <Onboarding />;
  if (!c) return null;
  if (c.st === "frozen") return <><H4>{c.name}</H4><Msg tone="bad">{T("Conta congelada pelo compliance. Fale com o atendimento.", "Account frozen by compliance. Contact customer service.", "账户已被合规冻结，请联系客服。")}</Msg></>;
  if (b.step === 1) { const k = S.kyb.find((x) => x.cust === c.id && x.status === "approved"); return <>
    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-ok-soft text-ok"><BadgeCheck className="h-8 w-8" /></div>
    <H4 sub={T("Revisão concluída em ", "Review completed on ", "审核完成于 ") + stamp(k?.hist[k.hist.length - 1]?.t || c.since) + " BRT"}>{T("Empresa verificada", "Business verified", "企业已验证")}</H4>
    <Box><KV rows={[[T("Empresa", "Company", "企业"), <b>{c.name}</b>], ["CNPJ", <span className="mono">{c.cnpj}</span>], [T("Pagador autorizado", "Authorised payer", "授权付款人"), c.payer + " · " + TA(c.payerTitle)], [T("Caso", "Case", "案件"), <span className="mono">{k?.id || "—"}</span>]]} /></Box>
    <Msg tone="ok">{c.acct ? T("Conta nomeada em USD aberta.", "USD named account opened.", "USD 实名账户已开立。") : T("Abrindo uma conta nomeada em USD.", "Opening a USD named account.", "正在开立 USD 实名账户。")}</Msg>
    <div className="mt-auto flex flex-col gap-2"><Cta onClick={() => A.bStep(2)}>{T("Ver minha conta em USD", "See my USD account", "查看 USD 账户")}</Cta><Btn v="ghost" onClick={A.bNewCompany}>{T("Simular o cadastro de outra empresa", "Simulate onboarding another company", "模拟另一家企业开户")}</Btn></div></>; }
  if (b.step === 2) {
    if (!c.acct) return <><H4 sub={T("Uma conta em dólar no nome legal da empresa.", "A dollar account in the company's legal name.", "以公司法定名称开立的美元账户。")}>{T("Conta nomeada em USD", "USD named account", "USD 实名账户")}</H4><div className="mt-auto"><Cta onClick={A.bOpenAcct}>{T("Abrir conta em USD", "Open USD account", "开立 USD 账户")}</Cta></div></>;
    return <>
      <Back to={() => A.bStep(1)} />
      <H4>{T("Dados da conta em USD", "USD account details", "USD 账户信息")}</H4>
      <Box tone="dark"><div className="flex items-center gap-2 text-[12.5px] opacity-75"><span className="text-[16px]">🇺🇸</span>{T("Conta nomeada em USD", "USD named account", "USD 实名账户")}</div><div className="mt-1 text-[12px] opacity-60">{T("Saldo disponível", "Available balance", "可用余额")}</div><div className="fig text-[30px] font-bold">{money(c.bal.USD, "USD")}</div><span className="mt-1 block h-1 w-14 rounded bg-brand" /></Box>
      <KV rows={[[T("Titular", "Account name", "户名"), c.name], [T("Número da conta", "Account number", "账号"), <span className="mono">{c.acct}</span>], [T("Instituição", "Institution", "开户机构"), T("Banco parceiro (a confirmar)", "Partner bank (to be confirmed)", "合作银行（待确认）")], ["SWIFT / routing", T("a confirmar", "to be confirmed", "待确认")]]} />
      <Msg>{T("Esta conta só aceita entradas e pagamentos em nome da sua empresa. Para aportar a partir do Brasil, use Pix.", "This account only accepts inflows and payments in your company's name. To fund from Brazil, use Pix.", "此账户仅接受以本公司名义的入账和付款。从巴西入金请使用 Pix。")}</Msg>
      <div className="mt-auto grid grid-cols-2 gap-2"><Btn className="h-12 rounded-xl" onClick={() => copyText(c.name + " · " + c.acct)}><Copy className="h-4 w-4" />{T("Compartilhar", "Share details", "分享信息")}</Btn><Btn v="brand" className="h-12 rounded-xl" onClick={() => A.bStep(3)}>{T("Aportar com Pix", "Fund with Pix", "Pix 入金")}</Btn></div>
    </>;
  }
  if (b.step === 3) return <Fund />;
  if (b.step === 4) return <HomeScr />;
  if (b.step === 5) return <SupScr />;
  const sp = supBy(b.sup);
  if (!sp) { if (b.step >= 6 && b.step < 8) return <><Msg tone="warn">{T("Escolha um fornecedor primeiro.", "Pick a supplier first.", "请先选择供应商。")}</Msg><Btn onClick={() => A.bStep(5)}>{T("Adicionar fornecedor", "Add supplier", "添加供应商")}</Btn></>; }
  if (b.step === 6 && sp) return <CcyScr s={sp} />;
  if (b.step === 7 && sp) return <ReviewScr s={sp} />;
  return <TrackScr />;
}

function Fund() {
  const { S } = useApp();
  const b = S.sess, c = sessCust()!, q = b.quote, left = q ? q.exp - Date.now() : 0, pixLeft = b.pixExp - Date.now(), dep = S.pix.find((x) => x.id === b.lastDep);
  if (dep) return <>
    <div className="grid h-14 w-14 place-items-center rounded-full bg-ok-soft text-ok"><Check className="h-8 w-8" strokeWidth={3} /></div>
    <H4>{T("Creditado", "Credited", "已入账")}</H4>
    <Box><KV rows={[[T("Referência", "Reference", "参考号"), <span className="mono">{dep.id}</span>], [T("Creditado às", "Credited at", "入账时间"), clock(dep.at)], [T("Valor", "Amount", "金额"), money(dep.out || dep.brl, dep.conv || "BRL")], [T("Saldo em ", "Balance in ", "余额 ") + (dep.conv || "BRL"), <b>{money(c.bal[dep.conv || "BRL"], dep.conv || "BRL")}</b>]]} /></Box>
    <p className="text-[13px] text-ok">+{money(dep.out || dep.brl, dep.conv || "BRL")}</p>
    <div className="mt-auto grid grid-cols-2 gap-2"><Btn className="h-12 rounded-xl" onClick={() => A.bStep(4)}>{T("Início", "Home", "首页")}</Btn><Btn v="brand" className="h-12 rounded-xl" onClick={() => A.bStep(5)}>{T("Pagar fornecedor", "Pay a supplier", "付款给供应商")}</Btn></div></>;
  if (q && b.pixExp) return <>
    <Back to={() => A.bSet({ pixExp: 0 })} />
    <H4 sub={T("Pague no app do seu banco. O valor é creditado na taxa travada.", "Pay in your bank app. The amount is credited at the locked rate.", "请在银行应用中付款，按锁定汇率入账。")}>{T("Pagar com Pix", "Pay with Pix", "Pix 付款")}</H4>
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-line p-4"><FakeQR seed={q.brl | 0} /><div className="fig text-[22px] font-bold">{money(q.brl, "BRL")}</div><span className={cn("num rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold", pixLeft > 0 ? "bg-brand-soft" : "bg-hot-soft text-hot")}>{pixLeft > 0 ? T("Pague em ", "Pay within ", "请在 ") + mmss(pixLeft) + T("", "", " 内付款") : T("expirado", "expired", "已过期")}</span></div>
    <code className="mono block rounded-lg bg-sunk px-3 py-2 text-[11.5px] [overflow-wrap:anywhere]">00020126-DEMO-PIX-{q.id}-NAO-PAGAVEL</code>
    <div className="mt-auto grid grid-cols-2 gap-2"><Btn className="h-12 rounded-xl" onClick={() => copyText("00020126-DEMO-PIX-" + q.id)}><Copy className="h-4 w-4" />{T("Copiar código", "Copy code", "复制代码")}</Btn><Btn v="brand" className="h-12 rounded-xl" disabled={pixLeft <= 0} onClick={A.bPixPaid}>{T("Simular Pix pago", "Simulate Pix paid", "模拟已付款")}</Btn></div></>;
  const opts: ["BRL" | "USD" | "CNY", string, string][] = [["BRL", T("Manter em BRL", "Keep BRL", "保留 BRL"), T("sem conversão", "no conversion", "不换汇")], ["USD", T("Converter para USD", "Convert to USD", "换成 USD"), "1 USD = " + num(rateOf(S.routes["BRL-USD"]), 4) + " BRL"], ["CNY", T("Converter para CNY", "Convert to CNY", "换成 CNY"), "1 CNY = " + num(rateOf(S.routes["BRL-CNY"]), 4) + " BRL"]];
  return <>
    <Back to={() => A.bStep(2)} />
    <H4>{T("Aportar com Pix", "Fund with Pix", "Pix 入金")}</H4>
    <div className="flex gap-1.5 text-[12px] font-medium">{[T("Valor", "Amount", "金额"), T("Cotação", "Quote", "报价"), T("Pagar", "Pay", "付款")].map((x, i) => <span key={i} className={cn("flex-1 rounded-full py-1 text-center", (i === 0 && !q) || (i === 1 && q) ? "bg-ink text-bg" : "bg-sunk text-ink3")}>{i + 1}. {x}</span>)}</div>
    {!S.flags.fund && <Msg tone="bad">{T("Aporte por Pix desligado no console.", "Pix funding is switched off in the console.", "控制台已关闭 Pix 入金。")}</Msg>}
    <Field label={T("Você envia (BRL)", "You send (BRL)", "您汇出（BRL）")}><NumIn id="b-fund" value={b.fundAmt} min={1} step={1000} className="h-12 w-full text-[20px]" onCommit={(v) => A.bSet({ fundAmt: v, quote: null })} /></Field>
    <div className="grid gap-1.5">{opts.map(([k, l, s]) => <button key={k} type="button" aria-pressed={b.fundTo === k} onClick={() => A.bSet({ fundTo: k, quote: null })} className={cn("flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-[13.5px]", b.fundTo === k ? "border-ink ring-1 ring-ink" : "border-line2")}><span className="font-medium">{l}</span><span className="text-[12px] text-ink3">{s}</span></button>)}</div>
    {q && <div className="rounded-2xl border border-line p-3">
      <div className="mb-2 flex items-center justify-between"><b className="text-[13.5px]">{T("Cotação travada", "Locked quote", "锁定报价")} <span className="mono font-normal text-ink3">{q.id}</span></b><span className={cn("num rounded-full px-2 text-[12px] font-semibold", left > 0 ? "bg-brand-soft" : "bg-hot-soft text-hot")}>{left > 0 ? mmss(left) : T("expirada", "expired", "已过期")}</span></div>
      <KV rows={q.to === "BRL" ? [[T("Você recebe", "You receive", "您将收到"), money(q.brl, "BRL"), true]] : [
        [T("Você envia", "You send", "您汇出"), money(q.brl, "BRL")], [T("Tarifa", "Fee", "手续费"), "− " + money(q.fee, "BRL")], ["IOF", "− " + money(q.tax, "BRL")], [T("Valor convertido", "Converted amount", "换汇金额"), money(q.net, "BRL")],
        [T("Taxa (spread " + pct(q.spread, 2) + " incluído)", "Rate (" + pct(q.spread, 2) + " spread included)", "汇率（含 " + pct(q.spread, 2) + " 点差）"), "1 " + q.to + " = " + num(q.rate, 4) + " BRL"], [T("Você recebe", "You receive", "您将收到"), money(q.out, q.to), true]]} />
      {q.to !== "BRL" && <p className="mt-2 text-[11.5px] leading-snug text-ink3">{"(" + num(q.brl, 2) + " − " + num(q.fee, 2) + " − " + num(q.tax, 2) + ") ÷ " + num(q.rate, 4) + " = " + num(q.out, 2) + " " + q.to + " · " + T("executado por PSAV parceiro licenciado", "executed by a licensed PSAV partner", "由持牌 PSAV 合作方执行")}</p>}
    </div>}
    <div className="mt-auto">{!q || left <= 0 ? <Cta disabled={!S.flags.fund} onClick={A.bQuote}><Lock className="h-4 w-4" />{q ? T("Nova cotação", "New quote", "重新报价") : T("Ver cotação", "Get a quote", "获取报价")}</Cta> : <Cta onClick={A.bQuoteOk}>{T("Confirmar e pagar com Pix", "Confirm and pay with Pix", "确认并 Pix 付款")}</Cta>}
      <p className="mt-2 text-center text-[11.5px] text-ink3">{T("Cotação válida por " + S.quoteSec + " s · pague o Pix em até " + S.pixMin + " min", "Quote valid " + S.quoteSec + " s · pay the Pix within " + S.pixMin + " min", "报价有效 " + S.quoteSec + " 秒 · 请在 " + S.pixMin + " 分钟内付款")}</p></div>
  </>;
}

function actSt(ref?: string, st?: string): [string, string] | null {
  const p = payBy(ref); if (p) return [PST[p.status][0], pstTxt(p.status)];
  const x = app.S.pix.find((y) => y.id === ref); if (x) return x.status === "matched" ? ["ok", T("Creditado", "Credited", "已到账")] : x.status === "returned" ? ["mute", T("Devolvido", "Returned", "已退回")] : ["warn", T("Em análise", "Under review", "审核中")];
  if (st === "returned") return ["mute", T("Devolvido", "Returned", "已退回")];
  if (st === "completed") return ["ok", T("Concluído", "Completed", "已完成")];
  return null;
}
function HomeScr() {
  const { S } = useApp();
  const b = S.sess, c = sessCust()!, acts = S.acts.filter((a) => a.cust === c.id).slice(0, 6), [amt, setAmt] = React.useState(10000), [to, setTo] = React.useState<"USD" | "CNY">("USD");
  const qa: [string, React.ComponentType<{ className?: string }>, () => void][] = [[T("Aportar", "Fund", "入金"), ArrowDownLeft, () => A.bStep(3)], [T("Converter", "Convert", "换汇"), RefreshCw, () => A.bSet({ home: b.home === "convert" ? null : "convert" })], [T("Pagar", "Pay", "付款"), Send, () => A.bStep(5)], [T("Sacar", "Withdraw", "提现"), ArrowUpRight, () => A.bSet({ home: b.home === "withdraw" ? null : "withdraw" })]];
  return <>
    <Box tone="dark"><div className="flex items-center justify-between text-[12.5px] opacity-75"><span>🇺🇸 USD</span><span className="mono">····{c.acct.slice(-4)}</span></div><div className="fig mt-1 text-[30px] font-bold">{money(c.bal.USD, "USD")}</div><span className="mt-1 block h-1 w-14 rounded bg-brand" /></Box>
    <div className="grid grid-cols-2 gap-2">{(["BRL", "CNY"] as const).map((k) => <Box key={k} className="p-3"><div className="text-[12px] text-ink3">{k === "BRL" ? "🇧🇷 BRL" : "🇨🇳 CNY"}</div><div className="fig truncate text-[17px] font-bold" title={money(c.bal[k], k)}>{money(c.bal[k], k)}</div></Box>)}</div>
    <p className="-mt-1 text-[11.5px] text-ink3">{T("Cada moeda separada, sem total combinado.", "Each currency apart, no blended total.", "各币种分开显示，不合并。")}</p>
    <div className="grid grid-cols-4 gap-1.5">{qa.map(([l, Ic, f]) => <button key={l} type="button" onClick={f} className="flex flex-col items-center gap-1 rounded-xl py-2 text-[12px] font-medium hover:bg-sunk"><span className="grid h-10 w-10 place-items-center rounded-full bg-brand text-brand-ink"><Ic className="h-[18px] w-[18px]" /></span>{l}</button>)}</div>
    {b.home === "convert" && <div className="rounded-2xl border border-line p-3"><div className="mb-2 text-[13px] font-semibold">{T("Converter do saldo em BRL", "Convert from the BRL balance", "从 BRL 余额换汇")}</div><div className="flex gap-2"><NumIn value={amt} min={1} step={1000} className="h-10 flex-1" label="BRL" onCommit={setAmt} /><select value={to} onChange={(e) => setTo(e.target.value as "USD" | "CNY")} className="h-10 rounded-lg border border-line2 bg-panel px-2 text-[14px]"><option>USD</option><option>CNY</option></select></div>
      <p className="mt-1.5 text-[12px] text-ink3">≈ {money(Math.max(0, amt - S.routes[to === "USD" ? "BRL-USD" : "BRL-CNY"].fee) / rateOf(S.routes[to === "USD" ? "BRL-USD" : "BRL-CNY"]), to)} · {T("tarifa ", "fee ", "费用 ")}{money(S.routes[to === "USD" ? "BRL-USD" : "BRL-CNY"].fee, "BRL")}</p><Btn v="primary" className="mt-2 w-full" onClick={() => A.bConvert(amt, to)}>{T("Converter agora", "Convert now", "立即换汇")}</Btn></div>}
    {b.home === "withdraw" && <div className="rounded-2xl border border-line p-3"><div className="mb-2 text-[13px] font-semibold">{T("Sacar BRL por Pix para a conta da empresa", "Withdraw BRL by Pix to the company account", "通过 Pix 提现 BRL 至公司账户")}</div><NumIn value={amt} min={1} step={1000} className="h-10 w-full" label="BRL" onCommit={setAmt} /><p className="mt-1.5 text-[12px] text-ink3">{T("Tarifa ", "Fee ", "费用 ") + money(S.routes["BRL-PIX"].fee, "BRL")}</p><Btn v="primary" className="mt-2 w-full" onClick={() => A.bWithdraw(amt)}>{T("Sacar", "Withdraw", "提现")}</Btn></div>}
    <div className="flex items-center justify-between"><b className="text-[14px]">{T("Atividade recente", "Recent activity", "最近交易")}</b></div>
    <ul className="-mt-1 divide-y divide-line">
      {acts.map((t, i) => { const st = actSt(t.ref, t.st), p = payBy(t.ref); return (
        <li key={i}><button type="button" disabled={!p} onClick={() => p && A.bSet({ lastPay: p.id, step: 8, sup: p.chan !== "pix" ? p.to : app.S.sess.sup })} className="flex w-full items-center gap-2.5 py-2.5 text-left text-[13px] disabled:cursor-default">
          <span className={cn("grid h-8 w-8 flex-none place-items-center rounded-full", t.amt >= 0 ? "bg-ok-soft text-ok" : "bg-sunk text-ink2")}>{t.amt >= 0 ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}</span>
          <span className="min-w-0 flex-1"><span className="block truncate font-medium">{TA(t.k)}</span><span className="text-[11.5px] text-ink3">{when(t.t)}</span></span>
          <span className="text-right"><span className={cn("num block font-semibold", t.amt >= 0 && "text-ok")}>{(t.amt >= 0 ? "+" : "−") + money(Math.abs(t.amt), t.ccy)}</span>{st && <Chip tone={st[0] as "ok"} className="mt-0.5">{st[1]}</Chip>}</span>
        </button></li>); })}
    </ul>
    <div className="grid grid-cols-2 gap-2">
      <button type="button" onClick={() => go({ page: "phases", sec: "s-escrow" })} className="rounded-xl border border-line p-2.5 text-left text-[12.5px] hover:border-ink"><ShieldCheck className="mb-1 h-4 w-4" /><b className="block">{T("Escrow", "Escrow", "担保交易")}</b><span className="text-ink3">{T("Fase 2 · em breve", "Phase 2 · soon", "第二阶段 · 即将推出")}</span></button>
      <button type="button" onClick={() => go({ page: "phases", sec: "s-finance" })} className="rounded-xl border border-line p-2.5 text-left text-[12.5px] hover:border-ink"><Landmark className="mb-1 h-4 w-4" /><b className="block">{T("Financiamento", "Trade finance", "贸易融资")}</b><span className="text-ink3">{T("Fase 3 · planejado", "Phase 3 · planned", "第三阶段 · 规划中")}</span></button>
    </div>
  </>;
}

const RECV: Record<string, [string, string, string]> = { usd: ["Conta nomeada em USD", "USD named account", "USD 实名账户"], cny: ["Conta vinculada em CNY", "CNY bound account", "CNY 绑定账户"], ars: ["CBU/CVU em ARS", "ARS CBU/CVU", "ARS CBU/CVU"] };
export function SupCard({ s }: { s: Sup }) {
  return (
    <div className="rounded-2xl border border-line p-3.5">
      <div className="flex items-start justify-between gap-2"><div className="min-w-0">{s.zh && <div lang="zh-CN" className="text-[16px] font-bold leading-tight">{s.zh}</div>}<div className={s.zh ? "text-[13px] text-ink2" : "text-[16px] font-bold"}>{s.en}</div></div>
        {s.st === "verified" ? <Chip tone="ok">{T("verificado", "verified", "已验证")}</Chip> : s.st === "pending" ? <Chip tone="warn">{T("em verificação", "verifying", "验证中")}</Chip> : <Chip tone="bad">{T("indisponível", "unavailable", "不可用")}</Chip>}</div>
      <KV className="mt-2" rows={[["Seller ID", <span className="mono">{s.id}</span>], [T("KYB aprovado", "KYB passed", "KYB 通过"), s.kybAt ? isoDay(s.kybAt) : "—"], [T("Recebe em", "Receiving", "收款账户"), s.recv.map((r) => TA(RECV[r])).join(" + ")], [T("Aceita", "Accepts", "可接受"), s.ccy.join(T(" ou ", " or ", " 或 "))]]} />
    </div>
  );
}
function SupScr() {
  const { S } = useApp();
  const b = S.sess, sp = b.sidIn.trim() ? supBy(b.sidIn.trim().toUpperCase()) : undefined;
  return <>
    <Back to={() => A.bStep(4)} />
    <H4 sub={T("Digite o Seller ID que o fornecedor enviou.", "Type the Seller ID the supplier sent you.", "输入供应商发来的 Seller ID。")}>{T("Adicionar fornecedor", "Add supplier", "添加供应商")}</H4>
    <Input id="b-sid" className="mono h-12 text-[18px] uppercase" value={b.sidIn} placeholder="S-001" onChange={(e) => A.bSet({ sidIn: e.target.value })} />
    {b.sidIn.trim() && (sp ? <><SupCard s={sp} />
      {sp.st !== "verified" && <Msg tone="warn">{sp.st === "pending" ? T("KYB ainda não concluído: não dá para pagar.", "KYB not completed yet: cannot be paid.", "KYB 尚未完成，暂不可付款。") : T("Seller ID revogado.", "Seller ID revoked.", "Seller ID 已撤销。")}</Msg>}
      <Msg>{T("Confirme que o nome legal confere com a fatura antes de pagar. Verificação não é garantia de entrega.", "Confirm the legal name matches the invoice before paying. Verification is not a delivery guarantee.", "付款前请确认法定名称与发票一致。验证不代表交付保证。")}</Msg></>
      : <Msg tone="bad">{T("Seller ID não encontrado.", "Seller ID not found.", "未找到该 Seller ID。")}</Msg>)}
    {!b.sidIn.trim() && <div><div className="mb-1.5 text-[12.5px] font-medium text-ink3">{T("Seus fornecedores", "Your suppliers", "我的供应商")}</div><ul className="divide-y divide-line rounded-2xl border border-line">{b.saved.map((id) => { const s = supBy(id)!; return <li key={id}><button type="button" onClick={() => A.bPickSup(id)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[13px] hover:bg-sunk"><span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-sunk"><Store className="h-4 w-4" /></span><span className="min-w-0 flex-1"><b className="block truncate">{supName(s)}</b><span className="mono text-[11.5px] text-ink3">{s.id}</span></span><ArrowRight className="h-4 w-4 text-ink3" /></button></li>; })}</ul>
      <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] text-ink3">{T("Experimente: ", "Try: ", "试试：")}{S.sups.filter((s) => b.saved.indexOf(s.id) < 0).slice(0, 4).map((s) => <button key={s.id} type="button" onClick={() => A.bSet({ sidIn: s.id })} className="mono rounded-md bg-sunk px-2 py-0.5 text-ink2 hover:text-ink">{s.id}</button>)}</div></div>}
    <div className="mt-auto grid grid-cols-2 gap-2"><Btn className="h-12 rounded-xl" disabled={!(sp && sp.st === "verified")} onClick={() => A.bSupAdd(false)}>{T("Só adicionar", "Only add to list", "仅加入列表")}</Btn><Btn v="brand" className="h-12 rounded-xl" disabled={!(sp && sp.st === "verified")} onClick={() => A.bSupAdd(true)}>{T("Adicionar e pagar", "Add and pay", "添加并付款")}</Btn></div>
  </>;
}
function CcyScr({ s }: { s: Sup }) {
  const { S } = useApp();
  const b = S.sess, rate = rateOf(S.routes["USD-CNY"]), cny = Math.round(b.usdPrice * rate), qu = quotePay(S, "USD", b.usdPrice), qc = quotePay(S, "CNY", cny);
  const okU = S.flags.payUSD && s.ccy.indexOf("USD") >= 0, okC = S.flags.payCNY && s.ccy.indexOf("CNY") >= 0;
  const opt = (c: "USD" | "CNY", ok: boolean, big: string, sub: string, debit: number) => (
    <button type="button" aria-pressed={b.payCcy === c} disabled={!ok} onClick={() => A.bSet({ payCcy: c, pq: null })} className={cn("rounded-2xl border p-3.5 text-left transition disabled:opacity-40", b.payCcy === c ? "border-ink ring-1 ring-ink" : "border-line2 hover:border-ink")}>
      <div className="flex items-center justify-between"><span className="fig text-[22px] font-bold">{big}</span>{b.payCcy === c && <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-brand-ink"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>}</div>
      <div className="mt-0.5 text-[12.5px] text-ink2">{sub}</div>
      <div className="mt-1.5 text-[12.5px]">{T("Débito ", "Debit ", "扣款 ")}<b className="num">{money(debit, "USD")}</b>{!ok && " · " + T("indisponível", "unavailable", "不可用")}</div>
    </button>
  );
  return <>
    <Back to={() => A.bStep(5)} />
    <H4 sub={supName(s, true) + " · " + s.id}>{T("Pagar em USD ou CNY", "Pay in USD or CNY", "用 USD 或 CNY 付款")}</H4>
    <Field label={T("Preço do pedido em USD", "Order price in USD", "订单 USD 价格")}><NumIn id="b-price" value={b.usdPrice} min={1} step={500} className="h-11 w-full text-[18px]" onCommit={(v) => A.bSet({ usdPrice: v, pq: null })} /></Field>
    <div className="grid gap-2">
      {opt("USD", okU, money(b.usdPrice, "USD"), T("Para a conta nomeada em USD do fornecedor", "To the supplier's USD named account", "付至供应商 USD 实名账户"), qu.debit)}
      {opt("CNY", okC, money(cny, "CNY"), T("O parceiro na China converte e paga a conta em CNY", "The China partner converts and pays the CNY account", "中国合作方换汇并付至 CNY 账户"), qc.debit)}
    </div>
    <p className="rounded-xl bg-sunk px-3 py-2 text-[12px] leading-snug text-ink2">{T("CNY recebido = USD pago × taxa travada", "CNY received = USD paid × locked rate", "收到 CNY = 支付 USD × 锁定汇率")}: {num(b.usdPrice, 0)} × {num(rate, 4)} = {num(cny, 0)}<br />{T("Débito = USD pago + tarifa", "Debit = USD paid + fee", "扣款 = 支付 USD + 费用")}: {num(qc.prin, 2)} + {num(qc.fee, 0)} = {num(qc.debit, 2)}</p>
    <div className="mt-auto"><Cta disabled={!(b.payCcy === "USD" ? okU : okC)} onClick={() => { A.bRequote(); A.bStep(7); }}>{T("Continuar", "Continue", "继续")}</Cta></div>
  </>;
}
function ReviewScr({ s }: { s: Sup }) {
  const { S } = useApp();
  const b = S.sess, c = sessCust()!, amt = payAmt(), q = quotePay(S, b.payCcy, amt), left = b.pq ? b.pq.exp - Date.now() : 0, lim = limitCheck(c.id, q.prin), hit = ruleHit(c.id, s.id, q.prin), short = q.debit > c.bal.USD + 1e-9;
  const docsMiss = !b.inv.trim() || !b.pack;
  React.useEffect(() => { if (!b.pq) A.bRequote(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const t = tierOf(c), u = usage(c.id);
  return <>
    <Back to={() => A.bStep(6)} />
    <div className="flex items-center justify-between"><H4>{T("Revisar pagamento", "Review payment", "核对付款")}</H4>{b.pq && <span className={cn("num rounded-full px-2 text-[12px] font-semibold", left > 0 ? "bg-brand-soft" : "bg-hot-soft text-hot")}>{left > 0 ? mmss(left) : T("atualizar", "refresh", "需刷新")}</span>}</div>
    <Box className="p-3"><KV rows={[
      [T("Favorecido", "Payee", "收款方"), <span><b lang={s.zh ? "zh-CN" : undefined}>{s.zh || s.en}</b>{s.zh && <span className="block text-[12px] text-ink2">{s.en}</span>}</span>],
      [T("Conta", "Account", "账户"), T("final ", "ending ", "尾号 ") + s.acct + " · " + b.payCcy],
      [T("De", "From", "付款账户"), T("Conta USD ····", "USD account ····", "USD 账户 ····") + c.acct.slice(-4)],
      [T("Fornecedor recebe", "Supplier receives", "供应商收到"), <b>{money(amt, b.payCcy)}</b>],
      ...(b.payCcy === "CNY" ? [[T("Taxa travada", "Locked rate", "锁定汇率"), "1 USD = " + num(q.rate, 4) + " CNY"]] as [string, string][] : []),
      [T("Valor em USD", "USD amount", "USD 金额"), money(q.prin, "USD")], [T("Tarifa", "Fee", "手续费"), money(q.fee, "USD")],
      [T("Débito total", "Total debit", "扣款总额"), money(q.debit, "USD"), true],
    ]} /><p className="mt-2 text-[11.5px] text-ink3">{T("Chegada: conforme confirmação do canal de repasse.", "Arrival: per payout channel confirmation.", "到账时间：以付款通道确认为准。")}</p></Box>
    <div className="grid grid-cols-2 gap-2"><Field label={T("Pedido", "Order", "订单号")}><Input className="mono h-9" value={b.order} onChange={(e) => A.bSet({ order: e.target.value })} /></Field><Field label={T("Fatura", "Invoice", "发票号")}><Input className="mono h-9" value={b.inv} placeholder="INV-…" onChange={(e) => A.bSet({ inv: e.target.value })} /></Field></div>
    <div className="flex flex-wrap gap-1.5">{([["pack", PDOC_L.pack], ["contract", PDOC_L.contract]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={b[k]} onClick={() => A.bSet({ [k]: !b[k] })} className={cn("inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12.5px] font-medium", b[k] ? "border-ink bg-ink text-bg" : "border-dashed border-line2 text-ink2")}>{b[k] ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}{TA(l)}{k === "contract" && <span className="opacity-70"> · {T("opcional", "optional", "可选")}</span>}</button>)}</div>
    {short && <Msg tone="bad">{T("Saldo em USD insuficiente. ", "Not enough USD balance. ", "USD 余额不足。")}<button type="button" className="font-semibold underline" onClick={() => A.bStep(3)}>{T("Aportar", "Fund", "入金")}</button></Msg>}
    {lim && <Msg tone="bad">{lim}</Msg>}
    {!lim && hit && <Msg tone="warn">{TA(hit)} → {T("revisão manual", "manual review", "人工复核")}</Msg>}
    {docsMiss && <Msg tone="warn">{T("Sem fatura ou romaneio, o pagamento fica em “documentos necessários” por até 3 dias.", "Without invoice or packing list, the payment waits in “documents needed” for up to 3 days.", "缺少发票或装箱单时，付款将停在“需补充文件”，最多 3 天。")}</Msg>}
    <p className="text-[11.5px] leading-snug text-ink3">{T("Se a cotação mudar, confira o novo valor. Uso hoje: ", "If the quote changes, check the updated amount. Used today: ", "报价变化时请核对新金额。今日已用：") + money(u.day, "USD") + " / " + money(t.daily, "USD") + ". " + T("Custódia, câmbio e pagamento por instituições parceiras licenciadas.", "Custody, conversion and payment by licensed partner institutions.", "托管、换汇和付款由持牌合作机构执行。")}</p>
    <div className="mt-auto"><button type="button" disabled={short || !!lim || !b.order.trim()} onClick={left > 0 ? A.bConfirm : A.bRequote} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[15px] font-semibold text-brand-ink transition hover:brightness-95 disabled:bg-sunk disabled:text-ink3">
      {left > 0 ? <><ScanFace className="h-5 w-5" />{T("Confirmar pagamento ", "Confirm payment ", "确认付款 ") + money(q.debit, "USD")}</> : <><RefreshCw className="h-4 w-4" />{T("Atualizar cotação", "Refresh quote", "刷新报价")}</>}</button></div>
  </>;
}
function TrackScr() {
  const { S } = useApp();
  const p = payBy(S.sess.lastPay);
  React.useEffect(() => { if (p && p.status === "processing" && p.mine) A.autoRun(p.id); }, [p?.id, p?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return <><Msg>{T("Nenhum pagamento selecionado.", "No payment selected.", "未选择付款。")}</Msg><Btn onClick={A.bNewPay}>{T("Novo pagamento", "New payment", "新付款")}</Btn></>;
  const steps: [string, boolean, boolean][] = [[T("Processando", "Processing", "处理中"), true, p.status === "processing"], [T("Em revisão", "Under review", "审核中"), p.status !== "processing" || p.stage >= 3, p.status === "review" || p.status === "docs"], [T("Concluído", "Completed", "已完成"), p.status === "completed", false]];
  const cust = [T("Você confirmou", "You confirmed", "您已确认"), T("USD debitado", "USD debited", "USD 已扣款"), T("Parceiro converteu e pagou", "Partner converted and paid", "合作方已换汇并付款"), T("Fornecedor creditado", "Supplier credited", "供应商已入账")];
  return <>
    <button type="button" onClick={() => A.bStep(4)} className="-ml-1 inline-flex items-center gap-1 self-start text-[13px] text-ink2 hover:text-ink"><ArrowLeft className="h-4 w-4" />{T("Início", "Home", "首页")}</button>
    <div className="flex items-start justify-between gap-2"><div><div className="mono text-[12px] text-ink3">{p.id}</div><div className="fig text-[24px] font-bold leading-tight">{money(p.amt, p.ccy)}</div><div className="text-[13px] text-ink2">{payeeName(p)}</div></div>{payChip(p)}</div>
    <div className="flex items-center gap-1">{steps.map(([l, done, now], i) => <React.Fragment key={i}><span className={cn("flex-1 rounded-full py-1 text-center text-[11.5px] font-semibold", now ? "bg-warn-soft text-warn" : done ? "bg-ok-soft text-ok" : "bg-sunk text-ink3")}>{l}</span>{i < 2 && <ArrowRight className="h-3 w-3 flex-none text-ink3" />}</React.Fragment>)}</div>
    {p.status === "docs" && <><Msg tone="warn">{T("Documentos necessários. Envie até ", "Documents needed. Upload before ", "需补充文件。请于 ") + (p.due ? isoDay(p.due) + " " + clock(p.due) : "") + T(".", ".", " 前上传。")}</Msg><DocsList p={p} upload={(k) => A.docUpload(p.id, k)} /><p className="text-[11.5px] leading-snug text-ink3">{T("Se faltar documento no prazo, o pagamento é cancelado e o valor volta à sua conta em USD.", "If a document is still missing at the deadline, the payment is cancelled and the money returns to your USD account.", "若截止时仍缺文件，付款将取消，资金退回您的 USD 账户。")}</p></>}
    {p.status === "review" && <Msg tone="warn">{T("Em revisão pelo time de operações", "Under review by the operations team", "运营团队审核中")}{p.why ? ": " + TA(p.why) : "."} <button type="button" className="font-semibold underline" onClick={() => go({ page: "console", mod: "pay", sel: p.id })}>{T("abrir no console", "open in console", "在控制台打开")}</button></Msg>}
    {(p.status === "failed" || p.status === "refunded" || p.status === "cancelled") && <Msg tone="bad">{p.why ? TA(p.why) + ". " : ""}{T("O valor voltou à sua conta em USD.", "The money returned to your USD account.", "资金已退回您的 USD 账户。")}</Msg>}
    {p.status === "timeout" && <Msg tone="warn">{T("Aguardando confirmação do parceiro. O time já está verificando.", "Waiting for partner confirmation. The team is checking.", "等待合作方确认，团队正在核实。")}</Msg>}
    <ol className="rounded-2xl border border-line p-3">{[1, 2, 3, 4].map((i, j) => { const done = p.stage >= i && !!p.t[i]; return <li key={i} className="flex items-center justify-between gap-2 py-1.5 text-[13px]"><span className="flex items-center gap-2"><span className={cn("grid h-5 w-5 place-items-center rounded-full", done ? "bg-ok-fill text-white" : "bg-sunk text-ink3 ring-1 ring-line2")}>{done ? <Check className="h-3 w-3" strokeWidth={3} /> : j + 1}</span><span className={done ? "font-medium" : "text-ink3"}>{cust[j]}</span></span><span className="num text-[12px] text-ink3">{done ? clock(p.t[i]) : ""}</span></li>; })}</ol>
    {p.status === "completed" && <Box className="p-3"><KV rows={[[T("Total debitado", "Total debited", "扣款总额"), money(p.debit, p.src)], [T("Pedido", "Order", "订单"), <span className="mono">{p.order}{p.docs[0]?.ref ? " · " + p.docs[0].ref : ""}</span>], [T("Recibo", "Receipt", "回单"), <Chip tone="ok">{T("gerado", "generated", "已生成")}</Chip>]]} /></Box>}
    <div className="mt-auto grid grid-cols-2 gap-2">{p.status === "completed" ? <Btn className="h-12 rounded-xl" onClick={() => deliver("receipt-" + p.id + ".html", receiptHTML(p), "text/html")}><Download className="h-4 w-4" />{T("Recibo", "Receipt", "回单")}</Btn> : <Btn className="h-12 rounded-xl" onClick={() => go({ page: "console", mod: "pay", sel: p.id })}>{T("Ver no console", "See in console", "在控制台查看")}</Btn>}<Btn v="brand" className="h-12 rounded-xl" onClick={A.bNewPay}>{T("Novo pagamento", "New payment", "新付款")}</Btn></div>
  </>;
}

// ========== STEPPER, SELLER APP, PAGE ==========
function Stepper() {
  const { S } = useApp();
  const b = S.sess, mx = bMax();
  const row = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(()=>{
    const el = row.current, active = el?.querySelector<HTMLElement>('[aria-current="step"]');
    if(el && active) el.scrollLeft += active.getBoundingClientRect().left - el.getBoundingClientRect().left - (el.clientWidth-active.offsetWidth)/2;
  },[b.step]);
  return (
    <div ref={row} className="scroll-x -mx-4 px-4 sm:mx-0 sm:px-0">
      <div className="grid min-w-[800px] grid-cols-8 gap-1">
        <div className="col-span-2 mb-1 border-b-2 border-ink pb-1 text-[12.5px] font-medium text-ink2">{T("Uma vez por empresa", "Once per company", "每家公司一次")}</div>
        <div className="col-span-6 mb-1 border-b-2 border-brand pb-1 text-[12.5px] font-medium text-ink2">{T("A cada pagamento", "For each payment", "每笔付款")}</div>
        {BSTEPS.map((s, i) => { const n = i + 1, cur = b.step === n && !(b.ob && n > 1), locked = n > mx, done = !locked && n < b.step; return (
          <button key={n} type="button" onClick={() => A.bStep(n)} aria-current={cur ? "step" : undefined} disabled={locked}
            className={cn("flex flex-col items-start gap-1 rounded-lg p-2 text-left transition", cur ? "bg-brand-soft ring-1 ring-brand" : "hover:bg-sunk", locked && "opacity-45")}>
            <span className={cn("grid h-6 w-6 place-items-center rounded-full text-[12px] font-bold", cur ? "bg-brand text-brand-ink" : done ? "bg-ink text-bg" : "bg-sunk text-ink2 ring-1 ring-line2")}>{done && !cur ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : locked ? <Lock className="h-3 w-3" /> : n}</span>
            <span className="text-[12.5px] font-semibold leading-tight">{TA(s[0])}</span><span className="text-[11.5px] leading-tight text-ink3">{TA(s[1])}</span>
          </button>); })}
      </div>
    </div>
  );
}
export function SellerApp({ sid }: { sid: string }) {
  const { S } = useApp();
  const s = supBy(sid)!, rec = S.payments.filter((p) => p.to === sid && p.status === "completed").sort((a, b) => (b.t[4] || b.at) - (a.t[4] || a.at)).slice(0, 4);
  return (
    <Phone className="max-w-[340px]" bar={<div className="grid grid-cols-4 border-t border-line text-[10.5px] text-ink3">{[[Home, T("Início", "Home", "首页")], [Receipt, T("Recebidos", "Receipts", "收款")], [Send, T("Pedidos", "Orders", "订单")], [FileText, T("Faturas", "Invoices", "发票")]].map(([Ic, l], i) => { const I = Ic as React.ComponentType<{ className?: string }>; return <span key={i} className={cn("flex flex-col items-center gap-0.5 py-2", i === 0 && "font-semibold text-ink")}><I className="h-4 w-4" />{l as string}{i === 0 && <i className="h-0.5 w-5 rounded bg-brand" />}</span>; })}</div>}>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between"><span className="flex items-center gap-2"><Logo className="h-7 w-7 text-[14px]" /><b className="font-display text-[16px]">NexaPay</b></span><span lang="zh-CN" className="max-w-[45%] truncate text-[12px] text-ink2">{s.zh || s.en}</span></div>
        <Box tone="brand" className="p-3"><div className="text-[12px] text-ink2">{T("Meu Seller ID", "My Seller ID", "我的 Seller ID")}</div><div className="mono text-[26px] font-bold">{s.id}</div><p className="text-[11.5px] leading-snug text-ink2">{T("Envie o Seller ID ao comprador brasileiro: ele confere seu nome legal antes de pagar.", "Send your Seller ID to Brazilian buyers: they can verify your legal name before paying.", "把 Seller ID 发给巴西买家，对方即可核验您的法定名称后付款。")}</p></Box>
        <Box tone="dark" className="p-3"><div className="text-[12px] opacity-70">🇺🇸 {T("Conta nomeada em USD · disponível", "USD named account · available", "USD 实名账户 · 可用余额")}</div><div className="fig text-[24px] font-bold">{num(s.usdBal, 2)}</div><span className="mt-1 block h-1 w-12 rounded bg-brand" /></Box>
        <b className="text-[13.5px]">{T("Recebimentos recentes", "Recent receipts", "最近收款")}</b>
        <ul className="-mt-1 divide-y divide-line">{rec.length ? rec.map((p) => <li key={p.id} className="flex items-start gap-2 py-2 text-[12.5px]"><ArrowDownLeft className="mt-0.5 h-4 w-4 flex-none text-ok" /><span className="min-w-0 flex-1"><b className="block truncate">{custBy(p.cust)?.name}</b><span className="text-[11px] text-ink3">{T("Pedido ", "Order ", "订单 ") + p.order + " · " + when(p.t[4] || p.at)}</span></span><span className="text-right"><span className="num block font-semibold text-ok">+{money(p.amt, p.ccy)}</span><Chip tone="ok" className="mt-0.5">{T("creditado", "credited", "已到账")}</Chip></span></li>) : <li className="py-3 text-center text-[12px] text-ink3">—</li>}</ul>
      </div>
    </Phone>
  );
}

export default function Buyer() {
  const { S } = useApp();
  const b = S.sess, c = sessCust(), lp = payBy(b.lastPay);
  if (b.step > bMax()) b.step = bMax();
  const st = BSTEPS[b.step-1];
  const [open, setOpen] = React.useState(false), sid = b.sup || "S-001";
  const head = <div className="flex items-center gap-2.5 px-4 pb-3 pt-1"><Logo /><div className="min-w-0 flex-1 leading-tight"><div className="truncate text-[14px] font-semibold">{c ? c.name : b.ob?.reg?.name || T("Nova empresa", "New company", "新企业")}</div><div className="text-[12px] text-ink3">{b.ob ? T("Cadastro", "Onboarding", "开户") : T("Passo " + b.step + " de 8", "Step " + b.step + " of 8", "第 " + b.step + " / 8 步")}</div></div><Bell className="h-5 w-5 text-ink2" /></div>;
  const u = c ? usage(c.id) : null, t = c ? tierOf(c) : null;
  return (
    <div className="animate-rise">
      <PageHead listen="p-buyer" title={T("Fase 1 · Pagar: o app do comprador", "Phase 1 · Pay: the buyer app", "阶段一 · 支付：买方应用")}
        sub={T("Oito passos, da verificação da empresa ao recibo. Tudo o que você faz aqui cai no console: KYB, aportes, pagamentos, limites, documentos e exceções.", "Eight steps, from business verification to receipt. Everything you do here lands in the console: KYB, funding, payments, limits, documents and exceptions.", "从企业验证到回单共八步。您在此的所有操作都会进入控制台：KYB、入金、付款、限额、文件与异常。")} />
      <BuyerInsights />
      <div className="mb-3 flex items-center justify-between gap-2 text-[13px] md:hidden">
        <b>{b.step}/8 · {TA(st[0])}</b>
        <button type="button" className="nx-pill" onClick={()=>document.getElementById("s-sim")?.scrollIntoView({block:"start"})}>{T("Ir ao app","Go to app","前往应用")} ↓</button>
      </div>
      <Stepper />
      <div id="s-sim" className="mt-6 scroll-mt-20 grid items-start gap-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <Phone top={head}><div className="h-1 bg-sunk"><div className="h-full bg-brand transition-all" style={{ width: (b.ob ? (b.ob.k / 9) * 100 : (b.step / 8) * 100) + "%" }} /></div><div key={b.step + (b.ob ? "ob" + b.ob.k : "")} className="flex flex-1 animate-rise flex-col gap-3 p-4">{<Screen />}</div></Phone>
        <div className="flex flex-col gap-4">
          <Panel>
            <div className="text-[13px] text-ink3">{T("Passo " + b.step, "Step " + b.step, "第 " + b.step + " 步")}</div>
            <h2 className="mt-0.5 text-[22px] font-bold">{TA(st[0])}</h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <div><dt className="text-[12.5px] font-medium text-ink3">{T("O que o comprador faz", "What the buyer does", "买方操作")}</dt><dd className="mt-0.5 text-[14px] leading-relaxed">{TA(st[2])}</dd></div>
              <div><dt className="text-[12.5px] font-medium text-ink3">{T("Recurso-chave", "Key feature", "关键功能")}</dt><dd className="mt-0.5 text-[14px] leading-relaxed">{TA(st[3])}</dd></div>
            </dl>
          </Panel>
          <Panel>
            <div className="mb-2 flex items-center gap-2 text-[14px] font-semibold"><Wallet className="h-4 w-4 text-ink3" />{T("Ligado ao console", "Wired to the console", "与控制台联动")}</div>
            <ul className="flex flex-col gap-2 text-[13.5px]">
              {b.ob?.caseId && (() => { const k = kybBy(b.ob!.caseId)!; return <li className="flex flex-wrap items-center justify-between gap-2"><span className="text-ink2">{T("Seu KYB", "Your KYB", "您的 KYB")}</span><span className="flex items-center gap-2"><Chip tone={KST[k.status][0]}>{k.id + " · " + kstTxt(k.status)}</Chip><Btn sm v="ghost" onClick={() => go({ page: "console", mod: "kyb", sel: k.id })}>{T("Abrir", "Open", "打开")}<ArrowRight className="h-3.5 w-3.5" /></Btn></span></li>; })()}
              {c && t && u && <li className="flex flex-wrap items-center justify-between gap-2"><span className="text-ink2">{T("Nível e uso hoje", "Tier and usage today", "等级与今日用量")}</span><span className="num text-right">{TA(TIER_L[c.tier])} · {money(u.day, "USD")} / {money(t.daily, "USD")}</span></li>}
              <li className="flex flex-wrap items-center justify-between gap-2"><span className="text-ink2">{T("Cotação de aporte", "Funding quote", "入金报价")}</span><span className="text-right">1 USD = {num(rateOf(S.routes["BRL-USD"]), 4)} BRL · {T("tarifa ", "fee ", "费用 ") + money(S.routes["BRL-USD"].fee, "BRL")}</span></li>
              <li className="flex flex-wrap items-center justify-between gap-2"><span className="text-ink2">{T("Último pagamento", "Last payment", "最近付款")}</span>{lp ? <span className="flex items-center gap-2"><span className="mono text-[12.5px]">{lp.id}</span>{payChip(lp)}<Btn sm v="ghost" onClick={() => go({ page: "console", mod: "pay", sel: lp.id })}>{T("Ver", "View", "查看")}<ArrowRight className="h-3.5 w-3.5" /></Btn></span> : <span className="text-ink3">{T("nenhum nesta sessão", "none this session", "本次暂无")}</span>}</li>
              <li className="flex flex-wrap items-center justify-between gap-2"><span className="text-ink2">{T("Regras ativas", "Active rules", "生效规则")}</span><span className="text-right">{S.rules.filter((r) => r.on).map((r) => r.k.toUpperCase()).join(" · ") || "—"} · PSAV {money(S.psavCap, "USD")}</span></li>
            </ul>
          </Panel>
          <div id="s-seller" className="scroll-mt-20">
            <div className="mb-2 flex flex-wrap items-end justify-between gap-2"><div><div className="text-[13px] text-ink3">{T("No lado da China", "On the China side", "中国一侧")} <Demo /></div><h3 className="text-[17px] font-bold">{T("App do vendedor", "Seller app", "卖方应用")}</h3></div><span className="max-w-[40ch] text-[12.5px] text-ink2">{T("O vendedor vê cada crédito com o número do pedido, o que facilita o casamento com a venda.", "The seller sees every credit with the order number, which makes matching the sale easy.", "卖方看到每笔入账及订单号，便于与销售对账。")}</span></div>
            <SellerApp sid={sid} />
          </div>
        </div>
      </div>
      <SecHead listen="b-steps" title={T("Os oito passos", "The eight steps", "八个步骤")} note={T("Passos 1 e 2: uma vez por empresa. Passos 3 a 8: a cada pagamento.", "Steps 1 and 2: once per company. Steps 3 to 8: for each payment.", "第 1、2 步每家公司一次；第 3 至 8 步每笔付款一次。")}
        right={<Btn sm v="ghost" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? T("Ocultar tabela", "Hide table", "收起表格") : T("Mostrar tabela", "Show table", "展开表格")}<ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180")} /></Btn>} />
      {open && <Table><thead><tr><th>{T("Passo", "Step", "步骤")}</th><th>{T("O que o comprador faz", "What the buyer does", "买方操作")}</th><th>{T("Recurso-chave", "Key feature", "关键功能")}</th></tr></thead>
        <tbody>{BSTEPS.map((s, i) => <tr key={i} className="align-top"><td className="min-w-[150px]"><b>{i + 1}. {TA(s[0])}</b></td><td className="min-w-[220px]">{TA(s[2])}</td><td className="min-w-[220px] text-ink2">{TA(s[3])}</td></tr>)}</tbody></Table>}
      <NextLink to={{ page: "console" }} label={T("Próximo: o console de operações", "Next: the operations console", "下一步：运营控制台")} />
    </div>
  );
}
