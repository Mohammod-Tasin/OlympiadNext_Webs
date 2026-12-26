import { NextResponse, type NextRequest } from "next/server";

/**
 * One Next.js app serves two separate sites:
 *
 * - ega.shikhor.net — Education Grower Association by Shikhor. Its paths
 *   are rewritten into the `/ega` routes by next.config.mjs, so `/register`
 *   renders `src/app/ega/register` while the browser keeps `/register`.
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

  // ega.shikhor.net itself is mapped onto /ega by the rewrites in
  // next.config.mjs; nothing to do here for that host.
  if (isEgaHost(request.headers.get("host"))) return NextResponse.next();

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
