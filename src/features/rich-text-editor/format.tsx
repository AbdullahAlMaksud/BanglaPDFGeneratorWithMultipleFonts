import { ToolButton } from "@/features/workspace/tool-hint";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  $createParagraphNode,
  $getSelection,
  $isRangeSelection,
  $insertNodes,
  FORMAT_TEXT_COMMAND,
  FORMAT_ELEMENT_COMMAND,
  UNDO_COMMAND,
  REDO_COMMAND,
  type LexicalEditor,
} from "lexical";
import { $createHeadingNode, $createQuoteNode, type HeadingTagType } from "@lexical/rich-text";
import {
  INSERT_UNORDERED_LIST_COMMAND,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_CHECK_LIST_COMMAND,
} from "@lexical/list";
import { TOGGLE_LINK_COMMAND } from "@lexical/link";
import { $setBlocksType, $patchStyleText } from "@lexical/selection";
import {
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Undo2,
  Redo2,
  ChevronDown,
  ChevronUp,
  Ellipsis,
} from "lucide-react";
import { $createCustomBlockNode } from "@/features/rich-text-editor/custom-block-node";
import { $insertBlock } from "@/features/rich-text-editor/insert-block";
import { blocks } from "@/features/blocks/catalog";
import { fitTools } from "@/features/rich-text-editor/utils/fit-tools";
import type { MarkdownCommand } from "@/features/blocks/format-markdown";

interface IFormatProps {
  mode: "markdown" | "rich";
  editor: React.RefObject<LexicalEditor | null>;
  markdown: React.RefObject<((command: MarkdownCommand) => void) | null>;
  collapsed: boolean;
  toggle: () => void;
}
type Command = MarkdownCommand | "underline";
function formatRich(e: LexicalEditor, id: Command) {
  switch (id) {
    case "undo":
      return e.dispatchCommand(UNDO_COMMAND, undefined);
    case "redo":
      return e.dispatchCommand(REDO_COMMAND, undefined);
    case "bold":
    case "underline":
    case "italic":
    case "inline":
    case "strike":
      return e.dispatchCommand(
        FORMAT_TEXT_COMMAND,
        id === "inline" ? "code" : id === "strike" ? "strikethrough" : id
      );
    case "link": {
      const url = window.prompt("Link URL (leave empty to remove)", "https://");
      if (url === null) return;
      if (url && !/^(https?:\/\/|mailto:)/i.test(url))
        return window.alert("Use an http, https or mailto link.");
      return e.dispatchCommand(TOGGLE_LINK_COMMAND, url || null);
    }
    case "bullet":
      return e.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
    case "number":
      return e.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
    case "check":
      return e.dispatchCommand(INSERT_CHECK_LIST_COMMAND, undefined);
    case "quote":
      return e.update(() => $setBlocksType($getSelection(), $createQuoteNode));
    case "text":
      return e.update(() => $setBlocksType($getSelection(), $createParagraphNode));
  }
  if (/^h[1-6]$/.test(id))
    return e.update(() =>
      $setBlocksType($getSelection(), () => $createHeadingNode(id as HeadingTagType))
    );
  const block = blocks.find((b) => b.id === id);
  if (block) e.update(() => $insertBlock(block));
}
const special = {
  undo: { name: "Undo", icon: Undo2 },
  redo: { name: "Redo", icon: Redo2 },
  underline: { name: "Underline", icon: Underline },
};
const alignments = [
  ["left", AlignLeft],
  ["center", AlignCenter],
  ["right", AlignRight],
  ["justify", AlignJustify],
] as const;
const extraBlocks = [
  "image",
  "pagebreak",
  "sticky",
  "date",
  "columns",
  "equation",
  "collapsible",
  "poll",
  "excalidraw",
  "youtube",
  "figma",
  "gif",
  "tweet",
];

function toolbarGroups(rich: boolean): Command[][] {
  return [
    ["undo", "redo"],
    rich
      ? ["bold", "italic", "underline", "strike", "inline"]
      : ["bold", "italic", "strike", "inline"],
    ["h1", "h2", "h3"],
    ["bullet", "number", "check", "quote"],
    rich ? ["link", "table"] : ["link", "table", "image"],
  ];
}
const RICH_GROUPS = toolbarGroups(true);
const MARKDOWN_GROUPS = toolbarGroups(false);

export function Format({ mode, editor, markdown, collapsed, toggle }: IFormatProps) {
  const rich = mode === "rich";
  const groups = rich ? RICH_GROUPS : MARKDOWN_GROUPS;
  const [{ visible, overflow }, setLayout] = useState<ReturnType<typeof fitTools<Command>>>({
    visible: [],
    overflow: [],
  });
  const [more, setMore] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar || collapsed) return;
    const track = bar.querySelector<HTMLElement>(".format-track")!;
    const fold = bar.querySelector<HTMLButtonElement>(".fold")!;
    const observer = new ResizeObserver(([entry]) => {
      const size = fold.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).columnGap);
      if (size) setLayout(fitTools(groups, entry.contentRect.width, size, gap));
    });
    observer.observe(bar);
    return () => observer.disconnect();
  }, [collapsed, groups]);

  useLayoutEffect(() => {
    const bar = ref.current;
    if (!more || !bar) return;
    const positionMenu = () =>
      bar.style.setProperty("--bar-bottom", bar.getBoundingClientRect().bottom + "px");
    positionMenu();
    window.addEventListener("resize", positionMenu);
    return () => window.removeEventListener("resize", positionMenu);
  }, [more]);

  useEffect(() => {
    if (!more) return;
    function outside(event: Event) {
      if (!ref.current?.contains(event.target as Node)) setMore(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setMore(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [more]);
  function run(action: (e: LexicalEditor) => void) {
    setMore(false);
    const e = editor.current;
    if (e) e.focus(() => action(e));
  }
  function tool(id: Command) {
    const { name, icon: Icon } =
      id === "undo" || id === "redo" || id === "underline"
        ? special[id]
        : blocks.find((b) => b.id === id)!;
    return (
      <ToolButton
        key={id}
        aria-label={name}
        onClick={() => {
          setMore(false);
          if (rich) run((e) => formatRich(e, id));
          else if (id !== "underline") markdown.current?.(id);
        }}
      >
        <Icon />
      </ToolButton>
    );
  }
  const label = collapsed ? "Expand formatting toolbar" : "Collapse formatting toolbar";
  const fold = (
    <ToolButton
      className="fold"
      aria-expanded={!collapsed}
      aria-label={label}
      onClick={() => {
        setMore(false);
        toggle();
      }}
    >
      {collapsed ? <ChevronDown /> : <ChevronUp />}
    </ToolButton>
  );
  return (
    <nav
      ref={ref}
      className={"format-bar" + (collapsed ? " collapsed" : "")}
      aria-label={rich ? "Rich text formatting" : "Markdown formatting"}
      onMouseDown={(e) => {
        if ((e.target as Element).closest("button")) e.preventDefault();
      }}
    >
      {collapsed ? (
        fold
      ) : (
        <div className="format-track">
          {visible.map((group) => (
            <div className="format-group" key={group[0]}>
              {group.map(tool)}
            </div>
          ))}
          <div className="format-group">
            <ToolButton
              aria-label="More formatting"
              aria-expanded={more}
              onClick={() => setMore(!more)}
            >
              <Ellipsis />
            </ToolButton>
            {fold}
          </div>
          {more && (
            <div className="flyout format-extra">
              {overflow.length > 0 && <div className="format-grid">{overflow.map(tool)}</div>}
              <div className="format-grid">
                {tool("text")}
                {tool("h4")}
                {tool("h5")}
                {tool("h6")}
                {tool("code")}
                {tool("divider")}
                {tool("callout")}
                {!rich && tool("footnote")}
              </div>
              {rich && (
                <>
                  <div className="format-grid">
                    {alignments.map(([alignment, Icon]) => (
                      <ToolButton
                        key={alignment}
                        aria-label={"Align " + alignment}
                        onClick={() =>
                          run((e) => e.dispatchCommand(FORMAT_ELEMENT_COMMAND, alignment))
                        }
                      >
                        <Icon />
                      </ToolButton>
                    ))}
                  </div>
                  <div className="colors">
                    {["#24785f", "#bc4343", "#c97917", "#536ac2", "#965ab6", ""].map((color) => (
                      <ToolButton
                        key={color}
                        aria-label={color || "Clear color"}
                        onClick={() =>
                          run((e) =>
                            e.update(() => {
                              const selection = $getSelection();
                              if ($isRangeSelection(selection))
                                $patchStyleText(selection, { color: color || null });
                            })
                          )
                        }
                      >
                        <span style={{ background: color || "transparent" }}>{!color && "×"}</span>
                      </ToolButton>
                    ))}
                  </div>
                  <select
                    aria-label="Insert block"
                    defaultValue=""
                    onChange={(event) => {
                      const type = event.target.value;
                      run((e) =>
                        e.update(() =>
                          $insertNodes([
                            $createCustomBlockNode(type, { empty: true }),
                            $createParagraphNode(),
                          ])
                        )
                      );
                    }}
                  >
                    <option disabled value="">
                      Insert block…
                    </option>
                    {extraBlocks.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
