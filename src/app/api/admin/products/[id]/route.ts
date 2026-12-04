import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

import { requireAdmin } from "@/lib/admin-session";
import { deleteProduct, saveProduct } from "@/lib/catalog-store";

export const dynamic = "force-dynamic";

const noStore = { headers: { "Cache-Control": "no-store" } };

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id } = await params;
    const draft = await request.json();
    const savedId = await saveProduct({ ...draft, id });
    revalidateTag("gamana-products");
    return NextResponse.json({ id: savedId }, noStore);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save." },
      { status: 400, ...noStore },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext,
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    await deleteProduct((await params).id);
    revalidateTag("gamana-products");
    return NextResponse.json({ ok: true }, noStore);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not delete." },
      { status: 400, ...noStore },
    );
  }
}
