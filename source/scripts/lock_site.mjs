#!/usr/bin/env node
/* Locks the whole NexaPay Trading Wallet for GitHub Pages: nothing opens without a name and password.
 *
 * How it works
 * - The site has one key pair (RSA-OAEP 3072, SHA-256). Its public key is published in
 *   access/keyring.json; its private key is never stored in the open. Each login keeps its own copy of
 *   the private key, encrypted (AES-256-GCM) with a key made from that login's password
 *   (PBKDF2-SHA256, 600,000 rounds). Admin logins also keep the admin key, which encrypts the list of
 *   people (names, e-mails) that the access manager shows.
 * - Every file of the app (code, the tracker, the magazine, narrations, the video) is encrypted with
 *   its own random key, and that key with the public key. So a new build needs only the public key:
 *   no secret has to be kept anywhere for the site to be rebuilt.
 * - Files are named by their content, so an unchanged narration is not encrypted and uploaded again.
 * - index.html is only the login screen (scripts/site_shell.html). After a login it decrypts the app in
 *   the browser and starts it.
 *
 * Usage
 *   node scripts/lock_site.mjs --app <out_static> --repo <repo root> --mag <magazine folder> --site <out dir>
 *        [--prev <previous site dir>]                      keep its keyring and reuse its encrypted files
 *        [--init <logins.txt> --users jose,equipe --admins jose --full "jose=José,equipe=Equipe NexaPay"]
 *                                                          first time only: new keys and logins
 *
 * logins.txt lines: "Nome: <name>  Senha: <password>". Missing passwords are made and written there,
 * never printed. Keep that file out of the repo.
 */
import { webcrypto as C, randomInt, createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, copyFileSync, rmSync, statSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { inlinePhotos } from "./lock_magazine.mjs";

export const ITER = 600000;
const enc = new TextEncoder();
const b64 = (u8) => Buffer.from(u8).toString("base64");
const unb64 = (s) => new Uint8Array(Buffer.from(s, "base64"));
const rnd = (n) => C.getRandomValues(new Uint8Array(n));
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const RSA = { name: "RSA-OAEP", hash: "SHA-256" };

/** Same rules as the login screen: accents, case and outer spaces don't matter in names; spaces and dashes don't in passwords. */
export const normUser = (u) => String(u).normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
export const normPass = (p) => String(p).replace(/[\s-]/g, "");
export const userId = (u) => sha("nexpl|" + normUser(u)).slice(0, 32);

/** A readable random password: 16 characters without look-alikes, in groups of four (about 92 bits). */
export function newPassword() {
  const A = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 16; i++) s += (i && i % 4 === 0 ? "-" : "") + A[randomInt(A.length)];
  return s;
}

async function kekFor(pass, salt, iter) {
  const base = await C.subtle.importKey("raw", enc.encode(normPass(pass)), "PBKDF2", false, ["deriveKey"]);
  return C.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/** A login's entry: its password's key encrypts {p: private key (PKCS#8), a: admin key (admins only)}. */
export async function makeEntry(pass, pkcs8, adminKey, iter = ITER) {
  const s = rnd(16), iv = rnd(12);
  const body = enc.encode(JSON.stringify(adminKey ? { p: b64(pkcs8), a: b64(adminKey) } : { p: b64(pkcs8) }));
  const k = new Uint8Array(await C.subtle.encrypt({ name: "AES-GCM", iv }, await kekFor(pass, s, iter), body));
  return { s: b64(s), iv: b64(iv), k: b64(k) };
}

/** Opens a login's entry with its password: {pkcs8, adminKey|null}, or null. */
export async function openEntry(e, pass, iter = ITER) {
  try {
    const raw = await C.subtle.decrypt({ name: "AES-GCM", iv: unb64(e.iv) }, await kekFor(pass, unb64(e.s), iter), unb64(e.k));
    const o = JSON.parse(new TextDecoder().decode(raw));
    return { pkcs8: unb64(o.p), adminKey: o.a ? unb64(o.a) : null };
  } catch { return null; }
}

async function aesJson(keyRaw, obj) {
  const key = await C.subtle.importKey("raw", keyRaw, "AES-GCM", false, ["encrypt"]);
  const iv = rnd(12);
  const data = new Uint8Array(await C.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(obj))));
  return { iv: b64(iv), data: b64(data) };
}
export async function openJson(keyRaw, box) {
  const key = await C.subtle.importKey("raw", keyRaw, "AES-GCM", false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await C.subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv) }, key, unb64(box.data))));
}

/** A new keyring for these logins ([{user, pass, admin, email?, lang?}]). Returns {keyring, pkcs8, adminKey}. */
export async function newKeyring(logins, iter = ITER) {
  const kp = await C.subtle.generateKey({ ...RSA, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["encrypt", "decrypt"]);
  const pub = new Uint8Array(await C.subtle.exportKey("spki", kp.publicKey));
  const pkcs8 = new Uint8Array(await C.subtle.exportKey("pkcs8", kp.privateKey));
  const adminKey = rnd(32);
  const users = {}, people = [];
  const now = new Date().toISOString();
  for (const l of logins) {
    users[userId(l.user)] = await makeEntry(l.pass, pkcs8, l.admin ? adminKey : null, iter);
    people.push({ n: normUser(l.user), ...(l.full ? { d: l.full } : {}), e: l.email || "", l: l.lang || "pt", a: !!l.admin, c: now, r: now });
  }
  const keyring = { v: 1, kdf: { name: "PBKDF2", hash: "SHA-256", iter }, alg: "RSA-OAEP-3072-SHA256", pub: b64(pub), users, dir: await aesJson(adminKey, people), upd: now };
  return { keyring, pkcs8, adminKey };
}

/* An encrypted file: "NXL1" | flags (1 = gzip) | key length (2 bytes) | key encrypted with the public key | iv (12) | data. */
export async function sealFile(pubB64, bytes, gzip) {
  const pub = await C.subtle.importKey("spki", unb64(pubB64), RSA, false, ["encrypt"]);
  const fk = rnd(32), iv = rnd(12);
  const wk = new Uint8Array(await C.subtle.encrypt(RSA, pub, fk));
  const key = await C.subtle.importKey("raw", fk, "AES-GCM", false, ["encrypt"]);
  const body = gzip ? gzipSync(Buffer.from(bytes), { level: 9 }) : Buffer.from(bytes);
  const ct = new Uint8Array(await C.subtle.encrypt({ name: "AES-GCM", iv }, key, body));
  const head = Buffer.alloc(7); head.write("NXL1", 0, "latin1"); head[4] = gzip ? 1 : 0; head.writeUInt16BE(wk.length, 5);
  return Buffer.concat([head, Buffer.from(wk), Buffer.from(iv), Buffer.from(ct)]);
}
/** Node-side opener, for tests and checks: the reverse of sealFile. */
export async function openFile(pkcs8, buf) {
  if (buf.toString("latin1", 0, 4) !== "NXL1") throw new Error("not a locked file");
  const gz = buf[4] & 1, n = buf.readUInt16BE(5);
  const priv = await C.subtle.importKey("pkcs8", pkcs8, RSA, false, ["decrypt"]);
  const fk = await C.subtle.decrypt(RSA, priv, buf.subarray(7, 7 + n));
  const key = await C.subtle.importKey("raw", fk, "AES-GCM", false, ["decrypt"]);
  const out = Buffer.from(await C.subtle.decrypt({ name: "AES-GCM", iv: buf.subarray(7 + n, 19 + n) }, key, buf.subarray(19 + n)));
  return gz ? (await import("node:zlib")).gunzipSync(out) : out;
}

/** Splits the built page (finalize.py's NexaPay_Wallet_BR.html) into the parts the login screen needs and the parts it hides. */
export function splitPage(html) {
  const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)];
  const app = styles.reduce((a, m) => (m[1].length > a[1].length ? m : a));
  const ms = html.indexOf('<script type="module">'), me = html.indexOf("</script>\n", ms);
  if (ms < 0 || me < 0) throw new Error("module script not found");
  const js = html.slice(ms + '<script type="module">'.length, me);
  const headStart = html.indexOf("<meta name=\"nexapay-ai-endpoint\"");
  const aiMeta = (html.match(/<meta name="nexapay-ai-endpoint" content="[^"]*" \/>/) || [""])[0];
  const themeHead = html.slice(html.indexOf("<script>/* Appearance: light"), html.indexOf("<link rel=\"preconnect\""));
  const fonts = html.slice(html.indexOf("<link rel=\"preconnect\""), html.indexOf("<style>" + app[1]));
  const bodyTail = html.slice(me + "</script>\n".length, html.lastIndexOf("</body>"));
  if (headStart < 0 || !themeHead || !fonts) throw new Error("page layout changed: update splitPage");
  return { css: app[1], js, aiMeta, themeHead, fonts, bodyTail };
}

/** Points the app's later files at the loader: import("./X.js") becomes globalThis.__nx.run("X.js"). */
export const viaLoader = (code) => code.replace(/import\("\.\/([^"]+\.js)"\)/g, (_, f) => `globalThis.__nx.run(${JSON.stringify(f)})`);

const MEDIA = { ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

async function main() {
  const a = {};
  process.argv.slice(2).forEach((x, i, all) => { if (x.startsWith("--")) a[x.slice(2)] = all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : "1"; });
  for (const k of ["app", "repo", "mag", "site"]) if (!a[k]) { console.error("missing --" + k); process.exit(2); }
  const here = dirname(fileURLToPath(import.meta.url));
  const prevRing = a.prev && join(a.prev, "access/keyring.json");

  // 1. The keyring: kept from the live site, or made once with --init.
  let keyring;
  if (a.init) {
    if (prevRing && existsSync(prevRing) && !a["new-keys"]) { console.error("the site already has keys; --init would lock everyone out (add --new-keys to do it anyway)"); process.exit(2); }
    const LINE = /^Nome:\s*(\S+)\s+Senha:\s*(\S+)\s*$/;
    const have = new Map();
    if (existsSync(a.init)) for (const l of readFileSync(a.init, "utf8").split("\n")) { const x = LINE.exec(l.trim()); if (x) have.set(normUser(x[1]), x[2]); }
    const admins = new Set((a.admins || "").split(",").map(normUser).filter(Boolean));
    const users = (a.users || [...have.keys()].join(",")).split(",").map(normUser).filter(Boolean);
    let made = 0;
    const full = Object.fromEntries((a.full || "").split(",").filter(Boolean).map((x) => { const [u, ...f] = x.split("="); return [normUser(u), f.join("=").trim()]; }));
    const logins = users.map((user) => { let pass = have.get(user); if (!pass) { pass = newPassword(); made++; } return { user, pass, admin: admins.has(user), full: full[user] || "" }; });
    if (!logins.some((l) => l.admin)) { console.error("name at least one admin with --admins"); process.exit(2); }
    if (made) {
      const lines = readFileSync(a.init, "utf8").split("\n").filter((l) => !LINE.test(l.trim()));
      writeFileSync(a.init, lines.join("\n").replace(/\n*$/, "\n") + logins.map((l) => `Nome: ${l.user.padEnd(12)} Senha: ${l.pass}`).join("\n") + "\n", { mode: 0o600 });
    }
    keyring = (await newKeyring(logins, Number(a.iter) || ITER)).keyring;
    console.log(`new keys for ${logins.length} login(s), ${logins.filter((l) => l.admin).length} admin (${made} new password(s), not shown)`);
  } else {
    if (!prevRing || !existsSync(prevRing)) { console.error("no keyring: pass --prev <live site> (or --init the first time)"); process.exit(2); }
    keyring = JSON.parse(readFileSync(prevRing, "utf8"));
  }
  const fp = sha(keyring.pub).slice(0, 12);

  // 2. Encrypt every file the app opens. Unchanged ones keep their name and are copied from the previous site.
  const site = a.site;
  if (existsSync(site)) rmSync(site, { recursive: true });
  for (const d of ["access", "app", "media"]) mkdirSync(join(site, d), { recursive: true });
  const files = {};
  let fresh = 0, reused = 0;
  async function put(logical, bytes, dir, gzip) {
    const name = `${dir}/${sha(`nxl|${fp}|${sha(bytes)}`).slice(0, 24)}.bin`;
    const old = a.prev && join(a.prev, name);
    if (old && existsSync(old)) { copyFileSync(old, join(site, name)); reused++; }
    else { writeFileSync(join(site, name), await sealFile(keyring.pub, bytes, gzip)); fresh++; }
    files[logical] = name;
  }
  const page = splitPage(readFileSync(join(a.app, "NexaPay_Wallet_BR.html"), "utf8"));
  for (const f of readdirSync(a.app).filter((f) => f.endsWith(".js")).sort()) await put(f, Buffer.from(viaLoader(readFileSync(join(a.app, f), "utf8"))), "app", true);
  await put("jose-90-days.html", readFileSync(join(a.repo, "jose-90-days.html")), "app", true);
  await put("nexmagazine.html", Buffer.from(inlinePhotos(readFileSync(join(a.mag, "index.html"), "utf8"), a.mag)), "app", true);
  for (const d of ["audio", "video", "events"]) for (const f of readdirSync(join(a.repo, d)).sort()) {
    if (!MEDIA[extname(f)]) continue;
    await put(`${d}/${f}`, readFileSync(join(a.repo, d, f)), "media", false);
  }
  // Private data, already locked with this site's public key (scripts/lock_private.mjs): copied as it is.
  const priv = join(here, "../private");
  for (const f of existsSync(priv) ? readdirSync(priv).filter((f) => f.endsWith(".bin")).sort() : []) {
    const [, name, key] = /^(.+)\.([0-9a-f]{12})\.bin$/.exec(f) || [];
    if (key !== fp) { console.error(`private/${f} was locked with another site key: run scripts/lock_private.mjs again`); process.exit(2); }
    const buf = readFileSync(join(priv, f)), out = `app/${sha(buf).slice(0, 24)}.bin`;
    writeFileSync(join(site, out), buf); files["private/" + name] = out;
  }
  const types = Object.fromEntries(Object.keys(files).filter((k) => MEDIA[extname(k)]).map((k) => [k, MEDIA[extname(k)]]));
  await put("main", Buffer.from(JSON.stringify({ css: page.css, js: viaLoader(page.js), files, types })), "app", true);
  writeFileSync(join(site, "app/build.json"), JSON.stringify({ v: 1, main: files.main, built: new Date().toISOString() }));
  writeFileSync(join(site, "access/keyring.json"), JSON.stringify(keyring));

  // 3. The login screen, and nothing else in the open.
  const shell = readFileSync(join(here, "site_shell.html"), "utf8")
    .replace("<!--AI_META-->", page.aiMeta).replace("<!--THEME_HEAD-->", page.themeHead.trim()).replace("<!--FONTS-->", page.fonts.trim())
    .replace("<!--THEME_BODY-->", page.bodyTail.trim());
  writeFileSync(join(site, "index.html"), shell);
  writeFileSync(join(site, "robots.txt"), "User-agent: *\nAllow: /$\nDisallow: /\n");
  writeFileSync(join(site, ".nojekyll"), "");

  // 4. Cloudflare Workers: the same files, plus the Worker for the login page and the Claude proxy.
  //    Cloudflare builds every push to gh-pages (Workers Builds); GitHub Pages ignores these files.
  const cf = join(here, "../cloudflare");
  mkdirSync(join(site, "_cf"), { recursive: true });
  copyFileSync(join(cf, "wrangler.jsonc"), join(site, "wrangler.jsonc"));
  copyFileSync(join(cf, "assetsignore"), join(site, ".assetsignore"));
  copyFileSync(join(cf, "_headers"), join(site, "_headers"));
  copyFileSync(join(cf, "worker.js"), join(site, "_cf/worker.js"));
  copyFileSync(join(cf, "audit.js"), join(site, "_cf/audit.js"));
  copyFileSync(join(a.repo, "api/guard.js"), join(site, "_cf/guard.js"));
  const size =(d) => readdirSync(join(site, d)).reduce((s, f) => s + statSync(join(site, d, f)).size, 0);
  console.log(`site in ${site}: ${Object.keys(files).length} files locked (${fresh} new, ${reused} reused), app ${(size("app") / 1e6).toFixed(1)} MB, media ${(size("media") / 1e6).toFixed(1)} MB, ${Object.keys(keyring.users).length} login(s)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => { console.error(e.stack || e); process.exit(1); });
