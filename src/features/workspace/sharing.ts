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

// The key stays in the fragment. Its one-way lookup token lets the server
// create a file without the reader having to carry a separate random ID.
async function locator(secret: string) {
  const input = new TextEncoder().encode("prishtha/lookup/v1/" + secret);
  return encode(new Uint8Array(await crypto.subtle.digest("SHA-256", input)));
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
}
export async function fileId(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return hex(new Uint8Array(digest, 0, 16));
}

const dayMs = 86400000;
const epoch = Date.UTC(2020, 0, 1);
// Two bytes for the Dhaka calendar date, optional 16-byte legacy ID, then
// all 32 key bytes. Old undated uploads carry only their ID and key.
function pack(day: string, id: string, secret: string) {
  const bytes = new Uint8Array((day ? 2 : 0) + (id ? 16 : 0) + 32);
  if (day) {
    const days = (Date.parse(day + "T00:00:00Z") - epoch) / dayMs;
    if (!Number.isInteger(days) || days < 0 || days > 65535) throw Error("Invalid snapshot date.");
    new DataView(bytes.buffer).setUint16(0, days);
  }
  if (id)
    bytes.set(
      Uint8Array.from(id.match(/../g)!, (v) => parseInt(v, 16)),
      day ? 2 : 0
    );
  bytes.set(decode(secret), bytes.length - 32);
  return "r" + encode(bytes);
}

export function compactFragment(fragment: string) {
  const [path, secret] = fragment.split(".");
  if (!idPattern.test(path) || !secret) return fragment;
  const [folder, id] = path.split("/");
  return pack(id ? folder : "", id || folder, secret);
}

async function unpack(fragment: string) {
  if (!/^r[A-Za-z0-9_-]+$/.test(fragment) || ![47, 65, 68].includes(fragment.length))
    throw Error("This link is incomplete.");
  const bytes = decode(fragment.slice(1));
  if ("r" + encode(bytes) !== fragment) throw Error("Invalid document link.");
  const secret = encode(bytes.slice(-32));
  const dated = bytes.length !== 48;
  const date = dated
    ? new Date(epoch + new DataView(bytes.buffer).getUint16(0) * dayMs).toISOString().slice(0, 10) +
      "/"
    : "";
  const id =
    bytes.length === 34
      ? await fileId(await locator(secret))
      : hex(bytes.slice(dated ? 2 : 0, -32));
  return date + id + "." + secret;
}

// The six-character public path is a checksum, never an encryption key.
// The separate access key retains the full packed locator and AES key.
export async function splitLink(url: string) {
  const parsed = new URL(url);
  const fragment = parsed.hash.slice(1);
  if (!/^r(?:[A-Za-z0-9_-]{46}|[A-Za-z0-9_-]{64}|[A-Za-z0-9_-]{67})$/.test(fragment))
    throw Error("This link cannot be shortened.");
  const input = new TextEncoder().encode("prishtha/short/v1/" + fragment);
  const digest = await crypto.subtle.digest("SHA-256", input);
  const path = "/" + encode(new Uint8Array(digest)).slice(0, 6);
  return { url: parsed.origin + path, accessKey: fragment.slice(1) };
}

export async function unlockPath(path: string, accessKey: string) {
  const fragment = "r" + accessKey.trim();
  const origin = location.origin;
  if ((await splitLink(origin + "/#" + fragment)).url !== origin + path)
    throw Error("This access key does not match the link.");
  return fragment;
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
  if (portable) {
    if (sealed.length > 5600)
      throw Error("Too large for a link-only copy. Use GitHub sharing or download the file.");
    return location.origin + "/#read=~" + encode(sealed) + "." + secret;
  }
  const token = await locator(secret);
  const response = await fetch("/api/share", {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream", "X-Prishtha-Locator": token },
    body: sealed,
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.id !== "string" || !idPattern.test(data.id))
    throw Error(data?.error || "Could not upload this snapshot. Try again later.");
  const [day, id] = data.id.split("/");
  // Cached or older upload servers may still assign independent random IDs.
  const fragment =
    id && id === (await fileId(token))
      ? pack(day, "", secret)
      : compactFragment(data.id + "." + secret);
  return location.origin + "/#" + fragment;
}

export async function readShare(fragment: string, signal: AbortSignal): Promise<SharedDocument> {
  const path = fragment.startsWith("r") ? await unpack(fragment) : fragment;
  const [id, secret, extra] = path.split(".");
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
