/* Aawshrit's Quest: a small GBA-style story game with 12 levels.
   Everything is drawn and sounded by code (no image files). Canvas is 240x160 like the GBA screen. */
(function () {
  const W = 240, H = 160, STEP = 1000 / 60, G = 0.32, LEVELS = 12;
  const $ = id => document.getElementById(id);
  const cv = $("rCanvas"), c = cv.getContext("2d");
  c.imageSmoothingEnabled = false;

  /* ---------- controls: keyboard and the on-screen GBA buttons ---------- */
  const pad = {}, prev = {};
  const KEYMAP = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", KeyZ: "a", KeyX: "b", Enter: "start", ShiftLeft: "select", ShiftRight: "select", KeyM: "menu" };
  const edge = k => !!pad[k] && !prev[k];
  let active = false;
  const onKey = e => { const k = KEYMAP[e.code]; if (!active || !k) return; e.preventDefault(); pad[k] = e.type === "keydown"; if (e.type === "keydown") audioUnlock(); };
  document.addEventListener("keydown", onKey);
  document.addEventListener("keyup", onKey);
  document.querySelectorAll("#retro [data-k]").forEach(b => {
    const k = b.dataset.k;
    const on = e => { e.preventDefault(); pad[k] = true; audioUnlock(); };
    const off = () => { pad[k] = false; };
    b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off);
    b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
  });

  /* ---------- sound: every effect is generated with the Web Audio API ---------- */
  let ac = null, master = null, sfxOn = true, bgmOn = true, bgmTimer = null, bgmNext = 0, bgmStep = 0;
  function audioUnlock() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.35; master.connect(ac.destination); } catch (e) { return; } }
    if (ac.state === "suspended") ac.resume();
    if (bgmOn && !bgmTimer && state.screen !== "end") startBgm();
  }
  function tone(f, dur, type = "square", vol = 0.25, slide = 0, delay = 0) {
    if (!sfxOn || !ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.3, hp = 800) {
    if (!sfxOn || !ac) return;
    const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = "highpass"; f.frequency.value = hp; g.gain.value = vol;
    src.buffer = buf; src.connect(f); f.connect(g); g.connect(master); src.start();
  }
  const SFX = {
    jump: () => tone(330, 0.12, "square", 0.18, 300),
    land: () => tone(120, 0.05, "triangle", 0.2),
    sword: () => noise(0.12, 0.25, 1200),
    hurt: () => { tone(200, 0.3, "sawtooth", 0.3, -140); noise(0.12, 0.15); },
    eat: () => [523, 659, 784].forEach((f, i) => tone(f, 0.09, "triangle", 0.3, 0, i * 0.07)),
    gain: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.12, "square", 0.22, 0, i * 0.09)),
    beep: () => tone(880, 0.05, "square", 0.12),
    blip: () => tone(640, 0.04, "square", 0.1),
    door: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.16, "triangle", 0.3, 0, i * 0.12)),
    win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.25, "square", 0.25, 0, i * 0.14)),
    death: () => [400, 340, 280, 220].forEach((f, i) => tone(f, 0.22, "sawtooth", 0.25, 0, i * 0.2)),
    boom: () => { noise(0.35, 0.4, 60); tone(90, 0.35, "square", 0.3, -60); },
    shot: () => tone(980, 0.14, "sawtooth", 0.14, -700),
    pop: () => tone(700, 0.12, "square", 0.2, 500),
  };
  // each monster type has its own sound
  const MT = {
    fire:    { name: "Fire Slime",    ab: "FIRE",    col: "#ff6a3d", fly: false, snd: { type: "sawtooth", f: 520, slide: -300 } },
    ice:     { name: "Ice Bat",       ab: "ICE",     col: "#8fe6ff", fly: true,  snd: { type: "sine",     f: 1100, slide: 500 } },
    thunder: { name: "Thunder Imp",   ab: "THUNDER", col: "#ffe14d", fly: false, snd: { type: "square",   f: 700, slide: -500 } },
    stone:   { name: "Stone Golem",   ab: "STONE",   col: "#9a9aa8", fly: false, snd: { type: "square",   f: 110, slide: -40 } },
    leaf:    { name: "Leaf Sprite",   ab: "LEAF",    col: "#5fd46b", fly: true,  snd: { type: "triangle", f: 600, slide: 250 } },
    shadow:  { name: "Shadow Ghost",  ab: "SHADOW",  col: "#7b5cff", fly: true,  snd: { type: "sine",     f: 320, slide: -180 } },
  };
  const TYPES = Object.keys(MT);
  const monsterSound = t => { const s = MT[t].snd; tone(s.f, 0.22, s.type, 0.22, s.slide); };

  /* soft background music: a slow pentatonic loop */
  const SCALE = [262, 294, 330, 392, 440, 523, 587];
  function startBgm() {
    if (!ac || !bgmOn) return;
    const rnd = rng(1234 + state.level);
    let deg = 2; bgmNext = ac.currentTime + 0.1; bgmStep = 0;
    const seq = [];
    for (let i = 0; i < 64; i++) { deg = Math.max(0, Math.min(6, deg + (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.3 ? 2 : 1))); seq.push(deg); }
    bgmTimer = setInterval(() => {
      if (!bgmOn || !ac) return;
      while (bgmNext < ac.currentTime + 0.5) {
        const i = bgmStep % seq.length, f = SCALE[seq[i]];
        {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = "triangle"; o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, bgmNext); g.gain.exponentialRampToValueAtTime(0.05, bgmNext + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, bgmNext + 0.45);
          o.connect(g); g.connect(master); o.start(bgmNext); o.stop(bgmNext + 0.5);
          if (i % 4 === 0) {
            const b = ac.createOscillator(), bg = ac.createGain();
            b.type = "sine"; b.frequency.value = f / 2; bg.gain.setValueAtTime(0.04, bgmNext); bg.gain.exponentialRampToValueAtTime(0.0001, bgmNext + 1.1);
            b.connect(bg); bg.connect(master); b.start(bgmNext); b.stop(bgmNext + 1.2);
          }
        }
        bgmNext += 0.34; bgmStep++;
      }
    }, 120);
  }
  function stopBgm() { if (bgmTimer) clearInterval(bgmTimer); bgmTimer = null; }

  /* ---------- helpers ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const text = (s, x, y, col = "#fff", align = "left") => { c.font = "8px monospace"; c.textAlign = align; c.fillStyle = "#1b1020"; c.fillText(s, x + 1, y + 1); c.fillStyle = col; c.fillText(s, x, y); };

  /* ---------- story ---------- */
  const STORY = {
    intro: [
      { t: "Long ago, the knight Aawshrit and his best friend Aishal were roaming the green hills.", sc: "AS" },
      { t: "Then dark clouds gathered. King Kirito arrived with his army and his monsters.", sc: "KAS" },
      { t: "He grabbed Princess Aishal and carried her away.", sc: "K" },
      { t: "Aawshrit fought bravely, but a storm knocked him down.", sc: "" },
      { t: "When he opened his eyes, the rain had stopped and Aishal was gone. He must cross the land and bring her back.", sc: "A" },
    ],
    levels: [
      "The hills are full of monsters. Eat them to gain their powers.",
      "The road goes through the Sunny Fields. Keep moving right.",
      "Cold air. Ice bats are waiting in the cave.",
      "Storm clouds above the Thunder Peaks.",
      "Leaves whisper in the Forest of Leaves.",
      "The Shadow Swamp is dark. Stay close to the light.",
      "Stone walls at the Old Mines. The golems guard the way.",
      "A frozen bridge over the Frost River.",
      "The coast is wild with wind. Keep your balance.",
      "The gate of the Dark Castle is close.",
      "Above the clouds, the road to the King's throne.",
      "The last road. King Kirito waits at the top of the tower.",
    ],
    levelNames: ["Green Hills", "Sunny Fields", "Ice Cave", "Thunder Peaks", "Forest of Leaves", "Shadow Swamp", "Old Mines", "Frost River", "Storm Coast", "Dark Castle Gate", "Cloud Road", "King's Tower"],
    end: [
      { t: "King Kirito falls. The dark tower shakes and goes quiet.", sc: "KA" },
      { t: "Princess Aishal is free! Aawshrit takes her hand.", sc: "AS" },
      { t: "THE END. Thank you for playing.", sc: "AS" },
    ],
  };

  /* ---------- state ---------- */
  const state = { screen: "title", menuSel: 0, titleSel: 0, fast: false, toast: null, toastT: 0, level: 1, abilities: [], eq: null, invSel: 0, menuMode: null };
  let L = null, P = null;       // current level and player
  let story = null, storyI = 0, typed = 0, typeT = 0, storyNext = null, hitSeq = 0;
  let frameN = 0, acc = 0, last = 0, raf = 0;
  const save = () => { try { localStorage.setItem("retro-save", JSON.stringify({ level: state.level, abilities: state.abilities, eq: state.eq })); return true; } catch (e) { return false; } };
  const loadSave = () => { try { return JSON.parse(localStorage.getItem("retro-save") || "null"); } catch (e) { return null; } };
  const toast = msg => { state.toast = msg; state.toastT = 150; };

  /* ---------- level building ---------- */
  function groundTopAt(x, solids) {
    for (const s of solids) if (!s.plat && x >= s.x && x <= s.x + s.w) return s.y;
    return 110;
  }
  function build(n) {
    const R = rng(n * 7919 + 17), len = 1300 + n * 50, solids = [];
    let x = 0, top = 100;
    while (x < len - 140) {
      const w = 60 + Math.floor(R() * 70);
      solids.push({ x, y: top, w: Math.min(w, len - x), h: H - top + 40 });
      if (R() < 0.45) solids.push({ x: x + 10 + R() * Math.max(1, w - 50), y: top - 40 - R() * 20, w: 36, h: 6, plat: true });
      x += w;
      if (R() >= 0.6) x += 16 + Math.floor(R() * 12); // a gap you can jump over
      top = Math.max(80, Math.min(116, top + Math.floor((R() - 0.5) * 30)));
    }
    solids.push({ x, y: top, w: len - x + 40, h: H - top + 40 });
    const sp = 0.25 + n * 0.03, hp = 1 + Math.floor(n / 4), mons = [];
    const count = 3 + Math.min(n, 8);
    for (let i = 0; i < count; i++) {
      const t = TYPES[Math.floor(R() * TYPES.length)], mx = 180 + R() * (len - 360), gy = groundTopAt(mx, solids), fly = MT[t].fly;
      mons.push({ type: t, x: mx, y: fly ? gy - 40 - R() * 30 : gy - 12, w: 12, h: 12, vx: (R() < 0.5 ? -1 : 1) * sp, vy: 0, home: mx, homeY: fly ? gy - 55 : gy - 12, range: 40 + R() * 30, sp, hp, alive: true, t: 0, frozen: 0, hitBy: -1, hurt: 0 });
    }
    const bt = n === LEVELS ? "king" : TYPES[(n - 1) % TYPES.length];
    const bgY = groundTopAt(len - 110, solids);
    const boss = { type: bt, boss: true, x: len - 110, y: bgY - (bt === "king" ? 28 : 22), w: bt === "king" ? 22 : 20, h: bt === "king" ? 28 : 20, vx: -0.4, vy: 0, home: len - 110, sp: 0.4 + n * 0.02, hp: n === LEVELS ? 16 : 3 + n, maxHp: n === LEVELS ? 16 : 3 + n, alive: true, t: 0, frozen: 0, hitBy: -1, hurt: 0, shots: [] };
    return { n, len, solids, mons, boss, door: { x: len - 30, y: groundTopAt(len - 30, solids) - 28, w: 14, h: 28, open: false }, bossDead: false, cam: 0, shots: [], enemyShots: [], start: { x: 20, y: groundTopAt(20, solids) - 16 }, name: STORY.levelNames[n - 1] };
  }
  function newPlayer(lv) {
    return { x: lv.start.x, y: lv.start.y, w: 10, h: 16, vx: 0, vy: 0, ground: false, face: 1, inv: 0, atk: 0, atkId: 0, cool: 0, hp: 5, dead: 0, walk: 0 };
  }
  function enter(n) {
    state.level = n;
    L = build(n); P = newPlayer(L);
    state.screen = "play";
    toast("Level " + n + ": " + L.name);
  }

  /* ---------- play update (one 60 Hz step) ---------- */
  function collide(e, axis) {
    let hit = false;
    for (const s of L.solids) {
      if (!overlap(e, s)) continue;
      hit = true;
      if (axis === "x") { if (e.vx > 0) e.x = s.x - e.w; else if (e.vx < 0) e.x = s.x + s.w; e.vx = 0; }
      else if (e.vy > 0) { e.y = s.y - e.h; e.vy = 0; e.ground = true; }
      else if (e.vy < 0) { e.y = s.y + s.h; e.vy = 0; }
    }
    return hit;
  }
  function physics(e, gravity = true) {
    e.x += e.vx; const hitX = collide(e, "x");
    if (gravity) { e.vy = Math.min(5, e.vy + G); e.ground = false; }
    e.y += e.vy; collide(e, "y");
    return hitX;
  }
  function hurtPlayer(from) {
    if (P.inv > 0 || P.dead > 0) return;
    P.hp--; P.inv = 90; P.vy = -3; P.vx = (P.x > from ? 2 : -2); SFX.hurt();
    if (P.hp <= 0) { P.dead = 90; SFX.death(); }
  }
  function damageMon(m, dmg, kind, playerHitId) {
    if (!m.alive || m.hitBy === playerHitId) return;
    m.hitBy = playerHitId; m.hp -= dmg; m.hurt = 12;
    if (kind === "ice") m.frozen = 120;
    if (m.boss) { SFX.boom(); } else monsterSound(m.type);
    if (m.hp <= 0) {
      m.alive = false;
      if (m.boss) { L.bossDead = true; L.door.open = true; SFX.door(); toast("The gate opened!"); grant(m.type); }
      else { SFX.pop(); }
    }
  }
  function grant(type) {
    const ab = MT[type] ? MT[type].ab : "KING";
    if (!state.abilities.includes(ab)) state.abilities.push(ab);
    state.eq = ab; SFX.gain(); toast("Got " + ab + "!");
  }
  function update() {
    if (P.dead > 0) { P.dead--; if (P.dead === 0) { L = build(state.level); P = newPlayer(L); toast("Try again"); } return; }
    if (P.inv > 0) P.inv--;
    if (P.atk > 0) P.atk--;
    if (P.cool > 0) P.cool--;
    // move
    if (pad.left) { P.vx = -1.5; P.face = -1; } else if (pad.right) { P.vx = 1.5; P.face = 1; } else P.vx = 0;
    if (edge("a") && P.ground) { P.vy = -5.6; SFX.jump(); }
    if (!pad.a && P.vy < 0) P.vy += G * 1.4; // short hop when A is let go
    const wasGround = P.ground;
    physics(P);
    if (P.y > H + 20 && !P.dead) { P.hp = 0; P.dead = 90; SFX.death(); } // fell off the map
    if (!wasGround && P.ground) SFX.land();
    if (P.vx !== 0) P.walk++;
    // B: eat a monster in front of you, or use the ability, or swing the sword
    if (edge("b")) {
      const near = L.mons.find(m => m.alive && !m.boss && Math.abs(m.y - P.y) < 16 && (m.x - P.x) * P.face >= -6 && (m.x - P.x) * P.face <= 30);
      if (near) {
        near.alive = false; grant(near.type); SFX.eat();
      } else if (state.eq && P.cool === 0) {
        L.shots.push({ id: ++hitSeq, x: P.x + (P.face > 0 ? P.w : -4), y: P.y + 6, vx: P.face * 3.2, type: state.eq, life: 90 });
        P.cool = 24; SFX.shot();
      } else if (P.atk === 0) {
        P.atk = 10; P.atkId = ++hitSeq; SFX.sword();
      }
    }
    // shots from the player
    L.shots = L.shots.filter(s => {
      s.x += s.vx; s.life--;
      if (s.life <= 0) return false;
      for (const m of L.mons) if (m.alive && overlap({ x: s.x, y: s.y, w: 6, h: 6 }, m)) {
        if (s.type === "LEAF") P.hp = Math.min(5, P.hp + 1);
        damageMon(m, s.type === "FIRE" || s.type === "THUNDER" || s.type === "STONE" ? 2 : 1, s.type === "ICE" ? "ice" : "", s.id);
        return false;
      }
      if (L.boss.alive && overlap({ x: s.x, y: s.y, w: 6, h: 6 }, L.boss)) { damageMon(L.boss, 1, s.type === "ICE" ? "ice" : "", s.id); return false; }
      return true;
    });
    // sword hit
    if (P.atk > 0) {
      const hb = { x: P.face > 0 ? P.x + P.w : P.x - 12, y: P.y + 2, w: 12, h: 12 };
      for (const m of L.mons) if (m.alive && overlap(hb, m)) damageMon(m, 1, "", P.atkId);
      if (L.boss.alive && overlap(hb, L.boss)) damageMon(L.boss, 1, "", P.atkId);
    }
    // monsters
    for (const m of L.mons) {
      if (!m.alive) continue;
      m.t++; if (m.hurt > 0) m.hurt--;
      if (m.frozen > 0) { m.frozen--; continue; }
      if (MT[m.type].fly) {
        m.x += m.vx; if (Math.abs(m.x - m.home) > m.range) m.vx = -m.vx;
        m.y = m.homeY + Math.sin(m.t / 25) * 8;
      } else {
        const v = m.vx, hitW = physics(m);
        if (hitW) m.vx = -v;
        if (Math.abs(m.x - m.home) > m.range) m.vx = -Math.sign(m.x - m.home) * Math.abs(v);
        if (m.t % 110 === 0 && m.ground) m.vy = -3.2;
      }
      if (!P.dead && overlap(P, m)) hurtPlayer(m.x);
    }
    // boss
    const b = L.boss;
    if (b.alive) {
      b.t++; if (b.hurt > 0) b.hurt--;
      if (b.frozen > 0) b.frozen--;
      else {
        b.vx = (P.x < b.x ? -1 : 1) * b.sp;
        physics(b);
        if (b.t % 120 === 0 && b.ground) b.vy = -4.5;
        if (b.t % 150 === 0) L.enemyShots.push({ x: b.x, y: b.y + 6, vx: P.x < b.x ? -1.3 : 1.3 });
      }
      if (!P.dead && overlap(P, b)) hurtPlayer(b.x);
    }
    L.enemyShots = L.enemyShots.filter(s => {
      s.x += s.vx;
      if (s.x < -10 || s.x > L.len + 10) return false;
      if (!P.dead && overlap({ x: s.x, y: s.y, w: 5, h: 5 }, P)) { hurtPlayer(s.x); return false; }
      return true;
    });
    // door: A or B when standing in it ends the level
    if (L.door.open && overlap(P, L.door) && (edge("a") || edge("b"))) { SFX.door(); levelDone(); return; }
    L.cam = Math.max(0, Math.min(L.len - W, P.x - W / 2));
  }
  function levelDone() {
    if (state.level === LEVELS) { startStory(STORY.end, () => { state.screen = "end"; stopBgm(); SFX.win(); }); return; }
    const n = state.level + 1;
    startStory([{ t: "Level " + state.level + " complete! " + STORY.levels[n - 1], sc: "A" }], () => enter(n));
    state.screen = "story";
  }

  /* ---------- story screen ---------- */
  function startStory(lines, next) {
    story = lines; storyI = 0; typed = 0; typeT = 0; storyNext = next; state.screen = "story";
  }
  function storyStep() {
    const line = story[storyIdx()];
    if (typed < line.t.length) { typed = line.t.length; return; }
    if (storyIdx() + 1 < story.length) { storyI = storyI + 1; typed = 0; SFX.blip(); }
    else { const nx = storyNext; story = null; SFX.beep(); nx(); }
  }
  const storyIdx = () => storyI;

  /* ---------- drawing ---------- */
  function drawBoy(x, y, face, frame, attacking, dim) {
    const f = frame % 20 < 10 ? 0 : 1;
    rect(x - 2, y + 4, 4, 10, "#c81d3a");           // cape
    rect(x + 1, y + 8, 8, 6, "#2a2f5a");            // tunic
    rect(x + 2, y + 1, 7, 7, "#ffd9b3");            // face
    rect(x + 2, y, 7, 3, "#5a3a1e");                // hair
    rect(face > 0 ? x + 6 : x + 3, y + 4, 1, 1, "#1b1020"); // eye
    rect(x + 3, y + 14, 2, 2 + f, "#1b1020"); rect(x + 7, y + 14, 2, 2 + (1 - f), "#1b1020");
    rect(face > 0 ? x + 9 : x - 3, y + 7, 3, 2, "#ffd9b3");
    if (attacking) rect(face > 0 ? x + 10 : x - 10, y + 6, 10, 2, "#eaf6ff");
    if (dim) { c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(x, y, 10, 16); }
  }
  function drawGirl(x, y) {
    rect(x + 1, y + 6, 8, 10, "#ff8fb8");            // dress
    rect(x + 1, y, 8, 3, "#2a1830");                // hair top
    rect(x, y + 2, 2, 9, "#2a1830"); rect(x + 9, y + 2, 2, 9, "#2a1830"); // long hair
    rect(x + 2, y + 3, 6, 5, "#ffd9b3");            // face
    rect(x + 3, y + 5, 1, 1, "#1b1020"); rect(x + 6, y + 5, 1, 1, "#1b1020");
    rect(x + 2, y + 16, 2, 2, "#1b1020"); rect(x + 6, y + 16, 2, 2, "#1b1020");
  }
  function drawKing(x, y) {
    rect(x - 2, y + 6, 26, 24, "#15101c");          // black cape
    rect(x + 2, y + 8, 14, 12, "#2b1f3a");           // robe
    rect(x + 3, y + 1, 12, 10, "#ffd9b3");           // face
    rect(x + 3, y - 3, 12, 4, "#ffd23f");            // crown
    rect(x + 4, y - 6, 2, 3, "#ffd23f"); rect(x + 8, y - 7, 2, 4, "#ffd23f"); rect(x + 12, y - 6, 2, 3, "#ffd23f");
    rect(x + 4, y + 4, 2, 1, "#e4002b"); rect(x + 11, y + 4, 2, 1, "#e4002b"); // evil eyes
    rect(x + 4, y + 8, 10, 4, "#2a2024");            // beard
    rect(x + 6, y + 12, 6, 2, "#2a2024");
  }
  function drawMon(m) {
    const col = MT[m.type].col, boss = !!m.boss, s = boss ? 2 : 1;
    if (m.hurt && m.hurt % 4 < 2) return;
    if (boss && m.type === "king") { return; }
    const bx = Math.round(m.x), by = Math.round(m.y);
    if (MT[m.type].fly) {
      rect(bx - 4, by + 2, 4, 4 * s, col); rect(bx + 10, by + 2, 4, 4 * s, col);
      rect(bx, by, 12 * s, 10 * s, col);
    } else if (m.type === "stone") {
      rect(bx, by - 4, 12 * s, 16 * s, col); rect(bx + 2, by - 2, 2, 2, "#1b1020"); rect(bx + 8, by - 2, 2, 2, "#1b1020");
    } else {
      rect(bx, by + 2, 12 * s, 10 * s, col); rect(bx + 2, by + 4, 2, 2, "#1b1020"); rect(bx + 8, by + 4, 2, 2, "#1b1020");
    }
    if (boss) { rect(bx - 2, by - 4, 16, 2, "#1b1020"); }
  }
  function drawLevel() {
    const sky = ["#9fd8ff", "#ffe2a8", "#b8e6ff", "#d6c8ff", "#bdf2c2", "#8f8ab8", "#c9c9d6", "#a6f0ea", "#90b8ff", "#4a4170", "#c8d8ff", "#2a2040"][(state.level - 1) % 12];
    rect(0, 0, W, H, sky);
    c.save(); c.translate(-Math.round(L.cam), 0);
    // hills in the background
    for (let i = 0; i < 6; i++) rect(i * 160 - 20, 96, 110, 40, "rgba(0,0,0,0.12)");
    for (const s of L.solids) rect(s.x, s.y, s.w, s.h, s.plat ? "#8a5a2b" : "#3f7d3a");
    for (const s of L.solids) if (!s.plat) rect(s.x, s.y, s.w, 3, "#7ad46f");
    // door
    rect(L.door.x, L.door.y, L.door.w, L.door.h, L.door.open ? "#ffd23f" : "#5a3a1e");
    if (L.door.open) rect(L.door.x + 4, L.door.y + 6, 6, 16, "#5a3a1e");
    for (const m of L.mons) if (m.alive) drawMon(m);
    if (L.boss.alive) { if (L.boss.type === "king") drawKing(Math.round(L.boss.x), Math.round(L.boss.y)); else drawMon(L.boss); }
    for (const s of L.shots) rect(s.x, s.y, 6, 6, colOf(s.type));
    for (const s of L.enemyShots) rect(s.x, s.y, 5, 5, "#1b1020");
    if (!(P.dead > 0 && P.dead % 8 < 4)) drawBoy(Math.round(P.x), Math.round(P.y), P.face, P.walk, P.atk > 0, P.inv > 0 && P.inv % 6 < 3);
    c.restore();
    drawHud();
  }
  const colOf = t => ({ FIRE: "#ff6a3d", ICE: "#8fe6ff", THUNDER: "#ffe14d", STONE: "#9a9aa8", LEAF: "#5fd46b", SHADOW: "#7b5cff" }[t] || "#fff");
  function drawHud() {
    for (let i = 0; i < 5; i++) rect(6 + i * 9, 6, 7, 6, i < P.hp ? "#ff4f8b" : "#3a2a3a");
    text("L" + state.level + " " + L.name, W - 4, 12, "#fff", "right");
    if (state.eq) text("B: " + state.eq, 6, 22, "#fff");
    if (L.boss.alive && L.boss.t > 0) {
      rect(70, 146, 100, 6, "#1b1020"); rect(71, 147, Math.max(0, 98 * L.boss.hp / L.boss.maxHp), 4, "#ff4f8b");
      text(L.boss.type === "king" ? "KING KIRITO" : "BOSS", 70, 144, "#fff");
    }
    if (state.toast && state.toastT > 0) { text(state.toast, W / 2, 40, "#fff", "center"); }
  }

  function drawTitle() {
    rect(0, 0, W, H, "#1b1020");
    for (let i = 0; i < 30; i++) rect((i * 53) % W, (i * 29) % 70, 1, 1, "#fff");
    text("AAWSHRIT'S", W / 2, 44, "#ffd23f", "center");
    text("QUEST", W / 2, 58, "#ffd23f", "center");
    drawBoy(W / 2 - 6, 80, 1, Math.floor(frameN / 10), false, false);
    const opts = ["New Game"].concat(loadSave() ? ["Continue"] : []);
    opts.forEach((o, i) => text((i === state.titleSel ? "> " : "  ") + o, W / 2 - 30, 112 + i * 12, "#fff"));
    text("A: select   B: back", W / 2, 150, "#8a7fa0", "center");
  }
  function drawStory() {
    rect(0, 0, W, H, "#1b1020");
    for (let i = 0; i < 24; i++) rect((i * 41) % W, (i * 17) % 60, 1, 1, "#8a7fa0");
    const line = story[storyI];
    if (line.sc.includes("A")) drawBoy(40, 96, 1, Math.floor(frameN / 10), false, false);
    if (line.sc.includes("S")) drawGirl(90, 96);
    if (line.sc.includes("K")) drawKing(175, 96);
    rect(0, 112, W, 48, "#fff6fb");
    rect(0, 112, W, 2, "#2b1a33");
    const shown = line.t.slice(0, typed);
    const words = shown.split(" "); let row = "", y = 124;
    c.font = "8px monospace"; c.textAlign = "left";
    for (const w of words) {
      if ((row + " " + w).length > 30) { c.fillStyle = "#2b1a33"; c.fillText(row, 6, y); y += 10; row = w; }
      else row = row ? row + " " + w : w;
    }
    c.fillStyle = "#2b1a33"; c.fillText(row, 6, y);
    if (typed >= line.t.length && frameN % 30 < 15) text("B ▶", W - 8, 156, "#e4002b", "right");
  }
  function drawMenu() {
    c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(0, 0, W, H);
    rect(40, 28, 160, 104, "#1b1020"); rect(41, 29, 158, 102, "#fff6fb");
    if (state.menuMode === "inv") {
      text("INVENTORY", W / 2, 44, "#2b1a33", "center");
      if (!state.abilities.length) text("No powers yet. Eat monsters!", 48, 62, "#2b1a33");
      state.abilities.forEach((a, i) => text((i === state.invSel ? "> " : "  ") + a + (state.eq === a ? " (equipped)" : ""), 48, 62 + i * 12, "#2b1a33"));
      text("A: equip   B: close", W / 2, 124, "#2b1a33", "center");
    } else {
      text("MENU", W / 2, 44, "#2b1a33", "center");
      const opts = ["Save game", "Fast forward: " + (state.fast ? "on" : "off"), "Sound: " + (sfxOn ? "on" : "off"), "Back"];
      opts.forEach((o, i) => text((i === state.menuSel ? "> " : "  ") + o, 52, 62 + i * 14, "#2b1a33"));
    }
  }
  function drawEnd() {
    rect(0, 0, W, H, "#1b1020");
    text("THE END", W / 2, 70, "#ffd23f", "center");
    text("A: back to title", W / 2, 110, "#fff", "center");
  }

  /* ---------- input for menus ---------- */
  function updateTitle() {
    const opts = loadSave() ? 2 : 1;
    if (edge("down")) { state.titleSel = (state.titleSel + 1) % opts; SFX.blip(); }
    if (edge("up")) { state.titleSel = (state.titleSel + opts - 1) % opts; SFX.blip(); }
    if (edge("a") || edge("start")) {
      SFX.beep();
      if (state.titleSel === 1) {
        const s = loadSave(); state.abilities = s.abilities || []; state.eq = s.eq || null;
        enter(s.level || 1);
      } else {
        state.abilities = []; state.eq = null;
        startStory(STORY.intro, () => enter(1));
        state.screen = "story";
      }
    }
  }
  function updateStory() {
    if (edge("b") || edge("a")) storyStep();
  }
  function updateMenu() {
    if (state.menuMode === "inv") {
      if (edge("down")) state.invSel = Math.min(state.abilities.length - 1, state.invSel + 1);
      if (edge("up")) state.invSel = Math.max(0, state.invSel - 1);
      if (edge("a") && state.abilities.length) { state.eq = state.abilities[state.invSel]; SFX.beep(); }
      if (edge("b") || edge("select")) { state.menuMode = null; }
      return;
    }
    if (edge("down")) { state.menuSel = (state.menuSel + 1) % 4; SFX.blip(); }
    if (edge("up")) { state.menuSel = (state.menuSel + 3) % 4; SFX.blip(); }
    if (edge("a")) {
      SFX.beep();
      if (state.menuSel === 0) { toast(save() ? "Game saved" : "Could not save"); }
      if (state.menuSel === 1) state.fast = !state.fast;
      if (state.menuSel === 2) { sfxOn = !sfxOn; bgmOn = sfxOn; if (!bgmOn) stopBgm(); else startBgm(); }
      if (state.menuSel === 3) { state.menuMode = null; state.screen = "play"; }
    }
    if (edge("b") || edge("start")) { state.menuMode = null; state.screen = "play"; }
  }
  function updateEnd() { if (edge("a") || edge("b")) { stopBgm(); state.screen = "title"; } }

  /* ---------- main loop ---------- */
  function step() {
    if (state.screen === "title") updateTitle();
    else if (state.screen === "story") updateStory();
    else if (state.screen === "end") updateEnd();
    else if (state.screen === "play") {
      if (edge("menu")) { state.menuMode = null; state.menuSel = 0; state.screen = "menu"; SFX.beep(); }
      else if (edge("start")) { state.screen = "pause"; SFX.beep(); }
      else if (edge("select")) { state.menuMode = "inv"; state.invSel = 0; state.screen = "menu"; SFX.beep(); }
      else update();
    }
    else if (state.screen === "pause") { if (edge("start")) { state.screen = "play"; SFX.beep(); } else if (edge("menu")) { state.menuMode = null; state.menuSel = 0; state.screen = "menu"; SFX.beep(); } }
    else if (state.screen === "menu") updateMenu();
    if (state.toastT > 0) state.toastT--;
    frameN++;
    for (const k in pad) prev[k] = pad[k];
  }
  function draw() {
    if (state.screen === "title") drawTitle();
    else if (state.screen === "story") drawStory();
    else if (state.screen === "end") drawEnd();
    else if (state.screen === "menu") { drawLevel(); drawMenu(); }
    else if (state.screen === "pause") { drawLevel(); c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(0, 0, W, H); text("PAUSED", W / 2, 80, "#fff", "center"); }
    else if (P) drawLevel();
    if (state.screen === "play" && P && P.dead > 0) { c.fillStyle = "rgba(0,0,0,0.4)"; c.fillRect(0, 0, W, H); text("Aawshrit fell...", W / 2, 80, "#fff", "center"); }
  }
  function loop(now) {
    if (!active) return;
    acc += Math.min(100, now - (last || now)); last = now;
    const times = state.fast && state.screen === "play" ? 2 : 1;
    while (acc >= STEP) { for (let i = 0; i < times; i++) step(); acc -= STEP; }
    draw();
    raf = requestAnimationFrame(loop);
  }
  function start() {
    active = true; state.screen = "title"; state.titleSel = 0; state.menuSel = 0; last = 0; acc = 0;
    audioUnlock();
    raf = requestAnimationFrame(loop);
  }
  function stop() { active = false; cancelAnimationFrame(raf); stopBgm(); }
  window.RETRO = { start, stop };
})();
