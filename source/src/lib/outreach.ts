// Ready-to-send first messages for a decision maker: email, WhatsApp and a LinkedIn connection note
// (LinkedIn caps notes at 300 characters). Built from the account's flow, sector pitch and latest public signal.
import { isExp, pitchOf, type Prospect, type Signal } from "./radar";

export type MLang = 0 | 1 | 2; // pt, en, zh
export interface Outreach { subject: string; email: string; whatsapp: string; linkedin: string }
const first = (n: string) => n.trim().split(/\s+/)[0] || n;
const sigT = (s: Signal, l: MLang) => (typeof s.t === "string" ? s.t : s.t[l] || s.t[1] || s.t[0]);
/** The newest dated signal, else the first one. */
function hookOf(p: Prospect, l: MLang) {
  const s = p.signals.slice().sort((a, b) => (b.d || "").localeCompare(a.d || ""))[0];
  return s ? sigT(s, l).replace(/[.。]$/, "") : "";
}
const cap = (t: string, n: number) => (t.length <= n ? t : t.slice(0, n - 1).replace(/[\s,;:]+\S*$/, "") + "…");

export function outreach(p: Prospect, name: string, l: MLang): Outreach {
  const co = p.name.split(" (")[0], fn = first(name), exp = isExp(p), hook = hookOf(p, l), pitch = (pitchOf(p)[l] || pitchOf(p)[1] || pitchOf(p)[0]);
  if (l === 0) {
    const what = exp ? "receber de compradores chineses em USD ou CNY" : "pagar fornecedores na China em CNY";
    const subject = exp ? co + " e a China: receber em USD ou CNY com câmbio travado no embarque" : co + " e a China: pagar fornecedores em CNY com câmbio travado";
    const email = "Olá, " + fn + ",\n\n" + (hook ? "Vi a notícia: " + hook + ".\n\n" : "") + pitch + "\n\nNa NexaPay ajudamos empresas a " + what + ": câmbio travado na cotação, dinheiro no mesmo dia e os documentos de cada embarque conciliados.\n\nFaz sentido conversarmos 20 minutos nesta semana? Posso mostrar uma simulação com um embarque real da " + co + ".\n\nAbraço,\n[seu nome]\nNexaPay · [telefone]";
    const whatsapp = "Olá, " + fn + "! Aqui é [seu nome], da NexaPay. " + (hook ? "Vi a notícia sobre a " + co + ". " : "") + "Ajudamos empresas a " + what + ", com câmbio travado e dinheiro no mesmo dia. Podemos falar 15 minutos esta semana?";
    const linkedin = cap("Olá, " + fn + ". Acompanho a " + co + " e o comércio com a China. Na NexaPay ajudamos empresas a " + what + " com câmbio travado. Vamos nos conectar?", 300);
    return { subject, email, whatsapp, linkedin };
  }
  if (l === 2) {
    const what = exp ? "以美元或人民币向中国买家收款" : "以人民币向中国供应商付款";
    const subject = co + (exp ? "与中国：按批收款，出货时锁汇" : "与中国：人民币付款，报价时锁汇");
    const email = fn + "，您好：\n\n" + (hook ? "看到消息：" + hook + "。\n\n" : "") + pitch + "\n\nNexaPay 帮助企业" + what + "：报价时锁汇、当天到账，每批货的单据自动对账。\n\n本周方便聊 20 分钟吗？我可以用" + co + "的真实出货做一次模拟。\n\n此致\n[您的姓名]\nNexaPay · [电话]";
    const whatsapp = fn + "，您好！我是 NexaPay 的[您的姓名]。" + (hook ? "看到了关于" + co + "的消息。" : "") + "我们帮助企业" + what + "，锁定汇率、当天到账。本周可以通话 15 分钟吗？";
    const linkedin = cap(fn + "，您好。我一直关注" + co + "与中国的贸易。NexaPay 帮助企业" + what + "并锁定汇率。希望与您建立联系。", 300);
    return { subject, email, whatsapp, linkedin };
  }
  const what = exp ? "get paid by Chinese buyers in USD or CNY" : "pay suppliers in China in CNY";
  const subject = exp ? co + " and China: get paid in USD or CNY with FX locked at shipment" : co + " and China: pay suppliers in CNY with FX locked";
  const email = "Hi " + fn + ",\n\n" + (hook ? "I saw the news: " + hook + ".\n\n" : "") + pitch + "\n\nAt NexaPay we help companies " + what + ": FX locked at quote time, same-day funds and every shipment's documents reconciled.\n\nWould a 20-minute call this week make sense? I can walk you through a simulation on a real " + co + " shipment.\n\nBest,\n[your name]\nNexaPay · [phone]";
  const whatsapp = "Hi " + fn + ", this is [your name] from NexaPay. " + (hook ? "I saw the news about " + co + ". " : "") + "We help companies " + what + ", with FX locked and same-day funds. Could we talk for 15 minutes this week?";
  const linkedin = cap("Hi " + fn + ", I follow " + co + " and its trade with China. At NexaPay we help companies " + what + " with FX locked. Shall we connect?", 300);
  return { subject, email, whatsapp, linkedin };
}
