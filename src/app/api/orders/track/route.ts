import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase";
import { isConfigured, listOrders } from "@/lib/qikink";
import { consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function response(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...extraHeaders },
  });
}

export async function GET(request: Request) {
  const limit = consumeRateLimit(request, "order-track", 30, 60_000);
  if (!limit.allowed) {
    return response(
      { error: "Too many tracking requests. Please wait and try again." },
      429,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  const { searchParams } = new URL(request.url);
  const reference = (searchParams.get("reference") ?? "").trim();

  if (!reference) {
    return response({ error: "Enter your order number." }, 400);
  }

  if (!/^[A-Za-z0-9_]{3,22}$/.test(reference)) {
    return response({ error: "That order number does not look right." }, 400);
  }

  const supabase = getSupabaseAdmin();

  type LocalOrder = {
    order_number: string;
    status: string;
    payment_gateway: string;
    payment_mode: string | null;
    payment_status: string;
    total_order_value: number;
    created_at: string;
    qikink_status: string | null;
    tracking_link: string | null;
    awb: string | null;
  };

  let local: LocalOrder | null = null;

  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select(
        "order_number,status,payment_gateway,payment_mode,payment_status,total_order_value,created_at,qikink_status,tracking_link,awb",
      )
      .eq("order_number", reference)
      .maybeSingle();
    local = (data as LocalOrder | null) ?? null;
  }

  let live: { status: string; tracking?: string; awb?: string | null } | null =
    null;

  if (
    local &&
    isConfigured() &&
    local.payment_mode !== "test" &&
    (local.payment_status === "legacy" ||
      local.payment_status === "paid" ||
      local.payment_gateway === "COD")
  ) {
    const result = await listOrders({ orderReferenceNo: reference });
    const match = result.orders.find(
      (order) =>
        order.number === reference ||
        order.number.endsWith(reference) ||
        order.number === `${process.env.QIKINK_CLIENT_ID}_${reference}`,
    );
    if (match) {
      live = {
        status: match.status,
        tracking: match.shipping?.tracking_link ?? undefined,
        awb: match.shipping?.awb ?? null,
      };
    }
  }

  if (!local && !live) {
    return response({ error: "We could not find that order." }, 404);
  }

  return response({
    order: {
      reference,
      status: live?.status ?? local?.qikink_status ?? local?.status ?? "placed",
      payment: local?.payment_gateway ?? null,
      paymentStatus: local?.payment_status ?? null,
      testMode: local?.payment_mode === "test",
      total: local?.total_order_value ?? null,
      placedAt: local?.created_at ?? null,
      trackingLink: live?.tracking ?? local?.tracking_link ?? null,
      awb: live?.awb ?? local?.awb ?? null,
    },
  });
}
