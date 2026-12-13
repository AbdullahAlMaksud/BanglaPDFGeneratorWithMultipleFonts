import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/gemini/route";
import { revise, styleLimit } from "@/features/workspace/gemini";
import { emptyDraft } from "@/features/workspace/library";

const signal = new AbortController().signal;
const task = "English → বাংলা";
const style = "সহজ ভাষায় লিখুন।";
const draft = { ...emptyDraft("markdown"), text: "## Morning", title: "Private title" };
function post(body: unknown) {
  return POST(
    new Request("https://sample.test/api/gemini", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}
function reply(strings: string[]) {
  return Response.json({
    candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(strings) }] } }],
  });
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("Translation and style prompts", () => {
  it("passes the style to the default service and separates it from system instructions", async () => {
    vi.stubEnv("GEMINI_API_KEY", "server-key");
    const mock = vi.fn(async (url: string, options: RequestInit): Promise<Response> => {
      const payload = JSON.parse(String(options.body));
      if (url === "/api/gemini") {
        expect(payload).toEqual({ input: [draft.text], task, style });
        return post(payload);
      }
      expect(new Headers(options.headers).get("x-goog-api-key")).toBe("server-key");
      expect(payload.systemInstruction.parts[0].text).toContain("Translate English");
      expect(payload.systemInstruction.parts[0].text).not.toContain(style);
      expect(JSON.parse(payload.contents[0].parts[0].text)).toEqual({ input: [draft.text], style });
      expect(JSON.stringify(payload)).not.toContain(draft.title);
      return reply(["## সকাল"]);
    });
    vi.stubGlobal("fetch", mock);
    const result = await revise(draft, task, "", signal, style);
    expect(result.text).toBe("## সকাল");
    expect(draft.text).toBe("## Morning");
    expect(mock).toHaveBeenCalledTimes(2);
  });
  it("translates Bengali rich text directly while preserving styling and code", async () => {
    const source = {
      ...emptyDraft("rich"),
      text: "সকাল",
      rich: JSON.stringify({
        root: {
          type: "root",
          children: [
            { type: "text", text: " সকাল ", format: 1 },
            { type: "code", children: [{ type: "text", text: "unchanged" }] },
          ],
        },
      }),
    };
    const mock = vi.fn().mockResolvedValue(reply(["Morning"]));
    vi.stubGlobal("fetch", mock);
    const result = await revise(source, "বাংলা → English", "personal", signal, "Be concise");
    const payload = JSON.parse(mock.mock.calls[0][1].body);
    expect(payload.systemInstruction.parts[0].text).toContain("Translate Bengali");
    expect(JSON.parse(payload.contents[0].parts[0].text)).toEqual({
      style: "Be concise",
      input: [" সকাল "],
    });
    expect(JSON.parse(result.rich!).root.children[0]).toEqual({
      type: "text",
      text: " Morning ",
      format: 1,
    });
    expect(result.rich).toContain("unchanged");
    expect(source.rich).toContain("সকাল");
  });
  it("rejects malformed styles before contacting Gemini", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    for (const style of [false, {}, "x".repeat(styleLimit + 1)]) {
      expect((await post({ input: ["test"], task, style })).status).toBe(400);
    }
    expect(mock).not.toHaveBeenCalled();
  });
  it("applies style only to polishing when moving between editing tasks", async () => {
    const mock = vi.fn().mockImplementation(() => Promise.resolve(reply(["Morning"])));
    vi.stubGlobal("fetch", mock);
    await revise(draft, "Polish writing", "key", signal, style);
    await revise(draft, "Fix spelling", "key", signal, style);
    expect(mock.mock.calls[0][1].body).toContain(style);
    expect(mock.mock.calls[1][1].body).not.toContain(style);
  });
});
