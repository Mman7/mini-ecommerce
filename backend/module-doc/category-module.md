# Category module

Categories have a name, active flag, and timestamps. Products have an optional category relation. Deleting a category sets linked products' `categoryId` to null through the Prisma relation; it does not delete those products.

## Public routes

- `GET /api/categories`
- `GET /api/categories/:categoryId`
- `GET /api/categories/:categoryId/products`

## Admin routes

All routes require the `ADMIN` role.

- `GET /api/admin/categories` supports pagination, search, active/inactive status, and sorting.
- `GET /api/admin/categories/:categoryId`
- `POST /api/admin/categories`
- `PATCH /api/admin/categories/:categoryId`
- `DELETE /api/admin/categories/:categoryId`
- `POST` and `DELETE /api/admin/categories/:categoryId/products/:productId` connect or disconnect a product.

Active status is changed through the category update flow. The public list currently returns category IDs and names; do not assume it filters inactive categories unless that behavior is added to the service.
