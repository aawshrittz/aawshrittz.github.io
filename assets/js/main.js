(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const posts = window.POSTS || [];

  const root = document.documentElement;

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

  /* ---------- intro ----------
     Plays on a fresh load: MERRY popup, bomb countdown, boom, then the page.
     Reloads and back/forward go straight to the page. */
  const intro = $("#intro");
  const startPage = () => {
    document.body.classList.remove("loading");
    document.body.classList.add("ready");
    typeBubble();
  };
  const nav = performance.getEntriesByType?.("navigation")[0];
  const replay = nav && (nav.type === "reload" || nav.type === "back_forward");
  if (!intro || reduce || replay) {
    intro?.classList.add("done");
    startPage();
  } else {
    document.body.classList.add("loading");
    const holiday = window.HOLIDAY || {};
    const count = holiday.countdown || [["3", "さん"], ["2", "に"], ["1", "いち"]];
    const T = { merryOut: 1150, arm: 1250, count: 1700, step: 360 };
    const boomAt = T.count + count.length * T.step;
    if (holiday.merry) {
      intro.querySelector(".intro__merry-en").textContent = holiday.merry[0];
      intro.querySelector(".intro__merry-jp").textContent = holiday.merry[1];
      intro.classList.add("merry");
      setTimeout(() => intro.classList.add("merry-out"), T.merryOut);
    }
    setTimeout(() => intro.classList.add("arm"), T.arm);
    const c = intro.querySelector(".intro__count");
    count.forEach(([big, small], i) => setTimeout(() => {
      c.querySelector("b").textContent = big;
      c.querySelector("small").textContent = small;
      intro.classList.remove("tick"); void intro.offsetWidth; intro.classList.add("tick", "count");
    }, T.count + i * T.step));

    // loading bar: fills while the page loads, jumps to full on the load event
    const fill = $("#loadFill"), pct = $("#loadPct"), msg = $("#loadMsg");
    const phases = [[0, "点火 · PULL THE PIN"], [30, "インク乾燥中 · INK IS DRYING"], [60, "サンタ帽装着 · SANTA HAT ON"], [90, "ドカン… · ALMOST!"], [100, "BOOM! · 爆発"]];
    let shown = 0, phase = -1, loaded = document.readyState === "complete";
    addEventListener("load", () => { loaded = true; }, { once: true });
    const t0 = performance.now();
    const step = now => {
      const target = loaded ? 100 : Math.min(90, (now - t0) / boomAt * 90);
      shown += (target - shown) * 0.12;
      if (loaded && shown > 99.5) shown = 100;
      fill.style.width = shown + "%";
      pct.textContent = Math.floor(shown) + "%";
      const p = phases.reduce((acc, [at], i) => (shown >= at ? i : acc), 0);
      if (p !== phase) { phase = p; msg.textContent = phases[p][1]; }
      if (shown < 100) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);

    // BOOM once the countdown has run and the page has loaded
    const minTime = new Promise(r => setTimeout(r, boomAt));
    const pageLoaded = loaded ? Promise.resolve() : new Promise(r => addEventListener("load", r, { once: true }));
    Promise.all([minTime, pageLoaded]).then(() => {
      intro.classList.add("boom");
      setTimeout(() => intro.classList.add("open"), 450);
      setTimeout(startPage, 600);
      setTimeout(() => intro.classList.add("done"), 1400);
    });
  }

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
    // animate only while the pointer is moving; stop once it has caught up
    let running = false;
    const loop = () => {
      cx += (tx - cx) * .25; cy += (ty - cy) * .25;
      cursor.style.transform = `translate(${cx}px, ${cy}px)`;
      if (Math.abs(tx - cx) > .1 || Math.abs(ty - cy) > .1) requestAnimationFrame(loop);
      else running = false;
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
    addEventListener("pointermove", kick);
    kick();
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

  /* ---------- Reze and the Bomb Devil follow the theme: dark = Bomb Devil ---------- */
  const syncBomb = () => $(".panel--char")?.classList.toggle("is-bomb", document.documentElement.dataset.theme === "night");
  syncBomb();
  document.addEventListener("themechange", syncBomb);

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
      window.Site.toggleTheme();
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
