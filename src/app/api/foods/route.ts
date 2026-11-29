/**
 * GET /api/foods — alias for GET /api/products (foods are products
 * internally). Same query params, same response shape.
 */
export const dynamic = "force-dynamic";

export { GET } from "../products/route";
