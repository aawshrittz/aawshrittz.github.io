/* KINGDOM v2 — Level 1 monsters and the boss. Every type has its own movement, attack pattern, animation,
   health and damage. Frames come from the Sheet A monster sheet (art/monsters/sheetA_monsters.png).
   Types: slime (hops), goblin (patrol and lunge), skeleton (patrol and strike), wolf (chases and bites),
   bat (swoops), dark_monster (casts dark bolts and keeps its distance), stone_golem (slow stomp with a
   ground shock), elite_knight (guard and heavy slash). The boss is the dark knight. */
(function () {
  const KV = window.KV;
  const SHEET = "monsters";
  const GROUND = () => KV.GROUND;

  // per type: the frame animation, the AI, the stats and the sound
  KV.MONSTER_TYPES = {
    slime:         { anim: "slime_idle",  ai: "hop",    hp: 1, speed: 60,  scale: 0.5, ability: "FIRE", sound: "emberSlimeBloop", death: "monsterDeath" },
    goblin:        { anim: "goblin_walk", ai: "lunge",  hp: 2, speed: 55,  scale: 0.52, ability: null,  sound: "mosslingGrunt",   death: "monsterDeath" },
    skeleton:      { anim: "skel_walk",   ai: "strike", hp: 2, speed: 50,  scale: 0.56, ability: null,  sound: "swordSwing",      death: "monsterDeath" },
    wolf:          { anim: "wolf_run",    ai: "chase",  hp: 2, speed: 40,  scale: 0.56, ability: null,  sound: "mosslingGrunt",   death: "monsterDeath" },
    bat:           { anim: "bat_fly",     ai: "swoop",  hp: 1, speed: 50,  scale: 0.5,  ability: "FIRE", sound: "emberBatFlap",    death: "monsterDeath" },
    dark_monster:  { anim: "dark_idle",   ai: "caster", hp: 3, speed: 30,  scale: 0.6,  ability: null,  sound: "iceShot",         death: "monsterDeath" },
    stone_golem:   { anim: "golem_idle",  ai: "pound",  hp: 5, speed: 26,  scale: 0.66, ability: null,  sound: "stoneSmash",      death: "monsterDeath" },
    elite_knight:  { anim: "knight_walk", ai: "guard",  hp: 4, speed: 42,  scale: 0.6,  ability: null,  sound: "swordSwing",      death: "monsterDeath" },
  };

  class Enemy {
    constructor(scene, type, x, y) {
      this.scene = scene; this.type = type; this.def = KV.MONSTER_TYPES[type];
      this.alive = true; this.hp = this.def.hp; this.pulled = false; this.hurtT = 0; this.t = 0;
      this.cool = 900 + Math.random() * 800; this.home = x; this.homeY = y; this.dir = Math.random() < 0.5 ? -1 : 1;
      this.range = 70 + Math.random() * 40; this.dive = 0; this.state = "patrol"; this.stateT = 0;
      this.sprite = scene.physics.add.sprite(x, y, SHEET, 0).setOrigin(0.5, 1).setScale(this.def.scale).setDepth(12);
      const body = this.sprite.body;
      body.setSize(34, 46).setOffset(31, 42);
      if (this.def.ai === "swoop") { body.setAllowGravity(false); this.sprite.y = y - 36; this.homeY = y - 36; }
      this.sprite.play(this.def.anim);
      this.sprite.setData("enemy", this);
    }
    update(dt, hero, ctx) {
      if (!this.alive) return;
      this.t += dt; this.stateT += dt;
      if (this.hurtT > 0) this.hurtT -= dt;
      if (this.pulled) return;
      const b = this.sprite.body, sp = this.def.speed, dist = Math.abs(this.sprite.x - hero.x), toHero = hero.x < this.sprite.x ? -1 : 1;
      this.sprite.setFlipX(toHero < 0);
      if (this.cool > 0) this.cool -= dt;
      switch (this.def.ai) {
        case "hop":  // jumps toward the hero every so often
          if (b.blocked.down && this.cool <= 0 && dist < 260) { b.setVelocity(toHero * sp * 2.2, -330); this.cool = 1200; KV.audio.sfx(this.def.sound); }
          else if (b.blocked.down) b.setVelocityX(b.velocity.x * 0.85);
          break;
        case "lunge": // patrols; when the hero is close, runs at him and bites
          if (dist < 150 && this.cool <= 0) { this.state = "lunge"; this.stateT = 0; this.cool = 1800; KV.audio.sfx(this.def.sound); }
          if (this.state === "lunge") { b.setVelocityX(toHero * sp * 2.4); if (this.stateT > 450) this.state = "patrol"; }
          else this.patrol(b, sp);
          break;
        case "strike": // patrols; close to the hero, a quick forward strike
          if (dist < 70 && this.cool <= 0) { this.state = "strike"; this.stateT = 0; this.cool = 1500; KV.audio.sfx(this.def.sound); }
          if (this.state === "strike") { b.setVelocityX(toHero * 130); if (this.stateT > 220) { this.state = "patrol"; b.setVelocityX(0); } }
          else this.patrol(b, sp);
          break;
        case "chase": // rests at home; when the hero comes near, sprints and bites
          if (this.state === "patrol" && dist < 200) this.state = "chase";
          if (this.state === "chase") {
            b.setVelocityX(toHero * sp * 4.2);
            if (dist > 260 || this.stateT > 2600) { this.state = "patrol"; this.stateT = 0; }
          } else { b.setVelocityX(Math.sign(this.home - this.sprite.x) * 20); }
          break;
        case "swoop": // flies a sine path; dives at the hero, then climbs back
          if (this.dive > 0) {
            this.dive -= dt; b.setVelocity(this.diveVx, this.diveVy);
            if (this.sprite.y > GROUND() - 24 || this.dive <= 0) { this.dive = 0; b.setVelocity(0, -120); }
          } else {
            b.setVelocityX(this.dir * sp * 1.2);
            if (Math.abs(this.sprite.x - this.home) > this.range) this.dir = -this.dir;
            this.sprite.y += (this.homeY + Math.sin((this.t + this.home) / 260) * 9 - this.sprite.y) * 0.1;
            if (dist < 200 && this.cool <= 0) {
              this.dive = 800; const dx = hero.x - this.sprite.x, dy = (hero.y - 14) - this.sprite.y, d = Math.hypot(dx, dy) || 1;
              this.diveVx = dx / d * 180; this.diveVy = dy / d * 180; this.cool = 2400; KV.audio.sfx(this.def.sound);
            }
          }
          break;
        case "caster": // keeps its distance and throws a dark bolt every couple of seconds
          if (dist < 90) b.setVelocityX(-toHero * sp * 1.5); else b.setVelocityX(0);
          if (this.cool <= 0 && dist < 320) { this.cool = 2200; ctx.enemyFireball(this.sprite.x, this.sprite.y - 30, toHero * 150, -40); KV.audio.sfx(this.def.sound); }
          break;
        case "pound": // slow walker; every few seconds it leaps and slams the ground
          if (this.state === "patrol") {
            this.patrol(b, sp);
            if (this.cool <= 0 && dist < 200 && b.blocked.down) { this.state = "pound"; this.stateT = 0; this.cool = 3200; b.setVelocityY(-380); b.setVelocityX(toHero * 60); }
          } else if (this.state === "pound" && b.blocked.down && this.stateT > 150) {
            this.state = "patrol"; ctx.shock(this.sprite.x, 1); ctx.shake(7); KV.audio.sfx("stoneSmash");
          }
          break;
        case "guard": // patrols; raises its guard, then cuts hard when the hero is in reach
          if (dist < 60 && this.cool <= 0) { this.state = "slash"; this.stateT = 0; this.cool = 1600; KV.audio.sfx(this.def.sound); }
          if (this.state === "slash") { b.setVelocityX(0); if (this.stateT > 300) this.state = "patrol"; }
          else this.patrol(b, sp);
          break;
      }
      // the sprite plays its own loop; the body and feet stay on the ground
      if (this.hurtT > 0) this.sprite.setTint(0xffffff); else this.sprite.clearTint();
      if (this.hurtT > 0 && this.sprite.anims) this.sprite.setAlpha(Math.floor(this.hurtT / 60) % 2 ? 0.6 : 1); else this.sprite.setAlpha(1);
    }
    patrol(b, sp) {
      if (Math.abs(this.sprite.x - this.home) > this.range) this.dir = -Math.sign(this.sprite.x - this.home);
      if (b.blocked.left) this.dir = 1; if (b.blocked.right) this.dir = -1;
      b.setVelocityX(this.dir * sp);
    }
    hit(dmg, ctx) {
      if (!this.alive) return false;
      this.hp -= dmg; this.hurtT = 240;
      this.sprite.setTintFill(0xffffff);
      this.scene.time.delayedCall(90, () => { if (this.sprite.active) this.sprite.clearTint(); });
      // knockback away from the blow
      this.sprite.body.setVelocityX((this.sprite.x < ctx.heroX() ? -1 : 1) * -90);
      ctx.particles(this.sprite.x, this.sprite.y - 14, 0xffd23f, 8);
      KV.audio.sfx(this.def.sound);
      if (this.hp <= 0) { this.kill(false); return true; }
      return false;
    }
    kill(eaten) {
      if (!this.alive) return;
      this.alive = false; this.pulled = false;
      if (!eaten) KV.audio.sfx(this.def.death);
      this.scene.tweens.add({ targets: this.sprite, alpha: 0, y: this.sprite.y - 8, scaleX: this.sprite.scaleX * 1.2, scaleY: this.sprite.scaleY * 0.3, duration: 320, onComplete: () => this.sprite.destroy() });
    }
  }

  /* ---------- the boss: the dark knight from Sheet A ---------- */
  // states: rise, idle, tele, act, recover, dying, dead. Patterns: stomp (jump and ground shock),
  // volley (five dark bolts in a fan), dive (flies up and dives at the hero).
  class Boss {
    constructor(scene, def, x, groundY) {
      this.scene = scene; this.def = def; this.hp = def.hp; this.maxHp = def.hp;
      this.state = "rise"; this.timer = 0; this.pi = 0; this.pattern = null; this.hurtT = 0; this.alive = false; this.groundY = groundY;
      this.sprite = scene.physics.add.sprite(x, groundY + 80, SHEET, 17).setOrigin(0.5, 1).setScale(0.92).setDepth(13);
      this.sprite.body.setSize(60, 80).setOffset(36, 10).setAllowGravity(false).setImmovable(true);
      this.sprite.setVisible(false);
      this.telegraphG = scene.add.graphics().setDepth(11);
      this.glow = scene.add.circle(x, groundY - 40, 46, 0xff3355, 0.18).setDepth(12).setVisible(false);
    }
    get box() { return { x: this.sprite.x - 26, y: this.sprite.y - 74, w: 52, h: 74 }; }
    update(dt, hero, ctx) {
      if (this.hurtT > 0) this.hurtT -= dt;
      this.sprite.setTint(this.hurtT > 0 && Math.floor(this.hurtT / 60) % 2 ? 0xff8a8a : 0xffffff);
      this.glow.setAlpha(0.14 + Math.sin(this.scene.time.now / 300) * 0.08);
      const speed = this.hp <= this.maxHp / 2 ? 0.75 : 1;
      this.timer += dt;
      if (this.state === "rise") {
        const k = Math.min(1, this.timer / 2400);
        this.sprite.y = this.groundY + 80 - 80 * k;
        if (this.timer >= 2600) { this.state = "idle"; this.timer = 0; this.alive = true; this.sprite.y = this.groundY; ctx.bossReady(); }
        return;
      }
      if (this.state === "dying") {
        if (Math.floor(this.timer / 110) !== Math.floor((this.timer - dt) / 110)) ctx.particles(this.sprite.x + (Math.random() - 0.5) * 40, this.groundY - Math.random() * 70, 0xff3355, 10);
        this.sprite.setAlpha(Math.max(0, 1 - this.timer / 2400));
        if (this.timer > 2400) { this.state = "dead"; this.sprite.setVisible(false); this.glow.setVisible(false); ctx.bossDefeated(); }
        return;
      }
      if (this.state === "idle" && this.timer > 1100 * speed) {
        this.state = "tele"; this.timer = 0; this.pattern = this.def.patterns[this.pi % this.def.patterns.length]; KV.audio.sfx("boom");
      } else if (this.state === "tele") {
        this.telegraphG.clear(); this.telegraphG.fillStyle(0xff3355, 0.2 + 0.18 * Math.sin(this.timer / 60));
        this.telegraphG.fillRect(this.sprite.x - 34, this.groundY - 74, 68, 74);
        if (this.timer > 650 * speed) { this.state = "act"; this.timer = 0; this.start(hero, ctx); }
      } else if (this.state === "act") {
        if (this.pattern === "stomp") {
          if (this.sprite.body.blocked.down && this.timer > 150) { this.finish(ctx, true); }
          else if (this.timer > 2000) this.finish(ctx, false);
        } else if (this.pattern === "dive") {
          if (this.timer < 600) this.sprite.y -= 0.6;          // climb
          else if (this.timer < 1100) { this.sprite.x += this.diveVx * dt / 1000; this.sprite.y += this.diveVy * dt / 1000; if (this.sprite.y > this.groundY) { this.sprite.y = this.groundY; ctx.shock(this.sprite.x, 2); ctx.shake(8); this.finish(ctx, false); } }
          else { this.sprite.y += (this.groundY - this.sprite.y) * 0.2; if (this.timer > 1500) this.finish(ctx, false); }
        } else if (this.timer > 450) this.finish(ctx, false);       // volley: one shot, then recover
      } else if (this.state === "recover" && this.timer > 800 * speed) {
        this.state = "idle"; this.timer = 0; this.pi++; this.telegraphG.clear();
      }
      // a clear hit-box for the dark knight: his aura is the telegraph
      if (this.state !== "tele") this.telegraphG.clear();
    }
    start(hero, ctx) {
      if (this.pattern === "stomp") { this.sprite.body.setAllowGravity(true).setImmovable(false); this.sprite.body.setVelocity((hero.x < this.sprite.x ? -1 : 1) * 60, -460); }
      else if (this.pattern === "volley") {
        for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) ctx.enemyFireball(this.sprite.x, this.groundY - 50, Math.cos(a - Math.PI / 2 + (hero.x < this.sprite.x ? Math.PI : 0)) * 200, Math.sin(a - Math.PI / 2) * 200);
        KV.audio.sfx("fireBurst");
      } else if (this.pattern === "dive") {
        const dx = hero.x - this.sprite.x, dy = (hero.y - 16) - this.sprite.y, d = Math.hypot(dx, dy) || 1;
        this.diveVx = dx / d * 260; this.diveVy = dy / d * 260;
        KV.audio.sfx("thunderCrack");
      }
    }
    finish(ctx, shock) {
      if (this.sprite.body.allowGravity) { this.sprite.body.setAllowGravity(false).setImmovable(true); this.sprite.body.setVelocity(0, 0); this.sprite.y = this.groundY; }
      if (shock) { ctx.shock(this.sprite.x, 1); ctx.shock(this.sprite.x, -1); ctx.shake(9); KV.audio.sfx("stoneSmash"); }
      this.state = "recover"; this.timer = 0;
    }
    hitBy(dmg, ctx) {
      if (!this.alive || this.state === "rise" || this.state === "dying" || this.state === "dead") return;
      this.hp -= dmg; this.hurtT = 260; KV.audio.sfx("bossHit"); ctx.shake(4);
      ctx.particles(this.sprite.x, this.groundY - 36, 0xff3355, 12);
      if (this.hp <= 0) { this.state = "dying"; this.timer = 0; this.alive = false; this.telegraphG.clear(); KV.audio.sfx("bossDefeat"); }
    }
  }
  KV.Enemy = Enemy; KV.Boss = Boss;
})();
