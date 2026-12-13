import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Rendered } from "@/features/workspace/document";
import type { IDraft } from "@/features/workspace/types/document";

interface IPrintPageProps {
  draft: IDraft;
  exporting: boolean;
  paper: React.RefObject<HTMLDivElement | null>;
  body: React.RefObject<HTMLDivElement | null>;
}
export function PrintPage({ draft, exporting, paper, body }: IPrintPageProps) {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    function before() {
      flushSync(() => setPrinting(true));
    }
    function after() {
      setPrinting(false);
    }
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
  function copyRich(node: HTMLDivElement | null) {
    if (!node) return;
    const clone = body.current?.querySelector(".rich")?.cloneNode(true);
    if (!(clone instanceof HTMLElement)) return;
    clone.removeAttribute("contenteditable");
    clone.querySelectorAll("button,iframe").forEach((el) => el.remove());
    node.replaceChildren(clone);
  }
  return (
    <div className="print-page" ref={paper} aria-hidden="true">
      {draft.title && <h1>{draft.title}</h1>}
      {(printing || exporting) &&
        (draft.mode === "rich" ? (
          <div className="prose" ref={copyRich} />
        ) : (
          <Rendered draft={draft} />
        ))}
    </div>
  );
}
