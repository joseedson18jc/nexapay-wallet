import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error plain ESM script without types
import { newKeyring, openEntry as nodeOpen, sealFile, openFile, viaLoader, userId as nodeId, splitPage } from "../scripts/lock_site.mjs";
import {
  addPerson, ghApply, GhError, makeEntry, mailLinks, newPassword, openEntry, readPeople, removePerson, resetPassword,
  suggestLogin, unlockAdmin, userId, validLogin, welcomeEmail, type Keyring,
} from "../src/lib/access";

const ITER = 1000; // the site uses 600,000; few rounds keep the test fast
const PW = { jose: "Abcd-efgh-JKLM-2345", equipe: "zzzz-yyyy-xxxx-wwww" };
const ring0 = async () => (await newKeyring([{ user: "jose", pass: PW.jose, admin: true, full: "José" }, { user: "equipe", pass: PW.equipe, admin: false }], ITER)) as { keyring: Keyring; pkcs8: Uint8Array; adminKey: Uint8Array };

test("ids and passwords match between the lock script and the browser", async () => {
  assert.equal(await userId("José "), nodeId("jose"));
  assert.match(newPassword(), /^[a-km-zA-HJ-NP-Z2-9]{4}(-[a-km-zA-HJ-NP-Z2-9]{4}){3}$/);
  assert.equal(suggestLogin("Maria da Silva"), "maria.silva");
  assert.equal(suggestLogin("Wéi"), "wei");
  assert.ok(validLogin("maria.silva") && !validLogin("a") && !validLogin("maria silva"));
});

test("only an admin's password unlocks the access manager", async () => {
  const { keyring, pkcs8 } = await ring0();
  assert.ok(!JSON.stringify(keyring).includes("jose"), "no names in the open");
  const a = await unlockAdmin(keyring, "JOSÉ", "abcd efgh JKLM 2345".replace(/^a/, "A"));
  assert.ok(a);
  assert.deepEqual([...a!.pkcs8], [...pkcs8]);
  assert.equal(await unlockAdmin(keyring, "jose", PW.equipe), null);
  assert.equal(await unlockAdmin(keyring, "equipe", PW.equipe), null, "a team login is not an admin");
  assert.equal(await unlockAdmin(keyring, "maria", PW.jose), null);
  const people = await readPeople(keyring, a!);
  assert.deepEqual(people.map((p) => [p.n, p.a, p.d]), [["jose", true, "José"], ["equipe", false, undefined]]);
});

test("adding, resetting and removing people", async () => {
  const { keyring, pkcs8 } = await ring0();
  const a = (await unlockAdmin(keyring, "jose", PW.jose))!;
  const c = await addPerson(keyring, a, { login: "Maria.Silva", full: "Maria da Silva", email: "maria@example.com", lang: "en", admin: false });
  assert.ok(c.password);
  const e = c.ring.users[await userId("maria.silva")];
  const o = await nodeOpen(e, c.password, ITER);
  assert.deepEqual([...o.pkcs8], [...pkcs8], "the new login opens the site's key");
  assert.equal(o.adminKey, null, "and is not an admin");
  assert.equal((await readPeople(c.ring, a)).find((p) => p.n === "maria.silva")?.e, "maria@example.com");
  await assert.rejects(addPerson(c.ring, a, { login: "maria.silva", full: "", email: "x@y.z", lang: "pt", admin: false }), /exists/);

  const r = await resetPassword(c.ring, a, "maria.silva");
  const e2 = r.ring.users[await userId("maria.silva")];
  assert.equal(await openEntry(e2, c.password!, ITER), null, "the old password stops working");
  assert.ok(await openEntry(e2, r.password!, ITER));
  assert.equal(r.person!.l, "en", "the person keeps their language");

  const admin2 = await addPerson(r.ring, a, { login: "lu", full: "Lu", email: "lu@example.com", lang: "zh", admin: true });
  assert.ok((await unlockAdmin(admin2.ring, "lu", admin2.password!))?.adminKey, "a new admin gets the admin key");
  const gone = await removePerson(admin2.ring, a, "maria.silva");
  assert.equal(gone.ring.users[await userId("maria.silva")], undefined);
  assert.equal(gone.people.length, 3);
  const onlyJose = await removePerson((await removePerson(gone.ring, a, "lu")).ring, a, "equipe");
  await assert.rejects(removePerson(onlyJose.ring, a, "jose"), /last-admin/);
});

test("an entry made in the browser opens in the lock script, and back", async () => {
  const { pkcs8, adminKey } = await ring0();
  const e = await makeEntry("pass-word-1234", pkcs8, adminKey, ITER);
  const o = await nodeOpen(e, "password1234", ITER);
  assert.deepEqual([...o.adminKey], [...adminKey]);
});

test("locked files open with the site's key, and the loader takes the app's imports", async () => {
  const { keyring, pkcs8 } = await ring0();
  const js = Buffer.from('var a=1;import("./Buyer.2c304e96.js").then(()=>1);'.repeat(40));
  const sealed = await sealFile(keyring.pub, js, true);
  assert.equal(sealed.toString("latin1", 0, 4), "NXL1");
  assert.ok(!sealed.includes(Buffer.from("Buyer")), "nothing readable");
  assert.equal((await openFile(pkcs8, sealed)).toString(), js.toString());
  const mp3 = Buffer.from([1, 2, 3, 255, 0, 9]);
  assert.deepEqual([...(await openFile(pkcs8, await sealFile(keyring.pub, mp3, false)))], [...mp3]);
  assert.equal(viaLoader('x=import("./Buyer.2c304e96.js")'), 'x=globalThis.__nx.run("Buyer.2c304e96.js")');
});

test("the built page splits into login-screen parts and hidden parts", () => {
  const html = '<!DOCTYPE html>\n<html><head><meta name="nexapay-ai-endpoint" content="" />\n<script>/* Appearance: light x */</script>\n<style>#nxp-theme{}</style>\n'
    + '<link rel="preconnect" href="https://fonts.googleapis.com"><style>.app{color:red}.lots{}</style>\n</head>\n<body>\n<div id="root"></div>\n'
    + '<script type="module">console.log(1)</script>\n<script>/* Appearance switch */</script>\n</body>\n</html>\n';
  const p = splitPage(html);
  assert.equal(p.css, ".app{color:red}.lots{}");
  assert.equal(p.js, "console.log(1)");
  assert.ok(p.themeHead.includes("Appearance: light") && p.themeHead.includes("#nxp-theme"));
  assert.ok(p.bodyTail.includes("Appearance switch"));
});

test("the welcome e-mail carries the address, login and password, in each language", () => {
  for (const lang of ["pt", "en", "zh"] as const) {
    const m = welcomeEmail({ full: "Maria da Silva", login: "maria.silva", password: "Abcd-efgh-JKLM-2345", lang, site: "https://x.github.io/nexapay-wallet/", from: "José" });
    for (const s of ["https://x.github.io/nexapay-wallet/", "maria.silva", "Abcd-efgh-JKLM-2345", "Maria", "José"]) assert.ok(m.body.includes(s), lang + " " + s);
    const l = mailLinks("maria@example.com", m);
    assert.ok(l.gmail.startsWith("https://mail.google.com/mail/?") && l.gmail.includes("maria%40example.com"));
    assert.ok(decodeURIComponent(l.mailto).includes("Abcd-efgh-JKLM-2345"));
  }
});

test("saving to GitHub retries once when someone saved in between", async () => {
  const { keyring } = await ring0();
  const a = (await unlockAdmin(keyring, "jose", PW.jose))!;
  let live = keyring, sha = "s1", puts = 0, firstPut = true;
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (!init?.method) return new Response(JSON.stringify({ sha, content: Buffer.from(JSON.stringify(live)).toString("base64"), encoding: "base64" }), { status: 200 });
    puts++;
    const body = JSON.parse(String(init.body));
    if (firstPut) { firstPut = false; sha = "s2"; return new Response("{}", { status: 409 }); }
    assert.equal(body.sha, "s2");
    assert.equal(body.branch, "gh-pages");
    assert.ok(!body.message.includes("maria"), "commit messages name no one");
    live = JSON.parse(Buffer.from(body.content, "base64").toString());
    return new Response(JSON.stringify({ content: { sha: "s3" } }), { status: 200 });
  }) as typeof fetch;
  try {
    const g = { owner: "o", repo: "r", branch: "gh-pages", path: "access/keyring.json" };
    const c = await ghApply("t", g, (r) => addPerson(r, a, { login: "maria", full: "Maria", email: "m@x.io", lang: "pt", admin: false }), "Update access list");
    assert.equal(puts, 2);
    assert.ok(live.users[await userId("maria")]);
    assert.ok(await openEntry(live.users[await userId("maria")], c.password!, ITER));
    globalThis.fetch = (async () => new Response("{}", { status: 401 })) as unknown as typeof fetch;
    await assert.rejects(ghApply("t", g, (r) => removePerson(r, a, "maria"), "x"), (e: unknown) => e instanceof GhError && e.kind === "token");
  } finally { globalThis.fetch = realFetch; }
});
