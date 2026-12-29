import { createServer } from "node:http";

const port = 5051;
const product = {
  productId: 1,
  name: "Sakura Notebook",
  slug: "sakura-notebook",
  sku: "NOTE-001",
  description: "A test product for browser checks.",
  price: 2400,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  isActive: true,
  productImages: [
    {
      url: "/default-img.svg",
      altText: "Sakura Notebook",
      isThumbnail: true,
      sortOrder: 0,
    },
  ],
  category: { categoryId: 1, name: "Stationery" },
  stock: 8,
};
const users = {
  customer: {
    userId: "e2e-customer",
    name: "Test Customer",
    email: "customer@example.test",
    role: "USER",
    deliveryAddress: null,
    phoneNumber: null,
  },
  admin: {
    userId: "e2e-admin",
    name: "Test Admin",
    email: "admin@example.test",
    role: "ADMIN",
    deliveryAddress: null,
    phoneNumber: null,
  },
};

let carts = new Map();
let nextCartItemId = 1;
let passwordResetRequests = [];

function getSession(request) {
  const cookie = request.headers.cookie ?? "";
  const match = cookie.match(/e2e_session=(customer|admin)/);
  return match?.[1] ?? null;
}

function cartFor(role) {
  return carts.get(role) ?? { userId: users[role].userId, items: [] };
}

function send(response, status, body, headers = {}) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    ...headers,
  });
  response.end(JSON.stringify(body));
}

async function readBody(request) {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${port}`);
  const path = url.pathname.replace(/^\/api/, "");
  const method = request.method ?? "GET";
  const role = getSession(request);

  if (path === "/__reset" && method === "POST") {
    carts = new Map();
    nextCartItemId = 1;
    passwordResetRequests = [];
    return send(response, 200, { message: "Reset" });
  }
  if (path === "/__password-reset-requests" && method === "GET") {
    return send(response, 200, passwordResetRequests);
  }
  if (path === "/__seed-cart" && method === "POST") {
    carts.set("customer", {
      userId: users.customer.userId,
      items: [{ id: "seed-cart-item", productId: product.productId, quantity: 1, product }],
    });
    return send(response, 200, { message: "Seeded" });
  }
  if (path === "/healthz") {
    response.writeHead(200);
    response.end("ok");
    return;
  }
  if (path === "/auth/login" && method === "POST") {
    const body = await readBody(request);
    const selectedRole = body.email === users.admin.email ? "admin" : "customer";
    send(
      response,
      200,
      { message: "Signed in", user: users[selectedRole] },
      { "set-cookie": `e2e_session=${selectedRole}; Path=/; HttpOnly; SameSite=Lax` },
    );
    return;
  }
  if (path === "/auth/register" && method === "POST") {
    send(
      response,
      201,
      { message: "Account created" },
      { "set-cookie": "e2e_session=customer; Path=/; HttpOnly; SameSite=Lax" },
    );
    return;
  }
  if (path === "/auth/forgot-password" && method === "POST") {
    const body = await readBody(request);
    passwordResetRequests.push(body.email);
    return send(response, 200, {
      message: "If an account exists for that email, a reset link has been sent.",
    });
  }
  if (path === "/auth/reset-password" && method === "POST") {
    const body = await readBody(request);
    if (!body.token) return send(response, 400, { message: "Invalid or expired reset link" });
    return send(response, 200, { message: "Password reset successfully" });
  }
  if (path === "/auth/logout" && method === "POST") {
    send(response, 200, { message: "Signed out" }, { "set-cookie": "e2e_session=; Path=/; Max-Age=0" });
    return;
  }
  if (path === "/users/me") {
    if (!role) return send(response, 401, { message: "User is not login" });
    return send(response, 200, { message: "User loaded", user: users[role] });
  }
  if (path === "/users/me/addresses") {
    if (!role) return send(response, 401, { message: "User is not login" });
    return send(response, 200, { addresses: [] });
  }
  if (path === "/categories") return send(response, 200, [{ categoryId: 1, name: "Stationery" }]);
  if (path === "/products/recommended") return send(response, 200, [product]);
  if (path === "/products" && method === "GET") {
    return send(response, 200, { items: [product], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } });
  }
  if (path === `/products/${product.slug}`) return send(response, 200, product);
  if (path === "/carts") {
    if (!role) return send(response, 401, { message: "User is not login" });
    if (method === "GET") return send(response, 200, cartFor(role));
    if (method === "POST") {
      const body = await readBody(request);
      const cart = cartFor(role);
      const existing = cart.items.find((item) => item.productId === body.item?.productId);
      if (existing) existing.quantity += body.item.quantity;
      else cart.items.push({ id: String(nextCartItemId++), productId: product.productId, quantity: body.item?.quantity ?? 1, product });
      carts.set(role, cart);
      return send(response, 200, { cart });
    }
  }
  const cartItemMatch = path.match(/^\/carts\/([^/]+)$/);
  if (cartItemMatch && role) {
    const cart = cartFor(role);
    if (method === "PATCH") {
      const body = await readBody(request);
      const item = cart.items.find((entry) => entry.id === cartItemMatch[1]);
      if (item) item.quantity = body.quantity;
      carts.set(role, cart);
      return send(response, 200, cart);
    }
    if (method === "DELETE") {
      cart.items = cart.items.filter((entry) => entry.id !== cartItemMatch[1]);
      carts.set(role, cart);
      return send(response, 200, { message: "Removed", cart });
    }
  }
  if (path.startsWith("/admin/") && (!role || role !== "admin")) {
    return send(response, 403, { message: "Forbidden" });
  }
  if (path === "/admin/overview") {
    return send(response, 200, {
      summary: { revenue: 12000, orders: 3, customers: 2, averageOrderValue: 4000 },
      previousSummary: { revenue: 0, orders: 0, averageOrderValue: 0 },
      catalog: { totalActiveProducts: 1, inStockProducts: 1 },
      revenueTrend: [], fulfillmentBreakdown: [], categoryRevenue: [],
      cohortMetrics: { repeatRate: 0, newCustomerRate: 0, estimatedClv: 0 },
      topProducts: [], recentOrders: [], lowStock: [],
    });
  }
  send(response, 404, { message: `No mock route for ${method} ${path}` });
});

server.listen(port, "127.0.0.1");

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
