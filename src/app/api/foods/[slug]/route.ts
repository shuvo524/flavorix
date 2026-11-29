/**
 * GET /api/foods/[slug] — alias for GET /api/products/[slug].
 */
export const dynamic = "force-dynamic";

export { GET } from "../../products/[slug]/route";
