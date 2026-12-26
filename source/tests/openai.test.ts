// From source/ with dependencies installed: npx tsx --test tests/*.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import Anthropic from "@anthropic-ai/sdk";
import { OPENAI, openaiBase, openaiFetch, openaiModels, providerOfKey, webTool } from "../src/lib/openai";
import { neutralText } from "../src/lib/i18n";
import { scrub } from "../src/lib/audit";

type J = Record<string, any>;
const sse = (...es: unknown[]) => new Response(es.map((e) => (typeof e === "string" ? e : "data: " + JSON.stringify(e)) + "\n\n").join(""), { headers: { "content-type": "text/event-stream" } });
const bad = (status: number, message: string) => new Response(JSON.stringify({ error: { message } }), { status, headers: { "content-type": "application/json" } });
/** The real SDK, with a provider made of the given replies. */
function provider(base: string, ...replies: (() => Response)[]) {
  const sent: { url: string; auth: string; body: J }[] = [];
  const send = (async (u: string, i: RequestInit) => { sent.push({ url: u, auth: (i.headers as J).authorization, body: JSON.parse(String(i.body)) }); return replies.shift()!(); }) as unknown as typeof fetch;
  const sdk = new Anthropic({ apiKey: "unused", baseURL: base, dangerouslyAllowBrowser: true, maxRetries: 0, fetch: openaiFetch(base, "key-1", send) });
  return { sent, sdk };
}
const SCHEMA = { type: "object", additionalProperties: false, required: ["a"], properties: { a: { type: "string" } } };
const TOOL = { name: "add_task", description: "d", strict: true, input_schema: { type: "object", additionalProperties: false, required: ["title"], properties: { title: { type: "string" } } } };
const SEARCH = { type: "web_search_20260318", name: "web_search", max_uses: 4 };
const ask = (model: string, more: J = {}): any => ({ model, max_tokens: 900, system: "You are Claude, the analyst inside NexaPay.", messages: [{ role: "user", content: "hi" }], thinking: { type: "adaptive" }, output_config: { effort: "low" }, ...more });

test("chat completions: text streams, the prompt no longer says Claude, and only the provider's own fields are sent", async () => {
  const p = provider("https://api.groq.com/openai/v1", () => sse({ choices: [{ delta: { role: "assistant", content: "<think>hm" } }] }, { choices: [{ delta: { content: "m</think>\n\nOl" } }] }, ": OPENROUTER PROCESSING", { choices: [{ delta: { content: "á" }, finish_reason: "stop" }] }, "data: [DONE]"));
  let live = ""; const s = p.sdk.beta.messages.stream(ask("llama")); s.on("text", (d) => { live += d; });
  const m = await s.finalMessage();
  assert.equal(live, "Olá"); assert.equal(m.stop_reason, "end_turn");
  assert.equal(p.sent[0].url, "https://api.groq.com/openai/v1/chat/completions"); assert.equal(p.sent[0].auth, "Bearer key-1");
  assert.deepEqual(p.sent[0].body, { model: "llama", messages: [{ role: "system", content: "You are the analyst inside NexaPay." }, { role: "user", content: "hi" }], stream: true, max_tokens: 900 });
});

test("a tool run: call in pieces, result back with the provider's own reasoning and signatures", async () => {
  const p = provider("https://api.deepseek.com",
    () => sse({ choices: [{ delta: { reasoning_content: "why" } }] }, { choices: [{ delta: { tool_calls: [{ index: 0, id: "c1", function: { name: "add_task", arguments: "{\"tit" }, extra_content: { google: { thought_signature: "S" } } }] } }] }, { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: "le\":\"x\"}" } }, { index: 1, id: "c2", function: { name: "add_task", arguments: "{bro" } }] }, finish_reason: "tool_calls" }] }),
    () => sse({ choices: [{ delta: { content: "done" }, finish_reason: "stop" }] }));
  const messages: any[] = [{ role: "user", content: "hi" }];
  const m = await p.sdk.beta.messages.stream(ask("m", { messages, tools: [TOOL, SEARCH] })).finalMessage();
  assert.equal(m.stop_reason, "tool_use");
  assert.deepEqual(m.content.filter((b) => b.type === "tool_use").map((b: any) => [b.id, b.name, b.input]), [["c1", "add_task", { title: "x" }], ["c2", "add_task", {}]]);
  assert.deepEqual(p.sent[0].body.tools.map((t: J) => t.type), ["function"], "no web search is promised where the provider has none");
  messages.push({ role: "assistant", content: m.content }, { role: "user", content: [{ type: "tool_result", tool_use_id: "c1", content: "ok" }, { type: "tool_result", tool_use_id: "c2", content: "title is required", is_error: true }] });
  await p.sdk.beta.messages.stream(ask("m", { messages, tools: [TOOL] })).finalMessage();
  const [, , a, t1, t2] = p.sent[1].body.messages;
  assert.equal(a.reasoning_content, "why"); assert.equal(a.tool_calls[0].extra_content.google.thought_signature, "S"); assert.equal(a.tool_calls[0].function.arguments, "{\"title\":\"x\"}");
  assert.deepEqual([t1.role, t1.tool_call_id, t2.content], ["tool", "c1", "title is required"]);
});

test("OpenAI: Responses API, web search with its queries and sources, nothing stored", async () => {
  const note = { type: "url_citation", url: "https://bcb.gov.br/x", title: "BCB" };
  const p = provider(OPENAI, () => sse(
    { type: "response.output_item.done", item: { type: "web_search_call", action: { type: "search", queries: ["ptax hoje"] } } },
    { type: "response.output_text.delta", delta: "PTAX 5.4" }, { type: "response.output_text.annotation.added", annotation: note },
    { type: "response.output_item.done", item: { type: "message", content: [{ type: "output_text", text: "PTAX 5.4", annotations: [note] }] } },
    { type: "response.output_item.done", item: { type: "function_call", call_id: "f1", name: "add_task", arguments: "{\"title\":\"y\"}" } },
    { type: "response.completed", response: { status: "completed", incomplete_details: null, error: null } }));
  const q: string[] = [], s = p.sdk.beta.messages.stream(ask("gpt", { tools: [TOOL, SEARCH] }));
  s.on("contentBlock", (b: any) => { if (b.type === "server_tool_use") q.push(b.input.query); });
  const m = await s.finalMessage(), texts = m.content.filter((b) => b.type === "text") as any[];
  assert.deepEqual(q, ["ptax hoje"]); assert.equal(texts.map((b) => b.text).join(""), "PTAX 5.4");
  assert.deepEqual(texts.flatMap((b) => b.citations || []).map((c) => c.url), ["https://bcb.gov.br/x"]);
  assert.equal(m.stop_reason, "tool_use");
  const b = p.sent[0].body; assert.equal(p.sent[0].url, OPENAI + "/responses");
  assert.deepEqual([b.store, b.max_output_tokens, b.max_tool_calls, b.tools.map((t: J) => t.type)], [false, 900, 4, ["function", "web_search"]]);
});

test("OpenRouter searches with its own tool; a whole JSON reply works like a stream", async () => {
  const p = provider("https://openrouter.ai/api/v1", () => Response.json({ choices: [{ message: { content: "ok", annotations: [{ type: "url_citation", url_citation: { url: "https://a.com", title: "A" } }] }, finish_reason: "length" }] }));
  const m = await p.sdk.beta.messages.stream(ask("x/y", { tools: [SEARCH] })).finalMessage();
  assert.deepEqual(p.sent[0].body.tools, [{ type: "openrouter:web_search" }]);
  assert.equal(m.stop_reason, "max_tokens"); assert.equal((m.content[0] as any).citations[0].url, "https://a.com");
});

test("structured replies step down to what the server accepts, once, and remember it", async () => {
  const good = () => sse({ choices: [{ delta: { content: "{\"a\":\"b\"}" }, finish_reason: "stop" }] }), base = "https://api.mistral.ai/v1";
  const p = provider(base, () => bad(400, "Unsupported parameter: 'max_tokens'. Use 'max_completion_tokens' instead."), () => bad(400, "This response_format type is unavailable now"), good, good);
  const fmt = { output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } } };
  const m = await p.sdk.beta.messages.stream(ask("z", fmt)).finalMessage();
  assert.deepEqual(JSON.parse((m.content[0] as any).text), { a: "b" });
  assert.equal(p.sent[0].body.response_format.json_schema.strict, true);
  const last = p.sent[2].body; assert.deepEqual([last.response_format.type, last.max_completion_tokens, last.max_tokens], ["json_object", 900, undefined]);
  assert.match(last.messages[0].content, /JSON Schema/);
  await p.sdk.beta.messages.stream(ask("z", fmt)).finalMessage(); assert.equal(p.sent.length, 4);
});

test("errors keep the status and the provider's words, before and during the reply", async () => {
  const p = provider("https://api.groq.com/openai/v1", () => bad(401, "Invalid API Key"), () => new Response("[{\"error\":{\"message\":\"model x not found\"}}]", { status: 404 }), () => sse({ choices: [{ delta: { content: "a" } }] }, { error: { message: "upstream died" } }));
  const go = () => p.sdk.beta.messages.stream(ask("e")).finalMessage().then(() => null, (e) => e);
  let e = await go(); assert.equal(e.status, 401); assert.equal(e.error.error.message, "Invalid API Key");
  e = await go(); assert.deepEqual([e.status, e.error.error.type], [404, "not_found_error"]);
  e = await go(); assert.match(e.message, /upstream died/);
  await assert.rejects(openaiModels("https://x.y/v1", "k", (async () => bad(401, "nope")) as any), /401: nope/);
});

test("addresses, keys and model lists", async () => {
  assert.equal(openaiBase(""), OPENAI); assert.equal(openaiBase("api.openai.com"), OPENAI); assert.equal(openaiBase("https://api.deepseek.com/"), "https://api.deepseek.com");
  assert.equal(openaiBase("localhost:11434"), "http://localhost:11434/v1"); assert.equal(openaiBase("https://api.z.ai/api/paas/v4/chat/completions"), "https://api.z.ai/api/paas/v4");
  assert.equal(openaiBase("javascript://x"), OPENAI);
  assert.deepEqual(["sk-proj-1", "sk-or-v1-1", "gsk_1", "xai-1", "AIzaX", "sk-ant-api03-1", "abc"].map((k) => providerOfKey(k)?.name), ["OpenAI", "OpenRouter", "Groq", "xAI", "Google Gemini", undefined, undefined]);
  assert.equal(webTool("https://api.groq.com/openai/v1"), undefined); assert.equal(webTool("https://evil.com/api.openai.com"), undefined);
  assert.deepEqual(await openaiModels("https://x.y/v1", "k", (async () => Response.json({ data: [{ id: "models/b" }, { id: "a" }, { id: "text-embedding-3" }, { id: "a" }] })) as any), ["a", "b"]);
});

test("with another provider the texts say AI, not Claude; keys of any provider stay out of the audit trail", () => {
  assert.equal(neutralText("Estresse definido pelo Claude", "pt"), "Estresse definido pela IA"); assert.equal(neutralText("Claude está revisando a operação agora…", "pt"), "A IA está revisando a operação agora…");
  assert.equal(neutralText("Peça um insight ao Claude", "pt"), "Peça um insight à IA"); assert.equal(neutralText("Claude autopilot", "en"), "AI autopilot");
  assert.equal(neutralText("Claude's read", "en"), "The AI’s read"); assert.equal(neutralText("用 Claude 寻找更多", "zh"), "用 AI 寻找更多");
  for (const k of ["gsk_abcdefgh12", "xai-abcdefgh12", "AIzaSyA-abc_def12", "sk-or-v1-abcdef12", "sk-proj-abc_def12"]) assert.equal(scrub("x " + k + " y"), "x ••• y");
});
