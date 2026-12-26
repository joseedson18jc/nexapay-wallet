import React from "react";
import { Download, Loader2, Play, PlayCircle } from "lucide-react";
import { nx } from "@/lib/locked";
import { T } from "@/lib/i18n";
import { Panel } from "./ui";

/** The review explained on video (Mandarin narration). Chinese and English subtitles are burnt into the picture,
 *  so they show on every phone and browser without a captions track to switch on. */
const SRC = "./video/nexapay-risk-explainer.mp4";
const POSTER = "./video/nexapay-risk-explainer.jpg";

/** On the closed site the video is encrypted: its poster is opened at once, the 19 MB video only on play or download. */
function useVideo() {
  const n = nx();
  const [poster, setPoster] = React.useState(n ? "" : POSTER);
  const [src, setSrc] = React.useState(n ? "" : SRC);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => { if (n) n.url(POSTER.slice(2)).then(setPoster).catch(() => {}); }, [n]);
  const load = React.useCallback(async () => {
    if (src) return src;
    setBusy(true);
    try { const u = await n!.url(SRC.slice(2)); setSrc(u); return u; } finally { setBusy(false); }
  }, [n, src]);
  return { locked: !!n, poster, src, busy, load };
}

export function RiskVideo() {
  const v = useVideo();
  const vid = React.useRef<HTMLVideoElement>(null);
  const play = async () => { try { await v.load(); requestAnimationFrame(() => vid.current?.play().catch(() => {})); } catch { /* stays on the poster */ } };
  const download = async (e: React.MouseEvent) => {
    if (!v.locked || v.src) return;
    e.preventDefault();
    try { const u = await v.load(); const a = document.createElement("a"); a.href = u; a.download = "NexaPay risk review explainer.mp4"; document.body.appendChild(a); a.click(); a.remove(); } catch { /* ignore */ }
  };
  return (
    <section id="s-video" className="mb-6 scroll-mt-28">
      <Panel className="relative overflow-hidden border-2 border-brand">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[.14em] text-ink3">
              <PlayCircle className="h-4 w-4 text-brand" aria-hidden="true" />
              {T("Em vídeo · 2 min 38 s", "On video · 2 min 38 s", "视频 · 2 分 38 秒")}
            </p>
            <h2 className="mt-1 font-display text-[22px] font-bold leading-tight sm:text-[26px]">
              {T("A revisão de risco, explicada em vídeo", "The risk review, explained on video", "风险评审视频讲解")}
            </h2>
          </div>
          <a href={v.src || SRC} onClick={download} download="NexaPay risk review explainer.mp4" className="inline-flex flex-none items-center gap-1.5 rounded-full border border-line2 bg-panel px-3.5 py-1.5 text-[13px] font-semibold text-ink2 transition hover:border-ink hover:text-ink">
            <Download className="h-4 w-4" aria-hidden="true" />{T("Baixar vídeo", "Download video", "下载视频")}
          </a>
        </div>
        {v.src ? (
          <video ref={vid} controls playsInline preload="metadata" poster={v.poster || undefined} src={v.src}
            aria-label={T("Vídeo da revisão de risco da NexaPay", "NexaPay risk review video", "NexaPay 风险评审视频")}
            className="block aspect-video w-full rounded-xl bg-[#0b1f4d] shadow-lg" />
        ) : (
          <button type="button" onClick={play} disabled={v.busy} data-video="poster"
            aria-label={T("Assistir ao vídeo da revisão de risco", "Play the risk review video", "播放风险评审视频")}
            className="relative block aspect-video w-full overflow-hidden rounded-xl bg-[#0b1f4d] bg-cover bg-center shadow-lg" style={v.poster ? { backgroundImage: `url(${v.poster})` } : undefined}>
            <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#ffc414] text-[#0b0b0b] shadow-lg">
              {v.busy ? <Loader2 className="h-7 w-7 animate-spin" /> : <Play className="ml-1 h-7 w-7 fill-current" />}
            </span>
          </button>
        )}
        <p className="mt-3 text-[13px] text-ink2">{T(
          "Narração em mandarim. As legendas em chinês e inglês já vêm gravadas na imagem: aparecem em qualquer celular ou navegador, sem precisar ativar nada.",
          "Mandarin narration. Chinese and English subtitles are burnt into the picture, so they show on any phone or browser with nothing to switch on.",
          "普通话旁白。中英文字幕已嵌入画面，任何手机或浏览器都能直接看到，无需另外开启。")}</p>
      </Panel>
    </section>
  );
}
