/* Desktop pet: a small chibi Miku who walks, sits, sometimes naps and
   sings when clicked. Hidden with the × button; the choice is remembered
   in localStorage. Reduced-motion visitors get a Miku who sits and naps
   but does not walk. */
(() => {
  const KEY = "pet-miku";
  const SIZE = 72;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (tag, cls) => { const el = document.createElement(tag); if (cls) el.className = cls; return el; };
  const pick = arr => arr[Math.random() * arr.length | 0];
  const rand = (a, b) => a + Math.random() * (b - a);

  const LINES = ["Hatsune Miku! ♪", "Let's sing together~", "Negi? Yes please!", "Yoroshiku~", "♪ ♪ ♪", "Ready for my concert!"];

  /* chibi Miku, original drawing: teal twin-tails, dark shirt, teal tie */
  const SVG = `
<svg viewBox="0 0 72 78" aria-hidden="true" focusable="false">
  <path class="m-tail m-tail--l" d="M24 28 C10 34 8 56 14 70 C18 62 22 52 26 42 Z" fill="#39c5bb"/>
  <path class="m-tail m-tail--r" d="M48 28 C62 34 64 56 58 70 C54 62 50 52 46 42 Z" fill="#39c5bb"/>
  <path class="m-body" d="M22 50 Q36 44 50 50 L53 76 L19 76 Z" fill="#2b2e3e"/>
  <path d="M34 48 L38 48 L39.5 56 L36 60 L32.5 56 Z" fill="#39c5bb"/>
  <rect class="m-arm m-arm--l" x="15" y="52" width="7" height="17" rx="3.5" fill="#2b2e3e"/>
  <rect class="m-arm m-arm--r" x="50" y="52" width="7" height="17" rx="3.5" fill="#2b2e3e"/>
  <g class="m-head">
    <ellipse cx="36" cy="31" rx="16" ry="15" fill="#ffe3d6"/>
    <path d="M19 30 Q17 8 36 7 Q55 8 53 30 Q50 20 36 19 Q22 20 19 30 Z" fill="#39c5bb"/>
    <path d="M19 30 Q22 24 26 25 Q28 22 33 22 L30 33 Q24 30 19 34 Z" fill="#39c5bb"/>
    <path d="M53 30 Q50 24 46 25 Q44 22 39 22 L42 33 Q48 30 53 34 Z" fill="#39c5bb"/>
    <g class="m-eye">
      <ellipse cx="29.5" cy="32" rx="2.8" ry="3.8" fill="#1d2b3f"/>
      <circle cx="30.6" cy="30.4" r="1.1" fill="#fff"/>
    </g>
    <g class="m-eye">
      <ellipse cx="42.5" cy="32" rx="2.8" ry="3.8" fill="#1d2b3f"/>
      <circle cx="43.6" cy="30.4" r="1.1" fill="#fff"/>
    </g>
    <ellipse cx="24" cy="38" rx="2.8" ry="1.7" fill="#ff8fa8" opacity=".75"/>
    <ellipse cx="48" cy="38" rx="2.8" ry="1.7" fill="#ff8fa8" opacity=".75"/>
    <path d="M33.5 40.5 Q36 42.8 38.5 40.5" stroke="#b5476a" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  </g>
</svg>`;

  /* build */
  const pet = $("div", "pet");
  pet.setAttribute("aria-hidden", "true");
  const cat = $("button", "pet__cat");
  cat.type = "button";
  cat.tabIndex = -1; // decorative; the hide button is the keyboard stop
  cat.innerHTML = SVG;
  const say = $("div", "pet__say");
  const zzz = $("span", "pet__zzz"); zzz.textContent = "z z";
  const hide = $("button", "pet__hide");
  hide.type = "button";
  hide.textContent = "×";
  hide.title = "Hide Miku";
  hide.setAttribute("aria-label", "Hide Miku");
  pet.append(cat, say, zzz, hide);

  const show = $("button", "pet-show");
  show.type = "button";
  show.textContent = "🎤 show Miku";
  show.hidden = true;

  document.body.append(pet, show);

  /* state */
  let x = rand(20, innerWidth - SIZE - 20);
  let dir = Math.random() < .5 ? 1 : -1;
  let state = "sit";
  let until = 0;
  let sitCount = 0;
  let last = performance.now();
  let sayTimer = 0;
  let hopTimer = 0;

  const setState = (next, ms) => {
    state = next;
    until = performance.now() + ms;
    pet.classList.remove("is-walk", "is-sit", "is-sleep");
    pet.classList.add("is-" + next);
    zzz.style.display = next === "sleep" ? "" : "none";
  };

  const place = () => {
    pet.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    cat.style.setProperty("--dir", dir);
  };

  const chooseNext = () => {
    if (state === "walk") {
      sitCount = 0;
      setState("sit", rand(2500, 5000));
      return;
    }
    if (state === "sleep") {
      setState("sit", rand(2000, 4000));
      return;
    }
    // sitting: sometimes nap, usually walk on
    sitCount++;
    if (sitCount > 1 && Math.random() < .4) {
      setState("sleep", rand(12000, 25000));
      return;
    }
    if (calm) { setState("sit", rand(4000, 7000)); return; }
    dir = Math.random() < .5 ? 1 : -1;
    setState("walk", rand(3000, 6000));
  };

  const frame = now => {
    const dt = Math.min(now - last, 64);
    last = now;
    if (now >= until) chooseNext();
    if (state === "walk") {
      x += dir * 0.06 * dt;
      const max = innerWidth - SIZE;
      if (x <= 0) { x = 0; dir = 1; }
      if (x >= max) { x = max; dir = -1; }
      place();
    }
    requestAnimationFrame(frame);
  };

  const sing = () => {
    if (state === "sleep") setState("sit", 3000);
    say.textContent = pick(LINES);
    say.classList.add("is-on");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => say.classList.remove("is-on"), 1800);
    pet.classList.remove("is-hop");
    void pet.offsetWidth; // restart the hop animation
    pet.classList.add("is-hop");
    clearTimeout(hopTimer);
    hopTimer = setTimeout(() => pet.classList.remove("is-hop"), 500);
  };

  const hideMiku = () => {
    try { localStorage.setItem(KEY, "off"); } catch {}
    pet.hidden = true;
    show.hidden = false;
  };
  const showMiku = () => {
    try { localStorage.removeItem(KEY); } catch {}
    pet.hidden = false;
    show.hidden = true;
    setState("sit", 2000);
    place();
  };

  cat.addEventListener("click", sing);
  hide.addEventListener("click", hideMiku);
  show.addEventListener("click", showMiku);

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch {}
  if (saved === "off") { pet.hidden = true; show.hidden = false; }

  setState("sit", rand(2000, 4000));
  place();
  requestAnimationFrame(now => { last = now; requestAnimationFrame(frame); });

  addEventListener("resize", () => {
    x = Math.min(x, innerWidth - SIZE);
    place();
  }, { passive: true });
})();
