# Cart module

All cart routes require authentication and operate on the signed-in user's cart.

## Routes

- `GET /api/carts`
- `POST /api/carts` — add a product and quantity
- `PATCH /api/carts/:itemId` — change quantity
- `DELETE /api/carts/:itemId` — remove an item
- `DELETE /api/carts` — clear the cart

The cart is created automatically on the first add. Adding an item validates the product and quantity; adding the same product again creates another cart item rather than merging quantities. Cart contents can become stale as product availability or stock changes. Checkout validates active products and reserves stock from the current cart on the server, so cart validation is not a purchase guarantee.

Cart item IDs are strings (CUIDs), while product IDs are integers. The API returns product details and current stock with the cart.
