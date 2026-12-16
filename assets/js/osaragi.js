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

  /* ---------- sweet <-> sharp, switched by the pin ---------- */
  const pin = $("#pin"), pinLabel = $("#pinLabel"), slash = $("#slash");
  const TEXT = {
    cute: {
      title: "Sweet on the outside.",
      lede: "Hi, I'm Aawshrit. I like flowers, code, and drawing stories. Pull the pin and see the other side.",
      label: "pull the pin",
      sfx: "キラ",
    },
    killer: {
      title: "Sharp on the inside.",
      lede: "Hm. You pulled it. Now you see the sharp side. Pull it again and I'll be sweet.",
      label: "pull it back",
      sfx: "ザン",
    },
  };

  /* ---------- speech bubble: lines type out, one after another ---------- */
  const SPEECH = {
    cute: [
      "Hi, I'm Osaragi. Sweet, right?",
      "Aawshrit drew me. Don't tell him I said that.",
      "His chapters are just below. Go on, read one.",
      "I like flowers and quiet afternoons.",
      "Pull the pin, if you want to see what I'm hiding… ♡",
    ],
    killer: [
      "…you pulled it. Now you see me.",
      "I'm still smiling. Mostly.",
      "Don't move. I'm watching.",
      "I like this side better, honestly.",
      "Pull it again if you want me sweet back.",
    ],
  };
  const bubbleText = $("#bubbleText");
  let speechMode = null, speechLine = 0, speechTimer = null, typeTimer = null;

  function typeLine(text) {
    clearInterval(typeTimer);
    bubbleText.textContent = "";
    let k = 0;
    typeTimer = setInterval(() => {
      k++;
      bubbleText.textContent = text.slice(0, k);
      if (k >= text.length) clearInterval(typeTimer);
    }, reduce ? 0 : 38);
  }
  function nextLine() {
    const lines = SPEECH[speechMode];
    typeLine(lines[speechLine % lines.length]);
    speechLine++;
    speechTimer = setTimeout(nextLine, reduce ? 6000 : 4200);
  }
  function startSpeech(mode) {
    clearTimeout(speechTimer);
    speechMode = mode;
    speechLine = 0;
    nextLine();
  }

  // Start on the same side as the site theme: dark (night) opens sharp, so the song matches Reze.
  const START = (() => { try { return localStorage.getItem("theme") === "night" ? "killer" : "cute"; } catch { return "cute"; } })();
  setMode(START);

  function setMode(mode) {
    const t = TEXT[mode];
    body.dataset.mode = mode;
    // the pin also sets the site theme (sharp = night, sweet = paper), so the Reze page matches
    const theme = mode === "killer" ? "night" : "paper";
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("theme", theme); } catch {}
    $("#heroTitle").textContent = t.title;
    $("#lede").textContent = t.lede;
    pinLabel.textContent = t.label;
    startSpeech(mode);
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
