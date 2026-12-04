import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/admin-session";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isConfigured, ping } from "@/lib/qikink";

export const dynamic = "force-dynamic";

/** Private integration health check for signed-in admins. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const qikinkConfigured = isConfigured();
  const qikinkHealth = qikinkConfigured ? await ping() : { ok: false };
  const qikink = {
    ok: qikinkHealth.ok,
    detail: !qikinkConfigured
      ? "not-configured"
      : qikinkHealth.ok
        ? "connected"
        : "unavailable",
  };

  let supabase: { ok: boolean; detail: string } = {
    ok: false,
    detail: "not-configured",
  };

  try {
    const admin = getSupabaseAdmin();
    if (admin) {
      const { error } = await admin
        .from("newsletter_subscribers")
        .select("id", { count: "exact", head: true });
      supabase = error
        ? { ok: false, detail: "unavailable" }
        : { ok: true, detail: "connected" };
    }
  } catch {
    supabase = { ok: false, detail: "unavailable" };
  }

  const healthy = qikink.ok && supabase.ok;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      qikink,
      supabase,
      timestamp: new Date().toISOString(),
    },
    {
      status: healthy ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
