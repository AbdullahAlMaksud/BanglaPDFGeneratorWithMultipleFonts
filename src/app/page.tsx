"use client";
import { useEffect, useRef, useState } from "react";

import dynamic from "next/dynamic";
import type { EditorView } from "@codemirror/view";
import { SharePanel, SharedReader, useShareFragment } from "@/features/workspace/share-panel";
import { About, PrivacyPolicy } from "@/features/workspace/information";
import { SelectionMenu } from "@/features/workspace/selection-menu";
import type { Task } from "@/features/workspace/gemini";
import {
  captureSelection,
  applyRevision,
  type RevisionAction,
} from "@/features/workspace/editor-revision";
import type { SelectionScope, RevisionResult } from "@/features/workspace/revision";
import type { LexicalEditor } from "lexical";
import { Check, LoaderCircle } from "lucide-react";

import { useKeyboardSound } from "@/shared/hooks/use-keyboard-sound";
import { Toolbar } from "@/features/workspace/toolbar";
import { Panel } from "@/features/workspace/panel";
import { Assistant } from "@/features/workspace/assistant";
import { begin, durations, loadClock, saveClock } from "@/features/workspace/focus";
import { FocusTimer } from "@/features/workspace/focus-timer";
import { Settings } from "@/features/workspace/settings";
import { Rendered, Source } from "@/features/workspace/document";
import { Scenery } from "@/features/workspace/scenery";
import { useLibrary } from "@/features/workspace/hooks/use-library";
import { emptyDraft, isCurrentDraft } from "@/features/workspace/library";
import { createPdf, filename } from "@/features/workspace/export";
import { Drafts } from "@/features/workspace/drafts";
import { PrintPage } from "@/features/workspace/print-page";

import { Format } from "@/features/rich-text-editor/format";
import { MODES } from "@/features/workspace/constants/editor";
import type { MarkdownCommand } from "@/features/blocks/format-markdown";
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
  const [clock, setClock] = useState(loadClock);
  const plan = durations(p.minutes);
  useEffect(() => saveClock(clock), [clock]);
  const [apiKey, setKey] = useState("");
  const [exporting, setExporting] = useState(false);

  const paper = useRef<HTMLDivElement>(null);
  const editor = useRef<LexicalEditor | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const [initialTask, setInitialTask] = useState<Task>("Fix spelling");
  const [scope, setScope] = useState<SelectionScope>();
  const markdown = useRef<((command: MarkdownCommand) => void) | null>(null);
  const { fragment, exitReader } = useShareFragment();
  useKeyboardSound(!!p.sound && !panel && !fragment, undefined, p.sound);
  const ready = !!current;
  useEffect(() => {
    if (!ready) return;
    const black = p.theme === "amoled-dark";
    document.documentElement.toggleAttribute("data-amoled", black);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", black ? "#000000" : "#f9f9f4");
  }, [p.theme, ready]);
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
        if (!fragment && !warning && !panel && !document.querySelector("dialog[open]"))
          setPanel("My drafts");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [warning, panel, fragment]);

  if (!current) return <main className="loading" aria-busy="true" />;
  const draft = current;
  const words = draft.text.match(/\S+/gu)?.length ?? 0;
  const count = Array.from(draft.text).length;
  function editors() {
    return { body: body.current, markdown: view.current, rich: editor.current };
  }
  function show(name: string) {
    setScope(undefined);
    setInitialTask("Fix spelling");
    setPanel(name);
  }
  function showForSelection(task: Task, selected: SelectionScope) {
    setScope(selected);
    setInitialTask(task);
    setPanel("Gemini assistant");
  }
  function applyResult(result: RevisionResult, action: RevisionAction) {
    if (warning) throw Error("Resolve the local save warning first.");
    if (!isCurrentDraft(draft))
      throw Error("This draft changed in another tab. Save the suggestion as a new draft.");
    if (!applyRevision(draft, scope, result, editors(), edit, action))
      throw Error("The editor changed. Select the text and try again.");
    setPreview(false);
    close();
    if (action === "append")
      requestAnimationFrame(() => {
        const scroll = body.current?.closest(".scroll");
        if (scroll) scroll.scrollTop = scroll.scrollHeight;
      });
  }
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
  const theme = {
    className: "workspace " + (p.theme.endsWith("-dark") ? "dark" : ""),
    "data-theme": p.theme,
    style: { "--writing": p.font, "--size": p.size + "px" } as React.CSSProperties,
  };
  if (fragment)
    return (
      <main {...theme} aria-label="Reading mode">
        <SharedReader
          key={fragment}
          fragment={fragment}
          copy={select}
          warning={warning}
          close={exitReader}
        />
      </main>
    );
  return (
    <main {...theme} data-align-title={!!p.alignTitle} data-writing-width={p.writingWidth}>
      <Scenery scene={p.scene} />
      <header className="document-head">
        <span role="img" aria-label="Prishtha" className="brand" />
        <div className="document-info">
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
              <span className="characters">
                {count} {count === 1 ? "character" : "characters"}
              </span>
              <b />
              <span>
                {MODES[draft.mode]}
                {preview && " preview"}
              </span>
            </div>
          ) : (
            <div className="warning" role="alert">
              {warning}
              <button onClick={saveCopy}>Save a copy</button>
            </div>
          )}
        </div>
        <Toolbar
          draft={draft}
          create={create}
          show={show}
          editor={editor}
          switchMode={(mode) => {
            switchMode(mode);
            setPreview(false);
          }}
          preview={preview}
          toggle={() => setPreview(!preview)}
          pdf={pdf}
        />
      </header>
      {draft.mode !== "simple" && !preview && (
        <Format
          key={draft.mode}
          mode={draft.mode}
          editor={editor}
          markdown={markdown}
          collapsed={!!p.collapsed?.[draft.mode]}
          toggle={() =>
            settings({ collapsed: { ...p.collapsed, [draft.mode]: !p.collapsed?.[draft.mode] } })
          }
        />
      )}
      {preview && (
        <div className="preview-tools">
          <button onClick={() => setPreview(false)}>Edit source</button>
        </div>
      )}
      <div key={draft.id} className="scroll">
        <article
          onClick={(e) => {
            if (e.target === e.currentTarget)
              body.current?.querySelector<HTMLElement>(".writing")?.focus();
          }}
        >
          <div className={draft.text || draft.rich ? "body filled" : "body"} ref={body}>
            {draft.mode === "rich" ? (
              <RichEditor initial={draft.rich} editorRef={editor} change={edit} />
            ) : preview ? (
              <Rendered draft={draft} />
            ) : draft.mode === "markdown" ? (
              <MarkdownEditor
                viewRef={view}
                commandRef={markdown}
                initial={draft.text}
                change={(text) => edit({ text })}
              />
            ) : (
              <Source draft={draft} change={(text) => edit({ text })} />
            )}
          </div>
        </article>
      </div>
      {!panel && !exporting && (
        <SelectionMenu
          key={"selection-" + draft.id}
          body={body}
          capture={() => captureSelection(draft, editors())}
          choose={showForSelection}
        />
      )}
      {clock && <FocusTimer clock={clock} setClock={setClock} plan={plan} />}
      <PrintPage draft={draft} body={body} exporting={exporting} paper={paper} />
      {exporting && (
        <div role="status" className="busy">
          <LoaderCircle />
          Creating PDF…
        </div>
      )}
      {panel && (
        <Panel title={panel} close={close}>
          {panel === "Share document" && <SharePanel draft={draft} />}
          {panel === "About" && <About />}
          {panel === "Privacy policy" && <PrivacyPolicy />}
          {panel === "Writing settings" && (
            <Settings
              preferences={p}
              settings={settings}
              offline={offline}
              active={!!clock}
              toggleFocus={() => {
                if (clock) setClock(null);
                else {
                  setClock(begin(plan, Date.now()));
                  close();
                }
              }}
            />
          )}
          {panel === "Gemini assistant" && (
            <Assistant
              draft={draft}
              scope={scope}
              initialTask={initialTask}
              applyResult={applyResult}
              warning={warning}
              apiKey={apiKey}
              setKey={setKey}
              copy={select}
            />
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
