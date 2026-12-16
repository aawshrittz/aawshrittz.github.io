// Opens the live site in a phone-sized Chrome and taps the nav links in sequence,
// reporting which page is showing after each tap. Run by .github/workflows/nav-check.yml.
import { chromium, devices } from "playwright";

const BASE = "https://aawshrittz.github.io/";
const START = process.env.START || "friends.html";
const TAPS = (process.env.TAPS || "./#posts,./#gallery,./#about,music.html,friends.html,./#about,friends.html").split(",");

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["Pixel 7"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", e => errors.push("pageerror: " + e.message));
page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });

await page.goto(BASE + START, { waitUntil: "load" });
await page.waitForTimeout(1500);

const shown = () => page.evaluate(() => [...document.querySelectorAll(".pane")]
  .filter(p => !p.hidden).map(p => p.dataset.pane).join(",") || "(no pane)");

console.log(`start ${START} -> pane: ${await shown()} url: ${page.url()}`);
for (const href of TAPS) {
  const link = page.locator(`.nav__links a[href="${href}"]`).first();
  if (!(await link.count())) { console.log(`tap ${href}: no such link on this page`); continue; }
  const before = page.url();
  await link.scrollIntoViewIfNeeded();
  const box = await link.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2).catch(e => errors.push("tap: " + e.message));
  await page.waitForTimeout(2500);
  console.log(`tap ${href.padEnd(12)} -> pane: ${(await shown()).padEnd(12)} url changed: ${page.url() !== before} now: ${page.url().replace(BASE, "")}`);
}
console.log(errors.length ? "errors:\n  " + errors.slice(0, 15).join("\n  ") : "no page errors");
await browser.close();
