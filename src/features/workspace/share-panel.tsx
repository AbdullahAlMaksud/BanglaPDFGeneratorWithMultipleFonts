import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy, FilePenLine, Link2, LockKeyhole, Share2 } from "lucide-react";
import {
  compactFragment,
  createShare,
  readShare,
  splitLink,
  unlockPath,
  type SharedDocument,
} from "./sharing";
import { localCopy } from "./local-copy";
import type { IDraft } from "./types/document";
import { Rendered } from "./document";

export function SharePanel({ draft }: { draft: SharedDocument }) {
  const [configured, setConfigured] = useState<boolean>();
  const [portable, setPortable] = useState(false);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [split, setSplit] = useState<Awaited<ReturnType<typeof splitLink>>>();
  const [separate, setSeparate] = useState(true);
  const [copied, setCopied] = useState("");
  const short = separate ? split : undefined;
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
      const full = await createShare(draft, linkOnly);
      if (!linkOnly) setSplit(await splitLink(full));
      setLink(full);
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
  async function copy(value: string, target: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(target);
      setMessage("");
    } catch {
      setMessage("Select the field and copy it manually.");
    }
  }
  return (
    <div className="share-panel">
      <strong className="share-title">{draft.title || "Untitled"}</strong>
      {draft.mode === "rich" && (
        <p>The reader displays formatted text. Interactive embeds appear as labels.</p>
      )}
      <p>
        <LockKeyhole size={16} /> Later edits stay private. Anyone with the link and its key can
        read and forward the snapshot.
      </p>
      {configured === undefined ? (
        <p role="status">Checking GitHub sharing…</p>
      ) : (
        <>
          {(!link || portable) && (
            <p>
              {configured && !portable
                ? "Your browser encrypts a copy of the title and document before uploading it to the public shared-documents branch on GitHub. Choose a short URL with a separate access key or a one-click link after upload. Snapshots cannot be revoked here."
                : "A link-only copy carries the encrypted document in the URL. Creating this link works without uploading it to GitHub."}
            </p>
          )}
          {link ? (
            <>
              {split && (
                <div className="choices" role="group" aria-label="Link type">
                  <button
                    aria-pressed={separate}
                    onClick={() => {
                      setSeparate(true);
                      setCopied("");
                    }}
                  >
                    Short URL
                  </button>
                  <button
                    aria-pressed={!separate}
                    onClick={() => {
                      setSeparate(false);
                      setCopied("");
                    }}
                  >
                    One-click link
                  </button>
                </div>
              )}
              {split && (
                <p>
                  {short
                    ? "Send the URL and access key separately. Keep both before closing."
                    : "Anyone with this link can open the document. The part after # holds the key."}
                </p>
              )}
              <label>
                Read-only link
                <input
                  className="wide"
                  readOnly
                  value={short?.url ?? link}
                  onFocus={(e) => e.currentTarget.select()}
                />
              </label>
              <button className="primary" onClick={() => copy(short?.url ?? link, "link")}>
                {copied === "link" ? <Check /> : <Copy />}
                {copied === "link" ? "Link copied" : "Copy link"}
              </button>
              {short && (
                <>
                  <label>
                    Access key
                    <input
                      readOnly
                      type="password"
                      autoComplete="off"
                      value={short.accessKey}
                      onFocus={(e) => e.currentTarget.select()}
                    />
                  </label>
                  <button className="wide" onClick={() => copy(short.accessKey, "key")}>
                    {copied === "key" ? <Check /> : <Copy />}
                    {copied === "key" ? "Key copied" : "Copy access key"}
                  </button>
                </>
              )}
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
export function useShareFragment() {
  const [fragment, setFragment] = useState("");
  useEffect(() => {
    function sync() {
      if (/^\/[A-Za-z0-9_-]{6}$/.test(location.pathname)) {
        setFragment(location.pathname);
        return;
      }
      const hash = location.hash;
      setFragment(
        hash.startsWith("#read=") ? hash.slice(6) : hash.startsWith("#r") ? hash.slice(1) : ""
      );
    }
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  function exitReader() {
    history.replaceState(history.state, "", "/");
    setFragment("");
  }
  return { fragment, exitReader };
}

interface ReaderProps {
  fragment: string;
  copy: (file: IDraft) => void;
  warning: string;
  close: () => void;
}

export function SharedReader({ fragment, copy, warning, close }: ReaderProps) {
  const content = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const [copyError, setCopyError] = useState("");
  const [copied, setCopied] = useState(false);
  const [snapshot, setSnapshot] = useState<SharedDocument>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const lockedPath = fragment.startsWith("/");
  const [unlocked, setUnlocked] = useState("");
  const [keyError, setKeyError] = useState("");
  const linkLabel = lockedPath || fragment.startsWith("~") ? "Copy link" : "Copy short link";
  const target = lockedPath ? unlocked : fragment;
  useEffect(() => {
    if (!target) return;
    const controller = new AbortController();
    readShare(target, controller.signal)
      .then((doc) => {
        if (!controller.signal.aborted) setSnapshot(doc);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Could not open this document. Check your connection and the complete link.");
      });
    return () => controller.abort();
  }, [target, retry]);
  async function copyLink() {
    try {
      const short = compactFragment(fragment);
      const url = lockedPath
        ? location.origin + fragment
        : short.startsWith("~")
          ? location.href
          : location.origin + "/#" + short;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setCopyError("");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopyError("Copy the full address from your browser to share this document.");
    }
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
  return (
    <>
      <nav className="reader-bar" aria-label="Reading tools">
        <button
          className="reader-home"
          onClick={close}
          aria-label="Back to editor"
          title="Back to editor"
        >
          <span className="brand" aria-hidden="true" />
          <span>Prishtha</span>
        </button>
        <span className="reader-lock">
          <LockKeyhole aria-hidden="true" />
          Read-only
        </span>
        {snapshot && (
          <>
            <button
              className="reader-link"
              onClick={copyLink}
              title={copied ? "Copied" : linkLabel}
              aria-label={copied ? "Copied" : linkLabel}
            >
              {copied ? <Check /> : <Link2 />}
            </button>
            <button
              className="reader-edit"
              onClick={editCopy}
              disabled={!!warning}
              title="Save a new draft in this browser"
            >
              <FilePenLine aria-hidden="true" />
              Edit a copy
            </button>
          </>
        )}
        <div className="reader-progress" ref={progress} aria-hidden="true" />
      </nav>
      <div
        className="shared-reader scroll"
        tabIndex={0}
        role="region"
        aria-label="Shared document"
        onScroll={(e) => {
          const el = e.currentTarget;
          if (progress.current)
            progress.current.style.transform =
              "scaleX(" +
              Math.min(
                1,
                Math.max(0, el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight))
              ) +
              ")";
        }}
      >
        {snapshot ? (
          <article>
            {warning && <p role="alert">Resolve the local save warning before editing a copy.</p>}
            {copyError && <p role="alert">{copyError}</p>}
            <h1>{snapshot.title || "Untitled"}</h1>
            <div ref={content}>{sharedBody(snapshot)}</div>
          </article>
        ) : !target ? (
          <form
            className="reader-message unlock-share"
            onSubmit={async (e) => {
              e.preventDefault();
              const input = e.currentTarget.querySelector("input")!;
              try {
                const value = await unlockPath(fragment, input.value);
                input.value = "";
                setUnlocked(value);
              } catch {
                setKeyError(
                  "This key does not match the link. Check the full access key and try again."
                );
              }
            }}
          >
            <LockKeyhole size={24} aria-hidden="true" />
            <h1>Open shared document</h1>
            <p>Enter the access key from the sender. It stays in your browser.</p>
            <label>
              Access key
              <input type="password" autoComplete="off" required maxLength={90} className="wide" />
            </label>
            {keyError && <p role="alert">{keyError}</p>}
            <button type="submit">Open document</button>
          </form>
        ) : error ? (
          <div className="reader-message">
            <p role="alert">{error}</p>
            <button
              onClick={() => {
                setError("");
                setRetry((n) => n + 1);
              }}
            >
              Retry
            </button>
          </div>
        ) : (
          <p className="reader-message" role="status">
            Opening document…
          </p>
        )}
      </div>
    </>
  );
}
