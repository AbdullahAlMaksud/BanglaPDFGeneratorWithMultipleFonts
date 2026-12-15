import { afterEach, describe, expect, it, vi } from "vitest";
import { POST, GET } from "@/app/api/share/route";
import { seal, readShare, createShare, branch, repo, maxBytes } from "../sharing";
const source = {
  mode: "markdown",
  title: "ব্যক্তিগত খাতা",
  text: "## নদীর ধারে\n\nA private passage",
} as const;
const origin = "https://example.test";
const signal = new AbortController().signal;
function post(bytes: Uint8Array<ArrayBuffer>, sender = origin) {
  return POST(
    new Request(origin + "/api/share", {
      method: "POST",
      headers: { origin: sender, "Content-Type": "application/octet-stream" },
      body: bytes,
    })
  );
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
describe("Read-only links", () => {
  it("keeps the title, plaintext and key out of the upload and reads back the same snapshot", async () => {
    vi.stubGlobal("location", { origin });
    vi.stubEnv("PRISHTHA_GITHUB_TOKEN", "test-token");
    let file = new Uint8Array(0);
    const mock = vi.fn(async (url: string, init: RequestInit): Promise<Response> => {
      if (url === "/api/share") return post(init.body as Uint8Array<ArrayBuffer>);
      if (url.startsWith("https://api.github.com/")) {
        expect(url).toContain(repo + "/contents/documents/");
        expect(init.method).toBe("PUT");
        const body = JSON.parse(String(init.body));
        expect(body.branch).toBe(branch);
        file = Uint8Array.from(Buffer.from(body.content, "base64"));
        const raw = new TextDecoder().decode(file);
        expect(raw).not.toContain(source.title);
        expect(raw).not.toContain("private passage");
        return Response.json({}, { status: 201 });
      }
      expect(url).toContain("raw.githubusercontent.com/" + repo + "/" + branch + "/documents/");
      return new Response(file);
    });
    vi.stubGlobal("fetch", mock);
    const link = await createShare(source, false);
    const fragment = link.split("#read=")[1];
    const value = await readShare(fragment, signal);
    expect(value.text).toBe(source.text);
    expect(value.title).toBe(source.title);
    expect(JSON.stringify(mock.mock.calls)).not.toContain(fragment.split(".")[1]);
    expect(link).not.toContain("test-token");
    file[15] ^= 1;
    await expect(readShare(fragment, signal)).rejects.toThrow();
  });
  it("normalizes pasted credentials and records only safe upload diagnostics", async () => {
    vi.stubEnv("PRISHTHA_GITHUB_TOKEN", '"Bearer test-secret"');
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () =>
      Response.json(
        { message: "Resource not accessible by personal access token", private: "test-secret" },
        { status: 403 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);
    const { sealed } = await seal(source);
    const reply = await post(sealed);
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get("Authorization")).toBe(
      "Bearer test-secret"
    );
    expect(reply.status).toBe(502);
    expect(await reply.text()).not.toContain("test-secret");
    expect(warn).toHaveBeenCalledWith(
      "GitHub share failed",
      403,
      "personal token lacks repository write access"
    );
  });
  it("makes different link-only copies without any network request", async () => {
    vi.stubGlobal("location", { origin });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const link = await createShare(source, true);
    expect(link).not.toBe(await createShare(source, true));
    expect(await readShare(link.split("#read=")[1], signal)).toMatchObject(source);
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(createShare({ ...source, text: "x".repeat(6000) }, true)).rejects.toThrow(
      "Too large"
    );
  });
  it("never publishes malformed, cross-site or oversized requests", async () => {
    const call = vi.fn();
    vi.stubGlobal("fetch", call);
    vi.stubEnv("PRISHTHA_GITHUB_TOKEN", undefined);
    expect(await GET().json()).toEqual({ configured: false });
    const { sealed } = await seal(source);
    expect((await post(sealed)).status).toBe(503);
    vi.stubEnv("PRISHTHA_GITHUB_TOKEN", "test");
    expect((await post(sealed, "https://another.test")).status).toBe(403);
    expect((await post(new Uint8Array(maxBytes + 1))).status).toBe(413);
    expect((await post(new Uint8Array(2))).status).toBe(413);
    await expect(readShare("../bad.invalid", signal)).rejects.toThrow();
    expect(call).not.toHaveBeenCalled();
  });
});
