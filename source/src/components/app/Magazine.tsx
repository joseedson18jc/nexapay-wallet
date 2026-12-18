import { ExternalLink } from "lucide-react";
import { T } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import { Listen } from "./Listen";

/** NexMagazine News: NexaPay's company magazine (nexmagazine/index.html, next to index.html) shown inside the app.
 *  The copy here is read-only; the live magazine, with editing, reactions and new issues, runs on claude.ai. */
const LIVE = "https://claude.ai/artifact/2r6z52nxGTzD6j9rFRa3kN";

export default function Magazine() {
  useApp();
  const title = "NexMagazine News";
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-bold leading-tight sm:text-[32px]">{title}</h1>
          <p className="mt-1 max-w-[72ch] text-[14px] text-ink2">{T(
            "A revista da NexaPay: o time, a nossa história e o Brasil em números. Vire as páginas aqui; a edição ao vivo no Claude é onde o time comenta e escreve a próxima.",
            "NexaPay's company magazine: the team, our story and Brazil in numbers. Flip through it here; the live edition on Claude is where the team reacts and writes the next one.",
            "NexaPay 公司杂志：团队、我们的故事与巴西数据。可在此翻阅；团队在 Claude 上的实时版本中互动并撰写下一期。")}</p>
          <Listen k="p-mag" className="mt-3" />
        </div>
        <a href={LIVE} target="_blank" rel="noopener" className="inline-flex h-10 flex-none items-center gap-2 rounded-lg border border-line2 bg-panel px-3.5 text-[13.5px] font-medium text-ink hover:border-ink">
          {T("Edição ao vivo (Claude)", "Live edition (Claude)", "实时版本（Claude）")}<ExternalLink className="h-4 w-4 text-ink3" />
        </a>
      </div>
      <iframe src="./nexmagazine/index.html" title={title} loading="eager"
        className="block w-full overflow-hidden rounded-2xl border border-line bg-[#0b0b0b]" style={{ height: "max(640px, calc(100vh - 170px))" }} />
    </div>
  );
}
