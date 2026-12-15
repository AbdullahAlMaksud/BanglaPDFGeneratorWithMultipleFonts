import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Download,
  Eye,
  FileDown,
  FileText,
  FolderOpen,
  PenLine,
  Plus,
  Printer,
  Settings2,
  Sparkles,
  LetterText,
  TextCursorInput,
} from "lucide-react";
import type { LexicalEditor } from "lexical";
import { MODES } from "@/features/workspace/constants/editor";
import { download } from "@/features/workspace/export";
import type { IDraft, Mode } from "@/features/workspace/types/document";

interface IToolbarProps {
  draft: IDraft;
  switchMode: (mode: Mode) => void;
  preview: boolean;
  toggle: () => void;
  show: (panel: "My drafts" | "Writing settings" | "Gemini assistant") => void;
  create: () => void;
  rememberSelection: () => void;
  editor: React.RefObject<LexicalEditor | null>;
  pdf: () => void;
}
const icons = { markdown: FileText, simple: TextCursorInput, rich: LetterText };

export function Toolbar({
  draft,
  switchMode,
  preview,
  toggle,
  show,
  create,
  rememberSelection,
  editor,
  pdf,
}: IToolbarProps) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState("");
  const nav = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    setMenu("");
  }
  function toggleActions() {
    setMenu("");
    setOpen((value) => !value);
  }
  useEffect(() => {
    function outside(event: Event) {
      if (!nav.current?.contains(event.target as Node)) close();
    }
    function shortcut(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        if (menu) setMenu("");
        else {
          close();
          trigger.current?.focus();
        }
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "h" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        if (!open) rememberSelection();
        toggleActions();
        trigger.current?.focus();
      }
    }
    window.addEventListener("pointerdown", outside);
    window.addEventListener("focusin", outside);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("focusin", outside);
      window.removeEventListener("keydown", shortcut);
    };
  }, [open, menu, rememberSelection]);

  function tool(label: string, Icon: typeof Eye, action: (() => void) | "mode" | "export") {
    return (
      <button
        key={label}
        className="round-action"
        title={label}
        aria-label={label}
        aria-expanded={typeof action === "string" ? menu === action : undefined}
        onClick={() => {
          if (typeof action === "string") setMenu(menu === action ? "" : action);
          else {
            close();
            action();
          }
        }}
      >
        <Icon />
      </button>
    );
  }
  const name = open ? "Close menu" : "Open menu";
  return (
    <nav className="actions" ref={nav} aria-label="Writing tools">
      <button
        ref={trigger}
        className="menu-trigger"
        aria-expanded={open}
        aria-label={name}
        title={name}
        onPointerDown={() => {
          if (!open) rememberSelection();
        }}
        onClick={toggleActions}
      >
        <ArrowRight />
      </button>
      {open && (
        <>
          <div className="action-row">
            {tool("Writing settings", Settings2, () => show("Writing settings"))}
            {tool("Export", Download, "export")}
            {tool("Gemini assistant", Sparkles, () => show("Gemini assistant"))}
            {draft.mode !== "rich" &&
              tool(preview ? "Edit source" : "Preview", preview ? PenLine : Eye, toggle)}
            {tool("Editor mode: " + MODES[draft.mode], icons[draft.mode], "mode")}
            {tool("New draft", Plus, create)}
            {tool("My drafts", FolderOpen, () => show("My drafts"))}
          </div>
          {menu && (
            <section className={"flyout " + menu} onClick={close}>
              {menu === "mode" ? (
                <>
                  {(Object.keys(MODES) as Mode[]).map((mode) => {
                    const Icon = icons[mode];
                    return (
                      <button key={mode} onClick={() => switchMode(mode)}>
                        <Icon />
                        {MODES[mode]}
                        {draft.mode === mode && <Check />}
                      </button>
                    );
                  })}
                  <small>Each mode opens its last draft.</small>
                </>
              ) : (
                <>
                  <button onClick={pdf}>
                    <FileDown />
                    Download PDF
                  </button>
                  <button onClick={() => download(draft, editor.current)}>
                    <Download />
                    Download .
                    {draft.mode === "markdown" ? "md" : draft.mode === "simple" ? "txt" : "html"}
                  </button>
                  <button onClick={() => window.print()}>
                    <Printer />
                    Print / Save as PDF
                  </button>
                </>
              )}
            </section>
          )}
        </>
      )}
    </nav>
  );
}
