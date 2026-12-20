/* AAWSHRIT: THE KINGDOM OF ASHES — content.
   The catalog (monsters, powers, bosses), the story scripts, and the level registry.
   Only Level 1 is defined now. Later levels are added with K.defineLevel(...) and need no engine changes. */
(function () {
  const K = (window.KINGDOM = window.KINGDOM || {});

  /* ---------- powers Aawshrit can copy ---------- */
  K.ABILITIES = {
    FIRE: { name: "Fireball", icon: "fireIcon", color: "#ff6a3d", desc: "Hurl a fireball. Ember monsters become fire-proof, and bosses take more damage." },
  };

  /* ---------- monsters ---------- */
  // ai: walk | hop | fly. ability: what you get when you inhale it (null = cannot be inhaled)
  K.MONSTERS = {
    mossling: { name: "Mossling", sprite: "mossling", pal: "mossling", ai: "walk", hp: 1, speed: 0.35, contact: 1, ability: null, sound: "mosslingGrunt", death: "monsterDeath" },
    emberSlime: { name: "Ember Slime", sprite: "emberSlime", pal: "emberSlime", ai: "hop", hp: 1, speed: 0.5, contact: 1, ability: "FIRE", sound: "emberSlimeBloop", death: "monsterDeath" },
    emberBat: { name: "Ember Bat", sprite: "emberBat", pal: "emberBat", ai: "fly", hp: 1, speed: 0.6, contact: 1, ability: "FIRE", sound: "emberBatFlap", death: "monsterDeath" },
  };

  /* ---------- story scripts ---------- */
  // each line: bg (scene), who (speaker), text, optional cast [{c:'A'|'S'|'K'|'M', x, face}], optional fx
  K.STORY_INTRO = [
    { bg: "meadow", cast: [{ c: "A", x: 96, face: 1 }, { c: "S", x: 150, face: -1 }], who: "Narrator", text: "The kingdom of Lumera was at peace. Golden fields rolled all the way to the mountains, and people sang in the markets." },
    { bg: "meadow", cast: [{ c: "A", x: 96, face: 1 }, { c: "S", x: 150, face: -1 }], who: "Aishal", text: "Aawshrit! Race you to the old oak tree!" },
    { bg: "meadow", cast: [{ c: "A", x: 96, face: 1 }, { c: "S", x: 150, face: -1 }], who: "Aawshrit", text: "Careful, Aishal. You always run before you look." },
    { bg: "meadow", cast: [{ c: "A", x: 96, face: 1 }, { c: "S", x: 150, face: -1 }], who: "Narrator", text: "Then the birds stopped singing, and the sky began to turn grey." },
    { bg: "dusk", cast: [{ c: "M", x: 40 }, { c: "M", x: 70 }, { c: "M", x: 260 }, { c: "K", x: 240, face: -1 }], who: "Narrator", text: "A black storm rolled over the hills. An army of monsters marched out of it, led by a king on a dark horse." },
    { bg: "dusk", cast: [{ c: "K", x: 200, face: -1 }], who: "King Kirito", text: "Kneel, knight. This kingdom is mine now, and so is the princess." },
    { bg: "dusk", cast: [{ c: "A", x: 96, face: 1 }, { c: "S", x: 60, face: 1 }], who: "Aawshrit", text: "Never! Stay behind me, Aishal!" },
    { bg: "storm", shake: true, cast: [{ c: "K", x: 180, face: -1 }, { c: "S", x: 210, face: 1 }], who: "King Kirito", text: "The princess will make a fine queen of ashes." },
    { bg: "storm", cast: [{ c: "S", x: 210, face: 1 }], who: "Aishal", text: "Aawshrit! Help me!" },
    { bg: "storm", flash: true, cast: [], who: "Narrator", text: "Lightning split the sky. Kirito swept Aishal onto his horse, and the army vanished into the storm." },
    { bg: "storm", cast: [{ c: "A", x: 150, face: 1 }], who: "Aawshrit", text: "AISHAL!" },
    { bg: "storm", shake: true, cast: [{ c: "A", x: 150, face: 1 }], who: "Narrator", text: "The wind hit Aawshrit like a wall. The ground gave way, and he fell into the dark." },
    { bg: "wake", cast: [{ c: "A", x: 150, face: 1 }], who: "Narrator", text: "When he opened his eyes, the rain had stopped. Ash drifted through the trees of an unknown forest." },
    { bg: "wake", cast: [{ c: "A", x: 150, face: 1 }], who: "Aawshrit", text: "Where am I? Aishal? Aishal, where are you?" },
    { bg: "wake", cast: [{ c: "A", x: 150, face: 1 }], who: "Narrator", text: "Somewhere beyond these trees, Kirito is taking her to the Kingdom of Ashes. Aawshrit gets up and starts to walk." },
    { bg: "wake", cast: [{ c: "A", x: 150, face: 1 }], who: "Narrator", text: "TIP: Hold B next to a monster to inhale it. Eat it, and you copy its power. Tap B to use that power." },
  ];

  K.STORY_BOSS_END = [
    { bg: "forest", cast: [{ c: "A", x: 150, face: 1 }], who: "Narrator", text: "The Ashroot Guardian crumbles into embers. Its ember heart flickers once, then goes out." },
    { bg: "vision", cast: [{ c: "S", x: 160, face: 1 }], who: "Aishal", text: "Aawshrit... keep going. The tower is far, but I believe in you." },
    { bg: "forest", cast: [{ c: "A", x: 150, face: 1 }], who: "Narrator", text: "A stone door opens in the ground. Beyond it the road leads toward Kirito's tower." },
  ];

  /* ---------- the level registry ---------- */
  K.levels = [];
  K.defineLevel = def => { K.levels.push(def); return def; };

  /* ---------- Level 1: The Forgotten Forest ---------- */
  K.defineLevel({
    id: 1,
    name: "The Forgotten Forest",
    sky: "forest",
    music: "forest",
    bossMusic: "boss",
    width: 1000,
    start: { x: 24, y: 136 },
    // ground segments: [x from, x to, top y]. Gaps between segments are pits that must be jumped.
    ground: [[0, 250, 150], [280, 470, 146], [500, 690, 150], [720, 1000, 150]],
    // solid log platforms you can land on: [x, y, width]
    platforms: [[330, 112, 48], [560, 108, 40], [600, 126, 36]],
    // tall trunks and rocks in the foreground (decoration only, no collision)
    props: [[120, "rock"], [205, "flower"], [390, "mushroom"], [455, "rock"], [640, "flower"], [700, "mushroom"], [760, "rock"]],
    // monsters placed on the level
    spawns: [
      { type: "mossling", x: 190, y: 138 },
      { type: "emberBat", x: 380, y: 92 },
      { type: "emberSlime", x: 430, y: 134 },
      { type: "mossling", x: 560, y: 138 },
      { type: "emberSlime", x: 620, y: 118 },
      { type: "emberBat", x: 650, y: 96 },
    ],
    // the boss arena starts here; the fight begins when Aawshrit walks past the trigger
    arena: { x: 760, trigger: 740 },
    boss: {
      type: "guardian", name: "ASHROOT GUARDIAN", hp: 12, x: 860, y: 150,
      // attack patterns cycle: stomp (ground shock after a jump), spit (3 fireballs), roots (spikes under you)
      patterns: ["stomp", "spit", "roots"],
      intro: "The Ashroot Guardian wakes. Its roots tear through the ground, and its ember heart burns red.",
    },
    door: { x: 948, y: 118, w: 16, h: 32 },
    lines: {
      intro: "Lumera's oldest forest. Its trees are blackened, and the monsters here have ember hearts.",
    },
  });

  K.STORY_CAST = {
    A: { name: "Aawshrit" }, S: { name: "Aishal" }, K: { name: "King Kirito" }, M: { name: "Army" },
  };
})();
