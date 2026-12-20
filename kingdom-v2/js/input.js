/* KINGDOM v2 — input. Keyboard and on-screen GBA-style buttons feed the same state. */
(function () {
  const KV = window.KV;
  const KEYMAP = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", KeyZ: "a", KeyX: "b", Enter: "start", ShiftLeft: "select", ShiftRight: "select", KeyM: "menu" };
  const held = {}, touch = {}, prev = {}, latch = {};
  const isHeld = k => !!(held[k] || touch[k]);

  window.addEventListener("keydown", e => {
    const k = KEYMAP[e.code]; if (!k) return;
    e.preventDefault();
    if (!held[k]) latch[k] = true;
    held[k] = true;
  });
  window.addEventListener("keyup", e => { const k = KEYMAP[e.code]; if (k) { e.preventDefault(); held[k] = false; } });

  document.querySelectorAll("[data-k]").forEach(el => {
    const k = el.dataset.k;
    el.addEventListener("pointerdown", e => { e.preventDefault(); if (!touch[k]) latch[k] = true; touch[k] = true; });
    const off = () => { touch[k] = false; };
    el.addEventListener("pointerup", off); el.addEventListener("pointerleave", off); el.addEventListener("pointercancel", off);
  });

  KV.input = {
    down: isHeld,                                  // held this frame
    just: k => !!latch[k],                         // pressed since the last frame
    update() { for (const k in latch) prev[k] = latch[k]; for (const k in latch) latch[k] = false; },
  };
})();
