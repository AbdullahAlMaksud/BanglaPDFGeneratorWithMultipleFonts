import { GeminiError, requestGemini, tasks, styleLimit } from "@/features/workspace/gemini";

export const maxDuration = 60;
const MAX_BYTES = 160_000;
const MAX_CHARACTERS = 30_000;
const MAX_REQUESTS = 6;
const WINDOW_MS = 60_000;
const counters = new Map<string, number>();
let resetAt = 0;

// Best-effort burst protection per server instance, with a bounded number of entries.
function allowed(request: Request) {
  const now = Date.now();
  if (now >= resetAt) {
    counters.clear();
    resetAt = now + WINDOW_MS;
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const count = counters.get(ip) ?? 0;
  if (count >= MAX_REQUESTS || (!count && counters.size >= 2048)) return false;
  counters.set(ip, count + 1);
  return true;
}

function reply(data: { error: string } | { output: string[] }, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}
const fail = (error: string, status: number) => reply({ error }, status);

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  // Next may use an internal hostname in request.url behind a reverse proxy.
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  const protocol = request.headers.get("x-forwarded-proto") || url.protocol.slice(0, -1);
  if (origin && origin !== protocol + "://" + host) return fail("Invalid origin.", 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
    return fail("Expected JSON.", 415);
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key)
    return fail(
      "The default Gemini key is not configured. Enter your own API key to continue.",
      503
    );
  const tooLarge = () => fail("Shorten this draft or use your own key for longer text.", 413);
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return tooLarge();
  const payload = await request.text();
  if (new TextEncoder().encode(payload).byteLength > MAX_BYTES) return tooLarge();
  let data;
  try {
    data = JSON.parse(payload);
  } catch {
    return fail("Invalid JSON.", 400);
  }
  const { task, input, style = "" } = data ?? {};
  if (typeof style !== "string" || style.length > styleLimit)
    return fail("Invalid or too long style prompt.", 400);
  if (
    !tasks.includes(task) ||
    !Array.isArray(input) ||
    !input.length ||
    !input.every((s) => typeof s === "string" && s.trim())
  )
    return fail("Choose a revision type and enter some text.", 400);
  if (input.length > 2000 || input.join("").length > MAX_CHARACTERS) return tooLarge();
  if (!allowed(request)) return fail("Too many requests. Try again in a minute.", 429);
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(53000)]);
    const output = await requestGemini(input, task, key, signal, style.trim());
    return reply({ output });
  } catch (error) {
    if (error instanceof GeminiError) {
      if (error.status === 429 || error.status === 422) return fail(error.message, error.status);
      if (error.status === 403)
        return fail(
          "The site’s Gemini key was rejected. Check its access or enter your own key.",
          502
        );
      if (error.status === 404) return fail(error.message, 502);
    }
    if (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name))
      return fail("Gemini timed out. Try a shorter selection.", 504);
    return fail("Default Gemini is unavailable. Try again later or enter your own key.", 502);
  }
}
