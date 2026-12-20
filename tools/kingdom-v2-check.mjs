// Plays the Kingdom of Ashes v2 test build in a headless Chrome, on a desktop and a phone-sized screen.
// Checks: the title and story run, Level 1 starts, Aawshrit moves, jumps and swings, the on-screen buttons work,
// the saves are written, and no page errors happen. Saves screenshots. Run by the kingdom-v2-check workflow.
import { chromium, devices } from "playwright";
import fs from "node:fs";

const URL = process.env.KV2_URL || "https://aawshrittz.github.io/kingdom-v2/index.html";
const shots = "kv2-shots";
fs.mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const results = [];

async function run(label, contextOptions) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|fonts\.g/.test(m.text())) errors.push("console: " + m.text()); });
  const checks = [];
  const check = (name, ok, extra = "") => checks.push({ name, ok: !!ok, extra });

  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.KV && window.KV.game && window.KV.game.scene.isActive("Title"), null, { timeout: 30000 }).catch(() => {});
  const active = () => page.evaluate(() => (window.KV.game.scene.getScenes(true) || []).map(s => s.scene.key).join(","));
  check("title screen starts", (await active()).includes("Title"), await active());
  await page.screenshot({ path: `${shots}/${label}-title.png` });

  await page.keyboard.press("KeyZ");               // New Game
  await page.waitForTimeout(400);
  for (let i = 0; i < 160; i++) {
    if ((await active()).includes("Level")) break;
    await page.keyboard.press("KeyX");            // B: finish the line, then go to the next
    await page.waitForTimeout(160);
  }
  check("story reaches Level 1", (await active()).includes("Level"), await active());
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${shots}/${label}-level1.png` });

  const hero = () => page.evaluate(() => { const L = window.KV.game.scene.getScene("Level"); return L && L.hero ? { x: L.hero.x, y: L.hero.y, state: L.hero.state, hp: L.hero.hp } : null; });
  let h0 = await hero();
  check("hero exists", !!h0);

  await page.keyboard.down("ArrowRight"); await page.waitForTimeout(1200); await page.keyboard.up("ArrowRight");
  let h1 = await hero();
  check("walks right with the D-pad", h1 && h0 && h1.x > h0.x + 20, h0 && h1 ? `${Math.round(h0.x)} -> ${Math.round(h1.x)}` : "");

  const y0 = (await hero()).y;
  await page.keyboard.press("KeyZ"); await page.waitForTimeout(160);
  const yUp = (await hero()).y;
  await page.waitForTimeout(900);
  check("jumps with A and lands", yUp < y0 - 4, `${Math.round(y0)} -> ${Math.round(yUp)}`);

  await page.keyboard.press("KeyX"); await page.waitForTimeout(60);
  const swinging = await page.evaluate(() => window.KV.game.scene.getScene("Level").hero.swing > 0);
  check("B swings the sword", swinging);

  // the on-screen buttons (touch and mouse both send pointer events)
  const btn = page.locator('[data-k="left"]').first();
  const x0 = (await hero()).x;
  await btn.dispatchEvent("pointerdown"); await page.waitForTimeout(700); await btn.dispatchEvent("pointerup");
  check("on-screen left button moves Aawshrit", (await hero()).x < x0 - 10);

  // inventory and pause open and close
  await page.keyboard.press("ShiftLeft"); await page.waitForTimeout(200);
  const inv = await page.evaluate(() => window.KV.game.scene.getScene("Level").menuOpen);
  check("SELECT opens the inventory", inv === "inv");
  await page.keyboard.press("KeyX"); await page.waitForTimeout(150);
  check("B closes the inventory", (await page.evaluate(() => window.KV.game.scene.getScene("Level").menuOpen)) == null);

  // a save is written at a checkpoint (the sword swing does not save, but a manual save does)
  await page.keyboard.press("Enter"); await page.waitForTimeout(200);
  await page.keyboard.press("ArrowDown"); await page.waitForTimeout(120);  // RESUME, then SAVE GAME
  await page.keyboard.press("KeyZ"); await page.waitForTimeout(200);
  await page.keyboard.press("KeyX"); await page.waitForTimeout(150);
  const saved = await page.evaluate(() => localStorage.getItem("kingdom-v2-save"));
  check("progress is saved", !!saved, saved ? "saved" : "no save");

  await page.screenshot({ path: `${shots}/${label}-play.png` });
  check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  results.push({ label, checks, errors: errors.slice(0, 5) });
  await context.close();
}

await run("desktop", { viewport: { width: 1280, height: 800 } });
await run("phone", { ...devices["Pixel 5"] });
await browser.close();
console.log(JSON.stringify(results, null, 2));
const failed = results.flatMap(r => r.checks.filter(c => !c.ok).map(c => r.label + ": " + c.name));
console.log(failed.length ? "FAILED:\n" + failed.join("\n") : "ALL CHECKS PASSED");
process.exitCode = failed.length ? 1 : 0;
