"use client";
import { useLayoutEffect, useState } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getSelection, $isRangeSelection, $isTextNode, HISTORY_PUSH_TAG } from "lexical";
import { $isCodeNode } from "@lexical/code";

import { BlockPicker, type ITrigger } from "@/features/blocks/block-picker";
import { slashQuery } from "@/features/blocks/catalog";
import { $insertBlock } from "@/features/rich-text-editor/insert-block";

function caret() {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return null;
  const range = selection.getRangeAt(0).cloneRange();
  range.collapse(false);
  return range.getBoundingClientRect();
}

export function SlashMenu() {
  const [editor] = useLexicalComposerContext();
  const [trigger, setTrigger] = useState<ITrigger | null>(null);
  useLayoutEffect(() => {
    return editor.registerUpdateListener(({ editorState, dirtyLeaves, dirtyElements }) => {
      const changed = !!(dirtyLeaves.size || dirtyElements.size);
      const next = editorState.read((): ITrigger | null => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
        const { anchor } = selection;
        const node = anchor.getNode();
        if (!$isTextNode(node) || $isCodeNode(node.getParent()) || node.hasFormat("code"))
          return null;
        const query = slashQuery(node.getTextContent().slice(0, anchor.offset));
        if (query === undefined) return null;
        const key = node.getKey(),
          end = anchor.offset;
        return {
          query,
          rect: caret,
          pick: (item) => {
            editor.update(
              () => {
                const current = $getSelection();
                if (
                  !$isRangeSelection(current) ||
                  current.anchor.key !== key ||
                  current.anchor.offset !== end
                )
                  return;
                const text = current.anchor.getNode();
                if (!$isTextNode(text)) return;
                const start = end - query.length - 1;
                if (text.getTextContent().slice(start, end) !== "/" + query) return;
                const command = text.select(start, end);
                command.removeText();
                $insertBlock(item);
              },
              { tag: HISTORY_PUSH_TAG }
            );
          },
        };
      });
      setTrigger((previous) => (changed || previous ? next : null));
    });
  }, [editor]);
  return trigger ? (
    <BlockPicker key={trigger.query} mode="rich" trigger={trigger} close={() => setTrigger(null)} />
  ) : null;
}
