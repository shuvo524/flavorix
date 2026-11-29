import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toObjectId } from "@/lib/db";
import { revalidateCategories } from "@/lib/revalidate";
import { categorySchema } from "@/lib/admin-validations";
import { serializeCategory } from "@/app/admin/_lib/serialize";
import { jsonError, readJsonBody, requireAdminApi } from "../../_helpers";

type RawDoc = Record<string, unknown>;
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid category id.", 400);
  const col = await getCollection(COLLECTIONS.categories);
  const doc = await col.findOne({ _id: oid });
  if (!doc) return jsonError("Category not found.", 404);
  return NextResponse.json({ category: serializeCategory(doc as unknown as RawDoc) });
}

export async function PUT(req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid category id.", 400);
  const body = await readJsonBody(req);
  if (!body) return jsonError("Invalid JSON body.", 400);

  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const col = await getCollection(COLLECTIONS.categories);
    const clash = await col.findOne({ slug: parsed.data.slug, _id: { $ne: oid } });
    if (clash) {
      return jsonError(`Another category already uses slug "${parsed.data.slug}".`, 409);
    }
    const updated = await col.findOneAndUpdate(
      { _id: oid },
      { $set: { ...parsed.data } },
      { returnDocument: "after" },
    );
    if (!updated) return jsonError("Category not found.", 404);
    revalidateCategories();
    return NextResponse.json({ category: serializeCategory(updated as unknown as RawDoc) });
  } catch {
    return jsonError("Could not update the category.", 500);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const oid = toObjectId((await params).id);
  if (!oid) return jsonError("Invalid category id.", 400);
  try {
    const col = await getCollection(COLLECTIONS.categories);
    const doc = await col.findOne({ _id: oid });
    if (!doc) return jsonError("Category not found.", 404);
    const slug = (doc as unknown as RawDoc).slug;
    // Refuse to delete a category that still has products — move or
    // delete those products first so listings never point nowhere.
    if (typeof slug === "string") {
      const prodCol = await getCollection(COLLECTIONS.products);
      const inUse = await prodCol.countDocuments({ category: slug });
      if (inUse > 0) {
        return jsonError(
          `Cannot delete this category — ${inUse} product${inUse === 1 ? " is" : "s are"} still using it.`,
          400,
        );
      }
    }
    await col.deleteOne({ _id: oid });
    revalidateCategories();
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Could not delete the category.", 500);
  }
}
