import React from "react";
import { Check, ChevronDown, Copy, ExternalLink, Languages, Loader2, RotateCcw, Search, Sparkles, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, getLang, isoDay, clock } from "@/lib/i18n";
import { setUI, toast } from "@/lib/store";
import { aiReady, modelName, useAi } from "@/lib/claude";
import { copyText } from "@/lib/files";
import {
  anyRunning, applyRun, baseChanged, clearTr, coveredTr, discardRun, exportUpdates, hasTr, resetUpdate, runOf, savedOf, startUpdate, stopRun, stopTr, translate, trRunOf, useUpdates,
  type Checked, type UpdSpec,
} from "@/lib/claudeUpdate";
import { Btn, Msg, SafeLink } from "./ui";

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const stamp = (t: number) => isoDay(t).split("-").reverse().join("/") + " " + clock(t);
function val(v: unknown): string {
  if (v === undefined) return "—";
  if (typeof v === "string") return v.length > 320 ? v.slice(0, 320) + "…" : v;
  if (Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === "string")) return TA(v);
  const s = JSON.stringify(v); return s.length > 320 ? s.slice(0, 320) + "…" : s;
}
function needAi() {
  toast(T("Conecte uma IA primeiro: cole sua chave da API em Configurações de IA.", "Connect an AI first: paste your API key in AI settings.", "请先连接 AI：在“AI 设置”中粘贴您的 API 密钥。"), true);
  setUI({ dlg: "ai" });
}

/** The per-module control: status of the data, "Update using AI", the review of proposed changes, and "Translate using AI". */
export function UpdateBar({ spec, tr, className }: { spec: UpdSpec; tr?: { data: unknown; skip?: (segs: string[]) => boolean }; className?: string }) {
  useUpdates(); const ai = useAi();
  const s = savedOf(spec.id), r = runOf(spec.id), t = trRunOf(spec.id);
  const [open, setOpen] = React.useState(false);
  const busy = r && (r.phase === "research" || r.phase === "draft");
  const go = () => { if (!aiReady(ai)) return needAi(); void startUpdate(spec); };
  const lang = getLang();
  return (
    <div className={cn("rounded-xl border border-line bg-sunk/60 px-3 py-2.5", className)} data-upd={spec.id}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 text-[12.5px] leading-snug text-ink2">
          {s ? <span><Sparkles className="mr-1 inline h-3.5 w-3.5 -translate-y-px text-s7" /><b className="font-semibold text-ink">{T("Atualizado pelo ", "Updated by ", "已由 ")}{modelName(s.model)}</b>{T(" em ", " on ", " 更新于 ")}{stamp(s.at)} · {s.changes.length} {T("mudança(s)", "change(s)", "处修改")} · {T("só neste navegador", "this browser only", "仅限本浏览器")}</span>
            : <span>{T("Dados publicados", "Published data", "已发布数据")} · {T("pesquisados em 17/12/2026", "researched on 17 Dec 2026", "调研日期 2026-12-17")}{spec.revised && " · " + TA(spec.revised)}</span>}
          {s && <button type="button" onClick={() => setOpen(!open)} className="ml-2 inline-flex items-center gap-0.5 font-medium text-ink underline-offset-2 hover:underline">{T("ver", "see", "查看")}<ChevronDown className={cn("h-3.5 w-3.5 transition", open && "rotate-180")} /></button>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {tr && lang !== "en" && (t || hasTr(spec.id, tr.data) || !coveredTr(tr.data, tr.skip)) && (t ? <Btn sm v="quiet" onClick={() => stopTr(spec.id)}><Loader2 className="h-3.5 w-3.5 animate-spin" />{t.done}/{t.total}</Btn>
            : hasTr(spec.id, tr.data) ? <Btn sm v="ghost" onClick={() => clearTr(spec.id)} title={T("Voltar ao inglês original", "Back to the English original", "恢复英文原文")}><Languages className="h-3.5 w-3.5" />{T("Original", "Original", "原文")}</Btn>
              : <Btn sm v="outline" onClick={() => (aiReady(ai) ? void translate(spec.id, tr.data, tr.skip) : needAi())}><Languages className="h-3.5 w-3.5" />{T("Traduzir com IA", "Translate using AI", "用 AI 翻译")}</Btn>)}
          {busy ? <Btn sm v="danger" onClick={() => stopRun(spec.id)}><Square className="h-3.5 w-3.5" />{T("Parar", "Stop", "停止")}</Btn>
            : <Btn sm v="brand" onClick={go} title={T("Pesquisa a web e propõe mudanças para você revisar", "Searches the web and proposes changes for you to review", "联网搜索并提出修改，由您审核")}><Sparkles className="h-3.5 w-3.5" />{T("Atualizar com IA", "Update using AI", "用 AI 更新")}</Btn>}
        </div>
      </div>
      {t?.err && <Msg tone="bad" className="mt-2">{t.err}</Msg>}
      {s && baseChanged(spec) && <Msg tone="warn" className="mt-2">{T("A versão publicada desta seção mudou depois da sua atualização. Restaure para ver a nova versão publicada.", "The published version of this section changed after your update. Reset to see the new published version.", "本节的发布版本在您更新后已变化。恢复后即可查看新的发布版本。")}</Msg>}
      {s && open && <SavedList id={spec.id} />}
      {r && <RunPanel spec={spec} />}
    </div>
  );
}

function SavedList({ id }: { id: string }) {
  const s = savedOf(id)!;
  return (
    <div className="mt-2.5 border-t border-line pt-2.5">
      {s.summary && <p className="mb-2 text-[13px] text-ink2">{s.summary}</p>}
      <ul className="space-y-1.5">{s.changes.map((c, i) => (
        <li key={i} className="text-[12.5px] leading-snug"><b className="font-semibold">{c.label}</b> · {c.why} {c.source && <SafeLink href={c.source} className="inline-flex items-center gap-0.5 text-info underline-offset-2 hover:underline">{host(c.source)}<ExternalLink className="h-3 w-3" /></SafeLink>}</li>
      ))}</ul>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <Btn sm v="ghost" onClick={() => { resetUpdate(id); toast(T("Dados publicados restaurados.", "Published data restored.", "已恢复发布数据。")); }}><RotateCcw className="h-3.5 w-3.5" />{T("Restaurar publicado", "Reset to published", "恢复发布版本")}</Btn>
        <Btn sm v="ghost" onClick={() => copyText(exportUpdates([id]), T("JSON da atualização copiado. Envie ao dono do site para publicar para todos.", "Update JSON copied. Send it to the site owner to publish it for everyone.", "已复制更新 JSON。发给网站所有者即可对所有人发布。"))}><Copy className="h-3.5 w-3.5" />{T("Copiar para publicar", "Copy to publish", "复制以发布")}</Btn>
      </div>
    </div>
  );
}

function RunPanel({ spec }: { spec: UpdSpec }) {
  const r = runOf(spec.id)!;
  // The provider has no web search: nothing starts ticked, because no source was opened.
  const unchecked = !r.web && r.via !== "claude.ai";
  const [pick, setPick] = React.useState<boolean[]>([]);
  const [notes, setNotes] = React.useState(false);
  React.useEffect(() => { if (r.phase === "review") setPick(r.patches.map((p) => p.ok && !unchecked)); }, [r.phase, r.patches, unchecked]);
  const n = pick.filter(Boolean).length;
  if (r.phase === "error") return (
    <div className="mt-2.5"><Msg tone="bad">{r.err}</Msg>
      <div className="mt-2 flex gap-1.5"><Btn sm onClick={() => void startUpdate(spec)}>{T("Tentar de novo", "Try again", "重试")}</Btn><Btn sm v="ghost" onClick={() => discardRun(spec.id)}>{T("Fechar", "Close", "关闭")}</Btn></div></div>
  );
  if (r.phase !== "review") return (
    <div className="mt-2.5 border-t border-line pt-2.5" aria-live="polite">
      <div className="flex items-center gap-2 text-[13px] font-medium"><Loader2 className="h-4 w-4 animate-spin text-s7" />{r.phase === "research" ? unchecked ? T("Lendo os dados desta seção…", "Reading this section's data…", "正在阅读本节数据…") : T("Pesquisando na web e lendo as fontes…", "Searching the web and reading sources…", "正在联网搜索并阅读来源…") : T("Redigindo as mudanças propostas…", "Drafting the proposed changes…", "正在起草修改建议…")}</div>
      {r.searches.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{r.searches.slice(-8).map((q, i) => <span key={i} className="inline-flex max-w-full items-center gap-1 truncate rounded-full border border-line2 bg-panel px-2 py-0.5 text-[11.5px] text-ink2"><Search className="h-3 w-3 flex-none" /><span className="truncate">{q}</span></span>)}</div>}
      {r.notes && <p className="mt-2 line-clamp-3 whitespace-pre-line text-[12px] leading-snug text-ink3">{r.notes.slice(-500)}</p>}
    </div>
  );
  const ok = r.patches.filter((p) => p.ok).length;
  return (
    <div className="mt-2.5 border-t border-line pt-2.5">
      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
        <b className="text-[14px]">{ok ? T(ok + " mudança(s) proposta(s) para revisar", ok + " proposed change(s) to review", "待审核的修改建议：" + ok + " 处") : T("Nada a mudar: os dados continuam atuais", "Nothing to change: the data is still current", "无需修改：数据仍为最新")}</b>
        <span className="text-[11.5px] text-ink3">{modelName(r.model)}{r.via === "claude.ai" ? " · claude.ai" : ""}{!r.web ? " · " + T("sem busca na web", "no web search", "无联网搜索") : ""} · {r.searches.length} {T("buscas", "searches", "次搜索")} · {r.cites.length} {T("fontes", "sources", "个来源")}</span>
      </div>
      {unchecked && ok > 0 && <Msg tone="warn" className="mb-2">{T("Este provedor de IA não pesquisa na web: as sugestões vêm do que o modelo já sabia. Abra cada fonte antes de marcar.", "This AI provider does not search the web: these suggestions come from what the model already knew. Open each source before ticking it.", "该 AI 服务商不支持联网搜索：以下建议来自模型已有的知识。勾选前请逐一打开来源核对。")}</Msg>}
      {r.summary && <p className="mb-2 text-[13px] leading-snug text-ink2">{r.summary}</p>}
      <ul className="space-y-2">{r.patches.map((p, i) => <PatchRow key={i} p={p} on={!!pick[i]} set={(v) => setPick(pick.map((x, j) => (j === i ? v : x)))} />)}</ul>
      {r.cites.length > 0 && <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px]">{r.cites.slice(0, 10).map((c) => <SafeLink key={c.url} href={c.url} className="text-info underline-offset-2 hover:underline">{c.title ? c.title.slice(0, 60) + " · " : ""}{host(c.url)}</SafeLink>)}</div>}
      <button type="button" onClick={() => setNotes(!notes)} className="mt-2 text-[12px] font-medium text-ink2 underline-offset-2 hover:underline">{notes ? T("Ocultar notas da pesquisa", "Hide research notes", "隐藏调研笔记") : T("Ver notas da pesquisa", "See research notes", "查看调研笔记")}</button>
      {notes && <pre className="mt-1.5 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-panel p-2.5 text-[11.5px] leading-snug text-ink2">{r.notes}</pre>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {ok > 0 && <Btn sm v="primary" disabled={!n} onClick={() => { const k = applyRun(spec, pick); toast(T(k + " mudança(s) aplicada(s) neste navegador.", k + " change(s) applied in this browser.", "已在本浏览器应用 " + k + " 处修改。")); }}><Check className="h-3.5 w-3.5" />{T("Aplicar selecionadas", "Apply selected", "应用所选")} ({n})</Btn>}
        <Btn sm v="ghost" onClick={() => discardRun(spec.id)}><X className="h-3.5 w-3.5" />{ok ? T("Descartar", "Discard", "放弃") : T("Fechar", "Close", "关闭")}</Btn>
      </div>
    </div>
  );
}

function PatchRow({ p, on, set }: { p: Checked; on: boolean; set: (v: boolean) => void }) {
  const tag = p.op === "add" ? T("novo", "new", "新增") : p.op === "remove" ? T("remover", "remove", "删除") : T("alterar", "change", "修改");
  return (
    <li className={cn("rounded-lg border bg-panel p-2.5", p.ok ? "border-line" : "border-dashed border-line2 opacity-70")}>
      <label className="flex items-start gap-2.5">
        <input type="checkbox" className="mt-1 h-4 w-4 flex-none accent-[var(--ink)]" checked={on} disabled={!p.ok} onChange={(e) => set(e.target.checked)} />
        <span className="min-w-0 flex-1 text-[12.5px] leading-snug">
          <span className="flex flex-wrap items-center gap-1.5"><span className={cn("rounded px-1.5 text-[10.5px] font-bold uppercase", p.op === "remove" ? "bg-hot-soft text-hot" : p.op === "add" ? "bg-ok-soft text-ok" : "bg-info-soft text-info")}>{tag}</span><b className="font-semibold text-ink">{p.label}</b></span>
          {p.op !== "add" && <span className="mt-1 block text-ink3 line-through decoration-ink3/50">{val(p.old)}</span>}
          {p.op !== "remove" && <span className="mt-0.5 block text-ink">{val(p.value)}</span>}
          {p.why && <span className="mt-1 block text-ink2">{p.why}</span>}
          {p.source && <SafeLink href={p.source} className="mt-0.5 inline-flex items-center gap-0.5 text-info underline-offset-2 hover:underline">{host(p.source)}<ExternalLink className="h-3 w-3" /></SafeLink>}
          {!p.ok && <span className="mt-1 block font-medium text-hot">{T("Bloqueado pela verificação: ", "Blocked by the check: ", "未通过校验：")}{p.err}</span>}
        </span>
      </label>
    </li>
  );
}

/** Runs "Update using AI" for several modules one after another; each lands in its own review. */
export function UpdateAll({ specs, label }: { specs: UpdSpec[]; label?: string }) {
  useUpdates(); const ai = useAi();
  const [busy, setBusy] = React.useState(false);
  const run = async () => {
    if (!aiReady(ai)) return needAi();
    setBusy(true);
    try { for (const s of specs) { if (runOf(s.id)?.phase === "review") continue; await startUpdate(s); } }
    finally { setBusy(false); toast(T("Revisões prontas: confira cada seção.", "Reviews ready: check each section.", "审核已就绪：请逐节查看。")); }
  };
  const pending = specs.filter((s) => runOf(s.id)?.phase === "review").length;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {pending > 0 && <span className="text-[12.5px] font-medium text-s7">{pending} {T("revisão(ões) aguardando", "review(s) waiting", "项待审核")}</span>}
      <Btn sm v="brand" disabled={busy || anyRunning()} onClick={() => void run()}>{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}{label || T("Atualizar todas as seções", "Update every section", "更新全部章节")}</Btn>
    </div>
  );
}
