import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { revise, type Task } from "@/features/workspace/gemini";
import type { IDraft } from "@/features/workspace/types/document";
interface IAssistantProps {
  draft: IDraft;
  apiKey: string;
  setKey: (key: string) => void;
  copy: (draft: IDraft) => void;
}
export function Assistant({ draft, apiKey, setKey, copy }: IAssistantProps) {
  const [task, setTask] = useState<Task>("Fix spelling");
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
      const next = await revise(draft, task, apiKey, controller.signal);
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
          <label>Suggestion</label>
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
                  title:
                    (draft.title || "Untitled") +
                    " — " +
                    (task === "Fix spelling" ? "Corrected" : "Polished"),
                })
              }
            >
              Save as new draft
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="choices">
            {(["Fix spelling", "Polish writing"] as const).map((t) => (
              <button key={t} aria-pressed={task === t} disabled={busy} onClick={() => setTask(t)}>
                {t}
              </button>
            ))}
          </div>
          <label>
            Gemini API key
            <input
              type="password"
              autoComplete="off"
              placeholder="Paste your key"
              value={apiKey}
              onChange={(e) => setKey(e.target.value)}
            />
          </label>
          <p>
            Kept in memory until reload. Generating sends this draft’s body directly to Google
            Gemini. Your original stays on this device.
          </p>
          <p>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
              Get an API key
            </a>
          </p>
          <button
            className="primary"
            disabled={busy || !draft.text.trim() || !apiKey.trim()}
            onClick={generate}
          >
            <Sparkles />
            {busy ? "Reviewing…" : "Generate suggestion"}
          </button>
          {!draft.text.trim() && <p>Write some text first.</p>}
          {message && <p role="status">{message}</p>}
        </>
      )}
    </>
  );
}
