/* KINGDOM v2 — Level 1: The Forgotten Forest. Exploration, combat, the boss, chests, the cracked wall,
   the warden NPC, saving, the pause menu and the inventory. Everything here is gameplay; the art is
   looked up from the manifest through texture keys. */
(function () {
  const KV = window.KV;
  const { W, H } = KV;
  const FONT = '"Press Start 2P", monospace';
  const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const overlapBox = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  class Level extends Phaser.Scene {
    constructor() { super("Level"); }
    init(data) { this.start0 = data || {}; }
    create() {
      KV.fadeIn(this);
      const L = KV.level1, prog = this.start0.prog || KV.save.load() || KV.save.fresh();
      this.L = L; this.prog = prog; this.fast = 1; this.paused = null; this.enemyList = []; this.inhaled = 0;
      this.physics.world.setBounds(0, 0, L.width, H + 300);
      this.buildBackground(L);
      this.buildWorld(L);
      this.hero = new KV.Hero(this, L.start.x, L.start.y, prog);
      this.physics.add.collider(this.hero.sprite, this.solids);
      this.physics.add.collider(this.hero.sprite, this.platforms);
      this.physics.add.collider(this.hero.sprite, this.cracks);
      this.cameras.main.setBounds(0, 0, L.width, H).startFollow(this.hero.sprite, true, 0.12, 0.12);
      this.cameras.main.setBackgroundColor(0x0b0712);
      this.buildHud();
      this.fireballs = []; this.enemyShots = []; this.shocks = [];
      this.banner(L.name.toUpperCase(), 150);
      KV.audio.playTrack(L.music);
      this.ctx = this.makeCtx();
    }

    /* ---------- building ---------- */
    buildBackground(L) {
      const g = this.add.graphics().setScrollFactor(0);
      const bands = 14;
      for (let k = 0; k < bands; k++) {
        const t = k / (bands - 1);
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(0x8fd3ff), Phaser.Display.Color.ValueToColor(0xffe9c8), 100, Math.round(t * 100));
        g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1); g.fillRect(0, k * H / bands, W, H / bands + 1);
      }
      this.caveShade = this.add.rectangle(0, 0, W, H, 0x0c0810, 0).setOrigin(0).setScrollFactor(0).setDepth(30);
      this.layers = [
        { img: this.add.tileSprite(0, 0, W, H, "bgFar").setOrigin(0).setScrollFactor(0).setAlpha(0.7), f: 0.15 },
        { img: this.add.tileSprite(0, 0, W, H, "bgMid").setOrigin(0).setScrollFactor(0), f: 0.35 },
        { img: this.add.tileSprite(0, 0, W, H, "bgNear").setOrigin(0).setScrollFactor(0), f: 0.6 },
      ];
    }
    buildWorld(L) {
      this.solids = this.physics.add.staticGroup();
      this.platforms = this.physics.add.staticGroup();
      this.cracks = this.physics.add.staticGroup();
      L.ground.forEach(([a, b, y]) => {
        const r = this.add.rectangle(a, y, b - a, H - y + 120, KV.PALETTE.dirt).setOrigin(0, 0).setDepth(5);
        this.physics.add.existing(r, true); this.solids.add(r);
        this.add.rectangle(a, y, b - a, 8, KV.PALETTE.moss).setOrigin(0, 0).setDepth(6);
      });
      L.platforms.forEach(([x, y, w]) => {
        const r = this.add.rectangle(x, y, w, 8, 0x8a5a2b).setOrigin(0, 0).setDepth(6);
        this.physics.add.existing(r, true);
        r.body.checkCollision.down = false; r.body.checkCollision.left = false; r.body.checkCollision.right = false;
        this.platforms.add(r);
      });
      this.crackRects = [];
      L.cracks.forEach(cr => {
        if (this.prog.broken.includes(cr.id)) return;
        const r = this.add.rectangle(cr.x, cr.y, cr.w, cr.h, KV.PALETTE.crack).setOrigin(0, 0).setDepth(6);
        this.physics.add.existing(r, true); this.cracks.add(r); r.crackId = cr.id; this.crackRects.push(r);
      });
      this.chests = L.chests.map(c => {
        const opened = this.prog.opened.includes(c.id);
        const img = this.add.image(c.x + 14, c.y + 20, "chest").setOrigin(0.5, 1).setDepth(8).setTint(opened ? 0x777777 : 0xffffff);
        return { meta: c, img, open: opened };
      });
      this.npc = L.npcs.map(n => ({ meta: n, img: this.add.image(n.x + 14, n.y + 44, "maro").setOrigin(0.5, 1).setDepth(9) }))[0];
      this.enemies = L.spawns.map(s => {
        const e = new KV.Enemy(this, s.type, s.x, s.y);
        this.physics.add.collider(e.sprite, this.solids);
        this.physics.add.collider(e.sprite, this.platforms);
        return e;
      });
      this.bossArena = L.arena;
      this.boss = new KV.Boss(this, L.boss, L.boss.x, L.boss.y);
      this.bossActive = false; this.bossStarted = false;
      this.door = this.add.rectangle(L.door.x, L.door.y, L.door.w, L.door.h, 0x8a5a2b).setOrigin(0, 0).setDepth(7).setVisible(false);
      this.doorGlow = this.add.circle(L.door.x + L.door.w / 2, L.door.y + L.door.h / 2, 22, 0xffd23f, 0.3).setDepth(7).setVisible(false);
      this.doorOpen = !!this.prog.bosses.includes("ashroot");
      if (this.doorOpen) { this.door.setVisible(true); this.doorGlow.setVisible(true); }
    }
    buildHud() {
      this.hud = this.add.container(0, 0).setScrollFactor(0).setDepth(50);
      this.heartImgs = [];
      this.hudLevel = this.add.text(10, 26, "1 " + KV.level1.name.toUpperCase(), { fontFamily: FONT, fontSize: "7px", color: "#fff6fb" }).setScrollFactor(0).setDepth(50);
      this.hudPower = this.add.text(W - 10, 10, "", { fontFamily: FONT, fontSize: "7px", color: "#ffd6e6" }).setOrigin(1, 0).setScrollFactor(0).setDepth(50);
      this.hudPotion = this.add.text(W - 10, 26, "", { fontFamily: FONT, fontSize: "7px", color: "#fff6fb" }).setOrigin(1, 0).setScrollFactor(0).setDepth(50);
      this.bossBar = this.add.graphics().setScrollFactor(0).setDepth(50);
      this.bossName = this.add.text(W / 2, H - 22, "", { fontFamily: FONT, fontSize: "7px", color: "#ffd6e6" }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(50);
      this.bannerText = this.add.text(W / 2, 70, "", { fontFamily: FONT, fontSize: "11px", color: "#ffd23f" }).setOrigin(0.5).setScrollFactor(0).setDepth(51).setAlpha(0);
      this.toastText = this.add.text(W / 2, 96, "", { fontFamily: FONT, fontSize: "7px", color: "#fff6fb" }).setOrigin(0.5).setScrollFactor(0).setDepth(51).setAlpha(0);
      this.promptText = this.add.text(0, 0, "A", { fontFamily: FONT, fontSize: "7px", color: "#ffd23f" }).setScrollFactor(0).setDepth(50).setVisible(false);
      this.menuLayer = this.add.container(0, 0).setScrollFactor(0).setDepth(60).setVisible(false);
      this.sword = this.add.graphics().setDepth(40);
      this.drawHearts();
    }
    drawHearts() {
      this.heartImgs.forEach(i => i.destroy()); this.heartImgs = [];
      const h = this.hero;
      for (let i = 0; i < h.maxHp; i++) this.heartImgs.push(this.add.image(12 + i * 14, 12, i < h.hp ? "heart" : "heartEmpty").setScrollFactor(0).setDepth(50));
      this.hudPower.setText(this.prog.equipped ? "B: " + this.prog.equipped : "B: SWORD");
      this.hudPotion.setText("POTION x" + (this.prog.potions || 0));
    }

    /* ---------- helpers used by the hero, enemies and boss ---------- */
    makeCtx() {
      const self = this;
      return {
        get consumedA() { return self.interacted; },
        enemies: () => self.enemyList.concat(self.enemies || []).filter(e => e.alive),
        sfx: n => KV.audio.sfx(n),
        shake: n => self.cameras.main.shake(120, n / 300),
        heroX: () => self.hero.x,
        hurtFlash: () => self.cameras.main.flash(200, 255, 40, 70, false),
        particles: (x, y, col, n) => self.particles(x, y, col, n),
        fireball: (x, y, face) => self.fireball(x, y, face),
        enemyFireball: (x, y, vx, vy) => self.enemyFireball(x, y, vx, vy),
        shock: x => self.shock(x),
        hurtHero: x => self.hero.takeHit(x, self.ctx),
        gainPower: ab => self.gainPower(ab),
        respawn: () => self.scene.restart({ prog: self.prog }),
        bossReady: () => { self.bossActive = true; KV.audio.playTrack(self.L.bossMusic || "boss"); self.banner(self.L.boss.name, 200); KV.audio.sfx("bossAppear"); },
        bossDefeated: () => self.bossDefeated(),
      };
    }
    particles(x, y, col, n) {
      for (let i = 0; i < n; i++) {
        const p = this.add.image(x, y, "dot").setTint(col).setDepth(35).setScale(0.6 + Math.random() * 0.8);
        this.tweens.add({ targets: p, x: x + (Math.random() - 0.5) * 60, y: y - Math.random() * 50, alpha: 0, duration: 420 + Math.random() * 300, onComplete: () => p.destroy() });
      }
    }
    banner(s, ms) { this.bannerText.setText(s).setAlpha(1); this.tweens.killTweensOf(this.bannerText); this.tweens.add({ targets: this.bannerText, alpha: 0, delay: ms, duration: 400 }); }
    toast(s) { this.toastText.setText(s).setAlpha(1); this.tweens.killTweensOf(this.toastText); this.tweens.add({ targets: this.toastText, alpha: 0, delay: 1400, duration: 400 }); }
    fireball(x, y, face) {
      const s = this.physics.add.image(x, y, "fireball").setDepth(25);
      s.body.setAllowGravity(false); s.setVelocityX(face * 340); s.setScale(1.1);
      this.fireballs.push({ s, life: 1200 });
    }
    enemyFireball(x, y, vx, vy) {
      const s = this.physics.add.image(x, y, "fireball").setDepth(25).setTint(0xff8fb8);
      s.body.setAllowGravity(true); s.setVelocity(vx, vy);
      this.enemyShots.push({ s, life: 3000 });
    }
    shock(x) {
      for (const dir of [-1, 1]) {
        const r = this.add.rectangle(x, KV.GROUND - 4, 14, 8, 0x8a5a2b).setDepth(14);
        this.shocks.push({ r, vx: dir * 190, life: 900 });
      }
    }
    gainPower(ab) {
      if (!ab) return;
      if (!this.prog.abilities.includes(ab)) this.prog.abilities.push(ab);
      this.prog.equipped = ab; this.inhaled++; this.prog.monsters = (this.prog.monsters || 0) + 1;
      KV.audio.sfx("abilityGain");
      this.banner("POWER COPIED: " + KV.content.abilities[ab].name.toUpperCase(), 150);
      this.particles(this.hero.x, this.hero.y - 20, 0xffd23f, 22);
      this.drawHearts();
      this.saveProgress();
    }
    saveProgress() {
      const p = this.prog;
      const ok = KV.save.write({ level: 1, abilities: p.abilities, equipped: p.equipped, bosses: p.bosses, completed: p.completed, monsters: p.monsters, potions: p.potions, maxHp: p.maxHp, swordLevel: p.swordLevel, opened: p.opened, broken: p.broken, talked: p.talked });
      if (ok) this.toast("PROGRESS SAVED");
    }
    bossDefeated() {
      if (!this.prog.bosses.includes("ashroot")) this.prog.bosses.push("ashroot");
      this.doorOpen = true; this.door.setVisible(true); this.doorGlow.setVisible(true);
      KV.audio.sfx("doorOpen");
      this.saveProgress();
      this.openStory(KV.story.bossEnd);
    }
    openStory(lines) {
      this.paused = "story";
      this.physics.pause();
      this.scene.pause();
      this.scene.launch("Story", { lines, overlay: "Level", data: {} });
      this.scene.get("Story").events.once("shutdown", () => { this.paused = null; this.physics.resume(); });
    }
    talk() {
      const first = !this.prog.talked.includes("maro");
      if (first) this.prog.talked.push("maro");
      const lines = first ? KV.story.mentorFirst : KV.story.mentorAgain;
      this.openStory(lines);
      if (first) { this.prog.potions = (this.prog.potions || 0) + 1; this.saveProgress(); this.drawHearts(); }
    }
    openChest(c) {
      c.open = true; c.img.setTint(0x777777);
      if (!this.prog.opened.includes(c.meta.id)) this.prog.opened.push(c.meta.id);
      const item = c.meta.item;
      if (item === "potion") { this.prog.potions = (this.prog.potions || 0) + 1; this.banner("FOUND A POTION", 130); }
      if (item === "sword") { this.prog.swordLevel = 2; this.banner("SWORD UPGRADED: STEEL", 150); }
      if (item === "heart") { this.prog.maxHp = (this.prog.maxHp || 5) + 1; this.hero.maxHp = this.prog.maxHp; this.hero.hp = this.hero.maxHp; this.banner("HEART CONTAINER: +1 MAX HP", 150); }
      KV.audio.sfx("abilityGain"); this.particles(c.img.x, c.img.y - 10, 0xffd23f, 18);
      this.drawHearts(); this.saveProgress();
    }
    breakCrack(r) {
      this.cracks.remove(r, true, true);
      this.crackRects = this.crackRects.filter(x => x !== r);
      if (!this.prog.broken.includes(r.crackId)) this.prog.broken.push(r.crackId);
      this.particles(r.x + r.width / 2, r.y + 20, 0xc8c0d8, 22);
      KV.audio.sfx("stoneSmash"); this.cameras.main.shake(160, 0.006); this.toast("THE CRACKED WALL CRUMBLES!");
      this.saveProgress();
    }
    usePotion() {
      const h = this.hero;
      if ((this.prog.potions || 0) <= 0) { KV.audio.sfx("cancel"); this.toast("NO POTIONS LEFT"); return; }
      if (h.hp >= h.maxHp) { KV.audio.sfx("cancel"); this.toast("ALREADY AT FULL HEALTH"); return; }
      this.prog.potions--; h.hp = Math.min(h.maxHp, h.hp + 3); KV.audio.sfx("confirm"); this.particles(h.x, h.y - 20, 0xff4f8b, 10);
      this.drawHearts(); this.saveProgress();
    }

    /* ---------- the update loop ---------- */
    update(time, delta) {
      const input = KV.input;
      if (this.paused) { this.updateMenuKeys(input); input.update(); return; }
      if (this.menuOpen) { this.updateMenuKeys(input); input.update(); return; }
      const dt = delta * this.fast;
      this.fastStep = dt;
      this.interacted = false;
      if (input.just("menu") || input.just("start")) { this.openMenu("pause"); input.update(); return; }
      if (input.just("select")) { this.openMenu("inv"); input.update(); return; }

      // talk to Maro or open a chest with A (this takes the press, so Aawshrit does not also jump)
      if (input.just("a")) {
        const h = this.hero;
        if (this.npc && Math.abs(this.npc.img.x - h.x) < 34 && Math.abs(this.npc.img.y - h.y) < 40) { this.interacted = true; this.talk(); }
        else for (const c of this.chests) if (!c.open && Math.abs(c.img.x - h.x) < 26 && Math.abs(c.img.y - h.y) < 30) { this.interacted = true; this.openChest(c); break; }
      }
      this.hero.update(dt, this.ctx);
      if (this.hero.dead > 0 || this.paused) { input.update(); return; }

      // pits
      if (this.hero.y > H + 60 && this.hero.dead <= 0) { this.hero.hp = 0; this.hero.dead = 1000; KV.audio.sfx("death"); }

      // boss arena
      if (!this.bossActive && this.boss.state === "rise" && this.hero.x >= this.bossArena.trigger) {
        // the fight starts once: this flag stops the trigger from running (and resetting the rise) every frame
        this.bossActive = true; this.bossStarted = true; this.bossIntro = true;
        this.boss.alive = false; this.boss.state = "rise"; this.boss.timer = 0; KV.audio.sfx("bossAppear");
        this.banner(this.L.boss.name, 220); this.boss.sprite.setVisible(true);
      }
      const cam = this.cameras.main;
      if (this.boss.state === "rise" && this.bossIntro) { cam.stopFollow(); cam.scrollX += (this.bossArena.trigger - 40 - cam.scrollX) * 0.04; }
      else if (this.boss.state !== "rise" && this.boss.state !== "dead" && this.boss.state !== "dying") { /* stay on the hero */ }
      if (this.bossIntro && this.boss.state !== "rise") { cam.startFollow(this.hero.sprite, true, 0.12, 0.12); this.bossIntro = false; }

      // enemies and boss
      for (const e of this.enemies) { e.update(dt, this.hero, this.ctx); }
      this.enemies = this.enemies.filter(e => e.alive || e.sprite.active);
      this._reachBoss = (this._reachBoss || 0) + 1;
      if (this.bossStarted) { this._bossCalls = (this._bossCalls || 0) + 1; this.boss.update(dt, this.hero, this.ctx); }
      this.checkHeroHits();
      this.updateSwordAndCracks();
      this.updateShots(dt);
      this.updateShocks(dt);
      this.updateDoor();
      this.updateHud();
      input.update();
    }
    checkHeroHits() {
      const h = this.hero;
      const hb = { x: h.x - 7, y: h.y - 30, w: 14, h: 30 };
      for (const e of this.enemies) {
        if (!e.alive || e.pulled) continue;
        const eb = e.sprite.getBounds();
        if (overlapBox(hb, eb)) h.takeHit(e.sprite.x, this.ctx);
      }
      if (this.boss.alive && this.boss.state !== "rise") {
        const bb = this.boss.box;
        if (overlapBox(hb, bb)) h.takeHit(this.boss.sprite.x, this.ctx);
      }
    }
    updateSwordAndCracks() {
      const h = this.hero;
      if (h.swing > 0) {
        const sw = { x: h.face > 0 ? h.x : h.x - 34, y: h.y - 46, w: 34, h: 40 };
        this.sword.clear();
        for (const e of this.enemies) {
          if (!e.alive || e.lastHitId === h.swingId) continue;
          if (overlapBox(sw, e.sprite.getBounds())) { e.lastHitId = h.swingId; e.hit(this.prog.swordLevel >= 2 ? 2 : 1, this.ctx); }
        }
        if (this.boss.alive && this.boss.lastHitId !== h.swingId && overlapBox(sw, this.boss.box)) { this.boss.lastHitId = h.swingId; this.boss.hitBy(this.prog.swordLevel >= 2 ? 2 : 1, this.ctx); }
        for (const r of this.crackRects.slice()) {
          if (overlapBox(sw, { x: r.x, y: r.y, w: r.width, h: r.height })) this.breakCrack(r);
        }
      }
      // the sword flash is drawn by the hero; the hit box above is invisible
    }
    updateShots(dt) {
      this.fireballs = this.fireballs.filter(f => {
        f.life -= dt; if (!f.s.active) return false;
        if (f.life <= 0) { f.s.destroy(); return false; }
        const fb = { x: f.s.x - 6, y: f.s.y - 6, w: 12, h: 12 };
        for (const e of this.enemies) if (e.alive && overlapBox(fb, e.sprite.getBounds())) { e.hit(2, this.ctx); f.s.destroy(); return false; }
        if (this.boss.alive && this.boss.state !== "rise" && overlapBox(fb, this.boss.box)) { this.boss.hitBy(2, this.ctx); f.s.destroy(); return false; }
        for (const r of this.crackRects) if (overlapBox(fb, { x: r.x, y: r.y, w: r.width, h: r.height })) { f.s.destroy(); return false; }
        return true;
      });
      this.enemyShots = this.enemyShots.filter(f => {
        f.life -= dt; if (!f.s.active || f.life <= 0) { if (f.s.active) f.s.destroy(); return false; }
        if (f.s.y > KV.GROUND + 20) { this.particles(f.s.x, f.s.y, 0xff6a3d, 6); f.s.destroy(); return false; }
        if (overlapBox({ x: f.s.x - 5, y: f.s.y - 5, w: 10, h: 10 }, { x: this.hero.x - 7, y: this.hero.y - 30, w: 14, h: 30 })) { this.hero.takeHit(f.s.x, this.ctx); f.s.destroy(); return false; }
        return true;
      });
    }
    updateShocks(dt) {
      this.shocks = this.shocks.filter(s => {
        s.life -= dt; s.r.x += s.vx * dt / 1000;
        if (s.life <= 0) { s.r.destroy(); return false; }
        const h = this.hero;
        if (h.body.blocked.down && overlapBox({ x: s.r.x, y: s.r.y, w: 14, h: 8 }, { x: h.x - 7, y: h.y - 30, w: 14, h: 30 })) { h.takeHit(s.r.x, this.ctx); }
        return true;
      });
    }
    updateDoor() {
      if (this.doorOpen && !this.doorUsed) {
        this.doorGlow.setAlpha(0.25 + Math.sin(this.time.now / 200) * 0.1);
        const d = this.L.door, h = this.hero;
        const near = overlapBox({ x: h.x - 7, y: h.y - 30, w: 14, h: 30 }, { x: d.x, y: d.y, w: d.w, h: d.h });
        this.promptText.setVisible(near);
        if (near) this.promptText.setPosition(W / 2 - 16, H - 42).setText("A: GO IN");
        if (near && (KV.input.just("a") || KV.input.just("b"))) this.finishLevel();
      }
    }
    finishLevel() {
      this.doorUsed = true;
      this.prog.completed = Array.from(new Set((this.prog.completed || []).concat([1])));
      this.saveProgress();
      KV.audio.sfx("levelComplete");
      const secrets = KV.level1.chests.filter(c => c.secret && this.prog.opened.includes(c.id)).length + KV.level1.cracks.filter(c => this.prog.broken.includes(c.id)).length;
      const total = KV.level1.chests.filter(c => c.secret).length + KV.level1.cracks.length;
      KV.go(this, "Complete", { prog: this.prog, inhaled: this.inhaled, secrets, secretsTotal: total });
    }
    updateHud() {
      const h = this.hero;
      this.drawHearts();
      this.hudPromptPos();
      const b = this.boss;
      this.bossBar.clear();
      if (this.bossActive && b.state !== "rise" || (b.state === "dying")) {
        const x = W / 2 - 90, y = H - 36, w = 180;
        this.bossBar.fillStyle(0x0b0712, 1).fillRect(x - 2, y - 2, w + 4, 12);
        this.bossBar.fillStyle(0x3a2a3a, 1).fillRect(x, y, w, 8);
        this.bossBar.fillStyle(0xff4f8b, 1).fillRect(x, y, Math.max(0, w * b.hp / b.maxHp), 8);
        this.bossName.setText(this.L.boss.name);
      } else this.bossName.setText("");
      // attack sword swoosh drawn by the hero, so nothing else to draw here
      void h;
    }
    hudPromptPos() {
      const cand = [];
      if (this.npc) cand.push([this.npc.img.x, this.npc.img.y - 52]);
      for (const c of this.chests) if (!c.open) cand.push([c.img.x, c.img.y - 30]);
      const h = this.hero;
      let shown = false;
      for (const [x, y] of cand) if (Math.abs(x - h.x) < 34 && Math.abs(y + 22 - h.y) < 52 && !shown) { this.promptText.setVisible(true).setPosition(x - this.cameras.main.scrollX - 6, y - this.cameras.main.scrollY - 12).setText("A"); shown = true; }
      if (!shown && !(this.doorOpen && !this.doorUsed)) this.promptText.setVisible(false);
    }

    /* ---------- menus: pause (START or the triple-line button) and inventory (SELECT) ---------- */
    openMenu(kind) {
      this.menuOpen = kind; this.sel = 0;
      this.menuLayer.removeAll(true);
      this.menuLayer.setVisible(true);
      this.physics.pause();
      const g = this.add.graphics().setScrollFactor(0);
      g.fillStyle(0x0b0712, 0.72).fillRect(0, 0, W, H);
      g.fillStyle(0x0b0712, 1).fillRect(90, 24, 300, 222);
      g.fillStyle(0x2a1838, 1).fillRect(94, 28, 292, 214);
      g.lineStyle(2, 0xf2d7ff, 1).strokeRect(95, 29, 290, 212);
      this.menuLayer.add(g);
      this.menuTitle = this.add.text(W / 2, 40, kind === "pause" ? "PAUSED" : "INVENTORY", { fontFamily: FONT, fontSize: "12px", color: "#ffd23f" }).setOrigin(0.5, 0).setScrollFactor(0);
      this.menuLayer.add(this.menuTitle);
      this.menuRows = [];
      this.menuCursor = this.add.text(104, 0, ">", { fontFamily: FONT, fontSize: "9px", color: "#ffd23f" }).setScrollFactor(0);
      this.menuLayer.add(this.menuCursor);
      this.menuHelp = this.add.text(W / 2, 224, "", { fontFamily: FONT, fontSize: "6px", color: "#b9a8d8" }).setOrigin(0.5, 0).setScrollFactor(0);
      this.menuLayer.add(this.menuHelp);
      this.rebuildMenu();
    }
    rebuildMenu() {
      this.menuRows.forEach(r => r.destroy()); this.menuRows = [];
      let items = [];
      if (this.menuOpen === "pause") {
        items = ["RESUME", "SAVE GAME", "FAST FORWARD " + (this.fast > 1 ? "ON" : "OFF"), "MUSIC " + (KV.audio.settings.music ? "ON" : "OFF"), "SOUND " + (KV.audio.settings.sfx ? "ON" : "OFF"), "TITLE SCREEN"];
        this.menuHelp.setText("A CHOOSE   B CLOSE");
      } else {
        items = ["POTION x" + (this.prog.potions || 0), this.prog.abilities.includes("FIRE") ? "FIREBALL" + (this.prog.equipped === "FIRE" ? " (EQUIPPED)" : "") : "? ? ?", "STEEL SWORD " + (this.prog.swordLevel >= 2 ? "OWNED" : "NOT FOUND"), "HEALTH " + this.hero.hp + "/" + this.hero.maxHp + "   BOSSES " + (this.prog.bosses || []).length + "/1"];
        this.menuHelp.setText("A USE / EQUIP   B CLOSE");
      }
      items.forEach((s, i) => { const t = this.add.text(120, 64 + i * 22, s, { fontFamily: FONT, fontSize: "8px", color: "#fff6fb" }).setScrollFactor(0); this.menuLayer.add(t); this.menuRows.push(t); });
      this.menuItemsCount = items.length;
      this.menuCursor.setY(64 + Math.min(this.sel, items.length - 1) * 22);
    }
    closeMenu() {
      this.menuOpen = null; this.menuLayer.removeAll(true); this.menuLayer.setVisible(false); this.physics.resume();
    }
    updateMenuKeys(input) {
      if (!this.menuOpen) return;
      if (input.just("down")) { this.sel = (this.sel + 1) % this.menuItemsCount; KV.audio.sfx("select"); }
      if (input.just("up")) { this.sel = (this.sel + this.menuItemsCount - 1) % this.menuItemsCount; KV.audio.sfx("select"); }
      this.menuCursor.setY(64 + this.sel * 22);
      if (this.menuOpen === "inv") {
        if (input.just("b") || input.just("select")) { this.closeMenu(); return; }
        if (input.just("a")) {
          if (this.sel === 0) this.usePotion();
          if (this.sel === 1 && this.prog.abilities.includes("FIRE")) { this.prog.equipped = "FIRE"; KV.audio.sfx("confirm"); this.toast("FIREBALL EQUIPPED"); this.saveProgress(); }
        }
        this.rebuildMenu();
        return;
      }
      if (input.just("b") || input.just("start") || input.just("menu")) { this.closeMenu(); return; }
      if (input.just("a")) {
        if (this.sel === 0) this.closeMenu();
        if (this.sel === 1) { this.saveProgress(); }
        if (this.sel === 2) { this.fast = this.fast > 1 ? 1 : 2; this.physics.world.timeScale = this.fast; }
        if (this.sel === 3) { KV.audio.setSetting("music", !KV.audio.settings.music); }
        if (this.sel === 4) { KV.audio.setSetting("sfx", !KV.audio.settings.sfx); }
        if (this.sel === 5) { this.closeMenu(); KV.go(this, "Title"); return; }
        this.rebuildMenu();
      }
    }
  }
  KV.scenes.Level = Level;
})();
