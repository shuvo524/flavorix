import { redirect } from "next/navigation";

/** /menu is the user-facing name for the food listing (/products). */
export default function MenuAliasPage() {
  redirect("/products");
}
