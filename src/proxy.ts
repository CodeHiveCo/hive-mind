import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySession, type UserRole } from "@/lib/auth/session";

const ROLE_PREFIXES: { prefix: string; allowedRoles: UserRole[] }[] = [
  { prefix: "/vendor", allowedRoles: ["vendor", "admin"] },
  { prefix: "/admin", allowedRoles: ["admin"] },
  { prefix: "/support", allowedRoles: ["support", "admin"] },
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const matchedRule = ROLE_PREFIXES.find(
    (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
  );

  if (!matchedRule) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySession(token) : null;

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!matchedRule.allowedRoles.includes(session.role)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/vendor/:path*", "/admin/:path*", "/support/:path*"],
};
