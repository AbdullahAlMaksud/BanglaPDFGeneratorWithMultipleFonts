import { useLayoutEffect, useRef, useState } from "react";
import { CornerDownLeft, Search } from "lucide-react";
import { commands, type Block } from "@/features/blocks/catalog";

export interface ITrigger {
  query: string;
  rect: () => { top: number; left: number; bottom: number } | null;
  pick: (item: Block) => void;
}
interface IBlockPickerProps {
  mode: "markdown" | "rich";
  trigger: ITrigger;
  close: () => void;
}
export function BlockPicker({ mode, trigger, close }: IBlockPickerProps) {
  const [selected, setSelected] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const items = commands(trigger.query, mode);
  useLayoutEffect(() => {
    const el = ref.current!;
    const scroll = el.closest(".scroll")!;
    function position() {
      const rect = trigger.rect();
      if (!rect) return;
      const viewport = window.visualViewport;
      const left = viewport?.offsetLeft ?? 0,
        top = viewport?.offsetTop ?? 0;
      const width = viewport?.width ?? innerWidth,
        height = viewport?.height ?? innerHeight;
      const floor = top + height - 10;
      const ceiling = Math.max(
        top + 8,
        scroll.querySelector(".document-head")!.getBoundingClientRect().bottom
      );
      const below = floor - rect.bottom - 6;
      const above = rect.top - ceiling - 6;
      const up = below < 265 && above > below;
      el.style.maxHeight = Math.min(350, Math.max(110, up ? above : below)) + "px";
      el.style.left =
        Math.max(left + 8, Math.min(left + width - el.offsetWidth - 8, rect.left)) + "px";
      el.style.top =
        Math.max(
          top + 6,
          Math.min(floor - el.offsetHeight, up ? rect.top - el.offsetHeight - 6 : rect.bottom + 6)
        ) + "px";
    }
    function outside(event: Event) {
      if (!el.contains(event.target as Node)) close();
    }
    function key(event: KeyboardEvent) {
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === "Escape") {
        close();
      } else if (items.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
        const step = event.key === "ArrowDown" ? 1 : -1;
        setSelected((i) => (i + step + items.length) % items.length);
      } else if (items.length && (event.key === "Enter" || event.key === "Tab")) {
        trigger.pick(items[selected]);
        close();
      } else return;
      event.preventDefault();
      event.stopPropagation();
    }
    position();
    const frame = requestAnimationFrame(position);
    document.addEventListener("keydown", key, true);
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("blur", close);
    window.addEventListener("resize", position);
    window.visualViewport?.addEventListener("resize", position);
    scroll.addEventListener("scroll", position);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", key, true);
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("blur", close);
      window.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("resize", position);
      scroll.removeEventListener("scroll", position);
    };
  }, [close, items, selected, trigger]);
  useLayoutEffect(() => {
    const active = ref.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    active?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  return (
    <div className="block-picker" ref={ref} onMouseDown={(e) => e.preventDefault()}>
      <header>
        <Search size={15} />
        {trigger.query ? "/" + trigger.query : "Insert a block"}
        <small>{items.length}</small>
      </header>
      <div role="listbox" aria-label="Insert a block">
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={index === selected}
            aria-label={item.name}
            tabIndex={-1}
            onMouseMove={() => {
              if (index !== selected) setSelected(index);
            }}
            onClick={() => {
              trigger.pick(item);
              close();
            }}
          >
            <item.icon size={18} />
            {item.name}
            <small>/{item.id}</small>
          </button>
        ))}
        {!items.length && <p>No matching blocks</p>}
      </div>
      <footer>
        <span>↑ ↓ Navigate</span>
        <span>
          <CornerDownLeft size={12} /> Insert
        </span>
        <span>Esc Close</span>
      </footer>
    </div>
  );
}
