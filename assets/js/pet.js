/* Desktop pet: a chibi Asuka (Christmas outfit) who walks, sits, sometimes
   naps and says something when clicked. Frames come from the sprite sheet in
   assets/img/pet/asuka-walk-sheet.png (CSS does the animation).
   Hidden with the × button; the choice is remembered in localStorage.
   Reduced-motion visitors get a pet who sits and naps but does not walk. */
(() => {
  // shown inside the section layer on the Music page: that page already has its pet
  if (window.top !== window) return;
  const KEY = "pet-asuka";
  const SIZE = 72;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (tag, cls) => { const el = document.createElement(tag); if (cls) el.className = cls; return el; };
  const pick = arr => arr[Math.random() * arr.length | 0];
  const rand = (a, b) => a + Math.random() * (b - a);

  // Miku-style lines, written for this site (not song lyrics)
  const LINES = [
    "Hi hi~ Miku here! Let's sing together ♪",
    "Yahoo! Thanks for visiting my site~",
    "Ready, set, sing! ♪ Ahaha~",
    "Hehe, my teal pigtails are ready!",
    "Don't poke me, I'm a digital idol, ne?",
    "Peek-a-boo~ I'm right here on the page!",
    "Sing with me, sing, sing~ ♪",
    "Sync rate 100%! Let's go, Miku power!",
  ];
  // a page can set its own lines and welcome before this script loads (the Miku page does)
  const LINE_SET = window.PET_LINES || LINES;
  const WELCOME = window.PET_WELCOME || "Welcome to my site! Make yourself at home ♪";
  const nextLine = () => pick(LINE_SET);

  /* build */
  const pet = $("div", "pet");
  pet.setAttribute("aria-hidden", "true");
  const cat = $("button", "pet__cat");
  cat.type = "button";
  cat.tabIndex = -1; // decorative; the hide button is the keyboard stop
  cat.setAttribute("aria-hidden", "true");
  const sprite = $("span", "pet__sprite");
  cat.appendChild(sprite);
  const say = $("div", "pet__say");
  const zzz = $("span", "pet__zzz"); zzz.textContent = "z z";
  const hide = $("button", "pet__hide");
  hide.type = "button";
  hide.textContent = "×";
  hide.title = "Hide her";
  hide.setAttribute("aria-label", "Hide her");
  pet.append(cat, say, zzz, hide);

  const show = $("button", "pet-show");
  show.type = "button";
  show.textContent = "🎀 show her";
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
    pet.classList.remove("is-walk", "is-sit", "is-sleep", "is-left", "is-right");
    pet.classList.add("is-" + next);
    if (next === "walk") pet.classList.add(dir < 0 ? "is-left" : "is-right");
    zzz.style.display = next === "sleep" ? "" : "none";
  };

  const place = () => {
    pet.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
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
    say.textContent = nextLine();
    say.classList.add("is-on");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => say.classList.remove("is-on"), 1800);
    pet.classList.remove("is-hop");
    void pet.offsetWidth; // restart the hop animation
    pet.classList.add("is-hop");
    clearTimeout(hopTimer);
    hopTimer = setTimeout(() => pet.classList.remove("is-hop"), 500);
  };

  const hideMe = () => {
    try { localStorage.setItem(KEY, "off"); } catch {}
    pet.hidden = true;
    show.hidden = false;
  };
  const showMe = () => {
    try { localStorage.removeItem(KEY); } catch {}
    pet.hidden = false;
    show.hidden = true;
    setState("sit", 2000);
    place();
  };

  cat.addEventListener("click", sing);
  hide.addEventListener("click", hideMe);
  show.addEventListener("click", showMe);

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

  /* welcome message, shown a few seconds after the page loads */
  setTimeout(() => {
    if (pet.hidden) return;
    say.textContent = WELCOME;
    say.classList.add("is-on");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => say.classList.remove("is-on"), 7000);
  }, 2500);
})();
