import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error plain ESM script without types
import { lock, toDocs, newPassword } from "../scripts/lock_magazine.mjs";
import { unlockKey, openMagazine, userId, type Locked } from "../src/lib/maglock";

const HTML = "<!DOCTYPE html><title>NexaPay Weekly</title><p>Olá, time! São Paulo 🎉</p>".repeat(50);
const ITER = 2000; // the real magazine uses 600,000; few rounds keep the test fast

test("the right login opens the magazine; a wrong password or unknown name does not", async () => {
  const L: Locked = await lock(HTML, [{ user: "jose", pass: "Abcd-efgh-JKLM-2345" }, { user: "equipe", pass: "zzzz-yyyy-xxxx-wwww" }], ITER);
  assert.equal(Object.keys(L.keys).length, 2);
  assert.ok(!JSON.stringify(L).includes("NexaPay Weekly"), "nothing readable in the locked file");

  const k = await unlockKey(L, "José ", "abcd efgh JKLM 2345".replace(/^a/, "A")); // accents/case in name, spaces for dashes
  assert.ok(k);
  assert.equal(await openMagazine(L, k!), HTML);

  assert.equal(await unlockKey(L, "jose", "Abcd-efgh-JKLM-2346"), null);
  assert.equal(await unlockKey(L, "jose", "abcd-efgh-jklm-2345"), null, "password case matters");
  assert.equal(await unlockKey(L, "maria", "Abcd-efgh-JKLM-2345"), null);
  assert.equal(await unlockKey(L, "equipe", "Abcd-efgh-JKLM-2345"), null, "one login's password doesn't open another");
  const k2 = await unlockKey(L, "EQUIPE", "zzzzyyyyxxxxwwww");
  assert.ok(k2);
  assert.equal(await openMagazine(L, k2!), HTML);
});

test("database chunks put back together give the same locked magazine", async () => {
  const L: Locked = await lock(HTML, [{ user: "a", pass: "b" }], ITER);
  const { meta, chunks } = toDocs(L, 100);
  assert.equal(meta.n, chunks.length);
  assert.ok(!("data" in meta));
  const back = { ...meta, data: chunks.join("") } as unknown as Locked;
  const k = await unlockKey(back, "a", "b");
  assert.equal(await openMagazine(back, k!), HTML);
});

test("passwords are 16 characters without look-alikes, and names map to stable ids", async () => {
  const p = newPassword();
  assert.match(p, /^[a-km-zA-HJ-NP-Z2-9]{4}(-[a-km-zA-HJ-NP-Z2-9]{4}){3}$/);
  assert.notEqual(newPassword(), p);
  assert.equal(await userId("José"), await userId(" jose"));
  assert.notEqual(await userId("jose"), await userId("equipe"));
});
