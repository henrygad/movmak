import { expect, test } from "@playwright/test";

const publicRoutes = [
  "/",
  "/login",
  "/signup/admin",
  "/signup/resident",
  "/signup/security",
  "/visit/register?token=invalid",
] as const;

for (const viewport of [
  { name: "small phone", width: 360, height: 740 },
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
] as const) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const route of publicRoutes) {
      test(`${route} has no horizontal overflow`, async ({ page }) => {
        const runtimeErrors: string[] = [];
        page.on("pageerror", (error) => runtimeErrors.push(error.message));
        await page.goto(`http://localhost:3000${route}`);
        await expect(page.locator("body")).toBeVisible();
        const sizes = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
        }));
        expect(sizes.content).toBeLessThanOrEqual(sizes.viewport);
        expect(runtimeErrors).toEqual([]);
      });
    }
  });
}

test("invalid invitation provides a clear mobile error state", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("http://localhost:3000/visit/register?token=invalid");
  await expect(page.getByRole("heading", { name: "Invitation unavailable" })).toBeVisible();
  await expect(page.getByText(/missing, expired, used, or revoked/i)).toBeVisible();
});
