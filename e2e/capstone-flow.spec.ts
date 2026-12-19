import { expect, test } from "@playwright/test";
import { execSync } from "node:child_process";

test("owner creates workspace and issue, invites a member, and member is denied admin tools", async ({ page }) => {
  execSync("npm run db:seed:e2e", { stdio: "inherit" });
  const password = process.env.E2E_TEST_PASSWORD ?? "orbitdesk-e2e-password";
  await page.goto("/login");
  await page.getByLabel("Email address").fill("owner@orbitdesk.test");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Continue with test account" }).click();
  await page.waitForURL(/\/app$/);

  await page.getByLabel("Workspace name").fill(`Capstone ${Date.now()}`);
  await page.getByRole("button", { name: "Create workspace" }).click();
  await page.waitForURL(/\/app\/[^/]+$/);
  const slug = new URL(page.url()).pathname.split("/").at(-1)!;

  await page.goto(`/app/${slug}/issues/new`);
  await page.getByLabel("Issue title").fill("Prepare launch checklist");
  await page.getByLabel("Description").fill("Confirm the release notes and rollout plan.");
  await page.getByRole("button", { name: "Create issue" }).click();
  await expect(page).toHaveURL(/\/app\/[^/]+\/issues\/[^/]+$/);
  await expect(page.getByRole("heading", { name: /Edit [A-Z]{4}-001/ })).toBeVisible();

  await page.goto(`/app/${slug}/issues`);
  await page.getByRole("link", { name: /Prepare launch checklist/ }).click();
  await page.getByLabel("Update status for CAPS-001").selectOption("IN_PROGRESS");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText("was updated");

  await page.goto(`/app/${slug}/settings/members`);
  await page.getByLabel("Email address").fill("member@orbitdesk.test");
  await page.getByLabel("Role").selectOption("MEMBER");
  await page.getByRole("button", { name: "Create invitation" }).click();
  await expect(page.getByRole("status")).toContainText("Invitation created");
  const inviteHref = await page.locator(".notice a").getAttribute("href");
  const invitePath = inviteHref ? new URL(inviteHref, page.url()).pathname : null;
  expect(invitePath).toMatch(/^\/invite\//);

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto(`/login?callbackUrl=${encodeURIComponent(invitePath!)}`);
  await page.getByLabel("Email address").fill("member@orbitdesk.test");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Continue with test account" }).click();
  await page.waitForURL(/\/invite\//);
  await page.getByRole("button", { name: "Accept invitation" }).click();
  await page.waitForURL(new RegExp(`/app/${slug}$`));

  await page.goto(`/app/${slug}/settings/api-keys`);
  await expect(page.getByText("Admin access required")).toBeVisible();
  await page.goto(`/app/${slug}/audit`);
  await page.waitForURL(new RegExp(`/app/${slug}$`));
  await page.goto("/app/isolated-workspace/issues");
  await page.waitForURL(new RegExp(`/app/${slug}$`));
});

test("public marketing pages and sign-in page render", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Make good work move/ })).toBeVisible();
  await page.goto("/pricing");
  await expect(page.getByRole("heading", { name: /Room to do your best work/ })).toBeVisible();
  await page.goto("/docs");
  await expect(page.getByRole("heading", { name: /A clear place to begin/ })).toBeVisible();
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible();
});
