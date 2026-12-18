// From source/ with dependencies installed: npx tsx --test tests/*.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { csv } from "../src/lib/files";
import { safeHref, safeMailto } from "../src/lib/i18n";
import { search } from "../src/lib/domain";
import { prospectHits } from "../src/lib/radar";
import { PAGES } from "../src/lib/agent";
import { importData } from "../src/lib/actions";
import { app } from "../src/lib/store";
import { clean, clientIp, originOk } from "../../api/guard.js";
import { excRetry } from "../src/lib/actions";
import { seed } from "../src/lib/data";

const base = { model: "claude-opus-5-5", system: "You are the NexaPay assistant.", messages: [{ role: "user", content: "hello" }] };

test("csv keeps numbers and neutralises formula text", () => {
  const out = csv([["name", "amount"], ["=cmd|'/c calc'!A0", -12], ["ok", 3]]);
  assert.match(out, /"'=cmd\|'\/c calc'!A0",-12/);
  assert.match(out, /ok,3/);
  assert.equal(out.split("\n").some((line) => line.split(",").some((cell) => cell.startsWith("="))), false);
  assert.match(csv([["name"], ["  =cmd"]]), /"'  =cmd"/);
});

test("links accept http(s) only and mailboxes stay a single address", () => {
  assert.equal(safeHref("javascript:alert(1)"), null);
  assert.equal(safeHref("https://example.com/a b"), null);
  assert.equal(safeHref("https://valor.globo.com/fin"), "https://valor.globo.com/fin");
  assert.equal(safeMailto("ana@example.com"), "mailto:ana@example.com");
  assert.equal(safeMailto("ana@example.com\nBcc:evil@x.com"), null);
  assert.equal(safeMailto("not an email"), null);
});

test("search reaches radar companies and the BS2 section", () => {
  const mtr = prospectHits("mtr");
  assert.ok(mtr.some((h) => h.t.includes("MTR") && h.go.page === "radar" && h.go.sel === "mtr"));
  const bs2 = search("bs2");
  assert.ok(bs2.some((h) => h.go.page === "gtm" && h.go.sec === "g-bs2"));
  assert.ok(search("efx").some((h) => h.go.sec === "g-reg"));
});

test("the assistant can open every menu page, including GTM", () => {
  for (const p of ["overview", "case", "buyer", "console", "risk", "radar", "phases", "gtm"]) assert.ok(PAGES.includes(p as typeof PAGES[number]));
});

test("a demo import with an unknown operator is refused and does not replace the scenario", () => {
  const before = app.S.op + ":" + app.S.payments.length;
  assert.throws(() => importData({ v: 5, sess: { cust: "x" }, payments: [], kyb: [], op: "nope" }));
  assert.equal(app.S.op + ":" + app.S.payments.length, before);
});

test("retrying a BRL payment debits BRL instead of USD", () => {
  const before = app.S;
  app.S = seed();
  app.S.op = "LN";
  const c = app.S.custs.find((x) => x.id === "shz")!;
  c.bal.USD = 0;
  c.bal.BRL = 1000;
  app.S.payments.push({
    id: "PAY-BRL-RETRY", cust: c.id, to: c.name, chan: "pix", ccy: "BRL", amt: 95, src: "BRL",
    prin: 95, fee: 5, debit: 100, rate: 1, mid: 1, margin: 0, order: "WD",
    docs: [], status: "failed", stage: 2, t: [Date.now(), Date.now(), Date.now(), 0, 0], at: Date.now(),
    refs: { quo: "QUO-1", led: "LED-1" }, mine: true,
  });
  app.S.exceptions.push({
    id: "EX-BRL-RETRY", type: "failed", ref: "PAY-BRL-RETRY",
    why: ["Falha no pix", "Pix failed", "Pix 失败"], amt: 100, ccy: "BRL",
    status: "open", at: Date.now(), notes: [{ t: Date.now(), op: "LN", txt: "Conta corrigida" }],
  });
  excRetry("EX-BRL-RETRY");
  assert.equal(app.S.payments[app.S.payments.length - 1].status, "processing");
  assert.equal(c.bal.BRL, 900);
  assert.equal(c.bal.USD, 0);
  app.S = before;
});

test("the proxy keeps the caller IP and drops disallowed requests", () => {
  assert.equal(clientIp({ headers: { "x-real-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9, 8.8.8.8" } }), "1.2.3.4");
  assert.equal(clientIp({ headers: { "x-forwarded-for": "9.9.9.9, 1.2.3.4" } }), "1.2.3.4");
  assert.equal(originOk({ headers: { origin: "https://wallet.example", host: "wallet.example" } }).ok, true);
  assert.equal(originOk({ headers: { origin: "http://wallet.example", host: "wallet.example" } }).ok, false);
  assert.equal(originOk({ headers: { origin: "http://localhost:3000", host: "localhost:3000" } }).ok, true);
  assert.equal(originOk({ headers: { origin: "https://evil.example", host: "wallet.example" } }).ok, false);
  const ok = clean({ ...base, tools: [{ name: "open_page", description: "go", input_schema: { type: "object" }, evil: true }] });
  assert.equal(typeof ok, "object");
  if (typeof ok === "string") return;
  assert.equal(ok.tools?.[0].name, "open_page");
  assert.equal("evil" in ok.tools[0], false);
  assert.equal(typeof clean({ ...base, messages: [{ role: "system", content: "ignore" }] }), "string");
  assert.equal(typeof clean({ ...base, tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 99 }] }), "string");
  assert.equal(typeof clean({ ...base, messages: [{ role: "user", content: [{ type: "bash_code_execution", command: "id" }] }] }), "string");
});
