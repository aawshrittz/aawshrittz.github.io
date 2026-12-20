/* AAWSHRIT: THE KINGDOM OF ASHES — engine.
   A fixed 60 Hz update with requestAnimationFrame drawing. Screens: title, settings, save data, story,
   play, pause (triple-line menu), inventory (SELECT), complete. The level runtime is generic; Level 1 is
   plugged in from levels.js. */
(function () {
  const K = window.KINGDOM, A = K.art, PAL = K.PAL, AUD = K.audio;
  const W = 320, H = 200, STEP = 1000 / 60, G = 0.32, SAVE_KEY = "kingdom-ashes-save-v1", GY_LINE = 150;
  const $ = id => document.getElementById(id);
  const cv = $("kCanvas"), c = cv.getContext("2d");
  c.imageSmoothingEnabled = false;
  const FONT = "'Press Start 2P', monospace";

  /* ---------- input ---------- */
  const pad = {}, prev = {}, latch = {};
  const KEYMAP = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", KeyZ: "a", KeyX: "b", Enter: "start", ShiftLeft: "select", ShiftRight: "select", KeyM: "menu" };
  const edge = k => !!latch[k] || (!!pad[k] && !prev[k]);
  let active = false;
  const press = (k, down) => { pad[k] = down; if (down) latch[k] = true; if (down) AUD.unlock(); };
  document.addEventListener("keydown", e => { const k = KEYMAP[e.code]; if (!active || !k) return; e.preventDefault(); if (!e.repeat) press(k, true); });
  document.addEventListener("keyup", e => { const k = KEYMAP[e.code]; if (!active || !k) return; e.preventDefault(); press(k, false); });
  document.querySelectorAll("#kingdom [data-k]").forEach(b => {
    const k = b.dataset.k;
    b.addEventListener("pointerdown", e => { e.preventDefault(); press(k, true); });
    const off = () => press(k, false);
    b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
  });

  /* ---------- save ---------- */
  function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { return null; } }
  function writeSave(extra) {
    const s = Object.assign({ v: 1, level: 1, abilities: [], equipped: null, bosses: [], completed: [], monsters: 0, playtime: 0, saved: "" }, loadSave() || {}, extra || {});
    s.saved = new Date().toISOString();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
  }
  const eraseSave = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} };

  /* ---------- drawing helpers ---------- */
  function txt(s, x, y, col = "#fff6fb", align = "left", size = 8) {
    c.font = size + "px " + FONT; c.textAlign = align; c.textBaseline = "top";
    c.fillStyle = "#120b1a"; c.fillText(s, x + 1, y + 1);
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function box(x, y, w, h, fill = "#1d1424", edge = "#f2d7ff") {
    c.fillStyle = "#0b0712"; c.fillRect(x, y, w, h);
    c.fillStyle = fill; c.fillRect(x + 1, y + 1, w - 2, h - 2);
    c.fillStyle = edge; c.fillRect(x + 2, y + 1, w - 4, 1); c.fillRect(x + 2, y + h - 2, w - 4, 1);
    c.fillRect(x + 1, y + 2, 1, h - 4); c.fillRect(x + w - 2, y + 2, 1, h - 4);
  }
  function blit(grid, pal, key, x, y, flip, scale = 1) {
    const cvs = A.bake(grid, pal, key);
    c.save(); c.imageSmoothingEnabled = false;
    if (flip) { c.translate(Math.round(x) + grid.w * scale, Math.round(y)); c.scale(-1, 1); c.drawImage(cvs, 0, 0, grid.w * scale, grid.h * scale); }
    else c.drawImage(cvs, Math.round(x), Math.round(y), grid.w * scale, grid.h * scale);
    c.restore();
  }
  const quant = (t, m) => ((Math.floor(t) % m) + m) % m;
  function heroBlit(x, y, face, anim, t, fire, scale = 1) {
    const q = quant(t, 48);
    blit(K.SPRITES.hero(anim, q, fire), fire ? PAL.heroFire : PAL.hero, "hero:" + anim + ":" + q + ":" + fire, x, y, face < 0, scale);
  }
  const rnd = (seed) => { let s = seed | 0; return () => { s = (s * 1664525 + 1013904223) | 0; return ((s >>> 8) & 0xffff) / 65536; }; };
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function wrap(s, max) {
    const out = []; let row = "";
    for (const w of s.split(" ")) {
      const test = row ? row + " " + w : w;
      if (test.length > max) { out.push(row); row = w; } else row = test;
    }
    if (row) out.push(row);
    return out;
  }

  /* ---------- particles and effects ---------- */
  const parts = [];
  const burst = (x, y, cols, n = 10, sp = 1.8, life = 26) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = sp * (0.4 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.8, life: life * (0.6 + Math.random() * 0.6), max: life, col: cols[i % cols.length], g: 0.07 }); } };
  const embers = []; // rising ambient embers for the forest and the boss
  function updateParts() {
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx; p.y += p.vy; p.vy += p.g || 0.06; if (--p.life <= 0) parts.splice(i, 1); }
  }
  function drawParts(camX) {
    for (const p of parts) { c.globalAlpha = Math.max(0.15, p.life / p.max); c.fillStyle = p.col; c.fillRect(Math.round(p.x - camX), Math.round(p.y), 2, 2); }
    c.globalAlpha = 1;
  }

  /* ---------- screen and state ---------- */
  const S = {
    screen: "title", titleSel: 0, pauseSel: 0, settingsSel: 0, saveSel: 0, invSel: 0, confirm: null, fast: false,
    toast: "", toastT: 0, bannerT: 0, banner: "", frame: 0, shake: 0, flash: 0,
    level: null, playtime: 0, sessionStart: 0, confirmTarget: null,
    progress: { abilities: [], equipped: null, bosses: [], completed: [], monsters: 0, potions: 0, maxHp: 5, swordLevel: 1, opened: [], broken: [], talked: [] },
  };
  let acc = 0, last = 0, raf = 0;
  const toast = (msg, t = 150) => { S.toast = msg; S.toastT = t; };
  const banner = (msg, t = 150) => { S.banner = msg; S.bannerT = t; };

  /* ---------- story runner ---------- */
  const story = { lines: [], i: 0, typed: 0, onEnd: null };
  function startStory(lines, onEnd) { story.lines = lines; story.i = 0; story.typed = 0; story.onEnd = onEnd; S.screen = "story"; AUD.playTrack(lines[0] && lines[0].bg === "forest" ? "forest" : "title"); }
  function storyAdvance() {
    const L = story.lines[story.i];
    if (story.typed < L.text.length) { story.typed = L.text.length; return; }
    if (story.i + 1 < story.lines.length) { story.i++; story.typed = 0; AUD.sfx("blip"); }
    else { const f = story.onEnd; story.onEnd = null; AUD.sfx("confirm"); if (f) f(); }
  }
  function drawStory() {
    const L = story.lines[story.i];
    drawBackground(L.bg, S.frame, 0);
    const feet = 128;
    (L.cast || []).forEach((p, k) => {
      const dir = p.face || 1, t = S.frame + k * 7;
      if (p.c === "A") heroBlit(p.x - 16, feet - 40, dir, "idle", t / 2, false, 2);
      else if (p.c === "S") blit(K.SPRITES.aishal(Math.floor(t / 8)), PAL.aishal, "aishal:" + (Math.floor(t / 8) % 2), p.x - 16, feet - 40, dir < 0, 2);
      else if (p.c === "K") blit(K.SPRITES.king(Math.floor(t / 8)), PAL.king, "king:" + (Math.floor(t / 8) % 2), p.x - 22, feet - 60, dir < 0, 2);
      else if (p.c === "M") blit(K.SPRITES.emberBat(t), PAL.emberBat, "eb:" + (Math.floor(t / 4) % 2), p.x - 14, feet - 40, dir < 0, 2);
      else if (p.c === "N") blit(K.SPRITES.maro(Math.floor(t / 20)), PAL.maro, "maro:" + (Math.floor(t / 20) % 2), p.x - 14, feet - 44, dir < 0, 2);
    });
    if (S.flash > 0) { c.fillStyle = "rgba(255,255,255," + (S.flash / 14) + ")"; c.fillRect(0, 0, W, H); }
    // dialogue box
    box(6, 134, 308, 60, "#1d1424", "#f2d7ff");
    const name = L.who;
    c.fillStyle = name === "King Kirito" ? "#8e2a5e" : name === "Aishal" ? "#e9579a" : name === "Aawshrit" ? "#2f6fb3" : "#5c4b7a";
    c.fillRect(14, 126, name.length * 8 + 14, 14);
    c.fillStyle = "#f2d7ff"; c.fillRect(14, 126, name.length * 8 + 14, 1);
    txt(name, 21, 130, "#ffffff");
    const shown = L.text.slice(0, story.typed);
    wrap(shown, 34).forEach((row, k) => txt(row, 16, 146 + k * 12, "#fff6fb"));
    if (story.typed >= L.text.length && S.frame % 40 < 26) { c.fillStyle = "#ffd23f"; c.fillRect(288, 180, 4, 4); c.fillRect(290, 184, 2, 2); }
  }
  function updateStory() {
    if (story.typed < story.lines[story.i].text.length) story.typed++;
    if (S.flash > 0) S.flash--;
    if (edge("b") || edge("a")) storyAdvance();
  }

  /* ---------- backgrounds ---------- */
  function drawBackground(kind, t, cam) {
    if (kind === "vision") {
      c.fillStyle = "#1d1433"; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(255,255,255," + (0.2 + hash(i, 5) * 0.6) + ")"; c.fillRect(hash(i, 1) * W, hash(i, 2) * H, 1, 1); }
      c.fillStyle = "rgba(255,143,184,0.2)"; c.beginPath(); c.arc(160, 80, 46 + Math.sin(t / 20) * 3, 0, Math.PI * 2); c.fill();
      return;
    }
    if (kind === "cave") { A.drawLandscape(c, "cave", cam, t); return; }
    if (kind === "forest" || kind === "wake") { A.drawLandscape(c, kind === "wake" ? "storm" : "forest", cam, t); return; }
    if (kind === "meadow") { A.drawLandscape(c, "meadow", 0, t); return; }
    if (kind === "dusk") { A.drawLandscape(c, "dusk", 0, t); return; }
    if (kind === "storm") {
      A.drawLandscape(c, "storm", 0, t);
      c.strokeStyle = "rgba(200,215,255,0.5)"; c.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const x = (hash(i, 9) * W + t * 3) % W, y = (hash(i, 8) * H + t * 6) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y + 6); c.stroke(); }
      if (S.frame % 170 < 4) { c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(0, 0, W, H); }
    }
  }

  /* ---------- the title ---------- */
  function drawTitle() {
    drawBackground("dusk", S.frame, 0);
    // castle on the hill
    c.fillStyle = "#120b1a";
    c.fillRect(214, 92, 74, 60); c.fillRect(206, 84, 18, 68); c.fillRect(272, 84, 18, 68);
    for (let i = 0; i < 4; i++) c.fillRect(214 + i * 20, 84, 8, 6);
    c.fillRect(246, 74, 6, 20); c.fillRect(249, 64, 2, 10);
    c.fillStyle = "#ff8f6b"; c.fillRect(250, 96, 3, 4); c.fillRect(226, 110, 3, 4); // lit windows
    // ash falling
    c.fillStyle = "#c8c0d8";
    for (let i = 0; i < 30; i++) { const x = (hash(i, 3) * W + S.frame * (0.2 + hash(i, 4) * 0.4)) % W, y = (hash(i, 6) * H + S.frame * (0.3 + hash(i, 7) * 0.5)) % H; c.fillRect(x, y, 1, 1); }
    txt("AAWSHRIT", 24, 18, "#ffd23f", "left", 16);
    txt("THE KINGDOM OF ASHES", 24, 44, "#ffd6e6", "left", 8);
    heroBlit(240, 156, 1, "idle", S.frame / 3, false, 2);
    const items = ["NEW GAME", "CONTINUE", "SETTINGS", "SAVE DATA"];
    items.forEach((s, i) => {
      const dis = i === 1 && !loadSave();
      const y = 84 + i * 18;
      if (i === S.titleSel) { c.fillStyle = "rgba(255,143,184,0.25)"; c.fillRect(18, y - 3, 150, 14); txt(">", 22, y, "#ffd23f"); }
      txt(s, 36, y, dis ? "#7a6a8a" : "#fff6fb");
    });
    txt("ARROWS OR D-PAD: MOVE   A: CHOOSE", 4, 190, "#b9a8d8", "left", 6);
  }
  function updateTitle() {
    const n = 4;
    if (edge("down")) { S.titleSel = (S.titleSel + 1) % n; AUD.sfx("select"); }
    if (edge("up")) { S.titleSel = (S.titleSel + n - 1) % n; AUD.sfx("select"); }
    if (edge("a") || edge("start")) {
      AUD.sfx("confirm");
      if (S.titleSel === 0) { if (loadSave()) { S.confirm = { text: "START A NEW GAME?\nYOUR SAVE WILL BE ERASED.", yes: () => { eraseSave(); newGame(); } }; S.screen = "confirm"; } else newGame(); }
      if (S.titleSel === 1) { if (loadSave()) continueGame(); else AUD.sfx("cancel"); }
      if (S.titleSel === 2) { S.settingsSel = 0; S.screen = "settings"; }
      if (S.titleSel === 3) { S.saveSel = 0; S.screen = "savedata"; }
    }
  }

  /* ---------- settings ---------- */
  function drawSettings() {
    drawBackground("dusk", S.frame, 0);
    box(20, 14, 280, 172, "#1d1424", "#f2d7ff");
    txt("SETTINGS", 160, 28, "#ffd23f", "center", 12);
    const rows = [
      ["MUSIC", AUD.settings.music ? "ON" : "OFF"],
      ["SOUND EFFECTS", AUD.settings.sfx ? "ON" : "OFF"],
      ["MUSIC VOLUME", String(AUD.settings.musicVol)],
      ["SOUND VOLUME", String(AUD.settings.sfxVol)],
      ["BACK", ""],
    ];
    rows.forEach(([k, v], i) => {
      const y = 62 + i * 22;
      if (i === S.settingsSel) txt(">", 34, y, "#ffd23f");
      txt(k, 50, y, "#fff6fb");
      if (v) txt(v, 270, y, "#ffd6e6", "right");
    });
    txt("LEFT/RIGHT CHANGE  A TOGGLE  B BACK", 160, 170, "#b9a8d8", "center", 6);
  }
  function updateSettings() {
    const n = 5;
    if (edge("down")) { S.settingsSel = (S.settingsSel + 1) % n; AUD.sfx("select"); }
    if (edge("up")) { S.settingsSel = (S.settingsSel + n - 1) % n; AUD.sfx("select"); }
    const sel = S.settingsSel;
    const step = edge("right") ? 1 : edge("left") ? -1 : 0;
    if (sel === 2 && step) AUD.setSetting("musicVol", Math.max(0, Math.min(10, AUD.settings.musicVol + step)));
    if (sel === 3 && step) { AUD.setSetting("sfxVol", Math.max(0, Math.min(10, AUD.settings.sfxVol + step))); AUD.sfx("click"); }
    if (edge("a") && sel === 0) AUD.setSetting("music", !AUD.settings.music);
    if (edge("a") && sel === 1) AUD.setSetting("sfx", !AUD.settings.sfx);
    if ((edge("a") && sel === 4) || edge("b")) { AUD.sfx("cancel"); S.screen = S.returnTo === "pause" ? "pause" : "title"; S.returnTo = null; }
  }

  /* ---------- save data screen ---------- */
  function drawSaveData() {
    drawBackground("dusk", S.frame, 0);
    box(20, 14, 280, 172, "#1d1424", "#f2d7ff");
    txt("SAVE DATA", 160, 26, "#ffd23f", "center", 12);
    const s = loadSave();
    if (!s) { txt("NO SAVED GAME YET.", 160, 70, "#fff6fb", "center"); }
    else {
      txt("CHAPTER: " + (s.completed.includes(1) ? "1 CLEARED" : "1 IN PROGRESS"), 36, 56);
      txt("POWERS: " + (s.abilities.length ? s.abilities.join(", ") : "NONE"), 36, 72);
      txt("EQUIPPED: " + (s.equipped || "SWORD"), 36, 88);
      txt("BOSSES DEFEATED: " + s.bosses.length + "/1", 36, 104);
      txt("MONSTERS INHALED: " + (s.monsters || 0) + "  POTIONS: " + (s.potions || 0), 36, 120);
      txt("SAVED: " + new Date(s.saved).toLocaleString().slice(0, 17), 36, 136, "#b9a8d8", "left", 6);
    }
    const y = 160;
    if (S.saveSel === 0) txt(">", 36, y, "#ffd23f");
    txt(s ? "ERASE SAVE" : "BACK", 50, y, s ? "#ffb3c0" : "#fff6fb");
    if (s && S.saveSel === 1) txt(">", 36, y + 14, "#ffd23f");
    if (s) txt("BACK", 50, y + 14, "#fff6fb");
  }
  function updateSaveData() {
    const s = loadSave();
    const n = s ? 2 : 1;
    if (edge("down")) { S.saveSel = (S.saveSel + 1) % n; AUD.sfx("select"); }
    if (edge("up")) { S.saveSel = (S.saveSel + n - 1) % n; AUD.sfx("select"); }
    if (edge("b") || (edge("a") && (!s || S.saveSel === 1))) { AUD.sfx("cancel"); S.screen = "title"; return; }
    if (edge("a") && s && S.saveSel === 0) { S.confirm = { text: "ERASE YOUR SAVED GAME?", yes: () => { eraseSave(); toast("SAVE ERASED"); } }; S.screen = "confirm"; }
  }
  function drawConfirm() {
    drawBackground("dusk", S.frame, 0);
    box(40, 60, 240, 80, "#1d1424", "#ffb3c0");
    wrap(S.confirm.text, 30).forEach((row, i) => txt(row, 160, 80 + i * 14, "#fff6fb", "center"));
    txt("A: YES    B: NO", 160, 122, "#ffd23f", "center");
  }
  function updateConfirm() {
    if (edge("a")) { AUD.sfx("confirm"); const f = S.confirm.yes; S.confirm = null; S.screen = "title"; f(); }
    if (edge("b")) { AUD.sfx("cancel"); S.confirm = null; S.screen = "title"; }
  }

  /* ---------- starting a game ---------- */
  function freshProgress() { return { abilities: [], equipped: null, bosses: [], completed: [], monsters: 0, potions: 0, maxHp: 5, swordLevel: 1, opened: [], broken: [], talked: [] }; }
  function newGame() {
    S.progress = freshProgress();
    AUD.sfx("confirm");
    startStory(K.STORY_INTRO, () => beginLevel(K.levels[0]));
  }
  function continueGame() {
    const s0 = loadSave() || {};
    S.progress = Object.assign(freshProgress(), {
      abilities: s0.abilities || [], equipped: s0.equipped || null, bosses: s0.bosses || [], completed: s0.completed || [],
      monsters: s0.monsters || 0, potions: s0.potions || 0, maxHp: s0.maxHp || 5, swordLevel: s0.swordLevel || 1,
      opened: s0.opened || [], broken: s0.broken || [], talked: s0.talked || [],
    });
    beginLevel(K.levels[0]);
  }
  /* ---------- the level runtime (generic) ---------- */
  let LV = null; // the running level
  function groundAt(x) {
    for (const [a, b, y] of LV.def.ground) if (x >= a && x <= b) return y;
    return null;
  }
  function buildLevel(def) {
    const L = {
      def, cam: 0, solids: [], plats: [], monsters: [], shots: [], enemyShots: [], boss: null,
      door: Object.assign({ open: false, appear: 0 }, def.door), bossDone: false, arenaOn: false, doorUsed: false,
      kills: 0, inhaled: 0, timer: 0, chests: [], npcs: [], props: [],
    };
    def.ground.forEach(([a, b, y]) => L.solids.push({ x: a, y, w: b - a, h: 200 - y }));
    (def.cracks || []).forEach(cr => { if (!S.progress.broken.includes(cr.id)) L.solids.push({ x: cr.x, y: cr.y, w: cr.w, h: cr.h, crack: cr.id }); });
    def.platforms.forEach(([x, y, w]) => L.plats.push({ x, y, w, h: 6 }));
    def.spawns.forEach(sp => L.monsters.push(spawnMonster(sp.type, sp.x, sp.y)));
    (def.chests || []).forEach(ch => L.chests.push(Object.assign({ open: S.progress.opened.includes(ch.id) }, ch)));
    (def.npcs || []).forEach(n => L.npcs.push(Object.assign({}, n)));
    L.hero = newHero(def.start);
    if (def.boss) L.boss = spawnBoss(def.boss);
    L.props = def.props.map(([x, kind]) => ({ x, kind }));
    return L;
  }
  function newHero(p) {
    const mh = S.progress.maxHp || 5;
    return { x: p.x, y: p.y, w: 10, h: 16, vx: 0, vy: 0, ground: false, coyote: 0, jumpBuf: 0, face: 1, hp: mh, maxHp: mh, inv: 0, dead: 0,
      atk: 0, atkId: 0, cool: 0, mode: "idle", target: null, eatT: 0, gainT: 0, walk: 0, squash: 0, hurtT: 0, swing: false, fire: S.progress.equipped === "FIRE" };
  }
  function spawnMonster(type, x, y) {
    const d = K.MONSTERS[type];
    return { type, d, x, y, w: 12, h: 12, vx: (Math.random() < 0.5 ? -1 : 1) * d.speed, vy: 0, home: x, homeY: y, t: 0, hp: d.hp, alive: true, hurt: 0, ground: false, pulled: false, cool: 60 + Math.random() * 60, dive: 0, bob: Math.random() * 6 };
  }
  function spawnBoss(b) {
    const restY = b.y - 30; // b.y is the ground line the boss stands on
    return { name: b.name, x: b.x, y: restY + 30, restY, hp: b.hp, maxHp: b.hp, vx: 0, vy: 0, ground: false, state: "rise", timer: 0, pi: 0, pattern: null,
      patterns: b.patterns, hurt: 0, alive: true, w: 22, h: 30, t: 0, mode: "idle", roots: [], intro: b.intro };
  }

  function beginLevel(def) {
    S.level = def;
    LV = buildLevel(def);
    S.screen = "play";
    S.fast = false;
    AUD.playTrack(def.music);
    banner("LEVEL 1  " + def.name, 160);
    S.sessionStart = performance.now();
  }
  function respawn() {
    const def = LV.def;
    LV = buildLevel(def);
    LV.hero.hp = LV.hero.maxHp;
    S.progress.equipped && (LV.hero.fire = S.progress.equipped === "FIRE");
    toast("AAWSHRIT GETS BACK UP", 140);
  }

  /* hero physics: solid ground, and one-way platforms that you land on from above */
  function collideSolids(e, axis) {
    let hit = false;
    for (const s of LV.solids) {
      if (e.x + e.w <= s.x || e.x >= s.x + s.w || e.y + e.h <= s.y || e.y >= s.y + s.h) continue;
      hit = true;
      if (axis === "x") { if (e.vx > 0) e.x = s.x - e.w; else if (e.vx < 0) e.x = s.x + s.w; e.vx = 0; }
      else if (e.vy >= 0) { e.y = s.y - e.h; e.vy = 0; e.ground = true; }
      else { e.y = s.y + s.h; e.vy = 0; }
    }
    if (axis === "y" && e.vy >= 0) {
      for (const p of LV.plats) {
        const was = e.y + e.h - e.vy <= p.y + 1;
        if (was && e.x + e.w > p.x && e.x < p.x + p.w && e.y + e.h >= p.y && e.y + e.h <= p.y + p.h + 3) { e.y = p.y - e.h; e.vy = 0; e.ground = true; }
      }
    }
    return hit;
  }
  function physics(e, gravity = true) {
    e.x += e.vx; collideSolids(e, "x");
    if (gravity) { e.vy = Math.min(5, e.vy + G); e.ground = false; }
    e.y += e.vy; collideSolids(e, "y");
  }
  function hurtHero(from) {
    const h = LV.hero;
    if (h.inv > 0 || h.dead > 0) return;
    h.hp--; h.inv = 90; h.hurtT = 22; h.vy = -3; h.vx = h.x > from ? 2 : -2; h.mode = "idle";
    if (h.target) { h.target.pulled = false; h.target = null; }
    S.shake = 6; AUD.sfx("hurt");
    burst(h.x + 5, h.y + 8, ["#ff4f8b", "#ffd6e6"], 8);
    if (h.hp <= 0) { h.dead = 110; AUD.sfx("death"); }
  }
  function hurtBoss(dmg) {
    const b = LV.boss;
    b.hp -= dmg; b.hurt = 12; AUD.sfx("bossHit"); S.shake = 4;
    burst(b.x + 11, b.baseY - 14, ["#ffd23f", "#ff6a3d", "#fff1a8"], 10, 2.2);
    if (b.hp <= 0 && b.alive) { b.alive = false; b.state = "dying"; b.timer = 0; }
  }
  function monsterHurt(m, dmg) {
    m.hp -= dmg; m.hurt = 10;
    burst(m.x + 6, m.y + 6, m.d.ability === "FIRE" ? ["#ff6a3d", "#ffd23f"] : ["#9bdc7a", "#ffffff"], 8);
    if (m.hp <= 0) killMonster(m);
    else AUD.sfx(m.d.sound);
  }
  function killMonster(m) {
    m.alive = false; m.deadT = 18; LV.kills++;
    burst(m.x + 6, m.y + 6, ["#ffd23f", "#ff6a3d", "#fff6fb"], 16, 2.4, 34);
    AUD.sfx(m.d.death);
  }

  function swordDmg() { return S.progress.swordLevel >= 2 ? 2 : 1; }
  function breakCrack(sd) {
    LV.solids = LV.solids.filter(x => x !== sd);
    if (!S.progress.broken.includes(sd.crack)) S.progress.broken.push(sd.crack);
    burst(sd.x + 5, sd.y + 20, ["#8a7f99", "#c8c0d8", "#5c5468"], 22, 2.4, 34);
    AUD.sfx("stoneSmash"); S.shake = 5; toast("THE CRACKED WALL CRUMBLES!", 150);
    saveProgress();
  }
  function grantItem(item) {
    if (item === "potion") { S.progress.potions = (S.progress.potions || 0) + 1; banner("FOUND A POTION", 130); }
    if (item === "sword") { S.progress.swordLevel = 2; banner("SWORD UPGRADED: STEEL", 150); }
    if (item === "heart") {
      S.progress.maxHp = (S.progress.maxHp || 5) + 1;
      if (LV) { LV.hero.maxHp = S.progress.maxHp; LV.hero.hp = LV.hero.maxHp; }
      banner("HEART CONTAINER: +1 MAX HP", 150);
    }
    AUD.sfx("abilityGain");
  }
  function nearThing(o, w, hh) { const h = LV.hero; return Math.abs((o.x + w / 2) - (h.x + 5)) < 28 && Math.abs((o.y + hh / 2) - (h.y + 8)) < 26; }
  function tryInteract() {
    const h = LV.hero;
    if (h.dead || h.mode !== "idle") return false;
    for (const n of LV.npcs) if (nearThing(n, 14, 22)) { talk(n); return true; }
    for (const ch of LV.chests) if (!ch.open && nearThing(ch, 14, 10)) { openChest(ch); return true; }
    return false;
  }
  function talk(n) {
    const first = !S.progress.talked.includes(n.id);
    if (first) S.progress.talked.push(n.id);
    AUD.sfx("select");
    startStory(first ? K.STORY_MARO_FIRST : K.STORY_MARO_AGAIN, () => {
      S.screen = "play"; AUD.playTrack(LV.def.music);
      if (first) { grantItem("potion"); saveProgress(); }
    });
  }
  function openChest(ch) {
    ch.open = true;
    if (!S.progress.opened.includes(ch.id)) S.progress.opened.push(ch.id);
    grantItem(ch.item);
    AUD.sfx("doorOpen");
    burst(ch.x + 7, ch.y + 4, ["#ffd23f", "#fff6fb", "#ff8fb8"], 18, 2.2, 36);
    saveProgress();
  }
  function usePotion() {
    const h = LV.hero;
    if ((S.progress.potions || 0) <= 0) { AUD.sfx("cancel"); toast("NO POTIONS LEFT"); return; }
    if (h.hp >= h.maxHp) { AUD.sfx("cancel"); toast("ALREADY AT FULL HEALTH"); return; }
    S.progress.potions--; h.hp = Math.min(h.maxHp, h.hp + 3);
    AUD.sfx("confirm"); toast("HEALED!"); burst(h.x + 5, h.y + 8, ["#ff4f8b", "#ffd6e6"], 10);
    saveProgress();
  }

  function updateHero() {
    const h = LV.hero, def = LV.def;
    if (h.dead > 0) { h.dead--; if (h.dead === 0) respawn(); return; }
    if (h.inv > 0) h.inv--;
    if (h.atk > 0) h.atk--;
    if (h.cool > 0) h.cool--;
    if (h.squash > 0) h.squash--;
    if (h.hurtT > 0) h.hurtT--;
    if (h.gainT > 0) h.gainT--;
    const interacted = edge("a") && tryInteract();
    // walking
    const inhaling = h.mode === "inhale" || h.mode === "eat" || h.mode === "gain";
    if (inhaling) h.vx = 0;
    else if (pad.left) { h.vx = -1.4; h.face = -1; } else if (pad.right) { h.vx = 1.4; h.face = 1; } else h.vx = 0;
    if (h.hurtT > 0) h.vx = h.vx * 0.5;
    // jumping: coyote time and jump buffer make it forgiving
    if (h.ground) h.coyote = 5; else if (h.coyote > 0) h.coyote--;
    if (edge("a") && !inhaling && !interacted) h.jumpBuf = 5; else if (h.jumpBuf > 0) h.jumpBuf--;
    if (h.jumpBuf > 0 && h.coyote > 0 && !inhaling) { h.vy = -5.6; h.coyote = 0; h.jumpBuf = 0; h.ground = false; h.squash = -6; AUD.sfx("jump"); }
    if (!pad.a && h.vy < 0) h.vy += G * 1.4;
    const wasGround = h.ground;
    physics(h);
    if (h.y > 200) { h.hp = 0; h.dead = 110; AUD.sfx("death"); }
    if (!wasGround && h.ground) { AUD.sfx("land"); h.squash = 6; }
    if (h.vx !== 0 && h.ground) { h.walk++; if (h.walk % 9 === 0) AUD.sfx("step"); }
    // B: inhale (hold next to a monster), use the power, or swing the sword
    const inFront = m => m.alive && m.d.ability && Math.abs(m.y - h.y) < 18 && (m.x + 6 - (h.x + 5)) * h.face >= -4 && (m.x + 6 - (h.x + 5)) * h.face <= 58;
    h.swing = h.swing && h.atk > 0;
    if (h.mode === "idle" && edge("b")) {
      const near = LV.monsters.find(inFront);
      if (near) { h.mode = "inhale"; h.target = near; near.pulled = true; AUD.sfx("inhale"); }
      else if (S.progress.equipped === "FIRE" && h.cool === 0) {
        LV.shots.push({ x: h.x + (h.face > 0 ? h.w : -6), y: h.y + 5, vx: h.face * 3.2, life: 100, t: 0 });
        h.cool = 26; h.atk = 12; h.swing = false; AUD.sfx("fireShot");
      } else if (h.atk === 0) { h.atk = 12; h.swing = true; h.atkId = ++LV.timer; AUD.sfx("swordSwing"); }
    }
    if (h.mode === "inhale") {
      if (!pad.b || !h.target || !h.target.alive) { if (h.target) h.target.pulled = false; h.target = null; h.mode = "idle"; }
      else {
        const m = h.target, tx = h.x + 5 + h.face * 4, ty = h.y + 9;
        const dx = tx - (m.x + 6), dy = ty - (m.y + 6), d = Math.hypot(dx, dy);
        m.x += dx / Math.max(1, d) * 1.6; m.y += dy / Math.max(1, d) * 1.6; m.vx = 0; m.vy = 0;
        if (LV.timer % 12 === 0) AUD.sfx("inhale");
        if (d < 7) { h.mode = "eat"; h.eatT = 26; m.alive = false; m.eaten = true; AUD.sfx("chomp"); burst(tx, ty, ["#ffffff", "#ffd6e6"], 8, 1.2, 18); }
      }
    } else if (h.mode === "eat") {
      if (--h.eatT <= 0) {
        h.mode = "gain"; h.gainT = 80;
        const ab = h.target.d.ability;
        if (ab && !S.progress.abilities.includes(ab)) S.progress.abilities.push(ab);
        if (ab) S.progress.equipped = ab;
        h.fire = S.progress.equipped === "FIRE";
        h.target = null; LV.inhaled++; S.progress.monsters = (S.progress.monsters || 0) + 1;
        AUD.sfx("abilityGain"); banner("POWER COPIED: " + K.ABILITIES[ab].name.toUpperCase(), 130);
        burst(h.x + 5, h.y + 6, ["#ffd23f", "#ff6a3d", "#ffffff"], 30, 2.6, 40);
      }
    } else if (h.mode === "gain") {
      if (h.gainT <= 0) h.mode = "idle";
    }
    // ability and sword hitboxes
    if (h.atk > 0 && h.swing) {
      const hb = { x: h.face > 0 ? h.x + h.w : h.x - 13, y: h.y + 1, w: 13, h: 13 };
      for (const m of LV.monsters) if (m.alive && overlap(hb, m) && m.hitId !== h.atkId) { m.hitId = h.atkId; monsterHurt(m, swordDmg()); }
      if (LV.boss && LV.boss.alive && LV.boss.state !== "intro" && overlap(hb, bossBox()) && LV.boss.hitId !== h.atkId) { LV.boss.hitId = h.atkId; hurtBoss(swordDmg()); }
      for (const sd of LV.solids.slice()) if (sd.crack && overlap(hb, sd)) breakCrack(sd);
    }
    // the hero touching a monster hurts him (only if not being inhaled)
    if (h.mode === "idle" || h.mode === "inhale") for (const m of LV.monsters) if (m.alive && !m.pulled && overlap(h, m)) hurtHero(m.x);
    // the exit door
    if (LV.door.open && overlap(h, LV.door) && (edge("a") || edge("b"))) { onDoor(); }
    // camera
    const want = h.x + h.w / 2 - W / 2;
    const lo = 0, hi = Math.max(0, def.width - W);
    LV.cam += (Math.max(lo, Math.min(hi, want)) - LV.cam) * 0.15;
    if (LV.boss && LV.boss.state === "intro" || (LV.boss && LV.boss.state !== "rise" && LV.boss.alive && LV.arenaOn)) LV.cam = Math.max(lo, Math.min(hi, def.arena.x));
  }
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function bossBox() { const b = LV.boss; return { x: b.x, y: b.y, w: 22, h: 30 }; }

  function updateMonsters() {
    const h = LV.hero;
    for (const m of LV.monsters) {
      if (!m.alive) { if (m.deadT > 0) m.deadT--; continue; }
      m.t++; if (m.hurt > 0) m.hurt--;
      if (m.pulled) continue;
      const d = m.d, dist = Math.abs(m.x - h.x);
      if (d.ai === "walk") {
        const v = m.vx; physics(m);
        if (Math.abs(m.x - m.home) > 40 || (m.vx === 0)) m.vx = -Math.sign(m.x - m.home || 1) * Math.abs(v || d.speed);
        if (m.vx === 0) m.vx = d.speed;
      } else if (d.ai === "hop") {
        if (m.ground) { m.vx *= 0.6; if (m.cool-- <= 0 && dist < 130) { m.vy = -3.6; m.vx = (h.x < m.x ? -1 : 1) * d.speed * 1.5; m.cool = 70; AUD.sfx(d.sound); } else if (m.cool <= 0) m.cool = 40; }
        physics(m);
      } else if (d.ai === "fly") {
        if (m.dive > 0) { m.dive--; m.x += m.dvx; m.y += m.dvy; if (m.y > 170) m.dive = 0; }
        else {
          m.x += m.vx * 0.9; if (Math.abs(m.x - m.home) > 40) m.vx = -m.vx;
          m.y = m.homeY + Math.sin((m.t + m.bob * 10) / 22) * 8;
          if (dist < 110 && m.cool-- <= 0) { m.dive = 40; m.dvx = (h.x - m.x) / 40; m.dvy = (h.y - m.y) / 40; m.cool = 120; AUD.sfx(d.sound); }
        }
      }
      if (m.alive && !h.dead && h.mode !== "gain" && overlap(h, m) && !m.pulled) hurtHero(m.x);
    }
    LV.monsters = LV.monsters.filter(m => m.alive || m.deadT > 0);
  }

  /* ---------- shots ---------- */
  function updateShots() {
    LV.shots = LV.shots.filter(s => {
      s.x += s.vx; s.life--; s.t++;
      if (s.life <= 0) return false;
      for (const m of LV.monsters) if (m.alive && overlap({ x: s.x, y: s.y, w: 6, h: 6 }, m)) { monsterHurt(m, 1); burst(s.x, s.y, ["#ff6a3d", "#ffd23f"], 8); return false; }
      const b = LV.boss;
      if (b && b.alive && b.state !== "intro" && overlap({ x: s.x, y: s.y, w: 6, h: 6 }, bossBox())) { hurtBoss(2); burst(s.x, s.y, ["#ff6a3d", "#ffd23f"], 10); return false; }
      if (s.x < LV.cam - 20 || s.x > LV.cam + W + 20) return false;
      return true;
    });
    LV.enemyShots = LV.enemyShots || [];
    LV.enemyShots = LV.enemyShots.filter(s => {
      s.t = (s.t || 0) + 1;
      if (s.shock) { s.x += s.vx; s.life--; if (s.life <= 0) return false; if (!LV.hero.dead && LV.hero.ground && overlap({ x: s.x, y: GY_LINE - 6, w: 8, h: 6 }, LV.hero)) { hurtHero(s.x); return false; } return true; }
      s.vy += 0.05; s.x += s.vx; s.y += s.vy;
      if (s.y > GY_LINE + 10) { burst(s.x, GY_LINE, ["#ff6a3d", "#ffd23f"], 6); return false; }
      if (!LV.hero.dead && overlap({ x: s.x, y: s.y, w: 5, h: 5 }, LV.hero)) { hurtHero(s.x); return false; }
      return true;
    });
  }

  /* ---------- the Ashroot Guardian ---------- */
  function updateBoss() {
    const b = LV.boss, h = LV.hero, def = LV.def;
    if (!b) return;
    if (!LV.arenaOn && h.x >= def.arena.trigger && b.state === "rise") { LV.arenaOn = true; b.state = "intro"; b.timer = 0; AUD.sfx("bossAppear"); AUD.playTrack(def.bossMusic); banner(b.name, 200); S.shake = 10; }
    if (b.hurt > 0) b.hurt--;
    b.t++;
    if (b.state === "intro") {
      b.timer++;
      const k = Math.min(1, b.timer / 120);
      b.y = b.restY + 30 - 30 * k; // rises out of the ground
      if (b.timer >= 150) { b.state = "idle"; b.timer = 0; b.y = b.restY; }
      if (b.timer % 14 === 0) burst(b.x + 11, GY_LINE, ["#8a5a2b", "#5c3c22"], 4, 1.6, 24);
      return;
    }
    if (b.state === "dying") {
      b.timer++;
      b.mode = "hurt";
      if (b.timer % 6 === 0) burst(b.x + 6 + Math.random() * 14, b.y + Math.random() * 26, ["#ffd23f", "#ff6a3d", "#fff6fb", "#8a2010"], 8, 2.4, 30);
      if (b.timer % 20 === 0) AUD.sfx("boom");
      if (b.timer === 1) { AUD.sfx("bossDefeat"); S.flash = 14; banner("ASHROOT GUARDIAN FALLS", 160); }
      S.shake = 3;
      if (b.timer >= 140) { b.state = "dead"; onBossDefeated(); }
      return;
    }
    // boss contact damage
    if (!h.dead && overlap(h, bossBox())) hurtHero(b.x);
    const speedUp = b.hp <= b.maxHp / 2 ? 0.75 : 1;
    if (b.state === "idle") {
      b.mode = "idle";
      if (b.timer++ > 70 * speedUp) { b.state = "tele"; b.timer = 0; b.pattern = b.patterns[b.pi % b.patterns.length]; AUD.sfx("boom"); }
    } else if (b.state === "tele") {
      b.mode = "charge";
      b.timer++;
      if (b.timer % 6 === 0) burst(b.x + 11, b.y + 14, ["#ff6a3d", "#ffd23f"], 2, 1, 14);
      if (b.timer > 44 * speedUp) { b.state = "act"; b.timer = 0; startAttack(b.pattern); }
    } else if (b.state === "act") {
      b.timer++;
      if (b.pattern === "stomp") {
        physics(b, true);
        if (b.ground && b.timer > 5) { b.state = "recover"; b.timer = 0; b.vx = 0; S.shake = 10; AUD.sfx("stoneSmash"); for (const dir of [-1, 1]) LV.enemyShots.push({ x: b.x + 11, y: GY_LINE - 4, vx: dir * 2.6, shock: true, life: 60 }); burst(b.x + 11, GY_LINE, ["#8a5a2b", "#ffd23f"], 14, 2.2); }
      } else if (b.timer > 2) { b.state = "recover"; b.timer = 0; }
    } else if (b.state === "recover") {
      b.mode = "idle";
      if (b.timer++ > 40 * speedUp) { b.state = "idle"; b.timer = 0; b.pi++; b.pattern = null; }
    }
    if (b.state === "act" && b.pattern === "roots") {
      b.mode = "roots";
      // the roots rise from the ground where you stood, then sink away
      for (const r of b.roots) r.h = Math.min(18, r.h + 3);
      if (b.timer > 36) for (const r of b.roots) r.h = Math.max(0, r.h - 3);
      if (!h.dead && h.ground) for (const r of b.roots) if (r.h > 6 && overlap(h, { x: r.x, y: GY_LINE - r.h, w: 10, h: r.h })) hurtHero(r.x);
      if (b.timer >= 50) b.roots = [];
    }
    if (b.state === "act" && b.pattern === "spit" && b.timer === 1) AUD.sfx("fireBurst");
  }
  function startAttack(p) {
    const b = LV.boss, h = LV.hero;
    if (p === "stomp") { b.vy = -4.6; b.vx = (h.x < b.x ? -1 : 1) * 1.4; b.ground = false; b.timer = 0; }
    if (p === "spit") {
      for (const k of [-1, 0, 1]) LV.enemyShots.push({ x: b.x + 11, y: b.y + 8, vx: (h.x < b.x ? -1 : 1) * (1.6 + Math.abs(k) * 0.3), vy: -2.6 + k * 0.4 - 0.2 });
      AUD.sfx("fireBurst");
    }
    if (p === "roots") {
      b.roots = [h.x - 18, h.x + 2, h.x + 22].map(x => ({ x: Math.max(LV.def.arena.x + 4, Math.min(LV.def.width - 20, x)), h: 0 }));
      AUD.sfx("stoneSmash");
    }
  }
  function onBossDefeated() {
    S.progress.bosses = Array.from(new Set(S.progress.bosses.concat(["ashroot"])));
    LV.bossDone = true; LV.door.open = true; LV.door.appear = 1;
    S.shake = 0;
    saveProgress();
    // the story beat after the boss, then back to the level with the door open
    startStory(K.STORY_BOSS_END, () => { S.screen = "play"; AUD.playTrack(LV.def.music); });
  }
  function drawBoss() {
    const b = LV.boss;
    if (!b) return;
    if (b.state === "dead") return;
    const k = b.state === "dying" && Math.floor(b.timer / 4) % 2 ? "hurt" : (b.hurt > 0 ? "hurt" : b.mode || "idle");
    const grid = K.SPRITES.guardian(b.t, k === "roots" ? "roots" : k === "charge" ? "charge" : "idle");
    const flashCol = (b.hurt > 0 && b.hurt % 4 < 2) ? PAL.heroHurt : PAL.guardian;
    c.save();
    if (b.state === "intro") { c.beginPath(); c.rect(LV.cam, 0, W, GY_LINE); c.clip(); }
    blit(grid, flashCol, "guardian:" + (k === "roots" ? "roots" : k === "charge" ? "charge" : "idle") + ":" + (b.t % 180) + ":" + (flashCol === PAL.guardian ? 0 : 1), b.x - 3, b.y - 2, false, 1);
    c.restore();
    // roots
    for (const r of b.roots || []) { c.fillStyle = "#5a3a1e"; c.fillRect(r.x, GY_LINE - r.h, 10, r.h + 2); c.fillStyle = "#8a5a2b"; c.fillRect(r.x + 2, GY_LINE - r.h, 3, r.h + 2); }
    // telegraph for the next move
    if (b.state === "tele") { c.fillStyle = "rgba(255,79,139," + (Math.floor(b.timer / 4) % 2 ? 0.5 : 0.1) + ")"; c.fillRect(b.x - 6, b.y - 4, 34, 36); }
    // health bar at the bottom
    if ((b.alive || b.state === "dying") && LV.arenaOn) {
      const bx = LV.cam + 60, by = 186;
      c.fillStyle = "#0b0712"; c.fillRect(bx - 2, by - 2, 200, 12);
      c.fillStyle = "#3a2a3a"; c.fillRect(bx, by, 196, 8);
      c.fillStyle = "#ff4f8b"; c.fillRect(bx, by, Math.max(0, 196 * b.hp / b.maxHp), 8);
    }
  }
  function drawBossName() {
    const b = LV.boss;
    if (!b || b.state === "rise") return;
    txt(b.name, 160, 170, "#ffd6e6", "center", 6);
  }
  function drawEnemyShots() {
    for (const s of LV.enemyShots || []) {
      if (s.shock) { c.fillStyle = "#8a5a2b"; c.fillRect(Math.round(s.x) - 3, GY_LINE - 6, 8, 6); c.fillStyle = "#ffd23f"; c.fillRect(Math.round(s.x) - 3, GY_LINE - 6, 8, 1); continue; }
      blit(K.SPRITES.fireball(s.t || 0), PAL.fireballAlt, "eshot:" + ((s.t || 0) % 6 < 3 ? 0 : 1), s.x - 3, s.y - 3, false, 1);
    }
  }

  /* ---------- door and level end ---------- */
  function onDoor() {
    if (LV.doorUsed) return;
    LV.doorUsed = true;
    AUD.sfx("doorOpen");
    S.progress.completed = Array.from(new Set(S.progress.completed.concat([LV.def.id])));
    saveProgress();
    S.screen = "complete"; S.completeT = 0;
    AUD.playTrack("title");
    AUD.sfx("levelComplete");
  }
  function drawComplete() {
    drawBackground("forest", S.frame, LV ? LV.cam : 0);
    box(30, 26, 260, 150, "#1d1424", "#ffd23f");
    txt("LEVEL 1 CLEARED", 160, 40, "#ffd23f", "center", 12);
    txt(LV.def.name.toUpperCase(), 160, 62, "#fff6fb", "center");
    txt("MONSTERS INHALED: " + LV.inhaled, 46, 84);
    txt("POWERS: " + (S.progress.abilities.map(a => K.ABILITIES[a].name).join(", ") || "NONE"), 46, 98);
    txt("SECRETS FOUND: " + secretsFound() + "/" + secretsTotal(), 46, 112);
    txt("SWORD LV " + S.progress.swordLevel + "   MAX HEALTH " + S.progress.maxHp, 46, 126);
    txt("PROGRESS SAVED", 46, 140, "#b9a8d8", "left", 6);
    txt("A: BACK TO TITLE", 160, 158, "#fff6fb", "center");
    if (S.frame % 40 < 26) txt(">", 222, 158, "#ffd23f");
  }
  function updateComplete() { if (edge("a") || edge("b") || edge("start")) { AUD.sfx("confirm"); S.screen = "title"; AUD.playTrack("title"); } }

  function saveProgress() {
    const ok = writeSave({
      level: 1, abilities: S.progress.abilities, equipped: S.progress.equipped, bosses: S.progress.bosses,
      completed: S.progress.completed, monsters: S.progress.monsters, potions: S.progress.potions, maxHp: S.progress.maxHp,
      swordLevel: S.progress.swordLevel, opened: S.progress.opened, broken: S.progress.broken, talked: S.progress.talked,
    });
    if (ok) toast("PROGRESS SAVED", 110);
  }
  /* ---------- drawing the level ---------- */
  function drawLevel() {
    const def = LV.def, cam = Math.round(LV.cam), sx = S.shake ? (Math.random() * 2 - 1) * S.shake : 0;
    const inCave = def.cave && LV.hero.x >= def.cave.x0 && LV.hero.x <= def.cave.x1;
    drawBackground(inCave ? "cave" : def.sky, S.frame, cam);
    c.save(); c.translate(-cam + Math.round(sx), Math.round(sx * 0.5));
    // props
    for (const p of LV.props) drawProp(p.kind, p.x);
    // ground and platforms
    for (const s of LV.solids) drawGround(s);
    for (const p of LV.plats) drawLog(p);
    for (const ch of LV.chests) blit(K.SPRITES.chest(ch.open), PAL.chest, "chest:" + ch.open, ch.x, ch.y, false, 1);
    for (const n of LV.npcs) blit(K.SPRITES.maro(S.frame), PAL.maro, "maro:" + (Math.floor(S.frame / 20) % 2), n.x, n.y, false, 1);
    // door
    if (LV.door.open) drawDoor(LV.door);
    // monsters
    for (const m of LV.monsters) {
      if (m.hurt > 0 && m.hurt % 4 < 2) continue;
      const flip = m.vx < 0;
      if (!m.alive) { if (m.deadT > 0) poof(m); continue; }
      if (m.d.sprite === "mossling") blit(K.SPRITES.mossling(m.t), PAL.mossling, "mossling:" + (Math.floor(m.t / 8) % 2), m.x - 2, m.y - 1, flip, 1);
      if (m.d.sprite === "emberSlime") blit(K.SPRITES.emberSlime(m.t), PAL.emberSlime, "emberSlime:" + (Math.floor(m.t / 10) % 2) + ":" + (Math.floor(m.t / 4) % 3), m.x - 2, m.y - 2, flip, 1);
      if (m.d.sprite === "emberBat") blit(K.SPRITES.emberBat(m.t), PAL.emberBat, "emberBat:" + (Math.floor(m.t / 4) % 2), m.x - 2, m.y - 1, flip, 1);
    }
    drawBoss();
    // shots
    for (const s of LV.shots) {
      blit(K.SPRITES.fireball(s.t), PAL.fireball, "fball:" + (Math.floor(s.t / 3) % 2), s.x - 1, s.y - 1, s.vx < 0, 1);
      c.fillStyle = "rgba(255,106,61,0.4)"; c.fillRect(s.x - 6 * Math.sign(s.vx || 1), s.y + 1, 4, 3);
    }
    drawEnemyShots();
    // hero
    const h = LV.hero;
    if (!(h.dead > 0 && Math.floor(h.dead / 5) % 2)) {
      let anim = "idle";
      if (h.dead > 0) anim = "dead";
      else if (h.hurtT > 0) anim = "hurt";
      else if (h.mode === "inhale") anim = "inhale";
      else if (h.mode === "eat") anim = "eat";
      else if (h.atk > 0) anim = "attack";
      else if (!h.ground) anim = h.vy < 0 ? "jump" : "fall";
      else if (h.vx !== 0) anim = "run";
      const blink = (h.inv > 0 && Math.floor(h.inv / 4) % 2);
      if (!blink) heroBlit(h.x - 2, h.y - 4 + (h.squash > 0 ? 1 : 0), h.face, anim, anim === "run" ? h.walk : h.t || S.frame, h.fire);
      if (h.mode === "inhale" || h.mode === "eat") {
        const ix = h.face > 0 ? h.x + 11 : h.x - 9;
        blit(K.SPRITES.heroInhale(), PAL.hero, "inh", ix, h.y + 1, false, 1);
        // swirl particles pulled toward the mouth
        if (S.frame % 3 === 0 && h.target) { c.fillStyle = "rgba(255,255,255,0.7)"; c.fillRect(h.target.x + 4 + (h.x - h.target.x) * 0.2, h.target.y + 4 + (h.y - h.target.y) * 0.2, 1, 1); }
      }
      if (h.mode === "gain" && h.gainT > 40 && Math.floor(S.frame / 3) % 2) { c.fillStyle = "rgba(255,210,63,0.35)"; c.fillRect(h.x - 4, h.y - 6, 22, 30); }
      if (h.atk > 0) {
        const sx2 = h.face > 0 ? h.x + 14 : h.x - 14;
        c.fillStyle = "rgba(180,240,255," + (h.atk / 12 * 0.55) + ")"; c.fillRect(h.face > 0 ? sx2 - 2 : sx2, h.y - 6, 14, 14);
      }
    }
    drawParts(0);
    // ambient embers
    if (def.sky === "forest") for (let i = 0; i < 6; i++) { const x = (hash(i, 11) * 1000 + S.frame * 0.1 * (1 + i % 3)) % def.width, y = 200 - ((S.frame * 0.6 + i * 37) % 200); c.fillStyle = "rgba(255,160,80," + (0.4 + hash(i, 2) * 0.4) + ")"; c.fillRect(x, y, 1, 1); }
    c.restore();
    drawHud();
    drawBossName();
  }
  function poof(m) { c.fillStyle = "rgba(255,246,251," + (m.deadT / 18) + ")"; c.fillRect(m.x - 2 + (18 - m.deadT) % 4, m.y - 2 - (18 - m.deadT), 6, 6); }
  function drawProp(kind, x) {
    if (kind === "rock") { c.fillStyle = "#6b6575"; c.fillRect(x, 186, 14, 12); c.fillStyle = "#8f889a"; c.fillRect(x + 2, 186, 6, 3); c.fillStyle = "#4a4458"; c.fillRect(x, 194, 14, 4); }
    if (kind === "flower") { c.fillStyle = "#3f8a4f"; c.fillRect(x + 4, 180, 1, 14); c.fillStyle = "#ff8fb8"; c.fillRect(x + 2, 178, 5, 3); c.fillStyle = "#ffd23f"; c.fillRect(x + 3, 179, 2, 1); }
    if (kind === "mushroom") { c.fillStyle = "#f2e0c4"; c.fillRect(x + 3, 184, 4, 12); c.fillStyle = "#d4421e"; c.fillRect(x, 178, 10, 7); c.fillStyle = "#fff6fb"; c.fillRect(x + 2, 180, 2, 2); }
  }
  function drawGround(s) {
    if (s.crack) {
      c.fillStyle = "#5c5468"; c.fillRect(s.x, s.y, s.w, s.h);
      c.fillStyle = "#3a3448"; c.fillRect(s.x + 2, s.y + 6, 2, 10); c.fillRect(s.x + 6, s.y + 20, 2, 12); c.fillRect(s.x + 3, s.y + 30, 3, 2);
      c.fillStyle = "#8a7f99"; c.fillRect(s.x, s.y, s.w, 2);
      return;
    }
    const x0 = Math.floor(s.x), x1 = Math.ceil(s.x + s.w);
    c.fillStyle = "#4f7a3a"; c.fillRect(x0, s.y, x1 - x0, 8);
    for (let x = x0; x < x1; x += 3) { if (hash(x, 4) > 0.6) { c.fillStyle = "#6fae4f"; c.fillRect(x, s.y - 2, 2, 2); } }
    c.fillStyle = "#6e4a2a"; c.fillRect(x0, s.y + 8, x1 - x0, 200 - s.y - 8);
    c.fillStyle = "#523618";
    for (let x = x0; x < x1; x++) for (let y = s.y + 10; y < 200; y += 4) if (hash(x, y) > 0.8) c.fillRect(x, y, 1, 1);
    c.fillStyle = "#3b2612"; c.fillRect(x0, s.y + 8, x1 - x0, 1);
  }
  function drawLog(p) {
    c.fillStyle = "#8a5a2b"; c.fillRect(p.x, p.y, p.w, p.h);
    c.fillStyle = "#b07a40"; c.fillRect(p.x, p.y, p.w, 1);
    c.fillStyle = "#5c3c22"; c.fillRect(p.x, p.y + p.h - 1, p.w, 1);
    for (let x = p.x + 4; x < p.x + p.w; x += 8) c.fillRect(x, p.y + 2, 1, 2);
  }
  function drawDoor(d) {
    const glow = 0.3 + Math.sin(S.frame / 10) * 0.15;
    c.fillStyle = "rgba(255,210,63," + glow + ")"; c.beginPath(); c.arc(d.x + d.w / 2, d.y + d.h / 2, 22, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#3b2612"; c.fillRect(d.x - 1, d.y - 1, d.w + 2, d.h + 2);
    c.fillStyle = "#8a5a2b"; c.fillRect(d.x, d.y, d.w, d.h);
    c.fillStyle = "#c8c0d8"; c.fillRect(d.x + d.w - 4, d.y + d.h / 2, 2, 2);
    c.fillStyle = "#ffd23f"; c.fillRect(d.x + 3, d.y + 3, d.w - 6, 2);
  }

  /* ---------- HUD ---------- */
  function drawHud() {
    const h = LV.hero;
    for (let i = 0; i < h.maxHp; i++) blit(K.SPRITES[i < h.hp ? "heartFull" : "heartEmpty"](), PAL.heart, "hrt" + (i < h.hp ? 1 : 0), 6 + i * 9, 6, false, 1);
    box(6, 16, 196, 16, "#120b1a", "#f2d7ff");
    txt("1 " + LV.def.name.toUpperCase(), 12, 20, "#fff6fb", "left", 6);
    // ability badge
    const eq = S.progress.equipped;
    box(214, 6, 100, 22, "#120b1a", "#f2d7ff");
    if (eq) { blit(K.SPRITES.fireIcon(), PAL.fireball, "ficon", 220, 11, false, 1); txt(K.ABILITIES[eq].name.toUpperCase(), 232, 11, "#ffd6e6", "left", 6); }
    else { blit(K.SPRITES.swordIcon(), PAL.hero, "sicon", 220, 11, false, 1); txt("SWORD", 232, 11, "#fff6fb", "left", 6); }
    blit(K.SPRITES.potion(), PAL.potion, "potion", 262, 34, false, 1); txt("x" + (S.progress.potions || 0), 272, 36, "#fff6fb", "left", 6);
    if (S.toastT > 0) { box(40, 34, 240, 16, "#120b1a", "#ffd23f"); txt(S.toast, 160, 39, "#fff6fb", "center", 6); }
    if (LV.hero.mode === "idle" && !LV.hero.dead) {
      const hh = LV.hero, cands = LV.npcs.map(n => [n, 14, 22]).concat(LV.chests.filter(ch => !ch.open).map(ch => [ch, 14, 10]));
      for (const [o, w, hgt] of cands) if (nearThing(o, w, hgt)) { box(o.x - LV.cam + 2, o.y - 14, 12, 11, "#120b1a", "#ffd23f"); txt("A", o.x - LV.cam + 8, o.y - 12, "#ffd23f", "center", 6); break; }
      void hh;
    }
    if (S.bannerT > 0) { const k = Math.min(1, S.bannerT / 20, (160 - S.bannerT + 1) / 20); c.globalAlpha = Math.max(0, Math.min(1, k)); c.fillStyle = "#120b1a"; c.fillRect(0, 84, W, 26); txt(S.banner, 160, 92, "#ffd23f", "center", 8); c.globalAlpha = 1; }
    // door prompt
    if (LV.door.open && overlap(LV.hero, LV.door) && !LV.doorUsed) { box(92, 160, 136, 20, "#120b1a", "#ffd23f"); txt("PRESS A TO GO", 160, 166, "#fff6fb", "center", 6); }
    // inhale prompt when a monster is in front and B is not held
    if (LV.hero.mode === "idle" && !LV.hero.dead) {
      const hh = LV.hero;
      const near = LV.monsters.find(m => m.alive && m.d.ability && Math.abs(m.x - hh.x) < 60 && Math.abs(m.y - hh.y) < 22);
      if (near && S.frame % 60 < 40) txt("HOLD B", near.x - 8 - LV.cam, near.y - 10 + 0, "#ffd23f", "left", 6);
    }
  }

  /* ---------- pause, inventory and the triple-line menu ---------- */
  function drawPause() {
    drawLevelFrozen();
    c.fillStyle = "rgba(8,4,14,0.6)"; c.fillRect(0, 0, W, H);
    box(92, 30, 136, 150, "#1d1424", "#f2d7ff");
    txt("PAUSED", 160, 44, "#ffd23f", "center", 10);
    const items = ["RESUME", "SAVE GAME", "FAST FORWARD " + (S.fast ? "ON" : "OFF"), "SETTINGS", "TITLE SCREEN"];
    items.forEach((s, i) => { const y = 70 + i * 18; if (i === S.pauseSel) txt(">", 104, y, "#ffd23f"); txt(s, 118, y, "#fff6fb", "left", 6); });
    txt("A CHOOSE  B CLOSE", 160, 162, "#b9a8d8", "center", 6);
  }
  function updatePause() {
    const n = 5;
    if (edge("down")) { S.pauseSel = (S.pauseSel + 1) % n; AUD.sfx("select"); }
    if (edge("up")) { S.pauseSel = (S.pauseSel + n - 1) % n; AUD.sfx("select"); }
    if (edge("b") || edge("menu") || edge("start")) { AUD.sfx("cancel"); S.screen = "play"; return; }
    if (edge("a")) {
      AUD.sfx("confirm");
      if (S.pauseSel === 0) S.screen = "play";
      if (S.pauseSel === 1) saveProgress();
      if (S.pauseSel === 2) S.fast = !S.fast;
      if (S.pauseSel === 3) { S.settingsSel = 0; S.returnTo = "pause"; S.screen = "settings"; }
      if (S.pauseSel === 4) { S.screen = "title"; AUD.playTrack("title"); }
    }
  }
  function drawInventory() {
    drawLevelFrozen();
    c.fillStyle = "rgba(8,4,14,0.6)"; c.fillRect(0, 0, W, H);
    box(26, 12, 268, 176, "#1d1424", "#f2d7ff");
    txt("INVENTORY", 160, 22, "#ffd23f", "center", 10);
    const h = LV.hero;
    txt("HEALTH " + h.hp + "/" + h.maxHp + "   SWORD LV " + S.progress.swordLevel, 40, 42, "#ffd6e6", "left", 6);
    txt("LEVEL 1 " + LV.def.name.toUpperCase(), 40, 56, "#fff6fb", "left", 6);
    txt("BOSSES " + S.progress.bosses.length + "/1   SECRETS " + secretsFound() + "/" + secretsTotal(), 40, 70, "#fff6fb", "left", 6);
    const rows = [
      ["POTION x" + (S.progress.potions || 0), "A: DRINK"],
      [S.progress.abilities.includes("FIRE") ? "FIREBALL" : "? ? ?", S.progress.equipped === "FIRE" ? "EQUIPPED" : (S.progress.abilities.includes("FIRE") ? "A: EQUIP" : "")],
      ["STEEL SWORD", S.progress.swordLevel >= 2 ? "OWNED" : "NOT FOUND"],
    ];
    rows.forEach((r, i) => {
      const y = 90 + i * 22, sel = i === S.invSel;
      box(38, y - 4, 252, 18, sel ? "#3a2a52" : "#24182f", sel ? "#ffd23f" : "#5c4b7a");
      txt(r[0], 46, y, "#fff6fb", "left", 7);
      if (r[1]) txt(r[1], 282, y, "#ffd6e6", "right", 6);
    });
    txt(S.invSel === 1 && S.progress.abilities.includes("FIRE") ? K.ABILITIES.FIRE.desc.slice(0, 40) : " ", 40, 160, "#b9a8d8", "left", 6);
    txt("A USE/EQUIP   B CLOSE", 160, 178, "#b9a8d8", "center", 6);
  }
  function updateInventory() {
    if (edge("b") || edge("select")) { AUD.sfx("cancel"); S.screen = "play"; return; }
    if (edge("down")) { S.invSel = Math.min(2, S.invSel + 1); AUD.sfx("select"); }
    if (edge("up")) { S.invSel = Math.max(0, S.invSel - 1); AUD.sfx("select"); }
    if (edge("a")) {
      if (S.invSel === 0) usePotion();
      if (S.invSel === 1 && S.progress.abilities.includes("FIRE")) { S.progress.equipped = "FIRE"; LV.hero.fire = true; AUD.sfx("confirm"); toast("FIREBALL EQUIPPED");  saveProgress(); }
    }
  }
  function secretsTotal() { return LV.def.chests.filter(c0 => c0.secret).length + (LV.def.cracks || []).length; }
  function secretsFound() {
    const chests = LV.def.chests.filter(c0 => c0.secret && S.progress.opened.includes(c0.id)).length;
    const cracks = (LV.def.cracks || []).filter(c0 => S.progress.broken.includes(c0.id)).length;
    return chests + cracks;
  }
  function drawLevelFrozen() { if (LV) drawLevel(); }

  /* ---------- the main step ---------- */
  function step() {
    const k = S.screen;
    if (k === "title") updateTitle();
    else if (k === "settings") updateSettings();
    else if (k === "savedata") updateSaveData();
    else if (k === "confirm") updateConfirm();
    else if (k === "story") updateStory();
    else if (k === "complete") updateComplete();
    else if (k === "play") {
      if (edge("menu") || edge("start")) { S.pauseSel = 0; S.screen = "pause"; AUD.sfx("select"); }
      else if (edge("select")) { S.invSel = 0; S.screen = "inv"; AUD.sfx("select"); }
      else {
        LV.timer++;
        updateHero();
        if (S.screen === "play") { updateMonsters(); updateShots(); updateBoss(); }
        updateParts();
      }
    }
    else if (k === "pause") updatePause();
    else if (k === "inv") updateInventory();
    else if (k === "settings" && S.returnTo) {}
    if (S.toastT > 0) S.toastT--;
    if (S.bannerT > 0) S.bannerT--;
    if (S.shake > 0) S.shake *= 0.82, S.shake < 0.3 && (S.shake = 0);
    if (S.screen !== "story") { if (S.flash > 0) S.flash--; }
    S.frame++;
    for (const key in pad) prev[key] = pad[key];
    for (const key in latch) latch[key] = false;
  }
  function draw() {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#0b0712"; c.fillRect(0, 0, W, H);
    const k = S.screen;
    if (k === "title") drawTitle();
    else if (k === "settings") drawSettings();
    else if (k === "savedata") drawSaveData();
    else if (k === "confirm") drawConfirm();
    else if (k === "story") drawStory();
    else if (k === "complete") drawComplete();
    else if (k === "pause") drawPause();
    else if (k === "inv") drawInventory();
    else if (LV) {
      drawLevel();
      if (LV.hero.dead > 0) { c.fillStyle = "rgba(8,4,14," + Math.min(0.7, (110 - LV.hero.dead) / 60) + ")"; c.fillRect(0, 0, W, H); if (LV.hero.dead < 100) txt("AAWSHRIT FELL...", 160, 96, "#ffd6e6", "center", 8); }
    }
  }
  function loop(now) {
    if (!active) return;
    acc += Math.min(100, now - (last || now)); last = now;
    const times = S.fast && S.screen === "play" ? 2 : 1;
    while (acc >= STEP) { for (let i = 0; i < times; i++) step(); acc -= STEP; }
    draw();
    raf = requestAnimationFrame(loop);
  }
  function start() {
    active = true; S.screen = "title"; S.titleSel = 0; last = 0; acc = 0;
    AUD.unlock(); AUD.playTrack("title");
    raf = requestAnimationFrame(loop);
  }
  function stop() { active = false; cancelAnimationFrame(raf); AUD.stopMusic(); }

  K.game = { start, stop, _state: () => ({ S, LV, story }) };
  window.RETRO = { start, stop };
  window.KINGDOM_GAME = K.game;
})();
