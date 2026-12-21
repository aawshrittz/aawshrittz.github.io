// Diagnostic: loads a preview page and prints every error, failed request and whether the game object exists.
import { chromium } from "playwright";
const URL = process.env.KV2_URL;
const browser = await chromium.launch();
const page = await (await browser.newContext()).newPage();
page.on("console", m => console.log("console." + m.type() + ": " + m.text()));
page.on("pageerror", e => console.log("pageerror: " + e.message));
page.on("requestfailed", r => console.log("requestfailed: " + r.url() + " " + (r.failure() && r.failure().errorText)));
page.on("response", r => { if (r.status() >= 400) console.log("http " + r.status() + ": " + r.url()); });
await page.goto(URL, { waitUntil: "load" });
await page.waitForTimeout(4000);
console.log("final url: " + page.url());
console.log("window.KV defined: " + (await page.evaluate(() => typeof window.KV)));
console.log("scripts: " + (await page.evaluate(() => [...document.scripts].map(s => s.src).join(" | "))));
await browser.close();
