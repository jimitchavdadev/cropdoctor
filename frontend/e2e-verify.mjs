import { chromium } from "/home/zoro/Roger/Projects/All-Stack/Agriculture/harvestpredict/frontend/node_modules/playwright/index.mjs";
import fs from "node:fs";

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || "/usr/bin/chromium";
const browser = await chromium.launch({ executablePath, headless: true, args: ["--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

const consoleErrors = [];
const pageErrors = [];
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("pageerror", (e) => pageErrors.push(e.message));

if (!fs.existsSync("/tmp/cd_leaf.png")) {
  throw new Error("/tmp/cd_leaf.png must be generated before running e2e-verify.mjs");
}

await page.goto("http://127.0.0.1:5102", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Demo Agronomist" }).click();
await page.getByRole("button", { name: "Sign in" }).click();
await page.getByRole("button", { name: "Sign out" }).waitFor();

// Upload leaf sample & verify overlay image renders
await page.getByLabel("Crop").fill("Tomato");
await page.getByLabel("Field / Greenhouse Block").fill("E2E Block Z");
await page.getByLabel("Leaf Photo (PNG/JPEG/WebP)").setInputFiles("/tmp/cd_leaf.png");
await page.getByRole("button", { name: "Run Crop Health Scan" }).click();
await page.getByText("E2E Block Z").first().waitFor();
await page.locator("img[alt^='Lesion contour overlay']").waitFor();

// Switch to Expert Review & Treatments tab and confirm an observation
await page.getByRole("tab", { name: "Expert Review & Treatments" }).click();
await page.getByText("Disease Trend Summary").waitFor();
await page.getByRole("button", { name: "Confirm" }).first().click();

// Reload and verify session + persisted observation
await page.reload({ waitUntil: "networkidle" });
await page.getByText("E2E Block Z").first().waitFor();
await page.screenshot({ path: "../test-results/cropdoctor-desktop.png", fullPage: true });

await page.setViewportSize({ width: 768, height: 1024 });
if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) {
  throw new Error("Tablet overflow detected");
}
await page.setViewportSize({ width: 375, height: 812 });
await page.screenshot({ path: "../test-results/cropdoctor-mobile.png", fullPage: true });
if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) {
  throw new Error("Mobile overflow detected");
}

await browser.close();
fs.unlinkSync("/tmp/cd_leaf.png");
if (pageErrors.length > 0) throw new Error(`Page errors: ${pageErrors.join("; ")}`);
if (consoleErrors.length > 0) throw new Error(`Console errors: ${consoleErrors.join("; ")}`);
console.log("CropDoctor E2E PASSED");
