import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const isLoggedIn = request.cookies.get("tpcs-auth");
  if (!isLoggedIn) {
    return NextResponse.redirect(new URL("/signin", request.url));
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - /signin (auth page)
     * - /api (API routes)
     * - /_next (Next.js internals)
     * - /favicon.ico, /images, static files
     */
    "/((?!signin|api|_next|favicon\\.ico|images|.*\\.).*)",
  ],
};
