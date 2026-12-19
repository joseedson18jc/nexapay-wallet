import React from "react";
import { Copy, ExternalLink, Languages, Loader2, Mail, Mic, MicOff, RotateCcw, Save, Search, Send, Sparkles, Square, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, getLang, store, clock, isoDay } from "@/lib/i18n";
import { setUI, toast } from "@/lib/store";
import { LANG_NAME, aiErr, aiFull, aiReady, callClaude, hasBuiltIn, mdLite, modelName, useAi } from "@/lib/claude";
import { runAgent, type Cite } from "@/lib/agent";
import { CONTEXT } from "@/lib/claudeUpdate";
import { copyText } from "@/lib/files";
import type { BetaToolUnion } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { Btn, Msg, Panel, SafeLink, SecHead, inputCls } from "./ui";

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const when = (t: number) => isoDay(t).split("-").reverse().join("/") + " " + clock(t);
const needAi = () => { toast(T("Conecte o Claude primeiro em Configurações de IA.", "Connect Claude first in AI settings.", "请先在“AI 设置”中连接 Claude。"), true); setUI({ dlg: "ai" }); };
type Named = { id: string; n: string; hq?: string; tl?: string };

// ========== Live intel: Claude with web search, answers kept in this browser ==========
interface Ans { id: string; label: string; q: string; at: number; text: string; cites: Cite[]; web: boolean; via: string; err?: string; live?: boolean }
const IKEY = "nxp-fx-intel-v1";
const loadA = (): Ans[] => { try { const a = JSON.parse(store.get(IKEY) || "[]"); return Array.isArray(a) ? a.filter((x) => !x.live) : []; } catch { return []; } };
const TOP = [
  { k: "brief", b: ["Resumo semanal", "Weekly brief", "每周简报"], s: ["O que mudou em 30 dias nos onze nomes", "What changed in 30 days across all eleven names", "十一家机构 30 天内的变化"], q: "What changed in the last 30 days for these FX and payment providers in Brazil and Latin America: Bitso Business, Conduit, OpenFX, dLocal, Ouribank, Ebury Bank, Vita Wallet, Banco BS2, Banco Genial, GOWD and OwlTing? One bullet per provider that had news; skip those with none.", w: 240, bl: "up to 8" },
  { k: "bcb", b: ["Regras do Banco Central", "Central Bank rules", "央行规则"], s: ["Câmbio com stablecoin, prestadoras de cripto, eFX", "Stablecoin FX, crypto providers, eFX", "稳定币外汇、加密服务商、eFX"], q: "What are the latest Central Bank of Brazil rules, deadlines and enforcement for stablecoin payments treated as FX, virtual-asset service providers (Resolutions BCB 519, 520 and 521) and eFX (Resolution BCB 561)? Include anything new in the last 60 days." },
  { k: "genial", b: ["Monitor do Banco Genial", "Banco Genial watch", "Banco Genial 动态"], s: ["Nova ação do Banco Central?", "Any new Central Bank action", "央行是否有新动作"], q: "Has the Central Bank of Brazil taken any new action on Banco Genial since August 2026, such as licence proceedings, intervention or new sanctions? Include the bank’s response and the status of its appeal." },
  { k: "usdt", b: ["USDT/BRL hoje", "USDT/BRL today", "今日 USDT/BRL"], s: ["Preço e spreads para empresas", "Price and business spreads", "价格与企业点差"], q: "What is the USDT/BRL price today and the typical spread or fee to convert BRL to USDT for businesses in Brazil? Name each source and the time of its figure." },
] as const;
const kind: Record<string, string> = { rails: "a stablecoin payments company", pay: "a payments company", bank: "a Brazilian bank" };
const provQ = (p: Named & { t?: string }) => `Find the latest news about ${p.n}${p.hq ? ` (${p.hq})` : ""}${p.t && kind[p.t] ? ", " + kind[p.t] : ""} that matters for choosing it as our FX or payout partner: Central Bank of Brazil authorisation, filings or sanctions; new products or APIs; prices or spreads; coverage of BRL and other LatAm currencies; funding, outages or leadership changes. Prefer the last 90 days.`;
const fmt = (w = 180, b = "3 to 5") => `Answer in ${LANG_NAME()} in at most ${w} words. Start with one bold headline line. Then ${b} bullets, each starting with the date of the fact (for example 12 Dec 2026). End with one line that starts with "What it means for us:" (translated). Use only facts you found and give the newest first; when nothing new turned up, say so plainly. No preamble, no tables.`;
const clean = (s: string) => s.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1").replace(/\[\d+(?:[,\s]*\d+)*\]/g, "");

export function LiveIntel({ all }: { all: (Named & { t?: string })[] }) {
  const ai = useAi();
  const [list, setList] = React.useState<Ans[]>(loadA);
  const [q, setQ] = React.useState("");
  const ctl = React.useRef<AbortController | null>(null);
  const busy = list.some((a) => a.live);
  const save = (l: Ans[]) => { setList(l); store.set(IKEY, JSON.stringify(l.filter((a) => !a.live).slice(0, 12))); };
  const ask = async (label: string, question: string, w?: number, bl?: string) => {
    if (!aiReady(ai)) return needAi();
    if (busy) return;
    const id = "ix" + Date.now();
    let cur: Ans = { id, label, q: question, at: Date.now(), text: "", cites: [], web: aiFull(), via: "", live: true };
    let l = [cur, ...list.filter((a) => a.q !== question)]; save(l);
    const upd = (p: Partial<Ans>) => { cur = { ...cur, ...p }; l = l.map((a) => (a.id === id ? cur : a)); setList(l); };
    ctl.current = new AbortController();
    try {
      const out = await runAgent({
        system: CONTEXT + "\n\nYou brief NexaPay's CEO and José Edson on FX and payment providers. Today is " + new Date().toISOString().slice(0, 10) + ". Search the web before answering. " + fmt(w, bl),
        messages: [{ role: "user", content: question }], tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 5 } as BetaToolUnion],
        effort: "medium", maxTokens: 4000, maxSteps: 5, run: { id: "fx-intel", mode: "suggest" }, signal: ctl.current.signal, interactive: true,
        offline: "Mark every fact from your own knowledge with its date and as to verify.",
        onEvent: (e) => { if (e.type === "text") upd({ text: cur.text + e.delta }); },
      });
      upd({ text: out.text, cites: out.cites, via: out.via, web: out.web && out.via !== "claude.ai", live: false });
    } catch (e) { const er = aiErr(e); upd({ live: false, err: er.code === "aborted" ? T("Cancelado.", "Cancelled.", "已取消。") : er.message }); }
    save(l.map((a) => (a.id === id ? { ...cur, live: false } : a)));
  };
  return (
    <>
      <SecHead className="mt-0" listen="fx-intel" title={T("Pergunte ao Claude: inteligência ao vivo", "Ask Claude for live intel", "向 Claude 获取实时情报")} note={T("O Claude busca na web no momento da pergunta e responde com fatos datados e links das fontes. As respostas ficam só neste navegador.", "Claude searches the web at the moment you ask and answers with dated facts and links to its sources. Answers are kept in this browser only.", "Claude 在提问时联网搜索，并给出带日期的事实和来源链接。回答仅保存在本浏览器。")} />
      <Msg tone={aiFull() ? "ok" : hasBuiltIn() ? "warn" : "info"} className="mb-4">
        {aiFull() ? T("Busca na web ligada · ", "Live web search on · ", "联网搜索已开启 · ") + modelName(ai.model)
          : hasBuiltIn() ? T("Aqui não há busca na web: as respostas vêm do conhecimento do próprio Claude, sem fontes ao vivo.", "No web search here: answers come from Claude’s own knowledge, without live sources.", "此处无法联网：回答来自 Claude 自身知识，没有实时来源。")
            : T("Conecte sua chave da API em Configurações de IA para usar a busca na web.", "Connect your API key in AI settings to use web search.", "在“AI 设置”中连接 API 密钥即可使用联网搜索。")}
      </Msg>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-4">
          <Panel><h3 className="mb-2.5 text-[14px] font-bold">{T("Briefings", "Briefings", "简报")}</h3>
            <div className="grid gap-2 sm:grid-cols-2">{TOP.map((t) => <button key={t.k} type="button" disabled={busy} onClick={() => void ask(TA(t.b), t.q, "w" in t ? t.w : undefined, "bl" in t ? t.bl : undefined)} className="rounded-xl border border-line2 bg-panel p-3 text-left transition hover:border-ink disabled:opacity-50"><b className="block text-[13.5px]">{TA(t.b)}</b><span className="text-[12px] text-ink3">{TA(t.s)}</span></button>)}</div></Panel>
          <Panel><h3 className="mb-2.5 text-[14px] font-bold">{T("Últimas sobre um provedor", "Latest on a provider", "服务商最新动态")}</h3>
            <div className="flex flex-wrap gap-1.5">{all.map((p) => <button key={p.id} type="button" disabled={busy} onClick={() => void ask(p.n, provQ(p))} className="rounded-full border border-line2 px-2.5 py-1 text-[12.5px] font-medium hover:border-ink disabled:opacity-50">{p.n}</button>)}</div></Panel>
          <Panel><h3 className="mb-2.5 text-[14px] font-bold">{T("Sua pergunta", "Your question", "您的问题")}</h3>
            <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) void ask(q.trim().slice(0, 80), q.trim()); }}>
              <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={3} maxLength={800} placeholder={T("Ex.: a Bitso já tem autorização do BCB como prestadora de ativos virtuais?", "E.g. has Bitso’s Brazilian entity been authorised by the BCB as a virtual asset provider?", "例如：Bitso 的巴西主体是否已获央行虚拟资产服务商授权？")} className={cn(inputCls, "h-auto py-2")} />
              <div className="mt-2 flex items-center justify-between gap-2"><span className="text-[11.5px] text-ink3">{T("Vai para a busca na web: envie só nomes públicos, nunca notas internas.", "Goes to web search: send only public names, never internal notes.", "会发送到网络搜索：只填公开名称，勿填内部信息。")}</span>
                {busy ? <Btn sm v="danger" type="button" onClick={() => ctl.current?.abort()}><Square className="h-3.5 w-3.5" />{T("Parar", "Stop", "停止")}</Btn> : <Btn sm v="brand" type="submit" disabled={!q.trim()}><Send className="h-3.5 w-3.5" />{T("Perguntar", "Ask", "提问")}</Btn>}</div>
            </form></Panel>
        </div>
        <div className="space-y-3" aria-live="polite">
          {!list.length && <Panel className="text-center text-[13.5px] text-ink3"><Search className="mx-auto mb-2 h-6 w-6" />{T("As respostas aparecem aqui, com data e fontes.", "Answers show up here, with dates and sources.", "回答将显示在这里，附日期和来源。")}</Panel>}
          {list.map((a) => (
            <Panel key={a.id} className="!p-4">
              <div className="flex items-baseline justify-between gap-2"><b className="text-[13.5px]">{a.label}</b><span className="flex-none text-[11.5px] text-ink3">{when(a.at)}{a.web ? " · web" : ""}{a.via ? " · " + (a.via === "claude.ai" ? "claude.ai" : modelName(a.via)) : ""}</span></div>
              {a.text ? <div className="mt-2 text-[13.5px] leading-relaxed text-ink2 [&_b]:text-ink" dangerouslySetInnerHTML={{ __html: mdLite(clean(a.text)) }} />
                : a.live ? <p className="mt-2 flex items-center gap-2 text-[13px] text-ink3"><Loader2 className="h-4 w-4 animate-spin" />{T("Buscando e lendo fontes…", "Searching and reading sources…", "正在搜索并阅读来源…")}</p> : null}
              {a.err && <Msg tone="bad" className="mt-2">{a.err}</Msg>}
              {a.cites.length > 0 && <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px]">{a.cites.slice(0, 8).map((c) => <SafeLink key={c.url} href={c.url} className="inline-flex items-center gap-0.5 text-info underline-offset-2 hover:underline"><ExternalLink className="h-3 w-3" />{(c.title ? c.title.slice(0, 50) + " · " : "") + host(c.url)}</SafeLink>)}</div>}
              {!a.live && <div className="mt-2.5 flex flex-wrap gap-1">
                <Btn sm v="ghost" onClick={() => copyText(clean(a.text) + (a.cites.length ? "\n\n" + a.cites.map((c) => c.url).join("\n") : ""), T("Copiado.", "Copied.", "已复制。"))}><Copy className="h-3.5 w-3.5" />{T("Copiar", "Copy", "复制")}</Btn>
                <Btn sm v="ghost" disabled={busy} onClick={() => void ask(a.label, a.q)}><RotateCcw className="h-3.5 w-3.5" />{T("Perguntar de novo", "Ask again", "重新提问")}</Btn>
                <Btn sm v="ghost" onClick={() => save(list.filter((x) => x.id !== a.id))}><Trash2 className="h-3.5 w-3.5" />{T("Remover", "Remove", "删除")}</Btn>
              </div>}
            </Panel>))}
        </div>
      </div>
    </>
  );
}

// ========== Ms. Wei Duan's feedback: typed or dictated, any language, kept in this browser ==========
interface Fb { id: string; at: number; name: string; a: [string, string, string]; tr?: string; trLang?: string }
const FKEY = "nxp-wei-fb-v1";
const QS: [string, string, string][] = [
  ["O que você acha dos dados reunidos neste relatório?", "What do you think of the data gathered in this report?", "您对这份报告中收集的数据有什么看法？"],
  ["O que deve ser melhorado?", "What should be improved?", "哪些地方需要改进？"],
  ["Quais devem ser os próximos passos?", "What should the next steps be?", "您认为下一步应该做什么？"],
];
type SR = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
const SRC = (): (new () => SR) | null => { const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }; return w.SpeechRecognition || w.webkitSpeechRecognition || null; };

export function WeiFeedback() {
  const ai = useAi();
  const [name, setName] = React.useState("Wei Duan");
  const [a, setA] = React.useState<[string, string, string]>(["", "", ""]);
  const [lang, setLang] = React.useState(getLang() === "pt" ? "pt-BR" : "zh-CN");
  const [rec, setRec] = React.useState(-1);
  const [list, setList] = React.useState<Fb[]>(() => { try { return JSON.parse(store.get(FKEY) || "[]"); } catch { return []; } });
  const [trBusy, setTrBusy] = React.useState("");
  const sr = React.useRef<SR | null>(null);
  const persist = (l: Fb[]) => { setList(l); store.set(FKEY, JSON.stringify(l.slice(0, 30))); };
  const zh = getLang() === "zh";
  const second = (q: [string, string, string]) => (zh ? q[1] : q[2]);
  const speak = (i: number) => {
    if (rec === i) { sr.current?.stop(); return; }
    sr.current?.stop();
    const C = SRC(); if (!C) { toast(T("Este navegador não tem ditado. Use o microfone do teclado.", "This browser has no dictation. Use your keyboard’s microphone.", "此浏览器不支持听写，请使用键盘自带的麦克风。"), true); return; }
    const r = new C(); r.lang = lang; r.continuous = true; r.interimResults = false;
    r.onresult = (e) => { let s = ""; for (let k = e.resultIndex; k < e.results.length; k++) if (e.results[k].isFinal) s += e.results[k][0].transcript; if (s) setA((x) => x.map((v, j) => (j === i ? (v ? v + (lang.startsWith("zh") ? "" : " ") : "") + s.trim() : v)) as [string, string, string]); };
    r.onend = () => setRec(-1);
    r.onerror = (e) => { setRec(-1); if (e.error === "not-allowed" || e.error === "service-not-allowed") toast(T("O microfone foi bloqueado. Permita o microfone para este site ou use o do teclado.", "The microphone was blocked. Allow it for this site or use your keyboard’s microphone.", "麦克风被阻止。请允许本网站使用麦克风，或使用键盘自带的麦克风。"), true); };
    sr.current = r; setRec(i); try { r.start(); } catch { setRec(-1); }
  };
  React.useEffect(() => () => sr.current?.stop(), []);
  const asText = (f: Fb) => QS.map((q, i) => q[1] + " / " + q[2] + "\n" + (f.a[i] || "—")).join("\n\n") + (f.tr ? "\n\n— Translation —\n" + f.tr : "");
  const submit = () => {
    if (!a.some((x) => x.trim())) { toast(T("Escreva ou dite ao menos uma resposta.", "Type or dictate at least one answer.", "请至少输入或口述一个回答。"), true); return; }
    persist([{ id: "fb" + Date.now(), at: Date.now(), name: name.trim() || "Wei Duan", a: a.map((x) => x.trim()) as [string, string, string] }, ...list]);
    setA(["", "", ""]); toast(T("Respostas salvas neste navegador. Use E-mail ou Copiar para enviá-las ao José Edson.", "Answers saved in this browser. Use Email or Copy to send them to José Edson.", "回答已保存在本浏览器。请用“邮件”或“复制”发送给 José Edson。"));
  };
  const translate = async (f: Fb) => {
    if (!aiReady(ai)) return needAi();
    setTrBusy(f.id);
    try {
      const out = await callClaude("Translate these answers to NexaPay's FX report into " + LANG_NAME() + ". Keep the three numbered parts, names and figures. Return only the translation.", [{ role: "user", content: f.a.map((x, i) => (i + 1) + ". " + (x || "—")).join("\n\n") }], 2000, "low");
      persist(list.map((x) => (x.id === f.id ? { ...x, tr: out, trLang: getLang() } : x)));
    } catch (e) { toast(aiErr(e).message, true); }
    setTrBusy("");
  };
  return (
    <>
      <SecHead className="mt-0" listen="fx-feedback" title={T("Sra. Wei Duan, sua opinião sobre este relatório", "Ms. Wei Duan, your opinion on this report", "Wei Duan 女士，请留下您对这份报告的意见")} note={<>{T("Responda em qualquer idioma, inclusive chinês, digitando ou falando.", "Answer in any language, Chinese included, by typing or by speaking.", "可以用任何语言回答，包括中文；可以打字，也可以语音输入。")}{!zh && <span className="block" lang="zh-CN">可以用任何语言回答，包括中文；可以打字，也可以语音输入。</span>}</>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel>
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-[13px] font-medium text-ink2">{T("Seu nome", "Your name", "您的姓名")}<input value={name} onChange={(e) => setName(e.target.value)} className={cn(inputCls, "w-48")} /></label>
            <label className="flex flex-col gap-1 text-[13px] font-medium text-ink2">{T("Idioma do ditado", "Dictation language", "语音输入语言")}<select value={lang} onChange={(e) => setLang(e.target.value)} className={cn(inputCls, "w-40")}><option value="zh-CN">中文（普通话）</option><option value="en-US">English</option><option value="pt-BR">Português</option></select></label>
          </div>
          {QS.map((q, i) => (
            <div key={i} className="mb-4">
              <div className="mb-1.5 flex items-end justify-between gap-2"><label htmlFor={"fb" + i} className="text-[14px] font-semibold leading-snug">{i + 1}. {T(...q)}<span className="block text-[12.5px] font-normal text-ink3" lang={zh ? "en" : "zh-CN"}>{second(q)}</span></label>
                <Btn sm v={rec === i ? "danger" : "outline"} onClick={() => speak(i)} aria-pressed={rec === i}>{rec === i ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}{rec === i ? T("Parar · 停止", "Stop · 停止", "停止") : T("Falar · 语音", "Speak · 语音", "语音")}</Btn></div>
              <textarea id={"fb" + i} rows={4} value={a[i]} onChange={(e) => setA(a.map((v, j) => (j === i ? e.target.value : v)) as [string, string, string])} className={cn(inputCls, "h-auto py-2", rec === i && "border-hot-fill")} />
            </div>))}
          <div className="flex flex-wrap gap-2"><Btn v="brand" onClick={submit}><Save className="h-4 w-4" />{T("Salvar respostas · 保存", "Save answers · 保存", "保存回答")}</Btn></div>
          <p className="mt-3 text-[12px] text-ink3">{T("No celular, toque no microfone do teclado para falar em chinês. Se as palavras saírem no idioma errado, troque o idioma do ditado acima.", "On a phone, tap the microphone on your keyboard to speak in Chinese. If the words come out in the wrong language, change the dictation language above.", "在手机上，点击键盘上的麦克风即可用中文语音输入。如识别语言不对，请在上方切换语音输入语言。")}</p>
        </Panel>
        <div>
          <h3 className="mb-2 text-[15px] font-bold">{T("Respostas salvas neste navegador", "Answers saved in this browser", "本浏览器中保存的回答")}</h3>
          <p className="mb-3 text-[12.5px] text-ink3">{T("Este site não tem servidor: as respostas não saem do navegador até você usar E-mail ou Copiar.", "This site has no server: answers stay in this browser until you use Email or Copy.", "本网站没有服务器：在您使用“邮件”或“复制”之前，回答只保存在本浏览器。")}</p>
          {!list.length && <Panel className="text-center text-[13px] text-ink3">—</Panel>}
          <div className="space-y-3">{list.map((f) => (
            <Panel key={f.id} className="!p-4">
              <div className="flex items-baseline justify-between"><b className="text-[13.5px]">{f.name}</b><span className="text-[11.5px] text-ink3">{when(f.at)}</span></div>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13px] text-ink2">{f.a.map((x, i) => <li key={i}><span className="text-ink3">{T(...QS[i])}</span><span className="block whitespace-pre-wrap text-ink">{x || "—"}</span></li>)}</ol>
              {f.tr && <div className="mt-2 rounded-lg bg-sunk p-2.5 text-[12.5px]"><b className="flex items-center gap-1"><Sparkles className="h-3.5 w-3.5 text-s7" />{T("Tradução do Claude", "Claude’s translation", "Claude 译文")}</b><p className="mt-1 whitespace-pre-wrap text-ink2">{f.tr}</p></div>}
              <div className="mt-2.5 flex flex-wrap gap-1">
                <Btn sm v="ghost" disabled={trBusy === f.id} onClick={() => void translate(f)}>{trBusy === f.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}{T("Traduzir", "Translate", "翻译")}</Btn>
                <Btn sm v="ghost" onClick={() => copyText(asText(f), T("Copiado.", "Copied.", "已复制。"))}><Copy className="h-3.5 w-3.5" />{T("Copiar", "Copy", "复制")}</Btn>
                <a className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink2 hover:bg-sunk hover:text-ink" href={"mailto:?subject=" + encodeURIComponent("NexaPay FX report · feedback from " + f.name) + "&body=" + encodeURIComponent(asText(f).slice(0, 1800))}><Mail className="h-3.5 w-3.5" />{T("E-mail", "Email", "邮件")}</a>
                <Btn sm v="ghost" onClick={() => persist(list.filter((x) => x.id !== f.id))}><Trash2 className="h-3.5 w-3.5" />{T("Apagar", "Delete", "删除")}</Btn>
              </div>
            </Panel>))}</div>
        </div>
      </div>
    </>
  );
}
