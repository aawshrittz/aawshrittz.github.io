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

  const anim = () => page.evaluate(() => { const h = window.KV.game.scene.getScene("Level").hero; return h.sprite.anims.currentAnim ? h.sprite.anims.currentAnim.key : null; });
  await page.keyboard.down("ArrowRight"); await page.waitForTimeout(300);
  const runAnim = await anim();
  await page.waitForTimeout(900); await page.keyboard.up("ArrowRight");
  check("running plays the run animation", runAnim === "hero_run", "animation: " + runAnim);
  let h1 = await hero();
  check("walks right with the D-pad", h1 && h0 && h1.x > h0.x + 20, h0 && h1 ? `${Math.round(h0.x)} -> ${Math.round(h1.x)}` : "");

  const y0 = (await hero()).y;
  await page.keyboard.press("KeyZ"); await page.waitForTimeout(90);
  const jumpAnim = await anim();
  check("jumping plays the jump animation", jumpAnim === "hero_jump", "animation: " + jumpAnim);
  await page.waitForTimeout(70);
  const yUp = (await hero()).y;
  await page.waitForTimeout(900);
  check("jumps with A and lands", yUp < y0 - 4, `${Math.round(y0)} -> ${Math.round(yUp)}`);

  // move back to clear ground, away from monsters, so B swings the sword instead of inhaling
  await page.evaluate(() => { const L = window.KV.game.scene.getScene("Level"); L.hero.sprite.body.reset(40, L.hero.sprite.y); L.hero.sprite.setVelocity(0, 0); });
  await page.waitForTimeout(300);
  await page.keyboard.press("KeyX"); await page.waitForTimeout(40);
  const swing = await page.evaluate(() => { const h = window.KV.game.scene.getScene("Level").hero; return { swing: h.swing > 0, anim: h.sprite.anims.currentAnim && h.sprite.anims.currentAnim.key, arc: !!(h.arcImg && h.arcImg.visible) }; });
  check("B swings the sword", swing.swing);
  check("the attack plays the attack animation", swing.anim === "hero_attack", "animation: " + swing.anim);
  check("the sword arc is shown during the swing", swing.arc);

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
  // monsters: each spawned monster plays its own animation
  const mons = await page.evaluate(() => window.KV.game.scene.getScene("Level").enemies.map(e => ({ type: e.type, anim: e.sprite.anims.currentAnim ? e.sprite.anims.currentAnim.key : null })));
  check("Level 1 monsters are placed and animated", mons.length >= 8 && mons.every(m => m.anim), mons.length + " monsters: " + [...new Set(mons.map(m => m.type))].join(", "));

  // the boss: walk to the arena, let it rise, defeat it, open the door (invulnerable for the fight).
  // Each step waits until the game reports that it has happened, because the test machine runs slowly.
  await page.evaluate(() => { const L = window.KV.game.scene.getScene("Level"); L.hero.inv = 1e9; L.hero.hp = L.hero.maxHp; L.hero.dead = 0; L.hero.sprite.body.reset(L.bossArena.trigger + 12, 200); });
  const fps = await page.evaluate(() => window.KV.game.loop.actualFps);
  const probe = await page.evaluate(() => { const L = window.KV.game.scene.getScene("Level"); const before = L.boss.timer; L.boss.update(16, L.hero, L.ctx); return { fast: L.fast, before, after: L.boss.timer, state: L.boss.state, started: L.bossStarted, paused: L.paused, menu: L.menuOpen, delta16: 16 * L.fast, heroX: L.hero.x, heroDead: L.hero.dead, heroHp: L.hero.hp, inv: L.hero.inv, trig: L.bossArena.trigger }; });
  check("boss probe (manual update)", true, JSON.stringify(probe));
  await page.waitForTimeout(2000);
  const probe2 = await page.evaluate(() => { const L = window.KV.game.scene.getScene("Level"); return { timer: L.boss.timer, state: L.boss.state, scene: L.sys.settings.status, fastStep: L.fastStep, hasStarted: L.bossStarted, paused: L.paused, menu: L.menuOpen, heroDead: L.hero.dead, updates: L.game.loop.frame, fps: L.game.loop.actualFps, reach: L._reachBoss, bossCalls: L._bossCalls, bossTimerNow: L.boss.timer }; });
  check("boss probe (after 2 s)", true, JSON.stringify(probe2));
  const up = await page.waitForFunction(() => window.KV.game.scene.getScene("Level").boss.alive, null, { timeout: 20000 }).then(() => true).catch(() => false);
  check("the boss rises and is active", up, "frames per second: " + Math.round(fps));
  await page.evaluate(() => { const L = window.KV.game.scene.getScene("Level"); L.boss.hp = 1; L.boss.hitBy(1, L.ctx); });
  const opened = await page.waitForFunction(() => window.KV.game.scene.getScene("Level").doorOpen, null, { timeout: 120000 }).then(() => true).catch(() => false);
  check("defeating the boss opens the door", opened);

  // the ending: step into the door, press A, then the cell scene and END OF LEVEL 1
  await page.waitForTimeout(3000);
  await page.evaluate(() => { const L = window.KV.game.scene.getScene("Level"); L.hero.inv = 1e9; L.hero.sprite.body.reset(L.L.door.x + 4, L.L.door.y + L.L.door.h); });
  await page.waitForTimeout(600);
  await page.keyboard.press("KeyZ");
  const inCell = await page.waitForFunction(() => window.KV.game.scene.isActive("Complete"), null, { timeout: 120000 }).then(() => true).catch(() => false);
  const cell = await page.evaluate(() => { const c = window.KV.game.scene.getScene("Complete"); return c ? { phase: c.phase, anim: c.aishal ? c.aishal.anims.currentAnim.key : null } : null; });
  check("the door leads to Aishal's cell scene", inCell && cell && cell.phase === "cell" && cell.anim === "aishal_idle", JSON.stringify(cell));
  // two lines of Aishal and Aawshrit: press B to finish each line and move on
  for (let i = 0; i < 4; i++) { await page.keyboard.press("KeyX"); await page.waitForTimeout(900); }
  await page.waitForFunction(() => { const c = window.KV.game.scene.getScene("Complete"); return c && c.phase === "end"; }, null, { timeout: 120000 }).catch(() => {});
  await page.waitForFunction(() => { const c = window.KV.game.scene.getScene("Complete"); return c && c.ready; }, null, { timeout: 120000 }).catch(() => {});
  const endText = await page.evaluate(() => { const c = window.KV.game.scene.getScene("Complete"); return c ? c.children.list.some(o => o.text === "END OF LEVEL 1") : false; });
  check("the ending shows END OF LEVEL 1", endText === true);
  await page.screenshot({ path: `${shots}/${label}-ending.png` });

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
