"use client";
import { useEffect, useRef, useState } from "react";

import dynamic from "next/dynamic";
import type { LexicalEditor } from "lexical";
import { Check, LoaderCircle } from "lucide-react";

import { useKeyboardSound } from "@/shared/hooks/use-keyboard-sound";
import { Toolbar } from "@/features/workspace/toolbar";
import { Panel } from "@/features/workspace/panel";
import { Assistant } from "@/features/workspace/assistant";
import { Settings } from "@/features/workspace/settings";
import { Rendered, Source } from "@/features/workspace/document";
import { Scenery } from "@/features/workspace/scenery";
import { useLibrary } from "@/features/workspace/hooks/use-library";
import { emptyDraft } from "@/features/workspace/library";
import { createPdf, filename } from "@/features/workspace/export";
import { Drafts } from "@/features/workspace/drafts";
import { PrintPage } from "@/features/workspace/print-page";

import { useWritingSpace } from "@/features/workspace/hooks/use-writing-space";
const MarkdownEditor = dynamic(
  () => import("@/features/blocks/markdown-editor").then((m) => m.MarkdownEditor),
  { ssr: false }
);
const RichEditor = dynamic(
  () => import("@/features/rich-text-editor/lexical-rich-text-editor").then((m) => m.RichEditor),
  { ssr: false }
);
export default function Home() {
  const {
    files,
    current,
    preferences: p,
    warning,
    open,
    edit,
    settings,
    discard,
    switchMode,
    saveCopy,
  } = useLibrary();
  const [panel, setPanel] = useState("");
  const [preview, setPreview] = useState(false);
  const [offline, setOffline] = useState(false);
  const [apiKey, setKey] = useState("");
  const [exporting, setExporting] = useState(false);

  const paper = useRef<HTMLDivElement>(null);
  const editor = useRef<LexicalEditor | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const { long, autoHidden, reveal } = useWritingSpace(body, current?.id);
  useKeyboardSound(!!p.sound && !panel, undefined, p.sound);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      Promise.all([
        navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready),
        document.fonts.load('18px "Bangla Serif"'),
        document.fonts.load('18px "Bangla Sans"'),
      ])
        .then(() => setOffline(true))
        .catch(() => setOffline(false));
    }
  }, []);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!warning && !panel) setPanel("My drafts");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [warning, panel]);

  if (!current) return <main className="loading" aria-busy="true" />;
  const draft = current;
  const words = draft.text.match(/\S+/gu)?.length ?? 0;
  const count = Array.from(draft.text).length;
  function close() {
    setPanel("");
  }
  function select(file: typeof draft) {
    open(file);
    setPreview(false);
    close();
  }
  function create() {
    select(emptyDraft(draft.mode));
  }
  async function pdf() {
    setExporting(true);
    try {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await createPdf(paper.current!, filename(draft));
    } catch {
      setPanel("PDF export failed");
    } finally {
      setExporting(false);
    }
  }
  return (
    <main
      className={
        "workspace " +
        (long ? "long-document " : "") +
        (p.bar === "hidden" ? "zen " : "") +
        (p.theme.endsWith("-dark") ? "dark" : "")
      }
      data-theme={p.theme}
      style={{ "--writing": p.font, "--size": p.size + "px" } as React.CSSProperties}
    >
      <Scenery scene={p.scene} />
      <div className="brand">
        <span />
        Prishtha
      </div>
      <Toolbar
        draft={draft}
        bar={autoHidden ? "hidden" : p.bar}
        resize={(bar) => {
          if (bar !== "hidden") reveal();
          if (!autoHidden || p.bar !== bar) settings({ bar });
        }}
        create={create}
        show={setPanel}
        editor={editor}
        switchMode={(mode) => {
          switchMode(mode);
          setPreview(false);
        }}
        preview={preview}
        toggle={() => setPreview(!preview)}
        pdf={pdf}
      />
      <div key={draft.id} className="scroll">
        <article
          onClick={(e) => {
            if (e.target === e.currentTarget)
              body.current?.querySelector<HTMLElement>(".writing")?.focus();
          }}
        >
          <header className="document-head">
            <input
              className="title"
              aria-label="Document title"
              placeholder="Untitled"
              value={draft.title}
              onChange={(e) => edit({ title: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing)
                  body.current?.querySelector<HTMLElement>(".writing")?.focus();
              }}
            />
            {!warning ? (
              <div className="stats">
                <span>
                  <Check />
                  Saved locally
                </span>
                <b />
                {words} {words === 1 ? "word" : "words"}
                <b />
                {count} {count === 1 ? "character" : "characters"}
              </div>
            ) : (
              <div className="warning" role="alert">
                {warning}
                <button onClick={saveCopy}>Save a copy</button>
              </div>
            )}
          </header>
          <div className={draft.text || draft.rich ? "body filled" : "body"} ref={body}>
            {draft.mode === "rich" ? (
              <RichEditor initial={draft.rich} editorRef={editor} change={edit} />
            ) : preview ? (
              <Rendered draft={draft} />
            ) : draft.mode === "markdown" ? (
              <MarkdownEditor initial={draft.text} change={(text) => edit({ text })} />
            ) : (
              <Source draft={draft} change={(text) => edit({ text })} />
            )}
          </div>
        </article>
      </div>
      <PrintPage draft={draft} body={body} exporting={exporting} paper={paper} />
      {exporting && (
        <div role="status" className="busy">
          <LoaderCircle />
          Creating PDF…
        </div>
      )}
      {panel && (
        <Panel title={panel} close={close}>
          {panel === "Writing settings" && (
            <Settings preferences={p} settings={settings} offline={offline} />
          )}
          {panel === "Gemini assistant" && (
            <Assistant draft={draft} apiKey={apiKey} setKey={setKey} copy={select} />
          )}
          {panel === "My drafts" && (
            <Drafts
              files={files}
              draft={draft}
              select={select}
              disabled={!!warning}
              discard={(file) => {
                discard(file);
                setPreview(false);
              }}
            />
          )}
          {panel === "PDF export failed" && (
            <p>Please try Print / Save as PDF from the export menu.</p>
          )}
        </Panel>
      )}
    </main>
  );
}
