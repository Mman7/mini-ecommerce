# Product module

## Public routes

- `GET /api/products` (validated listing query)
- `GET /api/products/count`
- `GET /api/products/recommended`
- `GET /api/products/search`
- `GET /api/products/:id` accepts a positive integer product ID or a product slug. A numeric ID redirects to the canonical slug URL; a slug returns the product data.

Public product routes do not require authentication.

## Admin routes

All require the `ADMIN` role:

- `GET /api/admin/products` and `GET /api/admin/products/:id`
- `POST /api/admin/products` (multipart form: required `thumbnail`, optional `images` up to five)
- `PATCH /api/admin/products/:id`
- `POST /api/admin/products/:productId/images` (one `image` file)
- `PATCH /api/admin/products/:productId/images/:imageId` (optional replacement `image` and/or metadata)
- `DELETE /api/admin/products/:productId/images/:imageId`
- `DELETE /api/admin/products/:id` (sets `isActive` to false; it does not delete the product row)

Uploads accept JPEG, PNG, and WebP, with a 5 MB per-file limit and content sniffing after Multer writes the file. Uploaded files are stored in `UPLOAD_DIR` and served under `/uploads`; uploaded product image records use `/uploads/<generated-name>` URLs. Seeded demo products use the frontend's `/default-img.svg` illustration. Product creation initializes stock and optionally a reorder point. Product and image data are managed in the product service; see the route and controller for accepted multipart fields and response shapes.

Replacing or deleting an image removes its old physical file after the database change. Deactivating a product does not remove its product images.

The public listing uses `productId` integer IDs and products also have a unique slug. Inventory is a separate related record rather than a `stock` field on Product.
