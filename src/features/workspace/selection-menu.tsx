import { useLayoutEffect, useRef, type RefObject } from "react";
import { Sparkles, SpellCheck, Languages, X } from "lucide-react";
import type { Task } from "./gemini";
import type { SelectionScope } from "./revision";

interface SelectionMenuProps {
  body: RefObject<HTMLElement | null>;
  capture: () => SelectionScope | undefined;
  choose: (task: Task, selection: SelectionScope) => void;
}

// Textarea selections do not expose a DOM range. Measure a temporary copy with
// identical wrapping, including the rest of the last word after the selection.
function textareaRect(area: HTMLTextAreaElement) {
  const bounds = area.getBoundingClientRect();
  const style = getComputedStyle(area);
  const mirror = document.createElement("div");
  Object.assign(mirror.style, {
    position: "fixed",
    visibility: "hidden",
    pointerEvents: "none",
    left: bounds.left + "px",
    top: bounds.top - area.scrollTop + "px",
    width: bounds.width + "px",
    padding: style.padding,
    border: style.border,
    boxSizing: style.boxSizing,
    font: style.font,
    lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing,
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
    wordBreak: style.wordBreak,
    tabSize: style.tabSize,
    direction: style.direction,
  });
  const selected = document.createElement("span");
  selected.textContent = area.value.slice(area.selectionStart, area.selectionEnd);
  mirror.append(
    area.value.slice(0, area.selectionStart),
    selected,
    area.value.slice(area.selectionEnd)
  );
  document.body.append(mirror);
  const rect = selected.getBoundingClientRect();
  mirror.remove();
  return rect;
}

function selectedRect(body: HTMLElement) {
  const active = document.activeElement;
  if (
    active instanceof HTMLTextAreaElement &&
    body.contains(active) &&
    active.matches(".writing")
  ) {
    return active.value.slice(active.selectionStart, active.selectionEnd).trim()
      ? textareaRect(active)
      : null;
  }
  const selection = window.getSelection();
  if (
    !selection?.rangeCount ||
    selection.isCollapsed ||
    !body.contains(selection.anchorNode) ||
    !body.contains(selection.focusNode) ||
    !selection.toString().trim()
  )
    return null;
  return selection.getRangeAt(0).getBoundingClientRect();
}

export function SelectionMenu({ body, capture, choose }: SelectionMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const selected = useRef<SelectionScope | undefined>(undefined);
  const getScope = useRef(capture);
  useLayoutEffect(() => {
    getScope.current = capture;
  }, [capture]);

  useLayoutEffect(() => {
    const root = body.current;
    const menu = ref.current;
    if (!root || !menu) return;
    const scroll = root.closest(".scroll")!;
    const viewport = window.visualViewport;
    let frame = 0,
      dragging = false,
      dismissed = false;
    const hide = () => {
      cancelAnimationFrame(frame);
      menu.hidden = true;
      selected.current = undefined;
    };
    const update = () => {
      if (dragging || dismissed || menu.contains(document.activeElement)) return;
      const rect = selectedRect(root);
      if (!rect || (!rect.width && !rect.height) || document.querySelector(".main-menu"))
        return hide();
      const scope = getScope.current();
      if (!scope) return hide();
      const top = viewport?.offsetTop ?? 0,
        left = viewport?.offsetLeft ?? 0;
      const width = viewport?.width ?? innerWidth;
      const bottom = top + (viewport?.height ?? innerHeight) - 8;
      const ceiling = Math.max(scroll.getBoundingClientRect().top, top) + 5;
      if (rect.bottom < ceiling || rect.top > bottom) return hide();
      selected.current = scope;
      menu.hidden = false;
      const h = menu.offsetHeight,
        w = menu.offsetWidth;
      const above = rect.top - h - 9;
      const y =
        above >= ceiling
          ? above
          : rect.bottom + 9 + h <= bottom
            ? rect.bottom + 9
            : Math.max(top + 6, ceiling - h - 8);
      menu.style.top = Math.min(y, bottom - h) + "px";
      menu.style.left =
        Math.max(left + 6, Math.min(left + width - w - 6, rect.left + (rect.width - w) / 2)) + "px";
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const down = (e: PointerEvent) => {
      if (menu.contains(e.target as Node)) return;
      hide();
      dragging = root.contains(e.target as Node);
      dismissed = !dragging;
    };
    const up = () => {
      if (dragging) {
        dragging = false;
        schedule();
      }
    };
    const change = () => {
      if (dragging || menu.contains(document.activeElement)) return;
      if (root.contains(document.activeElement)) dismissed = false;
      schedule();
    };
    const keyup = (e: KeyboardEvent) => {
      if (e.key !== "Escape" && e.key !== "F10") change();
    };
    const key = (e: KeyboardEvent) => {
      if (menu.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        const focused = menu.contains(document.activeElement);
        dismissed = true;
        hide();
        if (focused) root.querySelector<HTMLElement>(".writing")?.focus({ preventScroll: true });
      } else if (e.altKey && e.key === "F10") {
        e.preventDefault();
        menu.querySelector("button")?.focus();
      }
    };
    const focus = (e: FocusEvent) => {
      if (!root.contains(e.target as Node) && !menu.contains(e.target as Node)) {
        dismissed = true;
        hide();
      }
    };
    const move = () => {
      if (!menu.hidden) schedule();
    };
    document.addEventListener("selectionchange", change);
    root.addEventListener("select", change, true);
    root.addEventListener("keyup", keyup);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", up, true);
    document.addEventListener("keydown", key, true);
    document.addEventListener("focusin", focus);
    scroll.addEventListener("scroll", move);
    window.addEventListener("resize", move);
    viewport?.addEventListener("resize", move);
    viewport?.addEventListener("scroll", move);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", change);
      root.removeEventListener("select", change, true);
      root.removeEventListener("keyup", keyup);
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", up, true);
      document.removeEventListener("keydown", key, true);
      document.removeEventListener("focusin", focus);
      scroll.removeEventListener("scroll", move);
      window.removeEventListener("resize", move);
      viewport?.removeEventListener("resize", move);
      viewport?.removeEventListener("scroll", move);
    };
  }, [body]);
  function select(task: Task) {
    if (selected.current) choose(task, selected.current);
  }
  return (
    <div
      ref={ref}
      hidden
      className="selection-menu glass-menu"
      role="group"
      aria-label="AI for selected text"
      onMouseDown={(e) => e.preventDefault()}
    >
      <button
        title="Polish writing"
        aria-label="Polish writing"
        onClick={() => select("Polish writing")}
      >
        <Sparkles />
        Polish
      </button>
      <button title="Fix spelling" aria-label="Fix spelling" onClick={() => select("Fix spelling")}>
        <SpellCheck />
        Spelling
      </button>
      <span className="split" />
      <Languages aria-hidden="true" />
      <button
        lang="bn"
        aria-label="English → বাংলা"
        title="Translate to Bengali"
        onClick={() => select("English → বাংলা")}
      >
        বাংলা
      </button>
      <button
        aria-label="বাংলা → English"
        title="Translate to English"
        onClick={() => select("বাংলা → English")}
      >
        English
      </button>
      <button
        className="dismiss"
        title="Dismiss"
        aria-label="Dismiss selection menu"
        onClick={() => {
          if (ref.current) ref.current.hidden = true;
        }}
      >
        <X />
      </button>
    </div>
  );
}
