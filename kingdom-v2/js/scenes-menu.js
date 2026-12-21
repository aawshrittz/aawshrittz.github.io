/* KINGDOM v2 — title, settings, save data, story and completion screens. */
(function () {
  const KV = window.KV;
  KV.scenes = {};
  const { W, H } = KV;
  const FONT = '"Press Start 2P", monospace';
  // fade the screen out, then start the next scene (every scene fades back in on create)
  KV.go = function (scene, key, data) {
    if (scene._going) return; scene._going = true;
    const cam = scene.cameras.main;
    cam.fadeOut(240, 11, 7, 18);
    cam.once("camerafadeoutcomplete", () => scene.scene.start(key, data));
  };
  KV.fadeIn = function (scene) { scene.cameras.main.fadeIn(360, 11, 7, 18); };

  function txt(scene, x, y, s, size = 8, col = "#fff6fb", align = "left") {
    const t = scene.add.text(x, y, s, { fontFamily: FONT, fontSize: size + "px", color: col, align }).setOrigin(align === "center" ? 0.5 : 0, 0);
    t.setShadow(1, 1, "#1b1024", 0, false, true);
    return t;
  }
  function panel(scene, x, y, w, h, edge = 0xf2d7ff) {
    const g = scene.add.graphics();
    g.fillStyle(0x0b0712, 1); g.fillRect(x, y, w, h);
    g.fillStyle(0x2a1838, 1); g.fillRect(x + 2, y + 2, w - 4, h - 4);
    g.lineStyle(2, edge, 1); g.strokeRect(x + 3, y + 3, w - 6, h - 6);
    return g;
  }
  // a simple painted sky used by menus (placeholder background art)
  function sky(scene, top, bottom) {
    const g = scene.add.graphics();
    const steps = 24;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(top), Phaser.Display.Color.ValueToColor(bottom), 100, Math.round(t * 100));
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(0, Math.round(i * H / steps), W, Math.ceil(H / steps) + 1);
    }
    return g;
  }

  /* ---------- title ---------- */
  class Title extends Phaser.Scene {
    constructor() { super("Title"); }
    create() {
      KV.fadeIn(this);
      this.sel = 0; this.confirm = null;
      sky(this, 0x2a1c3e, 0xc86a4a);
      this.add.image(W - 90, 150, "bgFar").setAlpha(0.6);
      this.add.image(W / 2, 135, "bgMid").setAlpha(0.8);
      this.add.image(W / 2, 135, "bgNear");
      // vignette: darker edges make the scene feel cinematic
      const vg = this.add.graphics();
      for (let k = 0; k < 8; k++) { vg.fillStyle(0x0b0712, 0.09); vg.fillRect(0, 0, W, 10 + k * 6); vg.fillRect(0, H - 10 - k * 6, W, 10 + k * 6); }
      // falling ash, drifting slowly
      this.ash = [];
      for (let i = 0; i < 26; i++) {
        const a = this.add.image(Math.random() * W, Math.random() * H, "dot").setScale(0.4 + Math.random() * 0.5).setTint(0xd8c8e8).setAlpha(0.6);
        this.ash.push({ img: a, vx: (Math.random() - 0.3) * 0.25, vy: 0.2 + Math.random() * 0.35 });
      }
      // title with a shadow and a soft gold glow
      this.add.text(W / 2 + 2, 34, "AAWSHRIT", { fontFamily: FONT, fontSize: "24px", color: "#1b1024" }).setOrigin(0.5, 0).setAlpha(0.8);
      this.titleText = txt(this, W / 2, 32, "AAWSHRIT", 24, "#ffd23f", "center");
      txt(this, W / 2, 66, "THE KINGDOM OF ASHES", 8, "#ffd6e6", "center");
      this.glow = this.add.rectangle(W / 2, 58, 260, 4, 0xffd23f, 0.25).setOrigin(0.5);
      this.hero = this.add.image(W - 84, 240, "hero_idle").setOrigin(0.5, 1).setScale(42 / 600);
      this.items = ["NEW GAME", "CONTINUE", "SETTINGS", "SAVE DATA"];
      this.texts = this.items.map((s, i) => txt(this, 80, 110 + i * 24, s, 10));
      this.cursor = txt(this, 58, 110, ">", 10, "#ffd23f");
      this.bar = this.add.rectangle(70, 110, 170, 18, 0xf2d7ff, 0.12).setOrigin(0, 0.5);
      txt(this, W / 2, H - 16, "ARROWS OR D-PAD  A CHOOSE  B BACK", 6, "#b9a8d8", "center");
      this.msg = txt(this, W / 2, 226, "", 7, "#ffd6e6", "center");
      this.refresh();
    }
    hasSave() { return !!KV.save.load(); }
    refresh() {
      this.texts.forEach((t, i) => t.setColor(i === 1 && !this.hasSave() ? "#7a6a8a" : "#fff6fb"));
      this.cursor.setY(110 + this.sel * 24);
      this.bar.setY(110 + this.sel * 24 + 1);
    }
    update(time, dt) {
      const i = KV.input;
      if (this.confirm) {
        if (i.just("a")) { const f = this.confirm.yes; this.confirm = null; this.msg.setText(""); f(); }
        if (i.just("b")) { this.confirm = null; this.msg.setText(""); }
        return;
      }
      if (i.just("down")) { this.sel = (this.sel + 1) % 4; KV.audio.sfx("select"); this.refresh(); }
      if (i.just("up")) { this.sel = (this.sel + 3) % 4; KV.audio.sfx("select"); this.refresh(); }
      this.hero.y = 240 + Math.sin(time / 300) * 2;
      this.titleText.setAlpha(0.9 + Math.sin(time / 500) * 0.1); this.glow.setAlpha(0.18 + Math.sin(time / 500) * 0.1);
      this.ash.forEach(p => { p.img.x += p.vx; p.img.y += p.vy; if (p.img.y > H + 4) { p.img.y = -4; p.img.x = Math.random() * W; } });
      if (i.just("a") || i.just("start")) {
        KV.audio.sfx("confirm");
        if (this.sel === 0) {
          if (this.hasSave()) { this.msg.setText("START OVER? A YES  B NO"); this.confirm = { yes: () => { KV.save.erase(); this.startNew(); } }; }
          else this.startNew();
        }
        if (this.sel === 1) { if (this.hasSave()) this.continueGame(); else KV.audio.sfx("cancel"); }
        if (this.sel === 2) KV.go(this, "Settings");
        if (this.sel === 3) KV.go(this, "SaveData");
      }
    }
    startNew() {
      KV.session = { prog: KV.save.fresh() };
      KV.go(this, "Story", { lines: KV.story.intro, next: "Level", data: { prog: KV.session.prog } });
    }
    continueGame() {
      const s = KV.save.load();
      KV.session = { prog: Object.assign(KV.save.fresh(), s) };
      KV.go(this, "Level", { prog: KV.session.prog });
    }
  }

  /* ---------- settings ---------- */
  class Settings extends Phaser.Scene {
    constructor() { super("Settings"); }
    create() {
      KV.fadeIn(this);
      sky(this, 0x2a1c3e, 0xc86a4a);
      panel(this, 40, 20, W - 80, H - 40);
      txt(this, W / 2, 34, "SETTINGS", 14, "#ffd23f", "center");
      this.sel = 0; this.rows = [];
      this.labels = ["MUSIC", "SOUND EFFECTS", "MUSIC VOLUME", "SOUND VOLUME", "BACK"];
      this.labels.forEach((l, i) => this.rows.push({ l: txt(this, 80, 80 + i * 26, l, 9), v: txt(this, W - 80, 80 + i * 26, "", 9, "#ffd6e6", "left") }));
      this.cursor = txt(this, 60, 80, ">", 9, "#ffd23f");
      this.redraw();
    }
    value(i) {
      const s = KV.audio.settings;
      return [s.music ? "ON" : "OFF", s.sfx ? "ON" : "OFF", String(s.musicVol), String(s.sfxVol), ""][i];
    }
    redraw() {
      this.rows.forEach((r, i) => r.v.setText(this.value(i)).setX(W - 110));
      this.cursor.setY(80 + this.sel * 26);
    }
    update() {
      const i = KV.input, s = KV.audio.settings;
      if (i.just("down")) { this.sel = (this.sel + 1) % 5; KV.audio.sfx("select"); }
      if (i.just("up")) { this.sel = (this.sel + 4) % 5; KV.audio.sfx("select"); }
      const step = i.just("right") ? 1 : i.just("left") ? -1 : 0;
      if (this.sel === 2 && step) KV.audio.setSetting("musicVol", Math.max(0, Math.min(10, s.musicVol + step)));
      if (this.sel === 3 && step) { KV.audio.setSetting("sfxVol", Math.max(0, Math.min(10, s.sfxVol + step))); KV.audio.sfx("click"); }
      if (i.just("a") && this.sel === 0) KV.audio.setSetting("music", !s.music);
      if (i.just("a") && this.sel === 1) KV.audio.setSetting("sfx", !s.sfx);
      if ((i.just("a") && this.sel === 4) || i.just("b")) { KV.audio.sfx("cancel"); KV.go(this, "Title"); return; }
      this.redraw();
    }
  }

  /* ---------- save data ---------- */
  class SaveData extends Phaser.Scene {
    constructor() { super("SaveData"); }
    create() {
      KV.fadeIn(this);
      sky(this, 0x2a1c3e, 0xc86a4a);
      panel(this, 40, 20, W - 80, H - 40);
      txt(this, W / 2, 32, "SAVE DATA", 14, "#ffd23f", "center");
      const s = KV.save.load();
      if (!s) txt(this, W / 2, 110, "NO SAVED GAME YET.", 9, "#fff6fb", "center");
      else {
        const lines = [
          "CHAPTER 1: " + (s.completed && s.completed.includes(1) ? "CLEARED" : "IN PROGRESS"),
          "POWERS: " + (s.abilities && s.abilities.length ? s.abilities.join(", ") : "NONE"),
          "EQUIPPED: " + (s.equipped || "SWORD"),
          "MAX HEALTH: " + s.maxHp + "   POTIONS: " + s.potions,
          "BOSSES DEFEATED: " + (s.bosses || []).length + "/1",
          "MONSTERS INHALED: " + (s.monsters || 0),
          "SAVED: " + new Date(s.saved).toLocaleString().slice(0, 17),
        ];
        lines.forEach((l, i) => txt(this, 70, 60 + i * 18, l, 7));
      }
      this.sel = 0;
      this.erase = s ? txt(this, 80, 200, "ERASE SAVE", 9, "#ffb3c0") : null;
      this.back = txt(this, s ? 260 : 80, 200, "BACK", 9);
      this.cursor = txt(this, s ? 60 : 60, 200, ">", 9, "#ffd23f");
      this.hasSave = !!s; this.confirming = false;
      this.msg = txt(this, W / 2, 228, "", 7, "#ffd6e6", "center");
    }
    update() {
      const i = KV.input;
      if (this.confirming) {
        if (i.just("a")) { KV.save.erase(); KV.go(this, "Title"); }
        if (i.just("b")) { this.confirming = false; this.msg.setText(""); }
        return;
      }
      if (i.just("right") && this.hasSave) { this.sel = 1; this.cursor.setX(240); }
      if (i.just("left") && this.hasSave) { this.sel = 0; this.cursor.setX(60); }
      if (i.just("a")) {
        if (this.hasSave && this.sel === 0) { this.confirming = true; this.msg.setText("ERASE YOUR SAVE? A YES  B NO"); }
        else { KV.audio.sfx("cancel"); KV.go(this, "Title"); }
      }
      if (i.just("b")) KV.go(this, "Title");
    }
  }

  /* ---------- story (also used as an overlay inside the level) ---------- */
  class Story extends Phaser.Scene {
    constructor() { super("Story"); }
    init(data) { this.data = data; this.lines = data.lines; this.i = 0; this.typed = 0; this.done = false; }
    create() {
      KV.fadeIn(this);
      this.bgImg = null;
      this.bg = this.add.graphics();
      this.cast = this.add.container(0, 0);
      // rounded dialogue panel with a double border
      this.box = this.add.graphics();
      this.box.fillStyle(0x0b0712, 0.92).fillRoundedRect(8, 164, W - 16, 98, 12);
      this.box.fillStyle(0x2a1838, 1).fillRoundedRect(12, 168, W - 24, 90, 9);
      this.box.lineStyle(2, 0xf2d7ff, 1).strokeRoundedRect(12, 168, W - 24, 90, 9);
      this.name = txt(this, 24, 152, "", 9, "#ffffff");
      this.nameBg = this.add.rectangle(20, 152, 10, 16, 0x2f6fb3).setOrigin(0, 0).setStrokeStyle(2, 0xf2d7ff);
      this.body = txt(this, 24, 180, "", 8, "#fff6fb");
      this.body.setWordWrapWidth(W - 56);
      this.more = txt(this, W - 24, 240, ">", 10, "#ffd23f");
      this.show();
    }
    show() {
      const L = this.lines[this.i];
      this.typed = 0; this.drawScene(L);
      this.name.setText(KV.speakers[L.who] || L.who);
      this.nameBg.setSize(this.name.width + 10, 16);
      this.nameBg.setFillStyle(L.who === "King Kirito" ? 0x8e2a5e : L.who === "Aishal" ? 0xe9579a : L.who === "Aawshrit" ? 0x2f6fb3 : 0x5c4b7a);
      this.body.setText("");
    }
    drawScene(L) {
      // castle backdrops are images now; the gradient is only used for the vision and any missing image
      this.bg.clear();
      if (this.bgImg) { this.bgImg.destroy(); this.bgImg = null; }
      const key = L.bg === "meadow" ? "bg_castle_day" : (L.bg === "dusk" || L.bg === "storm" || L.bg === "wake") ? "bg_castle_night" : null;
      if (key && this.textures.exists(key)) this.bgImg = this.add.image(0, 0, key).setOrigin(0).setDepth(-5);
      else {
        const dark = L.bg === "dusk" || L.bg === "storm" || L.bg === "wake";
        const top = L.bg === "vision" ? 0x1d1433 : dark ? 0x221a33 : 0x8fd3ff, bottom = dark ? 0x6a4a5a : L.bg === "vision" ? 0x3a2a5a : 0xfff1c8;
        for (let k = 0; k < 14; k++) {
          const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(top), Phaser.Display.Color.ValueToColor(bottom), 13, k);
          this.bg.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1); this.bg.fillRect(0, k * H / 14, W, H / 14 + 1);
        }
      }
      this.cast.removeAll(true);
      (L.cast || []).forEach((p, idx) => {
        const x = Math.round(p.x * 0.9) + 40;
        const flip = p.face < 0;
        let img;
        if (p.c === "A") img = this.add.sprite(x, 150, "aawshrit_sheet", 0).setOrigin(0.5, 1).setScale(1.3).setFlipX(flip).play("hero_idle");
        else if (p.c === "S") img = this.add.sprite(x, 150, "cast_sheet", 0).setOrigin(0.5, 1).setScale(1.25).setFlipX(flip).play("aishal_idle");
        else if (p.c === "K") img = this.add.sprite(x, 150, "cast_sheet", 0).setOrigin(0.5, 1).setScale(1.3).setFlipX(flip).play("kirito_idle");
        else if (p.c === "M") img = this.add.sprite(x, 150, "monsters", 3).setOrigin(0.5, 1).setScale(1.2).setFlipX(flip).play("goblin_walk", true);
        else img = this.add.image(x, 150, "maro").setOrigin(0.5, 1).setScale(1.6).setFlipX(flip);
        this.cast.add(img);
      });
    }
    update() {
      const i = KV.input;
      const L = this.lines[this.i];
      if (this.typed < L.text.length) { this.typed += 1; if (this.typed % 3 === 0) KV.audio.sfx("dialogueTick"); }
      this.body.setText(L.text.slice(0, this.typed));
      this.more.setVisible(this.typed >= L.text.length && Math.floor(this.time.now / 300) % 2 === 0);
      if (i.just("b") || i.just("a")) {
        if (this.typed < L.text.length) { this.typed = L.text.length; return; }
        if (this.i + 1 < this.lines.length) { this.i++; KV.audio.sfx("blip"); this.show(); return; }
        this.finish();
      }
    }
    finish() {
      if (this.done) return;
      this.done = true; KV.audio.sfx("confirm");
      if (this.data.overlay) { this.scene.stop(); this.scene.resume(this.data.overlay); return; }
      KV.go(this, this.data.next, this.data.data || {});
    }
  }

  /* ---------- completion: Aishal in her cell, then END OF LEVEL 1 ---------- */
  class Complete extends Phaser.Scene {
    constructor() { super("Complete"); }
    create(data) {
      KV.fadeIn(this);
      this.data = data || {};
      this.prog = this.data.prog || KV.save.load() || KV.save.fresh();
      this.step = 0; this.typed = 0; this.phase = "cell"; this.leaving = false;
      this.add.image(0, 0, "bg_castle_night").setOrigin(0);
      // the fortress cell: dark stone with iron bars (drawn in code)
      const g = this.add.graphics();
      g.fillStyle(0x0b0712, 0.5).fillRect(0, 0, W, H);
      g.fillStyle(0x2a2536, 1).fillRect(96, 36, 288, 164);
      g.fillStyle(0x3e3850, 1).fillRect(96, 36, 288, 6);
      for (let x = 120; x <= 360; x += 22) g.fillStyle(0x8a8aa0, 1).fillRect(x, 36, 5, 164);
      g.fillStyle(0x8a8aa0, 1).fillRect(96, 108, 288, 4);
      this.aishal = this.add.sprite(230, 196, "cast_sheet", 0).setOrigin(0.5, 1).setScale(1.5).play("aishal_idle");
      this.aawshrit = this.add.sprite(58, 200, "aawshrit_sheet", 0).setOrigin(0.5, 1).setScale(1.3).play("hero_idle");
      this.box = this.add.graphics();
      this.box.fillStyle(0x0b0712, 0.92).fillRoundedRect(8, 164, W - 16, 98, 12);
      this.box.fillStyle(0x2a1838, 1).fillRoundedRect(12, 168, W - 24, 90, 9);
      this.box.lineStyle(2, 0xf2d7ff, 1).strokeRoundedRect(12, 168, W - 24, 90, 9);
      this.name = txt(this, 24, 152, "", 9, "#ffffff");
      this.nameBg = this.add.rectangle(20, 152, 10, 16, 0x2f6fb3).setOrigin(0, 0).setStrokeStyle(2, 0xf2d7ff);
      this.body = txt(this, 24, 180, "", 8, "#fff6fb"); this.body.setWordWrapWidth(W - 56);
      this.lines = [
        { who: "Aishal", col: 0xe9579a, text: "...Someone... please. Save me." },
        { who: "Aawshrit", col: 0x2f6fb3, text: "Aishal... I'm here." },
      ];
      this.showLine();
    }
    showLine() {
      const L = this.lines[this.step];
      this.typed = 0; this.name.setText(L.who); this.nameBg.setSize(this.name.width + 10, 16).setFillStyle(L.col);
      this.body.setText("");
    }
    showEnd() {
      this.phase = "end";
      this.cameras.main.fadeOut(1200, 0, 0, 0);
      this.time.delayedCall(1300, () => {
        this.children.removeAll(true);
        this.cameras.main.setBackgroundColor(0x000000);
        this.cameras.main.fadeIn(900, 0, 0, 0);
        this.add.text(W / 2, 74, "END OF LEVEL 1", { fontFamily: FONT, fontSize: "22px", color: "#ffd23f" }).setOrigin(0.5, 0).setAlpha(0);
        this.title = this.children.list[this.children.list.length - 1];
        this.tweens.add({ targets: this.title, alpha: 1, duration: 900 });
        this.sub = this.add.text(W / 2, 110, "THE FORGOTTEN FOREST", { fontFamily: FONT, fontSize: "9px", color: "#ffd6e6" }).setOrigin(0.5, 0).setAlpha(0);
        this.tweens.add({ targets: this.sub, alpha: 1, delay: 700, duration: 800 });
        const p = this.prog;
        const lines = [
          "MONSTERS INHALED: " + (this.data.inhaled || 0),
          "POWERS: " + ((p.abilities || []).join(", ") || "NONE"),
          "SECRETS FOUND: " + (this.data.secrets || 0) + "/" + (this.data.secretsTotal || 0),
          "MAX HEALTH " + p.maxHp + "   SWORD LV " + p.swordLevel,
        ];
        lines.forEach((l, i) => this.add.text(70, 146 + i * 14, l, { fontFamily: FONT, fontSize: "7px", color: "#fff6fb" }).setAlpha(0).setName("s" + i));
        this.children.list.filter(c => c.name && c.name[0] === "s").forEach((c, i) => this.tweens.add({ targets: c, alpha: 1, delay: 1400 + i * 250, duration: 500 }));
        this.add.text(W / 2, 214, "PROGRESS SAVED", { fontFamily: FONT, fontSize: "6px", color: "#b9a8d8" }).setOrigin(0.5, 0);
        this.time.delayedCall(2600, () => { this.ready = true; });
      });
    }
    update() {
      const i = KV.input;
      if (this.phase === "cell") {
        const L = this.lines[this.step];
        if (this.typed < L.text.length) { this.typed++; if (this.typed % 3 === 0) KV.audio.sfx("dialogueTick"); }
        this.body.setText(L.text.slice(0, this.typed));
        if (i.just("a") || i.just("b")) {
          if (this.typed < L.text.length) { this.typed = L.text.length; return; }
          if (this.step + 1 < this.lines.length) { this.step++; KV.audio.sfx("blip"); this.showLine(); }
          else { KV.audio.sfx("confirm"); this.showEnd(); }
        }
      } else if (this.ready && !this.leaving && (i.just("a") || i.just("b") || i.just("start"))) {
        this.leaving = true; KV.go(this, "Title");
      }
    }
  }

  KV.scenes.Title = Title; KV.scenes.Settings = Settings; KV.scenes.SaveData = SaveData;
  KV.scenes.Story = Story; KV.scenes.Complete = Complete;
})();
