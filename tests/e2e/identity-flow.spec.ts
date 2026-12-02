import { expect, test, type Browser, type Page } from "@playwright/test";
import { capturedLink, grantStaff } from "./support/db";

/**
 * Slice 1 end-to-end: talent and company registration, email verification, onboarding,
 * verification submission, staff review in the admin queue, and the resulting statuses.
 * Synthetic data only. French UI (launch locale).
 */
test.use({ locale: "fr-FR" });
test.describe.configure({ mode: "serial" });
test.skip(
  ({ isMobile }) => isMobile,
  "full flow runs on desktop; mobile layout covered by smoke tests",
);

const run = Date.now();
const PASSWORD = "e2e-correct-horse-battery";
const talent = { name: `Camille E2E ${run}`, email: `talent-${run}@example.test` };
const company = {
  name: `Studio E2E ${run}`,
  email: `company-${run}@example.test`,
  slug: `studio-e2e-${run}`,
};
const staff = { name: `Modération ${run}`, email: `staff-${run}@example.test` };

async function signUpAndVerify(
  browser: Browser,
  who: { name: string; email: string },
  as: "talent" | "company",
) {
  const context = await browser.newContext({ locale: "fr-FR" });
  const page = await context.newPage();
  await page.goto(`/sign-up?as=${as}`);
  await page.getByLabel("Nom complet").fill(who.name);
  await page.getByLabel("Adresse e-mail").fill(who.email);
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/check-email/);
  await page.goto(await capturedLink(who.email, "verify-email"));
  await expect(page).toHaveURL(/\/onboarding/);
  return page;
}

async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

let talentPage: Page;
let companyPage: Page;

test("talent signs up, verifies email, completes and submits a profile", async ({ browser }) => {
  talentPage = await signUpAndVerify(browser, talent, "talent");
  await expect(talentPage.getByRole("radio", { name: /Je suis un talent/ })).toBeChecked();
  await talentPage.getByRole("button", { name: "Continuer" }).click();
  await expect(talentPage).toHaveURL(/\/onboarding\/talent$/);

  await talentPage.getByRole("button", { name: "Envoyer pour validation" }).click();
  await expect(
    talentPage.getByRole("alert").filter({ hasText: "Complète les champs obligatoires" }),
  ).toBeVisible();

  await talentPage.getByLabel("Nom affiché").fill(talent.name);
  await talentPage.getByLabel("Accroche").fill("Animatrice beauté FR/EN");
  await talentPage.getByLabel("Présentation").fill("Cinq ans de lives soin et maquillage.");
  await talentPage.getByLabel("Date de naissance").fill("1994-05-20");
  await talentPage.getByLabel("Ville").fill("Lyon");
  await talentPage.getByLabel("Pays").selectOption("FR");
  await talentPage.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  await expect(
    talentPage.getByRole("status").filter({ hasText: "Brouillon enregistré" }),
  ).toBeVisible();

  await talentPage.getByRole("button", { name: "Envoyer pour validation" }).click();
  await expect(talentPage).toHaveURL(/\/talent-app$/);
  await expect(talentPage.getByText("Envoyé", { exact: true })).toBeVisible();
});

test("company signs up, creates a workspace and submits verification", async ({ browser }) => {
  companyPage = await signUpAndVerify(browser, company, "company");
  await expect(
    companyPage.getByRole("radio", { name: /Je représente une entreprise/ }),
  ).toBeChecked();
  await companyPage.getByRole("button", { name: "Continuer" }).click();
  await companyPage.getByLabel("Nom de l'entreprise ou de l'agence").fill(company.name);
  await companyPage.getByLabel("Adresse de l'espace").fill(company.slug);
  await companyPage.getByRole("button", { name: "Créer l'espace" }).click();
  await expect(companyPage).toHaveURL(new RegExp(`/company/${company.slug}$`));
  await expect(companyPage.getByText("Non vérifiée", { exact: true })).toBeVisible();

  await companyPage.getByLabel("Raison sociale").fill(`${company.name} SAS`);
  await companyPage.getByLabel("SIREN").fill("123 456 789");
  await companyPage.getByLabel("Secteur").fill("Beauté");
  await companyPage.getByLabel("Effectif").selectOption("11_50");
  await companyPage.getByRole("button", { name: "Envoyer pour vérification" }).click();
  await expect(companyPage.getByText("SIREN invalide.")).toBeVisible();

  await companyPage.getByLabel("SIREN").fill("732 829 320");
  await companyPage.getByRole("button", { name: "Envoyer pour vérification" }).click();
  await expect(companyPage.getByText("Vérification en cours", { exact: true })).toBeVisible();
});

test("non-staff users cannot see the admin area", async () => {
  const response = await talentPage.goto("/admin");
  expect(response?.status()).toBe(404);
});

test("a moderator approves the talent and verifies the company", async ({ browser }) => {
  const page = await signUpAndVerify(browser, staff, "talent");
  await grantStaff(staff.email, "moderator");
  await signIn(page, staff.email);
  await page.goto("/admin");

  await page.getByRole("link", { name: `Ouvrir — ${talent.name}` }).click();
  await page.getByRole("button", { name: "Prendre en charge" }).click();
  await expect(page.getByText("Pris en charge")).toBeVisible();
  await page.getByRole("combobox", { name: "Décision" }).selectOption("approve");
  await page.getByRole("combobox", { name: "Motif" }).selectOption("meets_criteria");
  await page.getByRole("button", { name: "Enregistrer la décision" }).click();
  await expect(page.getByText(/Décision enregistrée\. Approuvé/)).toBeVisible();

  await page.goto("/admin?queue=companies");
  await page.getByRole("link", { name: `Ouvrir — ${company.name}` }).click();
  await page.getByRole("combobox", { name: "Décision" }).selectOption("verify");
  await page.getByRole("combobox", { name: "Motif" }).selectOption("registry_confirmed");
  await page.getByRole("button", { name: "Enregistrer la décision" }).click();
  await expect(page.getByText(/Décision enregistrée\. Approuvé/)).toBeVisible();
});

test("talent and company see their new statuses", async () => {
  await talentPage.goto("/talent-app");
  await expect(talentPage.getByText("Validé", { exact: true })).toBeVisible();
  await companyPage.goto(`/company/${company.slug}`);
  await expect(companyPage.getByText("Vérifiée", { exact: true })).toBeVisible();
});

test("signed-out visitors are redirected to sign-in from app routes", async ({ page }) => {
  await page.goto("/talent-app");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Ftalent-app/);
});
