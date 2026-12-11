import React from "react";
import { Check, ShieldCheck, X, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { T, TA, ago, when } from "@/lib/i18n";
import { APPR_PERM, OPS, PERMS, ROLES, type Appr } from "@/lib/data";
import { app, useApp } from "@/lib/store";
import { canApprove, opName } from "@/lib/domain";
import * as A from "@/lib/actions";
import { Avatar, Btn, Chip, Panel } from "../ui";

/** Scrolls the detail pane into view on narrow screens after a row is picked. */
export function pickAndShow(fn: () => void, id: string) { fn(); if (innerWidth < 1024) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "smooth" })); }
export const rowKey = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } };
export const SubH = ({ children, right, first }: { children: React.ReactNode; right?: React.ReactNode; first?: boolean }) => <div className={cn("mb-2.5 flex flex-wrap items-end justify-between gap-2", first ? "mt-0" : "mt-8")}><h3 className="text-[16px] font-bold">{children}</h3>{right && <span className="text-[12.5px] text-ink3">{right}</span>}</div>;
export const Split = ({ children, wide }: { children: React.ReactNode; wide?: boolean }) => <div className={cn("grid items-start gap-5", wide ? "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]")}>{children}</div>;
export const Detail = ({ id, children, className }: { id: string; children: React.ReactNode; className?: string }) => <Panel id={id} className={cn("scroll-mt-28 lg:sticky lg:top-[124px]", className)}>{children}</Panel>;
export const Mini = ({ l, v, sub, tone }: { l: React.ReactNode; v: React.ReactNode; sub?: React.ReactNode; tone?: "hot" | "brand" }) => (
  <div className={cn("min-w-0 rounded-[14px] border p-4", tone === "brand" ? "border-brand bg-brand-soft" : "border-line bg-panel")}>
    <div className="text-[13px] text-ink2">{l}</div><div className={cn("fig mt-0.5 text-[22px] font-bold leading-tight [overflow-wrap:anywhere]", tone === "hot" && "text-hot")}>{v}</div>{sub && <div className="mt-0.5 text-[12.5px] text-ink3">{sub}</div>}
  </div>
);

/** Four-eyes requests: the requester cannot approve, and only roles allowed by the policy can. */
export function Approvals({ kinds, title, empty }: { kinds: Appr["kind"][]; title?: string; empty?: string }) {
  const { S } = useApp();
  const pend = S.approvals.filter((a) => a.st === "pending" && kinds.indexOf(a.kind) >= 0), done = S.approvals.filter((a) => a.st !== "pending" && kinds.indexOf(a.kind) >= 0).slice(0, 4);
  if (!pend.length && !done.length && !empty) return null;
  return (
    <div>
      <div className="mb-2.5 mt-8 flex flex-wrap items-end justify-between gap-2"><h3 className="flex items-center gap-2 text-[16px] font-bold"><Users className="h-4 w-4 text-ink3" />{title || T("Aguardando a 2ª pessoa", "Awaiting the second person", "等待第二人批准")}</h3><span className="text-[12.5px] text-ink3">{T("Quem pediu não pode aprovar", "The requester cannot approve", "申请人不能自行批准")}</span></div>
      {pend.length ? <div className="flex flex-col gap-2">{pend.map((a) => { const okR = PERMS[APPR_PERM[a.kind]].ok || PERMS[APPR_PERM[a.kind]].roles, who = OPS.filter((o) => okR.indexOf(o.role) >= 0 && o.id !== a.by), me = canApprove(a); return (
        <div key={a.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line2 bg-panel p-3 shadow-[inset_3px_0_0_var(--warn-fill)]">
          <Avatar op={a.by} className="h-8 w-8" />
          <div className="min-w-[220px] flex-1">
            <div className="text-[14px] font-semibold leading-snug">{TA(a.what)}</div>
            <div className="text-[12.5px] text-ink2">{opName(a.by)} · {when(a.at)}{a.why ? " · “" + a.why + "”" : ""} · <span className="mono">{a.id}</span></div>
            <div className="mt-0.5 text-[12px] text-ink3">{T("Pode aprovar: ", "Can approve: ", "可批准：") + who.map((o) => o.n).join(", ")}</div>
          </div>
          <div className="flex gap-1.5">
            {a.by === app.S.op ? <Btn sm v="ghost" onClick={() => A.apprCancel(a.id)}>{T("Retirar pedido", "Withdraw", "撤回")}</Btn> : <>
              <Btn sm v="danger" disabled={!me} onClick={() => A.apprDecide(a.id, false)}><X className="h-3.5 w-3.5" />{T("Recusar", "Reject", "驳回")}</Btn>
              <Btn sm v="primary" disabled={!me} onClick={() => A.apprDecide(a.id, true)}><Check className="h-3.5 w-3.5" />{T("Aprovar", "Approve", "批准")}</Btn></>}
          </div>
        </div>); })}</div>
        : <Panel className="py-3"><p className="text-center text-[13.5px] text-ink3">{empty || T("Nada aguardando.", "Nothing waiting.", "暂无待批事项。")}</p></Panel>}
      {done.length > 0 && <p className="mt-2 text-[12.5px] leading-relaxed text-ink3">{done.map((a) => TA(a.what) + ": " + (a.st === "approved" ? T("aprovado por ", "approved by ", "批准人 ") : T("recusado por ", "rejected by ", "驳回人 ")) + opName(a.ok) + " (" + ago(a.okAt || a.at) + ")").join(" · ")}</p>}
    </div>
  );
}

export function PermPill({ ok, who }: { ok: boolean; who: string }) {
  return ok ? <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-2.5 py-1 text-[12.5px] font-medium text-ok"><ShieldCheck className="h-3.5 w-3.5" />{T("Seu papel pode agir aqui", "Your role can act here", "您的角色可在此操作")}</span>
    : <span className="inline-flex items-center gap-1.5 rounded-full bg-sunk px-2.5 py-1 text-[12.5px] text-ink2">{T("Somente leitura · pode agir: ", "Read-only · can act: ", "仅可查看 · 可操作：") + who}</span>;
}
export const roleOf = (op: string) => { const o = OPS.find((x) => x.id === op); return o ? TA(ROLES[o.role]) : ""; };
export const NoteTxt = ({ children }: { children: React.ReactNode }) => <p className="mt-2 text-[12.5px] leading-relaxed text-ink3">{children}</p>;
export { Chip };
