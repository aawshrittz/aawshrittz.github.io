/* Osaragi page. Standalone: does not use the Reze site's scripts.
   To add a chapter, add an object to CHAPTERS below. */
(() => {
  /* ---------- your chapters (edit these). Newest first. ---------- */
  const CHAPTERS = [
    { no: 1, title: "The first chapter", date: "2026-12-15", excerpt: "A short summary of this chapter goes here.", cover: "" },
    { no: 2, title: "A quiet day", date: "2026-12-14", excerpt: "Another short summary goes here.", cover: "" },
  ];

  const $ = s => document.querySelector(s);
  const body = document.body;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  $("#year").textContent = new Date().getFullYear();
  $("#year2").textContent = new Date().getFullYear();

  /* ---------- falling petals ---------- */
  const petals = $("#petals");
  if (!reduce) {
    const glyphs = ["🌸", "🌷", "✿", "❀"];
    for (let i = 0; i < 22; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      p.textContent = glyphs[i % glyphs.length];
      p.style.left = Math.random() * 100 + "vw";
      p.style.setProperty("--drift", (Math.random() * 120 - 60) + "px");
      p.style.animationDuration = (9 + Math.random() * 9) + "s";
      p.style.animationDelay = (-Math.random() * 15) + "s";
      petals.appendChild(p);
    }
  }

  /* ---------- companion: cycles through the poses ---------- */
  // Normal poses (row 1) while sweet, weapon poses (row 2) after the pin.
  // The head is not a separate layer, so the "turn" is the poses cycling.
  const NORMAL_SEQ = [1, 2, 1, 3, 2, 1, 4, 1];
  const WEAPON_SEQ = [1, 2, 3, 2];
  const companion = $("#companionImg");
  let step = 0, companionTimer = null;

  function companionTick() {
    const killer = body.dataset.mode === "killer";
    const seq = killer ? WEAPON_SEQ : NORMAL_SEQ;
    const n = seq[step % seq.length];
    step++;
    const src = `assets/img/osaragi/pose/${killer ? "weapon" : "normal"}-${n}.png`;
    companion.classList.add("swap");
    setTimeout(() => { companion.src = src; companion.classList.remove("swap"); }, 180);
    companionTimer = setTimeout(companionTick, killer ? 1800 : 1500);
  }
  function refreshCompanion() {
    clearTimeout(companionTimer);
    step = 0;
    if (reduce) {
      companion.src = `assets/img/osaragi/pose/${body.dataset.mode === "killer" ? "weapon" : "normal"}-1.png`;
      return;
    }
    companionTick();
  }
  refreshCompanion();

  /* ---------- sweet <-> sharp, switched by the pin ---------- */
  const pin = $("#pin"), pinLabel = $("#pinLabel"), slash = $("#slash");
  const TEXT = {
    cute: {
      title: "Sweet on the outside.",
      lede: "Hi, I'm Aawshrit. I like flowers, code, and drawing stories. Pull the pin and see the other side.",
      label: "pull the pin",
      bubble: "Kawaii? Yes. Harmless? Pull the pin and find out.",
      sfx: "キラ",
    },
    killer: {
      title: "Sharp on the inside.",
      lede: "Hm. You pulled it. Now you see the sharp side. Pull it again and I'll be sweet.",
      label: "pull it back",
      bubble: "Don't look at me like that. Pull it again if you dare.",
      sfx: "ザン",
    },
  };

  function setMode(mode) {
    const t = TEXT[mode];
    body.dataset.mode = mode;
    $("#heroTitle").textContent = t.title;
    $("#lede").textContent = t.lede;
    pinLabel.textContent = t.label;
    $("#bubbleText").textContent = t.bubble;
    $("#sfx").textContent = t.sfx;
  }

  pin.addEventListener("click", () => {
    const next = body.dataset.mode === "killer" ? "cute" : "killer";
    pin.classList.remove("is-shaking");
    void pin.offsetWidth; // restart the shake
    pin.classList.add("is-shaking");
    if (!reduce) {
      slash.classList.remove("is-on");
      void slash.offsetWidth;
      slash.classList.add("is-on");
    }
    if (!reduce) {
      body.classList.remove("girl-flip");
      void body.offsetWidth; // restart the twitch
      body.classList.add("girl-flip");
      // remove it after the twitch, or its one-off animation would freeze the idle loop
      setTimeout(() => body.classList.remove("girl-flip"), 600);
    }
    setTimeout(() => { setMode(next); refreshCompanion(); }, reduce ? 0 : 350);
  });

  /* ---------- chapters ---------- */
  const grid = $("#chapterGrid");
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  grid.innerHTML = CHAPTERS.map(c => `
    <article class="chapter-card reveal">
      <div class="chapter-card__cover">${c.cover ? `<img src="${esc(c.cover)}" alt="" loading="lazy">` : `<span>${String(c.no).padStart(2, "0")}</span>`}</div>
      <div class="chapter-card__body">
        <p class="chapter-card__meta">Chapter ${c.no} · ${esc(c.date)}</p>
        <h3>${esc(c.title)}</h3>
        <p>${esc(c.excerpt)}</p>
      </div>
    </article>`).join("");

  /* ---------- scroll reveal (same as the home page) ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: .15, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  /* ---------- header shadow on scroll ---------- */
  const nav = document.querySelector(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 30);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
