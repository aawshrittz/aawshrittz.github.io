/* Aawshrit's Quest: a story platformer with 12 levels, drawn and sounded entirely by code.
   Screen 320x200. Controls: D-pad, A (jump / confirm), B (eat, use power, sword, continue story),
   SELECT (inventory), START (pause), ☰ (save, fast forward, sound). Keyboard: arrows, Z=A, X=B, Enter=START, Shift=SELECT, M=☰. */
(function () {
  const W = 320, H = 200, STEP = 1000 / 60, G = 0.32, LEVELS = 12;
  const $ = id => document.getElementById(id);
  const cv = $("rCanvas"), c = cv.getContext("2d");
  const FONT = '"Zen Maru Gothic", system-ui, sans-serif';

  /* ---------- controls ---------- */
  const pad = {}, prev = {}, latch = {}; // latch: a press that started and ended between two frames still counts
  const KEYMAP = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", KeyZ: "a", KeyX: "b", Enter: "start", ShiftLeft: "select", ShiftRight: "select", KeyM: "menu" };
  const edge = k => !!latch[k] || (!!pad[k] && !prev[k]);
  let active = false;
  const onKey = e => { const k = KEYMAP[e.code]; if (!active || !k) return; e.preventDefault(); pad[k] = e.type === "keydown"; if (e.type === "keydown") { latch[k] = true; audioUnlock(); } };
  document.addEventListener("keydown", onKey);
  document.addEventListener("keyup", onKey);
  document.querySelectorAll("#retro [data-k]").forEach(b => {
    const k = b.dataset.k;
    b.addEventListener("pointerdown", e => { e.preventDefault(); pad[k] = true; latch[k] = true; audioUnlock(); });
    const off = () => { pad[k] = false; };
    b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
  });

  /* ---------- sound (Web Audio, generated) ---------- */
  let ac = null, master = null, sfxOn = true, bgmTimer = null, bgmNext = 0, bgmStep = 0;
  function audioUnlock() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.4; master.connect(ac.destination); } catch (e) { return; } }
    if (ac.state === "suspended") ac.resume();
    if (sfxOn && !bgmTimer && state.screen !== "end") startBgm();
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
    banner: () => [523, 784].forEach((f, i) => tone(f, 0.2, "triangle", 0.25, 0, i * 0.15)),
  };
  // every monster type has its own voice
  const MT = {
    fire:    { name: "Fire Slime",   ab: "FIRE",    col: "#ff6a3d", hi: "#ffd08a", fly: false, snd: { type: "sawtooth", f: 520, slide: -300 } },
    ice:     { name: "Ice Bat",      ab: "ICE",     col: "#8fe6ff", hi: "#ffffff", fly: true,  snd: { type: "sine",     f: 1100, slide: 500 } },
    thunder: { name: "Thunder Imp",  ab: "THUNDER", col: "#ffe14d", hi: "#ffffff", fly: false, snd: { type: "square",   f: 700, slide: -500 } },
    stone:   { name: "Stone Golem",  ab: "STONE",   col: "#9a9aa8", hi: "#d8d8e4", fly: false, snd: { type: "square",   f: 110, slide: -40 } },
    leaf:    { name: "Leaf Sprite",  ab: "LEAF",    col: "#5fd46b", hi: "#c9ffd0", fly: true,  snd: { type: "triangle", f: 600, slide: 250 } },
    shadow:  { name: "Shadow Ghost", ab: "SHADOW",  col: "#7b5cff", hi: "#d9ccff", fly: true,  snd: { type: "sine",     f: 320, slide: -180 } },
  };
  const TYPES = Object.keys(MT);
  const monsterSound = t => { const s = MT[t].snd; tone(s.f, 0.22, s.type, 0.22, s.slide); };
  const SCALE = [262, 294, 330, 392, 440, 523, 587];
  function startBgm() {
    if (!ac || !sfxOn) return;
    const rnd = rng(77 + state.level);
    let deg = 2; bgmNext = ac.currentTime + 0.1; bgmStep = 0;
    const seq = [];
    for (let i = 0; i < 64; i++) { deg = Math.max(0, Math.min(6, deg + (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.3 ? 2 : 1))); seq.push(deg); }
    bgmTimer = setInterval(() => {
      if (!sfxOn || !ac) return;
      while (bgmNext < ac.currentTime + 0.5) {
        const f = SCALE[seq[bgmStep % seq.length]];
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, bgmNext); g.gain.exponentialRampToValueAtTime(0.05, bgmNext + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, bgmNext + 0.45);
        o.connect(g); g.connect(master); o.start(bgmNext); o.stop(bgmNext + 0.5);
        if (bgmStep % 4 === 0) {
          const b = ac.createOscillator(), bg = ac.createGain();
          b.type = "sine"; b.frequency.value = f / 2; bg.gain.setValueAtTime(0.04, bgmNext); bg.gain.exponentialRampToValueAtTime(0.0001, bgmNext + 1.1);
          b.connect(bg); bg.connect(master); b.start(bgmNext); b.stop(bgmNext + 1.2);
        }
        bgmNext += 0.34; bgmStep++;
      }
    }, 120);
  }
  function stopBgm() { if (bgmTimer) clearInterval(bgmTimer); bgmTimer = null; }

  /* ---------- helpers ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function grad(y0, y1, stops) { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
  function text(s, x, y, col = "#fff", align = "left", size = 11, weight = 900) {
    c.font = weight + " " + size + "px " + FONT; c.textAlign = align; c.textBaseline = "alphabetic";
    c.lineWidth = 3; c.strokeStyle = "rgba(20,10,30,0.85)"; c.strokeText(s, x, y);
    c.fillStyle = col; c.fillText(s, x, y);
  }

  /* ---------- story (longer, with speakers) ---------- */
  // [speaker, text, who is on the scene]. Speakers: N narrator, A Aawshrit, S Aishal, K King Kirito
  const INTRO = [
    ["N", "Once upon a time, in the peaceful Green Hills, a young knight named Aawshrit lived with his best friend.", "A"],
    ["N", "Her name was Aishal. She was kind, funny, and she always knew how to make the hills feel like home.", "AS"],
    ["S", "Aawshrit, look at those clouds! They look like giant monsters!", "AS"],
    ["A", "Don't worry, Aishal. As long as I have my sword, nothing will hurt you.", "AS"],
    ["N", "Suddenly the sky turned black. Thunder rolled across the hills and the grass bent in the wind.", "AS"],
    ["K", "Hahaha! So this is the famous knight. The Princess will be mine. Monsters, ATTACK!", "K"],
    ["N", "King Kirito rode out of the storm, with a bearded face, a black cape, and an army of monsters behind him.", "K"],
    ["A", "Kirito! Let her go right now!", "AK"],
    ["N", "Aawshrit charged with his sword. He fought hard, but the monsters came from every side.", "AK"],
    ["S", "AAWSHRIT!", "S"],
    ["N", "Kirito grabbed Aishal and lifted her onto his dark horse. The storm wrapped around them both.", "K"],
    ["N", "A great wave of wind knocked Aawshrit to the ground. Everything went dark.", ""],
    ["N", "When he opened his eyes, the rain had stopped. The hills were quiet. Aishal was gone.", "A"],
    ["A", "Aishal... I won't let you down. I'll find you, no matter how far I have to go.", "A"],
    ["N", "Kirito's tower is far away, past twelve lands. Each land is guarded by a powerful boss.", "A"],
    ["N", "On the way, Aawshrit can eat the monsters he defeats, and gain their powers: fire, ice, thunder, and more.", "A"],
    ["N", "Press B to use a power. Press A to jump. Your journey to save Aishal starts now!", "A"],
  ];
  const LEVELS_TXT = [
    { name: "Green Hills", pre: [["N", "The first monsters of the hills are slimes and bats. They are not clever, but they are many."], ["A", "Easy. Eat them one by one and get stronger."]], boss: "Fire Slime Chief", post: [["N", "The Fire Slime Chief melts away. The old gate creaks open and the road ahead lies bright."], ["A", "One land down. Eleven more to go, Aishal!"]] },
    { name: "Sunny Fields", pre: [["N", "Warm sunlight covers the fields. Flowers bend in the wind, and stone bridges cross the streams."], ["A", "Keep moving right. Don't stop for the flowers!"]], boss: "Ice Bat Lord", post: [["N", "The Ice Bat Lord shatters into snow. The fields feel warmer than before."], ["A", "Aishal, I'm getting closer."]] },
    { name: "Ice Cave", pre: [["N", "The air turns cold. Icicles hang from the ceiling of the cave, and ice bats wait in the dark."], ["A", "Watch your step. The floor is slippery."]], boss: "Ice Bat Lord", post: [["N", "The cave fills with a cold wind. The door is frozen but still open."], ["A", "Brrr! Let's keep going."]] },
    { name: "Thunder Peaks", pre: [["N", "Thunder cracks on the mountain peaks. Lightning arcs between the rocks."], ["A", "Thunder imps! I can use their lightning power."]], boss: "Thunder Imp King", post: [["N", "The Thunder Imp King falls, and the sky clears above the peaks."], ["A", "The king's army is afraid of me now."]] },
    { name: "Forest of Leaves", pre: [["N", "Tall trees hide the road. Leaf sprites dance between the branches."], ["A", "Their leaves can heal me. I'll remember that."]], boss: "Leaf Sprite Queen", post: [["N", "The Leaf Sprite Queen bows and lets the forest breathe again."], ["A", "Thank you, forest. Please keep my friend safe."]] },
    { name: "Shadow Swamp", pre: [["N", "Mist covers the swamp. Shadow ghosts drift above the dark water."], ["A", "Stay close to the light, Aawshrit. Don't let the dark take you."]], boss: "Shadow Ghost Lord", post: [["N", "The Shadow Ghost Lord fades. The swamp turns silver under the moon."], ["A", "Almost halfway there, Aishal."]] },
    { name: "Old Mines", pre: [["N", "Old mines full of stone walls and golems. The golems guard the old treasure."], ["A", "Stone golems are slow, but they hit hard."]], boss: "Stone Golem Chief", post: [["N", "The Stone Golem Chief crumbles into dust and gems."], ["A", "I don't need treasure. I need Aishal."]] },
    { name: "Frost River", pre: [["N", "A frozen river runs under a bridge of ice. Each step makes the ice crack."], ["A", "Keep your balance. Don't look down."]], boss: "Ice Bat Lord", post: [["N", "The river thaws and the bridge becomes safe to cross."], ["A", "The tower is in sight. Hold on, Aishal."]] },
    { name: "Storm Coast", pre: [["N", "Waves crash against the cliffs. The wind pushes hard from the sea."], ["A", "This storm feels like the one that took her."]], boss: "Thunder Imp King", post: [["N", "The storm falls quiet. Only the sound of the waves is left."], ["A", "Two more lands to go."]] },
    { name: "Dark Castle Gate", pre: [["N", "The black gate of the Dark Castle is covered in shadow monsters."], ["A", "This is Kirito's castle. I can feel it."]], boss: "Shadow Ghost Lord", post: [["N", "The gate opens with a long, deep creak."], ["A", "Aishal, I can almost hear you."]] },
    { name: "Cloud Road", pre: [["N", "A road made of clouds stretches up into the sky. Every step is soft and wobbly."], ["A", "I must not fall. Not now."]], boss: "Leaf Sprite Queen", post: [["N", "The clouds part, and the throne of King Kirito comes into view."], ["A", "This is the last land. Hold on, Aishal."]] },
    { name: "King's Tower", pre: [["N", "At the top of the tower, King Kirito waits on his throne with a crown and a sceptre."], ["K", "You came all this way, knight? How brave. How foolish."]], boss: "King Kirito", post: [["K", "Impossible... my power... fades..."], ["N", "King Kirito falls. The tower shakes, and a door swings open at the top."]] },
  ];
  const END_TXT = [
    ["N", "King Kirito falls to his knees. The dark tower shakes and then goes quiet.", "K"],
    ["K", "You won... the princess was never mine to keep...", "K"],
    ["N", "Aawshrit runs up the stairs. Aishal is sitting by the window, holding a silver ribbon.", "AS"],
    ["S", "AAWSHRIT! You came for me!", "AS"],
    ["A", "I told you I would never let you down, Aishal.", "AS"],
    ["N", "Together they walk down the tower, through the twelve lands, and back to the Green Hills.", "AS"],
    ["N", "The sun rises over the hills. The storm is gone, and the flowers are blooming again.", "AS"],
    ["N", "THE END. Thank you for playing Aawshrit's Quest.", "AS"],
  ];

  /* ---------- state ---------- */
  const state = { screen: "title", menuSel: 0, titleSel: 0, fast: false, toast: "", toastT: 0, banner: "", bannerT: 0, level: 1, abilities: [], eq: null, invSel: 0, menuMode: null };
  let L = null, P = null, story = null, storyI = 0, typed = 0, storyNext = null, hitSeq = 0, frameN = 0, acc = 0, last = 0, raf = 0;
  const parts = [];
  const save = () => { try { localStorage.setItem("retro-save", JSON.stringify({ level: state.level, abilities: state.abilities, eq: state.eq })); return true; } catch (e) { return false; } };
  const loadSave = () => { try { return JSON.parse(localStorage.getItem("retro-save") || "null"); } catch (e) { return null; } };
  const toast = msg => { state.toast = msg; state.toastT = 150; };
  function burst(x, y, col, n = 10, speed = 1.6) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6, life: 26 + Math.random() * 12, col }); }
  }

  /* ---------- level building ---------- */
  function groundTopAt(x, solids) { for (const s of solids) if (!s.plat && x >= s.x && x <= s.x + s.w) return s.y; return 150; }
  function build(n) {
    const R = rng(n * 7919 + 17), len = 1400 + n * 60, solids = [];
    let x = 0, top = 150;
    while (x < len - 140) {
      const w = 70 + Math.floor(R() * 70);
      solids.push({ x, y: top, w: Math.min(w, len - x), h: H - top + 40 });
      if (R() < 0.45) solids.push({ x: x + 10 + R() * Math.max(1, w - 50), y: top - 40 - R() * 20, w: 40, h: 7, plat: true });
      x += w;
      if (R() >= 0.6) x += 16 + Math.floor(R() * 12);
      top = Math.max(124, Math.min(168, top + Math.floor((R() - 0.5) * 30)));
    }
    solids.push({ x, y: top, w: len - x + 40, h: H - top + 40 });
    const sp = 0.25 + n * 0.03, hp = 1 + Math.floor(n / 4), mons = [];
    const count = 3 + Math.min(n, 8);
    for (let i = 0; i < count; i++) {
      const t = TYPES[Math.floor(R() * TYPES.length)], mx = 200 + R() * (len - 400), gy = groundTopAt(mx, solids), fly = MT[t].fly;
      mons.push({ type: t, x: mx, y: fly ? gy - 50 - R() * 30 : gy - 12, w: 12, h: 12, vx: (R() < 0.5 ? -1 : 1) * sp, vy: 0, home: mx, homeY: fly ? gy - 60 : gy - 12, range: 40 + R() * 30, sp, hp, alive: true, t: 0, frozen: 0, hitBy: -1, hurt: 0 });
    }
    const kingLevel = n === LEVELS;
    const bt = kingLevel ? "king" : TYPES[(n - 1) % TYPES.length];
    const bgY = groundTopAt(len - 110, solids), bw = kingLevel ? 26 : 22, bh = kingLevel ? 34 : 22;
    const boss = { type: bt, boss: true, x: len - 110, y: bgY - bh, w: bw, h: bh, vx: -0.4, vy: 0, sp: 0.4 + n * 0.02, hp: kingLevel ? 16 : 3 + n, maxHp: kingLevel ? 16 : 3 + n, alive: true, t: 0, frozen: 0, hitBy: -1, hurt: 0, ground: false };
    return { n, len, solids, mons, boss, door: { x: len - 30, y: groundTopAt(len - 30, solids) - 34, w: 16, h: 34, open: false }, bossDead: false, cam: 0, shots: [], enemyShots: [], start: { x: 24, y: groundTopAt(24, solids) - 16 }, name: LEVELS_TXT[n - 1].name };
  }
  const newPlayer = lv => ({ x: lv.start.x, y: lv.start.y, w: 10, h: 16, vx: 0, vy: 0, ground: false, face: 1, inv: 0, atk: 0, atkId: 0, cool: 0, hp: 5, dead: 0, walk: 0, squash: 0 });
  function beginLevel(n) {
    state.level = n; L = build(n); P = newPlayer(L); state.screen = "play";
    state.banner = "LEVEL " + n + " · " + LEVELS_TXT[n - 1].name; state.bannerT = 150; SFX.banner();
  }
  function enterLevel(n) {
    const t = LEVELS_TXT[n - 1];
    startStory(t.pre.map(([s, tx]) => [s, tx, s === "K" ? "K" : "A"]), () => beginLevel(n));
  }

  /* ---------- physics and rules ---------- */
  function collide(e, axis) {
    let hit = false;
    for (const s of L.solids) {
      if (!overlap(e, s)) continue;
      hit = true;
      if (axis === "x") { if (e.vx > 0) e.x = s.x - e.w; else if (e.vx < 0) e.x = s.x + s.w; e.vx = 0; }
      else if (e.vy > 0) { if (!e.ground) e.squash = 6; e.y = s.y - e.h; e.vy = 0; e.ground = true; }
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
    P.hp--; P.inv = 90; P.vy = -3; P.vx = P.x > from ? 2 : -2; SFX.hurt(); burst(P.x + 5, P.y + 8, "#ff4f8b", 8);
    if (P.hp <= 0) { P.dead = 100; SFX.death(); }
  }
  function damageMon(m, dmg, kind, id) {
    if (!m.alive || m.hitBy === id) return;
    m.hitBy = id; m.hp -= dmg; m.hurt = 12;
    burst(m.x + 6, m.y + 6, MT[m.type].hi, 8);
    if (kind === "ice") m.frozen = 120;
    if (m.boss) SFX.boom(); else monsterSound(m.type);
    if (m.hp <= 0) {
      m.alive = false;
      if (m.boss) { L.bossDead = true; L.door.open = true; SFX.door(); burst(m.x + 10, m.y + 10, "#ffd23f", 30, 2.6); state.bossBeaten = true; grant(m.type); toast("The gate opened!"); }
      else { SFX.pop(); burst(m.x + 6, m.y + 6, MT[m.type].col, 14, 2); }
    }
  }
  function grant(type) {
    const ab = MT[type] ? MT[type].ab : "KING";
    if (!state.abilities.includes(ab)) state.abilities.push(ab);
    state.eq = ab; SFX.gain(); toast("Got the " + ab + " power!");
  }
  function update() {
    if (P.dead > 0) { P.dead--; if (P.dead === 0) { L = build(state.level); P = newPlayer(L); toast("Aawshrit gets up. Try again!"); } return; }
    if (P.inv > 0) P.inv--;
    if (P.atk > 0) P.atk--;
    if (P.cool > 0) P.cool--;
    if (P.squash > 0) P.squash--;
    if (pad.left) { P.vx = -1.5; P.face = -1; } else if (pad.right) { P.vx = 1.5; P.face = 1; } else P.vx = 0;
    if (edge("a") && P.ground) { P.vy = -5.6; SFX.jump(); P.squash = -6; }
    if (!pad.a && P.vy < 0) P.vy += G * 1.4;
    const wasGround = P.ground;
    physics(P);
    if (P.y > H + 20) { P.hp = 0; P.dead = 100; SFX.death(); }
    if (!wasGround && P.ground) SFX.land();
    if (P.vx !== 0 && P.ground) P.walk++;
    if (edge("b")) {
      const near = L.mons.find(m => m.alive && !m.boss && Math.abs(m.y - P.y) < 18 && (m.x - P.x) * P.face >= -6 && (m.x - P.x) * P.face <= 30);
      if (near) { near.alive = false; grant(near.type); SFX.eat(); burst(near.x + 6, near.y + 6, "#ffffff", 16, 2); }
      else if (state.eq && P.cool === 0) { L.shots.push({ id: ++hitSeq, x: P.x + (P.face > 0 ? P.w : -4), y: P.y + 6, vx: P.face * 3.4, type: state.eq, life: 90 }); P.cool = 24; SFX.shot(); }
      else if (P.atk === 0) { P.atk = 10; P.atkId = ++hitSeq; SFX.sword(); }
    }
    L.shots = L.shots.filter(s => {
      s.x += s.vx; s.life--;
      if (s.life <= 0) return false;
      for (const m of L.mons) if (m.alive && overlap({ x: s.x, y: s.y, w: 8, h: 8 }, m)) {
        if (s.type === "LEAF") P.hp = Math.min(5, P.hp + 1);
        damageMon(m, s.type === "FIRE" || s.type === "THUNDER" || s.type === "STONE" ? 2 : 1, s.type === "ICE" ? "ice" : "", s.id);
        return false;
      }
      if (L.boss.alive && overlap({ x: s.x, y: s.y, w: 8, h: 8 }, L.boss)) { damageMon(L.boss, 1, s.type === "ICE" ? "ice" : "", s.id); return false; }
      return true;
    });
    if (P.atk > 0) {
      const hb = { x: P.face > 0 ? P.x + P.w : P.x - 13, y: P.y + 1, w: 13, h: 13 };
      for (const m of L.mons) if (m.alive && overlap(hb, m)) damageMon(m, 1, "", P.atkId);
      if (L.boss.alive && overlap(hb, L.boss)) damageMon(L.boss, 1, "", P.atkId);
    }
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
    const b = L.boss;
    if (b.alive) {
      b.t++; if (b.hurt > 0) b.hurt--;
      if (b.frozen > 0) b.frozen--;
      else {
        b.vx = (P.x < b.x ? -1 : 1) * b.sp;
        physics(b);
        if (b.t % 120 === 0 && b.ground) b.vy = -4.5;
        if (b.t % 150 === 0) L.enemyShots.push({ x: b.x, y: b.y + 8, vx: P.x < b.x ? -1.3 : 1.3 });
      }
      if (!P.dead && overlap(P, b)) hurtPlayer(b.x);
    }
    L.enemyShots = L.enemyShots.filter(s => {
      s.x += s.vx;
      if (s.x < -10 || s.x > L.len + 10) return false;
      if (!P.dead && overlap({ x: s.x, y: s.y, w: 6, h: 6 }, P)) { hurtPlayer(s.x); return false; }
      return true;
    });
    if (L.door.open && overlap(P, L.door) && (edge("a") || edge("b"))) { SFX.door(); levelDone(); return; }
    L.cam = Math.max(0, Math.min(L.len - W, P.x - W / 2));
  }
  function levelDone() {
    const t = LEVELS_TXT[state.level - 1];
    const post = t.post.map(([s, tx]) => [s, tx, s === "K" ? "K" : "A"]);
    if (state.level === LEVELS) { startStory(END_TXT, () => { state.screen = "end"; stopBgm(); SFX.win(); }); return; }
    const n = state.level + 1;
    startStory(post, () => enterLevel(n));
  }

  /* ---------- story screen ---------- */
  function startStory(lines, next) { story = lines; storyI = 0; typed = 0; storyNext = next; state.screen = "story"; }
  function storyStep() {
    const line = story[storyI];
    if (typed < line[1].length) { typed = line[1].length; return; }
    if (storyI + 1 < story.length) { storyI++; typed = 0; SFX.blip(); }
    else { const nx = storyNext; story = null; SFX.beep(); nx(); }
  }

  /* ---------- drawing ---------- */
  // sprites are drawn in local units around the feet (0,0); "k" is the scale
  function hero(x, y, face, anim, atk, squash, dim) {
    c.save(); c.translate(Math.round(x) + 5, Math.round(y) + 16); c.scale(face * (1 + Math.max(0, -squash) * 0.02), 1 + squash * 0.02);
    if (dim) c.globalAlpha = 0.5;
    const sw = Math.sin(anim * 0.6);
    // cape (behind)
    c.fillStyle = grad(-14, 0, [[0, "#ff4d6d"], [1, "#9a1030"]]);
    c.beginPath(); c.moveTo(-3, -12); c.quadraticCurveTo(-9, -8 + sw, -8, -1 + sw); c.lineTo(-2, -3); c.closePath(); c.fill();
    // legs
    c.fillStyle = "#2a2f5a";
    c.fillRect(-4 + (sw > 0 ? 1 : 0), -5, 3, 5); c.fillRect(1 + (sw < 0 ? 1 : 0), -5, 3, 5);
    c.fillStyle = "#1b1020"; c.fillRect(-4 + (sw > 0 ? 1 : 0), -1, 4, 1); c.fillRect(1 + (sw < 0 ? 1 : 0), -1, 4, 1);
    // armour body
    c.fillStyle = grad(-12, -4, [[0, "#f0f4ff"], [0.6, "#b8c2dc"], [1, "#7e89a8"]]);
    rr(-5, -12, 10, 8, 2); c.fill(); c.strokeStyle = "#1b1020"; c.lineWidth = 1; c.stroke();
    c.fillStyle = "#ffd23f"; c.fillRect(-5, -6, 10, 1.5); // gold belt
    c.fillStyle = "#e4002b"; c.fillRect(-1, -10, 2, 3);  // crest
    // head
    c.fillStyle = "#ffd9b3"; c.beginPath(); c.arc(0, -17, 5.6, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "#5a3a1e"; c.beginPath(); c.arc(0, -17, 5.6, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(3, -15); c.lineTo(-3, -15); c.fill(); // brown hair
    c.fillStyle = "#c8c8d8"; c.beginPath(); c.arc(0, -19.5, 3.2, Math.PI * 1.1, Math.PI * 1.9); c.fill(); // helm rim
    c.fillStyle = "#e4002b"; c.beginPath(); c.moveTo(-1, -23); c.quadraticCurveTo(3, -26, 2, -22); c.lineTo(0, -21); c.fill(); // plume
    // eyes: big, shiny, Kirby-like
    c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(2, -16.5, 1.7, 2.2, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#1b1020"; c.beginPath(); c.arc(2.6, -16, 1.1, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ffffff"; c.fillRect(2.2, -17, 0.6, 0.6);
    c.fillStyle = "rgba(255,79,139,0.55)"; c.beginPath(); c.ellipse(3.6, -13.5, 1.2, 0.8, 0, 0, Math.PI * 2); c.fill();
    // sword
    const sx = 5, sy = atk ? -10 : -9, ex = atk ? 15 : 10, ey = atk ? -16 : -15;
    if (atk) { c.strokeStyle = "rgba(180,240,255,0.6)"; c.lineWidth = 4; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke(); }
    c.strokeStyle = "#f2f7ff"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    c.strokeStyle = "#ffd23f"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx - 1, sy + 1); c.lineTo(sx + 2, sy - 2); c.stroke();
    c.restore();
  }
  function girl(x, y, anim) {
    c.save(); c.translate(Math.round(x), Math.round(y));
    c.fillStyle = "#2a1830"; c.beginPath(); c.ellipse(0, -15, 8, 9, 0, 0, Math.PI * 2); c.fill();      // hair back
    c.fillStyle = grad(-6, 10, [[0, "#ffc1d9"], [1, "#e9579a"]]);
    c.beginPath(); c.moveTo(-6, -6); c.lineTo(6, -6); c.lineTo(9, 10); c.lineTo(-9, 10); c.closePath(); c.fill(); c.strokeStyle = "#1b1020"; c.lineWidth = 1; c.stroke(); // dress
    c.fillStyle = "#ffd9b3"; c.beginPath(); c.arc(0, -13, 5, 0, Math.PI * 2); c.fill(); c.stroke();          // face
    c.fillStyle = "#2a1830"; c.beginPath(); c.arc(0, -15.5, 5.2, Math.PI * 1.05, Math.PI * 1.95); c.fill();   // fringe
    c.fillStyle = "#ffd23f"; c.beginPath(); c.moveTo(-4, -18); c.lineTo(0, -21); c.lineTo(4, -18); c.closePath(); c.fill(); // tiara
    c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(-1.8, -13, 1.2, 1.5, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(1.8, -13, 1.2, 1.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#1b1020"; c.beginPath(); c.arc(-1.8, -12.8, 0.8, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(1.8, -12.8, 0.8, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(255,79,139,0.6)"; c.beginPath(); c.ellipse(-3, -10.5, 1.1, 0.7, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(3, -10.5, 1.1, 0.7, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#1b1020"; c.fillRect(-4, 10, 2, 2); c.fillRect(2, 10, 2, 2);
    c.restore();
  }
  function kingK(x, y, anim, scale = 1) {
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(scale, scale);
    c.fillStyle = grad(-20, 4, [[0, "#2a2033"], [1, "#0c0810"]]);
    c.beginPath(); c.moveTo(-12, -14); c.quadraticCurveTo(-18, 0, -14, 6); c.lineTo(14, 6); c.quadraticCurveTo(18, 0, 12, -14); c.closePath(); c.fill(); c.strokeStyle = "#1b1020"; c.stroke();
    c.fillStyle = "#7a2ca8"; c.fillRect(-14, 2, 28, 4);      // purple lining
    c.fillStyle = "#3b2a52"; c.beginPath(); c.ellipse(0, -18, 8, 10, 0, 0, Math.PI * 2); c.fill(); // robe top
    c.fillStyle = "#ffd9b3"; c.beginPath(); c.ellipse(0, -22, 6, 6.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "#2a2024"; c.beginPath(); c.moveTo(-5, -20); c.quadraticCurveTo(0, -10, 5, -20); c.quadraticCurveTo(3, -12, 0, -12); c.quadraticCurveTo(-3, -12, -5, -20); c.fill(); // beard
    c.fillStyle = "#2a2024"; c.beginPath(); c.moveTo(-6, -24); c.quadraticCurveTo(-7, -18, -5, -16); c.lineTo(-4, -22); c.fill();
    c.fillStyle = "#ffd23f"; c.fillRect(-7, -29, 14, 3);     // crown
    c.fillStyle = "#ffd23f"; c.beginPath(); c.moveTo(-7, -29); c.lineTo(-6, -35); c.lineTo(-3, -30); c.lineTo(0, -36); c.lineTo(3, -30); c.lineTo(6, -35); c.lineTo(7, -29); c.closePath(); c.fill();
    c.fillStyle = "#e4002b"; c.beginPath(); c.arc(0, -32, 1.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#e4002b"; c.beginPath(); c.arc(-2.6, -23, 1, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(2.6, -23, 1, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#1b1020"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-4.5, -25.5); c.lineTo(-1, -24.5); c.moveTo(4.5, -25.5); c.lineTo(1, -24.5); c.stroke();
    c.restore();
  }
  function monster(m, t) {
    const d = MT[m.type], boss = !!m.boss, s = boss ? (m.type === "king" ? 1 : 1.7) : 1;
    if (m.hurt && m.hurt % 4 < 2) return;
    c.save(); c.translate(Math.round(m.x) + m.w / 2, Math.round(m.y) + m.h / 2); c.scale(s, s);
    const bob = Math.sin(m.t / 10) * 0.8, outline = "#1b1020";
    if (m.type === "fire" || m.type === "leaf" && false) {
      const sq = 1 + Math.sin(m.t / 6) * 0.08;
      c.scale(1 / sq, sq);
      c.fillStyle = grad(-8, 6, [[0, d.hi], [0.4, d.col], [1, "#7a2010"]]);
      c.beginPath(); c.ellipse(0, bob, 8, 7, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = outline; c.lineWidth = 1; c.stroke();
      c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(-3, -3 + bob, 2.4, 1.6, -0.4, 0, Math.PI * 2); c.fill(); // shine
      c.fillStyle = outline; c.beginPath(); c.ellipse(-2.5, 0 + bob, 1.3, 1.9, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(2.5, 0 + bob, 1.3, 1.9, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ffe14d"; c.beginPath(); c.moveTo(-3, 5 + bob); c.lineTo(-1, 3 + bob); c.lineTo(1, 5 + bob); c.lineTo(3, 3 + bob); c.lineTo(3, 6 + bob); c.lineTo(-3, 6 + bob); c.fill();
    } else if (m.type === "ice" || m.type === "shadow" || m.type === "leaf") {
      const flap = Math.sin(m.t / 4) * 4;
      c.fillStyle = d.col; c.strokeStyle = outline; c.lineWidth = 1;
      c.beginPath(); c.moveTo(-4, 0); c.quadraticCurveTo(-14, -6 - flap, -12, 4); c.quadraticCurveTo(-8, 2, -4, 2); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(4, 0); c.quadraticCurveTo(14, -6 - flap, 12, 4); c.quadraticCurveTo(8, 2, 4, 2); c.fill(); c.stroke();
      if (m.type === "shadow") { c.beginPath(); c.moveTo(-7, 6); c.quadraticCurveTo(-4, 1 + bob, 0, 7); c.quadraticCurveTo(4, 1 + bob, 7, 6); c.lineTo(7, -6); c.quadraticCurveTo(0, -10, -7, -6); c.closePath(); c.fillStyle = grad(-10, 7, [[0, d.hi], [1, d.col]]); c.fill(); c.stroke(); }
      else { c.beginPath(); c.ellipse(0, bob, 5, 5, 0, 0, Math.PI * 2); c.fillStyle = d.col; c.fill(); c.stroke(); }
      c.fillStyle = m.type === "shadow" ? "#ffffff" : outline;
      c.beginPath(); c.arc(-2, -1 + bob, 1.4, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(2, -1 + bob, 1.4, 0, Math.PI * 2); c.fill();
      if (m.type === "leaf") { c.fillStyle = "#2c8a3a"; c.beginPath(); c.ellipse(0, -7 + bob, 3, 2, 0.5, 0, Math.PI * 2); c.fill(); }
    } else if (m.type === "thunder") {
      c.fillStyle = grad(-7, 7, [[0, "#fff6a0"], [1, d.col]]);
      c.beginPath(); c.ellipse(0, bob, 7, 6, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = outline; c.lineWidth = 1; c.stroke();
      c.fillStyle = outline; c.beginPath(); c.moveTo(-5, -4 + bob); c.lineTo(-7, -9 + bob); c.lineTo(-2, -6 + bob); c.fill(); c.beginPath(); c.moveTo(5, -4 + bob); c.lineTo(7, -9 + bob); c.lineTo(2, -6 + bob); c.fill();
      c.beginPath(); c.arc(-2.5, -1 + bob, 1.2, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(2.5, -1 + bob, 1.2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#ffffff"; c.lineWidth = 1; c.beginPath(); c.moveTo(-6, -8); c.lineTo(-3, -12); c.lineTo(-5, -14); c.stroke(); // spark
    } else if (m.type === "stone") {
      c.fillStyle = grad(-9, 9, [[0, d.hi], [1, "#5a5a68"]]);
      rr(-7, -9 + bob, 14, 18, 3); c.fill(); c.strokeStyle = outline; c.lineWidth = 1; c.stroke();
      c.strokeStyle = "#4a4a58"; c.beginPath(); c.moveTo(-4, -2 + bob); c.lineTo(0, 2 + bob); c.lineTo(4, -1 + bob); c.stroke();
      c.fillStyle = "#ffe14d"; c.fillRect(-4, -4 + bob, 2, 2); c.fillRect(2, -4 + bob, 2, 2);
    }
    c.restore();
  }
  function drawBackground(lv) {
    const pal = [["#8fd3ff", "#e8f7ff", "#78b86a", "#5c9a52"], ["#ffd9a0", "#fff4da", "#e6b463", "#c98e45"], ["#bfe8ff", "#eaf9ff", "#7fb0d6", "#5f8db5"], ["#c4b8ff", "#f0eaff", "#8a7bd1", "#6a5cae"], ["#b2f0c0", "#effff3", "#5fb86e", "#3f8a4e"], ["#4a3f7a", "#8c7fc0", "#3b3660", "#262246"], ["#b7bcc9", "#eef0f6", "#808a9e", "#5c6578"], ["#9fe6f0", "#eafcff", "#63b7c6", "#3e8f9e"], ["#7fa0ff", "#dfe8ff", "#506fc4", "#33509a"], ["#2e2748", "#6a5f99", "#2a2540", "#1b1830"], ["#a8d8ff", "#ffffff", "#9dc7f0", "#7aa6d6"], ["#1d1433", "#4a3d6e", "#2a1f3d", "#17112a"]][(lv.n - 1) % 12];
    c.fillStyle = grad(0, H, [[0, pal[0]], [1, pal[1]]]); c.fillRect(0, 0, W, H);
    // sun or moon
    c.fillStyle = lv.n % 2 ? "#fff6b0" : "#e8ecff"; c.beginPath(); c.arc(W - 46, 36, 16, 0, Math.PI * 2); c.fill();
    // clouds (slow)
    const camX = L ? L.cam : 0, cx = -(camX * 0.2) % 180;
    for (let i = -1; i < 4; i++) { const x = cx + i * 180; c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.ellipse(x + 40, 40, 26, 11, 0, 0, Math.PI * 2); c.ellipse(x + 62, 36, 22, 12, 0, 0, Math.PI * 2); c.ellipse(x + 84, 42, 20, 9, 0, 0, Math.PI * 2); c.fill(); }
    // far hills (parallax) and trees
    const fx = -(camX * 0.4);
    c.fillStyle = pal[2]; c.globalAlpha = 0.55;
    for (let i = -1; i < 8; i++) { const x = fx + i * 120; c.beginPath(); c.ellipse(x + 60, 150, 90, 46, 0, Math.PI, 0); c.fill(); }
    c.globalAlpha = 1;
    const nx = -(camX * 0.7);
    c.fillStyle = pal[3];
    for (let i = -1; i < 10; i++) { const x = nx + i * 90; c.beginPath(); c.ellipse(x + 40, 178, 70, 34, 0, Math.PI, 0); c.fill(); }
  }
  function drawTiles() {
    for (const s of L.solids) {
      if (s.x > L.cam + W + 10 || s.x + s.w < L.cam - 10) continue;
      if (s.plat) {
        c.fillStyle = grad(s.y, s.y + s.h, [[0, "#c98a4b"], [1, "#8a5a2b"]]); rr(s.x, s.y, s.w, s.h, 2); c.fill();
        c.strokeStyle = "rgba(60,30,10,0.5)"; c.lineWidth = 1; for (let x = s.x + 8; x < s.x + s.w; x += 9) { c.beginPath(); c.moveTo(x, s.y + 1); c.lineTo(x, s.y + s.h - 1); c.stroke(); }
        c.strokeStyle = "#1b1020"; c.lineWidth = 1; rr(s.x, s.y, s.w, s.h, 2); c.stroke();
        continue;
      }
      // dirt body with speckles, grass cap
      c.fillStyle = grad(s.y, H, [[0, "#9a6a3c"], [1, "#5c3c22"]]); c.fillRect(s.x, s.y + 4, s.w, s.h);
      for (let x = Math.floor(s.x); x < s.x + s.w; x += 6) for (let y = s.y + 8; y < H; y += 7) if (hash(x, y) > 0.82) { c.fillStyle = "rgba(40,20,8,0.35)"; c.fillRect(x, y, 2, 1); }
      c.fillStyle = grad(s.y, s.y + 10, [[0, "#8fe07a"], [1, "#4f9a46"]]); c.fillRect(s.x, s.y, s.w, 6);
      c.fillStyle = "#4f9a46";
      for (let x = s.x + 2; x < s.x + s.w; x += 9) c.fillRect(x, s.y - 2 + (hash(x, 3) > 0.5 ? 1 : 0), 3, 3);
      c.strokeStyle = "#1b1020"; c.lineWidth = 1; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x + s.w, s.y); c.stroke();
    }
    // the door
    const d = L.door;
    c.fillStyle = d.open ? grad(d.y, d.y + d.h, [[0, "#fff6b0"], [1, "#ffd23f"]]) : grad(d.y, d.y + d.h, [[0, "#8a5a2b"], [1, "#4a2e18"]]);
    c.beginPath(); c.moveTo(d.x, d.y + d.h); c.lineTo(d.x, d.y + 6); c.arc(d.x + d.w / 2, d.y + 6, d.w / 2, Math.PI, 0); c.lineTo(d.x + d.w, d.y + d.h); c.closePath(); c.fill();
    c.strokeStyle = "#1b1020"; c.lineWidth = 1.5; c.stroke();
    if (!d.open) { c.fillStyle = "#c8c8d8"; c.beginPath(); c.arc(d.x + d.w - 4, d.y + d.h / 2, 1.5, 0, Math.PI * 2); c.fill(); }
    if (d.open) { c.fillStyle = "rgba(255,240,150,0.35)"; c.beginPath(); c.arc(d.x + d.w / 2, d.y + d.h / 2, 22 + Math.sin(frameN / 8) * 3, 0, Math.PI * 2); c.fill(); }
  }
  function drawEffects() {
    for (const s of L.shots) {
      const col = colOf(s.type);
      c.fillStyle = col; c.globalAlpha = 0.35; c.beginPath(); c.arc(s.x + 4, s.y + 4, 8, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
      c.fillStyle = "#ffffff"; c.beginPath(); c.arc(s.x + 4, s.y + 4, 3, 0, Math.PI * 2); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(s.x + 4, s.y + 4, 2, 0, Math.PI * 2); c.fill();
    }
    for (const s of L.enemyShots) { c.fillStyle = "#2a1830"; c.beginPath(); c.arc(s.x + 3, s.y + 3, 3.5, 0, Math.PI * 2); c.fill(); c.strokeStyle = "#ff4f8b"; c.lineWidth = 1; c.stroke(); }
    for (const p of parts) { c.globalAlpha = Math.max(0, p.life / 30); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 2, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1;
  }
  const colOf = t => ({ FIRE: "#ff6a3d", ICE: "#8fe6ff", THUNDER: "#ffe14d", STONE: "#c0c0d0", LEAF: "#5fd46b", SHADOW: "#9a7bff" }[t] || "#fff");

  function drawLevel() {
    drawBackground(L);
    c.save(); c.translate(-Math.round(L.cam), 0);
    drawTiles();
    for (const m of L.mons) if (m.alive) monster(m, frameN);
    if (L.boss.alive) { if (L.boss.type === "king") kingK(L.boss.x + 12, L.boss.y + 34, frameN, 1.4); else monster(L.boss, frameN); }
    drawEffects();
    if (!(P.dead > 0 && P.dead % 10 < 5)) hero(P.x, P.y, P.face, P.walk, P.atk > 0, P.squash, P.inv > 0 && P.inv % 6 < 3);
    c.restore();
    drawHud();
  }
  function heart(x, y, full) {
    c.fillStyle = full ? grad(y - 6, y + 6, [[0, "#ff9ec0"], [1, "#e4002b"]]) : "#3a2a3a";
    c.beginPath(); c.moveTo(x, y + 4); c.bezierCurveTo(x - 9, y - 2, x - 5, y - 9, x, y - 4); c.bezierCurveTo(x + 5, y - 9, x + 9, y - 2, x, y + 4); c.fill();
    c.strokeStyle = "#1b1020"; c.lineWidth = 1; c.stroke();
  }
  function drawHud() {
    for (let i = 0; i < 5; i++) heart(14 + i * 16, 14, i < P.hp);
    // ability badge
    rr(W - 118, 6, 110, 18, 8); c.fillStyle = "rgba(20,10,30,0.6)"; c.fill();
    text(state.eq ? "B · " + state.eq : "B · sword", W - 12, 19, "#ffffff", "right", 10);
    text("LV " + state.level + " " + L.name, 14, 36, "#ffffff", "left", 10);
    if (L.boss.alive) {
      rr(W / 2 - 90, H - 22, 180, 14, 7); c.fillStyle = "rgba(20,10,30,0.7)"; c.fill();
      rr(W / 2 - 88, H - 20, 176 * Math.max(0, L.boss.hp / L.boss.maxHp), 10, 5); c.fillStyle = "#ff4f8b"; c.fill();
      text(L.boss.type === "king" ? "King Kirito" : LEVELS_TXT[state.level - 1].boss, W / 2, H - 27, "#ffffff", "center", 10);
    }
    if (state.toastT > 0) { rr(W / 2 - 110, 46, 220, 20, 9); c.fillStyle = "rgba(20,10,30,0.7)"; c.fill(); text(state.toast, W / 2, 60, "#ffffff", "center", 11); }
    if (state.bannerT > 0) {
      const k = Math.min(1, state.bannerT / 30, (150 - state.bannerT + 1) / 20);
      c.globalAlpha = Math.max(0, k);
      c.fillStyle = "rgba(20,10,30,0.8)"; c.fillRect(0, H / 2 - 16, W, 32);
      text(state.banner, W / 2, H / 2 + 5, "#ffd23f", "center", 14);
      c.globalAlpha = 1;
    }
  }
  // dialogue box with a speaker name and portrait; big readable text
  function drawDialogue() {
    const line = story[storyI], who = line[0];
    const names = { N: "Narrator", A: "Aawshrit", S: "Aishal", K: "King Kirito" };
    const bx = 8, by = H - 74, bw = W - 16, bh = 66;
    rr(bx, by, bw, bh, 10); c.fillStyle = "#fff6fb"; c.fill(); c.strokeStyle = "#1b1020"; c.lineWidth = 2; c.stroke();
    rr(bx + 8, by - 10, 96, 16, 6); c.fillStyle = who === "K" ? "#8e2a5e" : who === "S" ? "#ff8fb8" : who === "A" ? "#2a2f5a" : "#5c4b7a"; c.fill();
    text(names[who], bx + 14, by + 2, "#ffffff", "left", 10);
    c.font = "600 12px " + FONT; c.textAlign = "left"; c.textBaseline = "alphabetic";
    const shown = line[1].slice(0, typed), words = shown.split(" ");
    let row = "", y = by + 24;
    for (const w of words) {
      const test = row ? row + " " + w : w;
      if (c.measureText(test).width > bw - 20) { c.fillStyle = "#2b1a33"; c.fillText(row, bx + 10, y); y += 15; row = w; }
      else row = test;
    }
    c.fillStyle = "#2b1a33"; c.fillText(row, bx + 10, y);
    if (typed >= line[1].length && frameN % 40 < 24) { c.fillStyle = "#e4002b"; c.beginPath(); c.moveTo(bx + bw - 16, by + bh - 14); c.lineTo(bx + bw - 8, by + bh - 14); c.lineTo(bx + bw - 12, by + bh - 8); c.fill(); }
  }
  function drawStoryScene() {
    const line = story[storyI], scene = line[2] || "A";
    drawBackground({ n: 1 });
    if (scene.includes("A")) hero(scene.includes("S") ? 92 : 130, 170, 1, frameN, false, 0, false);
    if (scene.includes("S")) girl(scene.includes("K") ? 182 : 200, 150, frameN);
    if (scene.includes("K")) kingK(250, 170, frameN, 1.8);
    if (line[0] === "K") { c.fillStyle = "rgba(228,0,43,0.12)"; c.fillRect(0, 0, W, H); }
  }
  function drawTitle() {
    c.fillStyle = grad(0, H, [[0, "#1d1433"], [1, "#4a3d6e"]]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 50; i++) { c.fillStyle = "rgba(255,255,255," + (0.3 + hash(i, 2) * 0.6) + ")"; c.fillRect(hash(i, 1) * W, hash(i, 3) * 120, 1.5, 1.5); }
    c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(W - 60, 56, 22, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#3b2a6a"; c.fillRect(0, 150, W, 50); c.fillStyle = "#2a1f4d"; c.beginPath(); c.ellipse(60, 160, 120, 30, 0, Math.PI, 0); c.fill();
    text("AAWSHRIT'S", W / 2, 58, "#ffd23f", "center", 26, 900);
    text("QUEST", W / 2, 90, "#ffffff", "center", 30, 900);
    hero(W / 2 - 4, 150 + Math.sin(frameN / 15) * 2, 1, frameN, false, 0, false);
    const opts = ["New Game"].concat(loadSave() ? ["Continue"] : []);
    opts.forEach((o, i) => { const sel = i === state.titleSel; rr(W / 2 - 60, 110 + i * 22, 120, 18, 8); c.fillStyle = sel ? "#ff8fb8" : "rgba(20,10,30,0.6)"; c.fill(); text(o, W / 2, 123 + i * 22, sel ? "#1b1020" : "#fff", "center", 12); });
    text("A select · B back · ☰ menu", W / 2, H - 8, "#d8ccff", "center", 9, 700);
  }
  function drawMenu() {
    c.fillStyle = "rgba(10,5,20,0.65)"; c.fillRect(0, 0, W, H);
    rr(60, 30, 200, 140, 12); c.fillStyle = "#fff6fb"; c.fill(); c.strokeStyle = "#1b1020"; c.lineWidth = 2; c.stroke();
    if (state.menuMode === "inv") {
      text("INVENTORY", W / 2, 54, "#2b1a33", "center", 14);
      if (!state.abilities.length) text("No powers yet. Eat monsters!", 74, 80, "#2b1a33", "left", 11, 700);
      state.abilities.forEach((a, i) => text((i === state.invSel ? "▶ " : "   ") + a + (state.eq === a ? "  (equipped)" : ""), 74, 80 + i * 16, i === state.invSel ? "#e4002b" : "#2b1a33", "left", 12));
      text("A equip · B close", W / 2, 158, "#2b1a33", "center", 10, 700);
    } else {
      text("MENU", W / 2, 54, "#2b1a33", "center", 14);
      const opts = ["Save game", "Fast forward: " + (state.fast ? "on" : "off"), "Sound: " + (sfxOn ? "on" : "off"), "Back to game"];
      opts.forEach((o, i) => text((i === state.menuSel ? "▶ " : "   ") + o, 78, 80 + i * 18, i === state.menuSel ? "#e4002b" : "#2b1a33", "left", 12));
    }
  }

  /* ---------- menus ---------- */
  function updateTitle() {
    const opts = loadSave() ? 2 : 1;
    if (edge("down")) { state.titleSel = (state.titleSel + 1) % opts; SFX.blip(); }
    if (edge("up")) { state.titleSel = (state.titleSel + opts - 1) % opts; SFX.blip(); }
    if (edge("a") || edge("start")) {
      SFX.beep();
      if (state.titleSel === 1) { const s = loadSave(); state.abilities = s.abilities || []; state.eq = s.eq || null; enterLevel(s.level || 1); }
      else { state.abilities = []; state.eq = null; startStory(INTRO, () => enterLevel(1)); }
    }
  }
  function updateMenu() {
    if (state.menuMode === "inv") {
      if (edge("down")) state.invSel = Math.min(state.abilities.length - 1, state.invSel + 1);
      if (edge("up")) state.invSel = Math.max(0, state.invSel - 1);
      if (edge("a") && state.abilities.length) { state.eq = state.abilities[state.invSel]; SFX.beep(); }
      if (edge("b") || edge("select")) state.menuMode = null;
      return;
    }
    if (edge("down")) { state.menuSel = (state.menuSel + 1) % 4; SFX.blip(); }
    if (edge("up")) { state.menuSel = (state.menuSel + 3) % 4; SFX.blip(); }
    if (edge("a")) {
      SFX.beep();
      if (state.menuSel === 0) toast(save() ? "Game saved!" : "Could not save");
      if (state.menuSel === 1) state.fast = !state.fast;
      if (state.menuSel === 2) { sfxOn = !sfxOn; if (sfxOn) startBgm(); else stopBgm(); }
      if (state.menuSel === 3) { state.menuMode = null; state.screen = "play"; }
    }
    if (edge("b") || edge("start") || edge("menu")) { state.menuMode = null; state.screen = "play"; }
  }
  function updateEnd() { if (edge("a") || edge("b")) { stopBgm(); state.screen = "title"; } }

  /* ---------- main loop ---------- */
  function step() {
    if (state.screen === "title") updateTitle();
    else if (state.screen === "story") { if (edge("b") || edge("a")) storyStep(); }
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
    if (state.bannerT > 0) state.bannerT--;
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.08; if (--p.life <= 0) parts.splice(i, 1); }
    frameN++;
    for (const k in pad) prev[k] = pad[k];
    for (const k in latch) latch[k] = false;
  }
  function draw() {
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (state.screen === "title") drawTitle();
    else if (state.screen === "story") { drawStoryScene(); drawDialogue(); }
    else if (state.screen === "end") { drawBackground({ n: 1 }); text("THE END", W / 2, 90, "#ffd23f", "center", 30); text("Press A to return to the title", W / 2, 124, "#ffffff", "center", 12); }
    else if (P && L) {
      drawLevel();
      if (state.screen === "menu") drawMenu();
      if (state.screen === "pause") { c.fillStyle = "rgba(10,5,20,0.55)"; c.fillRect(0, 0, W, H); text("PAUSED", W / 2, 96, "#ffffff", "center", 22); text("START to continue", W / 2, 122, "#ffffff", "center", 12); }
      if (P.dead > 0) { c.fillStyle = "rgba(10,5,20,0.45)"; c.fillRect(0, 0, W, H); text("Aawshrit fell...", W / 2, 96, "#ffffff", "center", 20); }
    }
  }
  function loop(now) {
    if (!active) return;
    acc += Math.min(100, now - (last || now)); last = now;
    const times = state.fast && state.screen === "play" ? 2 : 1;
    while (acc >= STEP) { for (let i = 0; i < times; i++) step(); acc -= STEP; }
    draw();
    raf = requestAnimationFrame(loop);
  }
  function start() { active = true; state.screen = "title"; state.titleSel = 0; state.menuSel = 0; last = 0; acc = 0; audioUnlock(); raf = requestAnimationFrame(loop); }
  function stop() { active = false; cancelAnimationFrame(raf); stopBgm(); }
  window.RETRO = { start, stop };
})();
