import { redirect } from "next/navigation";

/** /foods is the user-facing name for the food listing (/products). */
export default function FoodsAliasPage() {
  redirect("/products");
}
