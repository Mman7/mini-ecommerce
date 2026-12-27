# Order module

Customer order routes require authentication:

- `GET /api/orders/mine` — list the current user's orders
- `GET /api/orders/:orderId` — read an order owned by the current user
- `POST /api/orders/:orderId/cancellation-request` — request cancellation

There is no customer `POST /api/orders` create route. Orders are created after a Stripe payment succeeds, from a checkout reservation. Checkout calculates prices and delivery details on the server, reserves stock in a database transaction, and keeps a snapshot of product name, slug, image, quantity, and price. The reservation expires after 30 minutes; canceled/expired reservations restore stock.

Admins can list and inspect orders, update eligible statuses, cancel eligible orders, resolve customer cancellation requests, and request a Stripe refund through `/api/admin/orders/...`. Admin cancellation restores reserved order quantities. Customer cancellation only records a request; it does not immediately cancel the order or restore stock.

The payment intent ID on an order is unique, making webhook fulfillment idempotent. Order statuses are defined in `backend/src/enums/order_status.ts` and transitions are checked by the order service.
