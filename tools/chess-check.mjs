// Opens the live chess page in a phone-sized Chrome, starts a game with the first bot,
// and tries to move the e2 pawn to e4. Prints what happened and any page errors.
import { chromium, devices } from "playwright";

const URL = "https://aawshrittz.github.io/chess.html";
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["Pixel 7"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", e => errors.push("pageerror: " + e.message));
page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });

await page.goto(URL, { waitUntil: "load" });
await page.evaluate(() => localStorage.setItem("chess-user", "Aawshrit"));
await page.reload({ waitUntil: "load" });

await page.click(".bot >> nth=0");
await page.waitForSelector("#game:not(.hidden)", { timeout: 10000 });
console.log("game visible");

const sq = i => page.locator("#boardEl .sq").nth(i);
const lit = async () => (await page.locator("#boardEl .sq.target").count());

await sq(52).click();                       // e2
console.log("after tapping e2: targets shown =", await lit(), "selected class =", await sq(52).getAttribute("class"));
await sq(36).click();                       // e4
await page.waitForTimeout(800);
console.log("moves list:", await page.locator("#moves").innerText());
console.log("status:", await page.locator("#status").innerText());
console.log("e4 piece:", await sq(36).innerText());
console.log("errors:", errors.length ? errors.join(" | ") : "none");
await browser.close();
