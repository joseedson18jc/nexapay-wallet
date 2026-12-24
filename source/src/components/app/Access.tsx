import React from "react";
import { Check, Copy, ExternalLink, KeyRound, Mail, RefreshCw, Trash2, UserPlus, X } from "lucide-react";
import { T, getLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { copyText } from "@/lib/files";
import { toast } from "@/lib/store";
import { nx } from "@/lib/locked";
import {
  addPerson, forgetToken, ghApply, ghRead, GhError, loadGh, loadToken, mailLinks, normPass, normUser, readPeople, removePerson,
  resetPassword, saveGh, saveToken, suggestLogin, tokenPage, unlockAdmin, validLogin, welcomeEmail,
  type Admin, type Gh, type GhErr, type Keyring, type Lang, type Person,
} from "@/lib/access";

/** The access manager (admins only, on the closed site): add people, give new passwords, remove access,
 *  and send each person the welcome e-mail from your own mailbox. Changes are saved to GitHub with a token. */

const LANGS: [Lang, string][] = [["pt", "Português"], ["en", "English"], ["zh", "中文"]];
const input = "h-11 w-full rounded-lg border border-line2 bg-bg px-3 text-[16px] text-ink outline-none focus:border-ink";
const btn = "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-[14px] font-semibold transition disabled:opacity-40";
const primary = btn + " bg-ink text-bg hover:opacity-90";
const ghost = btn + " border border-line2 bg-panel text-ink hover:border-ink";
const day = (iso: string) => { try { return new Date(iso).toLocaleDateString(getLang() === "pt" ? "pt-BR" : getLang() === "zh" ? "zh-CN" : "en-GB"); } catch { return iso.slice(0, 10); } };

function ghMsg(k: GhErr | "missing") {
  return {
    token: T("O GitHub recusou o token (vencido ou errado). Crie um novo e cole abaixo.", "GitHub refused the token (expired or wrong). Make a new one and paste it below.", "GitHub 拒绝了该令牌（已过期或有误）。请新建一个并粘贴到下方。"),
    perm: T("O token não pode gravar no repositório. Dê a ele “Contents: Read and write” no nexapay-wallet.", "The token can't write to the repository. Give it “Contents: Read and write” on nexapay-wallet.", "该令牌无法写入仓库。请为 nexapay-wallet 授予 “Contents: Read and write” 权限。"),
    notfound: T("O GitHub não achou o arquivo de acessos. Confira o repositório e o branch em Avançado.", "GitHub couldn't find the access file. Check the repository and branch under Advanced.", "GitHub 找不到访问文件。请在“高级”中检查仓库和分支。"),
    conflict: T("Outra mudança foi salva ao mesmo tempo. Tente de novo.", "Another change was saved at the same time. Try again.", "同时保存了另一项更改。请重试。"),
    net: T("Sem conexão com o GitHub. Verifique a internet.", "Can't reach GitHub. Check your connection.", "无法连接 GitHub。请检查网络。"),
    other: T("O GitHub não aceitou a mudança agora. Tente de novo em instantes.", "GitHub didn't accept the change just now. Try again in a moment.", "GitHub 暂未接受此更改。请稍后重试。"),
    missing: T("Conecte o GitHub primeiro (abaixo).", "Connect GitHub first (below).", "请先连接 GitHub（见下方）。"),
  }[k];
}

type Result = { person: Person; password: string; kind: "new" | "reset" };

export default function Access({ onClose }: { onClose: () => void }) {
  const n = nx()!;
  const [admin, setAdmin] = React.useState<Admin | null>(null);
  const [people, setPeople] = React.useState<Person[]>([]);
  const [pass, setPass] = React.useState("");
  const [busy, setBusy] = React.useState("");
  const [err, setErr] = React.useState("");
  const [token, setToken] = React.useState("");
  const [gh, setGh] = React.useState<Gh>(loadGh());
  const [ghState, setGhState] = React.useState<"none" | "checking" | "ok" | GhErr>("none");
  const [result, setResult] = React.useState<Result | null>(null);
  const [ask, setAsk] = React.useState<{ kind: "reset" | "remove"; p: Person } | null>(null);
  const box = React.useRef<HTMLDivElement>(null);
  const resRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); };
    document.addEventListener("keydown", esc);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    box.current?.querySelector<HTMLElement>("input,button")?.focus();
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = prev; };
  }, [busy, onClose]);
  React.useEffect(() => { if (result) resRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [result]);

  const me = admin ? people.find((p) => p.n === normUser(n.user)) : undefined;
  const fromName = me?.d || (n.user ? n.user.charAt(0).toUpperCase() + n.user.slice(1) : "José");

  async function checkGh(a: Admin, t: string, g: Gh) {
    if (!t) { setGhState("none"); return; }
    setGhState("checking");
    try { const r = await ghRead(t, g); setPeople(await readPeople(r.ring, a)); setGhState("ok"); }
    catch (e) { setGhState(e instanceof GhError ? e.kind : "other"); }
  }

  async function unlock(ev: React.FormEvent) {
    ev.preventDefault();
    if (!normPass(pass)) return;
    setBusy("unlock"); setErr("");
    try {
      const r = await n.keyring();
      const a = await unlockAdmin(r, n.user, pass);
      if (!a) { setErr(T("Senha incorreta.", "Wrong password.", "密码不正确。")); return; }
      setPeople(await readPeople(r, a)); setAdmin(a); setPass("");
      const t = await loadToken(a); setToken(t);
      void checkGh(a, t, gh);
    } catch { setErr(T("Não deu para abrir a lista agora. Tente de novo.", "Couldn't open the list just now. Try again.", "暂时无法打开列表。请重试。")); }
    finally { setBusy(""); }
  }

  async function apply(kind: string, change: (r: Keyring) => ReturnType<typeof addPerson>) {
    if (!admin) return null;
    if (ghState !== "ok" || !token) { setErr(ghMsg("missing")); return null; }
    setBusy(kind); setErr("");
    try {
      const c = await ghApply(token, gh, change, "Update access list");
      setPeople(c.people);
      return c;
    } catch (e) {
      const m = e instanceof GhError ? ghMsg(e.kind) : e instanceof Error && e.message === "exists" ? T("Já existe alguém com esse nome de acesso.", "Someone already has that login name.", "该登录名已被使用。")
        : e instanceof Error && e.message === "last-admin" ? T("Não dá para remover o último administrador.", "You can't remove the last admin.", "不能移除最后一位管理员。")
        : e instanceof Error && e.message === "login" ? T("Nome de acesso inválido: use letras, números, ponto ou traço (2 a 40).", "Invalid login name: use letters, digits, dot or dash (2 to 40).", "登录名无效：请使用字母、数字、点或短横线（2–40 个字符）。")
        : T("Algo deu errado. Nada foi salvo.", "Something went wrong. Nothing was saved.", "出现问题，未保存任何内容。");
      setErr(m);
      if (e instanceof GhError && (e.kind === "token" || e.kind === "perm")) setGhState(e.kind);
      return null;
    } finally { setBusy(""); }
  }

  /* --- add someone --- */
  const [full, setFull] = React.useState("");
  const [login, setLogin] = React.useState("");
  const [loginTouched, setLoginTouched] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [lang, setLang] = React.useState<Lang>(getLang());
  const [isAdmin, setIsAdmin] = React.useState(false);
  const loginNow = loginTouched ? login : suggestLogin(full);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const canAdd = !!full.trim() && validLogin(loginNow) && emailOk && !busy;
  async function add(ev: React.FormEvent) {
    ev.preventDefault();
    if (!canAdd || !admin) return;
    const c = await apply("add", (r) => addPerson(r, admin, { login: loginNow, full, email, lang, admin: isAdmin }));
    if (c?.password && c.person) {
      setResult({ person: c.person, password: c.password, kind: "new" });
      setFull(""); setLogin(""); setLoginTouched(false); setEmail(""); setIsAdmin(false);
    }
  }
  async function confirm() {
    if (!ask || !admin) return;
    const { kind, p } = ask; setAsk(null);
    if (kind === "reset") {
      const c = await apply("reset", (r) => resetPassword(r, admin, p.n));
      if (c?.password && c.person) setResult({ person: c.person, password: c.password, kind: "reset" });
    } else {
      const c = await apply("remove", (r) => removePerson(r, admin, p.n));
      if (c) toast(T("Acesso removido: ", "Access removed: ", "已移除访问权限：") + (p.d || p.n));
    }
  }

  /* --- my password --- */
  const [mine, setMine] = React.useState(""), [mine2, setMine2] = React.useState("");
  const mineOk = normPass(mine).length >= 12 && mine === mine2;
  async function changeMine(ev: React.FormEvent) {
    ev.preventDefault();
    if (!admin || !mineOk) return;
    const c = await apply("mine", (r) => resetPassword(r, admin, n.user, mine));
    if (c) { setMine(""); setMine2(""); toast(T("Sua senha mudou. Use a nova no próximo login.", "Your password changed. Use the new one next time you sign in.", "您的密码已更改。下次登录请使用新密码。")); }
  }

  async function connect(ev: React.FormEvent) {
    ev.preventDefault();
    if (!admin) return;
    const t = token.trim();
    saveGh(gh);
    if (t) await saveToken(admin, t); else forgetToken();
    setToken(t);
    await checkGh(admin, t, gh);
  }

  const shell = (body: React.ReactNode) => (
    <div className="fixed inset-0 z-[300] flex bg-[#0b1220]/70 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-labelledby="acc-h">
      <div ref={box} className="mx-auto flex h-full w-full max-w-[980px] flex-col overflow-hidden bg-bg sm:h-auto sm:max-h-full sm:rounded-2xl sm:border sm:border-line sm:shadow-pop">
        <div className="flex flex-none items-center gap-3 border-b border-line bg-bg px-4 py-3 sm:px-6">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#0d1424] text-[#ffc414]"><KeyRound className="h-[18px] w-[18px]" /></span>
          <div className="min-w-0 flex-1">
            <h2 id="acc-h" className="font-display text-[20px] font-bold leading-tight">{T("Acessos à plataforma", "Platform access", "平台访问权限")}</h2>
            <p className="truncate text-[12.5px] text-ink3">{n.site}</p>
          </div>
          <button type="button" onClick={onClose} disabled={!!busy} aria-label={T("Fechar", "Close", "关闭")} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-sunk"><X className="h-5 w-5" /></button>
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6" data-access="body">{body}</div>
      </div>
    </div>
  );

  if (!admin) return shell(
    <form onSubmit={unlock} className="mx-auto max-w-[420px] py-6" data-access="unlock">
      <h3 className="font-display text-[22px] font-bold">{T("Confirme sua senha", "Confirm your password", "请确认您的密码")}</h3>
      <p className="mt-1 text-[14px] text-ink2">{T("Para mexer nos acessos, digite de novo a sua senha de administrador (", "To change access, type your admin password again (", "如需更改访问权限，请再次输入您的管理员密码（")}<b>{n.user}</b>).</p>
      <label htmlFor="acc-pass" className="mt-5 block text-[13px] font-semibold text-ink2">{T("Senha", "Password", "密码")}</label>
      <input id="acc-pass" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} className={cn(input, "mt-1")} />
      <p role="alert" className="mt-2 min-h-[20px] text-[13.5px] font-medium text-[var(--hot)]">{err}</p>
      <button type="submit" disabled={!normPass(pass) || !!busy} className={cn(primary, "mt-1 w-full")}>{busy ? T("Verificando…", "Checking…", "正在验证…") : T("Abrir os acessos", "Open access list", "打开访问列表")}</button>
    </form>
  );

  const ghOk = ghState === "ok";
  return shell(<>
    {err && <p role="alert" className="rounded-lg bg-hot-soft px-3 py-2.5 text-[14px] font-medium text-[var(--hot)]">{err}</p>}

    {result && <div ref={resRef}><Welcome key={result.person.n + result.password} r={result} site={n.site} from={fromName} onDone={() => setResult(null)} /></div>}

    <section className="rounded-2xl border border-line bg-panel p-4 sm:p-5" aria-labelledby="acc-add">
      <h3 id="acc-add" className="flex items-center gap-2 font-display text-[18px] font-bold"><UserPlus className="h-5 w-5 text-ink3" />{T("Dar acesso a alguém", "Give someone access", "为他人开通访问")}</h3>
      <p className="mt-1 text-[13.5px] text-ink2">{T("A senha é criada aqui e aparece uma vez só, pronta no e-mail de boas-vindas.", "The password is made here and shown once, ready in the welcome e-mail.", "密码在此生成，仅显示一次，并已填入欢迎邮件。")}</p>
      <form onSubmit={add} className="mt-4 grid gap-3 sm:grid-cols-2" data-access="add">
        <div><label htmlFor="acc-full" className="block text-[13px] font-semibold text-ink2">{T("Nome completo", "Full name", "姓名")}</label>
          <input id="acc-full" value={full} onChange={(e) => setFull(e.target.value)} autoComplete="off" className={cn(input, "mt-1")} /></div>
        <div><label htmlFor="acc-email" className="block text-[13px] font-semibold text-ink2">{T("E-mail", "E-mail", "电子邮箱")}</label>
          <input id="acc-email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" className={cn(input, "mt-1")} /></div>
        <div><label htmlFor="acc-login" className="block text-[13px] font-semibold text-ink2">{T("Nome de acesso", "Login name", "登录名")}</label>
          <input id="acc-login" value={loginNow} onChange={(e) => { setLogin(e.target.value); setLoginTouched(true); }} autoComplete="off" autoCapitalize="none" spellCheck={false} className={cn(input, "mt-1")} />
          {loginNow && !validLogin(loginNow) && <span className="mt-1 block text-[12.5px] text-[var(--hot)]">{T("Use letras, números, ponto ou traço.", "Use letters, digits, dot or dash.", "请使用字母、数字、点或短横线。")}</span>}</div>
        <div><label htmlFor="acc-lang" className="block text-[13px] font-semibold text-ink2">{T("Idioma do e-mail", "E-mail language", "邮件语言")}</label>
          <select id="acc-lang" value={lang} onChange={(e) => setLang(e.target.value as Lang)} className={cn(input, "mt-1")}>{LANGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <label className="flex min-h-[44px] items-center gap-2.5 text-[14px] sm:col-span-2"><input type="checkbox" checked={isAdmin} onChange={(e) => setIsAdmin(e.target.checked)} className="h-5 w-5" />
          {T("Administrador: também pode gerenciar os acessos", "Admin: can also manage access", "管理员：也可以管理访问权限")}</label>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:col-span-2"><button type="submit" disabled={!canAdd || !ghOk} className={primary}>
          {busy === "add" ? T("Salvando…", "Saving…", "正在保存…") : <><UserPlus className="h-4 w-4" />{T("Criar acesso e preparar e-mail", "Create access and prepare e-mail", "开通访问并准备邮件")}</>}</button>
          {!ghOk && <span className="text-[13px] text-ink3">{ghMsg("missing")}</span>}</div>
      </form>
    </section>

    <section className="rounded-2xl border border-line bg-panel p-4 sm:p-5" aria-labelledby="acc-list">
      <h3 id="acc-list" className="font-display text-[18px] font-bold">{T("Quem tem acesso", "Who has access", "拥有访问权限的人")} · {people.length}</h3>
      <ul className="mt-3 divide-y divide-line" data-access="people">
        {people.map((p) => (
          <li key={p.n} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <div className="min-w-0 flex-1 basis-[240px]">
              <p className="truncate text-[15px] font-semibold">{p.d || p.n} {p.a && <span className="ml-1 rounded-full bg-brand-soft px-2 py-0.5 align-middle text-[11.5px] font-bold text-ink">{T("Admin", "Admin", "管理员")}</span>}</p>
              <p className="truncate text-[13px] text-ink3">{p.n}{p.e ? " · " + p.e : ""} · {T("senha de ", "password from ", "密码设置于 ")}{day(p.r)}</p>
            </div>
            {ask?.p.n === p.n ? (
              <div className="flex flex-wrap items-center gap-2 text-[13.5px]">
                <span className="text-ink2">{ask.kind === "reset" ? T("A senha atual deixa de valer. Continuar?", "The current password stops working. Continue?", "当前密码将失效。继续吗？") : T("Remover o acesso?", "Remove access?", "移除访问权限？")}</span>
                <button type="button" onClick={confirm} className={cn(btn, "h-10 bg-ink text-bg")}>{T("Sim", "Yes", "是")}</button>
                <button type="button" onClick={() => setAsk(null)} className={cn(ghost, "h-10")}>{T("Não", "No", "否")}</button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={!ghOk || !!busy} onClick={() => setAsk({ kind: "reset", p })} className={cn(ghost, "h-10 text-[13px]")}><RefreshCw className="h-4 w-4" />{T("Nova senha e e-mail", "New password + e-mail", "新密码及邮件")}</button>
                {p.n !== normUser(n.user) && <button type="button" disabled={!ghOk || !!busy} onClick={() => setAsk({ kind: "remove", p })} className={cn(ghost, "h-10 text-[13px]")} aria-label={T("Remover ", "Remove ", "移除 ") + (p.d || p.n)}><Trash2 className="h-4 w-4" />{T("Remover", "Remove", "移除")}</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12.5px] text-ink3">{T("Mudanças valem em 1 a 2 minutos (o tempo de o GitHub publicar). Quem perde o acesso sai na próxima vez que abrir a plataforma.", "Changes take effect in 1 to 2 minutes (the time GitHub takes to publish). Someone who loses access is signed out the next time they open the platform.", "更改将在 1–2 分钟内生效（GitHub 发布所需时间）。被移除的人下次打开平台时会被退出。")}</p>
    </section>

    <section className="rounded-2xl border border-line bg-panel p-4 sm:p-5" aria-labelledby="acc-gh">
      <h3 id="acc-gh" className="flex flex-wrap items-center gap-2 font-display text-[18px] font-bold">{T("Conexão com o GitHub", "GitHub connection", "GitHub 连接")}
        <span data-access="gh" className={cn("rounded-full px-2.5 py-0.5 font-sans text-[12px] font-bold", ghOk ? "bg-ok-soft text-[var(--ok)]" : "bg-sunk text-ink2")}>
          {ghOk ? T("Conectado", "Connected", "已连接") : ghState === "checking" ? T("Verificando…", "Checking…", "正在验证…") : ghState === "none" ? T("Não conectado", "Not connected", "未连接") : T("Com problema", "Needs attention", "需要处理")}</span></h3>
      <p className="mt-1 text-[13.5px] text-ink2">{T("A lista de acessos fica no repositório do site. Um token do GitHub deixa este painel salvar lá. Ele fica guardado só neste navegador, cifrado com a sua chave de administrador.", "The access list lives in the site's repository. A GitHub token lets this panel save there. It is kept in this browser only, encrypted with your admin key.", "访问列表保存在网站的仓库中。GitHub 令牌让此面板可以保存到那里。令牌只保存在本浏览器中，并用您的管理员密钥加密。")}</p>
      {ghState !== "ok" && ghState !== "none" && ghState !== "checking" && <p className="mt-2 text-[13.5px] font-medium text-[var(--hot)]">{ghMsg(ghState)}</p>}
      {!ghOk && <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[14px] text-ink2">
        <li><a href={tokenPage(gh)} target="_blank" rel="noopener" className="inline-flex items-center gap-1 font-semibold text-ink underline">{T("Abra a página de criar token no GitHub", "Open GitHub's new-token page", "打开 GitHub 新建令牌页面")}<ExternalLink className="h-3.5 w-3.5" /></a> {T("(entre com a conta ", "(signed in as ", "（使用账号 ")}<b>{gh.owner}</b>).</li>
        <li>{T("Em “Repository access”, escolha “Only select repositories” e marque ", "Under “Repository access”, pick “Only select repositories” and tick ", "在 “Repository access” 中选择 “Only select repositories”，并勾选 ")}<b>{gh.repo}</b>.</li>
        <li>{T("Em “Permissions”, dê a “Contents” o nível “Read and write”.", "Under “Permissions”, set “Contents” to “Read and write”.", "在 “Permissions” 中将 “Contents” 设为 “Read and write”。")}</li>
        <li>{T("Clique em “Generate token”, copie (começa com github_pat_) e cole aqui.", "Click “Generate token”, copy it (it starts with github_pat_) and paste it here.", "点击 “Generate token”，复制令牌（以 github_pat_ 开头）并粘贴到这里。")}</li>
      </ol>}
      <form onSubmit={connect} className="mt-3 flex flex-wrap items-end gap-2" data-access="token">
        <div className="min-w-0 flex-1 basis-[260px]"><label htmlFor="acc-token" className="block text-[13px] font-semibold text-ink2">{T("Token do GitHub", "GitHub token", "GitHub 令牌")}</label>
          <input id="acc-token" type="password" autoComplete="off" spellCheck={false} value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" className={cn(input, "mt-1 font-mono text-[14px]")} /></div>
        <button type="submit" disabled={ghState === "checking"} className={ghost}>{ghOk ? T("Salvar e verificar", "Save and check", "保存并验证") : T("Conectar", "Connect", "连接")}</button>
      </form>
      <details className="mt-3 text-[13.5px]"><summary className="cursor-pointer text-ink2">{T("Avançado", "Advanced", "高级")}</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {(["owner", "repo", "branch"] as const).map((k) => <label key={k} className="text-[12.5px] text-ink3">{k}<input value={gh[k]} onChange={(e) => setGh({ ...gh, [k]: e.target.value.trim() })} className={cn(input, "mt-1 h-10 text-[14px]")} /></label>)}
        </div></details>
    </section>

    <section className="rounded-2xl border border-line bg-panel p-4 sm:p-5" aria-labelledby="acc-mine">
      <h3 id="acc-mine" className="font-display text-[18px] font-bold">{T("Minha senha", "My password", "我的密码")}</h3>
      <form onSubmit={changeMine} className="mt-3 flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1 basis-[200px]"><label htmlFor="acc-m1" className="block text-[13px] font-semibold text-ink2">{T("Nova senha (12 caracteres ou mais)", "New password (12 characters or more)", "新密码（至少 12 个字符）")}</label>
          <input id="acc-m1" type="password" autoComplete="new-password" value={mine} onChange={(e) => setMine(e.target.value)} className={cn(input, "mt-1")} /></div>
        <div className="min-w-0 flex-1 basis-[200px]"><label htmlFor="acc-m2" className="block text-[13px] font-semibold text-ink2">{T("Repita", "Repeat", "再次输入")}</label>
          <input id="acc-m2" type="password" autoComplete="new-password" value={mine2} onChange={(e) => setMine2(e.target.value)} className={cn(input, "mt-1")} /></div>
        <button type="submit" disabled={!mineOk || !ghOk || !!busy} className={ghost}>{T("Trocar", "Change", "更改")}</button>
      </form>
    </section>
  </>);
}

/** The welcome e-mail, ready to send from your own mailbox. The password is shown here once. */
function Welcome({ r, site, from, onDone }: { r: Result; site: string; from: string; onDone: () => void }) {
  const [to, setTo] = React.useState(r.person.e);
  const [lang, setLang] = React.useState<Lang>(r.person.l);
  const [sign, setSign] = React.useState(from);
  const mail = React.useMemo(() => welcomeEmail({ full: r.person.d || r.person.n, login: r.person.n, password: r.password, lang, site, from: sign }), [r, lang, site, sign]);
  const [body, setBody] = React.useState(mail.body);
  React.useEffect(() => setBody(mail.body), [mail.body]);
  const links = mailLinks(to.trim(), { subject: mail.subject, body });
  const a = "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-[14px] font-semibold transition";
  return (
    <section className="rounded-2xl border-2 border-[color:var(--brand)] bg-panel p-4 sm:p-5" aria-labelledby="acc-wel" data-access="welcome" data-secret="">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 id="acc-wel" className="flex items-center gap-2 font-display text-[18px] font-bold"><Check className="h-5 w-5 text-[var(--ok)]" />
            {r.kind === "new" ? T("Acesso criado: ", "Access created: ", "已开通访问：") : T("Senha nova para ", "New password for ", "新密码：")}{r.person.d || r.person.n}</h3>
          <p className="mt-1 text-[13.5px] text-ink2">{T("Envie o e-mail agora: a senha não fica guardada e só aparece aqui. O acesso começa a valer em 1 a 2 minutos.", "Send the e-mail now: the password isn't stored and only shows here. Access starts working in 1 to 2 minutes.", "请立即发送邮件：密码不会被保存，只在此处显示。访问权限将在 1–2 分钟内生效。")}</p>
        </div>
        <button type="button" onClick={onDone} className="inline-flex h-10 items-center rounded-lg border border-line2 px-3 text-[13px] font-semibold hover:border-ink">{T("Já enviei, fechar", "Sent, close", "已发送，关闭")}</button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="text-[13px] font-semibold text-ink2 sm:col-span-1">{T("Para", "To", "收件人")}<input type="email" value={to} onChange={(e) => setTo(e.target.value)} className={cn(input, "mt-1")} /></label>
        <label className="text-[13px] font-semibold text-ink2">{T("Idioma", "Language", "语言")}<select value={lang} onChange={(e) => setLang(e.target.value as Lang)} className={cn(input, "mt-1")}>{LANGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="text-[13px] font-semibold text-ink2">{T("Assinatura", "Signed", "署名")}<input value={sign} onChange={(e) => setSign(e.target.value)} className={cn(input, "mt-1")} /></label>
      </div>
      <p className="mt-3 text-[13px] text-ink3"><b className="text-ink2">{T("Assunto: ", "Subject: ", "主题：")}</b>{mail.subject}</p>
      <textarea aria-label={T("Texto do e-mail", "E-mail text", "邮件正文")} value={body} onChange={(e) => setBody(e.target.value)} rows={14} className="mt-2 w-full rounded-lg border border-line2 bg-bg p-3 font-mono text-[13.5px] leading-relaxed text-ink outline-none focus:border-ink" />
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={links.gmail} target="_blank" rel="noopener" className={cn(a, "bg-ink text-bg hover:opacity-90")} data-mail="gmail"><Mail className="h-4 w-4" />{T("Abrir no Gmail", "Open in Gmail", "在 Gmail 中打开")}</a>
        <a href={links.outlook} target="_blank" rel="noopener" className={cn(a, "border border-line2 bg-panel hover:border-ink")} data-mail="outlook"><Mail className="h-4 w-4" />{T("Abrir no Outlook", "Open in Outlook", "在 Outlook 中打开")}</a>
        <a href={links.mailto} className={cn(a, "border border-line2 bg-panel hover:border-ink")} data-mail="app"><Mail className="h-4 w-4" />{T("App de e-mail", "Mail app", "邮件应用")}</a>
        <button type="button" onClick={() => copyText(T("Assunto: ", "Subject: ", "主题：") + mail.subject + "\n\n" + body, T("E-mail copiado.", "E-mail copied.", "邮件已复制。"))} className={cn(a, "border border-line2 bg-panel hover:border-ink")}><Copy className="h-4 w-4" />{T("Copiar e-mail", "Copy e-mail", "复制邮件")}</button>
        <button type="button" onClick={() => copyText(r.password, T("Senha copiada.", "Password copied.", "密码已复制。"))} className={cn(a, "border border-line2 bg-panel hover:border-ink")}><KeyRound className="h-4 w-4" />{T("Copiar só a senha", "Copy password only", "仅复制密码")}</button>
      </div>
      <p className="mt-3 text-[12.5px] text-ink3">{T("Mais seguro: mande o e-mail sem a senha e a senha por outro canal (WhatsApp, por exemplo). Apague a linha da senha no texto acima e use “Copiar só a senha”.", "Safer: send the e-mail without the password and the password through another channel (WhatsApp, say). Delete the password line above and use “Copy password only”.", "更安全的做法：邮件中不写密码，通过其他渠道（如微信）单独发送密码。删除上方的密码行，然后使用“仅复制密码”。")}</p>
    </section>
  );
}
