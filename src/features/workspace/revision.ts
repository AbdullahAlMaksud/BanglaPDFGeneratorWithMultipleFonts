import type { IDraft } from "./types/document";

interface TextNode {
  type: string;
  children?: TextNode[];
  format?: number;
  text?: string;
}
interface Span {
  from: number;
  to: number;
}
export type SelectionScope =
  | { kind: "source"; from: number; to: number }
  | { kind: "rich"; spans: Record<string, Span> }
  | { kind: "unavailable"; message: string };

export interface RevisionResult {
  draft: IDraft;
  suggestion: string;
}

function content(node: TextNode): string {
  if (node.type === "linebreak") return "\n";
  return node.text ?? node.children?.map(content).join(node.type === "root" ? "\n\n" : "") ?? "";
}
export function restoreSpace(source: string, value: string) {
  return source.match(/^\s*/)![0] + value.trim() + source.match(/\s*$/)![0];
}

// Paths identify individual text leaves, even when the same phrase occurs repeatedly.
export function prepareRevision(draft: IDraft, scope?: SelectionScope) {
  const rich = draft.rich ? JSON.parse(draft.rich) : null;
  const pieces: { path: string; text: string; from: number; to: number }[] = [];
  const add = (path: string, text: string, span?: Span) => {
    if (!span || span.from < 0 || span.to > text.length || span.from >= span.to) return;
    const part = text.slice(span.from, span.to);
    if (part.trim()) pieces.push({ path, text: part, ...span });
  };
  function visit(node: TextNode, path: string) {
    if (node.type === "code") return;
    if (node.type === "text" && node.text && !((node.format || 0) & 16)) {
      add(
        path,
        node.text,
        !scope
          ? { from: 0, to: node.text.length }
          : scope.kind === "rich"
            ? scope.spans[path]
            : undefined
      );
    }
    node.children?.forEach((child, index) => visit(child, path + "/" + index));
  }
  if (rich) visit(rich.root, "");
  else if (!scope || scope.kind === "source")
    add("", draft.text, scope ?? { from: 0, to: draft.text.length });
  const input = pieces.map((p) => p.text);
  function display(values: string[]) {
    return values
      .map((text, i) =>
        i && pieces[i - 1].path.split("/")[1] !== pieces[i].path.split("/")[1] ? "\n" + text : text
      )
      .join("");
  }
  return {
    input,
    original: display(input),
    finish(values: string[]): RevisionResult {
      if (!input.length || values.length !== input.length || values.some((v) => !v.trim()))
        throw Error("Incomplete result. Your original is safe.");
      const updated = rich ? structuredClone(rich) : null;
      let text = draft.text;
      const changes = pieces.map(({ path, from, to, text: part }, i) => {
        const insert = restoreSpace(part, values[i]);
        const replace = (source: string) => source.slice(0, from) + insert + source.slice(to);
        if (updated) {
          let leaf: TextNode = updated.root;
          for (const index of path.slice(1).split("/")) leaf = leaf.children![Number(index)];
          leaf.text = replace(leaf.text!);
        } else text = replace(text);
        return insert;
      });
      return {
        suggestion: display(changes),
        draft: {
          ...draft,
          text: updated ? content(updated.root) : text,
          rich: updated ? JSON.stringify(updated) : undefined,
        },
      };
    },
  };
}
