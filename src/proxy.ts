import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic redirects only (Better Auth + Next.js guidance): a missing session cookie on an app
 * route redirects to sign-in. Real authorization happens in every page/action/service.
 * Also stamps a request id for log correlation.
 */
const PROTECTED_PREFIXES = [
  "/onboarding",
  "/talent-app",
  "/company",
  "/admin",
  "/invitations",
  "/account",
];

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const inbound = request.headers.get("x-request-id");
  const requestId =
    inbound && /^[A-Za-z0-9._-]{8,128}$/.test(inbound) ? inbound : crypto.randomUUID();
  requestHeaders.set("x-request-id", requestId);

  const { pathname, search } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  if (isProtected && !getSessionCookie(request)) {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("x-request-id", requestId);
  return response;
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt)$).*)",
  ],
};
