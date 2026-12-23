/** Access manager for the closed site: who can sign in, with which password.
 *
 *  The keyring (access/keyring.json on GitHub Pages, made by scripts/lock_site.mjs) holds, per login, the site's
 *  private key encrypted with a key made from that login's password (PBKDF2-SHA256). Admin logins also hold the
 *  admin key, which encrypts the list of people (names, e-mails). Adding someone means: make a password, encrypt
 *  the private key with it, and save the new keyring to the site's GitHub branch. Passwords are never stored. */

export type Entry = { s: string; iv: string; k: string };
export type Box = { iv: string; data: string };
export type Keyring = { v: number; kdf: { name: string; hash: string; iter: number }; alg: string; pub: string; users: Record<string, Entry>; dir: Box; upd: string };
export type Lang = "pt" | "en" | "zh";
/** One person: login name (n), full name (d), e-mail (e), e-mail language (l), admin (a), created (c), password set (r). */
export type Person = { n: string; d?: string; e: string; l: Lang; a: boolean; c: string; r: string };
export type Admin = { id: string; pkcs8: Uint8Array; adminKey: Uint8Array };

const enc = new TextEncoder();
const S = () => crypto.subtle;
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const toB64 = (u8: Uint8Array) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n));

/** Same rules as the login screen and the lock script. */
export const normUser = (u: string) => u.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
export const normPass = (p: string) => p.replace(/[\s-]/g, "");
export async function userId(u: string) { return hex(await S().digest("SHA-256", enc.encode("nexpl|" + normUser(u)))).slice(0, 32); }

/** Login name suggested from a full name: "Maria da Silva" → "maria.silva". */
export function suggestLogin(full: string) {
  const w = normUser(full).replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((x) => x && !["da", "de", "do", "das", "dos", "e"].includes(x));
  return w.length > 1 ? w[0] + "." + w[w.length - 1] : w[0] || "";
}
/** Login names: letters, digits, dot, dash, underscore; 2 to 40 characters. */
export const validLogin = (n: string) => /^[a-z0-9][a-z0-9._-]{1,39}$/.test(normUser(n));

/** A readable random password: 16 characters without look-alikes, in groups of four (about 92 bits). */
export function newPassword() {
  const A = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  while (s.replace(/-/g, "").length < 16) {
    const x = rnd(1)[0];
    if (x >= 256 - (256 % A.length)) continue; // no bias
    const n = s.replace(/-/g, "").length;
    s += (n && n % 4 === 0 ? "-" : "") + A[x % A.length];
  }
  return s;
}

async function kek(pass: string, salt: Uint8Array, iter: number) {
  const base = await S().importKey("raw", enc.encode(normPass(pass)), "PBKDF2", false, ["deriveKey"]);
  return S().deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function makeEntry(pass: string, pkcs8: Uint8Array, adminKey: Uint8Array | null, iter: number): Promise<Entry> {
  const s = rnd(16), iv = rnd(12);
  const body = enc.encode(JSON.stringify(adminKey ? { p: toB64(pkcs8), a: toB64(adminKey) } : { p: toB64(pkcs8) }));
  const k = new Uint8Array(await S().encrypt({ name: "AES-GCM", iv }, await kek(pass, s, iter), body));
  return { s: toB64(s), iv: toB64(iv), k: toB64(k) };
}

export async function openEntry(e: Entry, pass: string, iter: number): Promise<{ pkcs8: Uint8Array; adminKey: Uint8Array | null } | null> {
  try {
    const raw = await S().decrypt({ name: "AES-GCM", iv: b64(e.iv) }, await kek(pass, b64(e.s), iter), b64(e.k));
    const o = JSON.parse(new TextDecoder().decode(raw)) as { p: string; a?: string };
    return { pkcs8: b64(o.p), adminKey: o.a ? b64(o.a) : null };
  } catch { return null; }
}

/** The admin's keys, or null for a wrong password or a login that isn't an admin. */
export async function unlockAdmin(ring: Keyring, name: string, pass: string): Promise<Admin | null> {
  const id = await userId(name), e = ring.users[id];
  if (!e) return null;
  const o = await openEntry(e, pass, ring.kdf.iter);
  return o && o.adminKey ? { id, pkcs8: o.pkcs8, adminKey: o.adminKey } : null;
}

async function aes(keyRaw: Uint8Array, use: KeyUsage) { return S().importKey("raw", keyRaw as BufferSource, "AES-GCM", false, [use]); }
export async function sealBox(keyRaw: Uint8Array, obj: unknown): Promise<Box> {
  const iv = rnd(12);
  const data = new Uint8Array(await S().encrypt({ name: "AES-GCM", iv }, await aes(keyRaw, "encrypt"), enc.encode(JSON.stringify(obj))));
  return { iv: toB64(iv), data: toB64(data) };
}
export async function openBox<X>(keyRaw: Uint8Array, box: Box): Promise<X> {
  return JSON.parse(new TextDecoder().decode(await S().decrypt({ name: "AES-GCM", iv: b64(box.iv) }, await aes(keyRaw, "decrypt"), b64(box.data)))) as X;
}

export const readPeople = (ring: Keyring, a: Admin) => openBox<Person[]>(a.adminKey, ring.dir);

/** A change to the keyring: returns the new keyring and list, and the new password where one was made. */
export type Change = { ring: Keyring; people: Person[]; password?: string; person?: Person };
const now = () => new Date().toISOString();
const sorted = (p: Person[]) => [...p].sort((x, y) => (x.d || x.n).localeCompare(y.d || y.n));

export async function addPerson(ring: Keyring, a: Admin, p: { login: string; full: string; email: string; lang: Lang; admin: boolean }): Promise<Change> {
  const n = normUser(p.login);
  if (!validLogin(n)) throw new Error("login");
  const id = await userId(n);
  if (ring.users[id]) throw new Error("exists");
  const people = await readPeople(ring, a);
  const password = newPassword();
  const person: Person = { n, d: p.full.trim() || undefined, e: p.email.trim(), l: p.lang, a: p.admin, c: now(), r: now() };
  const users = { ...ring.users, [id]: await makeEntry(password, a.pkcs8, p.admin ? a.adminKey : null, ring.kdf.iter) };
  const list = sorted([...people.filter((x) => x.n !== n), person]);
  return { ring: { ...ring, users, dir: await sealBox(a.adminKey, list), upd: now() }, people: list, password, person };
}

/** A new password for someone (their old one stops working; their open sessions end). Their role stays. */
export async function resetPassword(ring: Keyring, a: Admin, login: string, password = newPassword()): Promise<Change> {
  const n = normUser(login), id = await userId(n);
  if (!ring.users[id]) throw new Error("missing");
  const people = await readPeople(ring, a);
  const old = people.find((x) => x.n === n);
  const person: Person = { ...(old || { n, e: "", l: "pt", a: false, c: now() }), r: now() };
  const users = { ...ring.users, [id]: await makeEntry(password, a.pkcs8, person.a ? a.adminKey : null, ring.kdf.iter) };
  const list = sorted([...people.filter((x) => x.n !== n), person]);
  return { ring: { ...ring, users, dir: await sealBox(a.adminKey, list), upd: now() }, people: list, password, person };
}

/** Removes a login. The last admin can't be removed. */
export async function removePerson(ring: Keyring, a: Admin, login: string): Promise<Change> {
  const n = normUser(login), id = await userId(n);
  const people = await readPeople(ring, a);
  const left = people.filter((x) => x.n !== n);
  if (people.some((x) => x.n === n && x.a) && !left.some((x) => x.a)) throw new Error("last-admin");
  const users = { ...ring.users };
  delete users[id];
  return { ring: { ...ring, users, dir: await sealBox(a.adminKey, left), upd: now() }, people: left };
}

/** Logins in the keyring that the list doesn't name (made before the list existed). */
export async function unnamed(ring: Keyring, people: Person[]) {
  const named = new Set(await Promise.all(people.map((p) => userId(p.n))));
  return Object.keys(ring.users).filter((id) => !named.has(id));
}

/* ---- Saving to GitHub: the site's branch holds access/keyring.json; a token (kept encrypted in this browser) writes it. ---- */

export type Gh = { owner: string; repo: string; branch: string; path: string };
export function ghDefault(): Gh {
  const host = typeof location !== "undefined" ? location.hostname : "";
  const owner = host.endsWith(".github.io") ? host.slice(0, -".github.io".length) : "joseedson18jc";
  const repo = (typeof location !== "undefined" ? location.pathname.split("/").filter(Boolean)[0] : "") || "nexapay-wallet";
  return { owner, repo: host.endsWith(".github.io") ? repo : "nexapay-wallet", branch: "gh-pages", path: "access/keyring.json" };
}
export type GhErr = "token" | "perm" | "notfound" | "conflict" | "net" | "other";
export class GhError extends Error { kind: GhErr; constructor(kind: GhErr, msg?: string) { super(msg || kind); this.kind = kind; } }
const api = (g: Gh) => `https://api.github.com/repos/${encodeURIComponent(g.owner)}/${encodeURIComponent(g.repo)}/contents/${g.path.split("/").map(encodeURIComponent).join("/")}`;
const hdr = (token: string) => ({ Accept: "application/vnd.github+json", Authorization: "Bearer " + token, "X-GitHub-Api-Version": "2022-11-28" });
function kindOf(status: number): GhErr { return status === 401 ? "token" : status === 403 ? "perm" : status === 404 ? "notfound" : status === 409 || status === 422 ? "conflict" : "other"; }

export async function ghRead(token: string, g: Gh): Promise<{ sha: string; ring: Keyring }> {
  let r: Response;
  try { r = await fetch(api(g) + "?ref=" + encodeURIComponent(g.branch) + "&t=" + Date.now(), { headers: hdr(token), cache: "no-store" }); }
  catch { throw new GhError("net"); }
  if (!r.ok) throw new GhError(kindOf(r.status), "read " + r.status);
  const j = (await r.json()) as { sha: string; content: string; encoding: string };
  const text = new TextDecoder().decode(b64(j.content.replace(/\s/g, "")));
  return { sha: j.sha, ring: JSON.parse(text) as Keyring };
}

export async function ghWrite(token: string, g: Gh, ring: Keyring, sha: string, message: string): Promise<string> {
  let r: Response;
  try {
    r = await fetch(api(g), { method: "PUT", headers: { ...hdr(token), "Content-Type": "application/json" },
      body: JSON.stringify({ message, branch: g.branch, sha, content: toB64(enc.encode(JSON.stringify(ring))) }) });
  } catch { throw new GhError("net"); }
  if (!r.ok) throw new GhError(kindOf(r.status), "write " + r.status);
  return ((await r.json()) as { content: { sha: string } }).content.sha;
}

/** Reads the live keyring, applies the change, saves it. Tries once more if someone saved in between. */
export async function ghApply(token: string, g: Gh, change: (ring: Keyring) => Promise<Change>, message: string): Promise<Change> {
  for (let i = 0; ; i++) {
    const { sha, ring } = await ghRead(token, g);
    const c = await change(ring);
    try { await ghWrite(token, g, c.ring, sha, message); return c; }
    catch (e) { if (!(e instanceof GhError && e.kind === "conflict") || i > 0) throw e; }
  }
}

/* The token is kept in this browser, encrypted with the admin key, so it is only usable after an admin signs in. */
const TK = "nxp-gh-token", GK = "nxp-gh-cfg";
export async function saveToken(a: Admin, token: string) { try { localStorage.setItem(TK, JSON.stringify(await sealBox(a.adminKey, { t: token }))); } catch { /* storage off */ } }
export async function loadToken(a: Admin): Promise<string> {
  try { const v = localStorage.getItem(TK); return v ? (await openBox<{ t: string }>(a.adminKey, JSON.parse(v))).t : ""; } catch { return ""; }
}
export function forgetToken() { try { localStorage.removeItem(TK); } catch { /* storage off */ } }
export function loadGh(): Gh { try { const v = localStorage.getItem(GK); if (v) return { ...ghDefault(), ...(JSON.parse(v) as Partial<Gh>) }; } catch { /* storage off */ } return ghDefault(); }
export function saveGh(g: Gh) { try { localStorage.setItem(GK, JSON.stringify(g)); } catch { /* storage off */ } }

/** GitHub page that creates the token, filled in where GitHub supports it (the repository is still picked by hand). */
export function tokenPage(g: Gh) {
  const q = new URLSearchParams({ name: "NexaPay access manager", description: "Saves who can sign in to the NexaPay platform (access/keyring.json).", target_name: g.owner, expires_in: "366", contents: "write" });
  return "https://github.com/settings/personal-access-tokens/new?" + q.toString();
}

/* ---- The welcome e-mail ---- */

export function welcomeEmail(o: { full: string; login: string; password: string; lang: Lang; site: string; from: string }) {
  const first = (o.full.trim().split(/\s+/)[0] || o.login);
  const from = o.from.trim() ? o.from.trim().charAt(0).toUpperCase() + o.from.trim().slice(1) : "José";
  if (o.lang === "en") return {
    subject: "Your access to the NexaPay Trading Wallet",
    body: `Hi ${first},\n\nYou now have access to the NexaPay Internal Intel System, the NexaPay powerful team's platform.\n\nAddress: ${o.site}\nLogin name: ${o.login}\nPassword: ${o.password}\n\nHow to sign in:\n1. Open the address above in Chrome, Edge, Safari or Firefox.\n2. Type your login name and password (the dashes in the password are optional).\n3. On your own work computer or phone, tick "Keep me signed in" so you don't have to sign in every time.\n\nThe password is yours alone: please don't forward it or keep it anywhere others can see. If you forget it, ask me for a new one.\n\nBest regards,\n${from}\n`,
  };
  if (o.lang === "zh") return {
    subject: "您的 NexaPay Trading Wallet 访问权限",
    body: `${first}，您好！\n\n您现在可以使用 NexaPay Internal Intel System（NexaPay 强大团队的平台）。\n\n网址：${o.site}\n登录名：${o.login}\n密码：${o.password}\n\n登录方法：\n1. 用 Chrome、Edge、Safari 或 Firefox 打开上面的网址。\n2. 输入登录名和密码（密码中的短横线可以不输入）。\n3. 在您自己的工作电脑或手机上，勾选“保持登录”，就不必每次都登录。\n\n密码仅供您本人使用，请勿转发，也不要放在他人能看到的地方。如果忘记密码，请联系我重新设置。\n\n祝好，\n${from}\n`,
  };
  return {
    subject: "Seu acesso à NexaPay Trading Wallet",
    body: `Olá, ${first}!\n\nVocê agora tem acesso ao NexaPay Internal Intel System, a plataforma da poderosa equipe NexaPay.\n\nEndereço: ${o.site}\nNome de acesso: ${o.login}\nSenha: ${o.password}\n\nComo entrar:\n1. Abra o endereço acima no Chrome, Edge, Safari ou Firefox.\n2. Escreva o nome de acesso e a senha (os traços da senha são opcionais).\n3. No seu computador ou celular de trabalho, marque "Manter conectado" para não precisar entrar toda vez.\n\nA senha é só sua: não a encaminhe nem a deixe onde outras pessoas vejam. Se esquecer, me peça uma nova.\n\nUm abraço,\n${from}\n`,
  };
}
export function mailLinks(to: string, m: { subject: string; body: string }) {
  const q = (o: Record<string, string>) => new URLSearchParams(o).toString();
  return {
    gmail: "https://mail.google.com/mail/?" + q({ view: "cm", fs: "1", to, su: m.subject, body: m.body }),
    outlook: "https://outlook.office.com/mail/deeplink/compose?" + q({ to, subject: m.subject, body: m.body }),
    mailto: "mailto:" + encodeURIComponent(to) + "?subject=" + encodeURIComponent(m.subject) + "&body=" + encodeURIComponent(m.body),
  };
}
