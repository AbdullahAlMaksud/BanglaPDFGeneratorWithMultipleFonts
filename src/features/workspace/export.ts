import type { IDraft } from "@/features/workspace/types/document";
import type { LexicalEditor } from "lexical";
import { $generateHtmlFromNodes } from "@lexical/html";

export function filename(draft: IDraft) {
  return (
    draft.title
      .trim()
      .replace(/[<>:"/\\|?*]/g, "-")
      .slice(0, 100) || "Untitled"
  );
}
export function download(draft: IDraft, editor: LexicalEditor | null) {
  const { title, text, mode } = draft;
  const link = document.createElement("a");
  const ext = mode === "markdown" ? "md" : mode === "simple" ? "txt" : "html";
  link.download = filename(draft) + "." + ext;
  const heading = document.createElement("h1");
  heading.textContent = title;
  const body =
    mode === "rich" && editor
      ? '<!DOCTYPE html><meta charset="utf-8">' +
        heading.outerHTML +
        editor.getEditorState().read(() => $generateHtmlFromNodes(editor))
      : [mode === "markdown" && title ? "# " + title : "", text].filter(Boolean).join("\n\n");
  link.href = URL.createObjectURL(
    new Blob([body], { type: ext === "html" ? "text/html" : "text/plain" })
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

// Move page boundaries up to avoid slicing a line of text in a long paragraph.
export function pageEnds(height: number, limit: number, lines: { top: number; bottom: number }[]) {
  const ends: number[] = [];
  let start = 0;
  while (start + limit < height) {
    const target = start + limit;
    let end = target;
    for (const line of lines) {
      if (line.top < end && line.bottom > end && line.top > start + limit / 2)
        end = Math.floor(line.top);
    }
    ends.push(end);
    start = end;
  }
  return [...ends, height];
}

// html2canvas renders in an about:blank iframe without service-worker control.
// Give that frame blob URLs for the same fonts the offline page is using.
export async function createPdf(source: HTMLElement, name: string) {
  const fonts = document.createElement("style");
  const urls: string[] = [];
  try {
    if (/\p{Script=Bengali}/u.test(source.textContent || "")) {
      for (const family of ["Serif", "Sans"]) {
        const response = await fetch("/fonts/Noto" + family + "Bengali-Regular.ttf");
        if (!response.ok) throw Error("Bengali font unavailable");
        const url = URL.createObjectURL(await response.blob());
        urls.push(url);
        fonts.textContent +=
          '@font-face{font-family:"Bangla ' + family + '";src:url("' + url + '")}';
      }
      document.head.append(fonts);
    }
    await renderPdf(source, name);
  } finally {
    fonts.remove();
    urls.forEach((url) => URL.revokeObjectURL(url));
  }
}

async function renderPdf(source: HTMLElement, name: string) {
  const [{ jsPDF }, { default: render }] = await Promise.all([
    import("jspdf"),
    import("html2canvas-pro"),
  ]);
  await document.fonts.ready;
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const { width, height, top } = source.getBoundingClientRect();
  const lines = [];
  const walker = document.createTreeWalker(source, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);
    for (const rect of Array.from(range.getClientRects())) {
      lines.push({ top: rect.top - top, bottom: rect.bottom - top });
    }
  }
  const ends = pageEnds(Math.ceil(height), Math.floor((width * 261) / 174), lines);
  let start = 0;
  for (const end of ends) {
    if (start) pdf.addPage();
    const canvas = await render(source, {
      backgroundColor: "#ffffff",
      scale: 2,
      y: start,
      height: end - start,
      width,
      logging: false,
      ignoreElements: (element) =>
        element.classList.contains("scroll") || element.classList.contains("landscape"),
      removeContainer: true,
    });
    pdf.addImage(canvas, "PNG", 18, 18, 174, ((end - start) * 174) / width, undefined, "FAST");
    start = end;
  }
  pdf.save(name + ".pdf");
}
