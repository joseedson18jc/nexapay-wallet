// From source/ with dependencies installed: npx tsx --test tests/captions.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { capLines, sentences } from "../src/lib/captions";
import { NARR } from "../src/lib/narration";

test("a title such as Ms. does not end the sentence", () => {
  assert.deepEqual(sentences("This is the report for CEO Ms. Wei Duan. The question is simple."), ["This is the report for CEO Ms. Wei Duan.", " The question is simple."]);
});

test("decimals stay on one line", () => {
  assert.equal(sentences("The rate is 5.42 today. Then 0.40% more.").length, 2);
});

test("a quoted question followed by a comma stays with its sentence", () => {
  assert.deepEqual(sentences('If you ask "what\'s your spread?", you get list prices. Then more.'), ['If you ask "what\'s your spread?", you get list prices.', " Then more."]);
  assert.deepEqual(sentences("如果只问“点差是多少？”，得到的是标价。下一句。"), ["如果只问“点差是多少？”，得到的是标价。", "下一句。"]);
  assert.deepEqual(sentences('Say "add the fees". Then save.'), ['Say "add the fees".', " Then save."]);
});

test("every narration splits into clean lines in all three languages", () => {
  for (const [k, f] of Object.entries(NARR)) {
    f().forEach((text, li) => {
      const lines = capLines(text);
      assert.equal(lines.join("").replace(/\s+/g, ""), text.replace(/\s+/g, ""), k + "/" + li + " loses text");
      for (const l of lines) {
        assert.ok(!/^["'”’」』)）,，、;；:：.!?。！？]/.test(l), k + "/" + li + " line starts with punctuation: " + l);
        assert.ok(l.length > 2, k + "/" + li + " line too short: " + l);
      }
    });
  }
});
