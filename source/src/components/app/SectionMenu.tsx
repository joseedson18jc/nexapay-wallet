import React from "react";
import { ListTree } from "lucide-react";
import { T } from "@/lib/i18n";

/** Read the mounted headings on open so lazy pages, filters and translations stay in sync. */
export function SectionMenu() {
  const host = React.useRef<HTMLDetailsElement>(null);
  const [items,setItems] = React.useState<{name:string;target:HTMLElement}[]>([]);
  const title = T("Nesta página","On this page","本页目录");
  React.useEffect(()=>{
    const close = (e:Event) => {
      const el = host.current;
      if (!el?.open) return;
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        el.querySelector("summary")?.focus();
      } else if (el.contains(e.target as Node)) return;
      el.open = false;
    };
    document.addEventListener("keydown",close);
    document.addEventListener("pointerdown",close);
    document.addEventListener("focusin",close);
    return ()=> {
      document.removeEventListener("keydown",close);
      document.removeEventListener("pointerdown",close);
      document.removeEventListener("focusin",close);
    };
  },[]);
  function collect() {
    if (!host.current?.open) return;
    const main = document.querySelector("main");
    if(!main) return;
    const targets = Array.from(main.querySelectorAll<HTMLElement>("h2,details.nx-more > summary"));
    const entries = targets.filter(el=>el.getClientRects().length).map(target=>{
      const label = target.cloneNode(true) as HTMLElement;
      label.querySelectorAll("button,svg,.sr-only").forEach(b=>b.remove());
      return {name:target.dataset.nav||(target.matches("summary") && label.querySelector("b") || label).textContent?.trim()||"",target};
    }).filter(x=>x.name);
    setItems([{name:T("Início da página","Back to top","回到顶部"),target:main},...entries]);
  }
  return <details className="nx-sections" ref={host} onToggle={collect}>
    <summary className="nx-icon" aria-label={title} title={title}><ListTree size={18}/><span className="hidden xl:inline">{title}</span></summary>
    <nav aria-label={title}>{items.map(({name,target},i)=>
      <button type="button" key={i} onClick={()=>{
        if(host.current) host.current.open=false;
        if(target.matches("summary") && target.parentElement instanceof HTMLDetailsElement) target.parentElement.open=true;
        if (target.tagName !== "SUMMARY") target.tabIndex = -1;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:"start"});
      }}><span>{i ? String(i).padStart(2,"0") : "↑"}</span>{name}</button>)}</nav>
  </details>;
}
