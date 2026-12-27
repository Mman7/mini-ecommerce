# Inventory module

Inventory is stored in the Prisma `Inventory` model, one row per product. It contains `stock` and optional `reorderAt`; there is no stock-movement history model or low-stock alert service.

## Routes

- `GET /api/inventory/:productId` is public and returns the current stock (zero when no inventory row exists).
- `POST /api/admin/inventory` creates an inventory row for a product.
- `PATCH /api/admin/inventory/:productId` upserts the stock and can update `reorderAt`.

Admin routes require an authenticated user with the `ADMIN` role. Inventory is also reserved atomically when a Stripe checkout starts. Successful checkout fulfillment keeps the deduction; canceled or expired reservations restore the quantities. Admin order cancellation restores stock as well. The public stock lookup and admin manual update endpoints do not provide movement history.

The admin inventory endpoints are mounted in `admin.route.ts`; there is no separate admin inventory history or alert endpoint.
