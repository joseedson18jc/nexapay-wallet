import React from "react";
import { createPortal } from "react-dom";
import { History, KeyRound, LogOut, UserRound } from "lucide-react";
import { T } from "@/lib/i18n";
import { nx } from "@/lib/locked";

const Access = React.lazy(() => import("./Access"));
const Audit = React.lazy(() => import("./Audit"));

/** Header chip on the closed site: who is signed in, Sign out, and (admins) the access manager and the audit trail. */
export function Account() {
  const n = nx();
  const [open, setOpen] = React.useState(false);
  const [mgr, setMgr] = React.useState(false);
  const [trail, setTrail] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  if (!n) return null;
  const name = n.user || "—";
  return (
    <div ref={ref} className="relative" data-account="">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu"
        aria-label={T("Sua conta: ", "Your account: ", "您的账户：") + name}
        className="flex h-9 items-center gap-2 rounded-lg px-1.5 text-ink2 hover:bg-sunk hover:text-ink">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-[#111110] text-[12.5px] font-bold uppercase text-[#ffc414]">{name.slice(0, 1)}</span>
        <span className="hidden max-w-[120px] truncate text-[13px] font-semibold text-ink lg:block">{name}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-50 w-[min(280px,calc(100vw-24px))] rounded-xl border border-line2 bg-panel p-2 shadow-pop">
          <p className="flex items-center gap-2 px-3 pb-2 pt-1.5 text-[12.5px] text-ink3"><UserRound className="h-4 w-4" />{T("Conectado como ", "Signed in as ", "当前登录：")}<b className="truncate text-ink">{name}</b></p>
          {n.admin && (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); setMgr(true); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium hover:bg-sunk">
              <KeyRound className="h-4 w-4 text-ink3" />{T("Gerenciar acessos", "Manage access", "管理访问权限")}
            </button>
          )}
          {n.admin && n.audit && (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); setTrail(true); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium hover:bg-sunk">
              <History className="h-4 w-4 text-ink3" />{T("Trilha de auditoria", "Audit trail", "审计记录")}
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => { void n.logout(); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium hover:bg-sunk">
            <LogOut className="h-4 w-4 text-ink3" />{T("Sair", "Sign out", "退出登录")}
          </button>
        </div>
      )}
      {/* The header blurs what is behind it, which would trap a fixed panel inside it: the manager goes on <body>. */}
      {mgr && createPortal(<React.Suspense fallback={null}><Access onClose={() => setMgr(false)} /></React.Suspense>, document.body)}
      {trail && createPortal(<React.Suspense fallback={null}><Audit onClose={() => setTrail(false)} /></React.Suspense>, document.body)}
    </div>
  );
}
