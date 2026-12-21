/* KINGDOM v2 — Aawshrit. Grounded hero: runs, jumps (no flying), swings the sword, fires a power,
   inhales a monster next to him and copies its power, takes damage and respawns.
   ANIMATION STATES are declared here. Frames come from the manifest. Until the generated sheet exists,
   the states use the two original low-resolution frames (idle and run1); the rest are marked placeholders. */
(function () {
  const KV = window.KV;
  const SCALE = 42 / 600;         // displayed height about 42 px from a 600 px source
  const RUN = 210, JUMP = 400, COYOTE = 90, BUFFER = 90;   // px/s, px/s, ms

  KV.ANIM_STATES = ["idle", "run", "jump", "fall", "attack", "hurt", "inhale", "eat", "dead"];

  class Hero {
    constructor(scene, x, y, prog) {
      this.scene = scene;
      this.prog = prog;
      this.maxHp = prog.maxHp || 5; this.hp = this.maxHp;
      this.face = 1; this.state = "idle"; this.animT = 0;
      this.inv = 0; this.cool = 0; this.swing = 0; this.swingId = 0;
      this.coyote = 0; this.buffer = 0; this.dead = 0; this.target = null; this.eatT = 0; this.gainT = 0;
      // the animated sheet when it is loaded, otherwise the original frame
      this.sheet = scene.textures.exists("aawshrit_sheet");
      this.sprite = this.sheet
        ? scene.physics.add.sprite(x, y, "aawshrit_sheet", 0).setOrigin(0.5, 1).setScale(0.68).setDepth(20)
        : scene.physics.add.sprite(x, y, "hero_idle").setOrigin(0.5, 1).setScale(SCALE).setDepth(20);
      // body box in frame pixels (96 px frames): the figure stands on the bottom edge of the frame
      if (this.sheet) this.sprite.body.setSize(26, 56).setOffset(35, 37);
      else this.sprite.body.setSize(150, 430).setOffset(125, 170);
      this.sprite.body.setMaxVelocityY(900);
      this.sprite.setCollideWorldBounds(false);
      // the sword arc: the separate trail image, shown only while swinging
      this.arcImg = scene.textures.exists("sword_arc")
        ? scene.add.image(x, y, "sword_arc").setDepth(22).setScale(0.5).setVisible(false)
        : null;
    }
    get x() { return this.sprite.x; }
    get y() { return this.sprite.y; }
    get body() { return this.sprite.body; }
    get onFloor() { return this.body.blocked.down || this.body.touching.down; }
    get fireReady() { return this.prog.equipped === "FIRE"; }

    // a monster is in front of Aawshrit and close enough to inhale
    frontMonster(list) {
      let best = null, bd = 1e9;
      for (const m of list) {
        if (!m.alive || !m.def.ability) continue;
        const dx = (m.sprite.x - this.x) * this.face, dy = Math.abs(m.sprite.y - 14 - (this.y - 16));
        if (dx > -6 && dx < 92 && dy < 46 && dx < bd) { bd = dx; best = m; }
      }
      return best;
    }

    update(dt, ctx) {
      const input = KV.input;
      if (this.dead > 0) { this.dead -= dt; if (this.dead <= 0) ctx.respawn(); return; }
      if (this.inv > 0) this.inv -= dt;
      if (this.cool > 0) this.cool -= dt;
      if (this.swing > 0) this.swing -= dt;
      if (this.gainT > 0) this.gainT -= dt;

      const inhaling = this.state === "inhale" || this.state === "eat" || this.gainT > 0;
      const hurt = this.state === "hurt";

      // move
      let vx = 0;
      if (!inhaling && !hurt) {
        if (input.down("left")) { vx = -RUN; this.face = -1; }
        else if (input.down("right")) { vx = RUN; this.face = 1; }
      }
      this.body.setVelocityX(vx);
      this.sprite.setFlipX(this.face < 0);

      // jump: a short window after leaving a ledge, and a short memory of the press
      const floor = this.onFloor;
      if (floor) this.coyote = COYOTE; else this.coyote -= dt;
      if (input.just("a") && !inhaling && !ctx.consumedA) this.buffer = BUFFER; else this.buffer -= dt;
      if (this.buffer > 0 && this.coyote > 0 && !inhaling) {
        this.body.setVelocityY(-JUMP); this.buffer = 0; this.coyote = 0;
        ctx.sfx("jump");
      }
      // release A early to make a shorter hop
      if (!input.down("a") && this.body.velocity.y < -120) this.body.setVelocityY(this.body.velocity.y * 0.92);

      // B: inhale a monster in front, use the power, or swing the sword
      if (input.just("b") && this.state !== "inhale" && this.state !== "eat") {
        const m = this.frontMonster(ctx.enemies());
        if (m) { this.state = "inhale"; this.target = m; m.pulled = true; ctx.sfx("inhale"); }
        else if (this.fireReady && this.cool <= 0) {
          ctx.fireball(this.x + this.face * 18, this.y - 20, this.face);
          this.cool = 320; this.swing = 0; ctx.sfx("fireShot");
        } else if (this.swing <= 0) {
          this.swing = 200; this.swingId++; ctx.sfx("swordSwing");
        }
      }
      if (this.state === "inhale") {
        if (!input.down("b") || !this.target || !this.target.alive) {
          if (this.target) this.target.pulled = false;
          this.target = null; this.state = "idle";
        } else {
          const m = this.target, tx = this.x + this.face * 14, ty = this.y - 18;
          const dx = tx - m.sprite.x, dy = ty - m.sprite.y, d = Math.hypot(dx, dy) || 1;
          const pull = 180 * dt / 1000;
          m.sprite.x += dx / d * Math.min(pull, d); m.sprite.y += dy / d * Math.min(pull, d);
          m.sprite.body.reset(m.sprite.x, m.sprite.y);
          if (d < 14) { this.state = "eat"; this.eatT = 380; m.kill(true); ctx.sfx("chomp"); }
        }
      } else if (this.state === "eat") {
        this.eatT -= dt;
        if (this.eatT <= 0) { this.state = "idle"; ctx.gainPower(this.target && this.target.def.ability); this.target = null; this.gainT = 900; }
      }

      // hurt window and the flashing that goes with it
      if (this.state === "hurt") { this.animT += dt; if (this.animT > 260) { this.state = "idle"; this.animT = 0; } }

      // animation state (placeholder frames until the sheet is generated)
      let next = "idle";
      if (this.dead > 0) next = "dead";
      else if (this.state === "hurt") next = "hurt";
      else if (this.state === "inhale") next = "inhale";
      else if (this.state === "eat") next = "eat";
      else if (this.swing > 0) next = "attack";
      else if (!floor) next = this.body.velocity.y < 0 ? "jump" : "fall";
      else if (vx !== 0) next = "run";
      this.setState(next, dt);

      // the sword arc, placed in front of the hero and faded as the swing ends
      if (this.arcImg) {
        if (this.swing > 0) {
          this.arcImg.setVisible(true).setFlipX(this.face < 0).setPosition(this.x + this.face * 20, this.y - 30).setAlpha(Math.min(1, this.swing / 120));
        } else this.arcImg.setVisible(false);
      }
      if (this.inv > 0) this.sprite.setAlpha(Math.floor(this.inv / 60) % 2 ? 0.35 : 1); else this.sprite.setAlpha(1);
    }

    setState(next, dt) {
      if (next !== this.state && !(this.state === "hurt" && next !== "dead")) {
        this.state = this.state === "inhale" || this.state === "eat" ? this.state : next;
      }
      this.animT += dt;
      if (this.sheet) {
        // play the matching animation on the sprite sheet
        const anim = { run: "hero_run", jump: "hero_jump", fall: "hero_jump", attack: "hero_attack", hurt: "hero_hurt", dead: "hero_dead" }[next] || "hero_idle";
        if (this.sprite.anims.currentAnim?.key !== anim) this.sprite.play(anim, true);
        return;
      }
      const key = (next === "run") ? (Math.floor(this.animT / 120) % 2 ? "hero_run1" : "hero_idle")
        : (next === "jump" || next === "fall" || next === "hurt" || next === "inhale" || next === "eat") ? "hero_run1"
        : "hero_idle";
      if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    }

    takeHit(fromX, ctx) {
      if (this.inv > 0 || this.dead > 0) return;
      this.hp--; this.inv = 1100; this.state = "hurt"; this.animT = 0;
      this.body.setVelocity(fromX > this.x ? -160 : 160, -260);
      // red damage flash on the sprite, and a screen flash through the scene
      this.sprite.setTint(0xff3355);
      this.scene.time.delayedCall(180, () => { if (this.sprite.active) this.sprite.clearTint(); });
      if (ctx.hurtFlash) ctx.hurtFlash();
      if (this.target) { this.target.pulled = false; this.target = null; }
      ctx.sfx("hurt"); ctx.shake(5);
      if (this.hp <= 0) { this.dead = 1000; ctx.sfx("death"); }
    }
  }
  KV.Hero = Hero;
})();
