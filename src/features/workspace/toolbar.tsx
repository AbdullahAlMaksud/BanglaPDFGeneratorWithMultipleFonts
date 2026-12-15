import { useEffect, useRef, useState } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  Share2,
  Info,
  ShieldCheck,
  Check,
  Download,
  Ellipsis,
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
  show: (
    panel:
      | "My drafts"
      | "Writing settings"
      | "Gemini assistant"
      | "Privacy policy"
      | "About"
      | "Share document"
  ) => void;
  create: () => void;
  editor: React.RefObject<LexicalEditor | null>;
  pdf: () => void;
}
const icons = { markdown: FileText, simple: TextCursorInput, rich: LetterText };
const extensions = { markdown: "md", simple: "txt", rich: "html" };

export function Toolbar({
  draft,
  switchMode,
  preview,
  toggle,
  show,
  create,
  editor,
  pdf,
}: IToolbarProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "h" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        trigger.current?.focus();
        setOpen((value) => !value);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <nav className="actions" aria-label="Writing tools">
      <button className="new-draft" title="New draft" aria-label="New draft" onClick={create}>
        <Plus />
        <span>New</span>
      </button>
      <Menu.Root open={open} onOpenChange={setOpen} modal={false}>
        <Menu.Trigger
          ref={trigger}
          className="menu-trigger"
          aria-label="Main menu"
          title="Main menu"
        >
          <Ellipsis />
        </Menu.Trigger>
        <Menu.Content
          className="main-menu glass-menu"
          align="end"
          sideOffset={9}
          collisionPadding={10}
          aria-label="Document actions"
          onCloseAutoFocus={(event) => {
            if (document.querySelector("dialog[open]")) event.preventDefault();
          }}
        >
          <Menu.Item onSelect={() => show("My drafts")}>
            <FolderOpen />
            My drafts<kbd>⌘ / Ctrl S</kbd>
          </Menu.Item>
          <Menu.Item onSelect={() => show("Share document")}>
            <Share2 />
            Share document
          </Menu.Item>
          <Menu.Item
            onSelect={() => show("Gemini assistant")}
            aria-label="Gemini assistant"
            className="ai-item"
          >
            <Sparkles />
            Gemini assistant<small>Entire draft</small>
          </Menu.Item>
          {draft.mode !== "rich" && (
            <Menu.Item onSelect={toggle}>
              {preview ? (
                <>
                  <PenLine />
                  Edit source
                </>
              ) : (
                <>
                  <Eye />
                  Preview
                </>
              )}
            </Menu.Item>
          )}
          <Menu.Separator className="divider" />
          <Menu.Label className="group-label">Editor mode</Menu.Label>
          <Menu.RadioGroup value={draft.mode} onValueChange={(value) => switchMode(value as Mode)}>
            {(Object.keys(MODES) as Mode[]).map((mode) => {
              const Icon = icons[mode];
              return (
                <Menu.RadioItem key={mode} value={mode}>
                  <Icon />
                  {MODES[mode]}
                  <Menu.ItemIndicator>
                    <Check />
                  </Menu.ItemIndicator>
                </Menu.RadioItem>
              );
            })}
          </Menu.RadioGroup>
          <Menu.Separator className="divider" />
          <Menu.Label className="group-label">Export</Menu.Label>
          <Menu.Item onSelect={pdf}>
            <FileDown />
            Download PDF
          </Menu.Item>
          <Menu.Item onSelect={() => download(draft, editor.current)}>
            <Download />
            Download .{extensions[draft.mode]}
          </Menu.Item>
          <Menu.Item onSelect={() => window.print()}>
            <Printer />
            Print / Save as PDF
          </Menu.Item>
          <Menu.Separator className="divider" />
          <Menu.Item onSelect={() => show("Writing settings")}>
            <Settings2 />
            Writing settings
          </Menu.Item>
          <Menu.Item onSelect={() => show("About")}>
            <Info />
            About
          </Menu.Item>
          <Menu.Item onSelect={() => show("Privacy policy")}>
            <ShieldCheck />
            Privacy policy
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
    </nav>
  );
}
