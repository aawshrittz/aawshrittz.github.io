/* Miku page. Same engine as osaragi.js (pin, speech bubble, falling glyphs), with Miku text. */
(() => {
  const $ = s => document.querySelector(s);
  const body = document.body;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  $("#year").textContent = new Date().getFullYear();
  $("#year2").textContent = new Date().getFullYear();

  /* ---------- falling petals ---------- */
  const petals = $("#petals");
  if (!reduce) {
    const glyphs = ["♪", "♫", "✧", "♡"];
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
      title: "Bright on the outside.",
      lede: "Hi, I'm Aawshrit. Photos, a video, what I'm building and who I belong to. Pull the ring and see the other side.",
      label: "pull to change",
      sfx: "ミク",
    },
    killer: {
      title: "Dark on the inside.",
      lede: "Same Aawshrit, other side of the night. Pull the ring to come back to the light.",
      label: "pull back",
      sfx: "闇",
    },
  };

  /* ---------- speech bubble: lines type out, one after another ---------- */
  const SPEECH = {
    cute: [
      "Hi, I'm Miku. Bright, right?",
      "Aawshrit's photos are just below.",
      "The video is right under me. Turn the sound on.",
      "Pull the ring if you want to see the dark side. ♪",
    ],
    killer: [
      "…you pulled it. Now you see the dark side.",
      "Still me. Just quieter.",
      "Pull it again and I'll be bright.",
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

  const START = "cute";
  setMode(START);

  function setMode(mode) {
    const t = TEXT[mode];
    body.dataset.mode = mode;
    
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
