import React from "react";
import { Eye, EyeOff, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import { T } from "@/lib/i18n";
import { setUI, useApp } from "@/lib/store";
import { OPENAI, PROVIDERS, openaiBase, providerAt, providerOfKey, webTool } from "@/lib/openai";
import { MODELS, NOT_CONFIGURED, SITE_EP, aiErr, aiOff, aiSource, callClaude, cleanKey, clearKey, directBlocked, getAi, keyHeader, keyLooksRight, listModels, maskKey, modelName, setAi, target, useAi, type Kind, type Pilot } from "@/lib/claude";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Btn, Chip, Field, Input, Msg, Toggle } from "./ui";

const KINDS: [Kind, string, () => string][] = [
  ["anthropic", "Anthropic", () => "Claude"],
  ["openai", "OpenAI", () => T("e compatíveis", "and compatible", "及兼容服务")],
];
/** Where the AI key, provider, model and auto-refresh are set. Saved in this browser only. */
export function AiSettingsDialog() {
  const { UI } = useApp();
  const c = useAi(), open = UI.dlg === "ai";
  const [kind, setKind] = React.useState<Kind>(c.kind);
  const [key, setKey] = React.useState(""), [show, setShow] = React.useState(false), [model, setModel] = React.useState(c.model), [ep, setEp] = React.useState(c.endpoint);
  const [models, setModels] = React.useState<string[]>([]);
  const [st, setSt] = React.useState<{ ok: boolean; t: string } | null>(null), [busy, setBusy] = React.useState(false);
  React.useEffect(() => { if (open) { setKind(c.kind); setKey(""); setModel(c.model); setEp(c.endpoint); setModels([]); setSt(null); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const other = kind === "openai", host = providerAt(ep)?.name;
  const pickKind = (k: Kind) => { if (k === kind) return; setKind(k); setModels([]); setSt(null); setModel(k === c.kind ? c.model : k === "openai" ? "" : MODELS[0]); setEp(k === c.kind ? c.endpoint : k === "openai" ? OPENAI : ""); };
  /** The first characters of a key often say whose it is: pick that provider and its address. */
  const typeKey = (v: string) => {
    setKey(v); const k = cleanKey(v);
    if (/^sk-ant-/.test(k)) return pickKind("anthropic");
    const p = providerOfKey(k) || (/^sk-/.test(k) && !other ? { base: OPENAI } : null);
    if (p) { pickKind("openai"); if (openaiBase(ep) !== p.base) { setEp(p.base); setModels([]); setModel(""); } }
  };
  /** Saves what was typed (the key cleaned of spaces, line breaks and labels) and says what was kept. False when something is missing. */
  const save = () => {
    const k = cleanKey(key), typed = key.trim() !== "", had = !!c.key;
    setAi({ kind, ...(typed ? { key: k } : {}), model: model.trim() || (other ? "" : MODELS[0]), endpoint: ep });
    const now = getAi(); setKey(""); setEp(now.endpoint);
    const fixed = typed && k !== key.trim(), epFixed = ep.trim() !== now.endpoint && ep.trim() !== "";
    const warn = other ? (!now.key ? (had ? T("Salvo sem chave: a chave que estava aqui é de outro provedor e não foi enviada a este. Cole a chave deste provedor.", "Saved without a key: the one that was here belongs to another provider and was not sent to this one. Paste this provider's key.", "已保存，但无密钥：原有密钥属于其他服务商，未发送给此服务商。请粘贴此服务商的密钥。") : T("Falta a chave da API.", "The API key is missing.", "缺少 API 密钥。")) : !now.model ? T("Chave salva. Falta escolher o modelo: toque em “Ver modelos”.", "Key saved. Now choose a model: tap “See models”.", "密钥已保存。请选择模型：点击“查看模型”。") : "")
      : typed && !keyLooksRight(k) ? T("Salvo, mas isto não parece uma chave da API da Anthropic: ela começa com sk-ant- e é criada em console.anthropic.com → API keys (a assinatura do claude.ai não gera chave). Se for de outro provedor, escolha “OpenAI e compatíveis”.", "Saved, but this does not look like an Anthropic API key: it starts with sk-ant- and is created at console.anthropic.com → API keys (a claude.ai subscription does not give one). If it is from another provider, choose “OpenAI and compatible”.", "已保存，但这不像 Anthropic API 密钥：它以 sk-ant- 开头，需在 console.anthropic.com → API keys 创建（claude.ai 订阅不提供密钥）。若来自其他服务商，请选择“OpenAI 及兼容服务”。") : "";
    const t = warn || T("Salvo neste navegador.", "Saved in this browser.", "已保存在此浏览器。") + (fixed ? T(" Tirei espaços, quebras de linha ou rótulos colados junto com a chave.", " I removed spaces, line breaks or labels pasted with the key.", " 已去除随密钥粘贴的空格、换行或标签。") : "") + (epFixed ? T(" Endereço ajustado para ", " Endpoint set to ", " 地址已调整为 ") + (now.endpoint || "api.anthropic.com") + "." : "");
    setSt({ ok: !warn, t });
    return !other || !warn;
  };
  const test = async () => {
    if (!save()) return;
    setBusy(true); setSt(null);
    try { const r = await callClaude("You are the NexaPay connection test. Reply with exactly: OK", [{ role: "user", content: "ping" }], 400); setSt({ ok: true, t: T("Conectado: ", "Connected: ", "已连接：") + (aiSource() === "builtin" ? "claude.ai" : modelName(getAi().model) + " · " + target() + (!other && aiSource() === "key" && !getAi().endpoint ? " · " + keyHeader() : "")) + (r ? " · " + r.slice(0, 20) : "") }); }
    catch (e) { setSt({ ok: false, t: aiErr(e).message }); }
    setBusy(false);
  };
  const seeModels = async () => {
    save(); if (!getAi().key) return;
    setBusy(true); setSt(null);
    try { const l = await listModels(); setModels(l); setSt(l.length ? { ok: true, t: T(l.length + " modelos disponíveis nesta chave. Escolha um e toque em “Salvar e testar”.", l.length + " models available on this key. Choose one and tap “Save and test”.", "此密钥可用 " + l.length + " 个模型。请选择一个，然后点击“保存并测试”。") } : { ok: false, t: T("O provedor não listou modelos. Escreva o nome do modelo.", "The provider listed no models. Type the model's name.", "服务商未列出模型，请手动输入模型名称。") }); }
    catch (e) { setSt({ ok: false, t: aiErr(e).message + T(" Você também pode escrever o nome do modelo.", " You can also type the model's name.", " 您也可以手动输入模型名称。") }); }
    setBusy(false);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => setUI({ dlg: o ? "ai" : null })}>
      <DialogContent className="max-h-[92vh] max-w-[560px] overflow-y-auto border-line bg-panel">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-[20px]"><KeyRound className="h-5 w-5 text-s7" />{T("Configurações de IA", "AI settings", "AI 设置")}</DialogTitle>
          <DialogDescription className="text-[13.5px] leading-relaxed text-ink2">{T("Use sua chave da Anthropic ou de qualquer provedor compatível com a OpenAI. Ela vale para o site todo: assistente, previsão, radar, piloto automático e os botões “Atualizar com IA”.", "Use your key from Anthropic or from any OpenAI-compatible provider. It works across the whole site: assistant, forecast, radar, autopilot and the “Update using AI” buttons.", "可使用 Anthropic 或任何兼容 OpenAI 的服务商的密钥，全站通用：助手、预测、雷达、自动驾驶以及“用 AI 更新”按钮。")}</DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-sunk px-3.5 py-2.5 text-[13px]">
          <span className="text-ink2">{T("Status", "Status", "状态")}</span>
          {c.kind === "openai" && !directBlocked() ? <Chip tone={aiSource(c) === "key" ? "ok" : "mute"}>{!c.key ? T("sem chave", "no key", "未设置密钥") : (c.model ? target() + " " : T("falta escolher o modelo · ", "choose a model · ", "请选择模型 · ")) + maskKey(c.key)}</Chip> : aiOff(c) ? <Chip tone="mute">{NOT_CONFIGURED()}</Chip> : aiSource(c) === "key" ? <Chip tone="ok">{T("chave salva ", "key saved ", "密钥已保存 ") + maskKey(c.key)}</Chip> : aiSource(c) === "proxy" ? <Chip tone="ok">{c.endpoint === SITE_EP ? T("chave do site (servidor)", "site key (on the server)", "站点密钥（服务器）") : T("usando proxy", "using a proxy", "使用代理")}</Chip> : aiSource(c) === "builtin" ? <Chip tone="ok">{T("Claude integrado do claude.ai · sem chave", "Built-in Claude from claude.ai · no key needed", "claude.ai 内置 Claude · 无需密钥")}</Chip> : <Chip tone="mute">{T("sem chave", "no key", "未设置密钥")}</Chip>}
        </div>

        {directBlocked() && <Msg tone="info">{T("Você está dentro do claude.ai: aqui a página não tem acesso à internet, então nenhuma chave da API é usada. O Claude roda pela sua conta do claude.ai (assistente, briefings, Achar mais e Revisar agora funcionam; pesquisa na web não). Para pesquisa na web, abra o site no GitHub Pages ou na Vercel.", "You are inside claude.ai: here the page has no internet access, so no API key is used. Claude runs through your claude.ai account (assistant, briefs, Find more and Review now work; web search does not). For web search, open the site on GitHub Pages or Vercel.", "您正在 claude.ai 内：此处页面无法访问互联网，因此不会使用任何 API 密钥。Claude 通过您的 claude.ai 账户运行（助手、简报、“寻找更多”和“立即审视”可用；联网检索不可用）。如需联网检索，请在 GitHub Pages 或 Vercel 上打开网站。")}</Msg>}
        <div role="group" aria-label={T("Provedor da chave", "Key provider", "密钥服务商")} className="grid grid-cols-2 gap-2">
          {KINDS.map(([k, name, sub]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => pickKind(k)} className={"rounded-xl border-[1.5px] px-3 py-2 text-left leading-snug transition " + (kind === k ? "border-brand-ink bg-brand text-brand-ink" : "border-line2 hover:bg-sunk")}><b className="block text-[14.5px]">{name}</b><span className={"text-[12.5px] " + (kind === k ? "" : "text-ink2")}>{sub()}</span></button>)}
        </div>
        <Field label={T("Chave da API", "API key", "API 密钥")}>
          <div className="flex gap-2" data-secret>
            <Input type={show ? "text" : "password"} autoComplete="off" spellCheck={false} value={key} onChange={(e) => typeKey(e.target.value)} placeholder={c.key && kind === c.kind ? T("Já salva · cole outra para trocar", "Already saved · paste another to replace", "已保存 · 粘贴新密钥以替换") : other ? "sk-…  gsk_…  xai-…" : "sk-ant-…"} className="font-mono" />
            <button type="button" onClick={() => setShow(!show)} className="grid h-10 w-10 flex-none place-items-center rounded-lg border border-line2 text-ink2 hover:text-ink" aria-label={show ? T("Ocultar", "Hide", "隐藏") : T("Mostrar", "Show", "显示")}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
        </Field>
        {other && <Field label={T("Endereço do provedor", "Provider address", "服务商地址")} hint={host ? "· " + host : T("· em geral termina em /v1", "· it usually ends in /v1", "· 通常以 /v1 结尾")}>
          <Input value={ep} onChange={(e) => { setEp(e.target.value); setModels([]); }} placeholder={OPENAI} inputMode="url" autoCapitalize="none" spellCheck={false} className="font-mono text-[12.5px]" />
          <span className="flex flex-wrap gap-1.5 pt-1">{PROVIDERS.map((p) => <button key={p.base} type="button" aria-pressed={host === p.name} onClick={() => { setEp(p.base); setModels([]); setModel(""); }} className={"rounded-full border px-2.5 py-1 text-[12.5px] font-medium " + (host === p.name ? "border-brand-ink bg-brand text-brand-ink" : "border-line2 text-ink2 hover:border-ink hover:text-ink")}>{p.name}</button>)}</span>
        </Field>}
        <div className={other ? "" : "grid gap-3 sm:grid-cols-2"}>
          <Field label={T("Modelo", "Model", "模型")} hint={other ? undefined : T("Opus 5.5: o mais capaz (padrão). Sonnet 5.5: mais rápido e mais barato.", "Opus 5.5: most capable (default). Sonnet 5.5: faster and cheaper.", "Opus 5.5：能力最强（默认）。Sonnet 5.5：更快、更便宜。")}>
            <div className="flex gap-2">
              <Input list={other ? undefined : "ai-models"} value={model} onChange={(e) => setModel(e.target.value)} placeholder={other ? T("escolha em “Ver modelos” ou escreva", "choose in “See models” or type it", "在“查看模型”中选择或直接输入") : MODELS[0]} autoCapitalize="none" spellCheck={false} className="min-w-0 font-mono" />
              {other && <Btn className="flex-none" disabled={busy || !(key.trim() || c.key)} onClick={seeModels}>{T("Ver modelos", "See models", "查看模型")}</Btn>}
            </div>
            {!other && <datalist id="ai-models">{MODELS.map((m) => <option key={m} value={m}>{modelName(m)}</option>)}</datalist>}
            {models.length > 0 && <select value={models.includes(model) ? model : ""} onChange={(e) => setModel(e.target.value)} aria-label={T("Modelos desta chave", "Models on this key", "此密钥可用的模型")} className="h-10 rounded-lg border border-line2 bg-panel px-2 font-mono text-[13px] text-ink"><option value="" disabled>{T("Escolha um modelo", "Choose a model", "选择模型")}</option>{models.map((m) => <option key={m} value={m}>{m}</option>)}</select>}
          </Field>
          {!other && <Field label={T("Endereço (opcional, proxy)", "Endpoint (optional proxy)", "地址（可选代理）")}><Input value={ep} onChange={(e) => setEp(e.target.value)} placeholder={T("vazio = api.anthropic.com", "empty = api.anthropic.com", "留空 = api.anthropic.com")} className="font-mono text-[12.5px]" /></Field>}
        </div>
        {other && ep.trim() && !webTool(openaiBase(ep)) && <Msg tone="info">{T("Este provedor não pesquisa na web pela API. O assistente, a previsão e o piloto automático funcionam; “Atualizar com IA” sugere só o que o modelo já sabe. Com pesquisa na web: Anthropic, OpenAI, OpenRouter e xAI.", "This provider does not search the web through its API. The assistant, forecast and autopilot work; “Update using AI” only suggests what the model already knows. With web search: Anthropic, OpenAI, OpenRouter and xAI.", "该服务商的 API 不支持联网搜索。助手、预测和自动驾驶可正常使用；“用 AI 更新”仅基于模型已有的知识提出建议。支持联网搜索：Anthropic、OpenAI、OpenRouter 和 xAI。")}</Msg>}

        <div className="flex flex-col gap-3 rounded-xl border border-s7 p-3.5">
          <div className="text-[13.5px]"><b>{T("Piloto automático do Claude", "Claude autopilot", "Claude 自动驾驶")}</b><span className="block text-[12.5px] text-ink3">{T("De tempos em tempos o Claude revisa a operação e ajusta metas, abre e fecha alertas, cria tarefas e calibra a previsão. Tudo vai para a trilha de auditoria e pode ser desfeito. Nunca move dinheiro nem aprova pedidos.", "From time to time Claude reviews the operation and adjusts goals, raises and closes alerts, adds tasks and tunes the forecast. Everything goes to the audit log and can be undone. It never moves money or approves requests.", "Claude 会定期审视运营，调整目标、发出和关闭预警、创建任务并校准预测。所有操作记入审计日志且可撤销。它不会动用资金，也不会审批申请。")}</span></div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-[13.5px]"><span>{T("Modo", "Mode", "模式")}</span><div role="group" className="inline-flex rounded-lg bg-sunk p-0.5">{(["off", "suggest", "act"] as Pilot[]).map((m) => <button key={m} type="button" aria-pressed={c.pilot === m} onClick={() => setAi({ pilot: m })} className={"rounded-md px-2.5 py-1 text-[12.5px] font-medium " + (c.pilot === m ? "bg-panel text-ink ring-1 ring-line" : "text-ink2")}>{({ off: T("Desligado", "Off", "关闭"), suggest: T("Sugerir", "Suggest", "建议"), act: T("Agir sozinho", "Act on its own", "自主执行") } as Record<Pilot, string>)[m]}</button>)}</div></div>
          <label className="flex items-center justify-between gap-3 text-[13.5px]"><span>{T("A cada (minutos)", "Every (minutes)", "间隔（分钟）")}</span><select value={c.pilotEvery} onChange={(e) => setAi({ pilotEvery: +e.target.value })} className="h-9 rounded-lg border border-line2 bg-panel px-2 text-[13px]">{[15, 30, 60, 120, 240].map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-line p-3.5">
          <div className="flex items-center justify-between gap-3 text-[13.5px]"><span><b>{T("Atualização automática da previsão", "Auto-refresh the forecast", "自动刷新预测")}</b><span className="block text-[12.5px] text-ink3">{T("O Claude relê os dados e refaz a previsão sozinho, enquanto a página estiver aberta.", "Claude rereads the data and redoes the forecast by itself while the page is open.", "页面打开期间，Claude 会自动重读数据并更新预测。")}</span></span><Toggle on={c.auto} onClick={() => setAi({ auto: !c.auto })} label={T("Atualização automática", "Auto-refresh", "自动刷新")} /></div>
          <label className="flex items-center justify-between gap-3 text-[13.5px]"><span>{T("A cada (minutos)", "Every (minutes)", "间隔（分钟）")}</span><select value={c.every} onChange={(e) => setAi({ every: +e.target.value })} className="h-9 rounded-lg border border-line2 bg-panel px-2 text-[13px]">{[5, 15, 30, 60].map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
          <div className="flex items-center justify-between gap-3 text-[13.5px]"><span><b>{T("Aplicar os ajustes do Claude", "Apply Claude's adjustments", "自动应用 Claude 的调整")}</b><span className="block text-[12.5px] text-ink3">{T("Usa o estresse de volatilidade e o choque de volume que o Claude sugerir.", "Uses the volatility stress and volume shock Claude suggests.", "采用 Claude 建议的波动率压力和交易量冲击。")}</span></span><Toggle on={c.autoApply} onClick={() => setAi({ autoApply: !c.autoApply })} label={T("Aplicar ajustes", "Apply adjustments", "应用调整")} /></div>
        </div>

        {st && <Msg tone={st.ok ? "ok" : "bad"}>{st.t}</Msg>}
        <div className="flex flex-wrap gap-2">
          <Btn v="primary" onClick={save}>{T("Salvar", "Save", "保存")}</Btn>
          <Btn disabled={busy} onClick={test}>{busy ? T("Testando…", "Testing…", "测试中…") : T("Salvar e testar", "Save and test", "保存并测试")}</Btn>
          {c.key && <Btn v="danger" onClick={() => { clearKey(); setSt({ ok: true, t: T("Chave removida deste navegador.", "Key removed from this browser.", "已从此浏览器删除密钥。") }); }}><Trash2 className="h-4 w-4" />{T("Remover chave", "Remove key", "删除密钥")}</Btn>}
        </div>

        <div className="flex gap-2.5 rounded-xl bg-sunk p-3.5 text-[12.5px] leading-relaxed text-ink2">
          <ShieldCheck className="mt-0.5 h-4 w-4 flex-none text-ok" />
          <div>
            <p>{T("A chave fica salva só neste navegador (armazenamento local), até você removê-la ou limpar os dados do site. Ela nunca vai para o arquivo HTML, para a exportação de dados nem para a trilha de auditoria, então compartilhar o arquivo não expõe a chave.", "The key is saved in this browser only (local storage) until you remove it or clear the site data. It never goes into the HTML file, the data export or the audit log, so sharing the file does not expose it.", "密钥仅保存在此浏览器的本地存储中，直到您删除或清除网站数据。它不会写入 HTML 文件、数据导出或审计日志，因此分享文件不会泄露密钥。")}</p>
            <p className="mt-1.5">{T("Cada pessoa usa a própria chave no próprio navegador. Para um time inteiro, aponte o endereço para um proxy seu que guarde a chave no servidor (no Vercel: ANTHROPIC_API_KEY em Settings → Environment Variables). Ao perguntar, um resumo dos dados do painel é enviado ao provedor escolhido. Com Opus 5.5 e Sonnet 5.5, se o modelo recusar um pedido, a API tenta um modelo reserva automaticamente.", "Each person uses their own key in their own browser. For a whole team, point the endpoint to your own proxy that keeps the key on a server (on Vercel: ANTHROPIC_API_KEY in Settings → Environment Variables). When you ask, a summary of the panel's data is sent to the provider you chose. With Opus 5.5 and Sonnet 5.5, if the model declines a request, the API retries on a fallback model automatically.", "每个人在自己的浏览器中使用自己的密钥。团队使用时，请将地址指向您自己的代理，由服务器保存密钥（Vercel：在 Settings → Environment Variables 中设置 ANTHROPIC_API_KEY）。提问时，面板数据摘要会发送给您选择的服务商。使用 Opus 5.5 和 Sonnet 5.5 时，若模型拒绝请求，API 会自动改用备用模型。")}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
