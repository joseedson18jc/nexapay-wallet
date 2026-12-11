import { Check, Download, KeyRound, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { D, T, TA, ago, clockS, stamp } from "@/lib/i18n";
import { KEY_MAX_DAYS, OPS, PARTNER_L, PERMS, ROLES, ROLE_ORDER, STAGES, type AuditCat, type Perm } from "@/lib/data";
import { can, me, setTab, setUI, useApp } from "@/lib/store";
import { custName, opName, payeeName } from "@/lib/domain";
import { auditCSV, deliver } from "@/lib/files";
import * as A from "@/lib/actions";
import { Avatar, Btn, Chip, Empty, Pills, Table, Tabs, Toggle } from "../ui";
import { Approvals, NoteTxt, SubH } from "./shared";

export default function ModSys() {
  const { UI } = useApp();
  const tab = UI.tab.sys || "staff";
  return <>
    <Tabs value={tab} onChange={(v) => setTab("sys", v)} items={[["staff", T("Equipe e papéis", "Staff and roles", "员工与角色")], ["prov", T("Provedores e rotas", "Providers and routing", "通道与提供方")], ["flags", T("Chaves de recurso", "Feature switches", "功能开关")], ["keys", T("Chaves de API e webhooks", "API keys and webhooks", "API 密钥与 Webhook")], ["ver", T("Versões do app", "App versions", "应用版本")]]} />
    {tab === "staff" ? <StaffTab /> : tab === "prov" ? <ProvTab /> : tab === "flags" ? <FlagsTab /> : tab === "keys" ? <KeysTab /> : <VerTab />}
  </>;
}

function StaffTab() {
  const { S, UI } = useApp();
  const sub = UI.tab.staff || "roles", dis = !can("staff"), myRole = me().role;
  const AF: [string, [string, string, string], AuditCat[] | null][] = [["all", ["Todas", "All", "全部操作"], null], ["kyb", ["KYB", "KYB", "KYB"], ["kyb"]], ["freeze", ["Congelar / descongelar", "Freeze / unfreeze", "冻结 / 解冻"], ["freeze"]], ["lim", ["Limites", "Limits", "限额"], ["lim"]], ["refund", ["Estornos", "Refunds", "退款"], ["refund"]], ["sid", ["Seller ID", "Seller ID", "Seller ID"], ["sid"]], ["staff", ["Equipe", "Staff", "员工"], ["staff"]], ["sys", ["Sistema", "System", "系统"], ["sys"]], ["ai", ["Claude (IA)", "Claude (AI)", "Claude（AI）"], ["ai"]], ["radar", ["Radar", "Radar", "雷达"], ["radar"]], ["other", ["Outros", "Other", "其他"], ["pay", "fx", "funds", "comp", "esc"]]];
  const af = AF.find((x) => x[0] === UI.audF) || AF[0], rows = S.audit.filter((a) => !af[2] || af[2].indexOf(a.cat) >= 0).filter((a) => Date.now() - a.t < 30 * D);
  const PR: (Perm | "view")[] = ["view", "kyb", "freeze", "lim", "refund", "sid", "staff", "keys", "pay", "exc", "fx", "funds", "comp", "esc", "msg", "sys"];
  return <>
    <Pills className="mb-4" value={sub} onChange={(v) => setTab("staff", v)} items={[["people", T("Equipe", "Staff", "员工")], ["roles", T("Papéis e permissões", "Roles and permissions", "角色与权限")], ["audit", T("Trilha de auditoria", "Audit log", "审计日志")]]} />
    {sub === "people" && <Table><thead><tr><th>{T("Pessoa", "Person", "员工")}</th><th>{T("Papel", "Role", "角色")}</th><th className="hidden sm:table-cell">{T("Último acesso", "Last active", "最近活动")}</th><th className="hidden sm:table-cell">2FA</th><th>{T("Acesso", "Access", "访问")}</th></tr></thead>
      <tbody>{OPS.map((o) => <tr key={o.id} className={o.id === S.op ? "sel" : ""}><td><span className="flex items-center gap-2"><Avatar op={o.id} /><b>{o.n}</b>{o.zh && <span lang="zh-CN" className="text-ink3">{o.zh}</span>}</span></td><td>{TA(ROLES[o.role])}</td><td className="hidden text-ink2 sm:table-cell">{ago(S.staff[o.id].last)}</td><td className="hidden sm:table-cell"><Chip tone="ok">{T("ativo", "on", "已开启")}</Chip></td>
        <td><Toggle on={S.staff[o.id].on} label={o.n} disabled={dis || o.id === S.op} onClick={() => A.staffToggle(o.id)} /></td></tr>)}</tbody></Table>}
    {sub === "roles" && <>
      <Table><thead><tr><th>{T("Permissão", "Permission", "权限")}</th>{ROLE_ORDER.map((r) => <th key={r} className={cn("text-center", r === myRole && "bg-brand-soft text-ink")}>{TA(ROLES[r])}</th>)}</tr></thead>
        <tbody>{PR.map((k) => <tr key={k}><td className="min-w-[210px]"><b>{k === "view" ? T("Ver empresas, vendedores e saldos", "View businesses, sellers and balances", "查看企业、卖家与余额") : TA(PERMS[k].lbl)}</b></td>
          {ROLE_ORDER.map((r) => { const ok = k === "view" ? r !== "cs" : PERMS[k].roles.indexOf(r) >= 0, ro = k === "view" && r === "cs"; return <td key={r} className={cn("text-center text-[12.5px]", r === myRole && "bg-brand-soft")}>{ok ? <span className="inline-flex items-center gap-1 font-medium text-ok"><Check className="h-3.5 w-3.5" strokeWidth={2.5} />{T("pode agir", "can act", "可操作")}</span> : ro ? <span className="text-ink2">{T("só leitura", "read-only", "只读")}</span> : <Minus className="mx-auto h-3.5 w-3.5 text-ink3" />}</td>; })}</tr>)}</tbody></Table>
      <NoteTxt>{T("“4 olhos”: a mesma pessoa não pode pedir e aprovar. Seu papel está destacado. Troque de operador no topo para testar.", "“4-eyes”: the same person cannot request and approve. Your role is highlighted. Switch operator at the top to test.", "“四眼”：同一人不能既申请又批准。您的角色已高亮。可在顶部切换操作员测试。")}</NoteTxt>
    </>}
    {sub === "audit" && <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><Pills value={af[0]} onChange={(v) => setUI({ audF: v })} items={AF.map((x) => [x[0], TA(x[1])] as [string, string])} /><Btn sm onClick={() => deliver("nexapay-audit-log.csv", auditCSV(), "text/csv")}><Download className="h-3.5 w-3.5" />{T("Exportar trilha", "Export audit log", "导出审计日志")}</Btn></div>
      <SubH first right={T("Últimos 30 dias · " + rows.length + " registros", "Last 30 days · " + rows.length + " entries", "近 30 天 · " + rows.length + " 条")}>{T("Trilha de auditoria", "Audit log", "审计日志")}</SubH>
      <Table maxH={520}><thead><tr><th>{T("Hora", "Time", "时间")}</th><th>{T("Pessoa", "Staff", "员工")}</th><th>{T("Ação", "Action", "操作")}</th><th className="hidden md:table-cell">{T("Objeto", "Target", "对象")}</th><th className="hidden lg:table-cell">{T("Motivo", "Reason", "原因")}</th><th>{T("4 olhos", "4-eyes", "四眼审批")}</th></tr></thead>
        <tbody>{rows.length ? rows.map((a, i) => <tr key={i}><td className="mono whitespace-nowrap text-[12.5px]">{stamp(a.t)}</td><td className="whitespace-nowrap">{opName(a.op)}</td><td className="min-w-[180px]">{TA(a.a)}<small className="md:hidden">{a.ref}</small></td><td className="hidden md:table-cell">{a.ref}</td><td className="hidden text-ink2 lg:table-cell">{Array.isArray(a.why) ? TA(a.why) : a.why || "—"}</td>
          <td>{!a.eyes || a.eyes === "none" ? <Chip tone="mute">{T("não exige", "not required", "不需要")}</Chip> : a.eyes === "pending" ? <Chip tone="warn">{T("pendente", "pending", "待批准")}</Chip> : <Chip tone="ok">{opName(a.eyes) + T(" aprovou", " approved", " 已批准")}</Chip>}</td></tr>) : <tr><td colSpan={6}><Empty>—</Empty></td></tr>}</tbody></Table>
      <NoteTxt>{T("A trilha só aceita novos registros: nada pode ser alterado ou apagado.", "The audit log is append-only: nothing can be changed or deleted.", "审计日志只能追加，不能修改或删除。")}</NoteTxt>
    </>}
  </>;
}

function ProvTab() {
  const { S } = useApp();
  const dis = !can("sys");
  const CAP: Record<string, [string, string, string]> = { br: ["Custódia, câmbio, Pix de entrada e saída", "Custody, FX, Pix in and out", "托管、换汇、Pix 入金与付款"], cn: ["Repasse em CNY, checagem da conta de recebimento", "CNY payout, receiving-account check", "CNY 付款、收款账户核验"], usd: ["Contas nomeadas em USD, transferências em USD", "USD named accounts, USD transfers", "USD 实名账户、USD 转账"], ar: ["Câmbio ARS, repasse CBU/CVU", "ARS FX, CBU/CVU payout", "ARS 换汇、CBU/CVU 付款"] };
  const CTY: Record<string, [string, string, string]> = { br: ["Brasil", "Brazil", "巴西"], cn: ["China", "China", "中国"], usd: ["—", "—", "—"], ar: ["Argentina", "Argentina", "阿根廷"] };
  const route: [string, string][] = [["USD → CNY", TA(PARTNER_L.cn)], ["BRL · Pix " + T("entrada / saque", "in / withdrawal", "入金 / 提现"), TA(PARTNER_L.br)], ["USD → USD", TA(PARTNER_L.usd)], ["USD → ARS", TA(PARTNER_L.ar) + (S.flags.ar ? "" : T(" (fora do ar)", " (not live)", "（未上线）"))]];
  return <>
    <p className="mb-3 rounded-lg bg-sunk px-3 py-2 text-[13px] text-ink2">{T("Credenciais mostram só nome e status, nunca o conteúdo da chave.", "Credentials show name and status only, never the secret itself.", "凭证仅显示名称与状态，从不显示密钥内容。")}</p>
    <Table><thead><tr><th>{T("Provedor", "Provider", "提供方")}</th><th className="hidden md:table-cell">{T("País", "Country", "国家")}</th><th className="hidden lg:table-cell">{T("Capacidades", "Capabilities", "能力")}</th><th>{T("Status", "Status", "状态")}</th><th>Webhook</th><th className="hidden sm:table-cell">{T("Credencial", "Credential", "凭证")}</th><th /></tr></thead>
      <tbody>{S.conns.map((c) => <tr key={c.k}><td className="min-w-[160px]"><b>{TA(PARTNER_L[c.k])}</b><small className="lg:hidden">{TA(CAP[c.k])}</small></td><td className="hidden md:table-cell">{TA(CTY[c.k])}</td><td className="hidden text-ink2 lg:table-cell">{TA(CAP[c.k])}</td>
        <td>{c.st === "up" ? <Chip tone="ok">{T("rodando", "running", "运行中")}</Chip> : c.st === "integrating" ? <Chip tone="info">{T("integrando", "integrating", "接入中")}</Chip> : <Chip tone="mute">{T("fora do ar", "not live", "未上线")}</Chip>}</td>
        <td>{c.hook === "ok" ? <Chip tone="ok">{T("normal", "normal", "正常")}</Chip> : c.hook === "delay" ? <Chip tone="warn">{T("atraso 2 min", "2 min delay", "延迟 2 分钟")}</Chip> : <Chip tone="mute">{T("não configurado", "not set up", "未配置")}</Chip>}</td>
        <td className="mono hidden text-[12.5px] sm:table-cell">{c.cred ? c.cred + " · " + (c.st === "up" ? T("válida", "valid", "有效") : T("a configurar", "to configure", "待配置")) : "—"}</td>
        <td className="text-right">{c.st === "up" && <Btn sm v="ghost" disabled={dis} onClick={() => A.connTest(c.k)}>{T("Testar", "Test", "测试")}{c.ms ? " · " + c.ms + " ms" : ""}</Btn>}</td></tr>)}</tbody></Table>
    <SubH>{T("Regras de roteamento", "Routing rules", "路由规则")}</SubH>
    <ul className="divide-y divide-line rounded-xl border border-line bg-panel">{route.map(([a, b]) => <li key={a} className="flex justify-between gap-3 px-4 py-2.5 text-[13.5px]"><span className="text-ink2">{a}</span><b>{b}</b></li>)}</ul>
  </>;
}

function FlagsTab() {
  const { S } = useApp();
  const dis = !can("sys");
  const FL: [keyof typeof S.flags, [string, string, string], [string, string, string], [string, string, string]][] = [
    ["br", ["Brasil", "Brazil", "巴西"], ["País", "Country", "国家"], ["Instituição licenciada pronta; contas podem abrir.", "Licensed institution ready; accounts can open.", "持牌机构已就绪，可开户。"]],
    ["ar", ["Argentina", "Argentina", "阿根廷"], ["País", "Country", "国家"], ["Abre quando a instituição licenciada e o canal ARS estiverem no ar.", "Opens once the licensed institution and the ARS channel are live.", "持牌机构和 ARS 通道上线后开放。"]],
    ["payUSD", ["Repasses em USD", "USD payouts", "USD 付款"], ["Repasse", "Payout", "付款"], ["Para contas nomeadas em USD de fornecedores.", "To suppliers' USD named accounts.", "付至供应商 USD 实名账户。"]],
    ["payCNY", ["Repasses em CNY", "CNY payouts", "CNY 付款"], ["Repasse", "Payout", "付款"], ["Pelo parceiro de repasse na China.", "Through the China payout partner.", "经中国付款合作方。"]],
    ["fund", ["Aporte em BRL via Pix", "BRL funding via Pix", "Pix 入金（BRL）"], ["Meio de aporte", "Funding method", "入金方式"], ["Pix é um meio de aportar em BRL, não uma moeda.", "Pix is a way to fund in BRL, not a currency.", "Pix 是 BRL 入金方式，不是币种。"]],
    ["escrow", ["Escrow · Fase 2", "Escrow · Phase 2", "托管 · 第二阶段"], ["Produto", "Product", "产品"], ["Desligado: o app mostra só a página de apresentação.", "Off: the app shows the intro page only.", "关闭时应用仅显示介绍页。"]],
    ["finance", ["Financiamento · Fase 3", "Trade finance · Phase 3", "贸易融资 · 第三阶段"], ["Produto", "Product", "产品"], ["Planejado; sem credores conectados.", "Planned; no lenders connected.", "规划中，尚未接入放款机构。"]],
  ];
  return <>
    <ul className="divide-y divide-line rounded-xl border border-line bg-panel">{FL.map(([k, l, ty, d]) => <li key={k} className="flex items-center gap-3 px-4 py-3"><Toggle on={!!S.flags[k]} label={TA(l)} disabled={dis} onClick={() => A.flagToggle(k)} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2 text-[14px] font-medium">{TA(l)}<Chip tone="mute">{TA(ty)}</Chip></div><div className="text-[12.5px] text-ink3">{TA(d)}</div></div><span className={cn("text-[12.5px] font-semibold", S.flags[k] ? "text-ok" : "text-ink3")}>{S.flags[k] ? T("ligado", "on", "开") : T("desligado", "off", "关")}</span></li>)}</ul>
    <NoteTxt>{T("Os efeitos são imediatos no app: desligar CNY bloqueia a opção; ligar escrow abre a ordem protegida.", "Effects are immediate in the app: switching CNY off blocks the option; switching escrow on opens the protected order.", "对应用即时生效：关闭 CNY 会禁用该选项；打开托管则显示保障订单。")}</NoteTxt>
  </>;
}

function KeysTab() {
  const { S } = useApp();
  const ev = S.payments.flatMap((p) => p.t.map((t, i) => ({ t, i, p })).filter((x) => x.t && x.i >= 2)).sort((a, b) => b.t - a.t).slice(0, 10);
  return <>
    <Table><thead><tr><th>{T("Chave", "Key", "密钥")}</th><th>{T("Rotacionada", "Rotated", "轮换时间")}</th><th>{T("Política", "Policy", "策略")}</th><th /></tr></thead>
      <tbody>{Object.keys(S.keys).map((k) => { const d = Math.floor((Date.now() - S.keys[k]) / D), old = d > KEY_MAX_DAYS, pend = S.approvals.some((a) => a.kind === "key" && a.ref === k && a.st === "pending"); return <tr key={k}><td><span className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-ink3" /><b className="mono">{k}</b></span></td><td>{T("há " + d + " dias", d + " days ago", d + " 天前")}</td><td>{old ? <Chip tone="bad">{T("vencida (> 90 dias)", "overdue (> 90 days)", "已逾期（> 90 天）")}</Chip> : <Chip tone="ok">{T("em dia", "within 90 days", "90 天内")}</Chip>}</td>
        <td className="text-right"><Btn sm v={old ? "primary" : "ghost"} disabled={!can("keys") || pend} onClick={() => A.keyRotate(k)}>{pend ? T("aguarda 2ª pessoa", "awaiting 2nd person", "待第二人") : T("Rotacionar (4 olhos)", "Rotate (4-eyes)", "轮换（四眼）")}</Btn></td></tr>; })}</tbody></Table>
    <Approvals kinds={["key"]} empty={T("Nenhuma rotação pendente.", "No rotation pending.", "没有待批准的轮换。")} />
    <SubH right={T("Eventos recebidos dos parceiros", "Events received from partners", "来自合作方的事件")}>{T("Log de webhooks", "Webhook log", "Webhook 日志")}</SubH>
    <Table><thead><tr><th>{T("Hora", "Time", "时间")}</th><th>{T("Evento", "Event", "事件")}</th><th className="hidden sm:table-cell">{T("Referência", "Reference", "编号")}</th><th>HTTP</th></tr></thead>
      <tbody>{ev.map((x, j) => <tr key={j}><td className="mono whitespace-nowrap text-[12.5px]">{clockS(x.t)}</td><td className="min-w-[180px]">{TA(STAGES[x.i])}<small>{custName(x.p.cust)} → {payeeName(x.p)}</small></td><td className="mono hidden text-[12.5px] sm:table-cell">{x.p.id}</td><td><Chip tone="ok">200</Chip></td></tr>)}</tbody></Table>
  </>;
}

function VerTab() {
  const { S } = useApp();
  return <Table><thead><tr><th>App</th><th>{T("Atual", "Current", "当前")}</th><th>{T("Mínima suportada", "Minimum supported", "最低支持")}</th></tr></thead><tbody>{S.versions.map((v, i) => <tr key={i}><td><b>{TA(v.app)}</b></td><td className="mono">{v.v}</td><td className="mono">{v.min}</td></tr>)}</tbody></Table>;
}
