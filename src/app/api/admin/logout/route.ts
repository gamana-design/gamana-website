import { NextResponse } from "next/server";

import {
  adminCookieName,
  adminCookieOptions,
} from "@/lib/admin-auth";
import { requireAdmin } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const response = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set(adminCookieName, "", {
    ...adminCookieOptions,
    maxAge: 0,
  });
  return response;
}
