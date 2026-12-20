/* AAWSHRIT: THE KINGDOM OF ASHES — pixel art.
   Every sprite is painted pixel by pixel on a small grid (Grid), outlined automatically, then baked
   to a canvas once per palette. Nothing is loaded from image files. */
(function () {
  const K = (window.KINGDOM = window.KINGDOM || {});

  class Grid {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(""); }
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.d[y * this.w + x] = c; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
    ell(cx, cy, rx, ry, c) {
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
    }
    // a 1px dark outline around everything that is painted
    outline(c = "k") {
      const add = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        if (this.d[y * this.w + x]) continue;
        const touches = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const xx = x + dx, yy = y + dy;
          return xx >= 0 && yy >= 0 && xx < this.w && yy < this.h && this.d[yy * this.w + xx] && this.d[yy * this.w + xx] !== c;
        });
        if (touches) add.push(y * this.w + x);
      }
      add.forEach(i => { this.d[i] = c; });
      return this;
    }
    key() { return this.w + "x" + this.h + ":" + this.d.join(""); }
  }

  /* baking: one canvas per sprite and palette, cached */
  const cache = new Map();
  function bake(grid, pal, cacheKey) {
    const key = (cacheKey || grid.key()) + "|" + (pal.__name || "");
    if (cache.has(key)) return cache.get(key);
    const cv = document.createElement("canvas"); cv.width = grid.w; cv.height = grid.h;
    const x = cv.getContext("2d");
    for (let i = 0; i < grid.d.length; i++) {
      const ch = grid.d[i]; if (!ch) continue;
      x.fillStyle = pal[ch] || "#ff00ff"; x.fillRect(i % grid.w, Math.floor(i / grid.w), 1, 1);
    }
    cache.set(key, cv);
    return cv;
  }
  function draw(c, grid, pal, x, y, flip, cacheKey) {
    const cv = bake(grid, pal, cacheKey);
    c.save();
    if (flip) { c.translate(Math.round(x) + grid.w, Math.round(y)); c.scale(-1, 1); c.drawImage(cv, 0, 0); }
    else c.drawImage(cv, Math.round(x), Math.round(y));
    c.restore();
  }

  /* ---------- palettes ---------- */
  const PAL = {
    hero: { __name: "hero", k: "#1d1424", A: "#8c9ab5", a: "#dfe7f5", D: "#4f5a75", s: "#f2c49b", S: "#e8f4ff", h: "#6b3f22", H: "#8a5a32", R: "#8a1229", r: "#d7263d", b: "#3b3f5c", B: "#24263a", g: "#f5c542", p: "#d7263d", w: "#ffffff", e: "#1d1424", f: "#ff8a3d", F: "#ffd23f" },
    heroFire: { __name: "heroFire", k: "#1d1424", A: "#8c9ab5", a: "#dfe7f5", D: "#4f5a75", s: "#f2c49b", S: "#e8f4ff", h: "#6b3f22", H: "#8a5a32", R: "#8a1229", r: "#d7263d", b: "#3b3f5c", B: "#24263a", g: "#f5c542", p: "#ff6a3d", w: "#ffffff", e: "#1d1424", f: "#ff8a3d", F: "#ffd23f" },
    heroHurt: { __name: "heroHurt", k: "#1d1424", A: "#ffffff", a: "#ffffff", D: "#ffe0e6", s: "#ffffff", S: "#ffffff", h: "#ffffff", H: "#ffffff", R: "#ffb3c0", r: "#ffb3c0", b: "#ffffff", B: "#ffe0e6", g: "#ffffff", p: "#ffffff", w: "#ffffff", e: "#1d1424", f: "#ffffff", F: "#ffffff" },
    aishal: { __name: "aishal", k: "#1d1424", s: "#f7d2b5", h: "#2a1830", H: "#4a2f55", P: "#ff8fb8", p: "#e9579a", r: "#ffd6e6", g: "#f5c542", G: "#ffe98a", e: "#1d1424", w: "#ffffff", c: "#ff6f9e", b: "#6a2b58", B: "#4a1d40" },
    king: { __name: "king", k: "#0c0810", c: "#15101c", C: "#2a2033", v: "#7a2ca8", V: "#4b1a6e", s: "#e8c49a", z: "#2a2024", Z: "#3c3038", g: "#ffd23f", G: "#c08a10", e: "#e4002b", E: "#ff5a6f", w: "#ffffff", t: "#8c9ab5", T: "#4f5a75" },
    mossling: { __name: "mossling", k: "#1d1424", m: "#5fb86e", M: "#3f8a4e", l: "#9bdc7a", d: "#2c5c3a", e: "#1d1424", w: "#ffffff", s: "#c8b48a", S: "#8f7a52" },
    emberSlime: { __name: "emberSlime", k: "#2a0f0a", o: "#ff6a3d", O: "#d4421e", y: "#ffd23f", Y: "#fff1a8", r: "#8a2010", e: "#1d1424", w: "#ffffff" },
    emberBat: { __name: "emberBat", k: "#2a0f0a", o: "#ff6a3d", O: "#8a2010", y: "#ffd23f", w: "#ffffff", e: "#1d1424", b: "#4b2a22", B: "#2c1812" },
    guardian: { __name: "guardian", k: "#120a06", t: "#6b4a2a", T: "#4a2f18", b: "#3a2412", B: "#24160b", m: "#5a7d2e", M: "#3a5318", f: "#ff6a3d", F: "#ffd23f", y: "#fff1a8", e: "#ffd23f", w: "#ffffff" },
    fireball: { __name: "fireball", k: "#8a2010", o: "#ff6a3d", y: "#ffd23f", w: "#fff6d0" },
    fireballAlt: { __name: "fireballAlt", k: "#8a2010", o: "#ff8a3d", y: "#fff1a8", w: "#ffffff" },
    heart: { __name: "heart", k: "#1d1424", r: "#ff4f8b", w: "#ffd6e6", e: "#3a2a3a" },
    maro: { __name: "maro", k: "#1d1424", G: "#3f7a4a", g: "#5fa86a", Z: "#d8d2c4", z: "#a8a090", s: "#e8b890", e: "#1d1424", w: "#ffffff", b: "#6b4a2a", B: "#4a3018", y: "#f5c542" },
    chest: { __name: "chest", k: "#1d1424", w: "#8a5a2b", W: "#5c3c22", g: "#f5c542", G: "#c08a10", l: "#b07a40", i: "#c8c0d8" },
    potion: { __name: "potion", k: "#1d1424", r: "#ff4f8b", R: "#9c2f66", g: "#ffd6e6", c: "#8fe6ff", y: "#f5c542" },
    cave: { __name: "cave", k: "#0c0810", c: "#241a30", C: "#17111f", r: "#3a2c48", R: "#2a2038", s: "#4a3e5e" },
  };

  /* ---------- Aawshrit: the knight (16x20) ---------- */
  // anim: idle | run | jump | fall | attack | inhale | eat | hurt | dead ; t: frame counter
  function heroGrid(anim, t, fire) {
    const g = new Grid(16, 20);
    const run = anim === "run" ? [1, 0, -1, 0][Math.floor(t / 3) % 4] : 0;
    const flutter = Math.floor(t / 6) % 2;
    // cape behind
    g.rect(2, 8 + flutter, 3, 8, "R"); g.rect(3, 9 + flutter, 2, 6, "r");
    if (fire) { g.set(2, 11 + flutter, "f"); g.set(3, 14 + flutter, "F"); }
    // legs and boots
    if (anim === "jump") { g.rect(5, 14, 2, 3, "b"); g.rect(9, 13, 2, 3, "b"); g.rect(5, 17, 2, 2, "B"); g.rect(9, 16, 2, 2, "B"); }
    else if (anim === "dead") { g.rect(3, 17, 4, 3, "b"); g.rect(9, 17, 4, 3, "b"); }
    else {
      g.rect(5 + run, 14, 2, 4, "b"); g.rect(9 - run, 14, 2, 4, "b");
      g.rect(5 + run, 18, 3, 2, "B"); g.rect(9 - run, 18, 3, 2, "B");
    }
    // armour body with belt
    g.rect(4, 9, 8, 6, "A"); g.rect(4, 9, 2, 6, "a"); g.rect(10, 9, 2, 6, "D");
    g.rect(4, 13, 8, 1, "g");
    // back arm
    g.rect(3, 10, 2, 3, "D");
    // head: helm, hair, face
    g.rect(4, 1, 8, 4, "A"); g.rect(4, 1, 8, 1, "a"); g.rect(5, 0, 6, 1, "A");
    g.rect(4, 5, 2, 3, "h"); g.set(4, 5, "H");                 // hair under the helm
    g.rect(6, 4, 6, 4, "s"); g.rect(6, 7, 5, 1, "s");          // face
    if (anim === "hurt") { g.set(8, 5, "k"); g.set(10, 5, "k"); }
    else { g.rect(8, 5, 1, 2, "e"); g.rect(10, 5, 1, 2, "e"); g.set(8, 5, "w"); g.set(10, 5, "w"); }
    g.set(9, 8, "R"); g.set(10, 8, "R");
    if (anim === "eat" && Math.floor(t / 4) % 2) { g.set(11, 7, "k"); g.set(11, 8, "k"); }
    // plume (red, or orange when the fire power is equipped)
    g.rect(8, 0, 2, 1, "p"); g.set(9, -1, "p");
    // front arm and sword
    if (anim === "attack") {
      g.rect(10, 10, 3, 2, "s"); g.rect(12, 9, 4, 1, "S"); g.rect(15, 8, 1, 2, "S");
    } else if (anim === "inhale" || anim === "eat") {
      g.rect(10, 10, 3, 2, "s"); g.set(13, 9, "S");
    } else if (anim === "hurt") {
      g.rect(10, 9, 2, 3, "s");
    } else {
      g.rect(10, 10, 2, 3, "s"); g.rect(12, 9, 1, 3, "S"); g.set(12, 8, "S");
    }
    return g.outline();
  }
  // the mouth that inhales: a dark round opening in front of the face
  function inhaleGrid() { const g = new Grid(8, 8); g.ell(4, 4, 3.4, 3.4, "k"); g.ell(4, 4, 2.2, 2.2, "e"); return g; }

  /* ---------- Aishal (16x20) ---------- */
  function aishalGrid(t) {
    const g = new Grid(16, 20);
    const bob = Math.floor(t / 20) % 2;
    g.rect(3, 2 + bob, 10, 9, "H");                       // long hair back
    g.rect(2, 5 + bob, 3, 11, "H"); g.rect(11, 5 + bob, 3, 11, "H");
    g.rect(5, 6 + bob, 6, 6, "s");                        // face
    g.rect(5, 2 + bob, 6, 3, "h"); g.rect(4, 3 + bob, 2, 4, "h"); g.rect(10, 3 + bob, 2, 4, "h"); // fringe
    g.rect(6, 5 + bob, 4, 1, "h");
    g.set(6, 8 + bob, "e"); g.set(9, 8 + bob, "e"); g.set(6, 7 + bob, "w"); g.set(9, 7 + bob, "w");
    g.set(7, 10 + bob, "c"); g.set(8, 10 + bob, "c");
    g.rect(4, 13 + bob, 8, 3, "P"); g.rect(3, 15 + bob, 10, 3, "p");   // bodice and skirt
    g.rect(5, 16 + bob, 6, 1, "r");
    g.rect(4, 18, 8, 2, "P"); g.rect(5, 18, 2, 1, "r");
    g.rect(6, 12 + bob, 4, 1, "g");                       // sash
    g.rect(5, 1 + bob, 6, 1, "g"); g.set(7, 0 + bob, "G"); g.set(8, 0 + bob, "G");  // tiara
    return g.outline();
  }

  /* ---------- King Kirito: the villain (22x30) ---------- */
  function kiritoGrid(t) {
    const g = new Grid(22, 30);
    const sway = Math.floor(t / 14) % 2;
    g.rect(1, 10, 20, 19, "c"); g.rect(1, 10, 2, 19, "C");      // black cape
    g.rect(2, 26 + sway, 18, 3, "v");                            // purple lining
    g.rect(6, 12, 10, 16, "v"); g.rect(9, 12, 4, 16, "V");       // robe
    g.rect(8, 13, 6, 1, "g");                                    // gold trim
    g.rect(7, 19, 8, 1, "g");
    g.rect(4, 13, 3, 2, "C"); g.rect(15, 13, 3, 2, "C");         // shoulders
    g.rect(7, 5, 8, 9, "s"); g.rect(8, 4, 6, 1, "s");           // face
    g.rect(7, 6, 8, 1, "s");
    g.rect(6, 6, 1, 4, "z"); g.rect(15, 6, 1, 4, "z");           // long sideburns
    g.rect(8, 12, 6, 3, "z"); g.rect(9, 14, 4, 2, "z"); g.set(10, 16, "z"); g.set(11, 16, "z");  // beard
    g.rect(8, 9, 2, 1, "e"); g.rect(12, 9, 2, 1, "e");           // evil eyes
    g.set(8, 8, "C"); g.set(13, 8, "C");                         // brows
    g.rect(9, 8, 4, 1, "C");
    g.rect(6, 2, 10, 3, "g"); g.rect(6, 4, 10, 1, "G");          // crown band
    g.set(7, 1, "g"); g.set(10, 0, "g"); g.set(11, 0, "g"); g.set(14, 1, "g"); g.set(11, 1, "e");
    g.rect(9, 2, 2, 1, "E");
    g.rect(16, 14, 2, 14, "t"); g.rect(16, 13, 3, 2, "T"); g.set(17, 11, "E");   // sceptre
    return g.outline();
  }

  /* ---------- Warden Maro, a village guard (14x22) ---------- */
  function maroGrid(t) {
    const g = new Grid(14, 22);
    const sway = Math.floor(t / 20) % 2;
    g.rect(3, 9, 8, 13, "G"); g.rect(3, 9, 2, 13, "g");              // green cloak
    g.rect(4, 16, 6, 6, "B");                                         // lower robe
    g.rect(2, 12, 3, 8, "G");                                         // arm
    g.rect(1, 13 + sway, 2, 1, "z");                                  // hand on the staff
    g.rect(0, 9, 1, 13, "B"); g.set(0, 8, "y");                        // staff
    g.rect(4, 2, 6, 6, "s");                                          // face
    g.rect(4, 0, 6, 3, "Z"); g.rect(3, 1, 1, 4, "Z"); g.rect(10, 1, 1, 4, "Z");   // hair
    g.set(5, 4, "e"); g.set(8, 4, "e"); g.set(5, 3, "w"); g.set(8, 3, "w");
    g.rect(5, 6, 4, 2, "z"); g.rect(4, 7, 6, 2, "z");                 // beard
    g.rect(5, 7, 4, 1, "Z");
    g.rect(4, 9, 2, 2, "b");
    return g.outline();
  }
  /* ---------- chests (14x10) ---------- */
  function chestGrid(open) {
    const g = new Grid(14, 10);
    g.rect(1, 4, 12, 6, "w"); g.rect(1, 4, 12, 1, "l"); g.rect(1, 9, 12, 1, "W");
    g.rect(6, 4, 2, 6, "g");                                          // gold band
    if (open) { g.rect(1, 0, 12, 4, "W"); g.rect(2, 1, 10, 2, "i"); g.set(6, 3, "y"); }
    else { g.rect(1, 2, 12, 2, "W"); g.rect(6, 3, 2, 3, "G"); }
    return g.outline();
  }
  /* ---------- potion icon (7x8) ---------- */
  function potionGrid() {
    const g = new Grid(7, 8);
    g.rect(2, 0, 3, 2, "R"); g.rect(1, 2, 5, 6, "r"); g.rect(2, 3, 2, 3, "g");
    g.set(4, 1, "y");
    return g.outline();
  }
  /* ---------- heart container icon (7x6) ---------- */
  function heartGoldGrid() {
    const g = new Grid(7, 6);
    g.set(1, 1, "y"); g.set(2, 1, "y"); g.set(4, 1, "y"); g.set(5, 1, "y");
    g.rect(0, 2, 7, 2, "y"); g.rect(1, 4, 5, 1, "y"); g.rect(2, 5, 3, 1, "y"); g.set(3, 6, "y");
    g.set(1, 2, "w");
    return g.outline();
  }

  /* ---------- monsters ---------- */
  // Mossling: a mossy stone creature that walks (12x12)
  function mosslingGrid(t) {
    const g = new Grid(12, 12);
    const hop = Math.floor(t / 8) % 2;
    g.ell(6, 7, 5, 4, "M"); g.ell(6, 6, 4, 3, "m");
    g.rect(2, 4, 5, 2, "l"); g.rect(3, 2, 2, 2, "l"); g.set(2, 3, "l");   // leaf tuft
    g.set(4, 6, "w"); g.set(8, 6, "w"); g.set(4, 7, "e"); g.set(8, 7, "e");
    g.rect(3, 10 + hop, 2, 2, "d"); g.rect(7, 10 + (1 - hop), 2, 2, "d");
    g.set(5, 9, "s"); g.set(6, 9, "s");
    return g.outline();
  }
  // Ember Slime: a bouncing blob with a flame on top (12x11)
  function emberSlimeGrid(t) {
    const g = new Grid(12, 11);
    const squash = Math.floor(t / 10) % 2;
    const w = squash ? 5 : 4, h = squash ? 4 : 5;
    g.ell(6, 8 + (squash ? 0 : -1), w, h, "O"); g.ell(6, 7 + (squash ? 0 : -1), w - 1, h - 1, "o");
    g.ell(4.5, 5.5 + (squash ? 0 : -1), 1.2, 1, "Y");              // shine
    const f = Math.floor(t / 4) % 3;
    g.set(5, 1 + (f === 1 ? 0 : 1), "y"); g.set(6, 0, "y"); g.set(7, 1 + (f === 2 ? 0 : 1), "y");
    g.set(4, 2, "o"); g.set(8, 2, "o");
    g.set(4, 7, "e"); g.set(8, 7, "e"); g.set(4, 6, "w"); g.set(8, 6, "w");
    return g.outline();
  }
  // Ember Bat: flapping wings of fire (14x10)
  function emberBatGrid(t) {
    const g = new Grid(14, 10);
    const up = Math.floor(t / 4) % 2;
    if (up) { g.ell(2.5, 2.5, 2.5, 2, "O"); g.ell(11.5, 2.5, 2.5, 2, "O"); }
    else { g.ell(2.5, 6, 2.5, 2, "O"); g.ell(11.5, 6, 2.5, 2, "O"); }
    g.ell(7, 5, 3, 3, "o"); g.set(6, 4, "w"); g.set(8, 4, "w"); g.set(6, 5, "e"); g.set(8, 5, "e");
    g.set(4, 3, "y"); g.set(9, 3, "y");
    return g.outline();
  }
  // Ashroot Guardian: the forest boss, a burnt tree with an ember heart (30x32)
  function guardianGrid(t, mode) {
    const g = new Grid(30, 32);
    const arms = mode === "roots" ? -4 : mode === "charge" ? 3 : 0;
    g.rect(9, 6, 12, 24, "t"); g.rect(9, 6, 3, 24, "T"); g.rect(18, 6, 3, 24, "B");   // trunk
    g.rect(12, 20, 6, 8, "B");
    g.rect(6, 14, 4, 3, "b"); g.rect(20, 14, 4, 3, "b");                          // branches
    g.rect(2 + arms, 8, 6, 3, "b"); g.rect(22 - arms, 8, 6, 3, "b");
    g.rect(1 + arms, 5, 3, 4, "T"); g.rect(26 - arms, 5, 3, 4, "T");
    g.ell(15, 10, 6, 4, "m"); g.ell(15, 9, 4, 2, "M");                            // leafy crown
    g.rect(12, 14, 6, 6, "f"); g.rect(13, 15, 4, 4, "F"); g.set(14, 16, "y"); g.set(15, 16, "y");  // ember heart
    const blink = Math.floor(t / 30) % 6 === 0;
    g.rect(11, 25, 2, 2, blink ? "k" : "e"); g.rect(17, 25, 2, 2, blink ? "k" : "e");
    g.rect(13, 24, 4, 1, "k");
    g.set(10, 30, "B"); g.set(19, 30, "B");
    if (mode === "roots") { g.rect(3, 26, 4, 2, "B"); g.rect(23, 26, 4, 2, "B"); }
    return g.outline();
  }
  // a small ember spark or fireball (6x6)
  function fireballGrid(t) {
    const g = new Grid(6, 6);
    const f = Math.floor(t / 3) % 2;
    g.ell(2.5, 2.5, 2.4, 2.4, "o"); g.ell(2.5, 2.5, 1.3, 1.3, "y");
    g.set(f ? 0 : 5, f ? 5 : 0, "o");
    return g.outline();
  }
  // a flame wisp: the fire ability's trail (4x4)
  function heartGrid() {
    const g = new Grid(7, 6);
    g.set(1, 1, "r"); g.set(2, 1, "r"); g.set(4, 1, "r"); g.set(5, 1, "r");
    g.rect(0, 2, 7, 2, "r"); g.rect(1, 4, 5, 1, "r"); g.rect(2, 5, 3, 1, "r"); g.set(3, 6, "r");
    g.set(1, 2, "w");
    return g.outline();
  }
  function heartEmptyGrid() {
    const g = new Grid(7, 6);
    g.rect(0, 2, 7, 2, "e"); g.rect(1, 4, 5, 1, "e"); g.rect(2, 5, 3, 1, "e"); g.set(3, 6, "e");
    g.set(1, 1, "e"); g.set(2, 1, "e"); g.set(4, 1, "e"); g.set(5, 1, "e");
    return g.outline();
  }
  // the fire power icon, shown on the HUD and in the inventory (8x8)
  function fireIconGrid() {
    const g = new Grid(8, 8);
    g.ell(3.5, 4.5, 3, 3.5, "o"); g.ell(3.5, 5, 1.5, 2, "y"); g.set(3, 1, "o"); g.set(5, 2, "o");
    return g.outline();
  }
  // a small sword icon for the sword attack
  function swordIconGrid() { const g = new Grid(8, 8); for (let i = 0; i < 6; i++) g.set(i + 1, 6 - i, "S"); g.rect(1, 6, 3, 1, "g"); return g.outline(); }

  const SPRITES = {
    hero: (anim, t, fire) => heroGrid(anim, t, fire),
    heroInhale: () => inhaleGrid(),
    aishal: t => aishalGrid(t),
    king: t => kiritoGrid(t),
    mossling: t => mosslingGrid(t),
    emberSlime: t => emberSlimeGrid(t),
    emberBat: t => emberBatGrid(t),
    guardian: (t, mode) => guardianGrid(t, mode),
    fireball: t => fireballGrid(t),
    maro: t => maroGrid(t),
    chest: open => chestGrid(open),
    potion: () => potionGrid(),
    heartGold: () => heartGoldGrid(),
    heartFull: () => heartGrid(),
    heartEmpty: () => heartEmptyGrid(),
    fireIcon: () => fireIconGrid(),
    swordIcon: () => swordIconGrid(),
  };

  // draw a named sprite; the cache key keeps each frame baked only once
  function sprite(c, name, args, pal, x, y, flip) {
    const g = SPRITES[name].apply(null, args || []);
    const key = name + ":" + (args || []).map(a => String(a)).join(",");
    draw(c, g, pal, x, y, flip, key);
    return g;
  }

  /* ---------- backgrounds (pixel bands and silhouettes) ---------- */
  const lerpHex = (a, b, t) => {
    const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16));
    return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
  };
  function bands(c, top, bottom, y0, y1, steps) {
    const h = (y1 - y0) / steps;
    for (let i = 0; i < steps; i++) { c.fillStyle = lerpHex(top, bottom, i / (steps - 1)); c.fillRect(0, Math.round(y0 + i * h), 320, Math.ceil(h) + 1); }
  }
  function pine(c, x, base, height, col) {
    for (let r = 0; r < height; r++) {
      const w = Math.max(1, Math.round((r / height) * height * 0.45) + 1);
      c.fillStyle = col; c.fillRect(Math.round(x - w / 2), base - height + r, w, 1);
    }
    c.fillRect(Math.round(x - 1), base, 2, 4);
  }
  const PALS = {
    forest: { top: "#8fd3ff", bottom: "#eaf8c8", far: "#7fb88a", mid: "#4f8a5a", near: "#2d5a3a", ground: "#3f7a3a" },
    dusk: { top: "#2a1c3e", bottom: "#c86a4a", far: "#4a3360", mid: "#2e2044", near: "#1a1228", ground: "#241a30" },
    storm: { top: "#1a2030", bottom: "#4a5870", far: "#3a4658", mid: "#26303e", near: "#161c26", ground: "#141820" },
    meadow: { top: "#7fc8ff", bottom: "#fff1c8", far: "#a5d8b0", mid: "#6fae78", near: "#3f8a4f", ground: "#4f9a46" },
  };
  // scrolls with the camera for depth: far scrolls slowly, near quickly
  function drawLandscape(c, kind, cam, t) {
    if (kind === "cave") {
      c.fillStyle = "#0c0810"; c.fillRect(0, 0, 320, 200);
      for (let i = 0; i < 6; i++) { c.fillStyle = "#17111f"; c.fillRect(i * 60 - (cam * 0.25) % 60, 0, 30, 40 + (i % 3) * 14); }
      c.fillStyle = "#241a30";
      for (let i = -1; i < 8; i++) { const x = i * 46 - (cam * 0.5) % 46; c.fillRect(x, 150 - 16, 10, 16); c.fillRect(x + 3, 134, 4, 16); }
      return PALS.storm;
    }
    const P = PALS[kind] || PALS.forest;
    bands(c, P.top, P.bottom, 0, 140, 14);
    // sun or moon
    c.fillStyle = kind === "dusk" || kind === "storm" ? "#e8ecff" : "#fff6b0";
    c.fillRect(248, kind === "storm" ? 200 : 28, 14, 14);
    // far hills
    const fo = -(cam * 0.15) % 80;
    c.fillStyle = P.far;
    for (let i = -1; i < 6; i++) { const x = fo + i * 80; for (let r = 0; r < 42; r++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((r - 42) / 42, 2))) * 50); c.fillRect(Math.round(x + 40 - w), 116 - r, w * 2, 1); } }
    // far pines
    const po = -(cam * 0.3) % 36;
    c.fillStyle = P.mid;
    for (let i = -1; i < 12; i++) pine(c, po + i * 36 + 14, 150, 26, P.mid);
    // near trunks and bushes
    const no = -(cam * 0.6) % 58;
    for (let i = -1; i < 8; i++) pine(c, no + i * 58 + 20, 168, 40, P.near);
    // ground strip (used when the level has no ground there)
    c.fillStyle = P.ground; c.fillRect(0, 160, 320, 40);
    return P;
  }
  // a stepped mist and fireflies: pixel particles that drift on their own
  function drawMist(c, t) {
    c.fillStyle = "rgba(255,255,255,0.10)";
    for (let i = 0; i < 6; i++) c.fillRect(((i * 73 + t * 0.2) % 360) - 20, 120 + (i % 3) * 8, 60, 6);
  }

  K.art = { Grid, bake, draw, sprite, PAL, PALS, lerpHex, bands, pine, drawLandscape, drawMist };
  K.PAL = PAL;
  K.SPRITES = SPRITES;
})();
