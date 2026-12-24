import { record } from "./audit";
import { D, H, T, TA, money, r2, type L3 } from "./i18n";
import { DEMO_REG, OPS, PDOC_L, ROUTE_L, TIER_L, quoteFund, quotePay, rateOf, routeOfPay, seed, type Appr, type ApprKind, type Ccy, type Cust, type OpId, type PDocK, type Payment, type RouteK, type State, type TierK } from "./data";
import { addHook, app, commit, log, need, nextId, toast, replaceState, setUI, can, upgradeRisk } from "./store";
import { bMax, canApprove, custBy, custName, kybBy, limitCheck, opName, payAmt, payBy, payeeName, ruleHit, supBy, supName } from "./domain";

const S = () => app.S;
const addAct = (cust: string, k: L3, ccy: Ccy, amt: number, ref?: string, st?: string) => S().acts.unshift({ cust, t: Date.now(), k, ccy, amt, ref, st });
const credit = (c: Cust | undefined, ccy: "BRL" | "USD" | "CNY", amt: number) => { if (c) c.bal[ccy] = r2(c.bal[ccy] + amt); };
const usdMid = () => S().routes["BRL-USD"].mid;
const revPush = (ref: string, route: RouteK, feeUsd: number, fx: number) => S().rev.push({ ref, route, fee: feeUsd, fx, cost: S().routes[route].cost, at: Date.now() });

// ========== KYB ==========
export function kybDecide(id: string, what: "approve" | "info" | "reject", msg?: string) {
  const k = kybBy(id); if (!k || !need("kyb")) return;
  const st = S();
  if (what === "approve") {
    if (k.risk === "high") {
      if (k.status !== "second") { k.status = "second"; k.first = st.op; k.hist.push({ t: Date.now(), op: st.op, a: "first" }); log("kyb", ["KYB: 1ª aprovação, aguarda 2º revisor de compliance", "KYB: 1st approval, awaiting a 2nd compliance reviewer", "KYB：第一次批准，等待第二位合规审核人"], k.co, { eyes: "pending" }); toast(T("Risco alto: 1ª aprovação registrada. Falta um 2º revisor de compliance.", "High risk: 1st approval recorded. A 2nd compliance reviewer is still needed.", "高风险：已记录第一次批准，仍需第二位合规审核人。")); commit(); return; }
      if (k.first === st.op) { toast(T("O 2º revisor precisa ser outra pessoa.", "The 2nd reviewer must be a different person.", "第二审核人必须是另一个人。"), true); return; }
      if (!can("kyb2")) { toast(T("Risco alto: a 2ª aprovação é de um líder de compliance (Liu Yang ou Chen Jing).", "High risk: the 2nd approval belongs to a compliance lead (Liu Yang or Chen Jing).", "高风险：第二次批准须由合规主管（Liu Yang 或 Chen Jing）完成。"), true); return; }
    }
    k.status = "approved";
    log("kyb", k.kind === "seller" ? (k.why === "change" ? ["Conta de recebimento aprovada", "Receiving account approved", "收款账户审核通过"] : ["KYB aprovado · Seller ID emitido", "KYB approved · Seller ID issued", "KYB 审核通过 · 已签发 Seller ID"]) : ["KYB aprovado", "KYB approved", "KYB 审核通过"], k.co, { why: msg || "Documents complete, checks consistent", eyes: k.first ? (k.first as OpId) : "none" });
    if (k.kind === "buyer") {
      let c = k.cust ? custBy(k.cust) : st.custs.find((x) => x.name === k.co);
      if (!c) { c = { id: "c" + st.seq.cu++, name: k.co, cnpj: k.reg, city: k.city, tier: "std", st: "active", bal: { BRL: 0, USD: 0, CNY: 0 }, acct: "", since: Date.now(), payer: k.payer.n, payerTitle: k.payer.title, base: [8000, 4000], mine: k.mine }; st.custs.push(c); }
      k.cust = c.id;
      if (k.mine) addAct(c.id, ["KYB aprovado", "KYB approved", "KYB 审核通过"], "USD", 0, k.id, "completed");
    } else if (k.sup) {
      const s = supBy(k.sup)!;
      if (k.why === "change") { if (s.recv.indexOf("cny") < 0) s.recv.push("cny"); if (s.ccy.indexOf("CNY") < 0) s.ccy.push("CNY"); }
      s.st = "verified"; s.kybAt = Date.now();
    }
    toast(T("Aprovado: o status do cliente muda na hora.", "Approved: the customer's status updates immediately.", "已批准：客户状态立即更新。"));
  } else if (what === "info") {
    k.status = "info"; k.info = msg || T("Documento adicional", "Additional document", "补充文件");
    const ir = nextId("ir"); st.infos.unshift({ id: ir, who: k.co, cust: k.cust, what: [String(k.info), String(k.info), String(k.info)], at: Date.now(), by: st.op, status: "awaiting", ref: k.id });
    log("kyb", ["Informação solicitada", "Information requested", "请求补充资料"], k.co, { why: String(k.info) });
    toast(T("Pedido enviado ao cliente (" + ir + ").", "Request sent to the customer (" + ir + ").", "已向客户发送请求（" + ir + "）。"));
  } else { k.status = "rejected"; log("kyb", ["KYB rejeitado", "KYB rejected", "KYB 已拒绝"], k.co, { why: msg || "Checks not cleared" }); if (k.sup) supBy(k.sup)!.st = k.why === "new" ? "revoked" : supBy(k.sup)!.st; }
  k.hist.push({ t: Date.now(), op: st.op, a: what === "approve" ? "approved" : what === "reject" ? "rejected" : "info" });
  commit();
}

// ========== PAYMENTS ==========
const auto = new Set<string>();
/** Moves a payment one stage forward: partner accepted, then payee credited. */
export function payAdvance(id: string, sys?: boolean) {
  const p = payBy(id); if (!p) return; if (!sys && !need("pay")) return;
  if (p.status !== "processing") { if (!sys) toast(T("Só pagamentos em processamento avançam.", "Only payments in processing can advance.", "只有处理中的付款才能推进。"), true); return; }
  if (p.stage >= 4) return;
  p.stage++; p.t[p.stage] = Date.now();
  if (p.stage === 3) { p.refs.ptn = nextId("ptn"); log("pay", ["Parceiro aceitou o repasse", "Partner accepted the payout", "合作方已受理付款"], p.id, { sys }); }
  if (p.stage === 4) {
    p.status = "completed"; const st = S(), rt = routeOfPay(p);
    revPush(p.id, rt, p.src === "BRL" ? p.fee / usdMid() : p.fee, p.margin);
    if (p.ccy === "CNY") st.partners.cn.cny -= p.amt; else if (p.ccy === "USD") { st.partners.usd.usd -= p.amt; const s = supBy(p.to); if (s) s.usdBal += p.amt; } else if (p.ccy === "BRL") st.partners.br.brl -= p.amt;
    log("pay", ["Favorecido creditado · recibo gerado", "Payee credited · receipt generated", "收款方已入账 · 已生成回单"], p.id, { sys });
    if (p.mine) toast(T(payeeName(p) + " recebeu " + money(p.amt, p.ccy) + ".", payeeName(p) + " received " + money(p.amt, p.ccy) + ".", payeeName(p) + " 已收到 " + money(p.amt, p.ccy) + "。"));
  }
  commit();
}
/** The app's payments move on by themselves while processing, like a live partner would. */
export function autoRun(id: string) {
  if (auto.has(id)) return; auto.add(id);
  const tick = () => { const p = payBy(id); if (!p || p.status !== "processing" || p.stage >= 4) { auto.delete(id); return; } setTimeout(() => { const q = payBy(id); if (q && q.status === "processing") payAdvance(id, true); tick(); }, 2600); };
  tick();
}
export function paySet(id: string, st: "review" | "clear" | "docs", miss?: PDocK) {
  const p = payBy(id); if (!p || !need("pay")) return;
  if (st === "review") { p.status = "review"; p.why = ["Enviado para revisão manual", "Sent to manual review", "已转入人工审核"]; log("pay", ["Pagamento enviado para revisão", "Payment sent to review", "付款已转入审核"], p.id); }
  else if (st === "clear") { p.status = "processing"; p.why = undefined; log("pay", ["Revisão concluída: pagamento liberado", "Review cleared: payment released", "审核通过：付款已放行"], p.id, { why: "Checks cleared" }); if (p.mine) autoRun(p.id); }
  else {
    const k = miss || "pack", d = p.docs.find((x) => x.k === k)!; d.st = "pending"; p.status = "docs"; p.due = Date.now() + 3 * D;
    log("pay", ["Documento solicitado: " + PDOC_L[k][0], "Document requested: " + PDOC_L[k][1], "已要求补充：" + PDOC_L[k][2]], p.id);
    thread(p.cust, ["Documento pendente em " + p.id, "Document needed on " + p.id, p.id + " 需补充文件"], ["Envie: " + PDOC_L[k][0] + ". Prazo: 3 dias, senão o pagamento é cancelado e o valor volta à conta em USD.", "Please upload: " + PDOC_L[k][1] + ". Deadline: 3 days, otherwise the payment is cancelled and the money returns to the USD account.", "请上传：" + PDOC_L[k][2] + "。期限 3 天，逾期付款将取消，资金退回 USD 账户。"], p.id);
  }
  commit();
}
export function docUpload(id: string, k: PDocK) {
  const p = payBy(id); if (!p) return;
  const d = p.docs.find((x) => x.k === k)!; d.st = "ok"; if (k === "inv" && !d.ref) d.ref = "INV-" + new Date().getFullYear() + "-0" + (440 + (S().seq.pay % 50));
  log("pay", ["Cliente enviou: " + PDOC_L[k][0], "Customer uploaded: " + PDOC_L[k][1], "客户已上传：" + PDOC_L[k][2]], p.id, { cust: true });
  if (p.status === "docs" && !p.docs.some((x) => x.st === "pending")) { p.status = p.why && p.why[1].startsWith("Rule") ? "review" : "processing"; p.due = undefined; if (p.status === "processing" && p.mine) autoRun(p.id); toast(T("Documentos completos: o pagamento segue.", "Documents complete: the payment moves on.", "文件已齐全：付款继续处理。")); }
  commit();
}
/** Missing documents at the deadline cancel the payment and return the money to the USD account. */
addHook(() => {
  const st = app.S; if (!st || !st.payments) return;
  st.payments.forEach((p) => {
    if (p.status === "docs" && p.due && Date.now() > p.due) {
      p.status = "cancelled"; const c = custBy(p.cust); credit(c, p.src, p.debit);
      st.audit.unshift({ t: Date.now(), op: "S", cat: "pay", a: ["Prazo de documentos vencido: pagamento cancelado e valor devolvido", "Document deadline passed: payment cancelled and money returned", "补件逾期：付款已取消，资金已退回"], ref: p.id, eyes: "none" });
      addAct(p.cust, ["Devolvido: " + p.id, "Returned: " + p.id, "已退回：" + p.id], p.src, p.debit, p.id, "returned");
    }
  });
});

// ========== EXCEPTIONS ==========
const excBy = (id: string) => S().exceptions.find((e) => e.id === id);
export function excNote(id: string, txt: string) { const e = excBy(id); if (!e || !txt.trim() || !need("exc")) return false; e.notes.push({ t: Date.now(), op: S().op, txt: txt.trim() }); log("pay", ["Nota na exceção", "Exception note added", "已添加异常备注"], e.ref, { why: txt.trim() }); commit(); return true; }
export function excAssign(id: string) { const e = excBy(id); if (!e || !need("exc")) return; e.owner = S().op; log("pay", ["Exceção atribuída", "Exception assigned", "异常已分配"], e.ref, { why: opName(S().op) }); commit(); }
export function excHandle(id: string, out?: L3) {
  const e = excBy(id); if (!e || !need("exc")) return;
  if (!e.notes.length) { toast(T("A nota de tratamento é obrigatória antes de marcar como tratada.", "A handling note is required before marking it handled.", "标记已处理前必须填写处理备注。"), true); return; }
  e.status = "handled"; e.by = S().op; e.out = out || e.out || ["Tratada", "Handled", "已处理"];
  log("pay", ["Exceção marcada como tratada", "Exception marked handled", "异常已标记为处理"], e.ref, { why: e.notes[e.notes.length - 1].txt }); commit();
  toast(T("Exceção tratada.", "Exception handled.", "异常已处理。"));
}
export function excQuery(id: string) {
  const e = excBy(id); if (!e || !need("exc")) return; const p = payBy(e.ref); if (!p) return;
  e.asked = true;
  if (/0207$/.test(p.id)) {
    p.status = "processing"; p.stage = 3; payAdvance(p.id, true);
    e.notes.push({ t: Date.now(), op: "S", txt: T("Parceiro respondeu: pago às " + new Date().toTimeString().slice(0, 5) + ". Confirmação atrasada por fila do webhook.", "Partner replied: paid at " + new Date().toTimeString().slice(0, 5) + ". Confirmation was delayed in the webhook queue.", "合作方回复：已于 " + new Date().toTimeString().slice(0, 5) + " 付款，确认因 webhook 队列延迟。") });
    e.status = "handled"; e.by = S().op; e.out = ["Confirmado pelo parceiro: pago", "Confirmed by the partner: paid", "合作方确认：已付款"];
    toast(T("Parceiro confirmou o pagamento.", "Partner confirmed the payment.", "合作方已确认付款。"));
  } else {
    e.notes.push({ t: Date.now(), op: "S", txt: T("Parceiro respondeu: nenhum registro de " + p.id + ". Não reenviar antes de confirmar; estorno liberado.", "Partner replied: no record of " + p.id + ". Do not re-pay before confirming; refund is safe.", "合作方回复：无 " + p.id + " 记录。确认前请勿重付；可安全退款。") });
    const d = S().diffs.find((x) => x.ref === p.id); if (d) d.status = "queried";
    toast(T("Sem registro no parceiro: pode estornar (4 olhos).", "No record at the partner: you can refund (4-eyes).", "合作方无记录：可退款（四眼）。"));
  }
  log("pay", ["Consulta ao provedor", "Provider queried", "已向服务商查询"], p.id); commit();
}
export function excRefund(id: string) {
  const e = excBy(id); if (!e || !need("refund")) return; const p = payBy(e.ref); if (!p) return;
  if (S().approvals.some((a) => a.kind === "refund" && a.ref === e.id && a.st === "pending")) { toast(T("Já existe um pedido de estorno pendente.", "A refund request is already pending.", "已有待批准的退款申请。"), true); return; }
  request("refund", e.id, ["Estorno " + p.id + " · " + money(p.debit, p.src), "Refund " + p.id + " · " + money(p.debit, p.src), "退款 " + p.id + " · " + money(p.debit, p.src)], "Provider has no record", { amt: p.debit });
}
export function excRetry(id: string) {
  const e = excBy(id); if (!e || !need("exc")) return; const p = payBy(e.ref); if (!p) return;
  if (!e.notes.length) { toast(T("Registre na nota o que mudou (por ex. conta corrigida) antes de reenviar.", "Note what changed (e.g. corrected account) before retrying.", "重新付款前请在备注中写明变更（例如账户已更正）。"), true); return; }
  const c = custBy(p.cust);
  if (!c || c.bal[p.src] < p.debit) {
    toast(T("Saldo em " + p.src + " insuficiente para reenviar.", "Not enough " + p.src + " balance to retry.", p.src + " 余额不足，无法重新付款。"), true);
    return;
  }
  credit(c, p.src, -p.debit); p.status = "processing"; p.stage = 2; p.t[3] = 0; p.t[4] = 0; p.why = undefined;
  e.status = "handled"; e.by = S().op; e.out = ["Reenviado com dados corrigidos", "Retried with corrected details", "已用更正信息重新付款"];
  addAct(p.cust, ["Reenvio " + p.id, "Retry " + p.id, "重新付款 " + p.id], p.src, -p.debit, p.id);
  log("pay", ["Repasse reenviado", "Payout retried", "已重新付款"], p.id, { why: e.notes[e.notes.length - 1].txt }); commit();
}
export function excMismatch(id: string, how: "credit" | "return") {
  const e = excBy(id); if (!e || !need("funds")) return; const x = S().pix.find((y) => y.id === e.ref); if (!x) return;
  if (how === "credit") { x.status = "matched"; credit(custBy(x.cust), "BRL", x.brl); S().partners.br.brl += x.brl; S().partners.br.client += x.brl; addAct(x.cust || "", ["Entrada Pix em BRL", "BRL Pix inflow", "BRL Pix 入账"], "BRL", x.brl, x.id); e.out = ["Creditado o valor recebido em BRL", "Received amount credited in BRL", "已按实收金额以 BRL 入账"]; }
  else { x.status = "returned"; e.out = ["Devolvido à origem", "Returned to origin", "已退回原账户"]; }
  e.notes.push({ t: Date.now(), op: S().op, txt: TA(e.out) }); e.status = "handled"; e.by = S().op;
  log("funds", how === "credit" ? ["Pix com valor divergente creditado", "Mismatched Pix credited", "金额不符的 Pix 已入账"] : ["Pix devolvido à origem", "Pix returned to origin", "Pix 已退回原账户"], x.id); commit();
}

// ========== FOUR-EYES ==========
export function request(kind: ApprKind, ref: string, what: L3, why: string, p: Appr["p"]) {
  const id = nextId("ap");
  S().approvals.unshift({ id, kind, ref, what, why, by: S().op, at: Date.now(), st: "pending", p });
  const cat = kind === "lim" || kind === "tier" ? "lim" : kind === "price" ? "fx" : kind === "refund" ? "refund" : kind === "freeze" ? "freeze" : kind === "key" ? "sys" : kind === "xfer" ? "funds" : kind === "esc" ? "esc" : "comp";
  log(cat, ["Pedido de 4 olhos: " + what[0], "Four-eyes request: " + what[1], "四眼申请：" + (what[2] || what[1])], ref, { why, eyes: "pending" });
  commit(); toast(T("Pedido " + id + " registrado. Outra pessoa precisa aprovar.", "Request " + id + " recorded. Another person must approve.", "申请 " + id + " 已记录，需由另一人批准。"));
}
export function apprDecide(id: string, ok: boolean) {
  const a = S().approvals.find((x) => x.id === id); if (!a || a.st !== "pending") return;
  if (a.by === S().op) { toast(T("Regra de 4 olhos: quem pediu não pode aprovar. Troque de operador no topo.", "Four-eyes rule: the requester cannot approve. Switch operator at the top.", "四眼原则：申请人不能自行批准。请在顶部切换操作员。"), true); return; }
  if (!canApprove(a)) { toast(T("Seu papel não pode decidir este pedido.", "Your role cannot decide this request.", "您的角色无权处理此申请。"), true); return; }
  a.st = ok ? "approved" : "rejected"; a.ok = S().op; a.okAt = Date.now();
  const st = S(), cat = a.kind === "lim" || a.kind === "tier" ? "lim" : a.kind === "price" ? "fx" : a.kind === "refund" ? "refund" : a.kind === "freeze" ? "freeze" : a.kind === "key" ? "sys" : a.kind === "xfer" ? "funds" : a.kind === "esc" ? "esc" : "comp";
  if (ok) {
    const p = a.p;
    if (a.kind === "lim") { const t = st.tiers.find((x) => x.k === p.tier)!; t.perTx = p.perTx!; t.daily = p.daily!; t.monthly = p.monthly!; }
    else if (a.kind === "tier") { const c = custBy(p.cust); if (c) c.tier = p.tier!; }
    else if (a.kind === "price") { const r = st.routes[p.route!]; r.mid = p.mid!; r.spread = p.spread!; r.fee = p.fee!; }
    else if (a.kind === "refund") {
      const e = st.exceptions.find((x) => x.id === a.ref), pay = e && payBy(e.ref);
      if (e && pay) { pay.status = "refunded"; credit(custBy(pay.cust), pay.src, pay.debit); addAct(pay.cust, ["Estorno " + pay.id, "Refund " + pay.id, "退款 " + pay.id], pay.src, pay.debit, pay.id, "completed"); e.status = "handled"; e.by = a.ok; e.out = ["Estornado à conta em USD", "Refunded to the USD account", "已退回 USD 账户"]; const d = st.diffs.find((x) => x.ref === pay.id); if (d) { d.status = "resolved"; d.notes.push({ t: Date.now(), op: "S", txt: "Refunded after four-eyes approval " + a.id }); } }
    } else if (a.kind === "freeze") { const c = custBy(p.cust); if (c) c.st = p.on ? "frozen" : "active"; }
    else if (a.kind === "key") { st.keys[p.k!] = Date.now(); }
    else if (a.kind === "xfer") {
      const x = st.xfers.find((y) => y.id === p.k); if (x) { x.st = "done"; x.ok = a.ok; if (x.from === "usd") st.partners.usd.usd -= x.amt; if (x.from === "br") st.partners.br.brl -= x.amt * usdMid(); if (x.to === "cn") st.partners.cn.cny += x.amt * st.routes["USD-CNY"].mid; if (x.to === "usd") st.partners.usd.usd += x.amt; }
    } else if (a.kind === "esc") {
      const e = st.escrows.find((y) => y.id === a.ref); if (e) { e.status = "done"; e.ms = "done"; e.rel = { side: p.side || "seller", by: a.by, ok: a.ok }; st.base.escDone++; }
    } else if (a.kind === "alert") { const x = st.alerts.find((y) => y.id === a.ref); if (x) { x.status = "cleared"; x.by = a.ok; } }
  } else {
    if (a.kind === "xfer") { const x = st.xfers.find((y) => y.id === a.p.k); if (x) x.st = "rejected"; }
    if (a.kind === "alert") { const x = st.alerts.find((y) => y.id === a.ref); if (x) x.status = "open"; }
  }
  st.audit.forEach((l) => { if (l.ref === a.ref && l.eyes === "pending") l.eyes = ok ? (a.ok as OpId) : "none"; });
  log(cat as "lim", ok ? ["Aprovado (2ª pessoa): " + a.what[0], "Approved (2nd person): " + a.what[1], "已批准（第二人）：" + (a.what[2] || a.what[1])] : ["Recusado: " + a.what[0], "Rejected: " + a.what[1], "已驳回：" + (a.what[2] || a.what[1])], a.ref, { why: a.why, eyes: ok ? a.ok : "none" });
  commit(); toast(ok ? T("Aprovado e em vigor.", "Approved and in force.", "已批准并生效。") : T("Pedido recusado.", "Request rejected.", "申请已驳回。"));
}
export function apprCancel(id: string) { const a = S().approvals.find((x) => x.id === id); if (!a || a.by !== S().op) return; a.st = "rejected"; a.ok = S().op; log("comp", ["Pedido cancelado por quem pediu", "Request withdrawn by the requester", "申请人已撤回申请"], a.ref); commit(); }

// ========== LIMITS, RULES, PRICING ==========
export function limPropose(k: TierK, perTx: number, daily: number, monthly: number, why: string) {
  if (!need("lim")) return false;
  if (!(perTx > 0) || daily < perTx || monthly < daily) { toast(T("Use teto por pagamento ≤ diário ≤ mensal.", "Use per-payment ≤ daily ≤ monthly.", "须满足单笔 ≤ 每日 ≤ 每月。"), true); return false; }
  if (!why.trim()) { toast(T("Informe o motivo.", "Give a reason.", "请填写原因。"), true); return false; }
  const t = S().tiers.find((x) => x.k === k)!, f = (v: number) => money(v, "USD");
  request("lim", k, [TIER_L[k][0] + " · " + f(t.perTx) + " / " + f(t.daily) + " / " + f(t.monthly) + " → " + f(perTx) + " / " + f(daily) + " / " + f(monthly), TIER_L[k][1] + " · " + f(t.perTx) + " / " + f(t.daily) + " / " + f(t.monthly) + " → " + f(perTx) + " / " + f(daily) + " / " + f(monthly), (TIER_L[k][2] || "") + " · " + f(t.perTx) + " / " + f(t.daily) + " / " + f(t.monthly) + " → " + f(perTx) + " / " + f(daily) + " / " + f(monthly)], why.trim(), { tier: k, perTx, daily, monthly });
  return true;
}
export function tierPropose(cust: string, k: TierK, why: string) {
  const c = custBy(cust); if (!c || !need("lim") || c.tier === k) return;
  request("tier", cust, [c.name + " · " + TIER_L[c.tier][0] + " → " + TIER_L[k][0], c.name + " · " + TIER_L[c.tier][1] + " → " + TIER_L[k][1], c.name + " · " + TIER_L[c.tier][2] + " → " + TIER_L[k][2]], why || "Tier review", { cust, tier: k });
}
export function ruleToggle(k: "r1" | "r2" | "r3") { if (!need("comp")) return; const r = S().rules.find((x) => x.k === k)!; r.on = !r.on; log("comp", [(r.on ? "Regra ligada: " : "Regra desligada: ") + k.toUpperCase(), (r.on ? "Rule on: " : "Rule off: ") + k.toUpperCase(), (r.on ? "规则已开启：" : "规则已关闭：") + k.toUpperCase()], k.toUpperCase()); commit(); }
export function pricePropose(route: RouteK, mid: number, spread: number, fee: number, why: string) {
  if (!need("fx")) return false;
  const r = S().routes[route];
  if (r.mid === mid && r.spread === spread && r.fee === fee) { toast(T("Nada mudou.", "Nothing changed.", "没有变化。"), true); return false; }
  const ch: string[] = []; if (r.mid !== mid) ch.push("mid " + r.mid + " → " + mid); if (r.spread !== spread) ch.push("spread " + r.spread + "% → " + spread + "%"); if (r.fee !== fee) ch.push("fee " + r.fee + " → " + fee + " " + r.feeCcy);
  const l = ROUTE_L[route].l;
  request("price", route, [l[0] + " · " + ch.join(" · "), l[1] + " · " + ch.join(" · "), (l[2] || l[1]) + " · " + ch.join(" · ")], why.trim() || "Pricing review", { route, mid, spread, fee });
  return true;
}
/** A simulated reference-rate tick from the market feed. Locked quotes keep their rate. */
export function midTick() {
  if (!need("fx")) return;
  const st = S(), j = () => 1 + (Math.random() - 0.5) * 0.004;
  (["BRL-USD", "BRL-CNY", "USD-CNY", "USD-ARS"] as RouteK[]).forEach((k) => { st.routes[k].mid = Math.round(st.routes[k].mid * j() * 10000) / 10000; });
  log("fx", ["Taxas de referência atualizadas (simulado)", "Reference rates refreshed (simulated)", "参考汇率已刷新（模拟）"], "feed"); commit();
  toast(T("Taxas de referência atualizadas. Cotações já travadas não mudam.", "Reference rates refreshed. Quotes already locked do not change.", "参考汇率已刷新。已锁定的报价不受影响。"));
}

// ========== FUNDS ==========
export function pixMatch(id: string, cust: string) {
  if (!need("funds")) return; const x = S().pix.find((y) => y.id === id); const c = custBy(cust); if (!x || !c) return;
  x.status = "matched"; x.cust = cust; credit(c, "BRL", x.brl); S().partners.br.brl += x.brl; S().partners.br.client += x.brl;
  addAct(cust, ["Entrada Pix em BRL", "BRL Pix inflow", "BRL Pix 入账"], "BRL", x.brl, x.id);
  log("funds", ["Pix casado manualmente", "Pix matched manually", "Pix 已人工匹配"], x.id, { why: c.name }); commit();
}
export function pixReturn(id: string) {
  if (!need("funds")) return; const x = S().pix.find((y) => y.id === id); if (!x) return;
  x.status = "returned"; log("funds", ["Pix devolvido à origem", "Pix returned to origin", "Pix 已退回原账户"], x.id, { why: x.issue ? x.issue[1] : "" });
  S().alerts.forEach((a) => { if (a.ref === x.id && a.status === "open") a.status = "cleared"; }); commit();
}
export function xferNew(from: "br" | "usd", to: "usd" | "cn", amt: number, why: string) {
  if (!need("funds") || !(amt > 0) || from === to) return;
  const id = nextId("rb"); S().xfers.unshift({ id, from, to, amt, by: S().op, at: Date.now(), st: "pending" });
  const l = (k: string) => ({ br: ["PSAV no Brasil", "Brazil PSAV", "巴西 PSAV"], usd: ["provedor de USD", "USD provider", "USD 账户提供方"], cn: ["parceiro na China", "China partner", "中国付款合作方"] } as Record<string, L3>)[k];
  request("xfer", id, ["Transferência: " + l(from)[0] + " → " + l(to)[0] + " · " + money(amt, "USD"), "Transfer: " + l(from)[1] + " → " + l(to)[1] + " · " + money(amt, "USD"), "调拨：" + l(from)[2] + " → " + l(to)[2] + " · " + money(amt, "USD")], why || "Liquidity", { k: id, amt });
}
export function diffNote(id: string, txt: string) { const d = S().diffs.find((x) => x.id === id); if (!d || !txt.trim() || !need("funds")) return false; d.notes.push({ t: Date.now(), op: S().op, txt: txt.trim() }); log("funds", ["Nota na diferença", "Difference note", "差异备注"], d.ref, { why: txt.trim() }); commit(); return true; }
export function diffQuery(id: string) {
  const d = S().diffs.find((x) => x.id === id); if (!d || !need("funds")) return;
  d.status = "queried"; const reply: Record<string, L3> = {
    missing: ["Sem registro no extrato do parceiro. Confirmar antes de qualquer reenvio.", "No record in the partner statement. Confirm before any re-payment.", "合作方对账单无记录。任何重付前请先确认。"],
    amount: ["Parceiro confirma BRL 10,00 de tarifa do banco pagador.", "Partner confirms a BRL 10.00 fee charged by the payer's bank.", "合作方确认付款行收取 BRL 10.00 手续费。"],
    fee: ["Tarifa do parceiro não prevista no contrato; contestação aberta.", "Partner fee not in the contract; dispute opened.", "合作方收取了合同外费用，已发起异议。"],
    timing: ["Diferença de data-valor; liquida no próximo ciclo.", "Value-date difference; settles in the next cycle.", "起息日差异，将于下一周期结清。"],
    unbooked: ["Entrada sem referência; parceiro enviará o comprovante.", "Inflow without a reference; partner will send the proof.", "入账无参考号，合作方将提供凭证。"],
  };
  d.notes.push({ t: Date.now(), op: "S", txt: TA(reply[d.kind]) }); log("funds", ["Consulta ao provedor", "Provider queried", "已向服务商查询"], d.ref); commit();
}
export function diffResolve(id: string) {
  const d = S().diffs.find((x) => x.id === id); if (!d || !need("funds")) return;
  if (!d.notes.length) { toast(T("Adicione uma nota antes de resolver.", "Add a note before resolving.", "请先添加备注再解决。"), true); return; }
  d.status = "resolved"; log("funds", ["Diferença resolvida", "Difference resolved", "差异已解决"], d.ref, { why: d.notes[d.notes.length - 1].txt }); commit();
}
export function runRecon() {
  if (!need("funds")) return;
  const open = S().diffs.filter((d) => d.status !== "resolved").length;
  log("funds", ["Conciliação do dia executada: " + open + " diferenças em aberto", "Day reconciliation run: " + open + " open differences", "已执行当日对账：" + open + " 项未结差异"], "recon"); commit();
  toast(T("Conciliação executada: " + open + " diferenças em aberto.", "Reconciliation run: " + open + " open differences.", "对账完成：" + open + " 项未结差异。"));
}

// ========== COMPLIANCE ==========
const alertBy = (id: string) => S().alerts.find((a) => a.id === id);
export function alertClear(id: string, note: string) {
  const a = alertBy(id); if (!a || !need("comp")) return;
  if (!note.trim()) { toast(T("Explique por que é falso positivo.", "Explain why it is a false positive.", "请说明为何为误报。"), true); return; }
  if (a.risk === "high" || a.kind === "sanc") { a.status = "pending2"; request("alert", a.id, ["Encerrar alerta " + a.id + " como falso positivo", "Close alert " + a.id + " as false positive", "将预警 " + a.id + " 关闭为误报"], note.trim(), {}); return; }
  a.status = "cleared"; a.by = S().op; log("comp", ["Alerta encerrado: falso positivo", "Alert closed: false positive", "预警已关闭：误报"], a.id, { why: note.trim() }); commit();
}
export function alertCase(id: string) {
  const a = alertBy(id); if (!a || !need("comp")) return;
  const cid = nextId("cs"); S().cases.unshift({ id: cid, who: a.who, cust: a.cust, title: a.rule, status: "open", at: Date.now(), by: S().op, ref: a.id, notes: [] });
  a.status = "case"; a.by = S().op; log("comp", ["Caso aberto", "Case opened", "已立案"], a.who, { why: a.id }); commit();
  toast(T("Caso " + cid + " aberto.", "Case " + cid + " opened.", "已立案 " + cid + "。"));
}
export function alertInfo(id: string) {
  const a = alertBy(id); if (!a || !need("comp")) return;
  const ir = nextId("ir"); S().infos.unshift({ id: ir, who: a.who, cust: a.cust, what: ["Explicação e comprovantes sobre " + a.id, "Explanation and evidence for " + a.id, "关于 " + a.id + " 的说明及证明"], at: Date.now(), by: S().op, status: "awaiting", ref: a.id });
  if (a.cust) thread(a.cust, ["Pedido de informação " + ir, "Information request " + ir, "补充资料请求 " + ir], ["Precisamos de uma explicação e comprovantes sobre a operação sinalizada (" + TA(a.det) + ").", "We need an explanation and evidence for the flagged activity (" + a.det[1] + ").", "请就被标记的交易提供说明及证明（" + (a.det[2] || a.det[1]) + "）。"], a.ref);
  a.status = "info"; a.by = S().op; log("comp", ["Informação solicitada ao cliente", "Information requested from the customer", "已向客户请求资料"], a.who, { why: a.id }); commit();
}
export function sancMatch(id: string) {
  const a = alertBy(id); if (!a || !need("comp")) return; const p = payBy(a.ref); const s = p && supBy(p.to);
  if (s) { s.st = "revoked"; s.check = false; }
  if (p && ["docs", "processing", "review"].indexOf(p.status) >= 0) { p.status = "refunded"; credit(custBy(p.cust), p.src, p.debit); addAct(p.cust, ["Bloqueado e devolvido: " + p.id, "Blocked and returned: " + p.id, "已拦截并退回：" + p.id], p.src, p.debit, p.id, "returned"); }
  a.status = "case"; const cid = nextId("cs"); S().cases.unshift({ id: cid, who: a.who, title: ["Correspondência de sanções confirmada", "Sanctions match confirmed", "确认命中制裁名单"], status: "open", at: Date.now(), by: S().op, ref: a.id, notes: [] });
  log("comp", ["Sanções: correspondência confirmada · favorecido bloqueado", "Sanctions: match confirmed · payee blocked", "制裁：确认命中 · 已拦截收款方"], a.who, { why: a.id }); commit();
}
export function caseClose(id: string, note: string) {
  const c = S().cases.find((x) => x.id === id); if (!c || !need("comp")) return;
  if (!note.trim()) { toast(T("Uma conclusão é obrigatória.", "A conclusion is required.", "必须填写结论。"), true); return; }
  c.notes.push({ t: Date.now(), op: S().op, txt: note.trim() }); c.status = "closed"; log("comp", ["Caso encerrado", "Case closed", "案件已结案"], c.who, { why: note.trim() }); commit();
}
export function caseNote(id: string, txt: string) { const c = S().cases.find((x) => x.id === id); if (!c || !txt.trim() || !need("comp")) return false; c.notes.push({ t: Date.now(), op: S().op, txt: txt.trim() }); log("comp", ["Nota no caso", "Case note", "案件备注"], c.id, { why: txt.trim() }); commit(); return true; }
export function infoReceived(id: string) {
  const r = S().infos.find((x) => x.id === id); if (!r) return;
  r.status = "received"; log("comp", ["Cliente respondeu ao pedido", "Customer answered the request", "客户已回复请求"], r.who, { cust: true, why: r.id });
  const k = kybBy(r.ref); if (k && k.status === "info") { k.status = "pending"; k.docs.forEach((d) => (d.st = "ok")); k.hist.push({ t: Date.now(), op: "C", a: "sent" }); }
  commit();
}
export function freezePropose(cust: string, why: string) {
  const c = custBy(cust); if (!c || !need("freeze")) return;
  const on = c.st !== "frozen";
  request("freeze", cust, [(on ? "Congelar " : "Descongelar ") + c.name, (on ? "Freeze " : "Unfreeze ") + c.name, (on ? "冻结 " : "解冻 ") + c.name], why || (on ? "Suspected unusual transactions" : "Review closed"), { cust, on });
}

// ========== SUPPLIERS AND MESSAGES ==========
export function sidSet(id: string, on: boolean, why: string) {
  const s = supBy(id); if (!s || !need("sid")) return;
  s.st = on ? "verified" : "revoked"; if (on) s.kybAt = s.kybAt || Date.now();
  log("sid", on ? ["Seller ID reativado", "Seller ID reissued", "已重新启用 Seller ID"] : ["Seller ID revogado", "Seller ID revoked", "已撤销 Seller ID"], s.id, { why }); commit();
}
export function sanCheckClear(id: string) { const s = supBy(id); if (s && need("comp")) { s.check = false; commit(); } }
function thread(cust: string, subj: L3, txt: L3, ref?: string) {
  const c = custBy(cust), id = nextId("th");
  S().threads.unshift({ id, who: c ? c.name : cust, side: "buyer", subj, ref, st: "open", unread: false, msgs: [{ t: Date.now(), from: S().op, txt }] });
}
export function msgReply(id: string, txt: string) {
  const t = S().threads.find((x) => x.id === id); if (!t || !txt.trim() || !need("msg")) return false;
  t.msgs.push({ t: Date.now(), from: S().op, txt: txt.trim() }); t.unread = false; log("pay", ["Resposta ao cliente", "Reply to customer", "已回复客户"], t.who); commit(); return true;
}
export function msgState(id: string, p: { st?: "open" | "closed"; unread?: boolean }) { const t = S().threads.find((x) => x.id === id); if (!t) return; Object.assign(t, p); commit(); }

// ========== SYSTEM ==========
export function flagToggle(k: keyof State["flags"]) {
  if (!need("sys")) return;
  const f = S().flags; f[k] = !f[k];
  log("sys", [(f[k] ? "Chave ligada: " : "Chave desligada: ") + k, (f[k] ? "Switch on: " : "Switch off: ") + k, (f[k] ? "开关已打开：" : "开关已关闭：") + k], k); commit();
}
export function connTest(k: string) {
  if (!need("sys")) return; const c = S().conns.find((x) => x.k === k); if (!c) return;
  c.ms = 80 + Math.floor(Math.random() * 320); if (c.hook === "delay" && Math.random() < 0.5) c.hook = "ok";
  log("sys", ["Conexão testada (simulada)", "Connection tested (simulated)", "已测试连接（模拟）"], c.cred || k); commit();
  toast(T("Respondeu em " + c.ms + " ms (simulado).", "Answered in " + c.ms + " ms (simulated).", c.ms + " 毫秒内响应（模拟）。"));
}
export function keyRotate(k: string) { if (!need("keys")) return; request("key", k, ["Rotacionar chave " + k, "Rotate key " + k, "轮换密钥 " + k], "Scheduled rotation", { k }); }
export function staffToggle(op: OpId) { if (!need("staff") || op === S().op) return; const s = S().staff[op]; s.on = !s.on; log("staff", [s.on ? "Acesso reativado" : "Acesso suspenso", s.on ? "Access restored" : "Access suspended", s.on ? "已恢复访问" : "已暂停访问"], opName(op)); commit(); }
export function setParam(perm: "fx" | "comp", apply: () => void, label: L3, ref: string) { if (!need(perm)) return; apply(); log(perm === "fx" ? "fx" : "comp", label, ref); commit(); }

// ========== ESCROW ==========
export function escAct(id: string, w: "proof" | "confirm" | "dispute" | "release" | "refund") {
  const e = S().escrows.find((x) => x.id === id); if (!e) return;
  if (w === "proof") { e.status = "await"; e.ms = "inspect"; e.ev = { name: "Inspection_" + e.id + ".pdf", by: "SGS", at: Date.now() }; log("esc", ["Vendedor enviou o laudo", "Seller uploaded the report", "卖方已上传报告"], e.id, { cust: true }); }
  else if (w === "confirm") { e.status = "done"; e.ms = "done"; e.buyerOk = true; e.rel = { side: "seller", by: "C", ok: "C" }; S().base.escDone++; log("esc", ["Comprador confirmou: fundos liberados ao fornecedor", "Buyer confirmed: funds released to the supplier", "买方确认：资金已放给供应商"], e.id, { cust: true }); toast(T("Liberado ao fornecedor. Não pode ser desfeito.", "Released to the supplier. This cannot be undone.", "已放款给供应商，不可撤回。")); }
  else if (w === "dispute") { e.status = "dispute"; e.ms = "dispute"; log("esc", ["Disputa aberta", "Dispute raised", "已发起争议"], e.id, { cust: true }); }
  else { if (!need("esc")) return; if (S().approvals.some((a) => a.kind === "esc" && a.ref === e.id && a.st === "pending")) { toast(T("Já existe uma liberação pendente.", "A release is already pending.", "已有待批准的放款。"), true); return; }
    request("esc", e.id, [(w === "release" ? "Liberar ao fornecedor " : "Devolver ao comprador ") + e.id + " · " + money(e.amt, e.ccy), (w === "release" ? "Release to supplier " : "Refund buyer ") + e.id + " · " + money(e.amt, e.ccy), (w === "release" ? "放款给供应商 " : "退还买方 ") + e.id + " · " + money(e.amt, e.ccy)], w === "release" ? "Release condition met" : "Dispute resolved for the buyer", { side: w === "release" ? "seller" : "buyer" }); return; }
  commit();
}
export function escNew(cust: string, sid: string, ccy: Ccy, amt: number, cond: "insp" | "bl") {
  if (!(amt > 0)) { toast(T("Informe um valor.", "Enter an amount.", "请输入金额。"), true); return; }
  const id = nextId("po"); S().escrows.unshift({ id, cust, sid, ccy, amt, cond, ms: "production", status: "locked", due: Date.now() + 21 * D, buyerOk: false, at: Date.now(), rel: null });
  log("esc", ["Ordem protegida criada e travada", "Protected order created and locked", "保障订单已创建并锁定"], id, { cust: true }); commit();
  toast(T("Ordem " + id + " criada e travada.", "Order " + id + " created and locked.", "订单 " + id + " 已创建并锁定。"));
}

// ========== BUYER APP ==========
const B = () => S().sess;
export function bStep(n: number) { if (n > bMax()) { toast(T("Conclua o passo anterior primeiro.", "Finish the previous step first.", "请先完成上一步。"), true); return; } B().step = n; B().home = null; commit(); }
export function bSet(p: Partial<State["sess"]>, render = true) { Object.assign(B(), p); if (render) commit(); }
export function bNewCompany() {
  if (!S().flags.br) { toast(T("O Brasil está desligado nas chaves de recurso: contas novas não abrem.", "Brazil is switched off in feature switches: new accounts cannot open.", "巴西开关已关闭：无法开立新账户。"), true); return; }
  B().ob = { k: 1, cnpj: "", reg: null, owners: [{ n: "", p: 60, id: false, payer: true }, { n: "", p: 40, id: false }], payer: "", payerTitle: "", docs: { art: false, addr: false, sup: false }, monthly: 50000, decl: false, terms: false, caseId: null };
  B().cust = ""; B().step = 1; commit();
}
export function bUseCust(id: string) { B().ob = null; B().cust = id; B().step = 1; B().sup = null; B().lastPay = null; B().quote = null; commit(); }
export function obSet(p: Partial<NonNullable<State["sess"]["ob"]>>, render = true) { const o = B().ob; if (!o) return; Object.assign(o, p); if (render) commit(); }
export function obLookup() {
  const o = B().ob; if (!o) return;
  const d = o.cnpj.replace(/\D/g, "");
  if (d.length === 11) { toast(T("Isso parece um CPF. Só empresas com CNPJ podem abrir conta.", "That looks like a CPF. Only companies with a CNPJ can open an account.", "这看起来是 CPF。仅限持有 CNPJ 的企业开户。"), true); return; }
  if (d.length !== 14) { toast(T("O CNPJ tem 14 dígitos.", "A CNPJ has 14 digits.", "CNPJ 为 14 位数字。"), true); return; }
  if (S().custs.some((c) => c.cnpj.replace(/\D/g, "") === d)) { toast(T("Este CNPJ já tem conta. Use outro para uma empresa nova.", "This CNPJ already has an account. Use another for a new company.", "该 CNPJ 已开户，请换一个新企业的 CNPJ。"), true); return; }
  o.reg = DEMO_REG; o.k = 3; commit();
}
export function obSubmit() {
  const o = B().ob; if (!o || !o.reg) return;
  const id = nextId("kyb");
  S().kyb.push({ id, kind: "buyer", why: "new", co: o.reg.name, reg: o.cnpj, country: "BR", city: o.reg.city, opened: o.reg.opened, act: o.reg.act, sec: 6, payer: { n: o.payer, title: [o.payerTitle, o.payerTitle, o.payerTitle] },
    owners: o.owners.filter((x) => x.n.trim()).map((x) => ({ n: x.n.trim(), p: x.p, id: x.id ? "ok" : "pending" })), monthly: o.monthly,
    docs: [{ k: "art", st: o.docs.art ? "ok" : "pending" }, { k: "bo", st: o.decl ? "ok" : "confirm" }, { k: "addr", st: o.docs.addr ? "ok" : "pending" }], sanc: "passed", news: "none", risk: "low", due: Date.now() + 2 * D, at: Date.now(), status: "pending", hist: [], mine: true });
  o.caseId = id; o.k = 9;
  log("kyb", ["KYB enviado pelo app", "KYB submitted from the app", "已通过应用提交 KYB"], o.reg.name, { cust: true, why: id }); commit();
  toast(T("Enviado: " + id + " entrou na fila do console.", "Submitted: " + id + " joined the console queue.", "已提交：" + id + " 已进入控制台队列。"));
}
/** After approval, the onboarding session becomes the new customer. */
export function obFinish() { const o = B().ob; const k = o && kybBy(o.caseId); if (!k || k.status !== "approved" || !k.cust) return; B().ob = null; B().cust = k.cust; B().step = 2; commit(); }
export function bInfo() { const o = B().ob; const k = o && kybBy(o.caseId); if (!k) return; const r = S().infos.find((x) => x.ref === k.id && x.status === "awaiting"); if (r) infoReceived(r.id); else { k.status = "pending"; commit(); } }
export function bOpenAcct() { const c = custBy(B().cust); if (!c) return; c.acct = "0000 1234 " + String(400 + S().custs.length * 7).padStart(4, "0"); log("kyb", ["Conta nomeada em USD aberta", "USD named account opened", "USD 实名账户已开立"], c.name, { sys: true }); commit(); }
export function bQuote() {
  const b = B(), c = custBy(b.cust); if (!c) return;
  if (!S().flags.fund) { toast(T("Aporte por Pix desligado nas chaves de recurso.", "Pix funding is switched off in feature switches.", "Pix 入金开关已关闭。"), true); return; }
  if (!(b.fundAmt > 0)) { toast(T("Informe um valor em BRL.", "Enter a BRL amount.", "请输入 BRL 金额。"), true); return; }
  const q = quoteFund(S(), b.fundAmt, b.fundTo, nextId("quo"));
  if (q.net <= 0) { toast(T("Valor menor que a tarifa.", "Amount is below the fee.", "金额低于费用。"), true); return; }
  b.quote = q; b.pixExp = 0; b.lastDep = null; commit();
}
export function bQuoteOk() { const b = B(); if (!b.quote) return; if (Date.now() > b.quote.exp) { toast(T("Cotação expirada: trave outra.", "Quote expired: lock a new one.", "报价已过期，请重新锁定。"), true); return; } b.pixExp = Date.now() + S().pixMin * 60e3; commit(); }
export function bPixPaid() {
  const b = B(), q = b.quote, c = custBy(b.cust); if (!q || !c) return;
  if (Date.now() > b.pixExp) { toast(T("O QR Pix expirou.", "The Pix QR expired.", "Pix 二维码已过期。"), true); return; }
  const id = nextId("dep"), st = S();
  st.pix.push({ id, payer: c.name, cnpj: c.cnpj, cust: c.id, brl: q.brl, at: Date.now(), status: "matched", conv: q.to === "BRL" ? null : q.to, out: q.out, mine: true });
  st.partners.br.brl += q.brl;
  if (q.to === "BRL") { credit(c, "BRL", q.brl); st.partners.br.client += q.brl; addAct(c.id, ["Entrada Pix em BRL", "BRL Pix inflow", "BRL Pix 入账"], "BRL", q.brl, id); }
  else {
    credit(c, q.to, q.out); if (q.to === "USD") { st.partners.usd.usd += q.out; st.partners.usd.client += q.out; } else st.partners.cn.cny += q.out;
    revPush(id, q.to === "USD" ? "BRL-USD" : "BRL-CNY", q.fee / usdMid(), q.margin);
    addAct(c.id, ["Pix " + money(q.brl, "BRL") + " → " + q.to, "Pix " + money(q.brl, "BRL") + " → " + q.to, "Pix " + money(q.brl, "BRL") + " → " + q.to], q.to, q.out, id);
    const r3 = st.rules.find((r) => r.k === "r3")!, day = st.pix.filter((x) => x.cust === c.id && Date.now() - x.at < D && x.status === "matched").reduce((a, x) => a + x.brl, 0);
    if (r3.on && day > r3.v) st.alerts.unshift({ id: nextId("tm"), kind: "tm", rule: ["Um pagador aporta mais de BRL 500.000 em um dia", "One payer funds more than BRL 500,000 in a day", "同一付款方单日入金超过 BRL 500,000"], cust: c.id, who: c.name, amt: day, ccy: "BRL", risk: "med", det: ["Regra R3", "Rule R3", "规则 R3"], ref: id, status: "open", at: Date.now() });
  }
  log("funds", ["Entrada Pix casada" + (q.to !== "BRL" ? " e convertida" : ""), "Pix inflow matched" + (q.to !== "BRL" ? " and converted" : ""), "Pix 入账已匹配" + (q.to !== "BRL" ? "并换汇" : "")], id, { sys: true });
  record("payment", "Pix recebido" + (q.to !== "BRL" ? " e convertido em " + q.to : ""), [money(q.brl, "BRL"), q.to !== "BRL" && money(q.out, q.to), c.name, id].filter(Boolean).join(" · "));
  b.lastDep = id; b.pixExp = 0; commit();
}
/** Converts money already in the BRL balance, at a locked quote. */
export function bConvert(brl: number, to: "USD" | "CNY") {
  const c = custBy(B().cust); if (!c || !(brl > 0)) return;
  if (brl > c.bal.BRL) { toast(T("Saldo em BRL insuficiente.", "Not enough BRL balance.", "BRL 余额不足。"), true); return; }
  const q = quoteFund(S(), brl, to, nextId("quo")); if (q.net <= 0) return;
  credit(c, "BRL", -brl); credit(c, to, q.out); revPush(q.id, to === "USD" ? "BRL-USD" : "BRL-CNY", q.fee / usdMid(), q.margin);
  addAct(c.id, ["Conversão BRL → " + to, "Conversion BRL → " + to, "换汇 BRL → " + to], to, q.out, q.id, "completed");
  log("funds", ["Conversão no app", "In-app conversion", "应用内换汇"], q.id, { cust: true }); B().home = null; commit();
  record("payment", "Conversão BRL → " + to, [money(brl, "BRL"), money(q.out, to), c.name, q.id].join(" · "));
  toast(T("Convertido: " + money(q.out, to), "Converted: " + money(q.out, to), "已换汇：" + money(q.out, to)));
}
export function bWithdraw(brl: number) {
  const c = custBy(B().cust); if (!c || !(brl > 0)) return; const q = quotePay(S(), "BRL", brl);
  if (q.debit > c.bal.BRL) { toast(T("Saldo em BRL insuficiente (inclui tarifa de BRL 5).", "Not enough BRL balance (includes the BRL 5 fee).", "BRL 余额不足（含 BRL 5 手续费）。"), true); return; }
  const id = nextId("lp"), now = Date.now();
  S().payments.push({ id, cust: c.id, to: c.name + " · " + T("conta própria", "own account", "本人账户"), chan: "pix", ccy: "BRL", amt: brl, src: "BRL", prin: brl, fee: q.fee, debit: q.debit, rate: 1, mid: 1, margin: 0, order: "WD", docs: [], status: "processing", stage: 2, t: [now, now, now, 0, 0], at: now, refs: { quo: nextId("quo"), led: nextId("led") }, mine: true, by: c.payer });
  credit(c, "BRL", -q.debit); S().partners.br.client -= q.debit;
  addAct(c.id, ["Saque via Pix", "Pix withdrawal", "Pix 提现"], "BRL", -q.debit, id); B().home = null; commit(); autoRun(id);
  record("payment", "Saque via Pix", [money(brl, "BRL"), c.name, id].join(" · "));
}
export function bSupAdd(pay: boolean) {
  const b = B(), s = supBy(b.sidIn.trim().toUpperCase()); if (!s || s.st !== "verified") return;
  if (b.saved.indexOf(s.id) < 0) b.saved.push(s.id);
  if (pay) { b.sup = s.id; b.payCcy = s.ccy.indexOf("CNY") >= 0 ? "CNY" : "USD"; b.step = 6; b.pq = null; } else toast(T("Adicionado à lista de fornecedores.", "Added to the supplier list.", "已加入供应商列表。"));
  commit();
}
export function bPickSup(id: string) { const b = B(), s = supBy(id); if (!s || s.st !== "verified") return; b.sup = id; b.sidIn = id; b.payCcy = s.ccy.indexOf("CNY") >= 0 ? "CNY" : "USD"; b.step = 6; b.pq = null; commit(); }
export function bRequote() { const b = B(); b.pq = { exp: Date.now() + S().quoteSec * 1e3, rate: b.payCcy === "CNY" ? rateOf(S().routes["USD-CNY"]) : 1, id: nextId("quo") }; commit(); }
export function bConfirm() {
  const b = B(), st = S(), c = custBy(b.cust), s = supBy(b.sup); if (!c || !s) return;
  if (c.st === "frozen") { toast(T("Conta congelada pelo compliance.", "Account frozen by compliance.", "账户已被合规冻结。"), true); return; }
  if (!b.pq || Date.now() > b.pq.exp) { bRequote(); toast(T("A cotação mudou: confira o novo valor e confirme de novo.", "The quote changed: check the updated amount and confirm again.", "报价已更新：请核对新金额后再次确认。"), true); return; }
  if ((b.payCcy === "CNY" && !st.flags.payCNY) || (b.payCcy === "USD" && !st.flags.payUSD)) { toast(T("Repasse nesta moeda desligado.", "Payouts in this currency are switched off.", "该币种付款已关闭。"), true); return; }
  const amt = payAmt(), q = quotePay(st, b.payCcy, amt);
  if (!b.order.trim()) { toast(T("Informe o número do pedido.", "Enter the order number.", "请填写订单号。"), true); return; }
  if (q.debit > c.bal.USD + 1e-9) { toast(T("Saldo em USD insuficiente.", "Not enough USD balance.", "USD 余额不足。"), true); return; }
  const lim = limitCheck(c.id, q.prin); if (lim) { toast(lim, true); return; }
  const hit = ruleHit(c.id, s.id, q.prin), id = nextId("pay"), now = Date.now(), y = new Date().getFullYear();
  const docs = [{ k: "inv" as PDocK, st: (b.inv.trim() ? "ok" : "pending") as "ok" | "pending", ref: b.inv.trim() || undefined }, { k: "pack" as PDocK, st: (b.pack ? "ok" : "pending") as "ok" | "pending" }, { k: "contract" as PDocK, st: (b.contract ? "ok" : "optional") as "ok" | "optional" }];
  const miss = docs.some((d) => d.st === "pending");
  const p: Payment = { id, cust: c.id, to: s.id, chan: b.payCcy === "CNY" ? "cny" : "usd", ccy: b.payCcy, amt, src: "USD", prin: q.prin, fee: q.fee, debit: q.debit, rate: q.rate, mid: q.mid, margin: q.margin, order: b.order.trim(), docs,
    status: miss ? "docs" : hit ? "review" : "processing", stage: 2, t: [b.pq.exp - st.quoteSec * 1e3, now, now + 1000, 0, 0], at: now, due: miss ? now + 3 * D : undefined, why: hit || undefined,
    refs: { quo: b.pq.id, led: nextId("led") }, by: c.payer, mine: true };
  st.payments.push(p); credit(c, "USD", -q.debit); st.partners.usd.client -= q.debit;
  addAct(c.id, [supName(s, true), supName(s, true), s.zh || s.en], b.payCcy, -amt, id);
  log("pay", ["Pagamento confirmado com Face ID", "Payment confirmed with Face ID", "已通过面容 ID 确认付款"], id, { cust: true, why: c.payer });
  record("payment", "Pagamento a fornecedor", [money(amt, b.payCcy), supName(s, true), "pagador " + c.name, "pedido " + p.order, id].join(" · "));
  if (hit) log("pay", hit, id, { sys: true });
  if (miss) log("pay", ["Documentos pendentes: prazo de 3 dias", "Documents pending: 3-day deadline", "文件待补：期限 3 天"], id, { sys: true });
  b.lastPay = id; b.step = 8; b.pq = null; b.order = "PO-" + y + "-" + String(st.seq.po++).padStart(3, "0"); commit();
  if (p.status === "processing") autoRun(id);
}
export function bNewPay() { const b = B(); b.lastPay = null; b.pq = null; b.step = 5; commit(); }
export function escInterest() { log("esc", ["Cliente pediu aviso do lançamento do escrow", "Customer asked to be notified about escrow", "客户希望托管上线时收到通知"], custName(B().cust), { cust: true }); commit(); toast(T("Pronto: avisaremos quando o escrow abrir.", "Done: we'll notify you when escrow opens.", "好的，托管上线时会通知您。")); }

// ========== DATA ==========
export function resetData() { replaceState(seed()); setUI({ sel: {}, tab: {} }); }
export function importData(o: unknown) {
  const x = o as State;
  if (!x || x.v !== 5 || !x.sess || !Array.isArray(x.payments) || !Array.isArray(x.kyb) || !OPS.some((op) => op.id === x.op)) throw new Error("invalid");
  if (x.payments.length > 8000 || x.kyb.length > 8000) throw new Error("invalid");
  upgradeRisk(x);
  replaceState(x);
}
export { H };
