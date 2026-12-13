import { syntaxTree } from "@codemirror/language";
import { StateField, type EditorState, type Range } from "@codemirror/state";
import { Decoration, EditorView, WidgetType, type DecorationSet } from "@codemirror/view";

// A table stays editable as Markdown while the caret is inside it.
class TablePreview extends WidgetType {
  constructor(readonly rows: { from: number; value: string }[][]) {
    super();
  }
  toDOM(view: EditorView) {
    const table = document.createElement("table");
    table.className = "md-grid";
    table.title = "Click a cell to edit Markdown";
    this.rows.forEach((row, i) => {
      const tr = table.insertRow();
      row.forEach(({ value, from }) => {
        const el = document.createElement(i === 0 ? "th" : "td");
        el.textContent = value;
        el.onclick = () => {
          view.dispatch({ selection: { anchor: from, head: from + value.length } });
          view.focus();
        };
        tr.append(el);
      });
    });
    return table;
  }
}

class TaskCheckbox extends WidgetType {
  constructor(
    readonly from: number,
    readonly checked: boolean
  ) {
    super();
  }
  toDOM(view: EditorView) {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = this.checked;
    input.className = "md-checkbox";
    input.setAttribute("aria-label", "Toggle task");
    input.onchange = () =>
      view.dispatch({
        changes: { from: this.from, to: this.from + 3, insert: input.checked ? "[x]" : "[ ]" },
        userEvent: "input",
      });
    return input;
  }
}
function decorate(state: EditorState) {
  const ranges: Range<Decoration>[] = [];
  const selection = state.selection.main;
  const doc = state.doc;
  const start = doc.lineAt(selection.from).from;
  const end = doc.lineAt(selection.to).to;
  const line = (from: number, name: string) =>
    ranges.push(Decoration.line({ class: "md-" + name }).range(doc.lineAt(from).from));
  function mark(from: number, to: number, name: string) {
    if (from < to) ranges.push(Decoration.mark({ class: "md-" + name }).range(from, to));
  }
  syntaxTree(state).iterate({
    enter(node) {
      const { from, to, name } = node;
      const active = to >= start && from <= end;
      if (name.startsWith("ATXHeading")) line(from, "h" + name.at(-1));
      else if (name === "Table" && !active) {
        const rows = node.node.getChildren("TableRow");
        const header = node.node.getChild("TableHeader");
        if (!header) return;
        const cells = [header, ...rows].map((row) =>
          row.getChildren("TableCell").map((cell) => ({
            from: cell.from,
            value: doc.sliceString(cell.from, cell.to),
          }))
        );
        ranges.push(
          Decoration.replace({ widget: new TablePreview(cells), block: true }).range(from, to)
        );
        return false;
      } else if (["CodeBlock", "FencedCode", "Table", "Blockquote"].includes(name)) {
        const last = doc.lineAt(to).number;
        for (let i = doc.lineAt(from).number; i <= last; i++)
          line(
            doc.line(i).from,
            name === "Blockquote" ? "quote" : name === "Table" ? "table" : "code"
          );
        if (name !== "Blockquote") return false;
      } else if (name === "HorizontalRule") line(from, active ? "divider-source" : "divider");
      else if (name === "TaskMarker") {
        const checked = doc.sliceString(from, to) !== "[ ]";
        if (active) mark(from, to, checked ? "done" : "task");
        else
          ranges.push(
            Decoration.replace({ widget: new TaskCheckbox(from, checked) }).range(from, to)
          );
        if (checked) mark(to, doc.lineAt(to).to, "done");
      } else if (name === "ListMark") {
        if (!active && /^(?:[-*+] )\[[ xX]\]/.test(doc.sliceString(from, from + 5)))
          ranges.push(Decoration.replace({}).range(from, to + 1));
        else mark(from, to, "bullet");
      } else if (
        name === "HeaderMark" ||
        name === "QuoteMark" ||
        name === "EmphasisMark" ||
        name === "StrikethroughMark"
      ) {
        if (!active) {
          const gap =
            (name === "HeaderMark" || name === "QuoteMark") && doc.sliceString(to, to + 1) === " "
              ? 1
              : 0;
          ranges.push(Decoration.replace({}).range(from, to + gap));
        } else mark(from, to, "syntax");
      } else if (
        ["StrongEmphasis", "Emphasis", "Strikethrough", "InlineCode", "Link", "Image"].includes(
          name
        )
      )
        mark(from, to, name.toLowerCase());
    },
  });
  return Decoration.set(ranges, true);
}

export const markdownView = StateField.define<DecorationSet>({
  create: decorate,
  update(previous, tr) {
    const a = tr.startState,
      b = tr.state;
    if (tr.docChanged || syntaxTree(a) !== syntaxTree(b)) return decorate(b);
    if (
      tr.selection &&
      [b.selection.main.from, b.selection.main.to].some(
        (pos, i) =>
          b.doc.lineAt(pos).from !==
          a.doc.lineAt(i ? a.selection.main.to : a.selection.main.from).from
      )
    )
      return decorate(b);
    return previous;
  },
  provide: (field) => EditorView.decorations.from(field),
});
