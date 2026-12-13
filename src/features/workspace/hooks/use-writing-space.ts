import { useLayoutEffect, useState, type RefObject } from "react";

export function useWritingSpace(body: RefObject<HTMLElement | null>, id?: string) {
  const [longId, setLongId] = useState("");
  const [scrolledId, setScrolledId] = useState("");
  const [revealed, setRevealed] = useState("");
  useLayoutEffect(() => {
    const el = body.current;
    if (!el || !id) return;
    const viewport = el.closest(".workspace")!;
    const scroll = el.closest(".scroll")!;
    // Keep the compact title independent of the toolbar's visibility.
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
    let previous = 0;
    const onScroll = () => {
      const top = Math.max(0, scroll.scrollTop);
      if (top === 0 || top > previous) hide();
      if (top === 0 || previous === 0) setScrolledId(top > 0 ? id : "");
      previous = top;
    };
    onScroll();
    scroll.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("input", hide, true);
    const typing = (event: KeyboardEvent) => {
      if (!event.ctrlKey && !event.metaKey && (event.key.length === 1 || event.key === "Enter"))
        hide();
    };
    el.addEventListener("keydown", typing, true);
    return () => {
      observer.disconnect();
      scroll.removeEventListener("scroll", onScroll);
      el.removeEventListener("input", hide, true);
      el.removeEventListener("keydown", typing, true);
    };
  }, [body, id]);
  const scrolled = !!id && scrolledId === id;
  return {
    long: scrolled || (!!id && longId === id),
    autoHidden: scrolled && revealed !== id,
    reveal: () => setRevealed(id ?? ""),
  };
}
