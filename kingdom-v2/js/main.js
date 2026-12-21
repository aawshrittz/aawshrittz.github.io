/* KINGDOM v2 — Phaser 3 boot. Loads the artwork named in config.js, draws marked placeholders for
   anything not yet generated, then starts the title screen. */
(function () {
  const KV = window.KV;

  // Draws a clearly marked stand-in texture. Striped so it is obvious it is not final artwork.
  function placeholder(scene, key, w, h, color, label) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(color, 1); g.fillRect(0, 0, w, h);
    g.fillStyle(0x000000, 0.25);
    for (let i = -h; i < w; i += 8) g.fillRect(i, 0, 3, h);
    g.lineStyle(2, 0xffffff, 0.9); g.strokeRect(1, 1, w - 2, h - 2);
    g.generateTexture(key, w, h);
    g.destroy();
  }
  KV.makePlaceholders = function (scene) {
    const P = {
      maro: [28, 44, 0x3f7a4a], chest: [28, 20, 0x8a5a2b], mossling: [26, 24, 0x5fb86e],
      emberSlime: [26, 22, 0xff6a3d], emberBat: [30, 20, 0x8a2010], guardian: [66, 72, 0x6b4a2a],
      fireball: [12, 12, 0xffd23f], aishal: [34, 46, 0xff8fb8], kirito: [46, 64, 0x4b1a6e], crack: [24, 60, 0x5c5468],
    };
    Object.keys(P).forEach(k => { const [w, h, c] = P[k]; placeholder(scene, k, w, h, c, k); });
    // soft particle and heart textures (placeholders)
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff, 1); g.fillCircle(4, 4, 4); g.generateTexture("dot", 8, 8); g.clear();
    // a proper heart shape: two lobes and a point, with a soft highlight
    const heart = (key, body, shine) => {
      g.clear();
      g.fillStyle(0x1b1024, 1); g.fillCircle(4.5, 4.5, 4.6); g.fillCircle(10.5, 4.5, 4.6); g.fillTriangle(0.5, 6, 15.5, 6, 8, 15);
      g.fillStyle(body, 1); g.fillCircle(4.5, 4.5, 3.8); g.fillCircle(10.5, 4.5, 3.8); g.fillTriangle(1, 6, 15, 6, 8, 14);
      if (shine) { g.fillStyle(0xffffff, 0.7); g.fillCircle(3, 3.2, 1.2); }
      g.generateTexture(key, 16, 16);
    };
    heart("heart", 0xff4f8b, true); heart("heartEmpty", 0x3a2a3a, false);
    g.destroy();
    // parallax layers: simple pine silhouettes, placeholders
    ["bgFar", "bgMid", "bgNear"].forEach((key, i) => {
      const gg = scene.make.graphics({ x: 0, y: 0, add: false });
      const col = [0x7fb88a, 0x4f8a5a, 0x2d5a3a][i];
      gg.fillStyle(col, 1);
      for (let x = 0; x < 480; x += 36 + i * 10) {
        const hgt = 70 + i * 30 + ((x * 7) % 23);
        for (let r = 0; r < hgt; r++) gg.fillRect(x + 18 - Math.round(r * 0.22), KV.H - 30 - hgt + r, Math.max(1, Math.round(r * 0.44)), 1);
      }
      gg.generateTexture(key, 480, 270); gg.destroy();
    });
  };

  class Boot extends Phaser.Scene {
    constructor() { super("Boot"); }
    preload() {
      Object.keys(KV.MANIFEST).forEach(key => {
        const m = KV.MANIFEST[key];
        if (m.kind === "image") this.load.image(key, m.file);   // paths are relative to kingdom-v2/index.html
        if (m.kind === "sheet") this.load.spritesheet(key, m.file, { frameWidth: m.frameWidth, frameHeight: m.frameHeight });
      });
      this.load.on("loaderror", f => { console.warn("asset missing", f && f.key); });
    }
    create() {
      KV.makePlaceholders(this);
      // animations for Aawshrit, from the sprite sheet's frame map
      const sheet = KV.MANIFEST.aawshrit_sheet;
      const mk = (key, anim, rate, repeat) => this.anims.create({ key, frames: this.anims.generateFrameNumbers("aawshrit_sheet", { frames: sheet.anims[anim] }), frameRate: rate, repeat });
      // cinematic animations: Aishal and King Kirito
      if (this.textures.exists("cast_sheet")) {
        const C = KV.MANIFEST.cast_sheet.anims;
        ["aishal_idle", "aishal_walk", "kirito_idle", "kirito_dead"].forEach(k => this.anims.create({ key: k, frames: this.anims.generateFrameNumbers("cast_sheet", { frames: C[k] }), frameRate: k.endsWith("idle") ? 5 : 8, repeat: k.endsWith("dead") ? 0 : -1 }));
      }
      // monster animations, one per monster type (frame lists from the monsters sheet)
      if (this.textures.exists("monsters")) {
        const M = KV.monsters_anims = {
          slime_idle: ["slime", 6], goblin_walk: ["goblin", 5], skel_walk: ["skeleton", 7], wolf_run: ["wolf", 6],
          bat_fly: ["bat", 8], dark_idle: ["dark_monster", 3], golem_idle: ["stone_golem", 1], knight_walk: ["elite_knight", 5],
        };
        Object.keys(M).forEach(key => {
          const [name, rate] = M[key];
          this.anims.create({ key, frames: this.anims.generateFrameNumbers("monsters", { frames: KV.MANIFEST.monsters.anims[name] }), frameRate: rate, repeat: -1 });
        });
      }
      if (this.textures.exists("aawshrit_sheet")) {
        mk("hero_idle", "idle", 5, -1); mk("hero_run", "run", 11, -1); mk("hero_attack", "attack", 18, 0);
        mk("hero_hurt", "hurt", 8, 0); mk("hero_jump", "jump", 1, 0); mk("hero_dead", "dead", 4, 0);
      }
      KV.audio.unlock && KV.audio.unlock();
      this.scene.start("Title");
    }
  }

  const config = {
    type: Phaser.AUTO, parent: "screen", width: KV.W, height: KV.H, backgroundColor: "#0b0712",
    pixelArt: false, roundPixels: true, render: { antialias: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: "arcade", arcade: { gravity: { y: KV.GRAVITY }, debug: false } },
    scene: [Boot, KV.scenes.Title, KV.scenes.Settings, KV.scenes.SaveData, KV.scenes.Story, KV.scenes.Level, KV.scenes.Complete],
  };

  function start() {
    KV.game = new Phaser.Game(config);
  }
  // wait for the pixel font so text is drawn with it
  // start after the font, but never wait longer than 1.5 s (a slow or blocked font must not stop the game)
  const fontReady = (document.fonts && document.fonts.load) ? document.fonts.load('8px "Press Start 2P"').catch(() => {}) : Promise.resolve();
  Promise.race([fontReady, new Promise(r => setTimeout(r, 1500))]).then(start);
  window.KV_TEST = { KV };
})();
