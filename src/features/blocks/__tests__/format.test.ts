import { EditorState } from "@codemirror/state";
import { describe, it, expect } from "vitest";
import { markdownEdit } from "../format-markdown";
import { blocks } from "../catalog";

function select(doc: string, anchor = 0, head = doc.length) {
  return EditorState.create({ doc, selection: { anchor, head } });
}
describe("Markdown formatting toolbar", () => {
  it("toggles markup without replacing the selected words", () => {
    let state = select("একটি সকাল", 5);
    state = state.update(markdownEdit(state, "bold")).state;
    expect(state.doc.toString()).toBe("একটি **সকাল**");
    state = state.update(markdownEdit(state, "bold")).state;
    expect(state.doc.toString()).toBe("একটি সকাল");
  });
  it("changes multiple paragraphs to numbered items and back", () => {
    let state = select("এক\nদুই\nতিন");
    state = state.update(markdownEdit(state, "number")).state;
    expect(state.doc.toString()).toBe("1. এক\n2. দুই\n3. তিন");
    state = state.update(markdownEdit(state, "text")).state;
    expect(state.doc.toString()).toBe("এক\nদুই\nতিন");
  });
  it("changes an existing heading level and keeps the caret in place", () => {
    const state = select("# Morning", 3, 3);
    const next = state.update(markdownEdit(state, "h3")).state;
    expect(next.doc.toString()).toBe("### Morning");
    expect(next.selection.main.head).toBe(5);
  });
  it("preserves existing text and produces valid cursor positions for every format", () => {
    for (const block of blocks) {
      if (!("syntax" in block)) continue;
      for (const state of [
        select(""),
        select("one\ntwo", 2, 6),
        select("one\ntwo", 0, 4),
        select("one\ntwo", 7, 7),
      ]) {
        const next = state.update(markdownEdit(state, block.id)).state;
        expect(next.selection.main.to).toBeLessThanOrEqual(next.doc.length);
        if (state.doc.length) expect(next.doc.toString()).toContain("o");
      }
    }
  });
});
