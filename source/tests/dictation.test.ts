// From source/ with dependencies installed: npx tsx --test tests/dictation.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createDictation, spoken, type DictError, type Phase, type Recognizer } from "../src/lib/dictation";

const res = (...p: [string, boolean][]) => p.map(([transcript, isFinal]) => ({ isFinal, 0: { transcript } }));
function setup(text = "", max?: number) {
  const recs: Recognizer[] = [], errs: DictError[] = [], calls: string[] = [], f = { text, phase: "idle" as Phase };
  class Fake implements Recognizer {
    lang = ""; continuous = false; interimResults = false; onstart = null; onend = null; onresult = null; onerror = null;
    constructor() { recs.push(this); }
    start() { calls.push("start"); } stop() { calls.push("stop"); } abort() { calls.push("abort"); }
  }
  const d = createDictation({ Rec: () => Fake, get: () => f.text, set: (t) => { f.text = t; }, onPhase: (p) => { f.phase = p; }, onError: (e) => { errs.push(e); }, max });
  const say = (...p: [string, boolean][]) => recs[recs.length - 1].onresult?.({ results: res(...p) });
  return { d, f, recs, errs, calls, say };
}

test("words appear while speaking and are corrected in place, after what was typed", () => {
  const { d, f, recs, say } = setup("Olá.");
  d.start("pt-BR"); assert.equal(f.phase, "starting"); recs[0].onstart?.(); assert.equal(f.phase, "on");
  say(["qual o", false]); assert.equal(f.text, "Olá. qual o");
  say(["qual é o limite", true]); assert.equal(f.text, "Olá. qual é o limite");
  say(["qual é o limite", true], [" hoje", false]); assert.equal(f.text, "Olá. qual é o limite hoje");
});
test("a withdrawn guess leaves the field as it was", () => {
  const { d, f, say } = setup("Hi"); d.start("en-US"); say(["um", false]); say(["", false]); assert.equal(f.text, "Hi");
});
test("Chinese is joined without spaces", () => assert.equal(spoken(res(["你好", true], ["今天", true]), 0, "zh-CN"), "你好今天"));
test("Android's repeated growing phrases are not duplicated", () => assert.equal(spoken(res(["send", true], ["send the", true], ["send the PDF", true]), 0, "en-US"), "send the PDF"));
test("an edit by hand during dictation is kept, and the next phrase follows it", () => {
  const { d, f, say } = setup(); d.start("en-US"); say(["pay fifty", false]); f.text = "pay 50";
  say(["pay fifty", true]); assert.equal(f.text, "pay 50");
  say(["pay fifty", true], ["today", true]); assert.equal(f.text, "pay 50 today");
});
test("after sending, late words do not land in the cleared field", () => {
  const { d, f, recs, calls } = setup(); d.start("en-US"); const late = recs[0].onresult!;
  late({ results: res(["hello", false]) }); f.text = ""; d.cancel(); late({ results: res(["hello there", true]) });
  assert.equal(f.text, ""); assert.equal(f.phase, "idle"); assert.ok(calls.includes("abort"));
});
test("stop waits for the last words; a second stop ends at once", () => {
  const { d, f, recs, say, calls } = setup(); d.start("en-US"); d.stop(); say(["done", true]); assert.equal(f.text, "done"); recs[0].onend?.(); assert.equal(f.phase, "idle");
  d.start("en-US"); d.stop(); d.stop(); assert.equal(f.phase, "idle"); assert.equal(calls.at(-1), "abort");
});
test("only one field listens at a time", () => {
  const a = setup(), b = setup(); a.d.start("en-US"); b.d.start("en-US"); assert.equal(a.f.phase, "idle"); assert.equal(b.f.phase, "starting"); b.d.cancel();
});
test("the field limit is respected", () => {
  const { d, f, errs, say } = setup("abc", 6); d.start("en-US"); say(["defgh", true]); assert.equal(f.text, "abc de"); assert.deepEqual(errs, ["full"]); assert.equal(f.phase, "idle");
});
test("a blocked microphone is reported, silence is not", () => {
  const { d, f, errs, recs } = setup(); d.start("en-US"); recs[0].onerror?.({ error: "not-allowed" }); d.start("en-US"); recs[1].onerror?.({ error: "no-speech" });
  assert.deepEqual(errs, ["blocked"]); assert.equal(f.phase, "idle");
});
