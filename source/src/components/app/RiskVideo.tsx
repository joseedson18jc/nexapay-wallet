import { Download, PlayCircle } from "lucide-react";
import { T } from "@/lib/i18n";
import { Panel } from "./ui";

/** The review explained on video (Mandarin narration). Chinese and English subtitles are burnt into the picture,
 *  so they show on every phone and browser without a captions track to switch on. */
const SRC = "./video/nexapay-risk-explainer.mp4";
const POSTER = "./video/nexapay-risk-explainer.jpg";

export function RiskVideo() {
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
          <a href={SRC} download="NexaPay risk review explainer.mp4" className="inline-flex flex-none items-center gap-1.5 rounded-full border border-line2 bg-panel px-3.5 py-1.5 text-[13px] font-semibold text-ink2 transition hover:border-ink hover:text-ink">
            <Download className="h-4 w-4" aria-hidden="true" />{T("Baixar vídeo", "Download video", "下载视频")}
          </a>
        </div>
        <video controls playsInline preload="metadata" poster={POSTER} src={SRC}
          aria-label={T("Vídeo da revisão de risco da NexaPay", "NexaPay risk review video", "NexaPay 风险评审视频")}
          className="block aspect-video w-full rounded-xl bg-[#0b1f4d] shadow-lg" />
        <p className="mt-3 text-[13px] text-ink2">{T(
          "Narração em mandarim. As legendas em chinês e inglês já vêm gravadas na imagem: aparecem em qualquer celular ou navegador, sem precisar ativar nada.",
          "Mandarin narration. Chinese and English subtitles are burnt into the picture, so they show on any phone or browser with nothing to switch on.",
          "普通话旁白。中英文字幕已嵌入画面，任何手机或浏览器都能直接看到，无需另外开启。")}</p>
      </Panel>
    </section>
  );
}
