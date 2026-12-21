/* KINGDOM v2 — configuration, art direction and the asset manifest.
   Gameplay never refers to an image file directly. It asks for a texture key, and the manifest decides
   which file (or marked placeholder) provides it. Replace a manifest entry to swap artwork. */
(function () {
  const KV = (window.KV = window.KV || {});

  KV.W = 480;            // logical screen width
  KV.H = 270;            // logical screen height
  KV.GROUND = 210;       // standing line for the flat ground
  KV.GRAVITY = 1200;     // px/s^2

  // Art direction: painterly anime fantasy, warm dusk palette, dark violet shadows, gold highlights.
  KV.PALETTE = {
    ink: 0x1b1024, panel: 0x2a1838, edge: 0xf2d7ff, gold: 0xffd23f, pink: 0xff8fb8,
    ember: 0xff6a3d, sky: [0x8fd3ff, 0xffe9c8], forest: 0x3f7a3a, dirt: 0x6e4a2a, moss: 0x6fae4f,
    cave: 0x17111f, crack: 0x5c5468,
  };

  // Asset specifications for artists. Every generated sheet must follow these.
  KV.ART_SPEC = {
    characters: "Original 2D anime-style characters. Side view facing right. Consistent outfit and colours across every frame. Plain solid background (green #00FF00 or flat light grey) so it can be keyed out.",
    heroHeight: "Source frames about 600 px tall. Displayed about 42 logical px tall.",
    states: ["idle", "run", "jump", "fall", "attack", "hurt", "inhale", "eat"],
    backgrounds: "Layered parallax: sky, far hills, mid trees, near trees, foreground. Each layer 1600 px wide and tileable.",
  };

  // The manifest. kind: "image" (a real file) or "placeholder" (a marked stand-in drawn in code).
  KV.MANIFEST = {
    hero_idle: { kind: "image", file: "art/hero/idle.png", note: "ORIGINAL LOW-RES FRAME. Temporary until the generated sheet is ready." },
    hero_run1: { kind: "image", file: "art/hero/run1.png", note: "ORIGINAL LOW-RES FRAME. Used by the title and story portraits." },
    // Aawshrit's animated sprite sheet, sliced from the artist's sheet (see art/aawshrit/aawshrit_sheet.json)
    // Aawshrit (black-jacket swordsman, from the artist's sheet B). Frame map reviewed and approved:
    // idle 24,25,26 · run 1-4 · attack 30,32 (body) · hurt 22 (provisional) · jump 19 (TEMPORARY, not airborne) · dead 23
    aawshrit_sheet: { kind: "sheet", file: "art/aawshrit_b/aawshrit_b_sheet_v3.png", frameWidth: 96, frameHeight: 96,
      anims: { idle: [0, 1, 2], run: [3, 4, 5, 6], attack: [7, 8], hurt: [9], jump: [10], dead: [11] },
      note: "Aawshrit. Replace with a generated sheet when available." },
    // the complete sword arc, kept separate from the body so it can be shown and faded on its own
    sword_arc: { kind: "image", file: "art/aawshrit_b/trails/trail_33.png", note: "Sword trail effect layer." },
    // everything below is a PLACEHOLDER drawn in code until artwork is generated
    aishal: { kind: "placeholder", note: "PLACEHOLDER: Aishal. Replace with generated sprite sheet." },
    kirito: { kind: "placeholder", note: "PLACEHOLDER: King Kirito. Replace with generated sprite sheet." },
    maro: { kind: "placeholder", note: "PLACEHOLDER: Warden Maro NPC." },
    mossling: { kind: "placeholder", note: "PLACEHOLDER: Mossling enemy." },
    emberSlime: { kind: "placeholder", note: "PLACEHOLDER: Ember Slime enemy." },
    emberBat: { kind: "placeholder", note: "PLACEHOLDER: Ember Bat enemy." },
    guardian: { kind: "placeholder", note: "PLACEHOLDER: Ashroot Guardian boss." },
    chest: { kind: "placeholder", note: "PLACEHOLDER: treasure chest." },
    fireball: { kind: "placeholder", note: "PLACEHOLDER: fireball projectile." },
  };
})();
