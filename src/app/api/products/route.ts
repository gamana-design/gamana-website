import { NextResponse } from "next/server";

import { getStoreProducts } from "@/lib/homepage-store";

export const dynamic = "force-dynamic";

/**
 * Public catalogue for the browser cart. This returns only storefront fields;
 * it never calls Qikink or includes supplier SKUs, costs, or credentials.
 */
export async function GET() {
  const products = await getStoreProducts();

  return NextResponse.json(
    { products },
    { headers: { "Cache-Control": "no-store" } },
  );
}
