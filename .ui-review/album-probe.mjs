import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];
const errors = [];
const record = (name, value) => results.push({ name, value });
const check = (name, value) => { record(name, value); assert.ok(value, name); };
try {
  for (const width of [390, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
    const geometry = await page.locator(".moment-bound-book").evaluate(el => ({
      width: el.getBoundingClientRect().width,
      height: el.getBoundingClientRect().height,
      spine: el.querySelector(".moment-book-binding").getBoundingClientRect().width,
      overflow: document.documentElement.scrollWidth - innerWidth,
      pages: el.querySelectorAll("#book-current-page .moment-book-page").length,
      panels: [...el.querySelectorAll("#book-current-page .moment-book-panel")].filter(panel => getComputedStyle(panel).display !== "none" && getComputedStyle(panel).visibility !== "hidden").length,
    }));
    record(`${width} bound book geometry`, geometry);
    check(`${width} live bound book has one page with two desktop panels`, geometry.pages === 1 && geometry.panels === (width === 390 ? 1 : 2) && geometry.spine > 0 && geometry.overflow === 0);
    await page.screenshot({ path: `.ui-review/book-cover-${width}.png`, fullPage: true });
    await writeFile(`.ui-review/book-cover-${width}.aria.yml`, await page.locator("body").ariaSnapshot());
    await page.getByRole("tab", { name: /02Chapters/ }).click();
    await page.waitForTimeout(90);
    const turning = await page.locator(".moment-book-leaf").evaluate(el => ({ transform: getComputedStyle(el).transform, direction: el.dataset.direction, faces: el.querySelectorAll(".moment-book-leaf-front, .moment-book-leaf-back").length }));
    record(`${width} physical turning leaf`, turning);
    check(`${width} two-sided hinged page turn`, turning.faces === 2 && turning.transform.startsWith("matrix3d"));
    await page.getByRole("heading", { name: "The day, in chapters.", exact: true }).waitFor();
    await page.waitForTimeout(350);
    await page.screenshot({ path: `.ui-review/book-chapters-${width}.png`, fullPage: true });
    await page.locator(".moment-bound-book").focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(400);
    check(`${width} arrow-key navigation`, await page.getByRole("tab", { name: /03Delivery/ }).getAttribute("aria-selected") === "true");
    await page.getByRole("tab", { name: /04Share/ }).click();
    await page.waitForTimeout(400);
    check(`${width} QR remains inside the page`, await page.locator('img[alt^="QR code"]').evaluate(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.x >= 0 && r.right <= innerWidth && el.complete && el.naturalWidth > 0; }));
    await page.screenshot({ path: `.ui-review/book-share-${width}.png`, fullPage: true });
    await page.getByRole("button", { name: "Search the album", exact: true }).click();
    await page.getByRole("searchbox", { name: "Search this album", exact: true }).fill("no such moment");
    check(`${width} live search empty state`, await page.getByRole("heading", { name: "No photographs found", exact: true }).isVisible());
    await page.getByRole("searchbox", { name: "Search this album", exact: true }).fill("golden hour");
    check(`${width} live search finds a photograph`, await page.getByRole("button", { name: /Golden hour.*Open photograph/ }).isVisible());
    await page.getByRole("button", { name: /Golden hour.*Open photograph/ }).click();
    await page.waitForURL("**/gallery?photo=*");
    await page.getByRole("dialog").waitFor({ state: "visible" });
    check(`${width} dashboard result opens gallery preview`, await page.getByRole("heading", { name: "Golden hour", exact: true }).isVisible());
    await page.getByRole("button", { name: "Back to gallery", exact: true }).click();
    await page.getByRole("button", { name: "Search the album", exact: true }).click();
    await page.getByRole("button", { name: "The ceremony", exact: true }).click();
    check(`${width} interactive chapter filtering`, await page.locator(".moment-search-result").count() === 3);
    await page.locator(".moment-search-result").first().click();
    await page.getByRole("dialog").waitFor({ state: "visible" });
    check(`${width} gallery result opens in place`, (await page.url()).includes("photo=") && await page.getByRole("heading", { name: "The first walk", exact: true }).isVisible());
    await context.close();
  }
  const reduced = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  const page = await reduced.newPage();
  await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "Chapters", exact: true }).click();
  await page.waitForTimeout(400);
  check("reduced motion skips page-turn transition", await page.locator(".moment-book-leaf").evaluate(el => getComputedStyle(el).transitionDuration === "0s" && el.dataset.turning === "false"));
  await reduced.close();
  check("no uncaught page errors", errors.length === 0);
} catch (error) {
  record("failure", error.message);
  process.exitCode = 1;
} finally {
  await writeFile(".ui-review/album-results.json", JSON.stringify({ results, errors }, null, 2));
  console.log(JSON.stringify({ results, errors }, null, 2));
  await browser.close();
}
