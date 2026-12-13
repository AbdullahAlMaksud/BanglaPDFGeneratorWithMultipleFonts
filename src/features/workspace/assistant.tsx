import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { revise, tasks, styleLimit, type Task } from "@/features/workspace/gemini";
import type { IDraft } from "@/features/workspace/types/document";
interface IAssistantProps {
  draft: IDraft;
  apiKey: string;
  setKey: (key: string) => void;
  copy: (draft: IDraft) => void;
}
export function Assistant({ draft, apiKey, setKey, copy }: IAssistantProps) {
  const [task, setTask] = useState<Task>("Fix spelling");
  const [style, setStyle] = useState("");
  const translating = task === "English → বাংলা" || task === "বাংলা → English";
  const suffix: Record<Task, string> = {
    "Fix spelling": "Corrected",
    "Polish writing": "Polished",
    "English → বাংলা": "বাংলা",
    "বাংলা → English": "English",
  };
  const [result, setResult] = useState<IDraft | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function generate() {
    if (!navigator.onLine) return setMessage("Connect to the internet to use Gemini.");
    setMessage("");
    setBusy(true);
    const controller = new AbortController();
    pending.current = controller;
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const next = await revise(draft, task, apiKey, controller.signal, style);
      if (next.text === draft.text) setMessage("Gemini suggested no changes.");
      else setResult(next);
    } catch (error) {
      setMessage(
        controller.signal.aborted
          ? "Request timed out. Try again."
          : error instanceof TypeError
            ? "Could not reach Gemini. Check your connection."
            : (error as Error).message
      );
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }
  return (
    <>
      {result ? (
        <>
          <label>Original</label>
          <p className="sample">{draft.text}</p>
          <label>{translating ? "Translation" : "Suggestion"}</label>
          <p className="sample">{result.text}</p>
          <div className="row">
            <button onClick={() => setResult(null)}>Discard</button>
            <button
              className="primary"
              onClick={() =>
                copy({
                  ...result,
                  id: crypto.randomUUID(),
                  updated: Date.now(),
                  title: (draft.title || "Untitled") + " — " + suffix[task],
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
                rows={3}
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
          <p>
            {apiKey.trim()
              ? "Your key takes priority. It stays in memory until reload. Your text and any style prompt go directly to Google Gemini."
              : "Leave the field empty to use the site’s default key. Your text and any style prompt go through Prishtha’s server to Google Gemini."}
          </p>
          <p>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
              Get an API key
            </a>
          </p>
          <button className="primary" disabled={busy || !draft.text.trim()} onClick={generate}>
            <Sparkles />
            {translating
              ? busy
                ? "Translating…"
                : "Translate"
              : busy
                ? "Reviewing…"
                : "Generate suggestion"}
          </button>
          {!draft.text.trim() && <p>Write some text first.</p>}
          {message && <p role="status">{message}</p>}
        </>
      )}
    </>
  );
}
