import { describe, expect, it, vi, afterEach } from "vitest";
import { appendedText } from "../editor-revision";
import { prepareRevision } from "../revision";
import { emptyDraft } from "../library";
import { generateRevision } from "../gemini";

afterEach(() => vi.unstubAllGlobals());
describe("Selection-only Gemini edits", () => {
  it.each(["", "\n", "\n\n"])(
    "appends selected output at the document end with existing line breaks %j",
    (ending) => {
      const draft = { ...emptyDraft("markdown"), text: "Hello. **Keep this**" + ending };
      const plan = prepareRevision(draft, { kind: "source", from: 0, to: 5 });
      const result = plan.finish(["হ্যালো"]);
      expect(draft.text + appendedText(draft.text, result.suggestion)).toBe(
        "Hello. **Keep this**\n\nহ্যালো"
      );
      expect(result.draft.text).toBe("হ্যালো. **Keep this**" + ending);
    }
  );
  it.each(["simple", "markdown"] as const)(
    "sends only the selected occurrence in %s",
    async (mode) => {
      const draft = { ...emptyDraft(mode), text: "গোপন Hello | Hello শেষ", title: "Private" };
      const from = draft.text.lastIndexOf("Hello");
      const plan = prepareRevision(draft, { kind: "source", from, to: from + 5 });
      const call = vi.fn().mockResolvedValue(Response.json({ output: ["হ্যালো"] }));
      vi.stubGlobal("fetch", call);
      const result = await generateRevision(
        plan,
        "English → বাংলা",
        "",
        new AbortController().signal,
        ""
      );
      expect(JSON.parse(call.mock.calls[0][1].body)).toEqual({
        input: ["Hello"],
        task: "English → বাংলা",
      });
      expect(result.suggestion).toBe("হ্যালো");
      expect(result.draft.text).toBe("গোপন Hello | হ্যালো শেষ");
      expect(result.draft.id).toBe(draft.id);
      expect(draft.text).toBe("গোপন Hello | Hello শেষ");
    }
  );
  it("preserves Markdown outside repeated and multiline spans, including edge whitespace", () => {
    const draft = { ...emptyDraft("markdown"), text: "# A\n\n**Hello**\nworld\n\n# B" };
    const plan = prepareRevision(draft, { kind: "source", from: 3, to: draft.text.indexOf("# B") });
    expect(plan.finish(["**হ্যালো**\nবিশ্ব"]).draft.text).toBe("# A\n\n**হ্যালো**\nবিশ্ব\n\n# B");
  });
  const rich = {
    ...emptyDraft("rich"),
    rich: JSON.stringify({
      root: {
        type: "root",
        children: [
          {
            type: "paragraph",
            children: [
              { type: "text", format: 1, text: "keep blue" },
              {
                type: "link",
                url: "https://example.org",
                children: [{ type: "text", text: " sky private" }],
              },
            ],
          },
          {
            type: "paragraph",
            children: [
              { type: "text", format: 16, text: "const x=2" },
              { type: "text", text: "private" },
            ],
          },
        ],
      },
    }),
  };
  it("applies a partial multi-node edit without changing links, style, code or other paragraphs", () => {
    const plan = prepareRevision(rich, {
      kind: "rich",
      spans: { "/0/0": { from: 5, to: 9 }, "/0/1/0": { from: 0, to: 4 } },
    });
    expect(plan.input).toEqual(["blue", " sky"]);
    expect(plan.original).toBe("blue sky");
    const result = plan.finish(["নীল", "আকাশ"]);
    expect(result.suggestion).toBe("নীল আকাশ");
    expect(result.draft.rich).toBe(rich.rich.replace("blue", "নীল").replace("sky", "আকাশ"));
    expect(() => plan.finish(["a"])).toThrow("Incomplete");
  });
  it("reassembles long drafts in order and rejects incomplete requests", async () => {
    const text = "Early morning. ".repeat(600) + "\n\nশেষ";
    const plan = prepareRevision({ ...emptyDraft("simple"), text });
    const request = vi.fn(async (_url: string, options: RequestInit) => {
      const { input } = JSON.parse(String(options.body));
      return Response.json({
        output: input.map((v: string) => v.trim().replaceAll("Early", "Quiet")),
      });
    });
    vi.stubGlobal("fetch", request);
    const signal = new AbortController().signal;
    const next = await generateRevision(plan, "Polish writing", "", signal, "");
    expect(request).toHaveBeenCalledTimes(2);
    expect(next.draft.text).toBe(text.replaceAll("Early", "Quiet"));
    request
      .mockResolvedValueOnce(Response.json({ output: ["First"] }))
      .mockResolvedValueOnce(Response.json({ output: [] }));
    await expect(generateRevision(plan, "Polish writing", "", signal, "")).rejects.toThrow(
      "Incomplete"
    );
    expect(plan.original).toBe(text);
  });
  it("never expands an invalid, blank or code-only selection to the entire draft", () => {
    expect(
      prepareRevision(rich, { kind: "rich", spans: { "/1/0": { from: 0, to: 5 } } }).input
    ).toEqual([]);
    const doc = { ...emptyDraft("simple"), text: "x  private" };
    expect(prepareRevision(doc, { kind: "source", from: 1, to: 3 }).input).toEqual([]);
    expect(
      prepareRevision(doc, { kind: "unavailable", message: "Invalid selection" }).input
    ).toEqual([]);
    expect(prepareRevision(doc).input).toEqual([doc.text]);
  });
});
