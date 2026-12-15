import { getDeviceFingerprint } from "../utils/fingerprint";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type TokenGetter = () => string | null;
type RefreshHandler = () => Promise<string | null>;
type AuthFailureHandler = () => void;

let getAccessToken: TokenGetter = () => null;
let refreshAccessToken: RefreshHandler = async () => null;
let onAuthFailure: AuthFailureHandler = () => {};
let refreshPromise: Promise<string | null> | null = null;

/**
 * Wires the client to the app's auth state. Called once by AuthProvider on
 * mount so every apiFetch call can attach the current access token and
 * recover from a 401 without any component owning fetch/refresh logic.
 */
export function configureApiClient(config: {
  getAccessToken: TokenGetter;
  refreshAccessToken: RefreshHandler;
  onAuthFailure: AuthFailureHandler;
}) {
  getAccessToken = config.getAccessToken;
  refreshAccessToken = config.refreshAccessToken;
  onAuthFailure = config.onAuthFailure;
}

/**
 * Coalesces every refresh trigger (401 retry, AuthProvider's proactive
 * timer, and its mount bootstrap) onto a single in-flight refresh call, so
 * concurrent triggers never race two refresh requests against the backend.
 */
/**
 * Opens an owner-only backend file (e.g. "/uploads/admit-cards/<id>/x.pdf")
 * in a new tab. A plain <a href> can neither reach the API origin nor send
 * the Bearer token those routes require, so the file is fetched as a Blob
 * and shown via an object URL. The tab is opened synchronously (before the
 * fetch) so pop-up blockers treat it as a user action.
 */
export async function openProtectedFile(path: string): Promise<void> {
  const url = /^https?:\/\//i.test(path) ? path : `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
  const tab = window.open("", "_blank");
  const request = (token: string | null) =>
    fetch(url, { credentials: "include", headers: token ? { Authorization: `Bearer ${token}` } : {} });
  try {
    let res = await request(getAccessToken());
    if (res.status === 401) {
      const token = await refreshOnce();
      if (token) res = await request(token);
    }
    if (!res.ok) throw new ApiError(res.status, `Could not open the file (${res.status}).`);
    const objectUrl = URL.createObjectURL(await res.blob());
    if (tab) tab.location.href = objectUrl;
    else window.location.href = objectUrl;
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  } catch (err) {
    tab?.close();
    throw err;
  }
}

/**
 * Downloads an owner-only backend file straight to the device's Downloads
 * folder under `filename` (e.g. "Admit-Card-511003.pdf") instead of opening
 * it in a viewer. Same Bearer-token fetch as openProtectedFile; the Blob is
 * saved through a temporary <a download>, which desktop and Android Chrome
 * honour directly and iOS Safari turns into its download prompt.
 */
export async function downloadProtectedFile(path: string, filename: string): Promise<void> {
  const url = /^https?:\/\//i.test(path) ? path : `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
  const request = (token: string | null) =>
    fetch(url, { credentials: "include", headers: token ? { Authorization: `Bearer ${token}` } : {} });
  let res = await request(getAccessToken());
  if (res.status === 401) {
    const token = await refreshOnce();
    if (token) res = await request(token);
  }
  if (!res.ok) throw new ApiError(res.status, `Could not download the file (${res.status}).`);
  const blob = await res.blob();
  // A generic octet-stream type stops mobile browsers from opening the PDF inline.
  const objectUrl = URL.createObjectURL(new Blob([blob], { type: "application/octet-stream" }));
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

/** File name for a registration's admit card: the roll number when it has one. */
export function admitCardFileName(roll?: string | null, eventTitle?: string | null): string {
  if (roll) return `Admit-Card-${roll}.pdf`;
  const slug = (eventTitle ?? "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug ? `Admit-Card-${slug}.pdf` : "Admit-Card.pdf";
}

export function refreshOnce(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

interface FetchOptions {
  method?: string;
  /** A plain object is JSON-encoded; a `FormData` is sent as-is so the
   * browser can set the multipart `Content-Type` boundary itself. */
  body?: unknown;
  /** Skip attaching the access token and skip 401 retry — for endpoints
   * that run before a session exists (login, register, refresh, logout). */
  skipAuth?: boolean;
  /** Override the default request timeout — e.g. a longer window for file
   * uploads. */
  timeoutMs?: number;
}

const REQUEST_TIMEOUT_MS = 12_000;

async function doFetch(path: string, options: FetchOptions, token: string | null): Promise<Response> {
  const deviceFingerprint = await getDeviceFingerprint();
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? REQUEST_TIMEOUT_MS);

  try {
    return await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      signal: controller.signal,
      headers: {
        // FormData sets its own multipart Content-Type (with boundary).
        ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(deviceFingerprint ? { "X-Device-Fingerprint": deviceFingerprint } : {}),
      },
      body: options.body ? (isFormData ? (options.body as FormData) : JSON.stringify(options.body)) : undefined,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(408, "Request timed out");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Every request includes credentials so the browser attaches/receives the
 * HttpOnly refresh-token cookie. The access token, when present, is sent
 * as a Bearer header rather than a cookie so it is never persisted by the
 * browser. A 401 on an authenticated request triggers one shared silent
 * refresh; the failed request is retried once with the new token.
 */
export async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const token = options.skipAuth ? null : getAccessToken();
  let res = await doFetch(path, options, token);

  if (res.status === 401 && !options.skipAuth) {
    const newToken = await refreshOnce();
    if (newToken) {
      res = await doFetch(path, options, newToken);
      if (res.status === 401) {
        onAuthFailure();
      }
    } else {
      onAuthFailure();
    }
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    // Most endpoints send `{ error }`; a few (e.g. round entry) send
    // `{ reason }` instead — check both so ApiError.message always carries
    // the backend's specific text.
    const message =
      (data && typeof data === "object" && "error" in data ? String(data.error) : null) ??
      (data && typeof data === "object" && "reason" in data ? String(data.reason) : null) ??
      res.statusText;
    throw new ApiError(res.status, message);
  }

  return data as T;
}
