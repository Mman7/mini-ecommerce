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
