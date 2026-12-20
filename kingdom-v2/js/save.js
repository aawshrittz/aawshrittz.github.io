/* KINGDOM v2 — save data in the browser (localStorage). Progress is written at checkpoints:
   chests, cracked walls, talking to NPCs, drinking potions, defeating a boss and reaching the door. */
(function () {
  const KV = window.KV;
  const KEY = "kingdom-v2-save";
  const fresh = () => ({ v: 2, level: 1, abilities: [], equipped: null, bosses: [], completed: [], monsters: 0, potions: 0, maxHp: 5, swordLevel: 1, opened: [], broken: [], talked: [], saved: "" });
  KV.save = {
    fresh,
    load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } },
    write(patch) {
      const s = Object.assign(fresh(), this.load() || {}, patch || {});
      s.saved = new Date().toISOString();
      try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
    },
    erase() { try { localStorage.removeItem(KEY); } catch (e) {} },
  };
})();
