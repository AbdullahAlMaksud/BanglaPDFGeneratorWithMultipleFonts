import { CodeNode, CodeHighlightNode } from "@lexical/code";
import { TableNode, TableRowNode, TableCellNode } from "@lexical/table";
import { TablePlugin } from "@lexical/react/LexicalTablePlugin";
import { CheckListPlugin } from "@lexical/react/LexicalCheckListPlugin";
import { HorizontalRuleNode } from "@lexical/react/LexicalHorizontalRuleNode";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { EditorRefPlugin } from "@lexical/react/LexicalEditorRefPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { ListNode, ListItemNode } from "@lexical/list";
import { LinkNode, AutoLinkNode } from "@lexical/link";
import { $getRoot, type LexicalEditor } from "lexical";
import { lexicalTheme } from "@/features/rich-text-editor/lexical-theme";
import { CustomBlockNode } from "@/features/rich-text-editor/custom-block-node";
import { SlashMenu } from "@/features/rich-text-editor/slash-menu";

interface IRichEditorProps {
  initial?: string;
  editorRef: React.RefObject<LexicalEditor | null>;
  change: (value: { rich: string; text: string }) => void;
}
export function RichEditor({ initial, editorRef, change }: IRichEditorProps) {
  return (
    <LexicalComposer
      initialConfig={{
        namespace: "PrishthaRichEditor",
        theme: lexicalTheme,
        nodes: [
          HeadingNode,
          QuoteNode,
          ListNode,
          ListItemNode,
          LinkNode,
          AutoLinkNode,
          CustomBlockNode,
          CodeNode,
          CodeHighlightNode,
          TableNode,
          TableRowNode,
          TableCellNode,
          HorizontalRuleNode,
        ],
        editorState: initial,
        onError: (error) => {
          throw error;
        },
      }}
    >
      <RichTextPlugin
        contentEditable={<ContentEditable className="writing rich" aria-label="Document body" />}
        placeholder={<div className="hint">Start writing or type / for blocks…</div>}
        ErrorBoundary={LexicalErrorBoundary}
      />
      <HistoryPlugin />
      <ListPlugin />
      <CheckListPlugin />
      <TablePlugin />
      <LinkPlugin />
      <SlashMenu />
      <EditorRefPlugin editorRef={editorRef} />
      <OnChangePlugin
        ignoreSelectionChange
        ignoreHistoryMergeTagChange={false}
        onChange={(state) =>
          change({
            rich: JSON.stringify(state),
            text: state.read(() => $getRoot().getTextContent()),
          })
        }
      />
    </LexicalComposer>
  );
}
