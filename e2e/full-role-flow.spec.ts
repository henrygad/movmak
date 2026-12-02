import { loadEnvConfig } from "@next/env";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { hashInvitationToken } from "../src/lib/auth/invitations";
import { createIdempotentVisitQrCredential } from "../src/lib/visits/idempotency";

loadEnvConfig(process.cwd());

const baseUrl = "http://localhost:3000";
const phoneOtp = process.env.MOVMAK_E2E_PHONE_OTP;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

test.skip(!phoneOtp || !supabaseUrl || !serviceRoleKey, "Local E2E credentials are required.");

async function phoneLogin(page: Page, role: "resident" | "security", phone: string) {
  await page.goto(`${baseUrl}/login/${role}`);
  await page.getByLabel("Nigerian phone number").fill(phone);
  await page.getByRole("button", { name: "Send sign-in code" }).click();
  await expect(page.getByLabel("Verification code")).toBeVisible();
  await page.getByLabel("Verification code").fill(phoneOtp ?? "");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`/app/${role === "resident" ? "resident" : "security"}$`), { timeout: 20_000 });
}

function watchForBrowserErrors(page: Page, label: string, errors: string[]) {
  page.on("pageerror", (error) => errors.push(`${label} page error: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${label} console error: ${message.text()}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 500) errors.push(`${label} ${response.status()}: ${response.url()}`);
  });
}

async function expectNoHorizontalOverflow(page: Page) {
  const sizes = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  expect(sizes.content).toBeLessThanOrEqual(sizes.viewport + 1);
}

test("administrator, resident, visitor, and Security complete one local gate flow", async ({ browser }) => {
  const service = createClient(supabaseUrl ?? "", serviceRoleKey ?? "", { auth: { persistSession: false } });
  const { data: memberships, error: membershipError } = await service
    .from("organization_memberships")
    .select("id,user_id,organization_id,role,status")
    .eq("status", "active");
  expect(membershipError).toBeNull();

  const adminMembership = memberships?.find((membership) => membership.role === "admin");
  const residentMembership = memberships?.find((membership) => membership.role === "host");
  const securityMembership = memberships?.find((membership) => membership.role === "security");
  expect(adminMembership).toBeTruthy();
  expect(residentMembership).toBeTruthy();
  expect(securityMembership).toBeTruthy();
  expect(new Set([adminMembership?.organization_id, residentMembership?.organization_id, securityMembership?.organization_id]).size).toBe(1);

  const { data: authData, error: authError } = await service.auth.admin.listUsers({ page: 1, perPage: 1000 });
  expect(authError).toBeNull();
  const users = new Map(authData.users.map((user) => [user.id, user]));
  const admin = users.get(adminMembership?.user_id ?? "");
  const resident = users.get(residentMembership?.user_id ?? "");
  const security = users.get(securityMembership?.user_id ?? "");
  expect(admin?.email).toBeTruthy();
  expect(resident?.phone).toBeTruthy();
  expect(security?.phone).toBeTruthy();
  expect(security?.email).toBeTruthy();

  const adminContext = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const residentContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const visitorContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const securityContext = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true });
  const adminPage = await adminContext.newPage();
  const residentPage = await residentContext.newPage();
  const visitorPage = await visitorContext.newPage();
  const securityPage = await securityContext.newPage();
  const browserErrors: string[] = [];
  watchForBrowserErrors(adminPage, "Administrator", browserErrors);
  watchForBrowserErrors(residentPage, "Resident", browserErrors);
  watchForBrowserErrors(visitorPage, "Visitor", browserErrors);
  watchForBrowserErrors(securityPage, "Security", browserErrors);

  try {
    const { data: linkData, error: linkError } = await service.auth.admin.generateLink({
      type: "magiclink",
      email: admin?.email ?? "",
    });
    expect(linkError).toBeNull();
    const adminTokenHash = linkData.properties?.hashed_token ?? "";
    expect(adminTokenHash).not.toBe("");
    await adminPage.goto(`${baseUrl}/auth/confirm?token_hash=${encodeURIComponent(adminTokenHash)}&type=magiclink&next=/app/admin`);
    await expect(adminPage).toHaveURL(/\/app\/admin$/, { timeout: 20_000 });
    await expect(adminPage.getByRole("heading", { name: "Good to see you" })).toBeVisible();
    const adminNavigation = adminPage.getByRole("navigation", { name: "admin navigation" });
    await adminNavigation.getByRole("link", { name: "More" }).click();
    await adminPage.getByRole("link", { name: /Resident access/ }).click();
    await expect(adminPage.getByRole("heading", { name: "Resident access", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(adminPage.getByRole("heading", { name: "Organization gates" })).toBeVisible();

    await phoneLogin(residentPage, "resident", resident?.phone ?? "");
    await residentPage.goto(`${baseUrl}/app/host`);
    await expect(residentPage.getByRole("heading", { name: "Your gate pass" })).toBeVisible();
    await expectNoHorizontalOverflow(residentPage);

    const familyPhone = `0802${Date.now().toString().slice(-7)}`;
    await residentPage.goto(`${baseUrl}/app/resident/family`);
    await expect(residentPage.getByRole("heading", { name: "Family members" })).toBeVisible();
    const familyForm = residentPage.locator("form").filter({ has: residentPage.getByRole("heading", { name: "Add a household member" }) });
    await familyForm.getByLabel("Full name").fill("Movmak Demo Family Member");
    await familyForm.getByLabel("Nigerian phone number").fill(familyPhone);
    await familyForm.getByRole("button", { name: "Create family invitation" }).click();
    await expect(familyForm.getByText("Family invitation created. Copy and send this private link now.")).toBeVisible({ timeout: 20_000 });
    const familyInvitationCard = residentPage.locator("section").filter({ has: residentPage.getByRole("heading", { name: "Invitations" }) }).locator("div.rounded-xl").filter({ hasText: "Movmak Demo Family Member" });
    await expect(familyInvitationCard.getByText("created", { exact: true })).toBeVisible();
    await familyInvitationCard.getByRole("button", { name: "Revoke" }).click();
    await expect(familyInvitationCard.getByText("revoked", { exact: true })).toBeVisible({ timeout: 20_000 });

    await residentPage.goto(`${baseUrl}/app/host`);

    const invitationSection = residentPage.locator("section").filter({ has: residentPage.getByRole("heading", { name: "Visitor invitation and verification code" }) });
    await invitationSection.getByLabel("Reason for visit").selectOption("Social visit");
    await invitationSection.getByLabel("Maximum companions").fill("2");
    const invitationLinkText = invitationSection.getByText("Visitor invitation link", { exact: true }).locator("xpath=following-sibling::p[1]");
    const previousInvitationUrl = await invitationLinkText.isVisible().then(async (visible) => visible ? (await invitationLinkText.textContent())?.trim() ?? null : null);
    const getCredentialsButton = invitationSection.getByRole("button", { name: /Get invitation and code|Replace link and code/ });
    await getCredentialsButton.click();
    if (await residentPage.getByRole("dialog").isVisible().catch(() => false)) {
      await residentPage.getByRole("button", { name: "Replace them" }).click();
    }
    await expect(invitationSection.getByText("Visitor invitation link", { exact: true })).toBeVisible();
    await expect(getCredentialsButton).toBeEnabled({ timeout: 20_000 });
    if (previousInvitationUrl) await expect(invitationLinkText).not.toHaveText(previousInvitationUrl, { timeout: 20_000 });
    const invitationUrl = (await invitationLinkText.textContent())?.trim() ?? "";
    expect(invitationUrl).toContain("/visit/register?token=");
    const issuedInvitationToken = new URL(invitationUrl).searchParams.get("token") ?? "";
    const { data: issuedInvitation, error: issuedInvitationError } = await service
      .from("invitation_credentials")
      .select("expires_at,revoked_at,consumed_at,purpose,max_companion_count")
      .eq("token_hash", hashInvitationToken(issuedInvitationToken))
      .maybeSingle();
    expect(issuedInvitationError).toBeNull();
    expect(issuedInvitation).toBeTruthy();
    expect(issuedInvitation?.revoked_at).toBeNull();
    expect(issuedInvitation?.consumed_at).toBeNull();
    expect(Date.parse(issuedInvitation?.expires_at ?? "")).toBeGreaterThan(Date.now());
    expect(issuedInvitation?.purpose).toBe("Social visit");
    expect(issuedInvitation?.max_companion_count).toBe(2);

    await visitorPage.goto(invitationUrl);
    await expect(visitorPage.getByRole("heading", { name: "Register your visit" })).toBeVisible();
    await expectNoHorizontalOverflow(visitorPage);
    const visitorIdempotencyKey = await visitorPage.locator('input[name="idempotencyKey"]').inputValue();
    const visitorPhone = "+2348035550199";
    await visitorPage.getByLabel("Full name").fill("Movmak Local Flow Visitor");
    await visitorPage.getByLabel("Phone number", { exact: true }).fill(visitorPhone);
    await visitorPage.getByLabel("Companions").fill("1");
    await visitorPage.getByRole("button", { name: "Confirm and get QR" }).click();
    await visitorPage.getByLabel("Enter the phone number again").fill(visitorPhone);
    await visitorPage.getByRole("button", { name: "Confirm and get QR" }).last().click();
    await expect(visitorPage.getByRole("heading", { name: "Your visit QR is ready" })).toBeVisible({ timeout: 20_000 });
    const visitReference = (await visitorPage.getByText(/Visit ID/).locator("strong").textContent())?.trim() ?? "";
    expect(visitReference).toMatch(/^VIS-\d{4}-\d{6}$/);

    const invitationToken = new URL(invitationUrl).searchParams.get("token") ?? "";
    const visitQr = createIdempotentVisitQrCredential(
      serviceRoleKey ?? "",
      `public:${hashInvitationToken(invitationToken)}`,
      visitorIdempotencyKey,
    ).payload;

    const suffix = Date.now().toString().slice(-7);
    const plate = `MVK${suffix}`;
    await residentPage.goto(`${baseUrl}/app/resident/vehicles`);
    const vehicleForm = residentPage.locator("form").filter({ has: residentPage.getByRole("heading", { name: "Add a vehicle" }) });
    await vehicleForm.getByLabel("Plate number").fill(plate);
    await vehicleForm.getByLabel("Vehicle type").selectOption("car");
    await vehicleForm.getByLabel("Make").fill("Toyota");
    await vehicleForm.getByLabel("Model").fill("Corolla");
    await vehicleForm.getByLabel("Colour").fill("Silver");
    await vehicleForm.getByRole("button", { name: "Submit vehicle" }).click();
    await expect(residentPage.getByText("Vehicle submitted for physical verification.")).toBeVisible({ timeout: 20_000 });

    await residentPage.goto(`${baseUrl}/app/host`);
    const passSection = residentPage.locator("section").filter({ has: residentPage.getByRole("heading", { name: "Your gate pass" }) });
    await expect(passSection.getByText("Four-digit gate code", { exact: true })).toBeVisible();
    const residentCodeDisplay = passSection.getByText("Four-digit gate code", { exact: true }).locator("xpath=following-sibling::p[1]");
    await expect(residentCodeDisplay).toHaveText(/^\d{4}$/, { timeout: 20_000 });
    const residentCode = (await residentCodeDisplay.textContent())?.trim() ?? "";
    expect(residentCode).toMatch(/^\d{4}$/);

    const { data: securityLink, error: securityLinkError } = await service.auth.admin.generateLink({
      type: "magiclink",
      email: security?.email ?? "",
    });
    expect(securityLinkError).toBeNull();
    const securityTokenHash = securityLink.properties?.hashed_token ?? "";
    expect(securityTokenHash).not.toBe("");
    await securityPage.goto(`${baseUrl}/auth/confirm?token_hash=${encodeURIComponent(securityTokenHash)}&type=magiclink&next=/app/security`);
    await expect(securityPage).toHaveURL(/\/app\/security$/, { timeout: 20_000 });
    await expectNoHorizontalOverflow(securityPage);
    await securityPage.goto(`${baseUrl}/app/security/resident-access`);
    await securityPage.getByLabel("Four-digit resident gate code").fill(residentCode);
    await securityPage.getByRole("button", { name: "Verify code" }).click();
    await expect(securityPage.getByText("Verified resident account")).toBeVisible({ timeout: 20_000 });
    await securityPage.getByLabel(/Security review note/).fill("Automated local flow after an earlier partial test run.");
    await securityPage.getByRole("button", { name: "Record entering" }).click();
    await securityPage.getByRole("button", { name: "Confirm gate action" }).click();
    await expect(securityPage.getByText("Resident entry recorded.")).toBeVisible({ timeout: 20_000 });

    await securityPage.goto(`${baseUrl}/app/security/vehicles`);
    const vehicleCard = securityPage.locator("article").filter({ hasText: plate });
    await expect(vehicleCard).toBeVisible();
    await vehicleCard.getByRole("button", { name: "Verify physically" }).click();
    await securityPage.getByRole("button", { name: "Confirm verification" }).click();
    await expect(vehicleCard.getByText("verified", { exact: true })).toBeVisible({ timeout: 20_000 });

    await securityPage.goto(`${baseUrl}/app/security/scan`);
    await securityPage.getByLabel("Manual QR value").fill(visitQr);
    await securityPage.getByRole("button", { name: "Verify QR" }).click();
    await expect(securityPage.getByText("Verified visit")).toBeVisible({ timeout: 20_000 });
    await securityPage.getByLabel("In a vehicle").check();
    await securityPage.getByRole("button", { name: "Allow entry" }).click();
    await securityPage.getByRole("button", { name: "Confirm action" }).click();
    await expect(securityPage.getByText(`${visitReference} checked in.`)).toBeVisible({ timeout: 20_000 });

    await securityPage.getByLabel("Manual QR value").fill(visitQr);
    await securityPage.getByRole("button", { name: "Verify QR" }).click();
    await expect(securityPage.getByRole("button", { name: "Check visitor out" })).toBeVisible({ timeout: 20_000 });
    await securityPage.getByRole("button", { name: "Check visitor out" }).click();
    await securityPage.getByRole("button", { name: "Confirm action" }).click();
    await expect(securityPage.getByText(`${visitReference} checked out.`)).toBeVisible({ timeout: 20_000 });

    await adminPage.goto(`${baseUrl}/app/admin/visits?query=${encodeURIComponent(visitReference)}`);
    const completedVisitRow = adminPage.getByRole("link", { name: `Open visit ${visitReference}` });
    await expect(completedVisitRow.getByText(visitReference, { exact: true })).toBeVisible();
    await expect(completedVisitRow.getByText("left", { exact: true })).toBeVisible();
    await adminPage.goto(`${baseUrl}/app/admin/resident-access`);
    await expect(adminPage.getByText(plate)).toBeVisible();
    await expect(adminPage.getByText("Recorded inside", { exact: true })).toBeVisible();
    expect(browserErrors).toEqual([]);
  } finally {
    await Promise.all([adminContext.close(), residentContext.close(), visitorContext.close(), securityContext.close()]);
  }
});
