import type { IDraft } from "./types/document";

export const repo = "AbdullahAlMaksud/prishtha";
export const branch = "shared-documents";
export const maxBytes = 512 * 1024;
// Legacy links refer to files directly under documents/.
const idPattern = /^(?:\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\/)?[a-f0-9]{32}$/;
export type SharedDocument = Pick<IDraft, "title" | "mode" | "text" | "rich">;

function encode(bytes: Uint8Array) {
  let data = "";
  for (const byte of bytes) data += String.fromCharCode(byte);
  return btoa(data).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
function decode(value: string) {
  return Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0)
  );
}

export async function seal({ title, mode, text, rich }: SharedDocument) {
  const source = new TextEncoder().encode(
    JSON.stringify({ title, mode, text, rich: mode === "rich" ? rich : undefined })
  );
  if (source.length + 28 > maxBytes)
    throw Error("This snapshot exceeds 512 KB. Shorten the draft or export a file.");
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, source);
  const sealed = new Uint8Array(12 + bytes.byteLength);
  sealed.set(iv);
  sealed.set(new Uint8Array(bytes), 12);
  return { sealed, secret: encode(new Uint8Array(await crypto.subtle.exportKey("raw", key))) };
}

export async function createShare(draft: SharedDocument, portable: boolean) {
  const { sealed, secret } = await seal(draft);
  let id: string;
  if (portable) {
    if (sealed.length > 5600)
      throw Error("Too large for a link-only copy. Use GitHub sharing or download the file.");
    id = "~" + encode(sealed);
  } else {
    const response = await fetch("/api/share", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: sealed,
      cache: "no-store",
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || typeof data?.id !== "string" || !idPattern.test(data.id))
      throw Error(data?.error || "Could not upload this snapshot. Try again later.");
    id = data.id;
  }
  return location.origin + "/#read=" + id + "." + secret;
}

export async function readShare(fragment: string, signal: AbortSignal): Promise<SharedDocument> {
  const [id, secret, extra] = fragment.split(".");
  if (extra !== undefined || !secret || !/^[A-Za-z0-9_-]{43}$/.test(secret))
    throw Error("This link is incomplete.");
  let sealed: Uint8Array<ArrayBuffer>;
  if (/^~[A-Za-z0-9_-]{32,7600}$/.test(id)) sealed = decode(id.slice(1));
  else {
    if (!idPattern.test(id)) throw Error("Invalid document link.");
    const url =
      "https://raw.githubusercontent.com/" + repo + "/" + branch + "/documents/" + id + ".bin";
    const response = await fetch(url, {
      signal,
      referrerPolicy: "no-referrer",
      cache: "no-store",
      credentials: "omit",
    });
    if (!response.ok) throw Error("Snapshot unavailable. If this link is new, retry in a moment.");
    sealed = new Uint8Array(await response.arrayBuffer());
  }
  if (sealed.length < 29 || sealed.length > maxBytes) throw Error("Invalid snapshot.");
  const key = await crypto.subtle.importKey("raw", decode(secret), "AES-GCM", false, ["decrypt"]);
  const clear = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: sealed.slice(0, 12) },
    key,
    sealed.slice(12)
  );
  const data = JSON.parse(new TextDecoder().decode(clear));
  if (
    !data ||
    typeof data.text !== "string" ||
    typeof data.title !== "string" ||
    !["rich", "simple", "markdown"].includes(data.mode)
  )
    throw Error("Invalid snapshot.");
  return {
    title: data.title,
    mode: data.mode,
    text: data.text,
    rich: typeof data.rich === "string" ? data.rich : undefined,
  };
}
