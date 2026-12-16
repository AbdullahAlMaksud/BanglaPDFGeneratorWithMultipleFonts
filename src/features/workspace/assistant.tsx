import { useEffect, useRef, useState } from "react";
import { Sparkles, TextSelect, FileText, Replace, ListPlus, Languages } from "lucide-react";
import { generateRevision, tasks, styleLimit, type Task } from "@/features/workspace/gemini";
import { prepareRevision, type SelectionScope, type RevisionResult } from "./revision";
import type { IDraft } from "@/features/workspace/types/document";
import type { RevisionAction } from "./editor-revision";
interface IAssistantProps {
  draft: IDraft;
  scope?: SelectionScope;
  initialTask: Task;
  apiKey: string;
  warning: string;
  setKey: (key: string) => void;
  copy: (draft: IDraft) => void;
  applyResult: (result: RevisionResult, action: RevisionAction) => void;
}
const suffix: Record<Task, string> = {
  "Fix spelling": "Corrected",
  "Polish writing": "Polished",
  "English → বাংলা": "বাংলা",
  "বাংলা → English": "English",
};
export function Assistant({
  draft,
  scope,
  initialTask,
  apiKey,
  setKey,
  copy,
  applyResult,
  warning,
}: IAssistantProps) {
  const [task, setTask] = useState<Task>(initialTask);
  const [style, setStyle] = useState("");
  const translating = task === "English → বাংলা" || task === "বাংলা → English";
  const [source] = useState(draft);
  const [plan] = useState(() => prepareRevision(draft, scope));
  const [result, setResult] = useState<RevisionResult | null>(null);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const problem =
    scope?.kind === "unavailable"
      ? scope.message
      : !plan.input.length
        ? scope
          ? "Select some editable text. Code and blank spaces are skipped."
          : "Write some text first. Code blocks are skipped."
        : "";
  useEffect(() => () => pending.current?.abort(), []);
  async function generate() {
    if (!navigator.onLine) return setMessage("Connect to the internet to use Gemini.");
    if (busy || problem) return;
    setMessage("");
    setBusy(true);
    const controller = new AbortController();
    pending.current = controller;
    setProgress("");
    try {
      const next = await generateRevision(
        plan,
        task,
        apiKey,
        controller.signal,
        style,
        (step, total) => {
          if (total > 1) setProgress(" " + step + " / " + total);
        }
      );
      if (next.suggestion === plan.original)
        setMessage(
          translating
            ? "Gemini returned the original text. Check the translation direction."
            : "Gemini suggested no changes."
        );
      else setResult(next);
    } catch (error) {
      setMessage(
        controller.signal.aborted
          ? "Request timed out. Try a shorter selection."
          : error instanceof TypeError
            ? "Could not reach Gemini. Check your connection."
            : (error as Error).message
      );
    } finally {
      setProgress("");
      setBusy(false);
    }
  }
  function apply(action: RevisionAction) {
    if (!result) return;
    if (source.id !== draft.id || source.text !== draft.text || source.rich !== draft.rich)
      return setMessage("The draft changed. Reopen Gemini to review the latest text.");
    try {
      applyResult(result, action);
    } catch (error) {
      setMessage((error as Error).message);
    }
  }
  return (
    <div className="assistant">
      <div className="scope-label">
        {scope ? <TextSelect /> : <FileText />}
        <strong>{scope ? "Selected text" : "Entire draft"}</strong>
        {plan.original && (
          <small>{Array.from(plan.original).length.toLocaleString()} characters</small>
        )}
      </div>
      {(scope || result) && plan.original && (
        <p className="sample original" aria-label="Original">
          {plan.original}
        </p>
      )}
      {result ? (
        <>
          <strong>{translating ? "Translation" : "Suggestion"}</strong>
          <p className="sample suggestion" aria-label="Result">
            {result.suggestion}
          </p>
          <div className="revision-actions">
            <button className="primary" disabled={!!warning} onClick={() => apply("replace")}>
              <Replace />
              {scope ? "Replace selection" : "Replace entire text"}
            </button>
            <button
              className="append-result"
              title="Keep the original and add the result at the end of the document"
              disabled={!!warning}
              onClick={() => apply("append")}
            >
              <ListPlus /> Add below
            </button>
          </div>
          <div className="row">
            <button
              onClick={() => {
                setResult(null);
                setMessage("");
              }}
            >
              Discard
            </button>
            <button
              disabled={!!warning}
              onClick={() =>
                copy({
                  ...result.draft,
                  id: crypto.randomUUID(),
                  updated: Date.now(),
                  title: (source.title || "Untitled") + " — " + suffix[task],
                })
              }
            >
              Save as new draft
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="choices assistant-tasks">
            {tasks.map((t) => (
              <button
                key={t}
                aria-pressed={task === t}
                disabled={busy}
                onClick={() => {
                  setMessage("");
                  setTask(t);
                }}
              >
                {t}
              </button>
            ))}
          </div>
          {task !== "Fix spelling" && (
            <label>
              Style prompt (optional)
              <textarea
                rows={2}
                value={style}
                maxLength={styleLimit}
                disabled={busy}
                placeholder={
                  task === "English → বাংলা"
                    ? "সহজ, সাবলীল চলিত বাংলায় লিখুন।"
                    : "Use a warm, conversational tone and short sentences."
                }
                onChange={(event) => setStyle(event.target.value)}
              />
            </label>
          )}
          <label>
            Gemini API key (optional)
            <input
              type="password"
              autoComplete="off"
              disabled={busy}
              placeholder="Leave blank to use the default key"
              value={apiKey}
              onChange={(e) => {
                setMessage("");
                setKey(e.target.value);
              }}
            />
          </label>
          <p className="privacy">
            {apiKey.trim()
              ? "Using your key directly. It stays in memory until reload."
              : "Using the site’s key via Prishtha."}{" "}
            {scope ? "Only the selected text" : "The draft body"} and any style prompt go to Gemini.{" "}
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
              Get a key
            </a>
          </p>
          <button className="primary" disabled={busy || !!problem || !!warning} onClick={generate}>
            {translating ? <Languages /> : <Sparkles />}
            {translating
              ? busy
                ? "Translating…"
                : "Translate"
              : busy
                ? "Reviewing…"
                : "Generate suggestion"}
            {progress}
          </button>
        </>
      )}
      {(warning || problem || message) && <p role="status">{warning || problem || message}</p>}
    </div>
  );
}
