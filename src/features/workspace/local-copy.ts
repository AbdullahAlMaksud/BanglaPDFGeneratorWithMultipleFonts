import { $generateNodesFromDOM } from "@lexical/html";
import { CodeNode, CodeHighlightNode } from "@lexical/code";
import { HorizontalRuleNode } from "@lexical/react/LexicalHorizontalRuleNode";
import { LinkNode } from "@lexical/link";
import { ListItemNode, ListNode } from "@lexical/list";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { TableCellNode, TableNode, TableRowNode } from "@lexical/table";
import { $getRoot, $createParagraphNode, createEditor } from "lexical";
import { emptyDraft } from "./library";
import type { SharedDocument } from "./sharing";
import type { IDraft } from "./types/document";

// Import only the reader's safe markup. A shared link must never be able to
// supply a local file ID, arbitrary editor state, active embeds or styles.
export function localCopy(snapshot: SharedDocument, content: HTMLElement): IDraft {
  const { mode, title, text } = snapshot;
  const name = (title.trim() || "Untitled") + " — Copy";
  if (mode !== "rich") return { ...emptyDraft(mode), title: name, text };

  const doc = document.implementation.createHTMLDocument();
  doc.body.append(content.cloneNode(true));
  const editor = createEditor({
    nodes: [
      HeadingNode,
      QuoteNode,
      ListNode,
      ListItemNode,
      LinkNode,
      CodeNode,
      CodeHighlightNode,
      TableNode,
      TableRowNode,
      TableCellNode,
      HorizontalRuleNode,
    ],
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      const nodes = $generateNodesFromDOM(editor, doc);
      if (nodes.length) $getRoot().select().insertNodes(nodes);
      else $getRoot().append($createParagraphNode());
    },
    { discrete: true }
  );
  const state = editor.getEditorState();
  return {
    ...emptyDraft(mode),
    title: name,
    text: state.read(() => $getRoot().getTextContent()),
    rich: JSON.stringify(state),
  };
}
