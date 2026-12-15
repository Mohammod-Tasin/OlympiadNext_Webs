const DEFAULT_AFTER_LOGIN = "/dashboard";

/**
 * Where to send the user after a successful login: the `?next=` path that
 * ProtectedRoute attached, e.g. /admit-card from the admit-card SMS link.
 * Only same-site paths are honoured ("/x", never "//host" or "/\host"),
 * so the parameter can't be used to bounce someone to another site.
 */
export function nextPathAfterLogin(): string {
  if (typeof window === "undefined") return DEFAULT_AFTER_LOGIN;
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return DEFAULT_AFTER_LOGIN;
  }
  return next;
}

/** Login URL that brings the user back to the page they were on. */
export function loginPathFor(currentPath: string): string {
  return currentPath && currentPath !== "/" ? `/login?next=${encodeURIComponent(currentPath)}` : "/login";
}
