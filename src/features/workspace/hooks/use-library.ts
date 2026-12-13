import { useEffect, useRef, useState } from "react";
import {
  defaults,
  emptyDraft,
  lastOpened,
  persist,
  readLibrary,
  remember,
  removeDraft,
} from "@/features/workspace/library";
import type { IDraft, IPreferences, Mode } from "@/features/workspace/types/document";

export function useLibrary() {
  const [files, setFiles] = useState<IDraft[]>([]);
  const [current, setCurrent] = useState<IDraft | null>(null);
  const [preferences, setPreferences] = useState(defaults);
  const [warning, setWarning] = useState("");
  const lastSaved = useRef<IDraft | undefined>(undefined);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const library = readLibrary(localStorage);
        setFiles(library.files);
        setCurrent(library.current);
        lastSaved.current = library.files.length ? library.current : undefined;
        setPreferences(library.preferences);
      } catch {
        setCurrent(emptyDraft("markdown"));
        setWarning("Could not load local files. Download a backup before leaving.");
      }
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const protect = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    if (warning) window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [warning]);

  function save(next: IDraft, previous = lastSaved.current) {
    setCurrent(next);
    try {
      persist(next, previous?.id === next.id ? previous : undefined);
      lastSaved.current = next;
      setFiles((list) => [next, ...list.filter((item) => item.id !== next.id)]);
      setWarning("");
    } catch (error) {
      setWarning(
        error instanceof Error && error.message.startsWith("This file")
          ? error.message
          : "Local save failed. Download your work before leaving."
      );
    }
  }
  function edit(change: Partial<IDraft>) {
    if (current) save({ ...current, ...change, updated: Date.now() });
  }
  function open(file: IDraft) {
    if (warning) return;
    try {
      const latest = readLibrary(localStorage);
      setFiles(latest.files);
      const found = latest.files.find((item) => item.id === file.id);
      if (found) save(found, found);
      else if (!files.some((item) => item.id === file.id)) save(file);
    } catch {
      setWarning("Could not open your library. Download your work before leaving.");
    }
  }
  function switchMode(mode: Mode) {
    if (!current || mode === current.mode || warning) return;
    const id = lastOpened(mode);
    const recent = files.find((item) => item.id === id) ?? files.find((item) => item.mode === mode);
    open(recent ?? emptyDraft(mode));
  }
  function discard(file: IDraft) {
    if (warning || !current) return;
    try {
      removeDraft(file);
      const remaining = files.filter((f) => f.id !== file.id);
      setFiles(remaining);
      if (file.id === current.id) open(remaining[0] ?? emptyDraft(current.mode));
    } catch {
      setWarning("Unable to delete this file. Download a backup before leaving.");
    }
  }
  function settings(change: Partial<IPreferences>) {
    const next = { ...preferences, ...change };
    setPreferences(next);
    try {
      remember(next);
    } catch {
      /* Preferences still work for this session. */
    }
  }
  return {
    files,
    current,
    warning,
    preferences,
    edit,
    open,
    switchMode,
    discard,
    settings,
    saveCopy: () => current && save({ ...current, id: crypto.randomUUID(), updated: Date.now() }),
  };
}
