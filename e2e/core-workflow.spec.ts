import { test, expect } from "@playwright/test";

/**
 * Core workflow E2E — satisfies BRD M6 (unit + E2E, "tester is a tool"):
 * create → open (/tickets/[id] page, not a modal) → assign → move → comment
 * → reload → everything persists.
 *
 * Runs in a fresh browser context (empty localStorage → seed data),
 * so results are deterministic without a reset step.
 */
test("core workflow persists through reload (create → assign → move → comment)", async ({
  page,
}) => {
  // 0 · Load & wait for client hydration (seed board visible)
  await page.goto("/");
  await expect(page.getByText("TICKET-1")).toBeVisible();

  // 1 · CREATE — new ticket through the modal
  await page.getByRole("button", { name: "+ New Ticket" }).click();
  await page.locator("#new-ticket-title").fill("E2E core workflow");
  await page.getByRole("button", { name: "Create ticket" }).click();
  await expect(page.getByText("E2E core workflow")).toBeVisible(); // card on the board (Backlog)

  // 2 · OPEN the ticket — dedicated page (/tickets/[id]), not a modal
  await page.getByText("E2E core workflow").click();
  await expect(page).toHaveURL(/\/tickets\//);
  await expect(page.locator("#ticket-status")).toBeVisible();

  // 3 · ASSIGN — route to the first team member
  await page.locator("#ticket-assignee").selectOption({ index: 1 });

  // 4 · MOVE — Backlog → In Progress
  //     (deterministic select path; drag & drop is exercised manually in the demo)
  await page.locator("#ticket-status").selectOption("in_progress");

  // 5 · COMMENT — the stakeholder's hard MUST
  await page
    .locator('textarea[aria-label="Write a comment"]')
    .fill("E2E comment — persistence proof");
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(page.getByText("E2E comment — persistence proof")).toBeVisible();

  // Navigate back to the board (real history navigation, not a modal close)
  await page.getByRole("button", { name: /back to board/i }).click();
  await expect(page.getByText("TICKET-1")).toBeVisible();

  // 6 · RELOAD — everything must survive
  await page.reload();
  await expect(page.getByText("TICKET-1")).toBeVisible(); // hydrated again

  // 7 · VERIFY persistence: ticket, assignment, status, comment
  await page.getByText("E2E core workflow").click();
  await expect(page).toHaveURL(/\/tickets\//);
  await expect(page.locator("#ticket-status")).toHaveValue("in_progress");
  await expect(page.locator("#ticket-assignee")).not.toHaveValue("");
  await expect(page.getByText("E2E comment — persistence proof")).toBeVisible();
});
