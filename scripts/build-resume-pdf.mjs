#!/usr/bin/env node
/**
 * Regenerate public/resume.pdf from the printable resume page.
 *
 * 1. Start the site:            yarn dev        (or yarn build && yarn preview)
 * 2. Run this script:           node scripts/build-resume-pdf.mjs [url]
 *
 * The URL defaults to http://localhost:4321/resume/print. Needs Playwright
 * and a Chromium download once:
 *   npm i --no-save playwright-core && npx playwright-core install chromium
 * To use an existing Chrome/Chromium instead, set CHROMIUM_PATH.
 */
import { fileURLToPath } from "node:url";
import path from "node:path";

const url = process.argv[2] ?? "http://localhost:4321/resume/print";
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "resume.pdf");

let chromium;
try {
  ({ chromium } = await import("playwright-core"));
} catch {
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.error("Playwright isn't installed. Run: npm i --no-save playwright-core && npx playwright-core install chromium");
    process.exit(1);
  }
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  const page = await browser.newPage();
  const res = await page.goto(url, { waitUntil: "load" });
  if (!res?.ok()) throw new Error(`Couldn't load ${url} (${res?.status()}). Is the site running?`);
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({ media: "print" });
  await page.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true });
  console.log(`Saved ${path.relative(process.cwd(), out)}`);
} finally {
  await browser.close();
}
