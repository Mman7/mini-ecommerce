import express, { type Express } from "express";
import mainRouter from "./routes.js";
import cookieParser from "cookie-parser";
import path from "node:path";
import "./configs/configs.js";
import { stripeWebhook } from "./modules/payment/payment.controller.ts";
import { releaseExpiredReservations } from "./modules/payment/payment.service.ts";
import { rateLimit } from "express-rate-limit";

const app: Express = express();
const port = process.env.PORT || 5000;
// Trust the configured proxy hops so Express can read the real client IP for rate limiting.
app.set(
  "trust proxy",
  process.env.TRUST_PROXY_HOPS ? Number(process.env.TRUST_PROXY_HOPS) : 1,
);

// Used by Docker and deployment health checks without requiring authentication.
app.get("/healthz", (_req, res) => res.sendStatus(200));

// Stripe verifies the signature against the exact request bytes, so register this
// before express.json() parses the body.
app.post(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  stripeWebhook,
);

// Use the configured persistent upload path, or default to ../uploads for local development.
const uploadDir =
  process.env.UPLOAD_DIR || path.resolve(process.cwd(), "..", "uploads");

// Hide the Express signature and add baseline browser security headers to responses.
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  if (process.env.NODE_ENV === "production") {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }
  next();
});

// Apply a process-local limit to all API and static-file requests.
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
);

// Parse request state before mounting routes and static uploaded files.
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/uploads", express.static(uploadDir));

// Reject unsupported body types early; JSON and multipart are used by the API.
app.use((req, res, next) => {
  if (
    ["POST", "PUT", "PATCH"].includes(req.method) &&
    req.is(["application/json", "multipart/form-data"]) === false
  ) {
    return res.status(415).json({
      message: "Content-Type must be application/json ",
    });
  }

  next();
});

// Mount feature routes under the shared API prefix.
app.use("/api", mainRouter);

// Start accepting requests after middleware and routes are registered.
app.listen(port, () => {
  console.log(`⚡️[server]: Server is running at http://localhost:${port}`);
});

// Periodically release expired checkout reservations so their stock becomes available.
// unref() lets the process exit normally if this timer is the only active handle.
const reservationCleanup = setInterval(() => {
  void releaseExpiredReservations().catch((error) => {
    console.error("Checkout reservation cleanup failed", error);
  });
}, 60 * 1000);
reservationCleanup.unref();
