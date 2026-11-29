import { NextResponse } from "next/server";
import { getCollection, COLLECTIONS } from "@/lib/db";
import { bannerSchema } from "@/lib/admin-validations";
import { serializeBanner } from "@/app/admin/_lib/serialize";
import { jsonError, readJsonBody, requireAdminApi } from "../_helpers";

type RawDoc = Record<string, unknown>;

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const col = await getCollection(COLLECTIONS.banners);
    const docs = await col.find({}).sort({ position: 1, title: 1 }).toArray();
    return NextResponse.json({ banners: (docs as unknown as RawDoc[]).map(serializeBanner) });
  } catch {
    return jsonError("Could not load banners.", 500);
  }
}

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const body = await readJsonBody(req);
  if (!body) return jsonError("Invalid JSON body.", 400);

  const parsed = bannerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed.", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const col = await getCollection(COLLECTIONS.banners);
    const result = await col.insertOne({ ...parsed.data });
    const created = await col.findOne({ _id: result.insertedId });
    return NextResponse.json(
      { banner: created ? serializeBanner(created as unknown as RawDoc) : null },
      { status: 201 },
    );
  } catch {
    return jsonError("Could not create the banner.", 500);
  }
}
