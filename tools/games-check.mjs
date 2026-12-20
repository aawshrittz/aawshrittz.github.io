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

  // play: make a move and check the game reacted
  const canvasHash = () => page.evaluate(() => { const c = document.querySelector("#stage canvas"); if (!c) return ""; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return String(h); });
  const count = sel => page.locator(sel).count();
  const expect = async (label, fn) => { if (!(await fn())) row.problems.push("did not react: " + label); };
  try {
    if (name === "Tic-Tac-Toe") {
      await page.locator("#stage .cell").first().click();
      await expect("X placed", async () => (await page.locator("#stage .cell.x").count()) === 1);
      await page.waitForTimeout(1200);
      await expect("bot answered with O", async () => (await page.locator("#stage .cell.o").count()) === 1);
    } else if (name === "Connect Four") {
      await page.locator("#stage .disc").nth(38).click();
      await expect("red disc dropped", async () => (await page.locator("#stage .disc.red").count()) === 1);
      await page.waitForTimeout(1200);
      await expect("bot dropped yellow", async () => (await page.locator("#stage .disc.yellow").count()) === 1);
    } else if (name === "Minesweeper") {
      await page.locator("#stage .ms-cell").nth(40).click();
      await expect("squares opened", async () => (await page.locator("#stage .ms-cell.open").count()) >= 1);
    } else if (name === "Sudoku") {
      const blank = page.locator("#stage .sdc:not(.given)").first();
      await blank.click();
      await page.locator(".pad9 .num").nth(0).click();
      await expect("a square is selected", async () => (await page.locator("#stage .sdc.sel").count()) === 1);
    } else if (name === "Simon Says") {
      await page.waitForTimeout(1500);
      await expect("player's turn after the pattern", async () => (await page.locator("#status").textContent()).includes("Your turn"));
    } else if (name === "2048") {
      await page.keyboard.press("ArrowLeft");
      await page.waitForTimeout(200);
      await expect("tiles on the board", async () => (await page.locator("#stage .tile:not(:empty)").count()) >= 2);
    } else if (name === "Snake") {
      const before = await canvasHash();
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(1200);
      await expect("snake moves", async () => (await canvasHash()) !== before);
    } else if (name === "Pong" || name === "Flappy Bird" || name === "Breakout") {
      const before = await canvasHash();
      await page.locator("#stage canvas").click({ position: { x: 100, y: 100 } });
      await page.waitForTimeout(1200);
      await expect("canvas changes while playing", async () => (await canvasHash()) !== before);
    }
    await page.waitForTimeout(400);
  } catch (e) { row.problems.push("move failed: " + e.message.split("\n")[0]); }

  await page.screenshot({ path: `${shots}/${name.replace(/\W+/g, "-")}.png` });
  if (errors.length) row.problems.push(...errors.slice(0, 3));
  rows.push(row);
}

// the story game: open it, go through the title and the first story lines, and save screenshots
{
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.click("#openStory");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${shots}/story-title.png`, fullPage: true });
  await page.keyboard.press("KeyZ"); // New Game
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${shots}/story-line-1.png`, fullPage: true });
  for (let i = 0; i < 6; i++) { await page.keyboard.press("KeyX"); await page.waitForTimeout(250); }
  await page.screenshot({ path: `${shots}/story-line-7.png`, fullPage: true });
  for (let i = 0; i < 40; i++) { await page.keyboard.press("KeyX"); await page.waitForTimeout(120); }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${shots}/level-1.png`, fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) console.log("story game: page scrolls sideways");
}

await browser.close();
console.log(JSON.stringify(rows, null, 2));
const bad = rows.filter(r => r.problems.length);
console.log(`\n${rows.length} games checked, ${bad.length} with problems`);
process.exitCode = bad.length ? 1 : 0;
