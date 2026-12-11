import React from "react";
import { Eye, EyeOff, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import { T } from "@/lib/i18n";
import { setUI, useApp } from "@/lib/store";
import { DEFAULT_EP, MODELS, aiSource, callClaude, clearKey, maskKey, setAi, useAi } from "@/lib/claude";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Btn, Chip, Field, Input, Msg, Toggle } from "./ui";

/** Where the Anthropic API key, model and auto-refresh are set. Saved in this browser only. */
export function AiSettingsDialog() {
  const { UI } = useApp();
  const c = useAi(), open = UI.dlg === "ai";
  const [key, setKey] = React.useState(""), [show, setShow] = React.useState(false), [model, setModel] = React.useState(c.model), [ep, setEp] = React.useState(c.endpoint);
  const [ver, setVer] = React.useState(c.version);
  const [st, setSt] = React.useState<{ ok: boolean; t: string } | null>(null), [busy, setBusy] = React.useState(false);
  React.useEffect(() => { if (open) { setKey(""); setModel(c.model); setEp(c.endpoint); setVer(c.version); setSt(null); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => { setAi({ ...(key.trim() ? { key: key.trim() } : {}), model: model.trim() || MODELS[0], endpoint: ep.trim() || DEFAULT_EP, version: ver.trim() || "2023-06-01" }); setKey(""); setSt({ ok: true, t: T("Salvo neste navegador.", "Saved in this browser.", "已保存在此浏览器。") }); };
  const test = async () => {
    save(); setBusy(true); setSt(null);
    try { const r = await callClaude("Reply with exactly: OK", [{ role: "user", content: "ping" }], 10); setSt({ ok: true, t: T("Conectado: ", "Connected: ", "已连接：") + (model || MODELS[0]) + " · " + r.slice(0, 20) }); }
    catch (e) { setSt({ ok: false, t: (e as Error).message }); }
    setBusy(false);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => setUI({ dlg: o ? "ai" : null })}>
      <DialogContent className="max-h-[92vh] max-w-[560px] overflow-y-auto border-line bg-panel">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-[20px]"><KeyRound className="h-5 w-5 text-s7" />{T("Configurações de IA", "AI settings", "AI 设置")}</DialogTitle>
          <DialogDescription className="text-[13.5px] leading-relaxed text-ink2">{T("Conecte o Claude com sua chave da API da Anthropic. O assistente passa a responder qualquer pergunta com os dados ao vivo, e a previsão ganha a leitura do Claude, que pode ajustar o modelo e se atualizar sozinha.", "Connect Claude with your Anthropic API key. The assistant then answers any question with the live data, and the forecast gets Claude's own read, which can tune the model and refresh itself.", "使用您的 Anthropic API 密钥连接 Claude。助手将基于实时数据回答任何问题，预测也会加入 Claude 的独立判断，并可自动调参和刷新。")}</DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-sunk px-3.5 py-2.5 text-[13px]">
          <span className="text-ink2">{T("Status", "Status", "状态")}</span>
          {aiSource(c) === "key" ? <Chip tone="ok">{T("chave salva ", "key saved ", "密钥已保存 ") + maskKey(c.key)}</Chip> : aiSource(c) === "proxy" ? <Chip tone="ok">{T("usando proxy", "using a proxy", "使用代理")}</Chip> : aiSource(c) === "builtin" ? <Chip tone="ok">{T("Claude integrado do claude.ai · sem chave", "Built-in Claude from claude.ai · no key needed", "claude.ai 内置 Claude · 无需密钥")}</Chip> : <Chip tone="mute">{T("sem chave", "no key", "未设置密钥")}</Chip>}
        </div>

        <Field label={T("Chave da API da Anthropic", "Anthropic API key", "Anthropic API 密钥")}>
          <div className="flex gap-2">
            <Input type={show ? "text" : "password"} autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder={c.key ? T("Já salva · cole outra para trocar", "Already saved · paste another to replace", "已保存 · 粘贴新密钥以替换") : "sk-ant-…"} className="font-mono" />
            <button type="button" onClick={() => setShow(!show)} className="grid h-10 w-10 flex-none place-items-center rounded-lg border border-line2 text-ink2 hover:text-ink" aria-label={show ? T("Ocultar", "Hide", "隐藏") : T("Mostrar", "Show", "显示")}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={T("Modelo", "Model", "模型")}>
            <Input list="ai-models" value={model} onChange={(e) => setModel(e.target.value)} className="font-mono" />
            <datalist id="ai-models">{MODELS.map((m) => <option key={m} value={m} />)}</datalist>
          </Field>
          <Field label={T("Versão da API", "API version", "API 版本")}><Input value={ver} onChange={(e) => setVer(e.target.value)} className="font-mono" /></Field>
          <Field label={T("Endereço (opcional, proxy)", "Endpoint (optional proxy)", "地址（可选代理）")}><Input value={ep} onChange={(e) => setEp(e.target.value)} className="font-mono text-[12.5px]" /></Field>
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
            <p className="mt-1.5">{T("Cada pessoa usa a própria chave no próprio navegador. Para um time inteiro, aponte o endereço para um proxy seu que guarde a chave no servidor. Ao perguntar, um resumo dos dados do painel é enviado à Anthropic.", "Each person uses their own key in their own browser. For a whole team, point the endpoint to your own proxy that keeps the key on a server. When you ask, a summary of the panel's data is sent to Anthropic.", "每个人在自己的浏览器中使用自己的密钥。团队使用时，请将地址指向您自己的代理，由服务器保存密钥。提问时，面板数据摘要会发送给 Anthropic。")}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
