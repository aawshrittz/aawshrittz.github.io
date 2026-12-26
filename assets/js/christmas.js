/* New Year layer: on from 1 Dec to 6 Jan, then the site goes back to normal by itself. */
(() => {
  const now = new Date();
  const month = now.getMonth(), day = now.getDate();
  if (!(month === 11 || (month === 0 && day <= 6))) return;

  const $ = s => document.querySelector(s);
  const make = (tag, cls) => { const el = document.createElement(tag); el.className = cls; return el; };
  document.documentElement.classList.add("xmas");

  /* text used by main.js (typing bubble + click effects) */
  window.HOLIDAY = {
    lines: [
      "Happy New Year! I'm Aawshrit. Fuse is lit.",
      "Fireworks in my hand… read a chapter first?",
      "Reze says a new year is just a new page.",
      "Pull the pin, get a lucky year. Fair deal?",
      "Psst… click for some holiday noise.",
      "Don't pull the pin. It's not a sparkler.",
      "It's cold out. Stay, the bomb can wait.",
    ],
    words: ["HAPPY!", "あけおめ", "BANG!", "BOOM!", "🎆", "ドカン", "KABOOM!", "パーン", "PULL!", "🎆💣"],
    // loader countdown before the explosion: [big text, small Japanese]
    merry: ["HAPPY NEW YEAR", "あけましておめでとう"],
    countdown: [["3", "さん"], ["2", "に"], ["1", "いち"]],
    colors: ["#fff", "#ff3d52", "#ffd23f", "#2fc77d"],
  };

  const home = !!$(".hero");
  if (home) {
  $(".eyebrow").append(" · NEW YEAR SPECIAL");
  $(".vertical-jp").textContent = "新年・レゼ";
  $(".lede").textContent = "Notes, stories and small sparks, wrapped up for the new year with a little explosive cheer. Grab something warm and read slowly.";
  document.querySelectorAll(".tape__track span").forEach(s => {
    s.textContent = "BOOM ✦ ドカン ✦ PULL THE PIN ✦ 新年・レゼ ✦ HAPPY NEW YEAR ✦ AAWSHRIT ✦ 花火 ✦ ";
  });
  }
  $(".footer__tbc")?.before(Object.assign(make("strong", "countdown"), { textContent: "Happy New Year 🎆" }));

  /* countdown: days left until 1 January */
  if (home) {
    const today = new Date(now.getFullYear(), month, day);
    const newYear = new Date(month === 11 ? now.getFullYear() + 1 : now.getFullYear(), 0, 1);
    const left = Math.max(0, Math.round((newYear - today) / 86400000));
    const badge = make("p", "countdown");
    badge.textContent = left === 0 ? "🎆 Happy New Year!" : `🎆 ${left} ${left === 1 ? "day" : "days"} till New Year`;
    $(".lede").after(badge);
  }

  /* string lights */
  for (const host of [$(".hero"), $(".footer")].filter(Boolean)) {
    const row = make("div", "lights");
    row.setAttribute("aria-hidden", "true");
    row.innerHTML = "<i></i>".repeat(Math.ceil(Math.max(screen.width, innerWidth, 1280) / 54) + 1);
    host.prepend(row);
  }

  /* Santa hats: one wrapper per figure keeps each hat on its head */
  const HAT = `
    <svg class="santa-hat" viewBox="0 0 120 90" aria-hidden="true">
      <path d="M18 72C22 34 46 8 70 10C92 12 104 28 108 52L94 56C92 42 86 36 80 36C90 48 94 60 96 72Z" fill="#c8102e" stroke="#121014" stroke-width="3" stroke-linejoin="round"/>
      <path d="M80 36C74 32 66 32 60 36" fill="none" stroke="#121014" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="104" cy="58" r="11" fill="#fff" stroke="#121014" stroke-width="3"/>
      <rect x="10" y="66" width="94" height="20" rx="10" fill="#fff" stroke="#121014" stroke-width="3"/>
    </svg>`;
  for (const img of [$(".char-img"), $(".bomb-img")].filter(Boolean)) {
    const wrap = make("div", img.matches(".bomb-img") ? "char-wrap char-wrap--bomb" : "char-wrap");
    img.replaceWith(wrap);
    wrap.append(img);
    wrap.insertAdjacentHTML("beforeend", HAT);
  }

  /* snow */
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = make("canvas", "snow");
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  let w, h, flakes;
  const flake = y => ({
    x: Math.random() * w,
    y: y ?? Math.random() * h,
    r: 1 + Math.random() * 3,
    v: .35 + Math.random() * .9,
    p: Math.random() * Math.PI * 2,
  });
  const resize = () => {
    const oldW = w;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // phones fire resize when the address bar moves, so only re-seed on a width change
    if (w !== oldW) flakes = Array.from({ length: Math.min(60, Math.round(w / 16)) }, () => flake());
  };
  addEventListener("resize", resize);
  resize();
  let last = performance.now();
  const tick = t => {
    const step = Math.min((t - last) / 16.7, 3);
    last = t;
    ctx.clearRect(0, 0, w, h);
    // one fill per frame: blue-grey on pale paper, white on night (no outline, which doubled the drawing work)
    ctx.fillStyle = document.documentElement.dataset.theme === "night" ? "#fff" : "rgba(70,110,160,.75)";
    flakes.forEach((f, i) => {
      f.y += f.v * step;
      f.p += .015 * step;
      f.x += Math.sin(f.p) * .4 * step;
      if (f.y > h + 5) flakes[i] = flake(-5);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
