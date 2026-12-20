/* KINGDOM v2 — title, settings, save data, story and completion screens. */
(function () {
  const KV = window.KV;
  KV.scenes = {};
  const { W, H } = KV;
  const FONT = '"Press Start 2P", monospace';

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
      this.sel = 0; this.confirm = null;
      sky(this, 0x2a1c3e, 0xc86a4a);
      this.add.image(W - 90, 150, "bgFar").setAlpha(0.6);
      this.add.image(W / 2, 135, "bgMid").setAlpha(0.8);
      this.add.image(W / 2, 135, "bgNear");
      txt(this, W / 2, 32, "AAWSHRIT", 24, "#ffd23f", "center");
      txt(this, W / 2, 66, "THE KINGDOM OF ASHES", 8, "#ffd6e6", "center");
      this.hero = this.add.image(W - 84, 240, "hero_idle").setOrigin(0.5, 1).setScale(42 / 600);
      this.items = ["NEW GAME", "CONTINUE", "SETTINGS", "SAVE DATA"];
      this.texts = this.items.map((s, i) => txt(this, 80, 110 + i * 24, s, 10));
      this.cursor = txt(this, 58, 110, ">", 10, "#ffd23f");
      txt(this, W / 2, H - 16, "ARROWS OR D-PAD  A CHOOSE  B BACK", 6, "#b9a8d8", "center");
      this.msg = txt(this, W / 2, 226, "", 7, "#ffd6e6", "center");
      this.refresh();
    }
    hasSave() { return !!KV.save.load(); }
    refresh() {
      this.texts.forEach((t, i) => t.setColor(i === 1 && !this.hasSave() ? "#7a6a8a" : "#fff6fb"));
      this.cursor.setY(110 + this.sel * 24);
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
      if (i.just("a") || i.just("start")) {
        KV.audio.sfx("confirm");
        if (this.sel === 0) {
          if (this.hasSave()) { this.msg.setText("START OVER? A YES  B NO"); this.confirm = { yes: () => { KV.save.erase(); this.startNew(); } }; }
          else this.startNew();
        }
        if (this.sel === 1) { if (this.hasSave()) this.continueGame(); else KV.audio.sfx("cancel"); }
        if (this.sel === 2) this.scene.start("Settings");
        if (this.sel === 3) this.scene.start("SaveData");
      }
    }
    startNew() {
      KV.session = { prog: KV.save.fresh() };
      this.scene.start("Story", { lines: KV.story.intro, next: "Level", data: { prog: KV.session.prog } });
    }
    continueGame() {
      const s = KV.save.load();
      KV.session = { prog: Object.assign(KV.save.fresh(), s) };
      this.scene.start("Level", { prog: KV.session.prog });
    }
  }

  /* ---------- settings ---------- */
  class Settings extends Phaser.Scene {
    constructor() { super("Settings"); }
    create() {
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
      if ((i.just("a") && this.sel === 4) || i.just("b")) { KV.audio.sfx("cancel"); this.scene.start("Title"); return; }
      this.redraw();
    }
  }

  /* ---------- save data ---------- */
  class SaveData extends Phaser.Scene {
    constructor() { super("SaveData"); }
    create() {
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
        if (i.just("a")) { KV.save.erase(); this.scene.start("Title"); }
        if (i.just("b")) { this.confirming = false; this.msg.setText(""); }
        return;
      }
      if (i.just("right") && this.hasSave) { this.sel = 1; this.cursor.setX(240); }
      if (i.just("left") && this.hasSave) { this.sel = 0; this.cursor.setX(60); }
      if (i.just("a")) {
        if (this.hasSave && this.sel === 0) { this.confirming = true; this.msg.setText("ERASE YOUR SAVE? A YES  B NO"); }
        else { KV.audio.sfx("cancel"); this.scene.start("Title"); }
      }
      if (i.just("b")) this.scene.start("Title");
    }
  }

  /* ---------- story (also used as an overlay inside the level) ---------- */
  class Story extends Phaser.Scene {
    constructor() { super("Story"); }
    init(data) { this.data = data; this.lines = data.lines; this.i = 0; this.typed = 0; this.done = false; }
    create() {
      this.bg = this.add.graphics();
      this.cast = this.add.container(0, 0);
      this.box = panel(this, 8, 166, W - 16, 96);
      this.name = txt(this, 24, 152, "", 9, "#ffffff");
      this.nameBg = this.add.rectangle(20, 152, 10, 16, 0x2f6fb3).setOrigin(0, 0);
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
      this.bg.clear();
      const dark = L.bg === "dusk" || L.bg === "storm" || L.bg === "wake";
      const top = L.bg === "vision" ? 0x1d1433 : dark ? 0x221a33 : 0x8fd3ff, bottom = dark ? 0x6a4a5a : L.bg === "vision" ? 0x3a2a5a : 0xfff1c8;
      for (let k = 0; k < 14; k++) {
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(top), Phaser.Display.Color.ValueToColor(bottom), 13, k);
        this.bg.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1); this.bg.fillRect(0, k * H / 14, W, H / 14 + 1);
      }
      this.bg.fillStyle(0x4f7a3a, 1); this.bg.fillRect(0, 150, W, 16);
      this.cast.removeAll(true);
      (L.cast || []).forEach(p => {
        const x = Math.round(p.x * 0.9) + 40;
        const flip = p.face < 0;
        let img;
        if (p.c === "A") img = this.add.image(x, 150, "hero_idle").setOrigin(0.5, 1).setScale(0.22).setFlipX(flip);
        else if (p.c === "S") img = this.add.image(x, 150, "aishal").setOrigin(0.5, 1).setScale(1.4);
        else if (p.c === "K") img = this.add.image(x, 150, "kirito").setOrigin(0.5, 1).setScale(1.2).setFlipX(flip);
        else if (p.c === "N") img = this.add.image(x, 150, "maro").setOrigin(0.5, 1).setScale(1.6).setFlipX(flip);
        else img = this.add.image(x, 150, "mossling").setOrigin(0.5, 1).setScale(1.4);
        this.cast.add(img);
      });
    }
    update() {
      const i = KV.input;
      const L = this.lines[this.i];
      if (this.typed < L.text.length) this.typed += 1;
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
      this.scene.start(this.data.next, this.data.data || {});
    }
  }

  /* ---------- completion ---------- */
  class Complete extends Phaser.Scene {
    constructor() { super("Complete"); }
    create(data) {
      sky(this, 0x2a1c3e, 0x1d1433);
      panel(this, 30, 24, W - 60, H - 48, 0xffd23f);
      txt(this, W / 2, 40, "LEVEL 1 CLEARED", 14, "#ffd23f", "center");
      const p = data.prog || KV.save.load() || KV.save.fresh();
      txt(this, W / 2, 66, "THE FORGOTTEN FOREST", 8, "#fff6fb", "center");
      txt(this, 56, 96, "MONSTERS INHALED: " + (data.inhaled || 0), 7);
      txt(this, 56, 114, "POWERS: " + ((p.abilities || []).join(", ") || "NONE"), 7);
      txt(this, 56, 132, "SECRETS FOUND: " + (data.secrets || 0) + "/" + (data.secretsTotal || 0), 7);
      txt(this, 56, 150, "MAX HEALTH " + p.maxHp + "   SWORD LV " + p.swordLevel, 7);
      txt(this, 56, 168, "PROGRESS SAVED", 7, "#b9a8d8");
      this.time.delayedCall(400, () => { this.ok = true; });
      txt(this, W / 2, 206, "A: BACK TO TITLE", 9, "#fff6fb", "center");
    }
    update() {
      if (this.ok && (KV.input.just("a") || KV.input.just("b") || KV.input.just("start"))) this.scene.start("Title");
    }
  }

  KV.scenes.Title = Title; KV.scenes.Settings = Settings; KV.scenes.SaveData = SaveData;
  KV.scenes.Story = Story; KV.scenes.Complete = Complete;
})();
