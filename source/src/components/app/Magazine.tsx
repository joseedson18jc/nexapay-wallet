import React from "react";
import { ExternalLink, Lock, LogOut } from "lucide-react";
import { T } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { Listen } from "./Listen";
import { canUnlock, forgetKey, loadLocked, openMagazine, recallKey, rememberKey, unlockKey, type Locked } from "@/lib/maglock";
import { nx } from "@/lib/locked";

/** NexMagazine News: NexaPay's company magazine shown inside the app, for the team only.
 *  Its photos and stories are real people's, so the app carries it encrypted (nexmagazine/locked.json on
 *  GitHub Pages, the nexmag documents in claude.ai's database) and opens it after a name and password
 *  (scripts/lock_magazine.mjs makes both). On the closed site (GitHub Pages) the platform login already opens it:
 *  the magazine is one of the site's encrypted files. The live edition, with editing and reactions, runs on claude.ai. */
const LIVE = "https://claude.ai/artifact/Xg6aZRUy6WySzKZi5eUzGt";

type Err = "" | "wrong" | "signin" | "missing" | "browser";

export default function Magazine() {
  useApp();
  const title = "NexMagazine News";
  const [html, setHtml] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<Err>("");
  const [user, setUser] = React.useState("");
  const [pass, setPass] = React.useState("");
  const locked = React.useRef<Promise<Locked> | null>(null);
  const userRef = React.useRef<HTMLInputElement>(null);

  const load = () => {
    if (!locked.current) locked.current = loadLocked().catch((e) => { locked.current = null; throw e; });
    return locked.current;
  };
  const fail = (e: unknown) => {
    const m = e instanceof Error ? e.message : "";
    setErr(m === "signin" ? "signin" : "missing");
  };

  const site = nx();
  /* Already signed in (to the closed site, or to the magazine in this tab): open straight away. */
  React.useEffect(() => {
    if (site) { setBusy(true); site.text("nexmagazine.html").then(setHtml).catch(() => setErr("missing")).finally(() => setBusy(false)); return; }
    if (!canUnlock()) { setErr("browser"); return; }
    const raw = recallKey();
    if (!raw) { load().catch(() => {}); return; }
    setBusy(true);
    load().then((L) => openMagazine(L, raw)).then(setHtml).catch(() => { forgetKey(); }).finally(() => setBusy(false));
  }, []);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy || !user.trim() || !pass) return;
    setBusy(true); setErr("");
    try {
      const L = await load();
      const raw = await unlockKey(L, user, pass);
      if (!raw) { setErr("wrong"); setPass(""); return; }
      setHtml(await openMagazine(L, raw));
      rememberKey(raw); setPass("");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const signOut = () => {
    forgetKey(); setHtml(null); setUser(""); setPass(""); setErr("");
    requestAnimationFrame(() => userRef.current?.focus());
  };

  const msg: Record<Exclude<Err, "">, string> = {
    wrong: T("Nome ou senha incorretos.", "Wrong name or password.", "用户名或密码错误。"),
    signin: T("Entre na sua conta do claude.ai para abrir a revista.", "Sign in to claude.ai to open the magazine.", "请先登录 claude.ai 再打开杂志。"),
    missing: T("Não deu para carregar a revista agora. Tente de novo em instantes.", "Couldn't load the magazine just now. Try again in a moment.", "暂时无法加载杂志，请稍后再试。"),
    browser: T("Este navegador não consegue abrir a revista. Atualize-o ou use outro.", "This browser can't open the magazine. Update it or use another one.", "此浏览器无法打开杂志，请更新或换用其他浏览器。"),
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-bold leading-tight sm:text-[32px]">{title}</h1>
          <p className="mt-1 max-w-[72ch] text-[14px] text-ink2">{T(
            "A revista da NexaPay: o time, a nossa história e o Brasil em números. Só para o time" + (site ? "." : ": entre com o seu nome e senha para virar as páginas."),
            "NexaPay's company magazine: the team, our story and Brazil in numbers. Team only" + (site ? "." : ": sign in with your name and password to flip through it."),
            "NexaPay 公司杂志：团队、我们的故事与巴西数据。仅限团队阅读" + (site ? "。" : "：请用你的用户名和密码登录后翻阅。"))}</p>
          <Listen k="p-mag" className="mt-3" />
        </div>
        <div className="flex flex-none flex-wrap gap-2">
          {html && !site && (
            <button type="button" onClick={signOut} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line2 bg-panel px-3.5 text-[13.5px] font-medium text-ink hover:border-ink">
              <LogOut className="h-4 w-4 text-ink3" />{T("Sair", "Sign out", "退出")}
            </button>
          )}
          <a href={LIVE} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line2 bg-panel px-3.5 text-[13.5px] font-medium text-ink hover:border-ink">
            {T("Edição ao vivo (Claude)", "Live edition (Claude)", "实时版本（Claude）")}<ExternalLink className="h-4 w-4 text-ink3" />
          </a>
        </div>
      </div>

      {html ? (
        <iframe srcDoc={html} title={title} loading="eager" data-magazine="open"
          className="block w-full overflow-hidden rounded-2xl border border-line bg-[#0b0b0b]" style={{ height: "max(640px, calc(100vh - 170px))" }} />
      ) : site ? (
        <section className="grid place-items-center rounded-2xl border border-line bg-panel px-4 py-12 text-[14.5px] text-ink2" style={{ minHeight: "min(640px, calc(100vh - 170px))" }} data-magazine="loading">
          <p role={err ? "alert" : "status"}>{err ? msg.missing : T("Abrindo a revista…", "Opening the magazine…", "正在打开杂志…")}</p>
        </section>
      ) : (
        <section aria-labelledby="mag-login-h" className="grid place-items-center rounded-2xl border border-line bg-panel px-4 py-12 sm:py-16" style={{ minHeight: "min(640px, calc(100vh - 170px))" }}>
          <form onSubmit={submit} className="w-full max-w-[380px]" data-magazine="login">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-ink text-bg"><Lock className="h-5 w-5" /></div>
            <h2 id="mag-login-h" className="mt-4 text-center font-display text-[22px] font-bold leading-tight">{T("Revista só para o time", "Team-only magazine", "仅限团队阅读的杂志")}</h2>
            <p className="mt-2 text-center text-[14px] text-ink2">{T(
              "As fotos e histórias são de pessoas reais do time da NexaPay. Entre com o nome e a senha que o José te enviou.",
              "The photos and stories are of real people on the NexaPay team. Sign in with the name and password José sent you.",
              "杂志中的照片和故事都来自 NexaPay 团队的真实成员。请使用 José 发给你的用户名和密码登录。")}</p>
            <label className="mt-6 block text-[13px] font-semibold text-ink2" htmlFor="mag-user">{T("Nome", "Name", "用户名")}</label>
            <input id="mag-user" ref={userRef} value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false}
              disabled={busy || err === "browser"} className="mt-1 h-11 w-full rounded-lg border border-line2 bg-bg px-3 text-[16px] outline-none focus:border-ink" />
            <label className="mt-4 block text-[13px] font-semibold text-ink2" htmlFor="mag-pass">{T("Senha", "Password", "密码")}</label>
            <input id="mag-pass" type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password"
              disabled={busy || err === "browser"} className="mt-1 h-11 w-full rounded-lg border border-line2 bg-bg px-3 text-[16px] outline-none focus:border-ink" />
            <p role="alert" aria-live="assertive" className="mt-3 min-h-[20px] text-[13.5px] font-medium text-[var(--hot)]">{err ? msg[err] : ""}</p>
            <button type="submit" disabled={busy || !user.trim() || !pass || err === "browser"}
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[14.5px] font-semibold text-bg transition hover:opacity-90 disabled:opacity-40">
              {busy ? T("Abrindo…", "Opening…", "正在打开…") : T("Abrir a revista", "Open the magazine", "打开杂志")}
            </button>
            <p className="mt-4 text-center text-[13px] text-ink3">{T("Sem login? Peça acesso ao José.", "No login? Ask José for access.", "没有账号？请向 José 申请。")}</p>
          </form>
        </section>
      )}
    </div>
  );
}
