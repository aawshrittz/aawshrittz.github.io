// Opens every game on the Games page in a phone-sized Chrome, checks the layout and makes one move in each.
// Run from the games-check workflow (Actions tab). Prints a table and saves a screenshot per game.
import { chromium, devices } from "playwright";
import fs from "node:fs";

const URL = process.env.GAMES_URL || "https://aawshrittz.github.io/games.html";
const shots = "games-shots";
fs.mkdirSync(shots, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ ...devices["Pixel 5"] });
const page = await context.newPage();
const errors = [];
page.on("pageerror", e => errors.push("pageerror: " + e.message));
page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });

await page.goto(URL, { waitUntil: "networkidle" });
const names = await page.$$eval(".gcard h2", els => els.map(e => e.textContent));
const rows = [];

for (const name of names) {
  errors.length = 0;
  const row = { game: name, problems: [] };
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.locator(".gcard", { has: page.locator("h2", { hasText: name }) }).click();
  await page.waitForTimeout(300);
  const modeBtn = page.locator("#panel .btn").first();
  if (await modeBtn.count()) { await modeBtn.click(); await page.waitForTimeout(300); }

  const vw = page.viewportSize().width;
  row.scrollsSideways = (await page.evaluate(() => document.documentElement.scrollWidth)) > vw + 1;
  const boxes = await page.$$eval("#stage .board > *, #stage canvas", els => els.map(e => {
    const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height };
  }));
  row.cells = boxes.length;
  row.outside = boxes.filter(b => b.x < -1 || b.x + b.w > vw + 1).length;
  row.cellWidths = [...new Set(boxes.map(b => Math.round(b.w)))].length;
  row.rows = [...new Set(boxes.map(b => Math.round(b.y)))].length;
  if (row.scrollsSideways) row.problems.push("page scrolls sideways");
  if (row.outside) row.problems.push(row.outside + " cells outside the screen");
  if (boxes.length > 1 && row.cellWidths > 2) row.problems.push("cells not the same size");

  // one move in each game
  try {
    if (name === "Tic-Tac-Toe") { await page.locator("#stage .cell").first().click(); }
    else if (name === "Connect Four") { await page.locator("#stage .disc").nth(3).click(); }
    else if (name === "Minesweeper") { await page.locator("#stage .ms-cell").nth(40).click(); }
    else if (name === "Sudoku") { await page.locator("#stage .sdc").first().click(); await page.locator(".pad9 .num").first().click(); }
    else if (name === "Simon Says") { await page.waitForTimeout(1500); await page.locator("#stage .pad-btn").first().click(); }
    else if (name === "2048") { await page.keyboard.press("ArrowLeft"); }
    else if (name === "Snake") { await page.keyboard.press("ArrowRight"); }
    else if (name === "Pong" || name === "Flappy Bird" || name === "Breakout") { await page.locator("#stage canvas").click({ position: { x: 100, y: 100 } }); }
    await page.waitForTimeout(600);
  } catch (e) { row.problems.push("move failed: " + e.message.split("\n")[0]); }

  await page.screenshot({ path: `${shots}/${name.replace(/\W+/g, "-")}.png` });
  if (errors.length) row.problems.push(...errors.slice(0, 3));
  rows.push(row);
}

await browser.close();
console.log(JSON.stringify(rows, null, 2));
const bad = rows.filter(r => r.problems.length);
console.log(`\n${rows.length} games checked, ${bad.length} with problems`);
process.exitCode = bad.length ? 1 : 0;
