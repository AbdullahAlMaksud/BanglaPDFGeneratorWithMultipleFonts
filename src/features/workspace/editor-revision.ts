import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $createRangeSelectionFromDom,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
} from "lexical";
import type { EditorView } from "@codemirror/view";
import type { IDraft } from "./types/document";
import type { SelectionScope, RevisionResult } from "./revision";

interface Editors {
  body: HTMLElement | null;
  markdown: EditorView | null;
  rich: LexicalEditor | null;
}
function pathFor(node: LexicalNode) {
  let path = "";
  let parent = node.getParent();
  while (parent) {
    path = "/" + node.getIndexWithinParent() + path;
    node = parent;
    parent = node.getParent();
  }
  return path;
}
const unavailable: SelectionScope = {
  kind: "unavailable",
  message: "Select text in the editor before using Gemini.",
};

export function captureSelection(
  draft: IDraft,
  { body, markdown, rich }: Editors
): SelectionScope | undefined {
  if (!body) return;
  const native = window.getSelection();
  const range =
    native &&
    native.rangeCount &&
    !native.isCollapsed &&
    body.contains(native.anchorNode) &&
    body.contains(native.focusNode)
      ? native.getRangeAt(0)
      : null;
  if (body.querySelector(".prose")) {
    if (!range) return;
    const selected = range.toString();
    const from = draft.text.indexOf(selected);
    if (!selected || from < 0 || draft.text.lastIndexOf(selected) !== from)
      return {
        kind: "unavailable",
        message:
          "This preview selection is ambiguous. Choose Edit source and select the passage there.",
      };
    return { kind: "source", from, to: from + selected.length };
  }
  if (draft.mode === "markdown" && markdown) {
    const { from, to } = markdown.state.selection.main;
    if (from !== to) return { kind: "source", from, to };
    return range ? unavailable : undefined;
  }
  const area = body.querySelector("textarea.writing");
  if (area instanceof HTMLTextAreaElement) {
    if (area.selectionStart !== area.selectionEnd)
      return { kind: "source", from: area.selectionStart, to: area.selectionEnd };
    return;
  }
  if (draft.mode === "rich" && rich) {
    return rich.read((): SelectionScope | undefined => {
      const selection = range ? $createRangeSelectionFromDom(native, rich) : $getSelection();
      if (!selection || selection.isCollapsed()) return range ? unavailable : undefined;
      if (!$isRangeSelection(selection)) return unavailable;
      const [start, end] = selection.isBackward()
        ? [selection.focus, selection.anchor]
        : [selection.anchor, selection.focus];
      const spans: Record<string, { from: number; to: number }> = {};
      for (const node of selection.getNodes()) {
        if (!$isTextNode(node)) continue;
        spans[pathFor(node)] = {
          from: node.getKey() === start.key ? start.offset : 0,
          to: node.getKey() === end.key ? end.offset : node.getTextContentSize(),
        };
      }
      return { kind: "rich", spans };
    });
  }
  return range ? unavailable : undefined;
}

export type RevisionAction = "replace" | "append";

export function appendedText(text: string, suggestion: string) {
  const gap = text.endsWith("\n\n") ? "" : text.endsWith("\n") ? "\n" : "\n\n";
  return gap + suggestion.replace(/^\n+|\n+$/g, "");
}

// Apply through the live editor. Markdown and Lexical read their initial data only at mount.
export function applyRevision(
  draft: IDraft,
  scope: SelectionScope | undefined,
  result: RevisionResult,
  { body, markdown, rich }: Editors,
  edit: (change: Partial<IDraft>) => void,
  action: RevisionAction = "replace"
) {
  const append = action === "append";
  const range = !append && scope?.kind === "source" ? scope : undefined;
  const from = range?.from ?? (append ? draft.text.length : 0);
  const to = range?.to ?? draft.text.length;
  const insert = append ? appendedText(draft.text, result.suggestion) : result.suggestion;
  if (draft.mode === "rich") {
    if (!rich || !result.draft.rich) return false;
    if (append) {
      rich.update(
        () => {
          const root = $getRoot();
          for (const line of result.suggestion.replace(/^\n+|\n+$/g, "").split(/\r?\n/)) {
            const paragraph = $createParagraphNode();
            if (line) paragraph.append($createTextNode(line));
            root.append(paragraph);
          }
          root.selectEnd();
        },
        { tag: HISTORY_PUSH_TAG, discrete: true }
      );
      return true;
    }
    const state = rich.parseEditorState(result.draft.rich);
    rich.setEditorState(state, { tag: HISTORY_PUSH_TAG });
    return true;
  }
  if (markdown) {
    if (markdown.state.doc.toString() !== draft.text) return false;
    markdown.dispatch({
      changes: { from, to, insert },
      selection: { anchor: from + insert.length },
      userEvent: "input.replace",
      scrollIntoView: append,
    });
    return true;
  }
  const area = body?.querySelector("textarea.writing");
  if (area instanceof HTMLTextAreaElement) {
    if (area.value !== draft.text) return false;
    area.setRangeText(insert, from, to, "end");
  } else if (!body?.querySelector(".prose")) return false;
  edit({ text: append ? draft.text + insert : result.draft.text });
  return true;
}
