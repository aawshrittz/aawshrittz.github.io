/* Osaragi page. Standalone: does not use the Reze site's scripts.
   To add a manga page, add an object to SLIDES below. */
(() => {
  /* ---------- your manga pages (edit these) ---------- */
  const SLIDES = [
    { caption: "Page 1: the opening panel. Art coming soon." },
    { caption: "Page 2: a quiet moment in the classroom." },
    { caption: "Page 3: the first fight. Work in progress." },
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
    setTimeout(() => setMode(next), reduce ? 0 : 350);
  });

  /* ---------- manga pages ---------- */
  let i = 0;
  const dots = $("#dots");
  SLIDES.forEach((_, n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Page ${n + 1}`);
    b.addEventListener("click", () => show(n));
    dots.appendChild(b);
  });

  function show(n) {
    i = (n + SLIDES.length) % SLIDES.length;
    $("#slideNum").textContent = `${i + 1} / ${SLIDES.length}`;
    $("#slideCap").textContent = SLIDES[i].caption;
    [...dots.children].forEach((d, k) => d.setAttribute("aria-current", k === i ? "true" : "false"));
  }

  $("#prev").addEventListener("click", () => show(i - 1));
  $("#next").addEventListener("click", () => show(i + 1));
  show(0);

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
