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
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  $("#year").textContent = new Date().getFullYear();

  /* ---------- falling petals ---------- */
  const petals = $("#petals");
  if (!reduce) {
    const glyphs = ["🌸", "🌷", "✿", "❀"];
    for (let i = 0; i < 24; i++) {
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

  /* ---------- cute <-> killer ---------- */
  const pin = $("#pin"), label = $("#pinLabel"), slash = document.querySelector(".slash");
  const lede = $("#lede");
  const LEDE = {
    cute: "Hi, I'm Aawshrit. I like flowers, code, and drawing stories. Pull the pin and see the other side.",
    killer: "Hm. You pulled it. Now you see the sharp side. Pull it again and I'll be sweet.",
  };
  const TITLE = { cute: "Sweet on the outside.", killer: "Sharp on the inside." };
  const LABEL = { cute: "pull the pin ♡", killer: "pull it back ♡" };

  function setMode(mode) {
    root.dataset.mode = mode;
    label.textContent = LABEL[mode];
    lede.textContent = LEDE[mode];
    document.querySelector(".hero__title span").textContent = TITLE[mode];
  }

  pin.addEventListener("click", () => {
    const next = root.dataset.mode === "killer" ? "cute" : "killer";
    pin.classList.remove("is-shaking");
    void pin.offsetWidth; // restart the shake
    pin.classList.add("is-shaking");
    if (!reduce) {
      slash.classList.remove("is-on");
      void slash.offsetWidth;
      slash.classList.add("is-on");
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

  /* fade in when arriving from the Reze page */
  document.body.classList.add("enter");
})();
