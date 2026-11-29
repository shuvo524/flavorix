import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS, escapeRegex } from "@/lib/db";
import { revalidateProducts } from "@/lib/revalidate";
import { productSchema } from "@/lib/admin-validations";
import { serializeProduct } from "@/app/admin/_lib/serialize";
import { jsonError, paginationParams, readJsonBody, requireAdminApi } from "../_helpers";

type RawDoc = Record<string, unknown>;

export async function GET(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const searchParams = new URL(req.url).searchParams;
  const q = (searchParams.get("q") ?? "").trim();
  const category = (searchParams.get("category") ?? "").trim();
  const { page, pageSize } = paginationParams(searchParams, 20, 100);

  const query: Record<string, unknown> = {};
  if (category && category !== "all") query.category = category;
  if (q) {
    const safeQ = escapeRegex(q);
    query.$or = [
      { name: { $regex: safeQ, $options: "i" } },
      { slug: { $regex: safeQ, $options: "i" } },
      { sku: { $regex: safeQ, $options: "i" } },
      { tags: { $regex: safeQ, $options: "i" } },
    ];
  }

  try {
    const col = await getCollection(COLLECTIONS.products);
    const [docs, total] = await Promise.all([
      col
        .find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .toArray(),
      col.countDocuments(query),
    ]);
    return NextResponse.json({
      products: (docs as unknown as RawDoc[]).map(serializeProduct),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch {
    return jsonError("Could not load products.", 500);
  }
}

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const body = await readJsonBody(req);
  if (!body) return jsonError("Invalid JSON body.", 400);

  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const col = await getCollection(COLLECTIONS.products);
    const existing = await col.findOne({ slug: parsed.data.slug });
    if (existing) {
      return jsonError(`A product with slug "${parsed.data.slug}" already exists.`, 409);
    }
    const now = new Date().toISOString();
    const doc = { ...parsed.data, rating: 0, reviewCount: 0, createdAt: now, updatedAt: now };
    const result = await col.insertOne(doc);
    revalidateProducts([parsed.data.slug]);
    const created = await col.findOne({ _id: result.insertedId });
    return NextResponse.json(
      { product: created ? serializeProduct(created as unknown as RawDoc) : null },
      { status: 201 },
    );
  } catch {
    return jsonError("Could not create the product.", 500);
  }
}
