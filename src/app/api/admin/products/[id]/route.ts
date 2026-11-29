import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toObjectId } from "@/lib/db";
import { revalidateProducts } from "@/lib/revalidate";
import { productSchema } from "@/lib/admin-validations";
import { serializeProduct } from "@/app/admin/_lib/serialize";
import { jsonError, readJsonBody, requireAdminApi } from "../../_helpers";

type RawDoc = Record<string, unknown>;
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid product id.", 400);
  const col = await getCollection(COLLECTIONS.products);
  const doc = await col.findOne({ _id: oid });
  if (!doc) return jsonError("Product not found.", 404);
  return NextResponse.json({ product: serializeProduct(doc as unknown as RawDoc) });
}

export async function PUT(req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid product id.", 400);
  const body = await readJsonBody(req);
  if (!body) return jsonError("Invalid JSON body.", 400);

  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const col = await getCollection(COLLECTIONS.products);
    const before = await col.findOne({ _id: oid });
    if (!before) return jsonError("Product not found.", 404);
    const clash = await col.findOne({ slug: parsed.data.slug, _id: { $ne: oid } });
    if (clash) {
      return jsonError(`Another product already uses slug "${parsed.data.slug}".`, 409);
    }
    const updated = await col.findOneAndUpdate(
      { _id: oid },
      { $set: { ...parsed.data, updatedAt: new Date().toISOString() } },
      { returnDocument: "after" },
    );
    if (!updated) return jsonError("Product not found.", 404);
    // Revalidate both slugs — the slug itself may have changed.
    revalidateProducts([String((before as unknown as RawDoc).slug ?? ""), parsed.data.slug]);
    return NextResponse.json({ product: serializeProduct(updated as unknown as RawDoc) });
  } catch {
    return jsonError("Could not update the product.", 500);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid product id.", 400);
  try {
    const col = await getCollection(COLLECTIONS.products);
    const doc = await col.findOne({ _id: oid });
    if (!doc) return jsonError("Product not found.", 404);
    const result = await col.deleteOne({ _id: oid });
    if (result.deletedCount === 0) return jsonError("Product not found.", 404);
    revalidateProducts([String((doc as unknown as RawDoc).slug ?? "")]);
    // Orders embed item snapshots, so deleting a product never breaks
    // past orders — they keep their own name/price/image.
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Could not delete the product.", 500);
  }
}
