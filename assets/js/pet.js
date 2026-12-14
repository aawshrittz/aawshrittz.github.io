/* Desktop cat. Walks, sits, sometimes sleeps, meows when clicked.
   Hidden with the × button; the choice is remembered in localStorage.
   Reduced-motion visitors get a cat that sits and sleeps but does not walk. */
(() => {
  const KEY = "pet-cat";
  const SIZE = 70;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (tag, cls) => { const el = document.createElement(tag); if (cls) el.className = cls; return el; };
  const pick = arr => arr[Math.random() * arr.length | 0];
  const rand = (a, b) => a + Math.random() * (b - a);

  const MEOWS = ["nya~", "mrrp?", "*purr*", "meow!", "nyaa…", "pet me~"];

  /* build the cat */
  const pet = $("div", "pet");
  pet.setAttribute("aria-hidden", "true");
  const cat = $("button", "pet__cat");
  cat.type = "button";
  cat.setAttribute("aria-label", "Cat. Click to say hello.");
  cat.tabIndex = -1; // decorative, the hide button is the only keyboard stop
  const say = $("div", "pet__say");
  const zzz = $("span", "pet__zzz"); zzz.textContent = "z z";
  const hide = $("button", "pet__hide");
  hide.type = "button";
  hide.textContent = "×";
  hide.title = "Hide the cat";
  hide.setAttribute("aria-label", "Hide the cat");
  hide.tabIndex = 0;

  const parts = [
    $("div", "pet__tail"), $("div", "pet__body"), $("div", "pet__head"),
    $("span", "pet__leg pet__leg--a"), $("span", "pet__leg pet__leg--b"),
    $("span", "pet__eye pet__eye--a"), $("span", "pet__eye pet__eye--b"),
    $("span", "pet__nose"),
  ];
  parts.forEach(p => cat.appendChild(p));
  pet.append(cat, say, zzz, hide);

  const show = $("button", "pet-show");
  show.type = "button";
  show.textContent = "🐱 show cat";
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

  const meow = () => {
    if (state === "sleep") setState("sit", 3000);
    say.textContent = pick(MEOWS);
    say.classList.add("is-on");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => say.classList.remove("is-on"), 1600);
    pet.classList.remove("is-hop");
    void pet.offsetWidth; // restart the hop animation
    pet.classList.add("is-hop");
    clearTimeout(hopTimer);
    hopTimer = setTimeout(() => pet.classList.remove("is-hop"), 500);
  };

  const hideCat = () => {
    try { localStorage.setItem(KEY, "off"); } catch {}
    pet.hidden = true;
    show.hidden = false;
  };
  const showCat = () => {
    try { localStorage.removeItem(KEY); } catch {}
    pet.hidden = false;
    show.hidden = true;
    setState("sit", 2000);
    place();
  };

  cat.addEventListener("click", meow);
  hide.addEventListener("click", hideCat);
  show.addEventListener("click", showCat);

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
