import { cn } from "@/lib/utils";
import { TA, type L3 } from "@/lib/i18n";
import { go, subOf, useApp, type Page } from "@/lib/store";

/** The page's own sub-menu as a row of pills (the sidebar shows the same list), so phones can switch without the drawer. */
export function SubNav({ page, items }: { page: Page; items: readonly [string, L3][] }) {
  useApp();
  const cur = subOf(page);
  return (
    <nav aria-label="Sub-menu" className="scroll-x no-sb -mx-1 mb-6 flex gap-1.5 px-1 pb-1">
      {items.map(([k, l], i) => (
        <button key={k} type="button" aria-current={cur === k ? "page" : undefined} onClick={() => go({ page, tab: k })}
          className={cn("flex-none whitespace-nowrap rounded-full border px-3 py-1.5 text-[13px] font-medium transition",
            cur === k ? "border-ink bg-ink text-bg" : "border-line2 bg-panel text-ink2 hover:border-ink hover:text-ink")}>
          <span className="mr-1 tabular-nums opacity-60">{String(i + 1).padStart(2, "0")}</span>{TA(l)}
        </button>
      ))}
    </nav>
  );
}
