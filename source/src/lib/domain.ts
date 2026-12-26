import { D, H, MIN, T, TA, clock, dayLbl, dueTxt, getLang, isToday, money, type L3, aiWho } from "./i18n";
import { KEY_MAX_DAYS, OPS, PARTNER_L, PERMS, APPR_PERM, quotePay, rateOf, type Appr, type Ccy, type Cust, type Kyb, type Payment, type PayStatus, type KybStatus, type Risk, type Sup, type Tier, type TierK, type RouteK, type OpId } from "./data";
import { app, setSyncRisk, type GoTo } from "./store";

const S = () => app.S;

// ========== LOOKUPS ==========
export const custBy = (id: string | null | undefined) => S().custs.find((c) => c.id === id);
export const supBy = (id: string | null | undefined) => S().sups.find((s) => s.id === id);
export const kybBy = (id: string | null | undefined) => S().kyb.find((k) => k.id === id);
export const payBy = (id: string | null | undefined) => S().payments.find((p) => p.id === id);
export const pixBy = (id: string | null | undefined) => S().pix.find((x) => x.id === id);
export const escBy = (id: string | null | undefined) => S().escrows.find((e) => e.id === id);
export const opBy = (id: string | null | undefined) => OPS.find((o) => o.id === id);
export const custName = (id: string | null | undefined) => custBy(id)?.name || id || "";
export const supName = (s: Sup | undefined, both = false) => (!s ? "" : getLang() === "zh" && s.zh ? s.zh : both && s.zh ? s.en : s.en);
export const payeeName = (p: Payment) => (p.chan === "pix" ? p.to : supName(supBy(p.to)) || p.to);
export const partnerOf = (p: Payment): "br" | "usd" | "cn" | "ar" => (p.chan === "cny" ? "cn" : p.chan === "usd" ? "usd" : p.chan === "ars" ? "ar" : "br");
export const shortId = (id: string) => id.replace(/^([A-Z]+)-\d{8}-/, "$1-");

// ========== QUEUES ==========
const RISK: Record<Risk, number> = { high: 0, medium: 1, low: 2 };
export const kybOpen = () => S().kyb.filter((k) => ["pending", "second", "info"].indexOf(k.status) >= 0).sort((a, b) => (a.status === "info" ? 1 : 0) - (b.status === "info" ? 1 : 0) || RISK[a.risk] - RISK[b.risk] || a.due - b.due);
export const IN_FLIGHT: PayStatus[] = ["processing", "review", "docs", "timeout"];
export const inFlight = () => S().payments.filter((p) => IN_FLIGHT.indexOf(p.status) >= 0);
export const excOpen = () => S().exceptions.filter((e) => e.status === "open");
export const pendingAppr = (kind?: Appr["kind"]) => S().approvals.filter((a) => a.st === "pending" && (!kind || a.kind === kind));
export const alertsOpen = () => S().alerts.filter((a) => a.status === "open" || a.status === "pending2");
export const sessCust = () => custBy(S().sess.cust);
export const canApprove = (a: Appr, op: OpId = S().op) => { const o = opBy(op); const pm = PERMS[APPR_PERM[a.kind]]; return !!o && a.by !== op && (pm.ok || pm.roles).indexOf(o.role) >= 0; };

// ========== LIMITS AND RULES ==========
export const tierOf = (c: Cust | undefined): Tier => S().tiers.find((t) => t.k === (c ? c.tier : "std"))!;
export const perTxCap = (t: Tier) => Math.min(t.perTx, S().psavCap);
export const usdOf = (p: Payment) => (p.src === "USD" ? p.prin : p.prin / S().routes["BRL-USD"].mid);
const counts = (p: Payment) => ["failed", "cancelled", "refunded"].indexOf(p.status) < 0;
export function usage(cust: string) {
  const ps = S().payments.filter((p) => p.cust === cust && counts(p) && p.chan !== "pix"), now = Date.now(), mStart = new Date(now); mStart.setDate(1); mStart.setHours(0, 0, 0, 0);
  return { day: ps.filter((p) => isToday(p.at)).reduce((a, p) => a + usdOf(p), 0), month: ps.filter((p) => p.at >= mStart.getTime()).reduce((a, p) => a + usdOf(p), 0) };
}
export const tierName = (k: TierK) => TA({ std: ["Padrão", "Standard", "标准"], adv: ["Avançado", "Advanced", "高级"], key: ["Conta-chave", "Key account", "重点客户"] }[k]);
export function limitCheck(cust: string, usd: number) {
  const c = custBy(cust), t = tierOf(c), cap = perTxCap(t), u = usage(cust);
  if (usd > cap) return cap === S().psavCap && t.perTx > cap
    ? T("Acima do teto PSAV de USD 100.000 por pagamento internacional.", "Above the PSAV cap of USD 100,000 per international payment.", "超过 PSAV 单笔国际付款上限 USD 100,000。")
    : T("Acima do teto por pagamento do nível " + tierName(t.k) + ": " + money(cap, "USD") + ".", "Above the per-payment cap for the " + tierName(t.k) + " tier: " + money(cap, "USD") + ".", "超过" + tierName(t.k) + "等级的单笔上限：" + money(cap, "USD") + "。");
  if (u.day + usd > t.daily) return T("Ultrapassa o teto diário (" + money(t.daily, "USD") + "; usado hoje " + money(u.day, "USD") + ").", "Exceeds the daily cap (" + money(t.daily, "USD") + "; used today " + money(u.day, "USD") + ").", "超过每日上限（" + money(t.daily, "USD") + "；今日已用 " + money(u.day, "USD") + "）。");
  if (u.month + usd > t.monthly) return T("Ultrapassa o teto mensal (" + money(t.monthly, "USD") + ").", "Exceeds the monthly cap (" + money(t.monthly, "USD") + ").", "超过每月上限（" + money(t.monthly, "USD") + "）。");
  return null;
}
/** Hard rules that send a payment to manual review (R1, R2). */
export function ruleHit(cust: string, to: string, usd: number): L3 | null {
  const st = S(), r1 = st.rules.find((r) => r.k === "r1")!, r2 = st.rules.find((r) => r.k === "r2")!;
  const mine = st.payments.filter((p) => p.cust === cust && p.to === to && counts(p));
  if (r2.on && !mine.length && usd > r2.v) return ["Regra R2: primeiro pagamento a favorecido novo acima de " + money(r2.v, "USD"), "Rule R2: new payee, first payment above " + money(r2.v, "USD"), "规则 R2：新收款方首笔付款超过 " + money(r2.v, "USD")];
  if (r1.on && mine.filter((p) => isToday(p.at)).length + 1 > r1.v) return ["Regra R1: mais de " + r1.v + " pagamentos ao mesmo favorecido em 24 h", "Rule R1: more than " + r1.v + " payments to the same payee within 24 h", "规则 R1：24 小时内向同一收款方付款超过 " + r1.v + " 笔"];
  return null;
}

// ========== OVERVIEW ==========
export function overview() {
  const st = S(), b = st.base, tp = st.payments.filter((p) => isToday(p.at)), live = tp.filter(counts);
  const n = b.pay.n + tp.length, usd = b.pay.usd + live.filter((p) => p.src === "USD").reduce((a, p) => a + p.prin, 0);
  const cny = b.pay.cny + live.filter((p) => p.ccy === "CNY").reduce((a, p) => a + p.amt, 0), nCny = b.pay.nCny + live.filter((p) => p.ccy === "CNY").length, nUsd = b.pay.nUsd + live.filter((p) => p.ccy === "USD").length;
  const proc = st.payments.filter((p) => p.status === "processing"), longest = Math.max(b.flight.longest, ...proc.map((p) => (Date.now() - p.at) / MIN).concat([0]));
  const ko = kybOpen(), px = st.pix.filter((x) => isToday(x.at) && x.status !== "returned");
  const chg = (now: number, prev: number) => (prev > 0 ? now / prev - 1 : now > 0 ? 1 : 0) * 100;
  return {
    n, usd, cny, nCny, nUsd, dN: chg(n, b.yday.n), dUsd: chg(usd, b.yday.usd), mixCny: (nCny / Math.max(1, nCny + nUsd)) * 100,
    kyb: ko.length, kybB: ko.filter((k) => k.kind === "buyer").length, kybS: ko.filter((k) => k.kind === "seller").length,
    flight: b.flight.n + proc.length, longest: Math.round(longest), week: [...b.week, usd],
    pixN: b.pix.n + px.length, pixBrl: b.pix.brl + px.reduce((a, x) => a + x.brl, 0),
    docs: st.payments.filter((p) => p.status === "docs").length, exc: excOpen().length, fx: pendingAppr("price").length, appr: pendingAppr().length,
    reviewed: b.kybDone + st.kyb.filter((k) => (k.status === "approved" || k.status === "rejected") && k.hist.some((h) => isToday(h.t))).length,
  };
}
/** When the China partner's CNY prefund is projected to cross the safety line, at the forecast outflow rate. */
export function cnProjection() {
  // A payout without confirmation may still leave the account, so it stays reserved (same basis as coverage()).
  const c = S().partners.cn, pend = inFlight().filter((p) => p.ccy === "CNY" && p.stage < 4).reduce((a, p) => a + p.amt, 0);
  const room = c.cny - pend - c.safety, hrs = room <= 0 ? 0 : room / Math.max(1, c.rate);
  return { pend, hrs, at: Date.now() + hrs * H, warn: hrs < 4 };
}

// ========== LABELS ==========
export type Tone = "" | "ok" | "warn" | "bad" | "mute" | "info";
export const riskLbl = (r: Risk) => ({ high: T("alto", "high", "高"), medium: T("médio", "medium", "中"), low: T("baixo", "low", "低") }[r]);
export const riskTone = (r: Risk): Tone => (r === "high" ? "bad" : r === "medium" ? "warn" : "ok");
export const PST: Record<PayStatus, [Tone, string, string, string]> = {
  processing: ["info", "Em processamento", "Processing", "处理中"], review: ["warn", "Em revisão", "Under review", "审核中"], docs: ["warn", "Documentos necessários", "Documents needed", "需补充文件"],
  completed: ["ok", "Concluído", "Completed", "已完成"], failed: ["bad", "Falhou", "Failed", "失败"], timeout: ["bad", "Travado", "Stuck", "卡单"], refunded: ["mute", "Estornado", "Refunded", "已退款"], cancelled: ["mute", "Cancelado", "Cancelled", "已取消"],
};
export const KST: Record<KybStatus, [Tone, string, string, string]> = {
  pending: ["", "Pendente", "Pending", "待审核"], second: ["warn", "Aguarda 2º revisor", "Awaiting 2nd reviewer", "等待第二审核人"], info: ["warn", "Informação solicitada", "Info requested", "已请求补充"],
  approved: ["ok", "Aprovado", "Approved", "已通过"], rejected: ["bad", "Rejeitado", "Rejected", "已拒绝"],
};
export const excLbl = (t: string) => ({ failed: T("Falhou", "Failed", "失败"), stuck: T("Travado", "Stuck", "卡单"), mismatch: T("Valor divergente", "Amount mismatch", "金额差") } as Record<string, string>)[t];
export const pstTxt = (s: PayStatus) => T(PST[s][1], PST[s][2], PST[s][3]);
export const kstTxt = (s: KybStatus) => T(KST[s][1], KST[s][2], KST[s][3]);
export const partnerTxt = (k: "br" | "usd" | "cn" | "ar") => TA(PARTNER_L[k]);
export const chanTxt = (p: Payment) => ({ cny: T("Parceiro na China", "China partner", "中国合作方"), usd: T("Conta nomeada em USD", "USD named account", "USD 实名账户"), ars: "CBU/CVU", pix: "Pix" }[p.chan]);
export const countryTxt = (p: Payment) => ({ cny: T("China", "China", "中国"), usd: T("China", "China", "中国"), ars: T("Argentina", "Argentina", "阿根廷"), pix: T("Brasil", "Brazil", "巴西") }[p.chan]);

// ========== ACTIONS NEEDED ==========
/** due: when it stops being possible to act in time; inside a priority, the nearest one comes first. */
export interface ActionItem { pri: 1 | 2 | 3; t: string; d: string; go: GoTo; due?: number }
export const goMod = (mod: string, sel?: string, tab?: string): GoTo => ({ page: "console", mod, sel, tab });
export function actions(): ActionItem[] {
  const st = S(), a: ActionItem[] = [];
  kybOpen().forEach((k) => { if (k.status === "info") return; a.push({ pri: k.risk === "high" ? 1 : 2, t: (k.status === "second" ? T("KYB aguardando 2º revisor: ", "KYB awaiting 2nd reviewer: ", "KYB 等待第二审核人：") : T("Revisar KYB: ", "Review KYB: ", "审核 KYB：")) + (getLang() === "zh" && k.zh ? k.zh : k.co), d: T("Risco ", "Risk ", "风险 ") + riskLbl(k.risk) + " · " + dueTxt(k.due), go: goMod("kyb", k.id), due: k.due }); });
  excOpen().forEach((e) => a.push({ pri: e.type === "mismatch" ? 2 : 1, t: excLbl(e.type) + " · " + shortId(e.ref), d: TA(e.why), go: goMod("exc", e.id) }));
  st.payments.filter((p) => p.status === "review").forEach((p) => a.push({ pri: 2, t: T("Pagamento em revisão: ", "Payment under review: ", "付款审核中：") + shortId(p.id), d: custName(p.cust) + " · " + money(p.amt, p.ccy), go: goMod("pay", p.id) }));
  pendingAppr().forEach((x) => a.push({ pri: 2, t: T("Aguarda 2ª aprovação: ", "Awaiting 2nd approval: ", "等待第二人批准：") + TA(x.what), d: T("Pedido por ", "Requested by ", "申请人 ") + opName(x.by), go: apprGo(x) }));
  st.alerts.filter((x) => (x.status === "open" || x.status === "pending2") && (x.risk === "high" || x.kind === "sanc")).forEach((x) => a.push({ pri: 1, t: (x.kind === "sanc" ? T("Triagem de sanções: ", "Sanctions screening: ", "制裁筛查：") : T("Alerta alto: ", "High alert: ", "高风险预警：")) + x.who, d: TA(x.rule), go: goMod("comp", x.id) }));
  st.pix.filter((x) => x.status === "unmatched").forEach((x) => a.push({ pri: 2, t: T("Entrada Pix sem cliente: ", "Unmatched Pix: ", "未匹配 Pix：") + shortId(x.id), d: money(x.brl, "BRL") + " · " + x.payer, go: goMod("funds", x.id, "pix") }));
  const pj = cnProjection(); if (pj.warn) a.push({ pri: 1, t: T("Pré-financiamento em CNY abaixo da linha de segurança ~", "CNY prefund below safety line at ~", "CNY 预存将于 ~") + clock(pj.at) + (getLang() === "zh" ? " 低于安全线" : ""), d: partnerTxt("cn") + " · " + money(S().partners.cn.cny, "CNY"), go: goMod("funds", undefined, "bal"), due: pj.at });
  st.escrows.filter((e) => e.status === "dispute").forEach((e) => a.push({ pri: 2, t: T("Escrow em disputa: ", "Escrow in dispute: ", "托管争议中：") + e.id, d: custName(e.cust) + " · " + money(e.amt, e.ccy), go: { page: "phases", sec: "s-escws", sel: e.id } }));
  Object.keys(st.keys).forEach((k) => { const d = Math.floor((Date.now() - st.keys[k]) / D); if (d > KEY_MAX_DAYS) a.push({ pri: 3, t: T("Rotação de chave vencida: ", "Key rotation overdue: ", "密钥轮换逾期：") + k, d: d + T(" dias", " days", " 天"), go: goMod("sys", undefined, "keys") }); });
  // Alerts and tasks the Claude autopilot raised (lib/aiops.ts) join the same list.
  (st.ai?.alerts || []).filter((x) => x.st === "open").forEach((x) => a.push({ pri: x.sev === "high" ? 1 : x.sev === "medium" ? 2 : 3, t: "✦ " + x.title, d: aiWho() + " · " + x.detail, go: areaGo(x.area, x.ref) }));
  (st.ai?.tasks || []).filter((x) => x.st === "open").forEach((x) => a.push({ pri: x.pri, t: "✦ " + x.title, d: aiWho() + " · " + dueTxt(x.due), go: areaGo(x.area) }));
  return a.sort((x, y) => x.pri - y.pri || (x.due ?? 9e15) - (y.due ?? 9e15));
}
/** Where an area named by the AI leads in the app. */
export const AREAS = ["overview", "kyb", "pay", "exc", "fx", "limits", "funds", "comp", "pool", "risk", "radar", "gtm"] as const;
export type Area = (typeof AREAS)[number];
export const areaGo = (a: string, ref?: string): GoTo => a === "overview" ? { page: "overview", sec: "s-pilot" } : a === "risk" ? { page: "risk" } : a === "radar" ? { page: "radar", sel: ref } : a === "gtm" ? { page: "gtm", sec: "g-thesis" } : a === "funds" ? goMod("funds", undefined, "bal") : (MODS_K as readonly string[]).includes(a) ? goMod(a, ref) : { page: "overview" };
const MODS_K = ["kyb", "pay", "exc", "fx", "limits", "pool", "sup", "funds", "comp", "msg", "sys"] as const;
export const apprGo = (x: Appr): GoTo => (x.kind === "lim" || x.kind === "tier" ? goMod("limits") : x.kind === "price" ? goMod("fx") : x.kind === "xfer" ? goMod("funds", undefined, "bal") : x.kind === "refund" ? goMod("exc") : x.kind === "key" ? goMod("sys", undefined, "keys") : x.kind === "freeze" || x.kind === "alert" ? goMod("comp") : { page: "phases", sec: "s-escws" });
export const opName = (id: string | undefined) => { const o = opBy(id); return o ? (getLang() === "zh" && o.zh ? o.zh : o.n) : id === "C" ? T("Cliente", "Customer", "客户") : id === "AI" ? aiWho() : T("Sistema", "System", "系统"); };

// ========== RISK MODEL ==========
export function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const ZC: Record<number, number> = { 90: 1.2816, 95: 1.6449, 99: 2.3263 };
export const TIER_MED = 30, TIER_HIGH = 55;
export function kybScore(k: Kyb) {
  const yrs = (Date.now() - Date.parse(k.opened)) / (365.25 * D), dated = Number.isFinite(yrs) && yrs >= 0, miss = k.docs.filter((d) => d.st !== "ok").length, ent = k.owners.some((o) => o.ent), idp = k.owners.some((o) => o.id !== "ok");
  const f = [
    { l: ["Triagem de sanções", "Sanctions screening", "制裁筛查"] as L3, v: (k.sanc === "potential" ? ["possível correspondência", "potential match", "疑似匹配"] : ["aprovada", "passed", "通过"]) as L3, p: k.sanc === "potential" ? 35 : 0, max: 35 },
    { l: ["Notícias negativas", "Negative news", "负面新闻"] as L3, v: (k.news === "hit" ? ["encontradas", "found", "发现"] : ["nenhuma", "none found", "未发现"]) as L3, p: k.news === "hit" ? 20 : 0, max: 20 },
    { l: ["Estrutura societária", "Ownership structure", "股权结构"] as L3, v: ((ent ? ["pessoa jurídica na cadeia", "legal entity in the chain", "股权链中有法人"] : ["só pessoas físicas", "natural persons only", "仅自然人"]) as L3), p: (ent ? 15 : 0) + (idp ? 10 : 0), max: 25 },
    { l: ["Documentos pendentes", "Pending documents", "待补文件"] as L3, v: [miss + " × 10", miss + " × 10", miss + " × 10"] as L3, p: Math.min(30, miss * 10), max: 30 },
    { l: ["Idade da empresa", "Company age", "成立年限"] as L3, v: (dated ? [yrs.toFixed(1).replace(".", ",") + " anos", yrs.toFixed(1) + " years", yrs.toFixed(1) + " 年"] : ["sem data válida", "no valid date", "无有效日期"]) as L3, p: !dated || yrs < 2 ? 15 : yrs < 5 ? 8 : 0, max: 15 },
    { l: ["Setor e volume", "Sector and volume", "行业与规模"] as L3, v: k.act, p: (k.sec || 0) + (k.monthly > 100000 ? 5 : 0), max: 17 },
  ];
  const total = Math.min(100, f.reduce((a, x) => a + x.p, 0));
  // A possible sanctions match always goes to a second reviewer, whatever the total.
  return { f, total, tier: (k.sanc === "potential" || total >= TIER_HIGH ? "high" : total >= TIER_MED ? "medium" : "low") as Risk };
}
setSyncRisk(() => { app.S.kyb.forEach((k) => { k.risk = kybScore(k).tier; }); });

export function monPts() {
  return S().payments.filter((p) => p.chan !== "pix" && (isToday(p.at) || ["processing", "review", "docs"].indexOf(p.status) >= 0)).map((p) => {
    const c = custBy(p.cust), b = c ? c.base : [8000, 4000], u = usdOf(p), z = (u - b[0]) / b[1], cap = (u / perTxCap(tierOf(c))) * 100;
    return { p, z, cap, flag: z > S().riskp.z || cap >= 90 };
  });
}
export const flagged = () => monPts().filter((x) => x.flag);
export function fxBook() {
  const fl = inFlight().filter((p) => p.ccy === "CNY"), E = fl.reduce((a, p) => a + p.amt, 0), mid = S().routes["USD-CNY"].mid;
  const pnl = (s: number) => fl.reduce((a, p) => a + p.amt / p.rate - p.amt / (mid * (1 + s)), 0);
  const rp = S().riskp, z = ZC[rp.conf] || ZC[95], Eusd = E / mid, VaR = (z * rp.volCny) / 100 * Math.sqrt(rp.h) * Eusd;
  const wr = fl.length ? E / fl.reduce((a, p) => a + p.amt / p.rate, 0) : mid;
  return { fl, E, Eusd, pnl, VaR, z, be: (wr / mid - 1) * 100 };
}
export function coverage() {
  const fl = inFlight().filter((p) => p.stage < 4), ob = (c: Ccy) => fl.filter((p) => p.ccy === c).reduce((a, p) => a + p.amt, 0);
  return [{ c: "USD", bal: S().partners.usd.usd, ob: ob("USD") }, { c: "CNY", bal: S().partners.cn.cny, ob: ob("CNY") }, { c: "BRL", bal: S().partners.br.brl, ob: ob("BRL") }];
}
/** Open alerts raised by the structuring rule (several payments just under the limit). */
export const structuringAlerts = () => alertsOpen().filter((a) => /near the limit/i.test(a.rule[1]));
export function riskReg() {
  const st = S(), ex = (t: string) => (excOpen().some((e) => e.type === t) ? 1 : 0), al = (f: (a: (typeof st.alerts)[number]) => boolean) => (st.alerts.some((a) => (a.status === "open" || a.status === "pending2") && f(a)) ? 1 : 0), bk = fxBook();
  const keyOld = Object.keys(st.keys).some((k) => (Date.now() - st.keys[k]) / D > KEY_MAX_DAYS), pj = cnProjection();
  return [
    { t: ["Favorecido ou cliente em lista de sanções", "Payee or customer on a sanctions list", "收款方或客户命中制裁名单"] as L3, L: 2 + al((a) => a.kind === "sanc"), I: 5, go: goMod("comp") },
    { t: ["Fracionamento abaixo dos tetos", "Structuring below the caps", "拆分交易规避上限"] as L3, L: 2 + (structuringAlerts().length ? 1 : 0), I: 4, go: goMod("comp") },
    { t: ["Pré-financiamento insuficiente no parceiro", "Insufficient prefund at a partner", "合作方预存不足"] as L3, L: 1 + (pj.warn ? 2 : 0), I: 4, go: goMod("funds", undefined, "bal") },
    { t: ["Chaves de API vencidas", "Stale API keys", "API 密钥过期"] as L3, L: 1 + (keyOld ? 2 : 0), I: 4, go: goMod("sys", undefined, "keys") },
    { t: ["Repasse travado ou sem confirmação", "Stuck or unconfirmed payout", "付款卡单或未确认"] as L3, L: 2 + ex("stuck"), I: 3, go: goMod("exc") },
    { t: ["Disputa em ordem com escrow", "Dispute on an escrow order", "托管订单争议"] as L3, L: 1 + (st.escrows.some((e) => e.status === "dispute") ? 2 : 0), I: 3, go: { page: "phases", sec: "s-escws" } as GoTo },
    { t: ["Câmbio contra cotações travadas", "FX move against locked quotes", "汇率不利于已锁定报价"] as L3, L: 1 + (bk.E > 0 ? 1 : 0) + (bk.VaR > 500 ? 1 : 0), I: 2, go: goMod("fx") },
    { t: ["Repasse devolvido pelo banco do favorecido", "Payout returned by the beneficiary bank", "收款行退回付款"] as L3, L: 2 + ex("failed"), I: 2, go: goMod("exc") },
    { t: ["Entradas sem identificação", "Unidentified inflows", "无法识别的入账"] as L3, L: 2 + (st.pix.some((x) => x.status === "unmatched") ? 1 : 0), I: 2, go: goMod("funds", undefined, "pix") },
  ].map((r, i) => ({ ...r, n: i + 1, s: r.L * r.I })).sort((a, b) => b.s - a.s);
}
export const bandOf = (s: number): [Tone, string] => (s >= 15 ? ["bad", T("crítico", "critical", "严重")] : s >= 8 ? ["warn", T("elevado", "elevated", "较高")] : ["ok", T("monitorar", "monitor", "监控")]);

/** 30 days of activity: 29 simulated days plus the last 24 hours from the scenario. */
export function hist() {
  const st = S(), r = rng(20261201), n = 30, o = { lab: [] as string[], pay: [] as number[], al: [] as number[], fail: [] as number[], stuck: [] as number[], doc: [] as number[], stp: [] as number[], sla: [] as number[], rate: [] as number[] };
  for (let i = n - 1; i >= 1; i--) {
    const ts = Date.now() - i * D, wk = [0, 6].indexOf(new Date(ts).getDay()) >= 0, sample = Math.round((wk ? 55 : 104) + r() * (wk ? 20 : 30)), pay = i === 1 ? st.base.yday.n : sample;
    o.lab.push(dayLbl(ts)); o.pay.push(pay); o.al.push(Math.round(pay * (0.03 + r() * 0.05))); o.fail.push(Math.round(r() * 3)); o.stuck.push(r() < 0.5 ? 1 : 0); o.doc.push(Math.round(1 + r() * 3)); o.stp.push(84 + r() * 10); o.sla.push(90 + r() * 10);
  }
  const ov = overview(), touched = (id: string) => st.exceptions.some((e) => e.ref === id);
  o.lab.push(dayLbl(Date.now())); o.pay.push(ov.n); o.al.push(st.alerts.filter((a) => isToday(a.at)).length);
  const ex = (t: string) => st.exceptions.filter((e) => e.type === t && isToday(e.at)).length; o.fail.push(ex("failed")); o.stuck.push(ex("stuck")); o.doc.push(st.payments.filter((p) => p.status === "docs" && isToday(p.at)).length);
  const tp = st.payments.filter((p) => isToday(p.at)), clean = tp.filter((p) => ["processing", "completed"].indexOf(p.status) >= 0 && !touched(p.id)).length;
  o.stp.push(tp.length ? (((clean + st.base.pay.n * 0.9) / (tp.length + st.base.pay.n)) * 100) : 100);
  const op = kybOpen(); o.sla.push(op.length ? (op.filter((k) => k.due > Date.now()).length / op.length) * 100 : 100);
  o.rate = o.al.map((a, i) => (o.pay[i] ? (a / o.pay[i]) * 100 : 0));
  return o;
}
/** Straight-through rate over a period: each day counts by its number of payments. */
export const straightThrough = (h: { stp: number[]; pay: number[] }) => { const n = h.pay.reduce((a, b) => a + b, 0); return n ? h.stp.reduce((a, v, i) => a + v * h.pay[i], 0) / n : 0; };
/** Simulated 30-day path that ends at mid and whose daily log changes have exactly the volatility `vol` (%). */
export function fxHist(mid: number, vol: number, seed: number) {
  const r = rng(seed), n = 30, z = Array.from({ length: n - 1 }, () => r() + r() + r() - 1.5), mu = z.reduce((a, b) => a + b, 0) / z.length;
  const k = vol / 100 / Math.sqrt(z.reduce((a, x) => a + (x - mu) * (x - mu), 0) / (z.length - 1)), m = new Array<number>(n); m[n - 1] = mid;
  for (let i = n - 1; i > 0; i--) m[i - 1] = m[i] / Math.exp(z[i - 1] * k);
  return m;
}
export function realVol(m: number[]) { const rs: number[] = []; for (let i = 1; i < m.length; i++) rs.push(Math.log(m[i] / m[i - 1])); const mu = rs.reduce((a, b) => a + b, 0) / rs.length; return Math.sqrt(rs.reduce((a, b) => a + (b - mu) * (b - mu), 0) / (rs.length - 1)) * 100; }
export const last30 = () => { const l: string[] = []; for (let i = 29; i >= 0; i--) l.push(dayLbl(Date.now() - i * D)); return l; };

// ========== REVENUE POOL ==========
export const POOL_PREV: { route: RouteK | "BRL-PIX"; n: number; fee: number; fx: number; cost: number }[] = [
  { route: "USD-CNY", n: 412, fee: 10300, fx: 6240, cost: 3410 }, { route: "BRL-USD", n: 286, fee: 5280, fx: 3120, cost: 1980 }, { route: "USD-USD", n: 198, fee: 1980, fx: 0, cost: 420 },
  { route: "BRL-PIX", n: 172, fee: 160, fx: 0, cost: 120 }, { route: "BRL-CNY", n: 24, fee: 700, fx: 500, cost: 200 },
];
export function poolMtd() {
  const now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), 1).getTime(), rows: Record<string, { n: number; fee: number; fx: number; cost: number }> = {};
  S().rev.filter((r) => r.at >= start).forEach((r) => { const x = (rows[r.route] = rows[r.route] || { n: 0, fee: 0, fx: 0, cost: 0 }); x.n++; x.fee += r.fee; x.fx += r.fx; x.cost += r.cost; });
  return rows;
}
export const prevMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.getTime(); };

// ========== BUYER APP ==========
export function bMax() {
  const s = S().sess;
  if (s.ob || !s.cust) return 1;
  const c = custBy(s.cust); if (!c) return 1;
  if (!c.acct) return 2;
  return 8;
}
export const payAmt = () => { const s = S().sess; return s.payCcy === "USD" ? s.usdPrice : Math.round(s.usdPrice * rateOf(S().routes["USD-CNY"])); };
export const payQuote = () => quotePay(S(), S().sess.payCcy, payAmt());

// ========== SEARCH ==========
export interface Hit { k: string; t: string; d: string; go: GoTo }
const fold = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function search(q: string): Hit[] {
  const st = S(), raw = q.trim(); if (raw.length < 2) return [];
  const s = fold(raw);
  const m = (...a: (string | undefined)[]) => a.some((x) => x && fold(x).includes(s)), out: Hit[] = [];
  const words = s.split(/\s+/).filter(Boolean);
  const page = (keys: string, t: L3, d: L3, go: GoTo) => {
    const ks = fold(keys).split(/\s+/);
    if (words.length && words.every((w) => ks.some((k) => k === w || (w.length >= 4 && k.includes(w))))) out.push({ k: T("Página", "Page", "页面"), t: T(t[0], t[1], t[2]), d: T(d[0], d[1], d[2]), go });
  };
  page("bs2 banco parceria partnership investidor investor 投资 合作", ["Parceria Banco BS2", "Banco BS2 partnership", "Banco BS2 合作"], ["Investidor e infraestrutura", "Investor and infrastructure", "投资方与基础设施"], { page: "gtm", sec: "g-bs2" });
  page("efx 561 regulacao regulation resolucao 监管", ["Regra do eFX", "eFX rule", "eFX 新规"], ["Resolução BCB 561", "Resolution BCB 561", "巴西央行第 561 号决议"], { page: "gtm", sec: "g-reg" });
  page("calculadora calculator economia economics 测算", ["Calculadora da parceria", "Partnership calculator", "合作测算器"], ["Premissas em reais por ano", "Yearly assumptions in BRL", "按年的雷亚尔假设"], { page: "gtm", sec: "g-econ" });
  page("fx intel cambio provedor provedores provider providers bitso conduit openfx dlocal ouribank ebury vita genial bs2 relatorio report wei 外汇 服务商 报告", ["FX Intel · provedores", "FX Intel · providers", "外汇情报 · 服务商"], ["Relatório para a CEO Wei Duan", "Report for CEO Ms. Wei Duan", "致 CEO Wei Duan 女士的报告"], { page: "fxintel", tab: "providers" });
  page("pais paises country countries risco risk argentina venezuela bolivia mexico 国家 风险", ["FX Intel · risco por país", "FX Intel · country risk", "外汇情报 · 国家风险"], ["Onde dá para operar na América Latina", "Where V1 can operate in LatAm", "V1 可在拉美哪些国家开展"], { page: "fxintel", tab: "countries" });
  page("bcb 521 519 520 575 regras rules resolucao 规则", ["FX Intel · regras de 2026", "FX Intel · 2026 rules", "外汇情报 · 2026 年规则"], ["Banco Central e stablecoins", "Central Bank and stablecoins", "央行与稳定币"], { page: "fxintel", tab: "rules" });
  page("wei opiniao feedback opinion 意见 反馈", ["Opinião da Wei", "Wei's feedback", "Wei 的意见"], ["Responder por texto ou voz", "Answer by text or voice", "文字或语音回答"], { page: "fxintel", tab: "feedback" });
  page("usdt carteira wallet owlting gowd 钱包", ["Carteira USDT", "USDT Wallet", "USDT 钱包"], ["Pix → USDT → repasse", "Pix → USDT → payout", "Pix → USDT → 付款"], { page: "usdt", tab: "overview" });
  page("ciclo vendas sales cycle previsao forecast prazo 销售 周期 预测", ["Previsão do ciclo de vendas", "Sales-cycle forecast", "销售周期预测"], ["90 dias do contato ao contrato", "90 days, first contact to contract", "从接触到签约 90 天"], { page: "gtm", sec: "g-cycle" });
  page("gtm estrategia strategy 策略", ["Estratégia GTM", "GTM Strategy", "GTM 策略"], ["Entrada no Brasil com o BS2", "Brazil entry with BS2", "与 BS2 进入巴西"], { page: "gtm", sec: "g-thesis" });
  page("events eventos evento feira feiras fair fairs conferencia conferencias conference conferences jantar jantares dinner dinners canton homelife ccbec fuzhou intermodal eletrolar febraban automec intersolar vtex sibos 活动 展会 会议 晚宴", ["Eventos de 2027", "2027 events", "2027 年活动"], ["Feiras, conferências e jantares", "Fairs, conferences and dinners", "展会、会议与晚宴"], { page: "events" });
  page("calendario calendar 2027 feriado feriados holiday holidays folga folgas emenda bridge ponte carnaval natal 日历 节假日 假期", ["Calendário 2027", "2027 year calendar", "2027 年日历"], ["Feriados e folgas do José", "Holidays and José's days off", "节假日与 José 的休息日"], { page: "calendar" });
  page("nexmagazine revista magazine news noticias time team equipe 杂志 新闻", ["NexMagazine News", "NexMagazine News", "NexMagazine News"], ["A revista da NexaPay", "NexaPay's company magazine", "NexaPay 公司杂志"], { page: "magazine" });
  st.custs.forEach((c) => { if (m(c.name, c.cnpj, c.id)) out.push({ k: T("Cliente", "Customer", "客户"), t: c.name, d: c.cnpj + " · " + tierName(c.tier), go: goMod("limits", c.id) }); });
  st.sups.forEach((x) => { if (m(x.id, x.en, x.zh)) out.push({ k: "Seller ID", t: x.id + " · " + supName(x), d: x.zh && getLang() !== "zh" ? x.zh : x.en, go: goMod("sup", x.id) }); });
  st.kyb.forEach((k) => { if (m(k.id, k.co, k.zh, k.reg)) out.push({ k: "KYB", t: k.id, d: k.co + " · " + kstTxt(k.status), go: goMod("kyb", k.id) }); });
  st.payments.forEach((p) => { if (m(p.id, p.order, custName(p.cust), payeeName(p), ...p.docs.map((d) => d.ref))) out.push({ k: T("Pagamento", "Payment", "付款"), t: p.id, d: custName(p.cust) + " → " + payeeName(p) + " · " + money(p.amt, p.ccy) + " · " + pstTxt(p.status), go: goMod("pay", p.id) }); });
  st.pix.forEach((x) => { if (m(x.id, x.payer, x.cnpj)) out.push({ k: "Pix", t: x.id, d: x.payer + " · " + money(x.brl, "BRL"), go: goMod("funds", x.id, "pix") }); });
  st.exceptions.forEach((e) => { if (m(e.id, e.ref)) out.push({ k: T("Exceção", "Exception", "异常"), t: e.id, d: shortId(e.ref) + " · " + TA(e.why), go: goMod("exc", e.id) }); });
  st.escrows.forEach((e) => { if (m(e.id, custName(e.cust))) out.push({ k: "Escrow", t: e.id, d: custName(e.cust) + " · " + money(e.amt, e.ccy), go: { page: "phases", sec: "s-escws", sel: e.id } }); });
  st.alerts.forEach((a) => { if (m(a.id, a.who, a.ref)) out.push({ k: T("Alerta", "Alert", "预警"), t: a.id, d: a.who + " · " + TA(a.rule), go: goMod("comp", a.id) }); });
  st.threads.forEach((t) => { if (m(t.id, t.who, t.ref)) out.push({ k: T("Mensagem", "Message", "消息"), t: t.who, d: TA(t.subj), go: goMod("msg", t.id) }); });
  return out.slice(0, 30);
}

export const modCounts = (): Record<string, number> => {
  const st = S();
  return {
    kyb: kybOpen().filter((k) => k.status !== "info").length, pay: st.payments.filter((p) => p.status === "review" || p.status === "docs").length, exc: excOpen().length,
    fx: pendingAppr("price").length, limits: pendingAppr("lim").length + pendingAppr("tier").length, funds: st.pix.filter((x) => x.status === "unmatched").length + pendingAppr("xfer").length + st.diffs.filter((d) => d.status !== "resolved" && d.kind !== "timing").length,
    comp: alertsOpen().length, msg: st.threads.filter((t) => t.unread).length, sup: st.sups.filter((s) => s.check || s.st === "pending").length, sys: pendingAppr("key").length,
  };
};
export { H };

/** Revenue, direct cost and return per customer, from the settled revenue records (payments and Pix conversions). */
export function custProfit() {
  const s = S(), by: Record<string, { cust: string; n: number; vol: number; fee: number; fx: number; cost: number }> = {};
  const owner = (ref: string) => s.payments.find((p) => p.id === ref)?.cust || s.pix.find((x) => x.id === ref)?.cust;
  s.rev.forEach((r) => {
    const c = owner(r.ref); if (!c) return;
    const x = (by[c] = by[c] || { cust: c, n: 0, vol: 0, fee: 0, fx: 0, cost: 0 });
    x.n++; x.fee += r.fee; x.fx += r.fx; x.cost += r.cost;
    const p = s.payments.find((q) => q.id === r.ref); if (p) x.vol += p.prin;
  });
  return Object.values(by).map((x) => { const rev = x.fee + x.fx, net = rev - x.cost; return { ...x, rev, net, roi: x.cost ? (net / x.cost) * 100 : 0, bps: x.vol ? (rev / x.vol) * 1e4 : 0 }; }).sort((a, b) => b.net - a.net);
}
