import {
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  Type,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  SquareCode,
  Minus,
  Table2,
  Image,
  Link2,
  MessageSquareText,
  Bold,
  Italic,
  Strikethrough,
  Code,
  Footprints,
  SquareSigma,
  StickyNote,
  Calendar,
  Columns2,
  ChevronDown,
  ChartNoAxesColumn,
} from "lucide-react";

export const blocks = [
  {
    id: "h1",
    name: "Heading 1",
    icon: Heading1,
    syntax: "# ",
    sample: "Heading 1",
    tags: "শিরোনাম title",
  },
  {
    id: "h2",
    name: "Heading 2",
    icon: Heading2,
    syntax: "## ",
    sample: "Heading 2",
    tags: "শিরোনাম subtitle",
  },
  {
    id: "h3",
    name: "Heading 3",
    icon: Heading3,
    syntax: "### ",
    sample: "Heading 3",
    tags: "শিরোনাম",
  },
  {
    id: "text",
    name: "Text",
    icon: Type,
    syntax: "",
    sample: "Text",
    tags: "paragraph অনুচ্ছেদ লেখা",
  },
  {
    id: "bullet",
    name: "Bulleted list",
    icon: List,
    syntax: "- ",
    sample: "List item",
    tags: "unordered ul তালিকা বুলেট",
  },
  {
    id: "number",
    name: "Numbered list",
    icon: ListOrdered,
    syntax: "1. ",
    sample: "List item",
    tags: "ordered ol তালিকা সংখ্যা",
  },
  {
    id: "check",
    name: "Task list",
    icon: ListChecks,
    syntax: "- [ ] ",
    sample: "Task",
    tags: "checklist checkbox todo কাজ চেকলিস্ট",
  },
  {
    id: "quote",
    name: "Quote",
    icon: Quote,
    syntax: "> ",
    sample: "Quote",
    tags: "blockquote উদ্ধৃতি উক্তি",
  },
  {
    id: "code",
    name: "Code block",
    icon: SquareCode,
    syntax: "\x60\x60\x60\n",
    sample: "Code",
    end: "\n\x60\x60\x60",
    tags: "fence snippet কোড",
  },
  {
    id: "table",
    name: "Table",
    icon: Table2,
    syntax: "| ",
    sample: "Column 1",
    end: " | Column 2 |\n| --- | --- |\n| Value | Value |\n| Value | Value |",
    tags: "grid টেবিল সারণি",
  },
  {
    id: "divider",
    name: "Divider",
    icon: Minus,
    syntax: "---",
    sample: "",
    tags: "hr horizontal rule line বিভাজক লাইন",
  },
  {
    id: "callout",
    name: "Callout",
    icon: MessageSquareText,
    syntax: "> **Note** — ",
    sample: "Note text",
    tags: "note নোট",
  },
  {
    id: "image",
    name: "Image",
    icon: Image,
    syntax: "![",
    sample: "Image description",
    end: "](https://example.com/image.png)",
    tags: "picture photo ছবি",
  },
  {
    id: "link",
    name: "Link",
    icon: Link2,
    syntax: "[",
    sample: "Link text",
    end: "](https://example.com)",
    inline: true,
    tags: "url লিংক লিঙ্ক",
  },
  {
    id: "h4",
    name: "Heading 4",
    icon: Heading4,
    syntax: "#### ",
    sample: "Heading 4",
    tags: "শিরোনাম",
  },
  {
    id: "h5",
    name: "Heading 5",
    icon: Heading5,
    syntax: "##### ",
    sample: "Heading 5",
    tags: "শিরোনাম",
  },
  {
    id: "h6",
    name: "Heading 6",
    icon: Heading6,
    syntax: "###### ",
    sample: "Heading 6",
    tags: "শিরোনাম",
  },
  {
    id: "bold",
    name: "Bold",
    icon: Bold,
    syntax: "**",
    sample: "Bold text",
    end: "**",
    inline: true,
    tags: "strong বোল্ড",
  },
  {
    id: "italic",
    name: "Italic",
    icon: Italic,
    syntax: "*",
    sample: "Italic text",
    end: "*",
    inline: true,
    tags: "emphasis ইটালিক",
  },
  {
    id: "strike",
    name: "Strikethrough",
    icon: Strikethrough,
    syntax: "~~",
    sample: "Deleted text",
    end: "~~",
    inline: true,
    tags: "delete কাটা",
  },
  {
    id: "inline",
    name: "Inline code",
    icon: Code,
    syntax: "\x60",
    sample: "Code",
    end: "\x60",
    inline: true,
    tags: "কোড",
  },
  {
    id: "footnote",
    name: "Footnote",
    icon: Footprints,
    syntax: "[^1]\n\n[^1]: ",
    sample: "Footnote text",
    tags: "টীকা পাদটীকা",
    only: "markdown",
  },
  { id: "equation", name: "Equation", icon: SquareSigma, tags: "math সূত্র", only: "rich" },
  { id: "sticky", name: "Sticky note", icon: StickyNote, tags: "নোট", only: "rich" },
  { id: "date", name: "Date", icon: Calendar, tags: "তারিখ", only: "rich" },
  { id: "columns", name: "Columns", icon: Columns2, tags: "কলাম", only: "rich" },
  { id: "collapsible", name: "Toggle", icon: ChevronDown, tags: "collapse details", only: "rich" },
  { id: "poll", name: "Poll", icon: ChartNoAxesColumn, tags: "vote ভোট", only: "rich" },
] as const;
export type Block = (typeof blocks)[number];
export type MarkdownBlock = Extract<Block, { syntax: string }>;

export function commands(query: string, mode: "markdown" | "rich") {
  const q = query.toLowerCase();
  return blocks
    .filter(
      (b) =>
        (!("only" in b) || b.only === mode) &&
        (b.id + " " + b.name + " " + b.tags).toLowerCase().includes(q)
    )
    .sort((a, b) => Number(b.id === q) - Number(a.id === q));
}
export function slashQuery(before: string) {
  return before.match(/(?:^|\s)\/([\p{L}\p{M}\d-]{0,36})$/u)?.[1];
}

export function template(block: MarkdownBlock, left: string, right: string, previous = "") {
  const inline = "inline" in block;
  const prefix =
    !inline && left.trim() ? "\n\n" : block.id === "divider" && previous.trim() ? "\n" : "";
  const suffix = inline ? "" : right.trim() ? "\n\n" : block.id === "divider" ? "\n" : "";
  const insert = prefix + block.syntax + block.sample + ("end" in block ? block.end : "") + suffix;
  const start = block.id === "divider" ? insert.length : prefix.length + block.syntax.length;
  return { insert, start, end: start + block.sample.length };
}
