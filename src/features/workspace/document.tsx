import { memo, useLayoutEffect, useRef } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import type { IDraft } from "@/features/workspace/types/document";

export const Rendered = memo(function Rendered({ draft }: { draft: IDraft }) {
  return (
    <div className="prose">
      {draft.mode === "markdown" ? (
        <Markdown
          remarkPlugins={[gfm]}
          skipHtml
          components={{
            img: ({ alt }) => <span>{alt ? "[" + alt + "]" : "[Image]"}</span>,
            a: ({ href, children }) => (
              <a href={href} target="_blank" rel="noreferrer">
                {children}
              </a>
            ),
          }}
        >
          {draft.text}
        </Markdown>
      ) : (
        <div className="literal">{draft.text}</div>
      )}
    </div>
  );
});

interface ISourceProps {
  draft: IDraft;
  change: (text: string) => void;
}
export function Source({ draft, change }: ISourceProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    if (CSS.supports("field-sizing", "content")) return;
    function grow() {
      const parent = el.closest(".scroll")!;
      const before = parent.scrollTop;
      el.style.height = "0";
      el.style.height = el.scrollHeight + "px";
      parent.scrollTop = before;
    }
    grow();
    // Changing the writing width reflows text without resizing the window.
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === el.clientWidth) return;
      width = el.clientWidth;
      grow();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [draft.text]);
  return (
    <textarea
      ref={ref}
      className="writing"
      aria-label="Document body"
      autoFocus
      placeholder="Start writing…"
      spellCheck
      value={draft.text}
      onChange={(e) => change(e.target.value)}
    />
  );
}
