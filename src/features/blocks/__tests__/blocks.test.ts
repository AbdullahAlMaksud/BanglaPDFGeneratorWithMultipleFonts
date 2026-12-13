import { describe, it, expect } from "vitest";
import { EditorState } from "@codemirror/state";
import { markdown } from "@codemirror/lang-markdown";
import { GFM, parser } from "@lezer/markdown";
import { commands, slashQuery, template } from "@/features/blocks/catalog";
import { markdownView } from "@/features/blocks/markdown-view";

describe("Block commands", () => {
  it.each(["/", "আগে /", "/h2", "/টেবিল", "শব্দ /উদ্ধৃতি"])(
    "recognizes a query after a boundary in %s",
    (value) => {
      expect(slashQuery(value)).toBe(value.split("/").pop());
    }
  );
  it.each(["https://example.org/docs", "a/b", "//", "/some words", "\\/quote"])(
    "ignores %s",
    (value) => {
      expect(slashQuery(value)).toBeUndefined();
    }
  );
  it("offers mode-specific choices and exact matches first", () => {
    expect(commands("code", "markdown")[0].id).toBe("code");
    expect(commands("টেবিল", "rich")[0].id).toBe("table");
    expect(commands("sticky", "markdown")).toEqual([]);
    expect(commands("footnote", "rich")).toEqual([]);
    for (const mode of ["markdown", "rich"] as const) {
      const values = commands("", mode);
      expect(new Set(values.map((b) => b.id)).size).toBe(values.length);
      for (const b of values) expect(commands(b.id, mode)[0].id).toBe(b.id);
    }
  });
  it("selects only the editable sample without dropping surrounding content", () => {
    for (const block of commands("", "markdown")) {
      if (!("syntax" in block)) throw Error(block.name);
      const { insert, start, end } = template(block, "প্রথম ", "শেষ");
      expect(insert.slice(start, end)).toBe(block.sample);
      if (!("inline" in block)) expect(insert).toMatch(/^\n\n[\s\S]+\n\n$/);
    }
  });
  it.each([
    ["h6", "ATXHeading6"],
    ["check", "TaskMarker"],
    ["code", "FencedCode"],
    ["table", "TableHeader"],
    ["quote", "Blockquote"],
    ["divider", "HorizontalRule"],
    ["number", "OrderedList"],
    ["image", "Image"],
    ["bullet", "BulletList"],
    ["link", "Link"],
    ["bold", "StrongEmphasis"],
    ["strike", "Strikethrough"],
  ])("inserts parseable %s syntax", (id, node) => {
    const block = commands(id, "markdown")[0];
    if (!("syntax" in block)) throw Error(block.name);
    const { insert } = template(block, "", "");
    expect(parser.configure(GFM).parse(insert).toString()).toContain(node);
  });
  it("keeps checklists, tables and headings intact while moving the caret", () => {
    const doc = "## শুরু\n\n- [x] কাজ\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\nশেষ";
    let state = EditorState.create({
      doc,
      extensions: [markdown({ extensions: [GFM] }), markdownView],
    });
    for (const anchor of [doc.indexOf("A"), doc.length, doc.indexOf("কাজ"), 0]) {
      state = state.update({ selection: { anchor } }).state;
      expect(state.field(markdownView).size).toBeGreaterThan(3);
      expect(state.doc.toString()).toBe(doc);
    }
  });
});
