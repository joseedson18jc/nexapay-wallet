import { T, TA, clockS, esc, isoDay, money, num, stamp } from "./i18n";
import { PDOC_L, STAGES, type Payment } from "./data";
import { record } from "./audit";
import { app, toast } from "./store";
import { custBy, opName, payeeName, pstTxt, supBy } from "./domain";

// ========== CLIPBOARD AND DOWNLOADS ==========
function copyFallback(txt: string) {
  try { const ta = document.createElement("textarea"); ta.value = txt; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch { return false; }
}
export function copyText(txt: string, okMsg?: string) {
  // The text itself is not sent: it can be a password.
  record("copy", okMsg || "Copiado.");
  const done = () => toast(okMsg || T("Copiado.", "Copied.", "已复制。"));
  const fail = () => { if (copyFallback(txt)) done(); else toast(T("Não foi possível copiar: selecione o texto e copie manualmente.", "Couldn't copy: select the text and copy it manually.", "无法复制：请选中文本后手动复制。"), true); };
  try { if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(done, fail); else fail(); } catch { fail(); }
}
type DL = { save: (o: { filename: string; data: string; mimeType?: string }) => Promise<unknown> } | null;
let dl: DL = null;
try { const c = (window as unknown as { claude?: { use?: (n: string) => Promise<DL> } }).claude; if (c?.use) c.use("downloads").then((d) => { dl = d; }).catch(() => {}); } catch { /* no capability */ }
export const inFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();
export const canSave = () => !!dl || !inFrame;
/** Saves a file: through the page's downloads capability when published, else a normal browser download. */
export async function saveFile(filename: string, data: string, mimeType: string) {
  if (dl) { await dl.save({ filename, data, mimeType }); return true; }
  if (inFrame) return false;
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: mimeType })); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 30000); return true;
}
/** Download with a toast; falls back to copying when the viewer blocks downloads. */
export async function deliver(filename: string, data: string, mimeType: string) {
  try {
    if (await saveFile(filename, data, mimeType)) toast(T("Arquivo salvo: ", "File saved: ", "文件已保存：") + filename);
    else copyText(data, T("Este visualizador bloqueia downloads: conteúdo copiado.", "This viewer blocks downloads: content copied instead.", "此查看器禁止下载：已改为复制内容。"));
  } catch { toast(T("Download cancelado ou bloqueado.", "Download cancelled or blocked.", "下载已取消或被阻止。"), true); }
}
/** Spreadsheet formula injection: a text cell that starts with = + - or @ runs as a formula in Excel.
 *  Numbers stay numeric so a negative amount still sorts. Text gets a leading apostrophe inside quotes. */
export const csv = (rows: (string | number)[][]) => "﻿" + rows.map((r) => r.map((c) => {
  const s = String(c ?? "");
  const formula = typeof c === "string" && /^\s*[=+\-@]/.test(s);
  const body = formula ? "'" + s : s;
  return /[",\n;]/.test(body) || formula ? '"' + body.replace(/"/g, '""') + '"' : body;
}).join(",")).join("\n");

const CSS = "body{font:14px/1.55 system-ui,-apple-system,'Segoe UI',sans-serif;color:#111;max-width:720px;margin:40px auto;padding:0 22px}h1{font-size:20px;margin:0 0 4px}.n{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:7px;background:#111;color:#ffc414;font-weight:800;margin-right:8px;vertical-align:middle}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border-bottom:1px solid #eee;padding:7px 4px;text-align:left}td.r,th.r{text-align:right}.muted{color:#777;font-size:12px}.tot td{font-weight:700;border-top:2px solid #111}.demo{display:inline-block;border:1px solid #ccc;border-radius:99px;padding:0 8px;font-size:11px;color:#777}";
export const htmlDoc = (title: string, body: string) => "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>" + esc(title) + "</title><style>" + CSS + "</style></head><body>" + body + "</body></html>";

export function receiptHTML(p: Payment) {
  const c = custBy(p.cust), s = supBy(p.to);
  const rows: [string, string][] = [
    [T("Pagador", "Payer", "付款方"), (c?.name || "") + " · " + (c?.cnpj || "")], [T("Favorecido", "Payee", "收款方"), payeeName(p) + (s?.zh ? " · " + s.zh : "") + (s ? " · " + s.id : "")],
    [T("Conta do favorecido", "Payee account", "收款账户"), s ? T("final ", "ending ", "尾号 ") + s.acct + " · " + p.ccy : p.to], [T("Pedido", "Order", "订单"), p.order + (p.docs[0]?.ref ? " · " + p.docs[0].ref : "")],
    [T("Valor pago", "Amount paid", "付款金额"), money(p.prin, p.src)], [T("Tarifa", "Fee", "手续费"), money(p.fee, p.src)], [T("Débito total", "Total debit", "扣款总额"), money(p.debit, p.src)],
    [T("Taxa travada", "Locked rate", "锁定汇率"), p.ccy === p.src ? "—" : "1 " + p.src + " = " + num(p.rate, 4) + " " + p.ccy], [T("Favorecido recebe", "Payee receives", "收款方收到"), money(p.amt, p.ccy)],
    [T("Status", "Status", "状态"), pstTxt(p.status)],
  ];
  const tl = STAGES.map((s, i) => p.t[i] ? "<tr><td>" + esc(TA(s)) + "</td><td class='r'>" + esc(isoDay(p.t[i]) + " " + clockS(p.t[i])) + "</td></tr>" : "").join("");
  return htmlDoc(p.id, "<h1><span class='n'>N</span>NexaPay · " + esc(T("Recibo de pagamento", "Payment receipt", "付款回单")) + "</h1><p class='muted'>" + esc(p.id) + " · " + esc(p.refs.quo) + (p.refs.led ? " · " + esc(p.refs.led) : "") + (p.refs.ptn ? " · " + esc(p.refs.ptn) : "") + " <span class='demo'>demo</span></p><table>" + rows.map((r) => "<tr><td>" + esc(r[0]) + "</td><td class='r'>" + esc(r[1]) + "</td></tr>").join("") + "</table><h3>" + esc(T("Linha do tempo", "Timeline", "时间线")) + "</h3><table>" + tl + "</table><p class='muted'>" + esc(T("Custódia, câmbio e pagamento executados por instituições parceiras licenciadas. Recibo de demonstração: não é comprovante.", "Custody, conversion and payment are executed by licensed partner institutions. Demo receipt: not a proof of payment.", "托管、换汇和付款由持牌合作机构执行。演示回单，不构成付款凭证。")) + "</p>");
}
export const paymentsCSV = (ps: Payment[]) => csv([["ref", "payer", "payee", "channel", "currency", "amount", "debit", "debit_ccy", "status", "created", "order", "documents"], ...ps.map((p) => [p.id, custBy(p.cust)?.name || "", payeeName(p), p.chan, p.ccy, p.amt, p.debit, p.src, p.status, stamp(p.at), p.order, p.docs.map((d) => d.k + ":" + d.st).join(" ")])]);
export const auditCSV = () => csv([["time", "staff", "category", "action", "target", "reason", "four_eyes"], ...app.S.audit.map((a) => [stamp(a.t), opName(a.op), a.cat, a.a[1], a.ref, Array.isArray(a.why) ? a.why[1] : a.why || "", a.eyes === "none" || !a.eyes ? "not required" : a.eyes === "pending" ? "pending" : "approved by " + opName(a.eyes)])]);
export const docLbl = (k: keyof typeof PDOC_L) => TA(PDOC_L[k]);
