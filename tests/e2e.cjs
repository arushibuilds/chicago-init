// End-to-end tests for the Chi-init testing scenarios.
// Run against a built app:  npm run build && npm run preview -- --port 4173
//                           BASE_URL=http://localhost:4173 npm run test:e2e
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const BASE = process.env.BASE_URL ?? "http://localhost:4173";
const results = [];
async function step(name, fn) {
  try { await fn(); results.push(["PASS", name]); }
  catch (err) { results.push(["FAIL", name, err.message.split("\n")[0]]); }
}

(async () => {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {});
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.clock.install();
  const signInAs = async (id) => {
    if (await page.getByRole("button", { name: "Switch" }).isVisible()) await page.getByRole("button", { name: "Switch" }).click();
    await page.getByTestId(`persona-${id}`).click();
  };
  const tag = Date.now().toString(36);

  await page.goto(BASE);

  await step("Resident signs in and sees the dashboard", async () => {
    await signInAs("resident");
    await page.getByRole("heading", { name: "What are you looking for today?" }).waitFor();
    assert.match(await page.getByTestId("signed-in-as").innerText(), /Resident/);
  });

  await step("Resident sees events around them", async () => {
    assert.ok((await page.getByTestId("overview-events").getByTestId("event").count()) > 0);
  });

  await step("Resident sees what's for sale (deals and happy hours)", async () => {
    const n = await page.getByTestId("overview-deals").locator("[data-testid=deal], [data-testid=happy-today]").count();
    assert.ok(n > 0);
  });

  await step("Neighborhood filter narrows events", async () => {
    await page.getByTestId("tile-events").click();
    const all = await page.getByTestId("event").count();
    await page.getByLabel("Neighborhood").selectOption("Pilsen");
    const pilsen = await page.getByTestId("event").count();
    assert.ok(pilsen > 0 && pilsen < all, `all=${all} pilsen=${pilsen}`);
    await page.getByLabel("Neighborhood").selectOption("All");
  });

  await step("All 15 neighborhoods are selectable and every new filter has a place", async () => {
    await page.getByTestId("tile-spaces").click();
    const neighborhood = page.getByLabel("Neighborhood", { exact: true });
    assert.equal(await neighborhood.locator("option").count(), 16); // 15 plus All
    for (const name of [
      "Hyde Park", "Bronzeville", "Chinatown", "Little Village", "Andersonville", "Uptown",
      "Rogers Park", "Albany Park", "West Loop", "Lincoln Park", "South Shore", "Austin",
    ]) {
      await neighborhood.selectOption(name);
      const cards = page.getByTestId("space");
      assert.ok(await cards.count() > 0, name);
      for (const card of await cards.all()) assert.ok((await card.innerText()).includes(name), name);
    }
    await neighborhood.selectOption("All");
  });

  await step("Business owner claims a profile", async () => {
    await signInAs("owner");
    await page.getByLabel("Search businesses").fill("Gaslight");
    await page.getByRole("button", { name: "Claim Gaslight Coffee Roasters" }).click();
    assert.equal(await page.getByTestId("my-business").innerText(), "Gaslight Coffee Roasters");
  });

  await step("Owner boosts foot traffic: live seats and a deal", async () => {
    await page.getByRole("button", { name: "Save max" }).click();
    await page.getByRole("button", { name: "Seats -5" }).click();
    assert.match(await page.getByTestId("open-seats").innerText(), /^25/);
    await page.getByLabel("Deal").first().fill(`E2E 2-for-1 pastries ${tag}`);
    await page.getByRole("button", { name: "Post deal" }).click();
    await page.getByText(`E2E 2-for-1 pastries ${tag}`).waitFor();
  });

  await step("Resident sees the owner's new deal", async () => {
    await signInAs("resident");
    await page.getByTestId("tile-deals").click();
    await page.getByTestId("deals-list").getByText(`E2E 2-for-1 pastries ${tag}`).waitFor();
  });

  await step("Third-space seeker filters for wifi, outlets and quiet", async () => {
    await signInAs("seeker");
    await page.getByTestId("space").first().waitFor();
    const before = await page.getByTestId("space").count();
    for (const f of ["Wifi", "Outlets", "Quiet"]) await page.getByRole("group", { name: "Filters" }).getByText(f, { exact: true }).click();
    const cards = page.getByTestId("space");
    const n = await cards.count();
    assert.ok(n > 0 && n < before, `before=${before} after=${n}`);
    for (let i = 0; i < n; i++) {
      const t = await cards.nth(i).innerText();
      assert.ok(/Wifi/.test(t) && /Outlets/.test(t) && /Quiet/.test(t), `card ${i} missing an amenity`);
    }
  });

  await step("Seeker sees the claimed cafe's live seats", async () => {
    await page.getByRole("group", { name: "Filters" }).getByText("Seats open now").click();
    for (const f of ["Outlets", "Quiet"]) await page.getByRole("group", { name: "Filters" }).getByText(f, { exact: true }).click();
    await page.getByTestId("spaces-list").getByText("Gaslight Coffee Roasters").waitFor();
  });

  await step("Venue owner lists a space for rent", async () => {
    await signInAs("venue");
    await page.getByLabel("Space name").fill(`E2E Loft ${tag}`);
    await page.getByLabel("Type of space").fill("Open loft");
    await page.getByLabel("Capacity").fill("80");
    await page.locator('select[name="neighborhood"]').selectOption("Hyde Park");
    await page.getByRole("button", { name: "List my space" }).click();
    await page.getByTestId("my-spaces").getByText(`E2E Loft ${tag}`).waitFor();
  });

  await step("Organizer requests the venue", async () => {
    await signInAs("organizer");
    await page.getByTestId("tile-venues").click();
    const card = page.getByTestId("venue").filter({ hasText: `E2E Loft ${tag}` });
    await card.getByRole("button", { name: "Request to book" }).click();
    await card.getByPlaceholder("Event name").fill("E2E Maker Night");
    await card.locator('input[name="date"]').fill("2027-01-08");
    await card.getByRole("button", { name: "Send request" }).click();
    await page.getByRole("status").waitFor();
  });

  await step("Organizer hosts an event at that venue", async () => {
    await page.goto(`${BASE}/#host`);
    await page.getByLabel("Event title").fill(`E2E Maker Night ${tag}`);
    await page.getByLabel("Where").selectOption({ label: `E2E Loft ${tag} · Hyde Park` });
    const d = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    await page.getByLabel("Date").fill(d);
    await page.getByLabel("Start time").fill("18:30");
    await page.getByRole("button", { name: "Publish event" }).click();
    await page.getByRole("status").waitFor();
  });

  await step("Venue owner sees the booking request", async () => {
    await signInAs("venue");
    await page.getByTestId("requests").getByText("E2E Maker Night").waitFor();
  });

  await step("Resident sees the organizer's event", async () => {
    await signInAs("resident");
    await page.getByTestId("tile-events").click();
    await page.getByLabel("Neighborhood", { exact: true }).selectOption("Hyde Park");
    await page.getByTestId("events-list").getByText(`E2E Maker Night ${tag}`).waitFor();
    await page.getByLabel("Neighborhood", { exact: true }).selectOption("Pilsen");
    assert.equal(await page.getByTestId("events-list").getByText(`E2E Maker Night ${tag}`).count(), 0);
    await page.getByLabel("Neighborhood", { exact: true }).selectOption("All");
  });

  await step("System: an expired promotion is removed immediately", async () => {
    await signInAs("owner");
    await page.getByLabel("Deal").first().fill(`E2E flash sale ${tag}`);
    await page.getByLabel("Runs for").selectOption("1");
    await page.getByRole("button", { name: "Post deal" }).click();
    await signInAs("resident");
    await page.getByTestId("tile-deals").click();
    await page.getByTestId("deals-list").getByText(`E2E flash sale ${tag}`).waitFor();
    await page.clock.fastForward("01:02");
    await page.getByText(`E2E flash sale ${tag}`).waitFor({ state: "detached", timeout: 3000 });
    const stored = await page.evaluate(() => localStorage.getItem("chi-init:v1"));
    assert.ok(!stored.includes(`E2E flash sale ${tag}`), "expired deal still in storage");
  });

  await page.goto(`${BASE}/#overview`);
  await page.screenshot({ path: process.env.SCREENSHOT ?? "e2e-dashboard.png", fullPage: false });
  await browser.close();
  for (const [s, n, m] of results) console.log(`${s}  ${n}${m ? `  (${m})` : ""}`);
  const failed = results.filter((r) => r[0] === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
