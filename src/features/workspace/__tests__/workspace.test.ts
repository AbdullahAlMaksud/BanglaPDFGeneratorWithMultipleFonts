import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { emptyDraft, persist, readLibrary, removeDraft } from "@/features/workspace/library";
import { pageEnds, filename } from "@/features/workspace/export";
import { revise } from "@/features/workspace/gemini";

beforeEach(() => {
  const map = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    get length() {
      return map.size;
    },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => map.set(key, value),
    removeItem: (key: string) => map.delete(key),
  });
});
afterEach(() => vi.unstubAllGlobals());
describe("drafts", () => {
  it("starts in plain text without creating a saved draft", () => {
    const { current, files } = readLibrary(localStorage);
    expect(current.mode).toBe("simple");
    expect(files).toHaveLength(0);
  });
  it("restores a mode choice even before typing in that editor", () => {
    for (const mode of ["markdown", "rich", "simple"] as const) {
      const draft = emptyDraft(mode);
      persist(draft);
      expect(readLibrary(localStorage).current).toEqual(draft);
    }
  });
  it("retains each format and restores the most recently opened draft", () => {
    const a = emptyDraft("markdown"),
      b = emptyDraft("simple"),
      c = emptyDraft("rich");
    persist(a);
    persist(b);
    persist(c);
    persist({ ...a, text: "সকাল" }, a);
    expect(readLibrary(localStorage).current.text).toBe("সকাল");
    removeDraft(c);
    expect(readLibrary(localStorage).files).toHaveLength(2);
  });
  it("protects changes from another tab", () => {
    const doc = emptyDraft("simple");
    persist(doc);
    persist({ ...doc, text: "New" }, doc);
    expect(() => persist({ ...doc, text: "Stale" }, doc)).toThrow("another tab");
    expect(readLibrary(localStorage).current.text).toBe("New");
  });
  it("imports the old plain and Lexical files once and keeps originals", () => {
    const value = { title: "Old", description: "Body" };
    localStorage.setItem("simpleEditor", JSON.stringify(value));
    localStorage.setItem("simpleEditor_files", JSON.stringify([{ id: "1", content: value }]));
    localStorage.setItem("richEditor", JSON.stringify({ root: { children: [{ text: "বাংলা" }] } }));
    expect(
      readLibrary(localStorage)
        .files.map((f) => f.text)
        .sort()
    ).toEqual(["Body", "বাংলা"]);
    expect(readLibrary(localStorage).files).toHaveLength(2);
    expect(localStorage.getItem("simpleEditor")).toBe(JSON.stringify(value));
  });
});
describe("export", () => {
  it("breaks before a line and includes the last page", () => {
    expect(pageEnds(241, 100, [{ top: 86, bottom: 102 }])).toEqual([86, 186, 241]);
    expect(pageEnds(100, 100, [])).toEqual([100]);
  });
  it("keeps Bengali filenames", () => {
    expect(filename({ ...emptyDraft("rich"), title: "গল্প/এক" })).toEqual("গল্প-এক");
  });
});
describe("Gemini", () => {
  const signal = new AbortController().signal;
  function mock(text: string, finishReason = "STOP") {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ candidates: [{ finishReason, content: { parts: [{ text }] } }] })
        )
    );
  }
  it("preserves rich styles without sending markup or the title", async () => {
    const rich = JSON.stringify({
      root: { type: "root", children: [{ type: "text", format: 1, text: "ভূল" }] },
    });
    const doc = { ...emptyDraft("rich"), text: "ভূল", title: "private", rich };
    mock('["ভুল"]');
    const next = await revise(doc, "Fix spelling", "fake", signal);
    expect(next.text).toBe("ভুল");
    expect(next.rich).toContain('"format":1');
    expect(doc.text).toBe("ভূল");
    const [, options] = vi.mocked(fetch).mock.calls[0];
    expect(options?.body).not.toContain("private");
    expect(options?.body).not.toContain("fake");
  });
  it.each([
    ["[]", "STOP"],
    ["bad", "STOP"],
    ['["text"]', "MAX_TOKENS"],
  ])("rejects incomplete results %s", async (text, reason) => {
    mock(text, reason);
    await expect(
      revise({ ...emptyDraft("markdown"), text: "original" }, "Polish writing", "key", signal)
    ).rejects.toThrow("complete revision");
  });
  it("explains quota errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    await expect(
      revise({ ...emptyDraft("simple"), text: "original" }, "Fix spelling", "key", signal)
    ).rejects.toThrow("quota");
  });
});
