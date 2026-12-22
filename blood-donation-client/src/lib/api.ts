export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * JWT handling: tokens are fetched from Better Auth's JWT endpoint
 * (GET /api/auth/token, session-cookie authenticated) and cached ONLY in
 * memory — never in localStorage/sessionStorage. The access token is
 * short-lived (15m) and is silently refreshed before expiry; a 401 from
 * the API clears the cache and retries the request once with a fresh token.
 * 403 responses surface as ApiError with status 403 for callers to handle.
 */
interface CachedToken {
  token: string;
  expiresAt: number;
}

let cachedToken: CachedToken | null = null;

function decodeJwtExpiry(token: string): number {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const parsed = JSON.parse(atob(base64)) as { exp?: number };
    if (typeof parsed.exp === "number") return parsed.exp * 1000;
  } catch {
    // Fall through to the default lifetime below.
  }
  return Date.now() + 10 * 60 * 1000;
}

async function fetchJwtToken(): Promise<string> {
  // Better Auth JWT plugin endpoint: session-required, returns { token }.
  // Called same-origin so the session cookie is sent automatically.
  const response = await fetch("/api/auth/token", { credentials: "include" });
  const data: unknown = await response.json().catch(() => null);
  const token =
    data && typeof data === "object" && "token" in data &&
    typeof data.token === "string"
      ? data.token
      : null;
  if (!response.ok || !token) {
    throw new ApiError(401, "Session expired. Please sign in again.");
  }
  cachedToken = { token, expiresAt: decodeJwtExpiry(token) };
  return token;
}

export async function getJwtToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.token;
  }
  cachedToken = null;
  return fetchJwtToken();
}

export function clearCachedJwtToken() {
  cachedToken = null;
}

interface ApiFetchOptions {
  method?: string;
  body?: unknown;
  /** Attach Authorization: Bearer <JWT> (default true). Set false for public endpoints. */
  auth?: boolean;
  signal?: AbortSignal;
}

/**
 * Central API client for the Express backend. Parses the standard
 * `{ success, message, data }` envelope and throws `ApiError`
 * (with HTTP status) on any non-2xx response.
 */
export async function apiFetch<T>(
  path: string,
  { method = "GET", body, auth = true, signal }: ApiFetchOptions = {},
): Promise<T> {
  const doFetch = async (token: string | null) => {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;

    return fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  };

  let response = await doFetch(auth ? await getJwtToken() : null);

  if (auth && response.status === 401) {
    clearCachedJwtToken();
    response = await doFetch(await getJwtToken(true));
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : "Request failed. Please try again.";
    throw new ApiError(response.status, message);
  }

  return payload as T;
}
