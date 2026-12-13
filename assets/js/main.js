(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const posts = window.POSTS || [];

  /* ---------- year ---------- */
  const yr = new Date().getFullYear();
  $("#year").textContent = yr;
  $("#year2").textContent = yr;

  /* ---------- theme ---------- */
  const root = document.documentElement;
  const saved = localStorage.getItem("theme");
  if (saved) root.dataset.theme = saved;
  const setThemeColor = () =>
    $('meta[name="theme-color"]').setAttribute("content", getComputedStyle(root).getPropertyValue("--paper").trim());
  setThemeColor();
  $("#themeBtn").addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "night" ? "paper" : "night";
    localStorage.setItem("theme", root.dataset.theme);
    setThemeColor();
  });

  /* ---------- split title letters ---------- */
  let n = 0;
  $$("[data-split]").forEach(el => {
    const text = el.textContent;
    el.textContent = "";
    el.setAttribute("aria-label", text);
    [...text].forEach(c => {
      const s = document.createElement("span");
      s.className = "ch";
      s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--i", n++);
      s.textContent = c === " " ? " " : c;
      el.appendChild(s);
    });
  });

  /* ---------- speech bubble typewriter ---------- */
  const lines = window.HOLIDAY?.lines || [
    "Hey. I'm Aawshrit. Wanna read something?",
    "New chapters drop when the ink dries.",
    "Psst… try clicking anywhere.",
    "Or pull the pin. I dare you.",
  ];
  let li = 0, typingTimer;
  function typeBubble() {
    const el = $("#bubbleText");
    const text = lines[li % lines.length];
    let i = 0;
    el.classList.remove("done");
    el.textContent = "";
    clearInterval(typingTimer);
    typingTimer = setInterval(() => {
      el.textContent = text.slice(0, ++i);
      if (i >= text.length) {
        clearInterval(typingTimer);
        el.classList.add("done");
        li++;
        typingTimer = setTimeout(typeBubble, 3200);
      }
    }, reduce ? 0 : 38);
  }

  /* ---------- intro ---------- */
  const intro = $("#intro");
  const startPage = () => {
    document.body.classList.remove("loading");
    document.body.classList.add("ready");
    typeBubble();
  };
  if (reduce || sessionStorage.getItem("introSeen")) {
    intro.classList.add("done");
    startPage();
  } else {
    document.body.classList.add("loading");
    sessionStorage.setItem("introSeen", "1");
    setTimeout(() => intro.classList.add("boom"), 1100);
    setTimeout(() => intro.classList.add("open"), 1500);
    setTimeout(startPage, 1650);
    setTimeout(() => intro.classList.add("done"), 2500);
  }

  /* ---------- nav on scroll ---------- */
  const nav = $(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 30);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- posts ---------- */
  const grid = $("#postGrid");
  const fmt = d => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  grid.innerHTML = posts.map((p, i) => `
    <article tabindex="0" role="link" class="post reveal ${i === 0 ? "post--featured" : ""}" data-id="${esc(p.id)}" data-tag="${esc(p.tag)}" data-tilt style="transition-delay:${(i % 3) * 80}ms">
      <div class="post__cover">
        <img src="${esc(p.cover)}" alt="" loading="lazy">
        <div class="halftone"></div>
        <span class="post__ch">CH.${String(posts.length - i).padStart(2, "0")}</span>
      </div>
      <div class="post__body">
        <div class="post__meta"><span class="tag tag--${esc(p.tag)}">${esc(p.tag)}</span><time datetime="${esc(p.date)}">${fmt(p.date)}</time></div>
        <h3 class="post__title">${esc(p.title)}</h3>
        <p class="post__excerpt">${esc(p.excerpt)}</p>
        <span class="post__more">Read <span>→</span></span>
      </div>
    </article>`).join("");
  $("#postCount").textContent = posts.length;

  // filters
  const tags = ["all", ...new Set(posts.map(p => p.tag))];
  const filters = $("#filters");
  filters.innerHTML = tags.map(t => `<button class="chip ${t === "all" ? "active" : ""}" data-tag="${esc(t)}">${esc(t)}</button>`).join("");
  filters.addEventListener("click", e => {
    const b = e.target.closest(".chip");
    if (!b) return;
    $$(".chip", filters).forEach(c => c.classList.toggle("active", c === b));
    $$(".post", grid).forEach(p => p.classList.toggle("hide", b.dataset.tag !== "all" && p.dataset.tag !== b.dataset.tag));
  });

  /* ---------- reader ---------- */
  const reader = $("#reader");
  let lastFocus;
  function openPost(id, push = true) {
    const p = posts.find(x => x.id === id);
    if (!p) return;
    lastFocus = document.activeElement;
    const idx = posts.indexOf(p);
    $("#readerMeta").textContent = [`Chapter ${posts.length - idx}`, p.tag, ...(p.tags || []), fmt(p.date)].join(" · ");
    $("#readerTitle").textContent = p.title;
    $("#readerCover").src = p.cover;
    $("#readerBody").innerHTML = p.body;
    reader.hidden = false;
    reader.classList.remove("closing");
    $(".reader__page").scrollTop = 0;
    document.body.style.overflow = "hidden";
    $(".reader__close").focus();
    if (push) history.pushState({ post: id }, "", "#/" + id);
  }
  function closePost(push = true) {
    if (reader.hidden) return;
    reader.classList.add("closing");
    setTimeout(() => { reader.hidden = true; document.body.style.overflow = ""; }, reduce ? 0 : 340);
    if (push) history.pushState({}, "", location.pathname + "#posts");
    lastFocus && lastFocus.focus({ preventScroll: true });
  }
  grid.addEventListener("click", e => {
    const card = e.target.closest(".post");
    if (card) openPost(card.dataset.id);
  });
  grid.addEventListener("keydown", e => {
    const card = e.target.closest(".post");
    if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openPost(card.dataset.id); }
  });
  reader.addEventListener("click", e => { if (e.target.closest("[data-close]")) closePost(); });
  addEventListener("keydown", e => { if (e.key === "Escape") closePost(); });
  const route = () => {
    const m = location.hash.match(/^#\/(.+)/);
    m ? openPost(decodeURIComponent(m[1]), false) : closePost(false);
  };
  addEventListener("popstate", route);
  route();

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add("in"); io.unobserve(en.target);
        setTimeout(() => { en.target.style.transitionDelay = ""; }, 1000);
      }
    });
  }, { threshold: .15, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach(el => io.observe(el));

  /* ---------- tilt ---------- */
  if (finePointer && !reduce) {
    $$("[data-tilt]").forEach(el => {
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });

    // magnetic buttons
    $$("[data-magnetic]").forEach(el => {
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* ---------- cursor ---------- */
  const cursor = $("#cursor");
  if (finePointer) {
    let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; });
    const loop = () => {
      cx += (tx - cx) * .25; cy += (ty - cy) * .25;
      cursor.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener("pointerover", e => cursor.classList.toggle("hover", !!e.target.closest("a, button, [data-tilt]")));
  }

  /* ---------- click SFX ---------- */
  const layer = $("#sfxLayer");
  const words = window.HOLIDAY?.words || ["BOOM!", "ドン", "BANG!", "ボン", "POW!", "ドカン", "KA-BOOM"];
  const colors = window.HOLIDAY?.colors || ["#fff", "#e4002b", "#ffd23f", "#a07ef0", "#45e3a6"];
  function pop(x, y, size = 44, word) {
    const s = document.createElement("span");
    s.className = "pop";
    s.textContent = word || words[Math.random() * words.length | 0];
    s.style.left = x + "px";
    s.style.top = y + "px";
    s.style.setProperty("--s", size + "px");
    s.style.setProperty("--r", (Math.random() * 30 - 15) + "deg");
    s.style.setProperty("--c", colors[Math.random() * colors.length | 0]);
    layer.appendChild(s);
    setTimeout(() => s.remove(), 950);
  }
  document.addEventListener("click", e => {
    if (reduce || e.target.closest("a, button, .reader, .strip")) return;
    pop(e.clientX, e.clientY, 36 + Math.random() * 24);
  });

  /* ---------- pull the pin ---------- */
  const pin = $("#pinBtn");
  pin.addEventListener("click", () => {
    if (pin.classList.contains("pulled")) return;
    pin.classList.add("pulled");
    $("#bubbleText").textContent = "…you actually did it.";
    clearTimeout(typingTimer); clearInterval(typingTimer);
    setTimeout(() => {
      if (!reduce) {
        const f = document.createElement("div");
        f.className = "flash";
        document.body.appendChild(f);
        setTimeout(() => f.remove(), 550);
        document.body.classList.add("shake");
        setTimeout(() => document.body.classList.remove("shake"), 520);
        for (let i = 0; i < 9; i++) {
          setTimeout(() => pop(Math.random() * innerWidth, Math.random() * innerHeight, 40 + Math.random() * 60), i * 70);
        }
        pop(innerWidth / 2, innerHeight / 2, 120, "BOOM!");
      }
      root.dataset.theme = root.dataset.theme === "night" ? "paper" : "night";
      localStorage.setItem("theme", root.dataset.theme);
      setThemeColor();
    }, 700);
    setTimeout(() => { pin.classList.remove("pulled"); typeBubble(); }, 3000);
  });

  /* ---------- drag-scroll gallery ---------- */
  const strip = $("#strip");
  let down = false, sx = 0, sl = 0, moved = false;
  strip.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse") return;
    down = true; moved = false; sx = e.clientX; sl = strip.scrollLeft;
    strip.classList.add("dragging");
  });
  addEventListener("pointermove", e => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 3) moved = true;
    strip.scrollLeft = sl - dx;
  });
  addEventListener("pointerup", () => { down = false; strip.classList.remove("dragging"); });
  strip.addEventListener("wheel", e => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const atStart = strip.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1 && e.deltaY > 0;
      if (!atStart && !atEnd) { e.preventDefault(); strip.scrollLeft += e.deltaY; }
    }
  }, { passive: false });
})();
