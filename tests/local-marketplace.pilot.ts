import { expect, test, type APIRequestContext } from "@playwright/test";
import type { Listing, Session } from "../../vellure-backend/local-pilot/models";
import { randomUUID } from "node:crypto";

const API = "http://127.0.0.1:4100/api";
async function vendorListing(request: APIRequestContext, label: string) {
  const sessionResponse = await request.post(API + "/session", { data: { role: "vendor" } });
  expect(sessionResponse.ok()).toBeTruthy();
  const { data: session } = await sessionResponse.json() as { data: Session };
  const headers = { Authorization: "Bearer " + session.token };
  const filesResponse = await request.get(API + "/vendor/photo-library", { headers });
  expect(filesResponse.ok()).toBeTruthy();
  const { data: files } = await filesResponse.json() as { data: string[] };
  expect(new Set(files).size).toBeGreaterThanOrEqual(5);
  const response = await request.post(API + "/vendor/listings", { headers, data: {
    title: "Admin smoke " + label + " " + randomUUID().slice(0, 7),
    description: "Fictional service for the local acceptance test.",
    city: "Patiala", categoryId: "havan", pricePaise: 1200000, photos: files.slice(0, 5),
  } });
  expect(response.ok()).toBeTruthy();
  const { data: listing } = await response.json() as { data: Listing };
  return listing;
}

test("local admin approves or rejects actual vendor records", async ({ page, request }) => {
  const approved = await vendorListing(request, "approve");
  const rejected = await vendorListing(request, "reject");
  const publicBefore = await request.get(API + "/listings?categoryId=havan&city=Patiala");
  expect(await publicBefore.text()).not.toContain(approved.id);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/local-marketplace");
  await expect(page.getByText("LOCAL TEST", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Open admin workspace" }).click();
  await expect(page.getByRole("heading", { name: "Vendor approvals" })).toBeVisible();
  const first = page.getByRole("region", { name: approved.title });
  await expect(first.getByRole("img")).toHaveCount(5);
  await expect.poll(async () => first.getByRole("img").evaluateAll((images) => images.filter((el) => (el as HTMLImageElement).naturalWidth > 0).length)).toBe(5);
  await expect(first).toContainText("₹12,000");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await first.getByRole("button", { name: "Approve listing" }).click();
  await page.getByRole("button", { name: "Confirm approval" }).click();
  await expect(page.getByText(approved.title + " approved. Customers can now see this listing.")).toBeVisible();

  const second = page.getByRole("region", { name: rejected.title });
  await second.getByRole("button", { name: "Reject listing" }).click();
  await page.getByRole("button", { name: "Confirm rejection" }).click();
  await expect(page.getByText(rejected.title + " rejected. It remains hidden from customers.")).toBeVisible();
  const publicAfter = await request.get(API + "/listings?categoryId=havan&city=Patiala");
  const publicText = await publicAfter.text();
  expect(publicText).toContain(approved.id);
  expect(publicText).not.toContain(rejected.id);

  await page.getByRole("button", { name: "Event categories", exact: true }).click();
  await expect(page.getByText("Havan", { exact: true })).toBeVisible();
  await expect(page.getByText("Coming Soon", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Requests & bookings", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Requests & bookings", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "What We Can Do Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "What We Can Do Next", exact: true })).toBeVisible();
});



test("admin isolates the shared wedding and combines vendor and function filters", async ({ page, request }) => {
  const weddingId = process.env.VELLURE_ADMIN_WEDDING_ID;
  test.skip(!weddingId, "Set VELLURE_ADMIN_WEDDING_ID to the id from the local wedding fixture report.");
  const authorization = await request.post(API + "/session", { data: { role: "admin" } });
  expect(authorization.ok()).toBeTruthy();
  const { data: session } = await authorization.json() as { data: Session };
  const headers = { Authorization: "Bearer " + session.token };
  const response = await request.get(API + "/admin/overview", { headers });
  expect(response.ok()).toBeTruthy();
  const { data } = await response.json() as { data: import("../src/features/local-marketplace/client").Overview };
  const wedding = data.requests.filter((row) => row.weddingId === weddingId);
  expect(wedding).toHaveLength(18);
  expect(wedding.every((row) => row.status === "booked" && row.payment?.simulated)).toBeTruthy();
  const first = wedding.find((row) => row.listing.vendorId && row.functionId);
  if (!first?.listing.vendorId || !first.functionId) throw new Error("Missing fixture vendor or function");
  const different = data.listings.find((listing) => listing.vendorId !== first.listing.vendorId);
  if (!different) throw new Error("Expected listings from more than one vendor");
  await page.goto("/local-marketplace");
  await page.getByRole("button", { name: "Open admin workspace" }).click();
  await page.getByRole("combobox", { name: "Filter by vendor" }).selectOption(first.listing.vendorId);
  await page.getByRole("combobox", { name: "Filter by wedding function" }).selectOption(first.functionId);
  await expect(page.getByRole("region", { name: first.listing.title, exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: different.title, exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Requests & bookings" }).click();
  const group = page.getByRole("region", { name: "Wedding " + weddingId, exact: true });
  await expect(group).toContainText("18 requests");
  await expect(group).toContainText("18 booked");
  await expect(group.getByRole("heading", { name: first.listing.title, exact: true }).first()).toBeVisible();
  await expect(group.getByRole("heading", { level: 3 })).toHaveCount(4);
  if (data.requests.some((row) => !row.weddingId)) {
    await expect(page.getByRole("region", { name: "Standalone requests" })).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test("admin desktop and mobile presentation and navigation", async ({ page, request }) => {
  const created = await vendorListing(request, "control-audit");
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/local-marketplace", { timeout: 90_000 });
  await page.getByRole("button", { name: "Open admin workspace" }).click();
  const nav = page.getByRole("navigation", { name: "Local marketplace sections" });
  await expect(nav.getByRole("button", { name: "Vendor approvals", exact: true })).toHaveAttribute("aria-current", "page");
  for (const label of ["pending", "approved", "rejected", "All listings"]) {
    const filter = page.getByRole("button", { name: label, exact: true });
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "pending", exact: true }).click();
  await expect(page.getByText(/\d+ awaiting review/)).toBeVisible();
  await page.getByRole("button", { name: "Clear filters", exact: true }).click();
  await expect(page.getByRole("button", { name: "All listings", exact: true })).toHaveAttribute("aria-pressed", "true");
  const refresh = page.waitForResponse(r => r.url().endsWith("/api/admin/overview") && r.ok());
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await refresh;
  const listing = page.getByRole("region", { name: created.title, exact: true });
  await expect.poll(async () => listing.getByRole("img").evaluateAll((nodes) => nodes.every((node) => (node as HTMLImageElement).naturalWidth > 0))).toBe(true);
  for (let index = 1; index <= 5; index++) {
    const photo = listing.getByRole("link", { name: "Open listing photo " + index, exact: true });
    const [opened] = await Promise.all([page.waitForEvent("popup"), photo.click()]);
    await opened.waitForLoadState("domcontentloaded");
    expect(opened.url()).toMatch(/127\.0\.0\.1:4100\/api\/photos\//);
    await opened.close();
  }
  await listing.getByRole("button", { name: "Approve listing", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await listing.getByRole("button", { name: "Reject listing", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await listing.getByRole("button", { name: "Approve listing", exact: true }).click();
  await dialog.getByRole("button", { name: "Close dialog", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.screenshot({ path: "../.vellure-local/verification/admin-after-premium-1440.png", animations: "disabled" });
  const section = (label: string) => nav.getByRole("button", { name: label, exact: true });
  await section("Overview").click();
  for (const [label, title] of [
    ["Open pending reviews", "Vendor approvals"],
    ["Open active catalogue entries", "Event categories"],
    ["Open test bookings", "Requests & bookings"],
  ] as const) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page.getByRole("heading", { name: title, exact: true, level: 1 })).toBeVisible();
    await section("Overview").click();
  }
  await section("What We Can Do Next").click();
  await expect(page.getByRole("heading", { name: "What We Can Do Next", exact: true, level: 1 })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await section("Vendor approvals").click();
  await expect(page.getByRole("heading", { name: "Vendor approvals", exact: true, level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.screenshot({ path: "../.vellure-local/verification/admin-after-premium-390.png", animations: "disabled" });
});

