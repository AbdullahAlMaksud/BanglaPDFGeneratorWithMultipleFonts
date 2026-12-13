import { undo, redo } from "@codemirror/commands";
import type { EditorState, TransactionSpec } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { blocks, template, type MarkdownBlock } from "./catalog";

export type MarkdownCommand = MarkdownBlock["id"] | "undo" | "redo";

export function markdownEdit(state: EditorState, id: MarkdownBlock["id"]): TransactionSpec {
  const block = blocks.find((b) => b.id === id) as MarkdownBlock;
  const { from, to } = state.selection.main;
  const { doc } = state;
  const first = doc.lineAt(from),
    last = doc.lineAt(to > from ? to - 1 : to);
  const text = state.sliceDoc(from, to);
  const edit = (
    start: number,
    stop: number,
    insert: string,
    anchor: number,
    head: number
  ): TransactionSpec => ({
    changes: { from: start, to: stop, insert },
    selection: { anchor, head },
    userEvent: "input.format",
    scrollIntoView: true,
  });
  if ("inline" in block) {
    const left = block.syntax,
      right = block.end;
    if (
      id !== "link" &&
      text &&
      state.sliceDoc(Math.max(0, from - left.length), from) === left &&
      state.sliceDoc(to, to + right.length) === right
    ) {
      return edit(
        from - left.length,
        to + right.length,
        text,
        from - left.length,
        to - left.length
      );
    }
    const value = text || block.sample;
    const start = from + left.length;
    return edit(from, to, left + value + right, start, start + value.length);
  }
  if (/^(h[1-6]|text|bullet|check|number|quote)$/.test(id)) {
    const lines = state.sliceDoc(first.from, last.to).split("\n");
    const marker = /^(?:#{1,6} |[-*+] (?:\[[ xX]\] )?|\d+\. |> )/;
    const remove = lines.every((line) =>
      id === "number" ? /^\d+\. /.test(line) : line.match(marker)?.[0] === block.syntax
    );
    const formatted = lines.map((line, i) => {
      const prefix = remove ? "" : id === "number" ? String(i + 1) + ". " : block.syntax;
      return prefix + line.replace(marker, "");
    });
    const shift = formatted[0].length - first.length;
    const insert = formatted.join("\n");
    return edit(
      first.from,
      last.to,
      insert,
      Math.max(first.from, from + shift),
      Math.max(first.from, to + insert.length - (last.to - first.from))
    );
  }
  const wrap = id === "code" && text;
  const start = wrap ? from : to;
  const line = doc.lineAt(start);
  const prev = line.number > 1 ? doc.line(line.number - 1).text : "";
  const part = template(
    block,
    state.sliceDoc(line.from, start),
    state.sliceDoc(to, doc.lineAt(to).to),
    prev
  );
  const insert = wrap
    ? part.insert.slice(0, part.start) + text + part.insert.slice(part.end)
    : part.insert;
  return edit(
    start,
    to,
    insert,
    start + part.start,
    start + (wrap ? part.start + text.length : part.end)
  );
}

export function formatMarkdown(view: EditorView, command: MarkdownCommand) {
  view.focus();
  if (command === "undo") undo(view);
  else if (command === "redo") redo(view);
  else view.dispatch(markdownEdit(view.state, command));
}
