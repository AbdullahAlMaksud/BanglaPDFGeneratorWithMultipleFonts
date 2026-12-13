import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  FolderOpen,
  Maximize2,
  Minimize2,
  PenLine,
  Plus,
  Printer,
  Settings2,
  Sparkles,
  Type,
  LetterText,
  TextCursorInput,
} from "lucide-react";
import type { LexicalEditor } from "lexical";
import { MODES } from "@/features/workspace/constants/editor";
import { Format } from "@/features/rich-text-editor/format";
import { download } from "@/features/workspace/export";
import type { Bar, IDraft, Mode } from "@/features/workspace/types/document";

interface IToolbarProps {
  draft: IDraft;
  bar: Bar;
  resize: (size: Bar) => void;
  switchMode: (mode: Mode) => void;
  preview: boolean;
  toggle: () => void;
  show: (panel: "My drafts" | "Writing settings" | "Gemini assistant") => void;
  create: () => void;
  editor: React.RefObject<LexicalEditor | null>;
  pdf: () => void;
}
const icons = { markdown: FileText, simple: TextCursorInput, rich: LetterText };
export function Toolbar({
  draft,
  bar,
  resize,
  switchMode,
  preview,
  toggle,
  show,
  create,
  editor,
  pdf,
}: IToolbarProps) {
  const [menu, setMenu] = useState("");
  const nav = useRef<HTMLElement>(null);
  const full = bar === "full";
  const ModeIcon = icons[draft.mode];
  function toggleMenu(name: string) {
    setMenu(menu === name ? "" : name);
  }
  function close() {
    setMenu("");
  }
  useEffect(() => {
    function outside(event: Event) {
      if (!nav.current?.contains(event.target as Node)) close();
    }
    function shortcut(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        close();
        resize(bar === "hidden" ? "full" : "hidden");
      }
    }
    window.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", shortcut);
    };
  }, [bar, resize]);
  function tool(name: string, Icon: typeof Eye, action: () => void, active?: boolean) {
    return (
      <button
        aria-label={name}
        title={name}
        aria-pressed={active}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          close();
          action();
        }}
      >
        <Icon />
      </button>
    );
  }
  if (bar === "hidden")
    return (
      <nav className="restore" ref={nav}>
        {tool("Show toolbar", Eye, () => resize("full"))}
      </nav>
    );
  return (
    <nav ref={nav} aria-label="Writing tools" className={"toolbar " + bar}>
      {full && (
        <>
          {tool("My drafts", FolderOpen, () => show("My drafts"))}
          {tool("New draft", Plus, create)}
          <i />
          <button
            className="mode"
            aria-label={"Editor mode: " + MODES[draft.mode]}
            aria-expanded={menu === "mode"}
            onClick={() => toggleMenu("mode")}
          >
            <ModeIcon />
            <span>{MODES[draft.mode]}</span>
            <ChevronDown />
          </button>
          {draft.mode === "rich"
            ? tool("Formatting", Type, () => toggleMenu("format"), menu === "format")
            : tool(preview ? "Edit source" : "Preview", preview ? PenLine : Eye, toggle, preview)}
          <i />
          <span className="magic">
            {tool("Gemini assistant", Sparkles, () => show("Gemini assistant"))}
          </span>
          {tool("Export", Download, () => toggleMenu("export"), menu === "export")}
          {tool("Writing settings", Settings2, () => show("Writing settings"))}
          <i />
        </>
      )}
      {full
        ? tool("Shrink toolbar", Minimize2, () => resize("compact"))
        : tool("Expand toolbar", Maximize2, () => resize("full"))}
      {tool("Hide toolbar", EyeOff, () => resize("hidden"))}
      {full && menu && (
        <section className={"flyout " + menu}>
          {menu === "mode" && (
            <>
              {(Object.keys(MODES) as Mode[]).map((mode) => {
                const Icon = icons[mode];
                return (
                  <button
                    key={mode}
                    onClick={() => {
                      switchMode(mode);
                      close();
                    }}
                  >
                    <Icon />
                    {MODES[mode]}
                    {draft.mode === mode && <Check />}
                  </button>
                );
              })}
              <small>Each mode opens its last draft.</small>
            </>
          )}
          {menu === "format" && <Format editor={editor} close={close} />}
          {menu === "export" && (
            <>
              <button
                onClick={() => {
                  close();
                  pdf();
                }}
              >
                <FileDown />
                Download PDF
              </button>
              <button
                onClick={() => {
                  close();
                  download(draft, editor.current);
                }}
              >
                <FileText />
                Download .
                {draft.mode === "markdown" ? "md" : draft.mode === "simple" ? "txt" : "html"}
              </button>
              <button
                onClick={() => {
                  close();
                  window.print();
                }}
              >
                <Printer />
                Print / Save as PDF
              </button>
            </>
          )}
        </section>
      )}
    </nav>
  );
}
