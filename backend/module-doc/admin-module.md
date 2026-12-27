# Admin module

Every `/api/admin` route is protected by authentication and the `ADMIN` role.

## Current route groups

- Overview and totals: `GET /overview`, `/total-orders`, `/total-revenue`
- Products: list/detail, create, update, delete, plus image create/update/delete routes
- Categories: list/detail, create/update/delete, and connect/disconnect product routes
- Orders: list/detail, status update, cancellation, cancellation-request approve/reject, and refund
- Users/customers: list users; list/export/detail/update customers; activate/deactivate user routes
- Inventory: create or update stock

The exact paths are defined in `backend/src/modules/admin/admin.route.ts`. Admin order detail/status/cancel and product list/detail routes are implemented. The overview route exists; its response is not a general analytics API. Customer endpoints are distinct from the `/users` activate/deactivate endpoints. There are no dedicated product status routes; product status is managed by product update.

Order cancellation and refund have separate effects: cancellation restores inventory for eligible orders, while refund uses Stripe and marks the order refunded after a successful full refund. Order status updates enforce allowed transitions.
