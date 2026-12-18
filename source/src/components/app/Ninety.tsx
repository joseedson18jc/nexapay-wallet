import React from "react";
import { ExternalLink } from "lucide-react";
import { T, getLang } from "@/lib/i18n";
import { useApp } from "@/lib/store";

/** José's first 90 days: the tracker page (jose-90-days.html, next to index.html) shown inside the app.
 *  Here progress stays in the visitor's browser; the live board with the directors' shared targets runs on claude.ai. */
const LIVE = "https://claude.ai/artifact/RCisMw3VtFuFW8i6HGEcNJ";

export default function Ninety() {
  useApp();
  const ref = React.useRef<HTMLIFrameElement>(null);
  const [h, setH] = React.useState(1700);
  // The tracker follows the app's language and theme by itself once loaded; this only picks the first language.
  const src = React.useMemo(() => "./jose-90-days.html#" + getLang(), []);
  React.useEffect(() => {
    const f = ref.current;
    if (!f) return;
    let ro: ResizeObserver | null = null;
    const fit = () => {
      try {
        const d = f.contentDocument;
        if (!d?.body) return;
        ro?.disconnect();
        const set = () => setH(Math.max(640, d.documentElement.scrollHeight));
        ro = new ResizeObserver(set);
        ro.observe(d.body);
        set();
      } catch { /* served from another origin: keep the default height */ }
    };
    f.addEventListener("load", fit);
    fit();
    return () => { f.removeEventListener("load", fit); ro?.disconnect(); };
  }, []);
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-bold leading-tight sm:text-[32px]">{T("Os 90 dias do José", "José’s first 90 days", "José 的前 90 天")}</h1>
          <p className="mt-1 max-w-[72ch] text-[14px] text-ink2">{T(
            "Plano de 30-60-90 dias com rota, metas e metas dos diretores. Aqui o progresso fica salvo neste navegador; o quadro ao vivo no Claude é o que os diretores compartilham.",
            "30-60-90 day plan with the route, goals and director targets. Progress here is saved in this browser; the live board on Claude is the one the directors share.",
            "30-60-90 天计划：路线、目标与董事目标。此处的进度仅保存在本浏览器；董事共享的是 Claude 上的实时看板。")}</p>
        </div>
        <a href={LIVE} target="_blank" rel="noopener" className="inline-flex h-10 flex-none items-center gap-2 rounded-lg border border-line2 bg-panel px-3.5 text-[13.5px] font-medium text-ink hover:border-ink">
          {T("Quadro ao vivo (Claude)", "Live board (Claude)", "实时看板（Claude）")}<ExternalLink className="h-4 w-4 text-ink3" />
        </a>
      </div>
      <iframe ref={ref} src={src} title={T("Os 90 dias do José", "José’s first 90 days", "José 的前 90 天")} loading="eager"
        className="block w-full overflow-hidden rounded-2xl border border-line bg-panel" style={{ height: h }} />
    </div>
  );
}
