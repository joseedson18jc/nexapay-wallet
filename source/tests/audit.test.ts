import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { pbkdf2Sync } from "node:crypto";
import { readFileSync } from "node:fs";
// @ts-expect-error plain ESM script without types
import { newKeyring, normPass, userId } from "../scripts/lock_site.mjs";
// @ts-expect-error plain ESM script without types
import { audit, resetAudit } from "../cloudflare/audit.js";
import { scrub } from "../src/lib/audit";

const SITE = "https://site.test", ITER = 1000;
const PW = { jose: "Abcd-efgh-JKLM-2345", equipe: "zzzz-yyyy-xxxx-wwww" } as const;

/** Cloudflare D1's calls over an in-memory SQLite, with the real schema. */
function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../cloudflare/schema.sql", import.meta.url), "utf8"));
  const stmt = (sql: string, args: any[] = []) => ({
    bind: (...a: any[]) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    first: async () => db.prepare(sql).get(...args) ?? null,
    run: async () => ({ results: db.prepare(sql).all(...args) }),
  });
  return { db, prepare: (sql: string) => stmt(sql), batch: async (s: any[]) => { const out = []; for (const x of s) out.push(await x.all()); return out; } };
}

let env: any, ring: any;
beforeEach(async () => {
  resetAudit();
  ring = (await newKeyring([{ user: "jose", pass: PW.jose, admin: true, full: "José M" }, { user: "equipe", pass: PW.equipe, admin: false, full: "Equipe" }], ITER)).keyring;
  env = { AUDIT: d1(), ASSETS: { fetch: async () => new Response(JSON.stringify(ring)) } };
});
const call = async (method: string, path: string, body?: unknown, token = "", origin = SITE) => {
  const r: Response = await audit(new Request(SITE + "/api/audit" + path, { method, headers: { Origin: origin, "CF-Connecting-IP": "9.9.9.9", ...(token && { Authorization: "Bearer " + token }) }, body: body ? JSON.stringify(body) : undefined }), env);
  return { status: r.status, body: await r.json() as any };
};
const kek = (user: keyof typeof PW, pass: string = PW[user]) => pbkdf2Sync(normPass(pass), Buffer.from(ring.users[userId(user)].s, "base64"), ITER, 32, "sha256").toString("base64");
const login = async (user: keyof typeof PW) => (await call("POST", "/login", { id: userId(user), name: user, kek: kek(user), keep: 1 })).body.token as string;

test("only the right password makes a sign-in, and its key is not stored", async () => {
  assert.equal((await call("POST", "/login", { id: userId("jose"), name: "jose", kek: kek("jose", "wrong") })).status, 403);
  assert.equal((await call("POST", "/login", { id: userId("jose"), name: "equipe", kek: kek("equipe") })).status, 403, "one person's password can't sign another in");
  assert.equal((await call("POST", "/login", { id: userId("jose"), name: "outro", kek: kek("jose") })).status, 403, "the name must match the login");
  const token = await login("jose");
  assert.match(token, /^[0-9a-f]{64}$/);
  const dump = JSON.stringify(["people", "sessions", "events"].map((t) => env.AUDIT.db.prepare("SELECT * FROM " + t).all()));
  assert.ok(!dump.includes(token) && !dump.includes(kek("jose")));
});

test("another site can't write to the trail", async () => {
  assert.equal((await call("POST", "/fail", { id: userId("jose") }, "", "https://evil.test")).status, 403);
});

test("only admins read the trail", async () => {
  const team = await login("equipe");
  assert.equal((await call("GET", "/people", undefined, team)).status, 403);
  assert.equal((await call("GET", "/log", undefined, team)).status, 403);
  assert.equal((await call("GET", "/visits?uid=" + userId("jose"), undefined, team)).status, 403);
  assert.equal((await call("GET", "/log")).status, 401);
});

test("online state, sign-ins, attempts and actions, with a resend counted once", async () => {
  const team = await login("equipe");
  await login("equipe");
  await call("POST", "/fail", { id: userId("equipe") });
  const ev = [{ n: "a-1", k: "click", p: "fx", l: "Baixar", d: "", ago: 5 }, { n: "a-2", k: "payment", p: "fx", l: "Pix pago", d: "R$ 10", ago: 1 }, { n: "a-3", k: "made-up", p: "", l: "", d: "", ago: 0 }];
  await call("POST", "/events", { vis: 1, ev }, team);
  await call("POST", "/events", { vis: 1, ev }, team);
  const admin = await login("jose");
  const { people } = (await call("GET", "/people", undefined, admin)).body, p = people.find((x: any) => x.name === "equipe");
  assert.equal(people.length, 2);
  assert.deepEqual([p.full, p.state, p.logins, p.fails], ["Equipe", "on", 2, 1]);
  const each = (await call("GET", "/visits?uid=" + userId("equipe"), undefined, admin)).body.visits;
  assert.equal(each.length, 2);
  assert.ok(each[0].t0 >= each[1].t0 && !("tok" in each[0]), "every time in, never the token");
  const log = async (q: string) => (await call("GET", "/log?" + q, undefined, admin)).body;
  assert.equal((await log("uid=" + userId("equipe") + "&kind=click,payment")).rows.length, 2);
  assert.equal((await log("q=pix")).rows[0].detail, "R$ 10");
  const one = await log("limit=1"), two = await log("limit=1&before=" + one.next);
  assert.notEqual(one.rows[0].id, two.rows[0].id);
});

test("coming back while still signed in counts as another time in; a reload doesn't", async () => {
  const team = await login("equipe"), admin = await login("jose"), beat = () => call("POST", "/events", { vis: 1, ev: [] }, team);
  const me = async () => (await call("GET", "/people", undefined, admin)).body.people.find((x: any) => x.uid === userId("equipe"));
  await beat();
  assert.deepEqual([(await me()).visits, (await me()).logins], [1, 1]);
  env.AUDIT.db.exec("UPDATE sessions SET seen = seen - 400000; UPDATE visits SET t0 = t0 - 400000, seen = seen - 400000");
  await beat(); await beat();
  assert.deepEqual([(await me()).visits, (await me()).logins], [2, 1]);
  const list = (await call("GET", "/visits?uid=" + userId("equipe"), undefined, admin)).body.visits;
  assert.deepEqual(list.map((x: any) => x.pw), [0, 1]);
  assert.ok(list[1].seen < list[0].t0, "the first time in keeps its own end");
});

test("made-up wrong passwords can't flood one login", async () => {
  for (let i = 0; i < 15; i++) await call("POST", "/fail", { id: userId("equipe") });
  const admin = await login("jose");
  assert.equal((await call("GET", "/people", undefined, admin)).body.people.find((x: any) => x.name === "equipe").fails, 10);
});

test("signing out, going quiet or losing access ends 'online'", async () => {
  const team = await login("equipe"), admin = await login("jose");
  const state = async () => (await call("GET", "/people", undefined, admin)).body.people.find((x: any) => x.uid === userId("equipe")).state;
  await call("POST", "/events", { vis: 0, ev: [] }, team);
  assert.equal(await state(), "away");
  env.AUDIT.db.exec("UPDATE sessions SET seen = seen - 80000 WHERE admin = 0");
  assert.equal(await state(), "off");
  await call("POST", "/events", { vis: 1, ev: [] }, team);
  assert.equal(await state(), "on");
  await call("POST", "/events", { vis: -1, ev: [] }, team);
  assert.equal(await state(), "off", "closing the tab ends it at once");
  await call("POST", "/events", { vis: 1, ev: [] }, team);
  await call("POST", "/events", { vis: null, ev: [] }, team);
  assert.equal(await state(), "on", "a second tab in the background doesn't hide the one in front");
  await call("POST", "/logout", {}, team);
  assert.equal(await state(), "off");
  assert.equal((await call("POST", "/events", { vis: 1, ev: [] }, team)).status, 401);
  const again = await login("equipe");
  delete ring.users[userId("equipe")];
  resetAudit();
  assert.equal((await call("POST", "/events", { vis: 1, ev: [] }, again)).status, 401);
});

test("passwords, keys and tokens are masked; ordinary text is not", () => {
  for (const s of ["Abcd-efgh-JKLM-2345", "AbcdefghJKLM2345", "Abcd efgh JKLM 2345", "abcdEFGHjkmnPQRS", "sk-ant-api03-abcdefgh12345", "github_pat_11ABCDEF0abcdef", "0123456789abcdef0123456789abcdef"]) assert.equal(scrub("x " + s + " y"), "x ••• y");
  for (const s of ["Casa Nova para todo mundo", "contabilidade fiscal", "CNPJ 12.345.678/0001-90", "R$ 1.234.567,89", "Pagar fornecedor-de-Shenzhen 2026-12-24", "nexapay-relatorio-2026-12.csv", "https://www.nxpaylatam.app/#payments"]) assert.equal(scrub(s), s);
});
