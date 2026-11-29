import type { Metadata } from "next";
import { getCategories } from "@/lib/queries";
import { ProductForm } from "../../_components/product-form";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  const categories = await getCategories();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add product</h1>
        <p className="mt-1 text-sm text-muted">Fill in the details — the product goes live immediately.</p>
      </div>
      <ProductForm categories={categories} />
    </div>
  );
}
