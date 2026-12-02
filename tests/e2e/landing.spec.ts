import { expect, test } from "@playwright/test";

test.describe("landing page (French browser)", () => {
  test.use({ locale: "fr-FR" });
  test("renders in French with both audience CTAs", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Les talents qui font vendre.",
    );
    await expect(page.getByRole("link", { name: /Je recrute des talents/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Je suis animateur·rice/ })).toBeVisible();
  });
});

test.describe("landing page (English browser)", () => {
  test.use({ locale: "en-GB" });
  test("negotiates English from Accept-Language", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Where talent meets commerce.",
    );
  });
});

test.describe("landing page", () => {
  test("defaults to French when the browser language is unsupported", async ({ browser }) => {
    const context = await browser.newContext({ locale: "de-DE" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await context.close();
  });

  test("switching language persists via cookie", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel(/Langue|Language/).selectOption("en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Where talent meets commerce.",
    );
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("every in-page link resolves to an existing target (no dead links)", async ({ page }) => {
    await page.goto("/");
    const hrefs = await page
      .locator('a[href^="#"]')
      .evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      await expect(page.locator(href!)).toHaveCount(1);
    }
  });

  test("sends baseline security headers", async ({ request }) => {
    const response = await request.get("/");
    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("theme toggle applies dark mode and survives reload", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("radio", { name: /Sombre|Dark/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("skip link moves focus to main content", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow checked on desktop");
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: /Aller au contenu|Skip to content/ });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test("unknown routes show the localized 404 page", async ({ page }) => {
    const response = await page.goto("/this-route-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
