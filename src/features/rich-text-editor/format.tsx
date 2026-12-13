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
import { $createHeadingNode, $createQuoteNode } from "@lexical/rich-text";
import { INSERT_UNORDERED_LIST_COMMAND, INSERT_ORDERED_LIST_COMMAND } from "@lexical/list";
import { TOGGLE_LINK_COMMAND } from "@lexical/link";
import { $setBlocksType, $patchStyleText } from "@lexical/selection";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  Link2,
  Type,
} from "lucide-react";
import { $createCustomBlockNode } from "@/features/rich-text-editor/custom-block-node";

interface IFormatProps {
  editor: React.RefObject<LexicalEditor | null>;
  close: () => void;
}
export function Format({ editor, close }: IFormatProps) {
  function run(action: (e: LexicalEditor) => void) {
    const e = editor.current;
    if (!e) return;
    e.focus(() => action(e));
  }
  const commands = [
    ["Bold", Bold, (e) => e.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")],
    ["Italic", Italic, (e) => e.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")],
    ["Underline", Underline, (e) => e.dispatchCommand(FORMAT_TEXT_COMMAND, "underline")],
    ["Strike", Strikethrough, (e) => e.dispatchCommand(FORMAT_TEXT_COMMAND, "strikethrough")],
    ["Inline code", Code, (e) => e.dispatchCommand(FORMAT_TEXT_COMMAND, "code")],
    [
      "Link",
      Link2,
      (e) => {
        const url = window.prompt("Link URL (leave empty to remove)", "https://");
        if (url === null) return;
        if (url && !/^(https?:\/\/|mailto:)/i.test(url))
          return window.alert("Use an http, https or mailto link.");
        e.dispatchCommand(TOGGLE_LINK_COMMAND, url || null);
      },
    ],
    [
      "Paragraph",
      Type,
      (e) => e.update(() => $setBlocksType($getSelection(), $createParagraphNode)),
    ],
    [
      "Heading 1",
      Heading1,
      (e) => e.update(() => $setBlocksType($getSelection(), () => $createHeadingNode("h1"))),
    ],
    [
      "Heading 2",
      Heading2,
      (e) => e.update(() => $setBlocksType($getSelection(), () => $createHeadingNode("h2"))),
    ],
    [
      "Heading 3",
      Heading3,
      (e) => e.update(() => $setBlocksType($getSelection(), () => $createHeadingNode("h3"))),
    ],
    ["Quote", Quote, (e) => e.update(() => $setBlocksType($getSelection(), $createQuoteNode))],
    ["Bullets", List, (e) => e.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined)],
    [
      "Numbered list",
      ListOrdered,
      (e) => e.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined),
    ],
    ["Align left", AlignLeft, (e) => e.dispatchCommand(FORMAT_ELEMENT_COMMAND, "left")],
    ["Center", AlignCenter, (e) => e.dispatchCommand(FORMAT_ELEMENT_COMMAND, "center")],
    ["Align right", AlignRight, (e) => e.dispatchCommand(FORMAT_ELEMENT_COMMAND, "right")],
    ["Justify", AlignJustify, (e) => e.dispatchCommand(FORMAT_ELEMENT_COMMAND, "justify")],
    ["Undo", Undo2, (e) => e.dispatchCommand(UNDO_COMMAND, undefined)],
    ["Redo", Redo2, (e) => e.dispatchCommand(REDO_COMMAND, undefined)],
  ] satisfies [string, typeof Bold, (e: LexicalEditor) => void][];
  return (
    <div
      onMouseDown={(event) => {
        if ((event.target as Element).closest("button")) event.preventDefault();
      }}
    >
      <div className="format-grid">
        {commands.map(([label, Icon, action]) => (
          <button key={label} aria-label={label} title={label} onClick={() => run(action)}>
            <Icon />
          </button>
        ))}
      </div>
      <div className="colors">
        {["#24785f", "#bc4343", "#c97917", "#536ac2", "#965ab6", ""].map((color) => (
          <button
            key={color}
            title={color || "Clear color"}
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
          </button>
        ))}
      </div>
      <select
        aria-label="Insert block"
        defaultValue=""
        onChange={(event) => {
          const type = event.target.value;
          run((e) =>
            e.update(() =>
              $insertNodes([$createCustomBlockNode(type, { empty: true }), $createParagraphNode()])
            )
          );
          close();
        }}
      >
        <option disabled value="">
          Insert block…
        </option>
        {[
          "image",
          "table",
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
        ].map((type) => (
          <option key={type}>{type}</option>
        ))}
      </select>
    </div>
  );
}
