export class AgentRequestError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

const RETRYABLE = new Set([408, 429, 500, 502, 503, 504, 529]);

/** POSTs JSON and retries rate limits and transient server errors with exponential backoff. */
export async function postJson(
  url: string,
  body: unknown,
  headers: Record<string, string>,
  signal?: AbortSignal,
  retries = 3,
): Promise<{ json: unknown; text: string; contentType: string }> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal,
    });
    const text = await res.text();
    if (res.ok) {
      const contentType = res.headers.get("content-type") ?? "";
      let json: unknown = undefined;
      try {
        json = JSON.parse(text);
      } catch {
        // Plain-text endpoints are allowed; callers decide what to do with `text`.
      }
      return { json, text, contentType };
    }
    if (attempt >= retries || !RETRYABLE.has(res.status)) {
      throw new AgentRequestError(`${url} returned HTTP ${res.status}: ${text.slice(0, 300)}`, res.status);
    }
    const retryAfter = Number(res.headers.get("retry-after"));
    const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 500 * 2 ** attempt;
    await new Promise((resolve) => setTimeout(resolve, Math.min(delay, 20_000)));
  }
}

/** Reads `a.b.0.c` style paths out of parsed JSON. */
export function getPath(value: unknown, path: string): unknown {
  let current = value;
  for (const key of path.split(".").filter(Boolean)) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}
