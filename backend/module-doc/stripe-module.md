# Stripe payment module

## Routes

- `POST /api/payments/intent` (authenticated; body includes a saved `addressId`)
- `GET /api/payments/:paymentIntentId` (authenticated and scoped to the owner)
- `POST /api/webhooks/stripe` (Stripe signature required; raw request body)

The backend computes the total from the signed-in user's current cart and configured shipping cost. It reserves stock transactionally for 30 minutes before creating the PaymentIntent. Checkout requires a valid saved delivery address. A successful `payment_intent.succeeded` webhook fulfills the reservation into an order. Canceled PaymentIntents and expired reservations release stock; expiration cleanup runs periodically in the API process.

The webhook also handles `refund.created` and `refund.updated`, marking an order refunded after a full successful refund. Admin refund requests use Stripe's API. Webhook handling verifies the signature using `STRIPE_WEBHOOK_SECRET`.

Configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CURRENCY`, and the frontend's `NEXT_PUBLIC_STRIPE_PUBLIC_KEY`. The default currency is `jpy`. For local testing, forward events to the exact `/api/webhooks/stripe` endpoint:

```bash
stripe listen --events payment_intent.succeeded,payment_intent.canceled,refund.created,refund.updated --forward-to localhost:5000/api/webhooks/stripe
```

Use Stripe test keys and a test card for local development. Checkout requires a reachable webhook for order creation; a completed browser payment alone does not create the order.
