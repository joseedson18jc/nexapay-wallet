import React from "react";
import { ChartColumn, ChartLine, Download, Table2, X } from "lucide-react";
import { D, T, dayLbl, isoDay, money, moneyShort, num } from "@/lib/i18n";
import { hist, overview } from "@/lib/domain";
import { csv, deliver } from "@/lib/files";
import { Cols, LineChart } from "./charts";
import { Panel, Seg } from "./ui";

type Metric = "usd" | "pay" | "alert" | "stp";

export function Activity() {
  const [metric, setMetric] = React.useState<Metric>("usd");
  const [windowDays, setWindowDays] = React.useState<"7" | "14" | "30">("7");
  const [view, setView] = React.useState<"bar" | "line" | "table">("bar");
  const hs = hist(), usd = metric === "usd", percent = metric === "stp";
  const names = {
    usd: T("Volume USD","USD volume","美元金额"),
    pay: T("Pagamentos","Payments","付款笔数"),
    alert: T("Alertas","Alerts","预警"),
    stp: T("Processamento direto","Straight-through","直通率")
  };
  const values = (usd ? overview().week : hs[metric === "alert" ? "al" : metric]).slice(-Number(windowDays));
  const dates = values.map((_, i) => Date.now() - (values.length - 1 - i) * D);
  const labels = dates.map(dayLbl), name = names[metric], n = values.length;
  const series = [{name, data: values, color: "var(--s1)"}];
  const sum = values.reduce((a,b) => a+b, 0), avg = sum/n, peak = Math.max(...values);
  const fmt = (v: number) => usd ? money(v,"USD") : percent ? num(v,1)+"%" : num(v);
  const short = (v: number) => usd ? moneyShort(v,"USD") : fmt(v);
  const axis = (v: number) => usd ? (v >= 1e6 ? num(v/1e6,1)+"M" : v ? num(v/1000)+"k" : "0") : fmt(v);
  const download = () => deliver("nexapay-"+metric+"-"+n+"d.csv", csv([["date",percent ? "stp_pct" : metric,"source"],...values.map((v,i)=>[isoDay(dates[i]), +v.toFixed(4), i===n-1 ? "demo_24h" : "synthetic"])]),"text/csv;charset=utf-8");
  return <Panel className="min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-[16px] font-bold">{T("Atividade","Activity","业务动态")}</h2>
      <div className="flex gap-1">
        {([["bar",ChartColumn,T("Barras","Bars","柱状图")],["line",ChartLine,T("Linha","Line","折线图")],["table",Table2,T("Tabela","Table","表格")]] as const).map(([k,Ic,l]) =>
          <button type="button" key={k} className="nx-icon" aria-label={l} title={l} aria-pressed={view===k} onClick={()=>setView(k)}><Ic size={17}/></button>)}
        <button type="button" className="nx-icon" title={T("Baixar CSV","Export CSV","导出 CSV")} aria-label={T("Baixar CSV","Export CSV","导出 CSV")} onClick={download}><Download size={17}/></button>
      </div>
    </div>
    <div className="my-3 flex flex-wrap items-center justify-between gap-2">
      <select aria-label={T("Indicador","Metric","指标")} className="nx-select" value={metric} onChange={e=>setMetric(e.target.value as Metric)}>
        {Object.entries(names).map(([k,l])=><option value={k} key={k}>{l}</option>)}
      </select>
      {usd ? <span className="text-[12px] text-ink2">{T("Últimos 7 dias","Last 7 days","近 7 天")}</span> :
        <Seg size="sm" value={windowDays} onChange={setWindowDays} options={["7","14","30"].map(k=>[k as typeof windowDays,k+T(" dias"," days"," 天")])} />}
    </div>
    <div aria-live="polite" className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-ink2">
      {!percent && <span>{T("Total","Total","合计")} <b className="text-ink">{short(sum)}</b></span>}
      <span>{T("Média diária","Daily mean","日均")} <b className="text-ink">{usd || percent ? short(avg) : num(avg,1)}</b></span>
      <span>{T("Pico","Peak","峰值")} <b className="text-ink">{short(peak)}</b> · {labels[values.indexOf(peak)]}</span>
    </div>
    {view==="table" ? <div className="h-[185px] overflow-auto" tabIndex={0}><table className="tbl">
      <thead className="sticky top-0 bg-panel"><tr><th>{T("Data","Date","日期")}</th><th className="r">{name}</th></tr></thead>
      <tbody>{values.map((v,i)=><tr key={i}><td>{isoDay(dates[i])}</td><td className="r">{fmt(v)}</td></tr>)}</tbody>
    </table></div> : view==="line" ?
      <LineChart labels={labels} series={series} h={185} fmt={axis} detail={fmt} aria={name} area /> :
      <Cols labels={labels} series={series} h={185} fmt={axis} detail={fmt} aria={name} hiLast />}
    <p className="mt-2 text-[12px] text-ink2">{usd && T("Principal de origem em USD, inclusive nas conversões para CNY. ","USD principal includes conversions to CNY. ","美元本金包含兑换为人民币的部分。")}{T("Histórico simulado. O último ponto cobre as últimas 24 h da demonstração.","Simulated history. The last point covers the demo’s latest 24 hours.","模拟历史数据，最后一点为演示的最近 24 小时。")}</p>
  </Panel>;
}

export function PriorityFilter({value,change,counts}:{value:number;change:(v:number)=>void;counts:number[]}) {
  return <div className="mb-3 flex flex-wrap items-center gap-1.5">
    {counts.map((n,i)=><button type="button" className="nx-pill" key={i} aria-pressed={value===i} onClick={()=>change(i)}>{i ? "P"+i : T("Todas","All","全部")} · {n}</button>)}
    {!!value && <button type="button" className="nx-icon" aria-label={T("Limpar filtro","Clear filter","清除筛选")} onClick={()=>change(0)}><X size={15}/></button>}
  </div>;
}
