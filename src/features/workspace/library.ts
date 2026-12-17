import { FONTS, SCENES, WRITING_WIDTHS } from "@/features/workspace/constants/editor";
import type { IDraft, IPreferences, Mode } from "@/features/workspace/types/document";

const PREFIX = "prishtha:file:";
const LAST = "prishtha:last:";
const CURRENT = "prishtha:current";
const SETTINGS = "prishtha:settings";
const MIGRATED = "prishtha:imported";

export const defaults: IPreferences = {
  theme: "default-light",
  sound: "",
  scene: "lake",
  font: FONTS.Serif,
  size: 20,
  writingWidth: "default",
  collapsed: {},
};
export function emptyDraft(mode: Mode = "simple"): IDraft {
  return { id: crypto.randomUUID(), mode, title: "", text: "", updated: Date.now() };
}

interface ILegacyNode {
  text?: string;
  children?: ILegacyNode[];
  type?: string;
}
function plain(node: ILegacyNode): string {
  if (node.type === "linebreak") return "\n";
  return node.text ?? node.children?.map(plain).join(node.type === "root" ? "\n\n" : "") ?? "";
}

// Import the last release's files without modifying its storage keys.
function migrate(storage: Storage) {
  const seen = new Set<string>();
  for (const mode of ["simple", "rich"] as const) {
    const key = mode + "Editor";
    const files = JSON.parse(storage.getItem(key + "_files") ?? "[]");
    const session = storage.getItem(key);
    if (session) files.push({ id: "session", content: JSON.parse(session) });
    for (const file of files) {
      const value = typeof file.content === "string" ? JSON.parse(file.content) : file.content;
      if (!value || (mode === "rich" && !value.root)) continue;
      const signature = JSON.stringify(value);
      const title = value.title || file.name || "";
      const text = mode === "simple" ? value.description || "" : plain(value.root);
      if (file.id === "session" && (seen.has(signature) || (!text && !title && !value.root)))
        continue;
      seen.add(signature);
      const id = mode + "-" + file.id;
      const draft = {
        id,
        mode,
        text,
        title,
        updated: file.updatedAt || Date.now(),
        rich: mode === "rich" ? signature : undefined,
      };
      if (!storage.getItem(PREFIX + id)) storage.setItem(PREFIX + id, JSON.stringify(draft));
    }
  }
  storage.setItem(MIGRATED, "1");
}
export function readLibrary(storage: Storage) {
  if (!storage.getItem(MIGRATED)) migrate(storage);
  const files: IDraft[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(PREFIX)) continue;
    files.push(JSON.parse(storage.getItem(key)!));
  }
  files.sort((a, b) => b.updated - a.updated);
  const current =
    files.find((f) => f.id === storage.getItem(CURRENT)) ?? files[0] ?? emptyDraft();
  const { scenery, scene, ...stored } = JSON.parse(storage.getItem(SETTINGS) ?? "{}");
  const preferences: IPreferences = {
    ...defaults,
    theme: storage.getItem("selectedThemeId") || defaults.theme,
    sound:
      storage.getItem("keyboardSoundEnabled") === "true"
        ? storage.getItem("keyboardSoundType") || "default"
        : "",
    ...stored,
    writingWidth: Object.hasOwn(WRITING_WIDTHS, stored.writingWidth)
      ? stored.writingWidth
      : defaults.writingWidth,
    scene: Object.hasOwn(SCENES, scene) ? scene : scenery === false ? "none" : "lake",
  };
  return { files, current, preferences };
}
export function persist(draft: IDraft, previous?: IDraft) {
  const saved = localStorage.getItem(PREFIX + draft.id);
  if (previous && saved !== JSON.stringify(previous)) {
    throw new Error("This file changed in another tab. Download your work or save a copy.");
  }
  localStorage.setItem(PREFIX + draft.id, JSON.stringify(draft));
  localStorage.setItem(CURRENT, draft.id);
  localStorage.setItem(LAST + draft.mode, draft.id);
}
export const lastOpened = (mode: Mode) => localStorage.getItem(LAST + mode);
export function isCurrentDraft(file: IDraft) {
  return localStorage.getItem(PREFIX + file.id) === JSON.stringify(file);
}
export function removeDraft(file: IDraft) {
  if (!isCurrentDraft(file)) throw Error("File changed");
  localStorage.removeItem(PREFIX + file.id);
}
export const remember = (prefs: IPreferences) =>
  localStorage.setItem(SETTINGS, JSON.stringify(prefs));
