import { afterEach, describe, expect, it, vi } from "vitest";
import { POST, GET } from "@/app/api/share/route";
import {
  splitLink,
  unlockPath,
  compactFragment,
  seal,
  readShare,
  createShare,
  branch,
  repo,
  maxBytes,
} from "../sharing";
const source = {
  mode: "markdown",
  title: "ব্যক্তিগত খাতা",
  text: "## নদীর ধারে\n\nA private passage",
} as const;
const origin = "https://example.test";
const signal = new AbortController().signal;
function post(bytes: Uint8Array<ArrayBuffer>, sender = origin, headers?: HeadersInit) {
  return POST(
    new Request(origin + "/api/share", {
      method: "POST",
      headers: { origin: sender, "Content-Type": "application/octet-stream", ...headers },
      body: bytes,
    })
  );
}
afterEach(() => {
  vi.useRealTimers();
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
      if (url === "/api/share")
        return post(init.body as Uint8Array<ArrayBuffer>, origin, init.headers);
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
    const fragment = link.split("#")[1];
    expect(fragment).toMatch(/^r[A-Za-z0-9_-]{46}$/);
    const { url, accessKey } = await splitLink(link);
    expect(url).toMatch(/^https:\/\/example\.test\/[A-Za-z0-9_-]{6}$/);
    expect(url).not.toContain(accessKey);
    expect(url).not.toContain("#");
    await expect(unlockPath(new URL(url).pathname, "invalid")).rejects.toThrow();
    await expect(unlockPath(new URL(url).pathname, "a".repeat(46))).rejects.toThrow();
    expect(mock).toHaveBeenCalledTimes(2);
    const restored = await unlockPath(new URL(url).pathname, accessKey);
    expect(restored).toBe(fragment);
    const value = await readShare(restored, signal);
    const id = mock.mock.calls[1][0].split("/documents/")[1].slice(0, -4);
    expect(id).toMatch(/^\d{4}-\d{2}-\d{2}\/[0-9a-f]{32}$/);
    expect(mock.mock.calls[1][0]).toContain("/documents/" + id + ".bin");
    expect(mock.mock.calls[2][0]).toContain("/documents/" + id + ".bin");
    expect(value.text).toBe(source.text);
    expect(value.title).toBe(source.title);
    const calls = JSON.stringify(mock.mock.calls);
    expect(calls).not.toContain(fragment);
    expect(calls).not.toContain(accessKey);
    expect(calls).not.toContain(
      Buffer.from(fragment.slice(1), "base64url").subarray(2).toString("base64url")
    );
    expect(link).not.toContain("test-token");
    file[15] ^= 1;
    await expect(readShare(fragment, signal)).rejects.toThrow();
  });
  it("changes the server upload folder at midnight in Dhaka", async () => {
    vi.useFakeTimers();
    vi.stubEnv("PRISHTHA_GITHUB_TOKEN", "test-token");
    const { sealed } = await seal(source);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({}, { status: 201 }))
    );
    vi.setSystemTime(new Date("2026-12-31T17:59:59Z"));
    const before = await (await post(sealed)).json();
    vi.setSystemTime(new Date("2026-12-31T18:00:00Z"));
    const after = await (await post(sealed)).json();
    expect(before.id).toMatch(/^2026-12-31\//);
    expect(after.id).toMatch(/^2027-01-01\//);
  });
  it("reads old links and rejects paths outside the daily folders", async () => {
    const { sealed, secret } = await seal(source);
    const legacy = "1".repeat(32);
    const call = vi.fn(async () => new Response(sealed));
    vi.stubGlobal("fetch", call);
    for (const path of ["../", "2026-01-01/../", "2026-13-30/", "2026-01-01%2F", "//"]) {
      await expect(readShare(path + legacy + "." + secret, signal)).rejects.toThrow(
        /Invalid document link|This link is incomplete/
      );
    }
    expect(call).not.toHaveBeenCalled();
    expect(await readShare(legacy + "." + secret, signal)).toMatchObject(source);
    expect(call).toHaveBeenCalledWith(
      expect.stringContaining("/documents/" + legacy + ".bin"),
      expect.anything()
    );
  });
  it("compacts dated and undated legacy links without creating new files", async () => {
    const { sealed, secret } = await seal(source);
    for (const prefix of ["", "2026-12-16/"]) {
      const id = prefix + "f".repeat(32);
      const fetchFile = vi.fn(async () => new Response(sealed));
      vi.stubGlobal("fetch", fetchFile);
      const fragment = compactFragment(id + "." + secret);
      expect(fragment.length).toBe(prefix ? 68 : 65);
      expect(await readShare(fragment, signal)).toMatchObject(source);
      expect(fetchFile).toHaveBeenCalledTimes(1);
      expect(fetchFile).toHaveBeenCalledWith(
        expect.stringContaining("/documents/" + id + ".bin"),
        expect.anything()
      );
    }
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
