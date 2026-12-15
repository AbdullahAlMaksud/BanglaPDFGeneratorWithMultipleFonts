import { useLayoutEffect, useRef, useState } from "react";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { Prec } from "@codemirror/state";
import { syntaxTree } from "@codemirror/language";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { GFM } from "@lezer/markdown";

import { BlockPicker, type ITrigger } from "@/features/blocks/block-picker";
import { slashQuery, template } from "@/features/blocks/catalog";
import { formatMarkdown, type MarkdownCommand } from "@/features/blocks/format-markdown";
import { markdownView } from "@/features/blocks/markdown-view";

function suggestion(view: EditorView): ITrigger | null {
  const { state } = view;
  const { head, empty } = state.selection.main;
  if (!empty) return null;
  const line = state.doc.lineAt(head);
  const query = slashQuery(state.sliceDoc(Math.max(line.from, head - 40), head));
  if (query === undefined) return null;
  for (let node = syntaxTree(state).resolveInner(head, -1); node;) {
    if (["FencedCode", "InlineCode", "CodeBlock", "URL"].includes(node.name)) return null;
    if (!node.parent) break;
    node = node.parent;
  }
  const from = head - query.length - 1;
  return {
    query,
    rect: () => view.coordsAtPos(head),
    pick: (block) => {
      if (!("syntax" in block)) return;
      const before = state.sliceDoc(line.from, from);
      const previous = line.number > 1 ? state.doc.line(line.number - 1).text : "";
      const { insert, start, end } = template(
        block,
        before,
        state.sliceDoc(head, line.to),
        previous
      );
      view.dispatch({
        changes: { from, to: head, insert },
        selection: { anchor: from + start, head: from + end },
        userEvent: "input.complete",
        scrollIntoView: true,
      });
      view.focus();
    },
  };
}

// A second Enter on an empty quote or task starts an ordinary paragraph.
function finishBlock(view: EditorView) {
  const { head, empty } = view.state.selection.main;
  const line = view.state.doc.lineAt(head);
  if (!empty || line.to !== head || !/^\s*(?:>|[-*+] \[[ xX]\])\s*$/.test(line.text)) return false;
  const parent = syntaxTree(view.state).resolveInner(line.from, 1);
  if (parent.name === "CodeText") return false;
  view.dispatch({
    changes: { from: line.from, to: head, insert: "\n" },
    selection: { anchor: line.from + 1 },
    userEvent: "input",
    scrollIntoView: true,
  });
  return true;
}
interface IMarkdownEditorProps {
  viewRef: React.RefObject<EditorView | null>;
  commandRef: React.RefObject<((command: MarkdownCommand) => void) | null>;
  initial: string;
  change: (text: string) => void;
}
export function MarkdownEditor({ initial, change, commandRef, viewRef }: IMarkdownEditorProps) {
  const [trigger, setTrigger] = useState<ITrigger | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef(change);
  const first = useRef(initial);
  useLayoutEffect(() => {
    latest.current = change;
  }, [change]);
  useLayoutEffect(() => {
    const view = new EditorView({
      parent: root.current!,
      doc: first.current,
      extensions: [
        EditorView.contentAttributes.of({
          "aria-label": "Document body",
          spellcheck: "true",
          class: "writing",
        }),
        EditorView.lineWrapping,
        Prec.highest(keymap.of([{ key: "Enter", run: finishBlock }])),
        markdown({ extensions: [GFM], completeHTMLTags: false }),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        history(),
        markdownView,
        placeholder("Start writing or type / for blocks…"),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            latest.current(update.state.doc.toString());
            setTrigger(
              update.transactions.some(
                (tr) => tr.isUserEvent("input.type") || tr.isUserEvent("delete.backward")
              )
                ? suggestion(update.view)
                : null
            );
          } else if (update.selectionSet || (update.focusChanged && !update.view.hasFocus))
            setTrigger(null);
        }),
      ],
    });
    viewRef.current = view;
    commandRef.current = (command) => formatMarkdown(view, command);
    return () => {
      viewRef.current = null;
      commandRef.current = null;
      view.destroy();
    };
  }, [commandRef, viewRef]);
  return (
    <>
      <div ref={root} className="markdown-editor" />
      {trigger && (
        <BlockPicker
          key={trigger.query}
          trigger={trigger}
          mode="markdown"
          close={() => setTrigger(null)}
        />
      )}
    </>
  );
}
