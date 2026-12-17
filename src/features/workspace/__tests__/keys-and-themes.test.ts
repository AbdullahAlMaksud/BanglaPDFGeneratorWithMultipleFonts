import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/gemini/route";
import { revise } from "@/features/workspace/gemini";
import { emptyDraft, readLibrary, remember } from "@/features/workspace/library";
import { THEMES, themeChange } from "@/features/workspace/constants/editor";

const task = "Fix spelling";
const sample = { ...emptyDraft("markdown"), title: "private", text: "ভূল" };
const payload = { input: [sample.text], task };
const signal = new AbortController().signal;
function post(body: unknown, origin = "https://example.test") {
  return POST(
    new Request("https://example.test/api/gemini", {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}
function google() {
  return Response.json({
    candidates: [{ finishReason: "STOP", content: { parts: [{ text: '["ভুল"]' }] } }],
  });
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
describe("Gemini key selection", () => {
  it("uses a trimmed personal key directly, even with a default configured", async () => {
    vi.stubEnv("GEMINI_API_KEY", "default-secret");
    const call = vi.fn().mockResolvedValue(google());
    vi.stubGlobal("fetch", call);
    const result = await revise(sample, task, "  personal-secret  ", signal);
    expect(result.text).toBe("ভুল");
    expect(call).toHaveBeenCalledTimes(1);
    const [url, options] = call.mock.calls[0];
    expect(url).toMatch(/^https:\/\/generativelanguage.googleapis.com\//);
    expect(options.headers["x-goog-api-key"]).toBe("personal-secret");
    expect(JSON.stringify(call.mock.calls)).not.toContain("default-secret");
  });
  it("never charges the default after a personal key fails", async () => {
    vi.stubEnv("GEMINI_API_KEY", "default-secret");
    const call = vi.fn().mockResolvedValue(new Response(null, { status: 403 }));
    vi.stubGlobal("fetch", call);
    await expect(revise(sample, task, "wrong", signal)).rejects.toThrow("Check your API key");
    expect(call).toHaveBeenCalledTimes(1);
  });
  it.each(["", "   "])(
    "routes an empty key through the server without exposing the default (%s)",
    async (key) => {
      vi.stubEnv("GEMINI_API_KEY", "server-secret");
      const fetchMock = vi.fn(async (url: string, options: RequestInit): Promise<Response> => {
        if (url === "/api/gemini") {
          expect(JSON.parse(String(options.body))).toEqual(payload);
          const response = await post(JSON.parse(String(options.body)));
          expect(response.headers.get("cache-control")).toContain("no-store");
          expect(await response.clone().text()).not.toContain("server-secret");
          return response;
        }
        expect(new Headers(options.headers).get("x-goog-api-key")).toBe("server-secret");
        return google();
      });
      vi.stubGlobal("fetch", fetchMock);
      expect((await revise(sample, task, key, signal)).text).toBe("ভুল");
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[0][0]).toBe("/api/gemini");
    }
  );
  it("accepts the site origin when Next uses an internal hostname", async () => {
    vi.stubEnv("GEMINI_API_KEY", undefined);
    const response = await POST(
      new Request("http://localhost:3221/api/gemini", {
        method: "POST",
        headers: {
          host: "example.test",
          origin: "https://example.test",
          "x-forwarded-proto": "https",
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
      })
    );
    expect(response.status).toBe(503);
  });
  it("returns an actionable error when no default exists", async () => {
    vi.stubEnv("GEMINI_API_KEY", undefined);
    const call = vi.fn();
    vi.stubGlobal("fetch", call);
    const result = await post(payload);
    expect(result.status).toBe(503);
    expect(await result.text()).toContain("own API key");
    expect(call).not.toHaveBeenCalled();
  });
  it("rejects cross-origin, invalid and oversized default requests before calling Google", async () => {
    vi.stubEnv("GEMINI_API_KEY", "server-secret");
    const call = vi.fn();
    vi.stubGlobal("fetch", call);
    expect((await post(payload, "https://external.test")).status).toBe(403);
    expect((await post({ ...payload, task: "other" })).status).toBe(400);
    expect((await post({ ...payload, input: ["a".repeat(30001)] })).status).toBe(413);
    expect(call).not.toHaveBeenCalled();
  });
  it("keeps internal provider failures private", async () => {
    vi.stubEnv("GEMINI_API_KEY", "server-secret");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Error("server-secret")));
    const response = await post(payload);
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("server-secret");
  });
});
describe("Appearance settings", () => {
  it("lists AMOLED and clears scenery when switching to pure black", () => {
    expect(THEMES["amoled-dark"]).toBe("AMOLED");
    expect({ scene: "lake", ...themeChange("amoled-dark") }).toEqual({
      theme: "amoled-dark",
      scene: "none",
    });
    expect({ scene: "lake", ...themeChange("default-dark") }).toEqual({
      theme: "default-dark",
      scene: "lake",
    });
  });
  function mockPreferences(settings: Record<string, unknown>) {
    let saved = JSON.stringify(settings);
    vi.stubGlobal("localStorage", {
      length: 0,
      getItem: (key: string) => (key === "prishtha:settings" ? saved : null),
      setItem: (key: string, value: string) => {
        if (key === "prishtha:settings") saved = value;
      },
    });
  }
  it.each(["narrow", "default", "wide"] as const)(
    "remembers the %s writing width with title alignment",
    (writingWidth) => {
      mockPreferences({ writingWidth: "obsolete" });
      const { preferences } = readLibrary(localStorage);
      expect(preferences.writingWidth).toBe("default");
      remember({ ...preferences, writingWidth, alignTitle: true });
      expect(readLibrary(localStorage).preferences).toMatchObject({
        writingWidth,
        alignTitle: true,
      });
    }
  );
  it.each(["jungle", "fireflies", "sky"] as const)(
    "restores the %s background after reload",
    (scene) => {
      mockPreferences({ theme: "sky-light" });
      remember({ ...readLibrary(localStorage).preferences, scene });
      expect(readLibrary(localStorage).preferences).toMatchObject({ theme: "sky-light", scene });
    }
  );
  it("migrates the old landscape toggle and remembers each independent choice", () => {
    mockPreferences({ scenery: false, theme: "nord-dark" });
    const { preferences } = readLibrary(localStorage);
    expect(preferences.writingWidth).toBe("default");
    expect(preferences.scene).toBe("none");
    expect(preferences.theme).toBe("nord-dark");
    remember({ ...preferences, scene: "coast" });
    expect(readLibrary(localStorage).preferences).toMatchObject({
      scene: "coast",
      theme: "nord-dark",
    });
    remember({ ...preferences, theme: "white-light", scene: "none" });
    expect(readLibrary(localStorage).preferences).toMatchObject({
      theme: "white-light",
      scene: "none",
    });
  });
});
