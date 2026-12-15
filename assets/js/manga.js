/* Manga layer: the panel wipe between pages, sakura petals and sparkles.
   The CSS for every effect lives in manga.css. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wipe = document.createElement("div");
  wipe.className = "page-wipe";
  wipe.setAttribute("aria-hidden", "true");
  document.body.appendChild(wipe);

  // Arriving on a page: the ink panel slides away, unless the home page intro is covering the screen.
  if (!reduce && !document.getElementById("intro")) wipe.classList.add("enter");

  // Page changes are handled by router.js, which drives this wipe through window.Wipe.
  const cover = () => new Promise(done => {
    wipe.classList.remove("enter");
    wipe.classList.add("go");
    setTimeout(done, reduce ? 0 : 420);
  });
  const reveal = () => {
    wipe.classList.remove("go");
    if (reduce) return;
    void wipe.offsetWidth; // restart the animation
    wipe.classList.add("enter");
  };
  window.Wipe = { cover, reveal };

  // Back/forward cache can restore a page that was mid-wipe.
  addEventListener("pageshow", e => {
    if (!e.persisted) return;
    wipe.classList.remove("go", "enter");
  });
  /* Sakura petals drift down over the page. Off for reduced motion. */
  if (!reduce) {
    const petals = document.createElement("div");
    petals.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 14; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      p.style.setProperty("--x", Math.random() * 100 + "vw");
      p.style.setProperty("--t", (9 + Math.random() * 8) + "s");
      p.style.setProperty("--d", (-Math.random() * 14) + "s");
      p.style.setProperty("--drift", (Math.random() * 120 - 60) + "px");
      petals.appendChild(p);
    }
    document.body.appendChild(petals);
  }
  /* Sparkles trail the pointer on mouse and pen. Off for reduced motion and touch. */
  if (!reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const glyphs = ["✦", "♡", "✧", "★"];
    let last = 0, n = 0;
    addEventListener("pointermove", e => {
      const now = performance.now();
      if (now - last < 70) return;
      last = now;
      const s = document.createElement("span");
      s.className = "sparkle";
      s.setAttribute("aria-hidden", "true");
      s.textContent = glyphs[n++ % glyphs.length];
      s.style.left = e.clientX + "px";
      s.style.top = e.clientY + "px";
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 800);
    }, { passive: true });
  }
})();
