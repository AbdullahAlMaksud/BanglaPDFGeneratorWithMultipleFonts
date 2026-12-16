import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy, FilePenLine, Link2, LockKeyhole, Share2 } from "lucide-react";
import { createShare, readShare, type SharedDocument } from "./sharing";
import { localCopy } from "./local-copy";
import type { IDraft } from "./types/document";
import { Panel } from "./panel";
import { Rendered } from "./document";

export function SharePanel({ draft }: { draft: SharedDocument }) {
  const [configured, setConfigured] = useState<boolean>();
  const [portable, setPortable] = useState(false);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/share", { signal: controller.signal, cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setConfigured(data.configured === true))
      .catch(() => {
        if (!controller.signal.aborted) setConfigured(false);
      });
    return () => controller.abort();
  }, []);
  async function share(linkOnly: boolean) {
    setBusy(true);
    setMessage("");
    try {
      setLink(await createShare(draft, linkOnly));
      setPortable(linkOnly);
    } catch (error) {
      setMessage(
        error instanceof TypeError
          ? "Sharing failed. Check your connection."
          : (error as Error).message
      );
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setMessage("Select the link and copy it manually.");
    }
  }
  return (
    <div className="share-panel">
      <strong className="share-title">{draft.title || "Untitled"}</strong>
      {draft.mode === "rich" && (
        <p>The reader displays formatted text. Interactive embeds appear as labels.</p>
      )}
      <p>
        <LockKeyhole size={16} /> Anyone with the full link can read and forward this snapshot.
        Later edits stay private.
      </p>
      {configured === undefined ? (
        <p role="status">Checking GitHub sharing…</p>
      ) : (
        <>
          <p>
            {configured && !portable
              ? "Your browser encrypts a copy of the title and document before uploading it to the public shared-documents branch on GitHub. The key stays in the link. Snapshots cannot be revoked here."
              : "A link-only copy carries the encrypted document in the URL. Creating this link works without uploading it to GitHub."}
          </p>
          {link ? (
            <>
              <label>
                Read-only link
                <input
                  className="wide"
                  readOnly
                  value={link}
                  onFocus={(e) => e.currentTarget.select()}
                />
              </label>
              <button className="primary" onClick={copy}>
                {copied ? <Check /> : <Copy />}
                {copied ? "Copied" : "Copy link"}
              </button>
            </>
          ) : (
            <button
              className="primary"
              onClick={() => share(!configured)}
              disabled={busy || !(draft.title.trim() || draft.text.trim() || draft.rich)}
            >
              {configured ? <Share2 /> : <Link2 />}
              {busy ? "Creating…" : configured ? "Upload and create link" : "Create link-only copy"}
            </button>
          )}
        </>
      )}
      {message && <p role="alert">{message}</p>}
      {configured && !link && message && (
        <>
          <p>
            For short documents, you can put the encrypted copy in the link instead. This makes no
            further upload.
          </p>
          <button className="wide" disabled={busy} onClick={() => share(true)}>
            <Link2 /> Create link-only copy
          </button>
        </>
      )}
    </div>
  );
}

// Render untrusted snapshots as React text and a small set of structural tags.
// Never hydrate foreign Lexical nodes, styles, scripts or embedded media.
interface Leaf {
  type: string;
  text?: string;
  tag?: string;
  children?: Leaf[];
  format?: number;
  blockType?: string;
  checked?: boolean;
  listType?: string;
  url?: string;
}
function richText(node: Leaf, index = 0, depth = 0): ReactNode {
  if (depth > 64) throw Error("Invalid document");
  if (node.type === "text" || node.type === "code-highlight") {
    let value: ReactNode = String(node.text ?? "");
    const format = node.format || 0;
    if (format & 1) value = <strong>{value}</strong>;
    if (format & 2) value = <em>{value}</em>;
    if (format & 4) value = <s>{value}</s>;
    if (format & 8) value = <u>{value}</u>;
    if (format & 16) value = <code>{value}</code>;
    return <span key={index}>{value}</span>;
  }
  const children = node.children?.map((child, i) => richText(child, i, depth + 1));
  switch (node.type) {
    case "paragraph":
      return <p key={index}>{children}</p>;
    case "heading": {
      const H =
        node.tag === "h1"
          ? "h1"
          : node.tag === "h2"
            ? "h2"
            : node.tag === "h3"
              ? "h3"
              : node.tag === "h4"
                ? "h4"
                : node.tag === "h5"
                  ? "h5"
                  : "h6";
      return <H key={index}>{children}</H>;
    }
    case "link":
    case "autolink":
      if (typeof node.url !== "string" || !/^(https?:\/\/|mailto:)/i.test(node.url))
        return children;
      return (
        <a key={index} href={node.url} target="_blank" rel="noreferrer">
          {children}
        </a>
      );
    case "tab":
      return <span key={index}>{"\t"}</span>;
    case "linebreak":
      return <br key={index} />;
    case "quote":
      return <blockquote key={index}>{children}</blockquote>;
    case "code":
      return <pre key={index}>{children}</pre>;
    case "list":
      return node.listType === "number" ? (
        <ol key={index}>{children}</ol>
      ) : (
        <ul key={index}>{children}</ul>
      );
    case "listitem":
      return (
        <li key={index}>
          {typeof node.checked === "boolean" && (node.checked ? "☑ " : "☐ ")}
          {children}
        </li>
      );
    case "table":
      return (
        <table key={index}>
          <tbody>{children}</tbody>
        </table>
      );
    case "tablerow":
      return <tr key={index}>{children}</tr>;
    case "tablecell":
      return <td key={index}>{children}</td>;
    case "horizontalrule":
      return <hr key={index} />;
    case "custom-block":
      return <p key={index}>[{String(node.blockType || "Embed")}]</p>;
    default:
      return children;
  }
}
function sharedBody(doc: SharedDocument) {
  if (doc.mode === "rich" && doc.rich) {
    try {
      return <div className="prose">{richText(JSON.parse(doc.rich).root)}</div>;
    } catch {
      /* Fall back to the text representation. */
    }
  }
  return <Rendered draft={{ ...doc, id: "shared", updated: 0 }} />;
}
export function SharedReader({ copy, warning }: { copy: (file: IDraft) => void; warning: string }) {
  const content = useRef<HTMLDivElement>(null);
  const [copyError, setCopyError] = useState("");
  const [fragment, setFragment] = useState("");
  const [snapshot, setSnapshot] = useState<SharedDocument>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    function open() {
      setCopyError("");
      setSnapshot(undefined);
      setError("");
      setFragment(location.hash.startsWith("#read=") ? location.hash.slice(6) : "");
    }
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  useEffect(() => {
    if (!fragment) return;
    const controller = new AbortController();
    readShare(fragment, controller.signal)
      .then((doc) => {
        if (!controller.signal.aborted) setSnapshot(doc);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Could not open this document. Check your connection and the complete link.");
      });
    return () => controller.abort();
  }, [fragment, retry]);
  function close() {
    history.replaceState(history.state, "", location.pathname + location.search);
    setFragment("");
  }
  function editCopy() {
    if (!snapshot || !content.current || warning) return;
    try {
      const draft = localCopy(snapshot, content.current);
      copy(draft);
      close();
    } catch {
      setCopyError("Could not create an editable copy. You can still select and copy the text.");
    }
  }
  if (!fragment) return null;
  return (
    <Panel title="Shared document" close={close}>
      <div className="shared-reader">
        {snapshot ? (
          <>
            <div className="reader-actions">
              <small>
                <LockKeyhole aria-hidden="true" /> Read-only
              </small>
              <button
                className="primary"
                onClick={editCopy}
                disabled={!!warning}
                title="Save a new draft in this browser"
              >
                <FilePenLine aria-hidden="true" /> Edit a copy
              </button>
            </div>
            {warning ? (
              <p role="alert">Resolve the local save warning before editing a copy.</p>
            ) : copyError ? (
              <p role="alert">{copyError}</p>
            ) : (
              <p>Edits stay in a new draft on this device. The shared document stays unchanged.</p>
            )}
            <h1>{snapshot.title || "Untitled"}</h1>
            <div ref={content}>{sharedBody(snapshot)}</div>
          </>
        ) : error ? (
          <>
            <p role="alert">{error}</p>
            <button
              className="wide"
              onClick={() => {
                setError("");
                setRetry((n) => n + 1);
              }}
            >
              Retry
            </button>
          </>
        ) : (
          <p role="status">Opening document…</p>
        )}
      </div>
    </Panel>
  );
}
