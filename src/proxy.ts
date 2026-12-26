import { NextResponse, type NextRequest } from "next/server";

/**
 * One Next.js app serves two separate sites:
 *
 * - ega.shikhor.net — Education Grower Association by Shikhor. Every path
 *   is rewritten into the `/ega` routes, so `/register` renders
 *   `src/app/ega/register`. The browser keeps seeing `/register`.
 * - shikhor.net — everything else. It must not show EGA: `/ega/...` and
 *   the old `/register/ega` link are sent to the EGA site instead.
 *
 * The host comes from the Host header (Caddy passes it through). Locally,
 * `ega.localhost:3000` reaches the EGA site.
 */
const EGA_ORIGIN = process.env.NEXT_PUBLIC_EGA_URL ?? "https://ega.shikhor.net";

function isEgaHost(host: string | null): boolean {
  return !!host && host.toLowerCase().startsWith("ega.");
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isEgaHost(request.headers.get("host"))) {
    // Next runs the proxy again on the rewritten path, so an /ega path is
    // already internal: let it through.
    if (pathname === "/ega" || pathname.startsWith("/ega/")) return NextResponse.next();
    // The rewrite must carry the incoming Host as its origin, or Next treats
    // it as an external URL and proxies it out instead of serving it.
    const origin = `${request.nextUrl.protocol}//${request.headers.get("host")}`;
    return NextResponse.rewrite(new URL(`/ega${pathname === "/" ? "" : pathname}${search}`, origin));
  }

  if (pathname === "/register/ega") {
    const cls = request.nextUrl.searchParams.get("class");
    return NextResponse.redirect(`${EGA_ORIGIN}/register${cls ? `?class=${encodeURIComponent(cls)}` : ""}`);
  }
  if (pathname === "/ega" || pathname.startsWith("/ega/")) {
    return NextResponse.redirect(`${EGA_ORIGIN}${pathname.replace(/^\/ega/, "") || "/"}${search}`);
  }
  return NextResponse.next();
}

export const config = {
  // Pages only: static files, Next internals and anything with a file
  // extension (public/ assets, PDFs) are served as they are on both hosts.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.[a-zA-Z0-9]+$).*)"],
};
