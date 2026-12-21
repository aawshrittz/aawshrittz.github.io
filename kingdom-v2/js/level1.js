/* KINGDOM v2 — Level 1: The Forgotten Forest, in logical screen coordinates.
   The layout is the v1 design, scaled to the v2 screen (x * 1.5, y * 1.4). Nothing has been removed. */
(function () {
  const KV = window.KV;
  const SX = 1.5, SY = 1.4;
  const src = KV.content.level1;
  const sx = x => Math.round(x * SX), sy = y => Math.round(y * SY);
  KV.level1 = {
    id: src.id, name: src.name, music: src.music, bossMusic: src.bossMusic,
    width: sx(src.width), height: KV.H,
    start: { x: sx(src.start.x), y: sy(src.start.y) },
    ground: src.ground.map(([a, b, y]) => [sx(a), sx(b), sy(y)]),
    platforms: src.platforms.map(([x, y, w]) => [sx(x), sy(y), sx(w)]),
    props: src.props.map(([x, kind]) => [sx(x), kind]),
    npcs: src.npcs.map(n => ({ id: n.id, x: sx(n.x), y: sy(n.y) })),
    chests: src.chests.map(c => ({ id: c.id, x: sx(c.x), y: sy(c.y), item: c.item, secret: !!c.secret })),
    cracks: src.cracks.map(c => ({ id: c.id, x: sx(c.x), y: sy(c.y), w: sx(c.w), h: sy(c.h) })),
    cave: { x0: sx(src.cave.x0), x1: sx(src.cave.x1) },
    // the same spawn points as before; each one now holds a Sheet A monster, in this order
    spawns: src.spawns.map((s, i) => ({ type: ["slime", "goblin", "skeleton", "wolf", "bat", "dark_monster", "stone_golem", "elite_knight", "goblin", "skeleton"][i % 10], x: sx(s.x), y: sy(s.y) })),
    arena: { x: sx(src.arena.x), trigger: sx(src.arena.trigger) },
    boss: { type: "boss_dark_knight", name: src.boss.name, hp: src.boss.hp, x: sx(src.boss.x), y: sy(src.boss.y), patterns: ["stomp", "volley", "dive"], intro: src.boss.intro },
    door: { x: sx(src.door.x), y: sy(src.door.y), w: sx(src.door.w), h: sy(src.door.h) },
  };
})();
