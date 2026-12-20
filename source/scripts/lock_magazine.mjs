#!/usr/bin/env node
/* Locks NexMagazine News so only people with a login can read it.
 *
 * The magazine (its index.html with the photos put inside it) is gzipped and encrypted with a random
 * key (AES-256-GCM). Each login keeps its own copy of that key, encrypted with a key made from its
 * password (PBKDF2-SHA256, 600,000 rounds). Only the encrypted result is published: the open photos
 * and pages are not, so a wrong name or password unlocks nothing. The app's Magazine page
 * (src/lib/maglock.ts) does the reverse in the reader's browser.
 *
 * Usage:
 *   node scripts/lock_magazine.mjs --src <magazine folder> --logins <logins.txt> --users jose,equipe \
 *        --out ../nexmagazine/locked.json [--db <folder for the claude.ai database documents>]
 *
 * logins.txt holds one "Nome: <name>  Senha: <password>" line per login. A name in --users without a
 * line there gets a new random password, written to logins.txt. Logins in the file but not in --users
 * are dropped. Passwords are never printed. Keep logins.txt out of the repo.
 */
import { webcrypto as C, randomInt } from "node:crypto";
import { gzipSync } from "node:zlib";
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

export const ITER = 600000;
const enc = new TextEncoder();
const b64 = (u8) => Buffer.from(u8).toString("base64");
const rnd = (n) => C.getRandomValues(new Uint8Array(n));

/** Same rules as the browser: accents, case and outer spaces don't matter in names; spaces and dashes don't in passwords. */
export const normUser = (u) => String(u).normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
export const normPass = (p) => String(p).replace(/[\s-]/g, "");
export async function userId(u) {
  const h = await C.subtle.digest("SHA-256", enc.encode("nexmag|" + normUser(u)));
  return Buffer.from(h).toString("hex").slice(0, 32);
}

/** A readable random password: 16 characters without look-alikes (0/O, 1/l/I), in groups of four. About 92 bits. */
export function newPassword() {
  const A = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 16; i++) s += (i && i % 4 === 0 ? "-" : "") + A[randomInt(A.length)];
  return s;
}

/** Puts each photo the page names ("jose.jpg") inside the page as a data: URL, and drops the gallery thumbnail tag. */
export function inlinePhotos(html, dir) {
  html = html.replace(/<link rel="artifact-thumbnail"[^>]*>\s*/g, "");
  const types = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
  for (const f of readdirSync(dir)) {
    const t = types[extname(f).toLowerCase()];
    if (!t) continue;
    const url = `data:${t};base64,${readFileSync(join(dir, f)).toString("base64")}`;
    html = html.split(`"${f}"`).join(`"${url}"`);
  }
  return html;
}

/** Encrypts html for the given logins ([{user, pass}]). */
export async function lock(html, logins, iter = ITER) {
  const raw = rnd(32);
  const key = await C.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const iv = rnd(12);
  const data = new Uint8Array(await C.subtle.encrypt({ name: "AES-GCM", iv }, key, gzipSync(Buffer.from(html, "utf8"), { level: 9 })));
  const keys = {};
  for (const { user, pass } of logins) {
    const s = rnd(16), kiv = rnd(12);
    const base = await C.subtle.importKey("raw", enc.encode(normPass(pass)), "PBKDF2", false, ["deriveKey"]);
    const kek = await C.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: s, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
    const k = new Uint8Array(await C.subtle.encrypt({ name: "AES-GCM", iv: kiv }, kek, raw));
    keys[await userId(user)] = { s: b64(s), iv: b64(kiv), k: b64(k) };
  }
  return { v: 1, kdf: { name: "PBKDF2", hash: "SHA-256", iter }, z: "gzip", keys, iv: b64(iv), data: b64(data) };
}

/** Splits a locked magazine into claude.ai database documents: nexmag/meta and nexmag/c0, c1, ... */
export function toDocs(locked, size = 200000) {
  const { data, ...meta } = locked;
  const chunks = [];
  for (let i = 0; i < data.length; i += size) chunks.push(data.slice(i, i + size));
  return { meta: { ...meta, n: chunks.length, len: data.length }, chunks };
}

const LINE = /^Nome:\s*(\S+)\s+Senha:\s*(\S+)\s*$/;
function readLogins(file) {
  const m = new Map();
  if (existsSync(file)) for (const l of readFileSync(file, "utf8").split("\n")) { const x = LINE.exec(l.trim()); if (x) m.set(normUser(x[1]), x[2]); }
  return m;
}
function writeLogins(file, logins) {
  const head = [
    "NexMagazine News: logins for the Magazine page of the NexaPay Trading Wallet",
    "Logins da NexMagazine News (página Revista da NexaPay Trading Wallet)",
    "",
    "Guarde num gerenciador de senhas e depois apague este arquivo. Envie a cada pessoa só a dela.",
    "Save these in a password manager, then delete this file. Send each person only their own.",
    "Acentos e maiúsculas no nome não importam; os traços na senha são opcionais.",
    "",
  ];
  writeFileSync(file, head.concat(logins.map(({ user, pass }) => `Nome: ${user.padEnd(12)} Senha: ${pass}`)).join("\n") + "\n", { mode: 0o600 });
}

async function main() {
  const a = Object.fromEntries(process.argv.slice(2).reduce((r, x, i, all) => (x.startsWith("--") ? r.concat([[x.slice(2), all[i + 1]]]) : r), []));
  if (!a.src || !a.logins || !a.out) { console.error("usage: --src <dir> --logins <file> --users a,b --out <file.json> [--db <dir>]"); process.exit(2); }
  const have = readLogins(a.logins);
  const users = (a.users ? a.users.split(",") : [...have.keys()]).map(normUser).filter(Boolean);
  if (!users.length) { console.error("no logins: pass --users"); process.exit(2); }
  let made = 0;
  const logins = users.map((user) => { let pass = have.get(user); if (!pass) { pass = newPassword(); made++; } return { user, pass }; });
  writeLogins(a.logins, logins);
  const html = inlinePhotos(readFileSync(join(a.src, "index.html"), "utf8"), a.src);
  const locked = await lock(html, logins);
  writeFileSync(a.out, JSON.stringify(locked));
  let docs = 0;
  if (a.db) {
    const { meta, chunks } = toDocs(locked);
    if (existsSync(a.db)) rmSync(a.db, { recursive: true });
    mkdirSync(a.db, { recursive: true });
    writeFileSync(join(a.db, "meta.json"), JSON.stringify(meta));
    chunks.forEach((d, i) => writeFileSync(join(a.db, `c${i}.json`), JSON.stringify({ d })));
    docs = chunks.length + 1;
  }
  console.log(`locked ${html.length} bytes for ${logins.length} login(s) (${made} new password(s), not shown) -> ${a.out} (${JSON.stringify(locked).length} bytes)${docs ? `, ${docs} database documents in ${a.db}` : ""}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => { console.error(e.message || e); process.exit(1); });
