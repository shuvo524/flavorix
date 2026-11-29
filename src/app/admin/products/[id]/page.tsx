import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategories, getProductById } from "@/lib/queries";
import { ProductForm } from "../../_components/product-form";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, categories] = await Promise.all([getProductById(id), getCategories()]);
  if (!product) notFound();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Edit product</h1>
        <p className="mt-1 text-sm text-muted">{product.name}</p>
      </div>
      <ProductForm product={product} categories={categories} />
    </div>
  );
}
