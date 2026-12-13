import { useLayoutEffect, useState, type RefObject } from "react";

// Measure the content itself. The threshold must not depend on the collapsed header.
export function useWritingSpace(body: RefObject<HTMLElement | null>, id?: string) {
  const [longId, setLongId] = useState("");
  const [revealed, setRevealed] = useState("");
  useLayoutEffect(() => {
    const el = body.current;
    if (!el || !id) return;
    const viewport = el.closest(".workspace")!;
    const observer = new ResizeObserver(() => {
      const reserve = viewport.clientWidth <= 690 ? 202 : 288;
      const long =
        el.classList.contains("filled") &&
        el.offsetHeight > Math.max(195, viewport.clientHeight - reserve);
      setLongId(long ? id : "");
    });
    observer.observe(el);
    observer.observe(viewport);
    const hide = () => setRevealed("");
    el.addEventListener("input", hide, true);

    const typing = (event: KeyboardEvent) => {
      if (!event.ctrlKey && !event.metaKey && (event.key.length === 1 || event.key === "Enter"))
        hide();
    };
    el.addEventListener("keydown", typing, true);
    return () => {
      observer.disconnect();
      el.removeEventListener("input", hide, true);
      el.removeEventListener("keydown", typing, true);
    };
  }, [body, id]);
  return {
    long: !!id && longId === id,
    autoHidden: longId === id && revealed !== id,
    reveal: () => setRevealed(id ?? ""),
  };
}
