import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const CANONICAL_HOST = "kovexi.xyz";
const WWW_HOST = "www.kovexi.xyz";

export function proxy(request: NextRequest) {
  const rawHost =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host") ||
    "";
  const host = rawHost.toLowerCase().replace(/:\d+$/, "");

  // Force 301 redirect from www -> apex canonical domain
  if (host === WWW_HOST) {
    const dest = new URL(
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
      `https://${CANONICAL_HOST}`
    );
    return NextResponse.redirect(dest, 301);
  }

  const response = NextResponse.next();

  // Prevent duplicate indexing on non-canonical hosts (*.web.app, *.firebaseapp.com, *.run.app)
  const isLocal = host === "localhost" || host === "127.0.0.1";
  if (host && host !== CANONICAL_HOST && !isLocal) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|solc/|icon.svg|sw.js|favicon.ico).*)",
  ],
};
