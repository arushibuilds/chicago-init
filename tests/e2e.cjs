/* eslint-disable @typescript-eslint/no-require-imports -- plain Node script that uses the preinstalled Playwright */
// End-to-end test of the core loop. Run against a running app:
//   npm run seed && npm run build && npm start   (in one terminal)
//   BASE_URL=http://localhost:3000 npm run test:e2e
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const results = [];

async function step(name, fn) {
  try {
    await fn();
    results.push(["PASS", name]);
  } catch (err) {
    results.push(["FAIL", name, err.message.split("\n")[0]]);
  }
}

async function login(page, email) {
  await page.goto(`${BASE}/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "chicago");
  await page.click('form:has(input[name="password"][type="password"]) button');
}

(async () => {
  const browser = await chromium.launch();
  const local = await (await browser.newContext()).newPage();
  const owner = await (await browser.newContext()).newPage();
  const host = await (await browser.newContext()).newPage();
  const eventTitle = `E2E Community Night ${Date.now()}`;
  const dealTitle = `E2E half-price muffins ${Date.now()}`;

  await step("Logged-out visitor is sent to login", async () => {
    await local.goto(BASE);
    assert.match(local.url(), /\/login/);
  });

  await step("Wrong password shows an error", async () => {
    await local.fill('input[name="email"]', "local@chi-init.demo");
    await local.fill('input[name="password"]', "nope");
    await local.click('form:has(input[name="password"][type="password"]) button');
    await local.getByRole("alert").waitFor();
  });

  await step("Local logs in and lands on Around me", async () => {
    await login(local, "local@chi-init.demo");
    await local.waitForURL(`${BASE}/`);
    await local.getByRole("heading", { name: "Logan Square" }).waitFor();
  });

  await step("Local sees events around them", async () => {
    const n = await local.locator('[data-testid="events"] li').count();
    assert.ok(n > 0, "no events listed");
  });

  await step("Local sees deals (what's for sale)", async () => {
    const n = await local.locator('[data-testid="deals"] li').count();
    assert.ok(n > 0, "no deals listed");
  });

  await step("Local sees live seat availability", async () => {
    await local.locator('[data-testid="seats"]').getByText("Luna Cafe").waitFor();
  });

  await step("Switching neighborhood changes the feed", async () => {
    await local.getByRole("link", { name: "Pilsen" }).click();
    await local.getByRole("heading", { name: "Pilsen" }).waitFor();
    await local.locator('[data-testid="events"]').getByText("Screen Printing Workshop").waitFor();
  });

  await step("Owner updates live seats in the portal", async () => {
    await login(owner, "owner@chi-init.demo");
    await owner.waitForURL(`${BASE}/portal`);
    const before = Number((await owner.getByTestId("open-seats").innerText()).split("/")[0].trim());
    await owner.getByRole("button", { name: "Seats −1" }).click();
    await owner.waitForFunction(
      (b) => Number(document.querySelector('[data-testid="open-seats"]').innerText.split("/")[0].trim()) === b - 1,
      before,
    );
  });

  await step("Owner posts a deal and the local sees it", async () => {
    await owner.fill('input[name="title"]', dealTitle);
    await owner.getByRole("button", { name: "Post deal" }).click();
    await owner.getByText(dealTitle).waitFor();
    await local.goto(`${BASE}/?n=logan-square`);
    await local.locator('[data-testid="deals"]').getByText(dealTitle).waitFor();
  });

  await step("Owner can claim an unclaimed business", async () => {
    await owner.goto(`${BASE}/business/b-division`);
    await owner.getByRole("button", { name: "Claim this business" }).click();
    await owner.waitForURL(`${BASE}/portal`);
    await owner.getByRole("heading", { name: "Division St Bakery" }).waitFor();
  });

  await step("Host publishes an event and the local sees it", async () => {
    await login(host, "host@chi-init.demo");
    await host.waitForURL(`${BASE}/host`);
    const d = new Date(Date.now() + 2 * 86400000);
    const date = d.toISOString().slice(0, 10);
    await host.fill('input[name="title"]', eventTitle);
    await host.selectOption('select[name="businessId"]', "b-workshop");
    await host.fill('input[name="date"]', date);
    await host.fill('input[name="time"]', "18:30");
    await host.getByRole("button", { name: "Publish event" }).click();
    await host.getByRole("status").waitFor();
    await local.goto(`${BASE}/?n=wicker-park`);
    await local.locator('[data-testid="events"]').getByText(eventTitle).waitFor();
  });

  await step("Local cannot open the partner portal", async () => {
    await local.goto(`${BASE}/portal`);
    assert.equal(local.url(), `${BASE}/`);
  });

  await local.goto(`${BASE}/?n=logan-square`);
  await local.screenshot({ path: process.env.SCREENSHOT ?? "e2e-around-me.png", fullPage: true });
  await browser.close();

  for (const [s, name, msg] of results) console.log(`${s}  ${name}${msg ? `  (${msg})` : ""}`);
  const failed = results.filter((r) => r[0] === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
