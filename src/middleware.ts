import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSessionSignature } from "@/lib/admin-session-token";

const ADMIN_COOKIE = "gamana_admin_session";
const LOGIN_PATH = "/admin/login";
const API_LOGIN_PATH = "/api/admin/login";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Login must remain available before an admin session exists.
  if (path === LOGIN_PATH || path === API_LOGIN_PATH) {
    return NextResponse.next();
  }

  // Verify the token's format, expiry and signature at the edge. Protected
  // pages and handlers still perform the full server-side session check.
  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (
    await verifyAdminSessionSignature(token, process.env.ADMIN_SESSION_SECRET)
  ) {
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
