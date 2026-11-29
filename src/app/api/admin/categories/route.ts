import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS } from "@/lib/db";
import { revalidateCategories } from "@/lib/revalidate";
import { categorySchema } from "@/lib/admin-validations";
import { serializeCategory } from "@/app/admin/_lib/serialize";
import { jsonError, readJsonBody, requireAdminApi } from "../_helpers";

type RawDoc = Record<string, unknown>;

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const [catCol, prodCol] = await Promise.all([
      getCollection(COLLECTIONS.categories),
      getCollection(COLLECTIONS.products),
    ]);
    const [docs, counts] = await Promise.all([
      catCol.find({}).sort({ name: 1 }).toArray(),
      prodCol
        .aggregate<{ _id: string; count: number }>([
          { $group: { _id: "$category", count: { $sum: 1 } } },
        ])
        .toArray(),
    ]);
    const countBySlug = new Map(counts.map((c) => [c._id, c.count]));
    const categories = (docs as unknown as RawDoc[]).map((d) => {
      const cat = serializeCategory(d);
      return { ...cat, productCount: countBySlug.get(cat.slug) ?? 0 };
    });
    return NextResponse.json({ categories });
  } catch {
    return jsonError("Could not load categories.", 500);
  }
}

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const body = await readJsonBody(req);
  if (!body) return jsonError("Invalid JSON body.", 400);

  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const col = await getCollection(COLLECTIONS.categories);
    const existing = await col.findOne({ slug: parsed.data.slug });
    if (existing) {
      return jsonError(`A category with slug "${parsed.data.slug}" already exists.`, 409);
    }
    const result = await col.insertOne({ ...parsed.data });
    revalidateCategories();
    const created = await col.findOne({ _id: result.insertedId });
    return NextResponse.json(
      { category: created ? serializeCategory(created as unknown as RawDoc) : null },
      { status: 201 },
    );
  } catch {
    return jsonError("Could not create the category.", 500);
  }
}
