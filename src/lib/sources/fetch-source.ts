import type { z } from "zod";

// Every external read goes through fetchSource: it identifies Electa, times out, backs off on
// 429/503 (honouring Retry-After), parses with a zod schema, and returns a typed result instead
// of throwing. Pages render `unavailable` as "source unavailable" for that section only.

export type SourceMeta = {
  id: string;
  name: string;
  url: string;
  // Set when the live read failed and this is the last good copy (src/lib/sources/last-good.ts);
  // the badge then says so beside the copy's own "as of".
  savedCopy?: { reason: UnavailableReason };
};

export type UnavailableReason =
  | "network"
  | "timeout"
  | "http"
  | "rate-limited"
  | "schema"
  | "not-configured";

export type SourceResult<T> =
  | { ok: true; data: T; asOf: string; source: SourceMeta }
  | { ok: false; reason: UnavailableReason; detail: string; source: SourceMeta };

export type FetchSourceOptions<S extends z.ZodType> = {
  source: SourceMeta;
  url: string;
  schema: S;
  userAgent: string;
  headers?: Readonly<Record<string, string>>;
  timeoutMs?: number;
  retries?: number;
  // Injected for tests; default to the platform.
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => Date;
};

const RETRYABLE = new Set([429, 502, 503, 504]);
const MAX_WAIT_MS = 30_000;

// Seconds or an HTTP date, capped so one slow source can't hold a render for long.
export const retryDelayMs = (retryAfter: string | null, attempt: number, now: Date): number => {
  const backoff = Math.min(500 * 2 ** attempt, MAX_WAIT_MS);
  if (retryAfter === null) return backoff;
  const seconds = Number(retryAfter);
  if (Number.isFinite(seconds)) return Math.min(Math.max(seconds, 0) * 1000, MAX_WAIT_MS);
  const date = Date.parse(retryAfter);
  return Number.isNaN(date) ? backoff : Math.min(Math.max(date - now.getTime(), 0), MAX_WAIT_MS);
};

export const unavailable = <T>(
  source: SourceMeta,
  reason: UnavailableReason,
  detail: string,
): SourceResult<T> => ({ ok: false, reason, detail, source });

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

type Attempt = { response: Response } | { failure: SourceResult<never> };

const attemptFetch = async <S extends z.ZodType>(
  options: FetchSourceOptions<S>,
): Promise<Attempt> => {
  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(options.url, {
      headers: { "User-Agent": options.userAgent, Accept: "application/json", ...options.headers },
      signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
    });
    return { response };
  } catch (error: unknown) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    const detail = error instanceof Error ? error.message : String(error);
    return { failure: unavailable(options.source, timedOut ? "timeout" : "network", detail) };
  }
};

export const fetchSource = async <S extends z.ZodType>(
  options: FetchSourceOptions<S>,
): Promise<SourceResult<z.infer<S>>> => {
  const now = options.now ?? (() => new Date());
  const sleep = options.sleep ?? defaultSleep;
  const retries = options.retries ?? 2;

  for (let attempt = 0; ; attempt++) {
    const result = await attemptFetch(options);
    if ("failure" in result) return result.failure;
    const { response } = result;

    if (RETRYABLE.has(response.status) && attempt < retries) {
      await sleep(retryDelayMs(response.headers.get("Retry-After"), attempt, now()));
      continue;
    }
    if (!response.ok) {
      const reason = response.status === 429 ? "rate-limited" : "http";
      return unavailable(options.source, reason, `HTTP ${response.status}`);
    }
    return parseBody(options, response, now());
  }
};

const parseBody = async <S extends z.ZodType>(
  options: FetchSourceOptions<S>,
  response: Response,
  fetchedAt: Date,
): Promise<SourceResult<z.infer<S>>> => {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return unavailable(options.source, "schema", "Response was not JSON");
  }
  const parsed = options.schema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first === undefined ? "" : ` at ${first.path.join(".") || "(root)"}`;
    return unavailable(options.source, "schema", `Unexpected response shape${where}`);
  }
  return { ok: true, data: parsed.data, asOf: fetchedAt.toISOString(), source: options.source };
};
