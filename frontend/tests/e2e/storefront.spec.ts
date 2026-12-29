import { expect, test } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  await request.post("http://127.0.0.1:5051/__reset");
});

test("shows products from the catalog API instead of demo fallback items", async ({ page }) => {
  await page.goto("/products");
  await expect(page.getByText("Sakura Notebook", { exact: true })).toBeVisible();
  await expect(page.getByText("Velvet Bunny Companion")).toHaveCount(0);
});

test("homepage features real catalog data without demo reviews or a dead signup form", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Sakura Notebook", { exact: true })).toHaveCount(2);
  await expect(page.getByText("Velvet Bunny Companion")).toHaveCount(0);
  await expect(page.getByText("Join our Atelier Circle")).toHaveCount(0);
  await expect(page.getByText("The attention to detail in every plushie is simply breathtaking.")).toHaveCount(0);
});

test("a signed-in customer can add a product and change cart quantity", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Email" }).fill("customer@example.test");
  await page.getByRole("textbox", { name: "Password" }).fill("test-password");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/products");
  await page.getByRole("button", { name: "Add Sakura Notebook to cart" }).click();
  await page.goto("/cart");
  await expect(page.getByRole("heading", { name: "Sakura Notebook" })).toBeVisible();
  await page.getByRole("button", { name: "Increase quantity for Sakura Notebook" }).click();
  await expect(page.getByRole("article").getByText("2", { exact: true })).toBeVisible();
  await expect(page.getByRole("article").getByText(/4,800/)).toBeVisible();
});

test("customer accounts cannot open the admin dashboard", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Email" }).fill("customer@example.test");
  await page.getByRole("textbox", { name: "Password" }).fill("test-password");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Overview" })).toHaveCount(0);
});

test("admins can open the dashboard and see API-backed overview data", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Email" }).fill("admin@example.test");
  await page.getByRole("textbox", { name: "Password" }).fill("test-password");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
  await expect(page.getByText(/12,000/)).toBeVisible();
});

test("checkout explains that a saved delivery address is required", async ({ page }) => {
  await page.request.post("http://127.0.0.1:5051/__seed-cart");
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Email" }).fill("customer@example.test");
  await page.getByRole("textbox", { name: "Password" }).fill("test-password");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/payment");
  await expect(page.getByText("Add a saved address in your profile before continuing.")).toBeVisible();
});

test("account creation requires the password confirmation to match", async ({ page }) => {
  let registerRequested = false;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/auth/register")) registerRequested = true;
  });

  await page.goto("/register");
  await page.getByRole("textbox", { name: "Full Name" }).fill("E2E Customer");
  await page.getByRole("textbox", { name: "Email Address" }).fill("new-customer@example.test");
  await page.getByLabel("Password", { exact: true }).fill("StrongPassword123");
  await page.getByLabel("Confirm Password", { exact: true }).fill("DifferentPassword123");
  await page.getByRole("button", { name: "Create Account" }).click();

  await expect(page.getByText("Passwords do not match.", { exact: true })).toBeVisible();
  expect(registerRequested).toBe(false);
});

test("customer can request a reset link without exposing whether the email exists", async ({ page, request }) => {
  await page.goto("/forgot-password");
  await page.getByRole("textbox", { name: "Email address" }).fill("customer@example.test");
  await page.getByRole("button", { name: "Send reset link" }).click();

  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  await expect(page.getByText(/If an account exists for customer@example\.test/)).toBeVisible();
  const recorded = await request.get("http://127.0.0.1:5051/__password-reset-requests");
  await expect(await recorded.json()).toEqual(["customer@example.test"]);
});

test("customer can set and confirm a new password from a reset link", async ({ page }) => {
  await page.goto(`/reset-password?token=${"a".repeat(64)}`);
  await page.getByRole("textbox", { name: "New password" }).fill("NewPassword123");
  await page.getByRole("textbox", { name: "Confirm password" }).fill("NewPassword123");
  await page.getByRole("button", { name: "Update password" }).click();

  await expect(page.getByRole("heading", { name: "Password updated" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("You can now sign in");
});

test("reset form rejects mismatched passwords", async ({ page }) => {
  await page.goto(`/reset-password?token=${"b".repeat(64)}`);
  await page.getByRole("textbox", { name: "New password" }).fill("NewPassword123");
  await page.getByRole("textbox", { name: "Confirm password" }).fill("OtherPassword123");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Passwords do not match.", { exact: true })).toBeVisible();
});
