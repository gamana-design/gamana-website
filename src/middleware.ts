import { NextRequest, NextResponse } from "next/server";

const ADMIN_COOKIE = "gamana_admin_session";
const LOGIN_PATH = "/admin/login";
const API_LOGIN_PATH = "/api/admin/login";

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Login must remain available before an admin session exists.
  if (path === LOGIN_PATH || path === API_LOGIN_PATH) {
    return NextResponse.next();
  }

  // The page layout and every API handler still verify the signed session.
  // This fast check only decides whether to show the login page or proceed.
  if (request.cookies.has(ADMIN_COOKIE)) {
    return NextResponse.next();
  }

  if (path.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Not signed in." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const login = new URL(LOGIN_PATH, request.url);
  login.searchParams.set("next", path);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
