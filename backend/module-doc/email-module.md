# Email and password reset

## What sends email

The backend sends password reset email with the official Resend Node SDK (`resend`). It calls Resend's HTTPS API directly; it does not use SMTP or Nodemailer. Resend returns an email ID when it accepts a send request.

The sender implementation is in `backend/src/utils/email.ts`. It logs a successful Resend response with the email ID and sender, and logs API rejection/request errors. It never logs the recipient address, API key, or reset URL.

## Password reset flow

1. The frontend posts an email address to `POST /api/auth/forgot-password`.
2. The backend looks for an active account with that exact email. Unknown and inactive accounts do not trigger an email.
3. For an active account, the backend creates a cryptographically random token, stores only its SHA-256 hash, and emails a link to `${FRONTEND_URL}/reset-password?token=...`.
4. The token expires after 30 minutes. A request can issue another email after a 60-second per-account cooldown. The route is limited to five requests per IP per hour.
5. The frontend posts the token and new password to `POST /api/auth/reset-password`. The backend validates and consumes the token once, updates the password hash, and revokes existing refresh tokens.

Both forgot-password outcomes return the same success message so the route does not reveal whether an email belongs to an account. Email provider failures are logged by the backend and do not change that public response.

## End-to-end diagram

```mermaid
flowchart TD
    A[Customer submits email] --> B[POST /api/auth/forgot-password]
    B --> C{Valid and under rate limit?}
    C -- No --> D[Return validation or rate-limit error]
    C -- Yes --> E[Look up active account]
    E -- Missing or inactive --> F[Return generic success; do not send email]
    E -- Active --> G[Generate random reset token]
    G --> H[Store SHA-256 hash with 30-minute expiry]
    G --> I[Build reset link with raw token]
    I --> J[Call Resend emails.send]
    J --> K{Resend accepted?}
    K -- No --> L[Log failure and remove reset token]
    L --> M[Return generic success]
    K -- Yes --> N[Log Resend email ID]
    N --> O[Return generic success]
    N --> P[Resend delivers to recipient mail server]
    P --> Q[Mail provider chooses Inbox, Spam, or another folder]

    R[Customer opens reset link] --> S[Submit token and new password]
    S --> T[Hash token and find matching unexpired record]
    T --> U{Valid and unused?}
    U -- No --> V[Return invalid or expired link]
    U -- Yes --> W[Transactionally consume token]
    W --> X[Update password hash]
    X --> Y[Revoke refresh tokens]
    Y --> Z[Return password reset success]
```

The raw token exists only in the email link and the browser request. The database stores its hash. Resend acceptance confirms the send request was accepted; the mail provider controls final inbox placement.

## Configuration

Required backend variables:

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend sending-only API key. Keep it server-side. |
| `EMAIL_FROM` | Sender display name and address. For production, use an address on a domain verified in Resend. |
| `FRONTEND_URL` | Frontend origin used to construct reset links, including `http://` or `https://`. |

For host development, set these in `backend/.env.local`. For local Compose, set them in `backend/.env.docker`. Production Compose reads them from the deployment environment file used with `--env-file`.

## Production setup with Resend

1. Create or sign in to a Resend account and add the domain you will send from. Use a domain or subdomain you control, such as `mail.example.com` or `example.com`.
2. In Resend, open the domain's DNS setup and add the records it gives you at your DNS provider. Resend may show SPF, DKIM, and return-path records; copy the values from your own Resend dashboard because they are specific to the domain and account. Wait for Resend to show the domain as verified before sending production mail. Add a DMARC policy for the domain as part of your email-domain setup, following your organization's policy.
3. Create a sending API key in Resend. Give it only the permissions this app needs and scope it to the verified domain if Resend offers that option. Store the key in deployment secrets or the untracked `.env.production` file; never put it in frontend configuration or commit it.
4. Set the email values in `.env.production` alongside the other values required by `docker-compose.prod.yml`:

   ```env
   FRONTEND_URL=https://shop.example.com
   RESEND_API_KEY=re_your_production_key
   EMAIL_FROM="Komorebi Gift Atelier <no-reply@mail.example.com>"
   ```

   `EMAIL_FROM` must use the verified sending domain. `FRONTEND_URL` must be the public HTTPS origin customers use, with no path suffix, so the emailed link opens the deployed reset page.
5. Deploy using the production Compose files and the same environment file. The production Compose configuration requires all three email values and injects them into the backend container:

   ```bash
   docker compose --env-file .env.production \
     -f docker-compose.yml -f docker-compose.prod.yml \
     up --build -d
   ```

   If you change these values later, recreate the backend so it receives the new environment:

   ```bash
   docker compose --env-file .env.production \
     -f docker-compose.yml -f docker-compose.prod.yml \
     up -d --force-recreate backend
   ```

## Using password reset email

Customers open the deployed storefront's `/forgot-password` page and submit the email address on their account. The backend sends a reset link only for an active account. The customer opens that link, enters a new password on `/reset-password`, and submits it. The token works once and expires after 30 minutes. Repeated requests are subject to the cooldown and rate limit described above.

The API deliberately returns the same success response for known and unknown email addresses. A success message on the page means the request was accepted by the app; it does not prove Resend accepted or delivered a message. Check the backend log for the Resend email ID or provider error, then inspect that email in Resend.

After changing an env file, recreate the backend so Compose injects the new values:

```bash
docker compose up -d --force-recreate backend
```

Compose Watch syncs/rebuilds files according to the `develop.watch` rules, but it does not watch `backend/.env.docker` for environment updates. A changed package dependency requires a rebuild and a fresh backend `node_modules` volume:

```bash
docker compose up --build -d --force-recreate --renew-anon-volumes backend
```

## Testing and troubleshooting

The normal Playwright E2E suite uses a mock API, so it verifies the screens and request flow but does not send through Resend. For a real check:

1. Register an active account using an inbox you can access in the same database/environment.
2. Submit that address at `/forgot-password`.
3. Run `docker compose logs -f backend`. A successful API response logs `[email] Resend accepted password reset message` with the Resend email ID. Rejections and request failures have separate error logs.
4. In Resend, open **Emails** and inspect the email's event timeline. Search the recipient inbox, Spam/Junk, Promotions, and All Mail.

The public page says a reset link was sent even if the account does not exist or Resend fails. Use the backend log and Resend record to check the actual result.

Resend's `Delivered` event means the recipient mail server accepted the message; it does not guarantee Gmail placed it in the Inbox. Inspect the Delivered event details for the recipient server's reply. A new sending domain may also have little reputation, so check the sender/domain, DNS verification and SPF/DKIM status in Resend, Spam/Junk, and Gmail filters before retrying repeatedly.
