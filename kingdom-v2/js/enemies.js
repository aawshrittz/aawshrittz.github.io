/* KINGDOM v2 — monsters and the Ashroot Guardian.
   Movement and attack behaviour per type: walk (patrols), hop (jumps toward you), fly (swoops).
   Sprites are PLACEHOLDERS until the monster artwork is generated; behaviour does not depend on the art. */
(function () {
  const KV = window.KV;
  const GROUND = () => KV.GROUND;

  class Enemy {
    constructor(scene, type, def, x, y) {
      this.scene = scene; this.type = type; this.def = def;
      this.alive = true; this.hp = def.hp; this.pulled = false; this.hurtT = 0; this.cool = 800 + Math.random() * 900; this.t = 0;
      this.home = x; this.homeY = y; this.dir = Math.random() < 0.5 ? -1 : 1; this.dive = 0; this.range = 70 + Math.random() * 40;
      this.sprite = scene.physics.add.sprite(x, y, def.sprite).setOrigin(0.5, 1).setDepth(12);
      this.sprite.setData("enemy", this);
      if (def.ai === "fly") { this.sprite.body.setAllowGravity(false); this.sprite.setY(y - 36); this.homeY = y - 36; }
    }
    get pos() { return { x: this.sprite.x, y: this.sprite.y - 10 }; }
    update(dt, hero) {
      if (!this.alive) return;
      this.t += dt; if (this.hurtT > 0) this.hurtT -= dt;
      if (this.pulled) return;
      const dist = Math.abs(this.sprite.x - hero.x);
      const b = this.sprite.body, sp = this.def.speed;
      if (this.def.ai === "walk") {
        if (Math.abs(this.sprite.x - this.home) > this.range) this.dir = -Math.sign(this.sprite.x - this.home);
        if (b.blocked.left) this.dir = 1; if (b.blocked.right) this.dir = -1;
        b.setVelocityX(this.dir * sp);
        this.sprite.setFlipX(this.dir < 0);
      } else if (this.def.ai === "hop") {
        this.cool -= dt;
        if (b.blocked.down && this.cool <= 0 && dist < 260) {
          b.setVelocityY(-330); b.setVelocityX((hero.x < this.sprite.x ? -1 : 1) * sp * 2.2);
          this.cool = 1200 + Math.random() * 400; KV.audio.sfx(this.def.sound);
        } else if (b.blocked.down) b.setVelocityX(b.velocity.x * 0.85);
        this.sprite.setFlipX(hero.x < this.sprite.x);
      } else if (this.def.ai === "fly") {
        if (this.dive > 0) {
          this.dive -= dt; if (this.dive <= 0) { this.homeY = this.sprite.y < this.homeY ? this.homeY : this.homeY; }
          b.setVelocity(this.diveVx || 0, this.diveVy || 0);
          if (this.sprite.y > GROUND() - 20) this.dive = 0;
        } else {
          b.setVelocityX(this.dir * sp * 60);
          if (Math.abs(this.sprite.x - this.home) > this.range) this.dir = -this.dir;
          this.sprite.y = this.homeY + Math.sin((this.t + this.home) / 260) * 9;
          this.cool -= dt;
          if (dist < 200 && this.cool <= 0) {
            this.dive = 800; const dx = hero.x - this.sprite.x, dy = (hero.y - 14) - this.sprite.y, d = Math.hypot(dx, dy) || 1;
            this.diveVx = dx / d * 170; this.diveVy = dy / d * 170; this.cool = 2200; KV.audio.sfx(this.def.sound);
          }
        }
        this.sprite.setFlipX(hero.x < this.sprite.x);
      }
      if (this.hurtT > 0) this.sprite.setTint(0xffffff); else this.sprite.clearTint();
    }
    hit(dmg, ctx) {
      if (!this.alive) return false;
      this.hp -= dmg; this.hurtT = 240;
      this.sprite.setTintFill(0xffffff);
      this.scene.time.delayedCall(90, () => { if (this.sprite.active) this.sprite.clearTint(); });
      ctx.particles(this.sprite.x, this.sprite.y - 12, this.def.ability === "FIRE" ? 0xff6a3d : 0xffd23f, 8);
      KV.audio.sfx(this.def.sound);
      if (this.hp <= 0) { this.kill(false); return true; }
      return false;
    }
    kill(eaten) {
      if (!this.alive) return;
      this.alive = false; this.pulled = false;
      if (!eaten) KV.audio.sfx(this.def.death);
      this.scene.tweens.add({ targets: this.sprite, alpha: 0, scaleX: this.sprite.scaleX * 1.3, scaleY: this.sprite.scaleY * 0.2, duration: 260, onComplete: () => this.sprite.destroy() });
    }
  }

  // The Ashroot Guardian: rises from the ground, then uses stomp, spit and roots in turn.
  class Boss {
    constructor(scene, def, x, groundY) {
      this.scene = scene; this.def = def; this.hp = def.hp; this.maxHp = def.hp;
      this.state = "rise"; this.timer = 0; this.pi = 0; this.pattern = null; this.roots = []; this.hurtT = 0; this.alive = false;
      this.groundY = groundY;
      this.sprite = scene.physics.add.sprite(x, groundY + 72, "guardian").setOrigin(0.5, 1).setDepth(13);
      this.sprite.body.setAllowGravity(false).setImmovable(true);
      this.sprite.setVisible(false);   // hidden until the arena is reached
      this.rootsG = scene.add.graphics().setDepth(11);
      this.telegraphG = scene.add.graphics().setDepth(11);
    }
    get box() { return { x: this.sprite.x - 30, y: this.sprite.y - 70, w: 60, h: 70 }; }
    update(dt, hero, ctx) {
      if (this.hurtT > 0) this.hurtT -= dt;
      this.sprite.setTint(this.hurtT > 0 && Math.floor(this.hurtT / 60) % 2 ? 0xff8a8a : 0xffffff);
      const speed = this.hp <= this.maxHp / 2 ? 0.75 : 1;
      this.timer += dt;
      if (this.state === "rise") {
        const k = Math.min(1, this.timer / 2400);
        this.sprite.y = this.groundY + 72 - 72 * k;
        if (this.timer >= 2600) { this.state = "idle"; this.timer = 0; this.alive = true; this.sprite.y = this.groundY; ctx.bossReady(); }
        return;
      }
      if (this.state === "dying") {
        if (Math.floor(this.timer / 120) !== Math.floor((this.timer - dt) / 120)) ctx.particles(this.sprite.x + (Math.random() - 0.5) * 40, this.groundY - Math.random() * 60, 0xffd23f, 10);
        if (this.timer > 2200) { this.state = "dead"; ctx.bossDefeated(); }
        return;
      }
      if (this.state === "idle" && this.timer > 1200 * speed) { this.state = "tele"; this.timer = 0; this.pattern = this.def.patterns[this.pi % this.def.patterns.length]; KV.audio.sfx("boom"); }
      else if (this.state === "tele") {
        this.telegraphG.clear(); this.telegraphG.fillStyle(0xff4f8b, 0.25 + 0.2 * Math.sin(this.timer / 60));
        this.telegraphG.fillRect(this.sprite.x - 34, this.groundY - 70, 68, 70);
        if (this.timer > 700 * speed) { this.state = "act"; this.timer = 0; this.start(hero, ctx); }
      } else if (this.state === "act") {
        if (this.pattern === "stomp") {
          if (this.sprite.body.blocked.down && this.timer > 150) { this.state = "recover"; this.timer = 0; ctx.shake(9); KV.audio.sfx("stoneSmash"); ctx.shock(this.sprite.x); }
        } else if (this.timer > 320) { this.state = "recover"; this.timer = 0; }
        if (this.pattern === "roots") this.updateRoots(dt, hero, ctx);
      } else if (this.state === "recover" && this.timer > 800 * speed) {
        this.state = "idle"; this.timer = 0; this.pi++; this.roots = []; this.rootsG.clear();
      }
    }
    start(hero, ctx) {
      if (this.pattern === "stomp") {
        this.sprite.body.setAllowGravity(true).setImmovable(false);
        this.sprite.body.setVelocity((hero.x < this.sprite.x ? -1 : 1) * 80, -420);
        this.sprite.body.setVelocityY(-420);
        this.jumpSafety = this.scene.time.delayedCall(2000, () => { this.sprite.body.setAllowGravity(false).setImmovable(true); this.sprite.y = this.groundY; });
      } else if (this.pattern === "spit") {
        for (const v of [-1, 0, 1]) ctx.enemyFireball(this.sprite.x, this.groundY - 56, (hero.x < this.sprite.x ? -1 : 1) * (150 + Math.abs(v) * 30), -90 + v * 60);
        KV.audio.sfx("fireBurst");
      } else if (this.pattern === "roots") {
        this.roots = [hero.x - 26, hero.x + 4, hero.x + 34].map(x => ({ x, h: 0, t: 0 }));
        KV.audio.sfx("stoneSmash");
      }
    }
    updateRoots(dt, hero, ctx) {
      this.rootsG.clear();
      for (const r of this.roots) {
        r.t += dt; r.h = Math.min(44, r.t * 0.12); if (r.t > 1300) r.h = Math.max(0, 44 - (r.t - 1300) * 0.12);
        this.rootsG.fillStyle(0x6b4a2a, 1); this.rootsG.fillRect(r.x - 6, this.groundY - r.h, 12, r.h);
        if (r.h > 16 && hero.body.blocked.down && Math.abs(hero.x - r.x) < 14) ctx.hurtHero(r.x);
      }
    }
    hitBy(dmg, ctx) {
      if (!this.alive || this.state === "rise" || this.state === "dying" || this.state === "dead") return;
      this.hp -= dmg; this.hurtT = 260; KV.audio.sfx("bossHit"); ctx.shake(4);
      ctx.particles(this.sprite.x, this.groundY - 30, 0xffd23f, 12);
      if (this.hp <= 0) { this.state = "dying"; this.timer = 0; this.alive = false; this.telegraphG.clear(); this.rootsG.clear(); KV.audio.sfx("bossDefeat"); }
    }
  }
  KV.Enemy = Enemy;
  KV.Boss = Boss;
})();
