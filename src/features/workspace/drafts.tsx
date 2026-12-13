import { useRef } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { emptyDraft } from "@/features/workspace/library";
import { MODES } from "@/features/workspace/constants/editor";
import type { IDraft } from "@/features/workspace/types/document";

interface IDraftsProps {
  files: IDraft[];
  draft: IDraft;
  disabled: boolean;
  select: (file: IDraft) => void;
  discard: (file: IDraft) => void;
}
export function Drafts({ files, draft, disabled, select, discard }: IDraftsProps) {
  const input = useRef<HTMLInputElement>(null);
  async function importFile(file?: File) {
    if (!file) return;
    if (!/\.(md|markdown|txt)$/i.test(file.name))
      return alert("Choose a Markdown or plain text file.");
    try {
      const mode = /\.txt$/i.test(file.name) ? "simple" : "markdown";
      const source = await file.text();
      const heading = mode === "markdown" ? source.match(/^# ([^\r\n]+)\r?\n\r?\n/) : null;
      select({
        ...emptyDraft(mode),
        title: heading?.[1] || file.name.replace(/\.[^.]+$/, ""),
        text: source.slice(heading?.[0].length ?? 0),
      });
    } catch {
      alert("Could not read this file.");
    }
  }
  return (
    <>
      <div className="row">
        <button
          className="primary"
          disabled={disabled}
          onClick={() => select(emptyDraft(draft.mode))}
        >
          <Plus />
          New {MODES[draft.mode].toLowerCase()} draft
        </button>
        <button disabled={disabled} onClick={() => input.current?.click()}>
          <Upload />
          Import
        </button>
        <input
          hidden
          ref={input}
          type="file"
          accept=".txt,.md,.markdown"
          onChange={(e) => importFile(e.target.files?.[0])}
        />
      </div>
      <p>
        Saved in this browser. Download copies before clearing site data. Import .md or .txt files
        here.
      </p>
      {files.map((file) => (
        <div className="file" key={file.id} aria-current={file.id === draft.id}>
          <button disabled={disabled} onClick={() => select(file)}>
            <strong>{file.title || file.text.slice(0, 60) || "Untitled"}</strong>
            <small>
              {MODES[file.mode]} · {new Date(file.updated).toLocaleString()}
            </small>
          </button>
          <button
            aria-label="Delete draft"
            disabled={disabled}
            onClick={() => {
              if (confirm("Delete this draft permanently?")) discard(file);
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </>
  );
}
