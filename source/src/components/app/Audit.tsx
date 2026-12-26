import React from "react";
import { Activity, Bot, Copy, CornerDownLeft, Download, ExternalLink, FileText, History, LogIn, LogOut, MousePointerClick, PanelTop, Pencil, Printer, RefreshCw, Search, ShieldAlert, Upload, Wallet, X } from "lucide-react";
import { T, TA, ago, clock, clockS, isoDay, loc } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { csv, deliver } from "@/lib/files";
import { SUBNAV, parseHash } from "@/lib/store";
import { MODS } from "@/lib/data";
import { nx } from "@/lib/locked";
import { NAV } from "./nav";

/** The audit trail (admins only, on the closed site): who is online, when and how often each person signed in,
 *  and everything they did. Data: cloudflare/audit.js; what is recorded: lib/audit.ts. */

type Person = { uid: string; name: string; full: string; admin: boolean; removed: boolean; state: "on" | "away" | "off"; visits: number; logins: number; last: number; seen: number; active: number; place: string; device: string; events: number; fails: number };
type Row = { id: number; t: number; uid: string; sid: number; kind: string; page: string; label: string; detail: string };

type Visit = { id: number; pw: number; t0: number; seen: number; active: number; place: string; ip: string; device: string };

async function get<X>(path: string): Promise<X> {
  const r = await fetch("api/audit/" + path, { headers: { Authorization: "Bearer " + nx()!.audit }, cache: "no-store" });
  if (!r.ok) throw new Error(String(r.status));
  return r.json() as Promise<X>;
}

const KIND: Record<string, [React.ComponentType<{ className?: string }>, () => string]> = {
  login: [LogIn, () => T("Entrou com a senha", "Signed in", "登录")],
  open: [LogIn, () => T("Voltou (já conectado)", "Came back (still signed in)", "返回（保持登录）")],
  logout: [LogOut, () => T("Saiu", "Signed out", "退出")],
  fail: [ShieldAlert, () => T("Tentativa com senha errada", "Wrong password attempt", "密码错误的尝试")],
  page: [PanelTop, () => T("Abriu a tela", "Opened page", "打开页面")],
  click: [MousePointerClick, () => T("Clicou", "Clicked", "点击")],
  field: [Pencil, () => T("Preencheu", "Filled in", "填写")],
  submit: [CornerDownLeft, () => T("Enviou formulário", "Submitted form", "提交表单")],
  download: [Download, () => T("Baixou", "Downloaded", "下载")],
  copy: [Copy, () => T("Copiou", "Copied", "复制")],
  print: [Printer, () => T("Imprimiu", "Printed", "打印")],
  file: [Upload, () => T("Escolheu arquivo", "Picked a file", "选择文件")],
  link: [ExternalLink, () => T("Abriu link externo", "Opened external link", "打开外部链接")],
  action: [Activity, () => T("Ação no painel", "Console action", "控制台操作")],
  payment: [Wallet, () => T("Pagamento (demonstração)", "Payment (demo)", "付款（演示）")],
  ai: [Bot, () => T("Perguntou à IA", "Asked the AI", "询问 AI")],
};
const GROUPS: [string, string, () => string][] = [
  ["", "", () => T("Tudo", "Everything", "全部")],
  ["in", "login,open,logout,fail", () => T("Entradas e saídas", "Sign-ins", "登录与退出")],
  ["page", "page,link", () => T("Telas", "Pages", "页面")],
  ["click", "click", () => T("Cliques", "Clicks", "点击")],
  ["field", "field,submit,file,ai", () => T("Preenchimentos", "Text entered", "填写内容")],
  ["down", "download,copy,print", () => T("Downloads e cópias", "Downloads and copies", "下载与复制")],
  ["pay", "payment,action", () => T("Pagamentos e ações", "Payments and actions", "付款与操作")],
];
const RANGES: [string, () => string][] = [
  ["1", () => T("Hoje", "Today", "今天")], ["7", () => T("7 dias", "7 days", "7 天")], ["30", () => T("30 dias", "30 days", "30 天")], ["", () => T("Desde o início", "All time", "全部时间")],
];
const fromOf = (r: string) => { if (!r) return 0; const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() - (Number(r) - 1) * 864e5; };

/** "console-kyb › frame" → "Console · KYB › frame", in the reader's language. */
function pageName(p: string) {
  const [h, ...frame] = p.split(" › "), r = h ? parseHash(h) : null;
  if (!r) return p;
  const page = NAV.find((n) => n.page === r.page), sub = r.mod ? MODS.find(([k]) => k === r.mod)?.[1] : r.tab ? SUBNAV[r.page]?.find(([k]) => k === r.tab)?.[1] : null;
  return [[page && TA(page.l), sub && TA(sub)].filter(Boolean).join(" · "), ...frame].join(" › ");
}
const pad = (n: number) => String(n).padStart(2, "0");
const dur = (ms: number) => { const m = Math.round(ms / 6e4); return m < 1 ? T("menos de 1 min", "under 1 min", "不足 1 分钟") : m < 60 ? T(m + " min", m + " min", m + " 分钟") : T(Math.floor(m / 60) + " h " + pad(m % 60), Math.floor(m / 60) + " h " + pad(m % 60), Math.floor(m / 60) + " 小时 " + (m % 60) + " 分"); };
const who = (p?: Person) => p?.full || p?.name || T("Login ainda sem nome", "Login not named yet", "尚未命名的登录");
const what = (r: Row) => (r.kind === "page" ? pageName(r.page) : ["login", "fail", "open", "logout"].includes(r.kind) ? "" : r.label);
const note = (r: Row) => (["login", "fail", "open"].includes(r.kind) ? [r.label, r.detail].filter(Boolean).join(" · ") : r.kind === "click" && r.detail === pageName(r.page) ? "" : r.detail);

function State({ p }: { p: Person }) {
  const on = p.state === "on", away = p.state === "away";
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
      <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-full", on ? "bg-ok-fill" : away ? "bg-warn-fill" : "border-2 border-line2")} />
      <span className={on ? "text-ok" : away ? "text-warn" : "text-ink3"}>
        {on ? T("Online agora", "Online now", "当前在线") : away ? T("Aberto em segundo plano", "Open in the background", "在后台打开") : p.visits ? T("Offline", "Offline", "离线") : T("Nunca entrou", "Never signed in", "从未登录")}</span>
    </span>
  );
}

const ctl = "h-10 rounded-lg border border-line2 bg-panel px-3 text-[14px] text-ink outline-none focus:border-ink";

export default function Audit({ onClose }: { onClose: () => void }) {
  const [people, setPeople] = React.useState<Person[] | null>(null);
  const [rows, setRows] = React.useState<Row[] | null>(null);
  const [ins, setIns] = React.useState<Visit[]>([]), [allIns, setAllIns] = React.useState(false);
  const [next, setNext] = React.useState<string | null>(null);
  const [uid, setUid] = React.useState(""), [group, setGroup] = React.useState(""), [range, setRange] = React.useState("7");
  const [text, setText] = React.useState(""), [q, setQ] = React.useState("");
  const [err, setErr] = React.useState(false), [busy, setBusy] = React.useState(false), [more, setMore] = React.useState(false);
  const box = React.useRef<HTMLDivElement>(null), trail = React.useRef<HTMLElement>(null), extra = React.useRef(false);

  React.useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    box.current?.focus();
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = prev; };
  }, [onClose]);
  React.useEffect(() => { const t = setTimeout(() => setQ(text.trim()), 350); return () => clearTimeout(t); }, [text]);

  const query = React.useCallback((o: Record<string, string>) => {
    const p = new URLSearchParams();
    const all: Record<string, string> = { uid, kind: GROUPS.find((g) => g[0] === group)![1], from: String(fromOf(range) || ""), q, ...o };
    for (const k in all) if (all[k]) p.set(k, all[k]);
    return "log?" + p;
  }, [uid, group, range, q]);

  // Both lists refresh by themselves. Once older rows were loaded the trail stays put, so it doesn't jump while someone reads.
  React.useEffect(() => {
    let live = true;
    const load = async (first: boolean) => {
      try {
        const [a, b] = await Promise.all([get<{ people: Person[] }>("people"), first || !extra.current ? get<{ rows: Row[]; next: string | null }>(query({})) : null]);
        if (!live) return;
        setPeople(a.people); setErr(false);
        if (b && (first || !extra.current)) { setRows(b.rows); setNext(b.next); }
      } catch { if (live) setErr(true); }
    };
    extra.current = false; setRows(null);
    void load(true);
    const t = setInterval(() => { if (document.visibilityState === "visible") void load(false); }, 15e3);
    return () => { live = false; clearInterval(t); };
  }, [query]);

  const count = people?.find((p) => p.uid === uid)?.visits;
  React.useEffect(() => { setIns([]); setAllIns(false); }, [uid]);
  React.useEffect(() => {
    if (!uid || !people) return;
    let live = true;
    get<{ visits: Visit[] }>("visits?uid=" + uid).then((r) => { if (live) setIns(r.visits); }, () => { if (live) setErr(true); });
    return () => { live = false; };
  }, [uid, count, people]);

  async function older() {
    if (!next) return;
    setMore(true);
    const asked = query;
    try { const b = await get<{ rows: Row[]; next: string | null }>(asked({ before: next })); extra.current = true; setRows((r) => [...(r || []), ...b.rows]); setNext(b.next); }
    catch { setErr(true); } finally { setMore(false); }
  }
  async function exportCsv() {
    setBusy(true);
    try {
      const all: Row[] = [];
      for (let before = ""; ;) { const b = await get<{ rows: Row[]; next: string | null }>(query({ limit: "1000", before })); all.push(...b.rows); if (!b.next) break; before = b.next; }
      const P = new Map((people || []).map((p) => [p.uid, p]));
      await deliver("nexapay-auditoria-" + isoDay(Date.now()) + ".csv", csv([
        [T("data e hora", "date and time", "日期时间"), T("pessoa", "person", "人员"), T("login", "login", "登录名"), T("o que fez", "what", "操作"), T("onde clicou ou campo", "item", "项目"), T("valor ou detalhe", "detail", "详情"), T("tela", "page", "页面")],
        ...all.map((r) => [isoDay(r.t) + " " + clockS(r.t), who(P.get(r.uid)), P.get(r.uid)?.name || r.uid, (KIND[r.kind]?.[1] || (() => r.kind))(), what(r), note(r), pageName(r.page)]),
      ]), "text/csv;charset=utf-8");
    } catch { setErr(true); } finally { setBusy(false); }
  }

  const P = new Map((people || []).map((p) => [p.uid, p]));
  const order = { on: 0, away: 1, off: 2 };
  const list = [...(people || [])].sort((a, b) => order[a.state] - order[b.state] || b.seen - a.seen || who(a).localeCompare(who(b)));
  const online = list.filter((p) => p.state !== "off").length;
  const pick = (id: string) => { setUid(uid === id ? "" : id); trail.current?.scrollIntoView({ block: "start" }); };
  let day = "";

  return (
    <div className="fixed inset-0 z-[300] flex bg-[#111110]/70 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-labelledby="aud-h" data-quiet="">
      <div ref={box} tabIndex={-1} className="mx-auto flex h-full w-full max-w-[1120px] flex-col overflow-hidden bg-bg outline-none sm:rounded-2xl sm:border sm:border-line sm:shadow-pop">
        <div className="flex flex-none items-center gap-3 border-b border-line px-4 py-3 sm:px-6">
          <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-[#111110] text-[#ffc414]"><History className="h-[18px] w-[18px]" /></span>
          <div className="min-w-0 flex-1">
            <h2 id="aud-h" className="font-display text-[20px] font-bold leading-tight">{T("Trilha de auditoria", "Audit trail", "审计记录")}</h2>
            <p className="truncate text-[12.5px] text-ink3" role="status">{people ? online + " " + T("online · atualiza a cada 15 s", "online · refreshes every 15 s", "人在线 · 每 15 秒刷新") : T("Carregando…", "Loading…", "正在加载…")}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={T("Fechar", "Close", "关闭")} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-sunk"><X className="h-5 w-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-5 sm:px-6">
          {err && <p role="alert" className="mb-4 flex items-center gap-2 rounded-lg bg-hot-soft px-3 py-2.5 text-[14px] font-medium text-hot"><RefreshCw className="h-4 w-4" />{T("Não deu para atualizar agora. Tentando de novo em 15 segundos.", "Couldn't refresh just now. Trying again in 15 seconds.", "暂时无法刷新，15 秒后重试。")}</p>}

          <h3 className="font-display text-[18px] font-bold">{T("Pessoas", "People", "人员")}</h3>
          <ul className="mt-2 divide-y divide-line border-y border-line" data-audit="people">
            {list.map((p) => (
              <li key={p.uid}>
                <button type="button" onClick={() => pick(p.uid)} title={T("Ver o que fez: ", "See what they did: ", "查看操作记录：") + who(p)} aria-pressed={uid === p.uid}
                  className={cn("grid w-full grid-cols-2 gap-x-4 gap-y-2 px-2 py-3 text-left transition hover:bg-sunk md:grid-cols-[minmax(0,1.5fr)_minmax(0,1.1fr)_minmax(0,.9fr)_minmax(0,1.2fr)_minmax(0,.8fr)]", uid === p.uid && "bg-brand-soft hover:bg-brand-soft")}>
                  <span className="col-span-2 md:col-span-1">
                    <span className="block truncate text-[15px] font-semibold">{who(p)}</span>
                    <span className="block truncate text-[12.5px] text-ink3">{[p.name, p.admin && T("administrador", "admin", "管理员"), p.removed && T("acesso removido", "access removed", "已移除访问")].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span>
                    <State p={p} />
                    {p.visits > 0 && <span className="block text-[12.5px] text-ink3">{p.state === "off" ? (Date.now() - p.seen < 6e4 ? T("visto agora há pouco", "seen just now", "刚刚在线") : T("visto ", "last seen ", "最后在线：") + date(p.seen) + T(" (há ", " (", "（") + ago(p.seen) + T(")", " ago)", "前）")) : [p.device, p.place].filter(Boolean).join(" · ")}</span>}
                  </span>
                  {p.visits > 0 ? <>
                    <Cell l={T("Última entrada", "Last came in", "上次进入")} v={date(p.last)} />
                    <Cell l={T("Entradas", "Times in", "进入次数")} v={p.visits + T(" (" + p.logins + " com senha)", " (" + p.logins + " with password)", "（" + p.logins + " 次输入密码）")} bad={p.fails > 0 ? p.fails + " " + T("tentativa(s) com senha errada", "wrong password attempt(s)", "次密码错误") : ""} />
                    <Cell l={T("Tempo de uso", "Time in use", "使用时长")} v={dur(p.active)} />
                  </> : p.fails > 0 && <Cell l={T("Tentativas", "Attempts", "尝试")} v={p.fails + " " + T("com senha errada", "wrong password", "次密码错误")} />}
                </button>
              </li>
            ))}
          </ul>

          <section ref={trail} className="scroll-mt-2 pt-7" aria-labelledby="aud-log">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="aud-log" className="font-display text-[18px] font-bold">{uid ? T("O que fez: ", "What they did: ", "操作记录：") + who(P.get(uid)) : T("O que cada um fez", "What everyone did", "所有人的操作")}
                {uid && <button type="button" onClick={() => setUid("")} className="ml-3 font-sans text-[13px] font-medium text-ink2 underline">{T("ver todos", "show everyone", "查看所有人")}</button>}</h3>
              <button type="button" onClick={exportCsv} disabled={busy || !rows?.length} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line2 bg-panel px-3.5 text-[13.5px] font-semibold hover:border-ink disabled:opacity-40"><Download className="h-4 w-4" />{busy ? T("Preparando…", "Preparing…", "正在准备…") : T("Baixar em CSV", "Download CSV", "下载 CSV")}</button>
            </div>
            {uid && ins.length > 0 && (
              <div className="mb-6 mt-3">
                <h4 className="text-[14px] font-semibold">{T("Cada vez que entrou", "Every time they came in", "每次进入")} <span className="font-normal text-ink3">({count ?? ins.length})</span></h4>
                <ol className="mt-1.5 divide-y divide-line border-y border-line" data-audit="visits">
                  {(allIns ? ins : ins.slice(0, 5)).map((s) => (
                    <li key={s.id} className="grid gap-x-4 py-2 text-[13.5px] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1.4fr)]">
                      <b className="font-semibold tabular-nums">{date(s.t0)} <span className="font-normal text-ink3">{s.pw ? T("com senha", "with password", "输入密码") : T("já conectado", "still signed in", "保持登录")}</span></b>
                      <span className="text-ink2">{T("online até ", "online until ", "在线至 ")}<span className="tabular-nums">{isoDay(s.seen) === isoDay(s.t0) ? clock(s.seen) : date(s.seen)}</span> · {T("em uso ", "in use ", "使用 ")}{dur(s.active)}</span>
                      <span className="text-ink3 sm:text-right">{[s.device, s.place, s.ip].filter(Boolean).join(" · ")}</span>
                    </li>
                  ))}
                </ol>
                {!allIns && ins.length > 5 && <button type="button" onClick={() => setAllIns(true)} className="mt-2 text-[13px] font-medium text-ink2 underline">{T("Ver todas as entradas", "Show every time", "查看全部")}</button>}
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label={T("Tipo", "Type", "类型")} className={cn(ctl, "flex-1 sm:flex-none")}>{GROUPS.map(([k, , l]) => <option key={k} value={k}>{l()}</option>)}</select>
              <select value={range} onChange={(e) => setRange(e.target.value)} aria-label={T("Período", "Period", "时间段")} className={cn(ctl, "flex-1 sm:flex-none")}>{RANGES.map(([k, l]) => <option key={k} value={k}>{l()}</option>)}</select>
              <span className="relative min-w-0 flex-1 basis-full sm:basis-[220px]"><Search aria-hidden className="absolute left-3 top-3 h-4 w-4 text-ink3" />
                <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={T("Buscar no que foi clicado ou escrito", "Search what was clicked or typed", "搜索点击或填写的内容")} aria-label={T("Buscar", "Search", "搜索")} className={cn(ctl, "w-full pl-9")} /></span>
            </div>
            {rows && !rows.length && <p className="py-10 text-center text-[14px] text-ink3">{T("Nada registrado com esses filtros.", "Nothing recorded with these filters.", "没有符合筛选条件的记录。")}</p>}
            {!rows && !err && <p className="py-10 text-center text-[14px] text-ink3">{T("Carregando…", "Loading…", "正在加载…")}</p>}
            <ol className="mt-2" data-audit="log">
              {(rows || []).map((r) => {
                const [I, name] = KIND[r.kind] || [FileText, () => r.kind], d = isoDay(r.t), head = d !== day; day = d;
                const w = what(r), sub = note(r), bad = r.kind === "fail";
                return (
                  <React.Fragment key={r.id}>
                    {head && <li className="sticky top-[-20px] z-10 border-b border-line bg-bg pb-1.5 pt-4 text-[13px] font-semibold text-ink2">{dayFull(r.t)}</li>}
                    <li className="grid grid-cols-[42px_18px_minmax(0,1fr)] items-start gap-x-2.5 border-b border-line py-2.5 text-[14px] md:grid-cols-[62px_18px_minmax(0,1fr)_minmax(0,230px)]">
                      <time dateTime={new Date(r.t).toISOString()} className="pt-px text-[12.5px] tabular-nums text-ink3"><span className="md:hidden">{clock(r.t)}</span><span className="hidden md:inline">{clockS(r.t)}</span></time>
                      <I className={cn("mt-[3px] h-4 w-4", bad ? "text-hot" : r.kind === "payment" || r.kind === "download" ? "text-ink" : "text-ink3")} />
                      <div className="[overflow-wrap:anywhere]">
                        {!uid && !bad && <b className="font-semibold">{who(P.get(r.uid))} </b>}
                        <span className={bad ? "font-semibold text-hot" : "text-ink2"}>{uid || bad ? name() : lower(name())}</span>{!uid && bad && <> {T("no login de", "on the login of", "登录名：")} <b className="font-semibold">{who(P.get(r.uid))}</b></>}{w && <>{": "}<span className="font-medium">{w}</span></>}
                        {sub && (r.kind === "field" || r.kind === "ai" ? <p className="mt-1 whitespace-pre-wrap rounded-md bg-sunk px-2.5 py-1.5 text-[13.5px]">{sub}</p> : <p className="text-[12.5px] text-ink3">{sub}</p>)}
                        {r.kind !== "page" && r.page && <p className="text-[12.5px] text-ink3 md:hidden">{pageName(r.page)}</p>}
                      </div>
                      <span className="hidden truncate pt-px text-right text-[12.5px] text-ink3 md:block" title={pageName(r.page)}>{r.kind === "page" ? "" : pageName(r.page)}</span>
                    </li>
                  </React.Fragment>
                );
              })}
            </ol>
            {next && <button type="button" onClick={older} disabled={more} className="mt-4 h-11 w-full rounded-lg border border-line2 text-[14px] font-semibold hover:border-ink disabled:opacity-40">{more ? T("Carregando…", "Loading…", "正在加载…") : T("Mostrar mais antigos", "Show older", "显示更早的记录")}</button>}
          </section>
          <p className="mt-6 max-w-[80ch] text-[12.5px] leading-relaxed text-ink3">{T("O que é digitado em campos de senha e chave aparece como •••. Senha errada mostra que alguém tentou aquele login, não quem foi. Os pagamentos do app são simulados. Os horários seguem o fuso deste aparelho; o registro começa quando esta função foi publicada.", "What is typed in password and key fields shows as •••. A wrong password means someone tried that login, not who it was. Payments in the app are simulated. Times use this device's time zone; the trail starts when this feature was published.", "在密码和密钥栏中输入的内容显示为 •••。密码错误只表示有人尝试过该登录名，并不说明是谁。应用内的付款均为模拟。时间按本设备时区显示；记录从此功能发布时开始。")}</p>
        </div>
      </div>
    </div>
  );
}
const dayFull = (t: number) => new Intl.DateTimeFormat(loc(), { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(new Date(t));
/** "hoje 11:25", or the day in the reader's own order. */
function date(t: number) {
  const day = isoDay(t) === isoDay(Date.now()) ? T("hoje", "today", "今天") : new Intl.DateTimeFormat(loc(), { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(t));
  return day + " " + clock(t);
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const Cell = ({ l, v, bad }: { l: string; v: string; bad?: string }) => (
  <span><span className="block text-[12.5px] text-ink3">{l}</span><span className="block text-[13.5px] font-medium tabular-nums">{v}</span>{bad && <span className="block text-[12.5px] font-medium text-hot">{bad}</span>}</span>
);
