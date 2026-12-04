import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

import { requireAdmin } from "@/lib/admin-session";
import { getAllProducts, saveProduct } from "@/lib/catalog-store";

export const dynamic = "force-dynamic";

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  return NextResponse.json({ products: await getAllProducts() }, noStore);
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const draft = await request.json();
    const id = await saveProduct({ ...draft, id: undefined });
    revalidateTag("gamana-products");
    return NextResponse.json({ id }, { status: 201, ...noStore });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Could not save product.",
      },
      { status: 400, ...noStore },
    );
  }
}
